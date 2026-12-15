<?php
/**
 * Plugin Name: MondoPet • Cửa hàng và Seller Center
 * Description: Cửa hàng Việt Nam, quản lý kho, đơn và vận chuyển trên WooCommerce.
 * Version: 1.3.14
 * Requires Plugins: woocommerce
 */
defined('ABSPATH') || exit;
require_once __DIR__.'/operations.php';
require_once __DIR__.'/variants.php';
require_once __DIR__.'/checkout-address.php';
require_once __DIR__.'/cart-motion.php';
require_once __DIR__.'/purchase-compact.php';
require_once __DIR__.'/customer-orders.php';
function mp_setup(){
 if(!class_exists('WooCommerce'))return;
 foreach(['coming_soon'=>'yes','store_pages_only'=>'no','currency'=>'VND','currency_pos'=>'right_space','price_num_decimals'=>'0','price_thousand_sep'=>'.','price_decimal_sep'=>',','default_country'=>'VN','allowed_countries'=>'specific','specific_allowed_countries'=>['VN'],'ship_to_countries'=>'','enable_guest_checkout'=>'yes','enable_signup_and_login_from_checkout'=>'yes','enable_myaccount_registration'=>'yes','enable_coupons'=>'yes','manage_stock'=>'yes'] as $k=>$v)update_option('woocommerce_'.$k,$v);
 foreach(['cod'=>'Thanh toán khi nhận hàng (COD)','bacs'=>'Chuyển khoản ngân hàng'] as $k=>$v){
 $s=(array)get_option("woocommerce_{$k}_settings",[]);
 $s['enabled']=$k==='cod'||mp_bank()?'yes':'no';$s['title']=$v;
 $s['description']=$k==='cod'?'Thanh toán cho nhân viên giao hàng.':'Ghi mã đơn vào nội dung chuyển khoản. Shop xác nhận khi nhận được tiền.';
 update_option("woocommerce_{$k}_settings",$s);}
 $zone=null;
 foreach(WC_Shipping_Zones::get_zones() as $z){foreach($z['zone_locations'] as $loc)if($loc->type==='country'&&$loc->code==='VN')$zone=new WC_Shipping_Zone($z['id']);}
 if(!$zone){$zone=new WC_Shipping_Zone();$zone->set_zone_name('Việt Nam');$zone->add_location('VN','country');$zone->save();}
 foreach($zone->get_shipping_methods(true) as $method)if($method->id==='free_shipping')return;
 $id=$zone->add_shipping_method('free_shipping');if($id)update_option("woocommerce_free_shipping_{$id}_settings",['title'=>'Miễn phí giao hàng toàn quốc','requires'=>'','min_amount'=>0]);
}
function mp_bank(){foreach((array)get_option('woocommerce_bacs_accounts',[]) as $b)if(!empty($b['account_number'])&&!empty($b['bank_name']))return true;return false;}
register_activation_hook(__FILE__,function(){if(!get_option('mp_setup_101'))mp_setup();});
add_action('after_setup_theme',function(){add_theme_support('woocommerce');add_theme_support('wc-product-gallery-slider');add_theme_support('wc-product-gallery-lightbox');},99);
function mp_link($args=[]){return esc_url(add_query_arg($args,home_url('/')));}
function mp_staff(){return current_user_can('manage_woocommerce');}
function mp_get($k){return isset($_GET[$k])&&is_string($_GET[$k])?sanitize_text_field(wp_unslash($_GET[$k])):'';}
function mp_post($k){return isset($_POST[$k])&&is_string($_POST[$k])?sanitize_text_field(wp_unslash($_POST[$k])):'';}
function mp_asset($file){return esc_url(plugins_url($file,__FILE__));}
add_action('init',function(){
 if(!class_exists('WooCommerce'))return;
 register_post_type('mp_claim',['public'=>false,'show_ui'=>false,'supports'=>['title','editor']]);
},20);
// The custom profile is the only dashboard UI on a signed-in account GET.
// Keep the native WooCommerce shortcode for login, reset, endpoint forms and POST processing.
function mp_profile_shell_allowed(){
 return is_user_logged_in() && (!mp_locked()||mp_staff()||mp_test_customer());
}
function mp_profile_safe_get(){
 return strtoupper($_SERVER['REQUEST_METHOD']??'GET')==='GET'
 && !isset($_GET['loginSocial']) && !isset($_GET['wc-ajax'])
 && !isset($_GET['key']) && !isset($_GET['reset-link']) && !isset($_GET['add-to-cart']) && !isset($_GET['mpe_join']);
}
function mp_profile_url(){
 return mp_profile_shell_allowed()&&function_exists('mpp_account_route')?add_query_arg('mp','account',home_url('/')):wc_get_page_permalink('myaccount');
}
function mp_profile_shell(){
 return mp_profile_shell_allowed() && mp_profile_safe_get() && function_exists('mpp_account_route') && mpp_account_route()
 && (mp_get('mp')==='account' || (is_account_page()&&!is_wc_endpoint_url()));
}
add_action('template_redirect',function(){
 if(!class_exists('WooCommerce')||is_feed()||is_embed()||wp_doing_ajax())return;
 if(mp_get('mp')==='seller'){
 if(!is_user_logged_in()){wp_safe_redirect(wp_login_url(home_url("/?mp=seller")));exit;}if(!mp_staff())wp_die('Bạn không có quyền quản trị cửa hàng.',403);
 nocache_headers();require __DIR__.'/seller.php';exit;}
 if(!mp_staff()&&mp_locked()&&!mp_test_customer()){nocache_headers();header('X-Robots-Tag: noindex');require __DIR__.'/soon.php';exit;}
 // Private, explicit account route: never enter the native WooCommerce dashboard.
 if(mp_get('mp')==='account'&&mp_profile_safe_get()){
  nocache_headers();header('Cache-Control: private, no-store, no-cache, must-revalidate, max-age=0');if(!defined('DONOTCACHEPAGE'))define('DONOTCACHEPAGE',true);
  if(!mp_profile_shell()){wp_safe_redirect(wc_get_page_permalink('myaccount'));exit;}
  require __DIR__.'/store.php';exit;
 }
 if(mp_profile_shell()&&is_account_page()&&!is_wc_endpoint_url()){
  nocache_headers();wp_safe_redirect(mp_profile_url(),302);exit;
 }
 // Old order URLs stay valid, but never render the legacy My Account order UI.
 if(is_account_page()&&strtoupper($_SERVER['REQUEST_METHOD']??'GET')==='GET'&&!isset($_GET['loginSocial'])&&!isset($_GET['wc-ajax'])&&!isset($_GET['key'])&&!isset($_GET['reset-link'])){
  if(is_user_logged_in())nocache_headers();
  if(is_user_logged_in()&&function_exists('mpp_account_route')&&(is_wc_endpoint_url('edit-account')||is_wc_endpoint_url('edit-address')||is_wc_endpoint_url('downloads'))){wp_safe_redirect(wc_get_page_permalink('myaccount'));exit;}
  if(is_wc_endpoint_url('view-order')){nocache_headers();$id=absint(get_query_var('view-order'));wp_safe_redirect(mp141_order_url($id));exit;}
  if(is_wc_endpoint_url('orders')){nocache_headers();wp_safe_redirect(add_query_arg(['mp'=>'track','opg'=>max(1,absint(get_query_var('orders')))],home_url('/')));exit;}
 }
 if(is_front_page()||is_home()||is_woocommerce()||is_cart()||is_checkout()||is_account_page()||mp_get('mp')){
 if(mp_staff()||mp_test_customer()||mp_get('mp'))nocache_headers();
 add_filter('template_include',function(){return __DIR__.'/store.php';},999);
 }
},-5);
add_action('admin_menu',function(){add_menu_page('MondoPet','Seller Center','manage_woocommerce','mp-seller','__return_null','dashicons-store',2);});
add_action('admin_init',function(){if(mp_get('page')==='mp-seller'&&mp_staff()){wp_safe_redirect(home_url('/?mp=seller'));exit;}});
add_filter('woocommerce_checkout_fields',function($f){
 foreach(['billing','shipping'] as $b){
 unset($f[$b][$b.'_company'],$f[$b][$b.'_state'],$f[$b][$b.'_postcode']);
 foreach(['first_name'=>'Họ và tên','city'=>'Tỉnh / Thành phố','address_1'=>'Địa chỉ cụ thể (số nhà, đường, phường/xã)' ] as $k=>$l){
 $f[$b][$b.'_'.$k]['label']=$l;$f[$b][$b.'_'.$k]['required']=true;$f[$b][$b.'_'.$k]['class']=['form-row-wide'];$f[$b][$b.'_'.$k]['placeholder']=$l;}
 $f[$b][$b.'_address_2']['required']=false;
 unset($f[$b][$b.'_last_name']);}
 $f['billing']['billing_phone']['required']=true;return $f;},100);
