<?php
defined('ABSPATH') || exit;
// One delivery address for classic checkout; use the same address for WooCommerce billing.
function mp_address_checkout_view(){return function_exists('is_checkout')&&is_checkout()&&!is_wc_endpoint_url('order-received')&&!is_wc_endpoint_url('order-pay');}
add_action('template_redirect',function(){if(mp_address_checkout_view())nocache_headers();},-30);
add_filter('option_woocommerce_ship_to_destination',function($value){return 'billing_only';});
add_filter('woocommerce_ship_to_different_address_checked','__return_false');
function mp_address_normalize($data){
 $out=[];foreach(['first_name','phone','city','address_1','address_2','email'] as $k)$out[$k]=isset($data[$k])&&is_string($data[$k])?sanitize_text_field($data[$k]):'';
 $out['address_1']=implode(', ',array_filter([$out['address_1'],$out['address_2']],fn($v)=>$v!==''));$out['address_2']='';$out['country']='VN';return $out;
}
function mp_address_complete($d){return !empty($d['first_name'])&&!empty($d['phone'])&&!empty($d['city'])&&!empty($d['address_1']);}
function mp_address_key($d){return hash('sha256',wp_json_encode(array_intersect_key($d,array_flip(['first_name','phone','city','address_1']))));}
function mp_address_current($customer){
 $d=[];foreach(['first_name','phone','city','address_1','address_2','email'] as $k){$getter='get_billing_'.$k;$d[$k]=$customer->$getter();}
 $d['first_name']=trim($d['first_name'].' '.$customer->get_billing_last_name());return mp_address_normalize($d);
}
function mp_address_book($id,$customer){
 $list=[];$current=mp_address_current($customer);$old=get_user_meta($id,'_mp_delivery_address_book',true);
 foreach(array_merge([$current],is_array($old)?$old:[]) as $a){if(!is_array($a))continue;$a=mp_address_normalize($a);if(mp_address_complete($a))$list[mp_address_key($a)]=$a;}
 return array_values($list);
}
add_action('wp_enqueue_scripts',function(){
 if(!mp_address_checkout_view())return;
 foreach(['checkout-address','checkout-compact'] as $asset){wp_enqueue_style('mp-'.$asset,plugins_url($asset.'.css',__FILE__),$asset==='checkout-compact'?['mp-checkout-address']:[],'1.3.10');wp_enqueue_script('mp-'.$asset,plugins_url($asset.'.js',__FILE__),$asset==='checkout-compact'?['mp-checkout-address']:['jquery'],'1.3.10',true);}
 wp_enqueue_style('mp139-checkout',plugins_url('purchase-compact.css',__FILE__),['mp-checkout-compact'],'1.3.10');wp_enqueue_script('mp139-checkout',plugins_url('purchase-compact.js',__FILE__),['mp-checkout-compact'],'1.3.10',true);
 $id=get_current_user_id();$book=[];$email='';if($id&&class_exists('WC_Customer')){$book=mp_address_book($id,new WC_Customer($id));$email=wp_get_current_user()->user_email;}
 wp_localize_script('mp-checkout-address','mpAddressConfig',['url'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp_save_delivery'),'loggedIn'=>(bool)$id,'email'=>$email,'addresses'=>$book]);
},30);
function mp_address_validate($source){
 $d=[];foreach(['first_name','phone','city','address_1','address_2','email'] as $k){$key='billing_'.$k;$d[$k]=isset($source[$key])&&is_string($source[$key])?wp_unslash($source[$key]):'';}
 $d=mp_address_normalize($d);foreach(['first_name','phone','city','address_1','email'] as $k)if($d[$k]===''||strlen($d[$k])>512)return new WP_Error('incomplete','Vui lòng điền đầy đủ thông tin người nhận.');
 if(!is_email($d['email']))return new WP_Error('email','Email nhận thông tin đơn hàng không hợp lệ.');
 $n=strlen(preg_replace('/\D/','',$d['phone']));if(!preg_match('/^[+0-9().\s-]{8,25}$/D',$d['phone'])||$n<9||$n>15)return new WP_Error('phone','Số điện thoại nhận hàng không hợp lệ.');return $d;
}
add_action('wp_ajax_mp_save_delivery',function(){
 if(!is_user_logged_in()||!check_ajax_referer('mp_save_delivery','nonce',false))wp_send_json_error(['message'=>'Phiên đăng nhập đã hết hạn. Vui lòng tải lại trang.'],403);
 if(!class_exists('WC_Customer'))wp_send_json_error(['message'=>'Chưa thể lưu địa chỉ.'],503);
 $data=mp_address_validate($_POST);if(is_wp_error($data))wp_send_json_error(['message'=>$data->get_error_message()],400);
 try{
  $id=get_current_user_id();$customer=new WC_Customer($id);$book=mp_address_book($id,$customer);$key=mp_address_key($data);$new=[$data];foreach($book as $a)if(mp_address_key($a)!==$key)$new[]=$a;
  if(count($new)>50)wp_send_json_error(['message'=>'Sổ địa chỉ đã đủ 50 địa chỉ. Vui lòng chọn địa chỉ đã lưu.'],400);
  // Preserve the previous default in the private address book before replacing it.
  update_user_meta($id,'_mp_delivery_address_book',$new);
  $apply=function($c)use($data){foreach($data as $k=>$v){$setter='set_billing_'.$k;$c->$setter($v);} $c->set_billing_last_name('');$c->set_billing_state('');$c->set_billing_postcode('');foreach(['first_name','city','address_1','address_2','country','phone'] as $k){$setter='set_shipping_'.$k;if(is_callable([$c,$setter]))$c->$setter($data[$k]);}$c->set_shipping_last_name('');$c->set_shipping_state('');$c->set_shipping_postcode('');$c->save();};
  $apply($customer);if(WC()->customer&&WC()->customer->get_id()===$id)$apply(WC()->customer);
  wp_send_json_success(['message'=>'Đã lưu địa chỉ mặc định.','addresses'=>$new]);
 }catch(Throwable $e){wp_send_json_error(['message'=>'Chưa lưu được địa chỉ. Vui lòng thử lại.'],500);}
});

// Persist the exact selected recipient on each new order (including the HPOS data store).
add_action('woocommerce_checkout_create_order',function($order,$data){
 if(!$order instanceof WC_Order)return;
 foreach(['first_name','last_name','address_1','address_2','city','state','postcode','country','phone'] as $k){$get='get_billing_'.$k;$set='set_shipping_'.$k;if(is_callable([$order,$get])&&is_callable([$order,$set]))$order->$set($order->$get());}
},30,2);
