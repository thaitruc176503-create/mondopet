<?php
defined('ABSPATH')&&mp_staff()||exit;
$tabs=['home'=>'Tổng quan','orders'=>'Đơn hàng','products'=>'Sản phẩm','stock'=>'Kho hàng','customers'=>'Khách hàng','offers'=>'Khuyến mãi','reviews'=>'Đánh giá','claims'=>'Khiếu nại','reports'=>'Báo cáo','settings'=>'Thiết lập'];
$tab=mp_get('tab');if(!isset($tabs[$tab]))$tab='home';
if(!function_exists("ms")){
function ms($tab,$extra=[]){return mp_link(['mp'=>'seller','tab'=>$tab]+$extra);}
function ms_nonce(){wp_nonce_field('mp_save','mp_token');}
function ms_admin($path,$text){echo '<a class="cta" href="'.esc_url(admin_url($path)).'">'.esc_html($text).' '.mp_glyph('out').'</a> ';}
function ms_price($n){return wp_kses_post(wc_price($n));}
function ms_date($o){return $o->get_date_created()?esc_html($o->get_date_created()->date_i18n('d/m/Y H:i')):'';}
}
if(mp_post('act')){
 check_admin_referer('mp_save','mp_token');
 $act=mp_post('act');$id=absint(mp_post('id'));$saved=false;
 try{
 if($act==='intro'&&current_user_can('manage_options')){
 $media=absint(mp_post('media_id'));
 if($media&&(!wp_attachment_is('video',$media)||!current_user_can('edit_post',$media)))throw new Exception('Video không hợp lệ.');
 update_option('mp_intro_attachment',$media);$saved=true;
 }elseif($act==='bank'){$saved=mp_register_bank();}
 elseif(in_array($act,['reply','approve','hold'],true)&&current_user_can('moderate_comments')&&current_user_can('edit_comment',$id)){
 $review=get_comment($id);
 if(!$review||get_post_type($review->comment_post_ID)!=='product'||$review->comment_type!=='review'||!in_array((string)$review->comment_approved,['0','1'],true))throw new Exception('Không tìm thấy đánh giá hợp lệ.');
 if($act==='reply'){
 $body=sanitize_textarea_field(wp_unslash($_POST['message']??''));
 if(!$body||!$review->comment_approved)throw new Exception('Cần có nội dung phản hồi và đánh giá đã duyệt.');
 $saved=wp_insert_comment(['comment_post_ID'=>$review->comment_post_ID,'comment_parent'=>$id,'comment_content'=>wp_slash($body),'comment_author'=>'MondoPet','user_id'=>get_current_user_id(),'comment_approved'=>1,'comment_type'=>'comment']);
 }else $saved=wp_set_comment_status($id,$act);
 }elseif($act==='visibility'&&current_user_can('manage_options')){
 $open=mp_post('confirm')==='MỞ BÁN'&&mp_post('mode')==='open';
 if(mp_post('mode')==='open'&&!$open)throw new Exception('Chưa xác nhận mở bán.');
 if($open&&!wc_get_products(['limit'=>1,'status'=>'publish']))throw new Exception('Cần có sản phẩm trước khi mở bán.');
 update_option('mondopet_sales',$open?'open':'closed');update_option('woocommerce_coming_soon',$open?'no':'yes');$saved=true;
 }elseif(in_array($act,['variant_add','variant_sync'],true)&&current_user_can('edit_products')){
 $saved=$act==='variant_add'?mp_variant_add($id):mp_variant_reconcile(mp_variant_parent($id));
 }elseif(in_array($act,['variant_hide','variant_show','variant_archive','variant_restore'],true)&&current_user_can('edit_products')){
 $saved=mp_variant_transition($id,$act);
 }elseif($act==='product'&&current_user_can('edit_products')&&(!$id||current_user_can('edit_post',$id))){
 $rows=[];
 if(!$id&&isset($_POST['option'])&&is_array($_POST['option'])){
 foreach($_POST['option'] as $i=>$name){
 $name=sanitize_text_field(wp_unslash($name));$cost=sanitize_text_field($_POST['cost'][$i]??'');$quantity=sanitize_text_field($_POST['units'][$i]??'');
 if($name===''&&$cost===''&&$quantity==='')continue;
 if(!$name||!is_numeric($cost)||$cost<=0||!is_numeric($quantity)||$quantity<0||isset($rows[$name])||str_contains($name,'|'))throw new Exception('Mỗi phân loại cần tên riêng, giá dương và tồn kho.');
 $rows[$name]=[$cost,$quantity];
 }}
 $p=$id?wc_get_product($id):($rows?new WC_Product_Variable():new WC_Product_Simple());
 if(!$p||(!$rows&&!$p->is_type(['simple','variable']))||!mp_post('name'))throw new Exception('Kiểm tra lại sản phẩm.');
 if($id&&mp_post('version')!==mp_item_version($p))throw new Exception('Giá hoặc tồn đã thay đổi. Hãy xem lại trước khi lưu.');
 if(mp_post('qty')!==''&&!preg_match('/^[0-9]{1,9}$/D',mp_post('qty')))throw new Exception('Tồn kho cần là số nguyên không âm.');
 $price=mp_post('price');$sale=mp_post('sale');
 if(($price!==''&&(!is_numeric($price)||$price<0))||($sale!==''&&(!is_numeric($sale)||$sale<0||$sale>=$price)))throw new Exception('Giá giảm phải nhỏ hơn giá gốc.');
 $p->set_name(mp_post('name'));$p->set_sku(mp_post('sku'));if(!$rows&&$p->is_type('simple')){$p->set_regular_price($price);$p->set_sale_price($sale);}
 $p->set_description(wp_kses_post(wp_unslash($_POST['description']??'')));
 $p->update_meta_data('_mp_use',sanitize_textarea_field(wp_unslash($_POST['guide']??'')));
 $p->set_category_ids(array_map('absint',(array)($_POST['cats']??[])));
 $p->set_upsell_ids(array_filter(array_map('absint',explode(',',mp_post('upsell')))));
 if(!$rows&&$p->is_type('simple')&&mp_post('qty')!==''){$p->set_manage_stock(true);$p->set_stock_quantity(absint(mp_post('qty')));}
 if(!empty($_FILES['image']['name'])&&current_user_can('upload_files')){
 require_once ABSPATH.'wp-admin/includes/file.php';require_once ABSPATH.'wp-admin/includes/image.php';require_once ABSPATH.'wp-admin/includes/media.php';
 $pic=media_handle_upload('image',0,[],['test_form'=>false,'mimes'=>['jpg|jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp']]);if(is_wp_error($pic))throw new Exception($pic->get_error_message());$p->set_image_id($pic);}
 if($rows){
 $attr=new WC_Product_Attribute();$attr->set_name('Phân loại');$attr->set_options(array_map('strval',array_keys($rows)));$attr->set_variation(true);$attr->set_visible(true);
 $p->set_attributes([$attr]);$p->set_status('draft');$parent=$p->save();
 foreach($rows as $option=>[$cost,$units]){
 $var=new WC_Product_Variation();$var->set_parent_id($parent);$var->set_attributes([sanitize_title('Phân loại')=>(string)$option]);$var->set_regular_price($cost);$var->set_manage_stock(true);$var->set_stock_quantity(intval($units));$var->set_status('publish');$var->save();}
 WC_Product_Variable::sync($parent);$p=wc_get_product($parent);
 }
 $p->set_status(mp_post('status')==='publish'&&current_user_can('publish_products')&&($price!==''||$rows||$p->is_type('variable'))?'publish':'draft');$saved=$p->save();
 }elseif(in_array($act,['stock','pricing'],true)&&current_user_can('edit_products')){
 $saved=mp_update_item($id,$act==='pricing');
 }elseif($act==='order'&&current_user_can('edit_shop_orders')){
 $o=wc_get_order($id);$status=mp_post('status');
 if($o instanceof WC_Order&&isset(wc_get_order_statuses()['wc-'.$status])&&$status!=='refunded'){
 if(function_exists('mpe_test_order')&&mpe_test_order($o)){if(!isset(mpe_test_statuses()[$status]))throw new Exception('Đơn thử chỉ được dùng trạng thái thử nghiệm.');}elseif(str_starts_with($status,'mp-test'))throw new Exception('Không chuyển đơn thật sang đơn thử.');
 if($o->get_status()!==mp_post('previous'))throw new Exception('Trạng thái đơn vừa thay đổi, hãy tải lại.');
 mp_save_delivery($o,$status);$o->set_status($status);$saved=$o->save();
 if(mp_post('note'))$o->add_order_note(mp_post('note'),false,true);}
 }elseif($act==='coupon'&&current_user_can('publish_shop_coupons')){
 $amount=mp_post('amount');$code=wc_format_coupon_code(mp_post('code'));$type=mp_post('type')==='percent'?'percent':'fixed_cart';
 if(!$code||wc_get_coupon_id_by_code($code)||!is_numeric($amount)||$amount<=0||($type==='percent'&&$amount>100))throw new Exception('Mã đã có hoặc mức giảm chưa hợp lệ.');
 $c=new WC_Coupon();$c->set_code($code);$c->set_amount($amount);$c->set_discount_type($type);$c->set_minimum_amount(absint(mp_post('min')));$c->set_usage_limit(absint(mp_post('limit')));if(mp_post('until'))$c->set_date_expires(mp_post('until'));$saved=$c->save();
 }elseif($act==='claim'&&get_post_type($id)==='mp_claim'&&current_user_can('edit_shop_orders')){
 update_post_meta($id,'_resolved',mp_post('closed')==='1'?'yes':'no');$saved=true;
 }
 if(!$saved)throw new Exception('Chưa lưu được. Kiểm tra quyền và dữ liệu.');
 $return=['mp'=>'seller','tab'=>$tab,'ok'=>1];if(in_array($act,['variant_add','variant_sync','variant_hide','variant_show','variant_archive','variant_restore'],true))$return['edit']=$id;if($act==='product'&&$p->is_type('variable'))$return['edit']=$p->get_id();if($act==='pricing'&&mp_get('edit'))$return['edit']=absint(mp_get('edit')); if(in_array($act,['pricing','stock','order','reply','hold','approve']))foreach(['pg','q','state','variants','inventory'] as $key)if(mp_get($key)!=='')$return[$key]=mp_get($key);
 wp_safe_redirect(add_query_arg($return,home_url('/')).(!empty($return['variants'])?'#v'.absint($return['variants']):''));exit;
 }catch(Throwable $e){$error=$e->getMessage();}
}
$page=max(1,absint(mp_get('pg')));$total=1;$query=mp_get('q');$status=mp_get('state');
$states=wc_get_order_statuses();
if(in_array($tab,['home','orders','customers','reports'])){
 $args=['type'=>'shop_order','limit'=>20,'page'=>$page,'paginate'=>true,'orderby'=>'date','order'=>'DESC'];
 if($tab==='orders'&&isset($states[$status]))$args['status']=[$status];
 if($query&&is_numeric($query))$args['include']=[absint($query)];elseif($query)$args['billing_email']=$query;
 $res=wc_get_orders($args);$orders=$res->orders;$total=$res->max_num_pages;
 if($tab==='reports'||$tab==='home'){
 $days=in_array(mp_get('days'),['7','30','90'])?intval(mp_get('days')):30;
 $from=wp_date('Y-m-d',current_datetime()->modify('-'.($days-1).' days')->getTimestamp());
 $daily=[];$metrics=['Đơn mới'=>0,'Hoàn thành'=>0,'Chờ xử lý'=>0,'Đã hủy'=>0];$cod_pending=0;$cod_count=0;$revenue=0;$refund=0;$sold=[];
 $batch=1;do{$r=wc_get_orders(['date_created'=>'>='.$from,'type'=>'shop_order','limit'=>100,'paginate'=>true,'page'=>$batch++]);
 foreach($r->orders as $o){if(function_exists('mpe_test_order')&&mpe_test_order($o))continue;if($o->get_payment_method()==='cod'&&$o->get_meta('_mp_stage')==='delivered'&&!$o->get_meta('_mp_cod_received')&&!$o->has_status(['cancelled','failed','refunded'])){$cod_count++;$cod_pending+=max(0,$o->get_total()-$o->get_total_refunded());}
 $metrics['Đơn mới']++;$refund+=$o->get_total_refunded();
 if($o->has_status('completed')){$daykey=wp_date('Y-m-d',$o->get_date_created()->getTimestamp());$daily[$daykey]=($daily[$daykey]??0)+$o->get_total()-$o->get_total_refunded();$metrics['Hoàn thành']++;$revenue+=$o->get_total()-$o->get_total_refunded();foreach($o->get_items() as $item){$n=$item->get_name();$sold[$n]=($sold[$n]??0)+$item->get_quantity();}}
 if($o->has_status(['processing','on-hold','pending']))$metrics['Chờ xử lý']++;
 if($o->has_status('cancelled'))$metrics['Đã hủy']++;}
 }while($batch<=$r->max_num_pages);arsort($sold);
 }}