add_action('woocommerce_order_details_after_order_table',function($order){
 mp141_tracking_panel($order);
 echo '<a class="button" href="'.mp_link(['mp'=>'claim','order'=>$order->get_id()]).'">Gửi khiếu nại</a>';
});
add_action('woocommerce_after_add_to_cart_button',function(){global $product;if($product->is_type('simple'))echo '<input type="hidden" name="add-to-cart" value="'.intval($product->get_id()).'">';echo '<button class="button" type="submit" name="mp_now" value="1">Mua ngay</button>';});
add_filter('woocommerce_add_to_cart_redirect',function($url){return mp_post('mp_now')?wc_get_checkout_url():$url;});
add_action('woocommerce_product_options_general_product_data',function(){woocommerce_wp_textarea_input(['id'=>'_mp_use','label'=>'Hướng dẫn sử dụng']);});
add_action('woocommerce_admin_process_product_object',function($p){if(isset($_POST['_mp_use']))$p->update_meta_data('_mp_use',sanitize_textarea_field(wp_unslash($_POST['_mp_use'])));});
add_filter('woocommerce_product_tabs',function($tabs){global $product;if($product&&$product->get_meta('_mp_use'))$tabs['mp']=['title'=>'Hướng dẫn','priority'=>22,'callback'=>function(){global $product;echo wpautop(esc_html($product->get_meta('_mp_use')));}];return $tabs;});
add_filter('woocommerce_product_upsells_products_heading',fn()=>'Mua kèm cho bé');
add_filter('woocommerce_product_related_products_heading',fn()=>'Có thể bạn cũng thích');
function mp_posters($active=true){
 foreach([['cho','Chó','Laiky','Bắt anh về<br>làm chồng'],['meo','Mèo','Mo','Chị thích<br>làm giá']] as [$slug,$team,$file,$line]){
 $dog=$slug==='cho';$image=$dog?'team-dog-lounge-20261214.webp':'team-cat-lounge-20261214.webp';$bg=$dog?'linear-gradient(90deg,#c1e2d1 50%,#b2d9ca 50%)':'linear-gradient(90deg,#acdaf2 50%,#9eccE3 50%)';
 echo '<div tabindex="-1" id="'.strtolower($file).'" class="poster" style="background:'.$bg.'!important"><img alt="'.($dog?'Laiky':'Mơ').'" src="'.mp_asset($image).'" style="inset:auto 1% 0 auto!important;width:48%!important;height:94%!important;object-fit:contain!important;object-position:center bottom!important;background:transparent!important"><div><small>TEAM '.($slug==='cho'?'CHÓ':'MÈO').'</small><h2>'.$line.'</h2>'.($active?'<a class="cta" href="'.mp_link(['mp'=>'shop','pet'=>$slug]).'">Mua cho '.$team.' →</a>':'').'</div></div>';
 }}
