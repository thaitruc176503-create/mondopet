<?php
if (!defined('ABSPATH')) exit;
// Read only the signed-in customer's records. Never accept a customer ID from the browser.
add_action('wp_ajax_mpp_panel',function(){
 nocache_headers(); $uid=get_current_user_id();
 if(!$uid||!check_ajax_referer('mpp_profile','nonce',false))wp_send_json_error(['message'=>'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'],403);
 $op=sanitize_key(wp_unslash($_POST['op']??''));
 try{
 if(!function_exists('wc_get_orders')||!class_exists('WC_Customer'))throw new RuntimeException('Cửa hàng đang bảo trì.');
 if($op==='orders'){
 $page=max(1,min(1000,absint($_POST['page']??1)));$result=wc_get_orders(['customer_id'=>$uid,'limit'=>10,'page'=>$page,'paginate'=>true,'orderby'=>'date','order'=>'DESC']);$orders=[];
 foreach($result->orders as $o){if((int)$o->get_customer_id()!==$uid)continue;$items=[];foreach($o->get_items() as $item)$items[]=['name'=>wp_strip_all_tags($item->get_name()),'qty'=>(int)$item->get_quantity()];$date=$o->get_date_created();$orders[]=['number'=>$o->get_order_number(),'date'=>$date?wp_date('d/m/Y H:i',$date->getTimestamp()):'','status'=>wc_get_order_status_name($o->get_status()),'status_key'=>$o->get_status(),'total'=>html_entity_decode(wp_strip_all_tags($o->get_formatted_order_total()),ENT_QUOTES,'UTF-8'),'items'=>$items,'shipping'=>wp_strip_all_tags($o->get_shipping_method()),'actions'=>array_values(array_map(function($a){return ['name'=>wp_strip_all_tags($a['name']??''),'url'=>esc_url_raw($a['url']??'')];},array_filter(wc_get_account_orders_actions($o),fn($a)=>isset($a['url'])&&($a['name']??'')!==''&&strpos($a['url'],'order-pay')!==false)))];}
 wp_send_json_success(['orders'=>$orders,'pages'=>(int)$result->max_num_pages,'page'=>$page]);
 }
 if($op==='downloads'){$rows=[];foreach(wc_get_customer_available_downloads($uid) as $r)$rows[]=['name'=>wp_strip_all_tags($r['download_name']??''),'product'=>wp_strip_all_tags($r['product_name']??''),'url'=>esc_url_raw($r['download_url']??'')];wp_send_json_success(['downloads'=>$rows]);}
 $c=new WC_Customer($uid);$kind=sanitize_key($_POST['kind']??'shipping');if(!in_array($kind,['billing','shipping'],true))throw new RuntimeException('Địa chỉ không hợp lệ.');
 $fields=['first_name','last_name','company','address_1','address_2','city','state','postcode','country'];if($kind==='billing')$fields[]='phone';
 if($op==='save_address'){
 $country=strtoupper(sanitize_text_field(wp_unslash($_POST['country']??'')));$countries=WC()->countries->get_countries();if(!isset($countries[$country]))throw new RuntimeException('Chọn quốc gia hợp lệ.');
 $definitions=WC()->countries->get_address_fields($country,$kind.'_');
 $values=[];foreach($fields as $f){$v=sanitize_text_field(wp_unslash($_POST[$f]??''));if(strlen($v)>250)throw new RuntimeException('Thông tin quá dài.');$def=$definitions[$kind.'_'.$f]??[];if(!empty($def['required'])&&$v==='')throw new RuntimeException('Vui lòng điền '.$def['label'].'.');$values[$f]=$v;}
 $values['country']=$country;if($kind==='billing'&&$values['phone']!==''&&!WC_Validation::is_phone($values['phone']))throw new RuntimeException('Số điện thoại chưa hợp lệ.');
 $states=WC()->countries->get_states($country);if(is_array($states)&&$states&&!isset($states[$values['state']]))throw new RuntimeException('Chọn tỉnh/thành hợp lệ.');
 if($values['postcode']!==''&&!WC_Validation::is_postcode($values['postcode'],$country))throw new RuntimeException('Mã bưu chính chưa hợp lệ.');
 foreach($values as $f=>$v){$setter='set_'.$kind.'_'.$f;$c->$setter($v);} $c->save();
 do_action('woocommerce_customer_save_address',$uid,$kind);
 }elseif($op!=='address')throw new RuntimeException('Thao tác không hợp lệ.');
 $values=[];foreach($fields as $f){$getter='get_'.$kind.'_'.$f;$values[$f]=$c->$getter();}if(!$values['country'])$values['country']='VN';$countries=WC()->countries->get_countries();$lookup=strtoupper(sanitize_text_field(wp_unslash($_POST['lookup_country']??$values['country'])));$states=WC()->countries->get_states(isset($countries[$lookup])?$lookup:$values['country']);
 wp_send_json_success(['values'=>$values,'countries'=>$countries,'states'=>is_array($states)?$states:[]]);
 }catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa tải hoặc lưu được dữ liệu. Vui lòng thử lại.'],400);}
});