if(mp_get('csv')&&current_user_can('manage_woocommerce')){
 check_admin_referer('mp_csv');
 header('Content-Type: text/csv; charset=utf-8');header('Content-Disposition: attachment; filename=mondopet-'.date('Ymd').'.csv');$f=fopen('php://output','w');fwrite($f,"\xEF\xBB\xBF");
 function ms_csv($f,$row){fputcsv($f,array_map(function($s){return preg_match('/^\s*[=+@-]/u',(string)$s)?"'".$s:$s;},$row),',','"','');}
 ms_csv($f,['Mã đơn','Ngày','Trạng thái','Phương thức','Tổng','Hoàn','SPX','Vận chuyển','Ngày nhận COD']);
 $batch=1;do{$r=wc_get_orders(['type'=>'shop_order','page'=>$batch++,'limit'=>100,'paginate'=>true]);foreach($r->orders as $o){if(function_exists('mpe_test_order')&&mpe_test_order($o))continue;ms_csv($f,[$o->get_id(),ms_date($o),wc_get_order_status_name($o->get_status()),$o->get_payment_method_title(),$o->get_total(),$o->get_total_refunded(),$o->get_meta('_mp_spx'),mp_stages()[$o->get_meta('_mp_stage')]??'', $o->get_meta('_mp_cod_received')?wp_date('d/m/Y',(int)$o->get_meta('_mp_cod_received')):'']);}}while($batch<=$r->max_num_pages);fclose($f);exit;}
