<?php
defined('ABSPATH') || exit;
// Only explicit MondoPlay AJAX reads, using the existing customer state.
function mp2_screen_snapshot(){
 $s=mpts_state();$r=mptr_state();$uid=get_current_user_id();$weeks=$r['weeks']??[];
 return ['team'=>$s['team']??'','logged'=>!empty($s['logged']),'streak'=>(int)($s['streak']??0),'flame_preview'=>!empty($s['flame_preview']),'checked'=>!empty($s['checked']),'today'=>$s['today']??'','days'=>$s['days']??[],'week'=>$s['week']??'','scores'=>$s['scores']??[],'nonce'=>$s['nonce']??'','rewardNonce'=>$r['nonce']??'','enabled'=>!empty($r['enabled']),'daily'=>$uid?mp2_mission_daily($uid):[],'weekly'=>$uid?mp2_mission_weekly($uid):[],'history'=>$r['history']??[],'weeks'=>$weeks,'balance'=>array_sum(array_map(static fn($w)=>max(0,(int)($w['remaining']??0)),$weeks)),'can_choose'=>!empty($s['can_choose'])];
}
function mp2_screen_feed(){
 global $wpdb;
 $t=mptr_table();$day=mpts_today();$a=$day->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');$b=$day->modify('+1 day')->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');
 $rows=$wpdb->get_results($wpdb->prepare("SELECT id,user_id,prize,value,created_at,status FROM $t WHERE kind='spin' AND ((prize='voucher' AND status='issued') OR (prize='snack' AND status IN ('pending','issued'))) AND created_at >= %s AND created_at < %s ORDER BY CASE WHEN prize='snack' OR value>=20000 THEN 0 ELSE 1 END,id DESC LIMIT 30",$a,$b),ARRAY_A);
 if($wpdb->last_error)throw new RuntimeException('Chưa tải được thông báo quà.');
 $out=[];foreach((array)$rows as $r){
  $name=mplb_name((int)$r['user_id']);$name=mb_substr($name,0,1).'***';
  $gift=$r['prize']==='snack';
  $out[]=['id'=>(int)$r['id'],'name'=>$name,'label'=>$gift?mptr_snack_name((int)$r['value']):'Voucher '.number_format_i18n((int)$r['value']).'đ','big'=>$gift||(int)$r['value']>=20000,'pending'=>$r['status']==='pending','time'=>wp_date('H:i',strtotime($r['created_at'].' UTC'),new DateTimeZone('Asia/Ho_Chi_Minh'))];
 }
 usort($out,static fn($x,$y)=>($y['big']<=>$x['big'])?:($y['id']<=>$x['id']));
 return $out;
}
function mp2_screen_read(){
 nocache_headers();
 try{
  $uid=get_current_user_id();$out=[];
  if($uid&&isset($_POST['private'])&&$_POST['private']==='1'&&check_ajax_referer('mp2_screen','nonce',false))$out['state']=mp2_screen_snapshot();
  try{$out['rank']=mplb_data(0,$uid);}catch(Throwable $e){}
  try{$out['feed']=mp2_screen_feed();}catch(Throwable $e){}
  try{$out['scores']=mptr_results(mptr_week())['scores'];}catch(Throwable $e){}
  wp_send_json_success($out);
 }catch(Throwable $e){wp_send_json_error(['message'=>'Chưa đồng bộ được dữ liệu.'],503);}
}
add_action('wp_ajax_mp2_screen_read','mp2_screen_read');
add_action('wp_ajax_nopriv_mp2_screen_read','mp2_screen_read');