add_action('init',function(){
 if(!taxonomy_exists('product_cat')||get_option('mp_categories_v1'))return;
 foreach(['cho'=>'Chó','meo'=>'Mèo','thuc-an'=>'Thức ăn','banh-thuong'=>'Bánh thưởng','ve-sinh'=>'Vệ sinh','do-choi'=>'Đồ chơi','phu-kien'=>'Phụ kiện','cham-soc'=>'Chăm sóc'] as $slug=>$name)
 if(!get_term_by('slug',$slug,'product_cat'))wp_insert_term($name,'product_cat',['slug'=>$slug]);
 update_option('mp_categories_v1',1);
},50);
add_action('admin_bar_menu',function($bar){if(mp_staff())$bar->add_node(['id'=>'mp','title'=>'MondoPet Seller Center','href'=>home_url('/?mp=seller')]);},90);
function mp_test_customer(){return function_exists('mpe_test_allowed')&&mpe_test_allowed();}
function mp_locked(){return get_option('mondopet_sales','closed')!=='open'||get_option('woocommerce_coming_soon')==='yes';}
add_action('init',function(){
 if(class_exists('WooCommerce')&&!get_option('mp_setup_101')){
 mp_setup();update_option('mp_setup_101','yes');
 }
},8);
add_filter('woocommerce_is_purchasable',function($can){return mp_locked()&&!mp_staff()&&!mp_test_customer()&&!is_admin()?false:$can;},100);
add_action('woocommerce_checkout_process',function(){if(mp_locked()&&!mp_test_customer())wc_add_notice('MondoPet chưa nhận đơn hàng thật.','error');});
add_action('woocommerce_store_api_checkout_update_order_from_request',function(){if(mp_locked())throw new Automattic\WooCommerce\StoreApi\Exceptions\RouteException('mp_closed','MondoPet chưa nhận đơn hàng thật.',403);});
function mp_glyph($name){
 $paths=['home'=>'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','orders'=>'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6','products'=>'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5','stock'=>'M3 21V8l9-5 9 5v13H3zM7 21V11h10v10M7 15h10','customers'=>'M16 21v-2a6 5 0 0 0-12 0v2M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 4q5 4 0 7M19 15q3 1 3 6','offers'=>'M3 3h9l9 9-9 9-9-9zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0','reviews'=>'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z','claims'=>'M3 4h18v13H9l-6 4zM12 7v4m0 3v.1','reports'=>'M4 3v18h17M9 16V9m5 7V5m5 11v-4','settings'=>'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0','search'=>'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6','down'=>'m6 9 6 6 6-6','out'=>'M5 19 19 5M6 5h13v13'];
 return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'.($paths[$name]??'').'"/></svg>';
}