?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?=$tabs[$tab]?> · MondoPet Seller Center</title><link rel="stylesheet" href="<?=mp_asset('style.css')?>"><link rel="stylesheet" href="<?=mp_asset('studio.css')?>"><script defer src="<?=mp_asset('studio.js')?>"></script><link rel="stylesheet" href="<?=mp_asset('seller-mobile.css')?>?v=1.3.5"><script defer src="<?=mp_asset('seller-mobile.js')?>?v=1.3.5"></script></head>
<body class="mp seller studio"><aside><a class="logo" href="<?=ms('home')?>"><img alt="Mondo PANI" src="<?=mp_asset('logo.webp')?>"></a><small>SELLER CENTER</small><button type="button" class="mp-mobile-menu" aria-expanded="false" aria-controls="mp-seller-menu">Menu</button><nav id="mp-seller-menu" aria-label="Điều hướng Seller Center"><?php foreach($tabs as $k=>$v)echo '<a href="'.ms($k).'" '.($k===$tab?'aria-current="page"':'').' class="'.($k===$tab?'on':'').'">'.mp_glyph($k).$v.'</a>';?></nav></aside><nav class="mp-mobile-tabs" aria-label="Truy cập nhanh"><?php foreach(['home','orders','products','stock'] as $k)echo '<a href="'.ms($k).'"'.($k===$tab?' aria-current="page"':'').'>'.mp_glyph($k).'<span>'.esc_html($tabs[$k]).'</span></a>';?><button type="button" class="mp-mobile-more" aria-expanded="false" aria-controls="mp-seller-menu"><span aria-hidden="true">···</span><span>Thêm</span></button></nav>
<main><div class="row pagehead"><h1><?=$tabs[$tab]?></h1><a class="cta" href="<?=mp_link()?>">Xem cửa hàng <?=mp_glyph("out")?></a><a href="<?=esc_url(wp_logout_url(home_url()))?>">Thoát</a></div>
<?php if(mp_get('ok'))echo '<p class="preview">Đã lưu vào WooCommerce.</p>';if(isset($error))echo '<p role="alert">'.esc_html($error).'</p>';
if($tab==='home'):?>
<section class="studio-hero">
<div class="studio-grid" aria-hidden="true"></div>
<details class="checklist"><summary><span></span><?=mp_locked()?'Đang khóa nhận đơn':'Đang nhận đơn'?> <?=mp_glyph('down')?></summary>
<div><a href="<?=ms('products')?>"><?=intval(wp_count_posts('product')->publish)?> sản phẩm đã đăng</a><a href="<?=ms('settings')?>"><?=mp_bank()?'Đã có tài khoản ngân hàng':'Thiết lập chuyển khoản'?></a><a href="<?=mp_link(['mp'=>'track'])?>">Xem cách khách tra đơn</a><small><?=esc_html(get_woocommerce_currency())?> · <?=((get_option('woocommerce_cod_settings')['enabled']??'')==='yes')?'Đã bật COD':'Chưa bật COD'?></small></div></details>
<h2><span>MondoPet</span> <em>Seller Center</em></h2>
<form class="studio-search" role="search"><input type="hidden" name="mp" value="seller"><select name="tab" aria-label="Phạm vi tìm kiếm"><option value="products">Sản phẩm</option><option value="orders">Đơn hàng</option><option value="stock">Kho hàng</option></select><input name="q" aria-label="Từ khóa tìm kiếm" type="search" placeholder="Tên hoặc SKU"><button aria-label="Tìm kiếm"><?=mp_glyph('search')?></button></form>
<div class="shortcuts"><a class="bright" href="<?=ms('products',['edit'=>'new'])?>"><span>+ Thêm sản phẩm</span></a><a href="<?=ms('orders',['state'=>'wc-processing'])?>">Xử lý đơn <?=mp_glyph('out')?></a><a href="<?=ms('stock',['inventory'=>'low'])?>">Hàng sắp hết <?=mp_glyph('out')?></a></div>
</section>

