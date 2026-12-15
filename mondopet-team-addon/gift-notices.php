<?php
if (!defined('ABSPATH')) exit;
// Only new rewards from this release onward; the Christmas frame is available to all customer accounts.
add_action('init',function(){if(!get_option('mpgn_started_at'))add_option('mpgn_started_at',gmdate('Y-m-d H:i:s'),'','no');},20);
function mpgn_items($uid){
 if(!mpw_customer($uid))return [];
 global $wpdb;
 $items=[];
 if(!get_user_meta($uid,'mpgn_seen_xmas_2026',true))$items[]=['id'=>'xmas_2026','title'=>'Khung avatar Giáng sinh','detail'=>'MondoPet tặng bạn một khung lễ hội. Đã có sẵn trong bộ sưu tập!','target'=>'frames'];
 $since=get_option('mpgn_started_at');if(!$since)return $items;
 $t=mptr_table();
 $rows=(array)$wpdb->get_results($wpdb->prepare("SELECT r.* FROM $t r WHERE r.user_id=%d AND r.created_at >= %s AND ((r.status='issued' AND r.prize IN ('voucher','winner_voucher','welcome_credit','mission_credit','extra')) OR (r.status='pending' AND r.prize='snack' AND r.value>0)) AND NOT EXISTS (SELECT 1 FROM {$wpdb->usermeta} u WHERE u.user_id=r.user_id AND u.meta_key=CONCAT('mpgn_seen_r_',r.id)) ORDER BY r.id DESC LIMIT 100",$uid,$since),ARRAY_A);
 $weeks=null;$settings=null;$remaining=[];
 foreach($rows as $r){
  if(count($items)>=10)break;
  $title='';$detail='';$value=(int)$r['value'];
  if(in_array($r['prize'],['voucher','winner_voucher'],true)){
   if(!$r['code']||!class_exists('WC_Coupon'))continue;
   try{$cid=wc_get_coupon_id_by_code($r['code']);if(!$cid)continue;$c=new WC_Coupon($cid);$e=$c->get_date_expires();if(($e&&$e->getTimestamp()<=time())||($c->get_usage_limit()&&$c->get_usage_count()>=$c->get_usage_limit()))continue;$title='Voucher giảm '.($c->get_discount_type()==='percent'?$c->get_amount().'%':number_format((float)$c->get_amount(),0,',','.').'đ');$detail='Mã đã có trong kho voucher của bạn.';}catch(Throwable $e){continue;}
  }elseif($r['prize']==='snack'){
   if(!mptr_gift_pending($r))continue;$title=mptr_snack_name($value);$detail='Quà tặng kèm đơn hàng. Xem trong kho quà.';
  }else{
   if($weeks===null){$weeks=mpe_live_weeks($uid);$settings=mptr_settings();}
   if(!in_array($r['week'],$weeks,true)||!$settings['enabled'])continue;
   if(!isset($remaining[$r['week']]))$remaining[$r['week']]=(int)mptr_eligible($uid,$r['week'],$settings)['remaining'];
   if(!$remaining[$r['week']])continue;
   $title='Đã nhận +'.($r['prize']==='extra'?1:$value).' lượt quay';$detail='Kiểm tra số lượt còn lại trong vòng quay.';
  }
  $items[]=['id'=>'r_'.(int)$r['id'],'title'=>$title,'detail'=>$detail,'target'=>'rewards'];
 }
 return $items;
}
add_action('wp_ajax_mpgn_get',function(){nocache_headers();$uid=get_current_user_id();if(!mpw_customer($uid))wp_send_json_success(['items'=>[]]);try{wp_send_json_success(['items'=>mpgn_items($uid),'nonce'=>wp_create_nonce('mpgn_seen')]);}catch(Throwable $e){wp_send_json_error(['message'=>'Chưa tải được quà mới.'],500);}});
add_action('wp_ajax_mpgn_seen',function(){nocache_headers();$uid=get_current_user_id();if(!mpw_customer($uid)||!check_ajax_referer('mpgn_seen','nonce',false))wp_send_json_error([],403);$ids=isset($_POST['ids'])&&is_array($_POST['ids'])?array_slice(wp_unslash($_POST['ids']),0,10):[];global $wpdb;$t=mptr_table();foreach($ids as $id){if(!is_string($id))continue;if($id==='xmas_2026')update_user_meta($uid,'mpgn_seen_xmas_2026','1');elseif(preg_match('/^r_([1-9][0-9]*)$/D',$id,$m)&&$wpdb->get_var($wpdb->prepare("SELECT id FROM $t WHERE user_id=%d AND id=%d",$uid,(int)$m[1])))update_user_meta($uid,'mpgn_seen_r_'.(int)$m[1],'1');}wp_send_json_success();});
function mpgn_markup(){
 if(!mpw_customer(get_current_user_id()))return '';
 // Do not interrupt the payment or order submission flow.
 if((function_exists('is_checkout')&&is_checkout())||(function_exists('is_cart')&&is_cart()))return '';
 $route=isset($_GET['mp'])&&is_string($_GET['mp'])?sanitize_key($_GET['mp']):'';if(in_array($route,['seller','checkout','cart'],true))return '';
 $cfg=['ajax'=>admin_url('admin-ajax.php'),'account'=>mpe_sales_closed()?mpe_live_url():add_query_arg('mp','account',home_url('/'))];
 return '<style id="mpgn-assets">'.file_get_contents(__DIR__.'/gift-notices.css').file_get_contents(__DIR__.'/frame-effects.css').'</style><script>window.MPGN_CONFIG='.wp_json_encode($cfg,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';</script><script>'.file_get_contents(__DIR__.'/gift-notices.js')."\n".file_get_contents(__DIR__.'/frame-effects.js').'</script>';
}
