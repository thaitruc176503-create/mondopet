<?php
/**
 * Plugin Name: MondoPet Seller Center
 * Description: Private, front-end seller workspace for MondoPet, powered by WooCommerce.
 * Version: 1.1.0
 * Author: MondoPet
 * Requires Plugins: woocommerce
 */
if (!defined('ABSPATH')) exit;

final class MondoPet_Seller_Center {
    const VERSION = '1.1.0';
    const NS = 'mondopet/v1';
    public function __construct() {
        add_shortcode('mondopet_seller', [$this, 'render']);
        add_action('rest_api_init', [$this, 'routes']);
        add_action('wp_enqueue_scripts', [$this, 'assets']);
    }
    public function render() {
        if (!is_user_logged_in()) {
            $url = wp_login_url(get_permalink());
            return '<section class="mp-login-wall"><div class="mp-login-card"><span class="mp-brand-mark">M<span>♥</span></span><h1>MondoPet Seller</h1><p>Đăng nhập tài khoản quản trị để tiếp tục.</p><a class="mp-btn" href="'.esc_url($url).'">Đăng nhập quản trị</a></div></section>';
        }
        if (!current_user_can('manage_woocommerce') && !current_user_can('manage_options')) {
            return '<section class="mp-login-wall"><div class="mp-login-card"><h2>Bạn chưa được cấp quyền truy cập</h2><p>Vui lòng đăng nhập bằng tài khoản quản lý cửa hàng.</p></div></section>';
        }
        return '<div id="mondopet-seller-app" class="mp-seller-app"><div class="mp-loading"><span class="mp-spinner"></span>Đang mở MondoPet Seller…</div></div>';
    }
    public function assets() {
        if (!is_singular()) return;
        global $post;
        if (!$post || !has_shortcode($post->post_content, 'mondopet_seller')) return;
        wp_enqueue_style('mondopet-seller', plugins_url('assets/seller.css', __FILE__), [], self::VERSION);
        wp_enqueue_script('mondopet-seller', plugins_url('assets/seller.js', __FILE__), [], self::VERSION, true);
        wp_localize_script('mondopet-seller', 'MondoSeller', [
            'api' => esc_url_raw(rest_url(self::NS . '/')),
            'nonce' => wp_create_nonce('wp_rest'),
            'currency' => get_woocommerce_currency(),
            'login' => wp_login_url(get_permalink()),
            'site' => home_url('/'),
        ]);
    }
    public function allowed() { return is_user_logged_in() && (current_user_can('manage_woocommerce') || current_user_can('manage_options')); }
    public function routes() {
        $read = ['methods'=>'GET','callback'=>[$this,'summary'],'permission_callback'=>[$this,'allowed']];
        register_rest_route(self::NS, '/summary', $read);
        register_rest_route(self::NS, '/products', [
            ['methods'=>'GET','callback'=>[$this,'products'],'permission_callback'=>[$this,'allowed']],
            ['methods'=>'POST','callback'=>[$this,'save_product'],'permission_callback'=>[$this,'allowed']],
        ]);
        register_rest_route(self::NS, '/products/(?P<id>\d+)', [
            ['methods'=>'GET','callback'=>[$this,'product'],'permission_callback'=>[$this,'allowed']],
            ['methods'=>'POST','callback'=>[$this,'save_product'],'permission_callback'=>[$this,'allowed']],
        ]);
        register_rest_route(self::NS, '/categories', [
            ['methods'=>'GET','callback'=>[$this,'categories'],'permission_callback'=>[$this,'allowed']],
            ['methods'=>'POST','callback'=>[$this,'save_category'],'permission_callback'=>[$this,'allowed']],
        ]);
        register_rest_route(self::NS, '/orders', ['methods'=>'GET','callback'=>[$this,'orders'],'permission_callback'=>[$this,'allowed']]);
        register_rest_route(self::NS, '/orders/(?P<id>\d+)/status', ['methods'=>'POST','callback'=>[$this,'order_status'],'permission_callback'=>[$this,'allowed']]);
        register_rest_route(self::NS, '/customers', ['methods'=>'GET','callback'=>[$this,'customers'],'permission_callback'=>[$this,'allowed']]);
    }
    private function money($v) { return wc_price((float)$v); }
    private function product_data($p) {
        $images=[]; foreach ($p->get_gallery_image_ids() as $id) $images[]=['id'=>$id,'url'=>wp_get_attachment_image_url($id,'medium')];
        if ($p->get_image_id()) array_unshift($images,['id'=>$p->get_image_id(),'url'=>wp_get_attachment_image_url($p->get_image_id(),'medium')]);
        $cats=[]; foreach ($p->get_category_ids() as $id) {$t=get_term($id,'product_cat');if($t&&!is_wp_error($t))$cats[]=['id'=>$id,'name'=>$t->name];}
        $vars=[]; if($p->is_type('variable')) foreach($p->get_children() as $vid){$v=wc_get_product($vid);if(!$v)continue;$vars[]=['id'=>$vid,'sku'=>$v->get_sku(),'attributes'=>$v->get_attributes(),'price'=>$v->get_regular_price(),'sale_price'=>$v->get_sale_price(),'stock'=>$v->get_stock_quantity(),'manage_stock'=>$v->get_manage_stock(),'status'=>$v->get_status()];}
        return ['id'=>$p->get_id(),'name'=>$p->get_name(),'sku'=>$p->get_sku(),'type'=>$p->get_type(),'status'=>$p->get_status(),'description'=>$p->get_description(),'short_description'=>$p->get_short_description(),'price'=>$p->get_price(),'sale_price'=>$p->get_sale_price(),'stock'=>$p->get_stock_quantity(),'manage_stock'=>$p->get_manage_stock(),'stock_status'=>$p->get_stock_status(),'images'=>$images,'categories'=>$cats,'attributes'=>$p->get_attributes(),'variations'=>$vars,'permalink'=>get_permalink($p->get_id())];
    }
    public function summary() {
        $today = wc_get_orders(['limit'=>-1,'date_created'=>'>='.gmdate('Y-m-d 00:00:00', current_time('timestamp',true)),'return'=>'ids']);
        $orders = wc_get_orders(['limit'=>-1,'status'=>array_keys(wc_get_order_statuses()),'return'=>'objects']);
        $revenue=0; foreach($orders as $o) if($o->has_status(['processing','completed'])) $revenue+=(float)$o->get_total();
        $pending=wc_get_orders(['limit'=>-1,'status'=>['pending','on-hold'],'return'=>'ids']);
        return rest_ensure_response(['products'=>wp_count_posts('product')->publish??0,'orders'=>count($orders),'today_orders'=>count($today),'pending_orders'=>count($pending),'revenue'=>$revenue,'currency'=>get_woocommerce_currency(),'recent'=>array_map(function($o){return ['id'=>$o->get_id(),'number'=>$o->get_order_number(),'total'=>$o->get_total(),'status'=>$o->get_status(),'date'=>$o->get_date_created()?$o->get_date_created()->date_i18n('d/m/Y H:i'):''];},array_slice($orders,0,6))]);
    }
    public function products($req) {
        $page=max(1,(int)$req->get_param('page'));$search=sanitize_text_field($req->get_param('search')??'');$status=sanitize_key($req->get_param('status')??'');
        $args=['limit'=>20,'page'=>$page,'paginate'=>true,'orderby'=>'date','order'=>'DESC'];if($search)$args['s']=$search;if($status)$args['status']=$status;
        $result=wc_get_products($args);return rest_ensure_response(['items'=>array_map([$this,'product_data'],$result->products),'total'=>$result->total,'pages'=>$result->max_num_pages,'page'=>$page]);
    }
    public function product($req) { $p=wc_get_product((int)$req['id']);if(!$p)return new WP_Error('not_found','Không tìm thấy sản phẩm',['status'=>404]);return rest_ensure_response($this->product_data($p)); }
    public function categories() { $terms=get_terms(['taxonomy'=>'product_cat','hide_empty'=>false]);$out=[];if(!is_wp_error($terms))foreach($terms as $t)$out[]=['id'=>$t->term_id,'name'=>$t->name,'parent'=>$t->parent,'count'=>$t->count];return rest_ensure_response($out); }
    public function save_category($req) { $name=sanitize_text_field($req->get_param('name'));if(!$name)return new WP_Error('invalid','Vui lòng nhập tên danh mục',['status'=>400]);$r=wp_insert_term($name,'product_cat',['parent'=>(int)$req->get_param('parent')]);if(is_wp_error($r))return $r;return rest_ensure_response(['id'=>$r['term_id'],'name'=>$name]); }
    public function save_product($req) {
        $id=(int)$req->get_param('id');$data=$req->get_json_params();$type=($data['type']??'simple')==='variable'?'variable':'simple';
        $p=$id?wc_get_product($id):null;if($id&&!$p)return new WP_Error('not_found','Không tìm thấy sản phẩm',['status'=>404]);
        if(!$p)$p=$type==='variable'?new WC_Product_Variable():new WC_Product_Simple();
        if($id && (($type==='variable')!==$p->is_type('variable'))) return new WP_Error('type_change','Không thể đổi loại sản phẩm khi đang sửa. Hãy tạo sản phẩm mới để tránh mất biến thể.',['status'=>400]);
        $p->set_name(sanitize_text_field($data['name']??''));$p->set_status(in_array(($data['status']??'draft'),['publish','draft','private'],true)?$data['status']:'draft');
        $p->set_description(wp_kses_post($data['description']??''));$p->set_short_description(wp_kses_post($data['short_description']??''));$p->set_sku(sanitize_text_field($data['sku']??''));
        $p->set_category_ids(array_map('absint',(array)($data['categories']??[])));$p->set_image_id(absint($data['image_id']??0));$p->set_gallery_image_ids(array_map('absint',(array)($data['gallery_ids']??[])));
        if($type==='simple'){$p->set_regular_price(wc_format_decimal($data['price']??''));$p->set_sale_price(wc_format_decimal($data['sale_price']??''));$p->set_manage_stock(!empty($data['manage_stock']));if(!empty($data['manage_stock']))$p->set_stock_quantity(max(0,(int)($data['stock']??0)));$p->set_stock_status(($data['stock_status']??'instock'));}
        if($type==='variable'){
            $attrs=[];$options=(array)($data['options']??[]);if($options){$attr=new WC_Product_Attribute();$attr->set_id(0);$attr->set_name('Quy Cách');$attr->set_options(array_values(array_unique(array_map('sanitize_text_field',$options))));$attr->set_position(0);$attr->set_visible(true);$attr->set_variation(true);$attrs[]=$attr;}$p->set_attributes($attrs);
        }
        $pid=$p->save();
        if($type==='variable'){
            $keep=[];
            foreach((array)($data['variations']??[]) as $v){$vid=absint($v['id']??0);$variation=$vid?wc_get_product($vid):new WC_Product_Variation();if(!$variation)continue;$variation->set_parent_id($pid);$variation->set_attributes(['quy-cach'=>sanitize_text_field($v['option']??'')]);$variation->set_regular_price(wc_format_decimal($v['price']??''));$variation->set_sale_price(wc_format_decimal($v['sale_price']??''));$variation->set_sku(sanitize_text_field($v['sku']??''));$variation->set_manage_stock(!empty($v['manage_stock']));if(!empty($v['manage_stock']))$variation->set_stock_quantity(max(0,(int)($v['stock']??0)));$variation->set_stock_status(($v['stock_status']??'instock'));$variation->set_status('publish');$keep[]=$variation->save();}
            foreach($p->get_children() as $old_id){if(!in_array((int)$old_id,$keep,true)){$old=wc_get_product($old_id);if($old)$old->delete(true);}}
            WC_Product_Variable::sync($pid);wc_delete_product_transients($pid);
        }
        return rest_ensure_response($this->product_data(wc_get_product($pid)));
    }
    public function orders($req) {
        $status=sanitize_key($req->get_param('status')??'');$search=sanitize_text_field($req->get_param('search')??'');$page=max(1,(int)$req->get_param('page'));
        $args=['limit'=>20,'page'=>$page,'paginate'=>true,'orderby'=>'date','order'=>'DESC'];if($status)$args['status']=$status;if($search)$args['search']=$search;
        $r=wc_get_orders($args);$items=[];foreach($r->orders as $o){$items[]=['id'=>$o->get_id(),'number'=>$o->get_order_number(),'date'=>$o->get_date_created()?$o->get_date_created()->date_i18n('d/m/Y H:i'):'','status'=>$o->get_status(),'status_name'=>wc_get_order_status_name($o->get_status()),'name'=>trim($o->get_formatted_billing_full_name()),'phone'=>$o->get_billing_phone(),'email'=>$o->get_billing_email(),'address'=>$o->get_formatted_shipping_address()?:$o->get_formatted_billing_address(),'total'=>$o->get_total(),'payment'=>$o->get_payment_method_title(),'items'=>array_map(function($i){return ['name'=>$i->get_name(),'qty'=>$i->get_quantity(),'total'=>$i->get_total()];},$o->get_items())];}
        return rest_ensure_response(['items'=>$items,'total'=>$r->total,'pages'=>$r->max_num_pages,'page'=>$page]);
    }
    public function order_status($req) { $o=wc_get_order((int)$req['id']);if(!$o)return new WP_Error('not_found','Không tìm thấy đơn hàng',['status'=>404]);$status=sanitize_key($req->get_param('status'));$allowed=['pending','processing','on-hold','completed','cancelled','refunded','failed'];if(!in_array($status,$allowed,true))return new WP_Error('invalid_status','Trạng thái không hợp lệ',['status'=>400]);$o->update_status($status,sanitize_textarea_field($req->get_param('note')??''),true);return rest_ensure_response(['id'=>$o->get_id(),'status'=>$o->get_status(),'status_name'=>wc_get_order_status_name($o->get_status())]); }
    public function customers($req) { $orders=wc_get_orders(['limit'=>100,'orderby'=>'date','order'=>'DESC']);$map=[];foreach($orders as $o){$email=$o->get_billing_email();if(!$email)continue;if(!isset($map[$email]))$map[$email]=['name'=>trim($o->get_formatted_billing_full_name()),'email'=>$email,'phone'=>$o->get_billing_phone(),'orders'=>0,'spent'=>0,'last_order'=>''];$map[$email]['orders']++;$map[$email]['spent']+=(float)$o->get_total();if($o->get_date_created())$map[$email]['last_order']=$o->get_date_created()->date_i18n('d/m/Y');}return rest_ensure_response(array_values($map)); }
}
add_action('plugins_loaded', function(){ if(class_exists('WooCommerce')) new MondoPet_Seller_Center(); });