<?php endif;if($tab==='home'||$tab==='reports'):?>
<nav class="chips"><?php foreach([7,30,90] as $d)echo '<a class="'.($days===$d?'on':'').'" href="'.ms($tab,['days'=>$d]).'">'.$d.' ngày</a>';?><a href="<?=esc_url(wp_nonce_url(add_query_arg(['mp'=>'seller','tab'=>'reports','csv'=>1],home_url('/')),'mp_csv'))?>">↓ CSV tất cả đơn</a></nav>
<?php include __DIR__.'/insights.php';?>
<?php if($tab==='reports'){echo '<section class="box"><h2>Số lượng bán trong đơn hoàn thành</h2>';foreach($sold as $name=>$qty)echo '<p>'.esc_html($name).' · '.$qty.'</p>';if(!$sold)echo 'Chưa có đơn hoàn thành.';echo '</section>';ms_admin('admin.php?page=wc-admin&path=/analytics/overview','Phân tích chi tiết');}
else{echo '<h2>Đơn gần đây</h2>';}endif;
if(in_array($tab,['orders','home','customers'])):
if($tab!=='home'):?>
<form class="row box"><input type="hidden" name="mp" value="seller"><input type="hidden" name="tab" value="<?=$tab?>"><input name="q" aria-label="Mã đơn hoặc email đầy đủ" placeholder="Mã đơn hoặc email đầy đủ" value="<?=esc_attr($query)?>"><?php if($tab==='orders'):?><select name="state"><option value="">Mọi trạng thái</option><?php foreach($states as $k=>$v)echo '<option value="'.$k.'" '.selected($status,$k,false).'>'.esc_html($v).'</option>';?></select><?php endif;?><button>Tìm</button></form>
<?php if($tab==='customers')ms_admin('admin.php?page=wc-admin&path=/customers','Danh bạ khách hàng');else ms_admin('admin.php?page=wc-orders&action=new','Tạo đơn thủ công');endif;
if(!$orders)echo '<div class="box empty">Chưa có đơn hàng phù hợp.</div>';
foreach($orders as $o):$id=$o->get_id();?>
<details class="box order-card"><summary><?php if(function_exists('mpe_test_order')&&mpe_test_order($o)):?><span class="signal amber">🧪 ĐƠN THỬ · KHÔNG GIAO</span> <?php endif;?>#<?=$id?> · <?=esc_html($o->get_formatted_billing_full_name())?> · <?=ms_date($o)?> · <?=esc_html(wc_get_order_status_name($o->get_status()))?> · <?=ms_price($o->get_total())?> <span class="signal"><?=esc_html(mp_stages()[$o->get_meta('_mp_stage')]??'Chờ đóng gói')?></span><?php if($o->get_payment_method()==='cod'&&$o->get_meta('_mp_stage')==='delivered'&&!$o->get_meta('_mp_cod_received'))echo ' <span class="signal amber">Chờ COD</span>';?></summary>
<h3><?=function_exists('mpe_test_order')&&mpe_test_order($o)?'Phiếu thử nghiệm – KHÔNG GIAO':'Phiếu đóng hàng'?> #<?=$id?></h3><p><?=wp_kses_post($o->get_formatted_shipping_address()?:$o->get_formatted_billing_address())?></p><p><?=esc_html($o->get_billing_phone().' · '.$o->get_billing_email())?></p>
<?php foreach($o->get_items() as $item)echo '<p>'.esc_html($item->get_name()).' × '.$item->get_quantity().'</p>';?>
<p><?=esc_html($o->get_customer_note())?></p><b><?=esc_html($o->get_payment_method_title())?> · <?=ms_price($o->get_total())?></b>
<div class="row controls"><?php if(!(function_exists('mpe_test_order')&&mpe_test_order($o))):?><button onclick="document.querySelectorAll('details').forEach(d=>d.open=d===this.closest('details'));window.print()">In phiếu</button><?php endif;?><a href="<?=esc_url($o->get_edit_order_url())?>">Chi tiết / hoàn tiền <?=mp_glyph('out')?></a></div>
<?php if(!$o->has_status('refunded')):?><form method="post" class="row"><?php ms_nonce();?><input type="hidden" name="id" value="<?=$id?>"><input type="hidden" name="previous" value="<?=esc_attr($o->get_status())?>"><?php mp_delivery_form($o);?><label>Đơn hàng<select name="status"><?php foreach($states as $k=>$v)if($k!=='wc-refunded'&&((function_exists('mpe_test_order')&&mpe_test_order($o))===str_starts_with($k,'wc-mp-test')))echo '<option value="'.substr($k,3).'" '.selected('wc-'.$o->get_status(),$k,false).'>'.esc_html($v).'</option>';?></select></label><input name="spx" placeholder="Mã vận đơn SPX" value="<?=esc_attr($o->get_meta('_mp_spx'))?>"><input name="note" placeholder="Ghi chú nội bộ"><button name="act" value="order">Lưu đơn</button></form><?php endif;?></details>
<?php endforeach;endif;?>
<?php if(in_array($tab,['products','stock'])):
$edit=mp_get('edit');if($edit&&$tab==='products'):
$p=$edit==='new'?new WC_Product_Simple():wc_get_product(absint($edit));if(!$p||!$p->is_type(['simple','variable'])||($p->get_id()&&!current_user_can('edit_post',$p->get_id())))wp_die('Không thể sửa sản phẩm này.');
?>
<form method="post" enctype="multipart/form-data" class="box edit"><?php ms_nonce();?><input type="hidden" name="id" value="<?=$p->get_id()?>"><input type="hidden" name="version" value="<?=mp_item_version($p)?>"><h2><?=$p->get_id()?'Sửa sản phẩm':'Sản phẩm mới'?></h2>
<label>Tên sản phẩm<input name="name" required value="<?=esc_attr($p->get_name())?>"></label><div class="row"><?php foreach(['sku'=>['SKU',$p->get_sku()],'price'=>['Giá gốc (đ)',$p->get_regular_price()],'sale'=>['Giá giảm (đ)',$p->get_sale_price()],'qty'=>['Tồn kho',$p->get_stock_quantity()]] as $name=>[$label,$value])if($name==='sku'||!$p->is_type('variable'))echo '<label>'.$label.'<input name="'.$name.'" type="'.($name==='sku'?'text':'number').'" min="0" value="'.esc_attr($value).'"></label>';?></div>
<?php if(!$p->get_id()):?><details class="box"><summary>+ Chia theo trọng lượng, vị hoặc kích cỡ</summary><p>Khi có phân loại, mỗi dòng có giá và tồn kho riêng thay cho giá và tồn chung. Bạn có thể kết hợp trọng lượng và vị trong cùng một tên.</p><div id="options"><div class="row"><input aria-label="Phân loại" name="option[]" placeholder="Tên phân loại"><input aria-label="Giá" type="number" min="1" name="cost[]" placeholder="Giá (đ)"><input aria-label="Số lượng" type="number" min="0" name="units[]" placeholder="Số lượng"></div></div><button type="button" onclick="let wrap=document.getElementById('options'),r=wrap.firstElementChild.cloneNode(true);r.querySelectorAll('input').forEach(x=>x.value='');wrap.append(r)">+ Thêm phân loại</button></details><?php endif;?>
<label>Ảnh đại diện<input name="image" type="file" accept="image/png,image/jpeg,image/webp"></label>
<p>Chọn cả loài và nhóm hàng để khách dễ tìm.</p><div class="row"><?php foreach(get_terms(['taxonomy'=>'product_cat','hide_empty'=>false]) as $term)echo '<label><input type="checkbox" name="cats[]" value="'.$term->term_id.'" '.checked(in_array($term->term_id,$p->get_category_ids()),true,false).'> '.esc_html($term->name).'</label>';?></div>
<label>Mô tả<textarea name="description"><?=esc_textarea($p->get_description())?></textarea></label><label>Hướng dẫn sử dụng<textarea name="guide"><?=esc_textarea($p->get_meta('_mp_use'))?></textarea></label><label>Mua kèm · nhập ID sản phẩm cách nhau bằng dấu phẩy<input name="upsell" value="<?=esc_attr(implode(',',$p->get_upsell_ids()))?>"></label>
<select name="status"><option value="draft">Bản nháp</option><option value="publish" <?=selected($p->get_status()==='publish'&&$p->get_id(),true,false)?>>Hiển thị trong cửa hàng</option></select><button name="act" value="product">Lưu sản phẩm</button> <a href="<?=ms('products')?>">Quay lại</a></form>
<?php if($p->is_type('variable'))mp_variant_editor($p);?>
<?php else:?>
<div class="row"><a class="cta" href="<?=ms('products',['edit'=>'new'])?>">+ Sản phẩm</a><?php ms_admin('post-new.php?post_type=product','Tạo biến thể / nhóm');ms_admin('edit.php?post_type=product&page=product_importer','Nhập CSV');ms_admin('edit.php?post_type=product&page=product_exporter','Xuất CSV');?></div>
<form class="row box"><input type="hidden" name="mp" value="seller"><input type="hidden" name="tab" value="<?=$tab?>"><input name="q" value="<?=esc_attr($query)?>" aria-label="Tên hoặc SKU" placeholder="Tên hoặc SKU"><button>Tìm</button><?php ms_admin('admin.php?page=wc-admin&path=/analytics/stock','Báo cáo tồn'); ?></form>
<?php $args=['post_type'=>$tab==='stock'?['product','product_variation']:['product'],'post_status'=>['publish','draft','private'],'posts_per_page'=>24,'paged'=>$page];
if($tab==='stock'){
 echo '<nav class="chips">';foreach([''=>'Tất cả','low'=>'Sắp hết','out'=>'Hết hàng'] as $key=>$title)echo '<a class="'.(mp_get('inventory')===$key?'on':'').'" href="'.ms('stock',['inventory'=>$key,'q'=>$query]).'">'.$title.'</a>';echo '</nav>';
 if(mp_get('inventory')==='out')$args['meta_query']=[['key'=>'_stock_status','value'=>'outofstock']];
 if(mp_get('inventory')==='low'){$threshold=(int)get_option('woocommerce_notify_low_stock_amount',2);
 $args['meta_query']=[['key'=>'_manage_stock','value'=>'yes'],['key'=>'_stock','value'=>[1,$threshold],'compare'=>'BETWEEN','type'=>'NUMERIC']];echo '<p>Hiển thị tồn từ 1 đến '.$threshold.' theo ngưỡng chung. Nhãn từng mặt hàng dùng ngưỡng riêng nếu có.</p>';}
}
if($tab==='stock')$args['meta_query'][]=['relation'=>'OR',['key'=>'_mp_variant_archived','compare'=>'NOT EXISTS'],['key'=>'_mp_variant_archived','value'=>'yes','compare'=>'!=']];
if($query){$sku=wc_get_product_id_by_sku($query);if($sku)$args['p']=$tab==='products'?(wp_get_post_parent_id($sku)?:$sku):$sku;else $args['s']=$query;}
$list=new WP_Query($args);$total=$list->max_num_pages;
if(!$list->posts)echo '<div class="box empty">Chưa có sản phẩm phù hợp.</div>';
foreach($list->posts as $post){$p=wc_get_product($post->ID);if(!$p)continue;$id=$p->get_id();?>
<div class="box row item"><?=$p->get_image([60,60])?><div><strong>#<?=$id?> <?=esc_html($p->get_name())?></strong><br><small><?=esc_html($p->get_sku().' · '.($p->get_status()==='publish'?'Đã đăng':'Chưa đăng'))?></small><br><?=$p->get_price_html()?></div>
<?=mp_stock_badge($p)?>
<?php if($p->is_type('variable')):?><a class="cta" href="<?=$tab==='products'?ms('products',['edit'=>$id]):ms($tab,['variants'=>$id,'pg'=>$page,'q'=>$query]).'#v'.$id?>">Sửa sản phẩm & phân loại</a>
<?php elseif($tab==='stock'&&$p->is_type(['variation','simple'])):mp_item_form($p,false);?>
<?php elseif($p->is_type('simple')):?> <a href="<?=ms('products',['edit'=>$id])?>">Sửa nhanh</a><?php endif;?><a href="<?=esc_url(get_edit_post_link($p->get_parent_id()?:$id,'raw'))?>">Nâng cao <?=mp_glyph('out')?></a></div>
<?php if($p->is_type('variable')&&absint(mp_get('variants'))===$id){echo '<div id="v'.$id.'">';mp_variants($p);echo '</div>';} }endif;endif;
if($tab==='offers'):?>
<form class="box edit" method="post"><?php ms_nonce();?><h2>Tạo mã giảm giá</h2><div class="row"><label>Mã<input required name="code"></label><label>Hình thức<select name="type"><option value="percent">Phần trăm</option><option value="fixed_cart">Số tiền (đ)</option></select></label><label>Mức giảm<input required name="amount" type="number" min="1"></label><label>Đơn tối thiểu<input type="number" name="min" min="0"></label><label>Lượt dùng tối đa<input type="number" min="1" name="limit"></label><label>Hạn dùng<input name="until" type="date"></label></div><button name="act" value="coupon">Tạo mã</button></form>
<div class="row"><?php ms_admin('edit.php?post_type=shop_coupon','Tất cả mã');ms_admin('post-new.php?post_type=product','Tạo nhóm mua kèm');echo '<a href="'.ms('reviews',['state'=>'hold']).'">Duyệt đánh giá</a>'; ?></div>
<?php foreach(get_posts(['post_type'=>'shop_coupon','numberposts'=>20]) as $post){$c=new WC_Coupon($post->ID);echo '<p class="box"><a href="'.esc_url(get_edit_post_link($post->ID)).'">'.esc_html($c->get_code()).'</a> · '.esc_html($c->get_amount()).($c->is_type('percent')?'%':' đ').' · Đã dùng '.$c->get_usage_count().' lượt</p>';}endif;
if($tab==='claims'):
$list=new WP_Query(['post_type'=>'mp_claim','post_status'=>'private','posts_per_page'=>20,'paged'=>$page]);$total=$list->max_num_pages;
if(!$list->posts)echo '<div class="box">Chưa có khiếu nại.</div>';
foreach($list->posts as $post):$done=get_post_meta($post->ID,'_resolved',true)==='yes';?>
<form class="box" method="post"><?php ms_nonce();?><h3><?=esc_html($post->post_title)?> · <?=$done?'Đã xử lý':'Đang chờ'?></h3><p><?=esc_html($post->post_content)?></p><a href="<?=esc_url(get_post_meta($post->ID,'_video',true))?>" target="_blank" rel="noreferrer noopener">Video mở hàng <?=mp_glyph('out')?></a> <input type="hidden" name="id" value="<?=$post->ID?>"><input type="hidden" name="closed" value="<?=$done?0:1?>"><button name="act" value="claim"><?=$done?'Mở lại':'Đã xử lý'?></button></form>
<?php endforeach;endif;
if($tab==='reviews')include __DIR__.'/reviews.php';
if($tab==='settings'):if(function_exists('mpe_test_settings_panel'))mpe_test_settings_panel();mp_bank_panel();?>
<div class="box"><h2>Vận hành MondoPet</h2><p><?=mp_locked()?'Chưa mở bán':'Đã mở cửa'?> · <?=esc_html(get_woocommerce_currency())?> · <?=mp_bank()?'Đã có tài khoản nhận tiền':'Chưa có thông tin ngân hàng'?></p><div class="row"><?php ms_admin('admin.php?page=wc-settings&tab=checkout&section=bacs','Chuyển khoản');ms_admin('admin.php?page=wc-settings&tab=checkout','Thanh toán');ms_admin('admin.php?page=wc-settings&tab=shipping','Giao hàng');if(current_user_can('list_users'))ms_admin('users.php','Nhân viên & vai trò');ms_admin('admin.php?page=wc-settings&tab=email','Email'); ?></div></div>
<?php if(current_user_can('manage_options')):?>
<form class="box edit" method="post"><?php ms_nonce();?><h2>Video giới thiệu trang chủ</h2><label>Chọn video đã tải lên<select name="media_id"><option value="0">Ẩn video</option><?php foreach(get_posts(['post_type'=>'attachment','post_mime_type'=>'video','post_status'=>'inherit','posts_per_page'=>100]) as $clip)echo '<option value="'.$clip->ID.'" '.selected($clip->ID,get_option('mp_intro_attachment'),false).'>'.esc_html($clip->post_title).'</option>';?></select></label><button name="act" value="intro">Lưu video</button> <a href="<?=esc_url(admin_url('media-new.php'))?>">Tải video lên <?=mp_glyph('out')?></a></form>
<form method="post" class="box"><?php ms_nonce();?><h2>Trạng thái nhận đơn</h2>
<?php if(mp_locked()):?><p>Cửa hàng đang khóa nhận đơn. Chỉ mở sau khi kiểm tra giá, tồn, thanh toán và chính sách. Quyền hiển thị của WordPress.com được quản lý riêng.</p><input type="hidden" name="mode" value="open"><input name="confirm" placeholder="Gõ MỞ BÁN để xác nhận" required autocomplete="off"> <button name="act" value="visibility">Mở bán</button>
<?php else:?><button name="act" value="visibility">Tạm dừng nhận đơn</button><?php endif;?></form><?php endif;?>
<div class="box"><h2>Quy ước cửa hàng</h2><p>Bán lẻ tại Việt Nam · Một kho · Miễn phí vận chuyển toàn quốc · Shop tự đóng gói và nhập mã SPX. Kiểm tra video mở hàng khi nhận khiếu nại.</p><p>Chọn danh mục Chó hoặc Mèo cùng nhóm hàng khi đăng sản phẩm. Dùng phần nâng cao để thêm trọng lượng, thư viện ảnh và sản phẩm nhóm.</p></div>
<?php endif; if($total>1)echo '<nav class="pager">'.wp_kses_post(paginate_links(['base'=>add_query_arg('pg','%#%'),'format'=>'','current'=>$page,'total'=>$total])).'</nav>';?></main><script>
const current=document.querySelector('aside .on');if(current&&innerWidth<=980)current.parentElement.scrollLeft=Math.max(0,current.offsetLeft-35);
</script></body></html>
