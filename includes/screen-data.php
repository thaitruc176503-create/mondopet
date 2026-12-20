<?php
defined('ABSPATH') || exit;
// Only explicit MondoPlay AJAX reads, using the existing customer state.

// Private reward inventory: independent of the 20 recent spin/mission events.
function mp2_reward_inventory($uid,$before=0){
 global $wpdb;$t=mptr_table();
 $sql="SELECT id,week,prize,value,code,status,created_at FROM $t WHERE user_id=%d AND prize IN ('voucher','winner_voucher','snack','top_gift')";
 $args=[$uid];if($before>0){$sql.=' AND id < %d';$args[]=$before;}
 $rows=$wpdb->get_results($wpdb->prepare($sql.' ORDER BY id DESC LIMIT 31',...$args),ARRAY_A);
 if($wpdb->last_error||!is_array($rows))throw new RuntimeException('Chưa tải được kho quà.');
 $more=count($rows)>30;$rows=array_slice($rows,0,30);
 foreach($rows as &$r){
  $r['id']=(int)$r['id'];$r['value']=(int)$r['value'];$r['label']='';$r['state_label']='';
  if($r['prize']==='snack'){
   $r['code']='';$r['label']=mptr_snack_name($r['value']);$expiry=mptr_gift_expiry($r);
   $r['expiry']=$expiry?wp_date('d/m/Y',$expiry,new DateTimeZone('Asia/Ho_Chi_Minh')):'';
   $r['state_label']=$r['status']==='fulfilled'?'Đã nhận quà':($r['status']==='reserved'?'Đã giữ cho đơn hàng':($r['status']==='pending'&&$expiry&&$expiry<=time()?'Đã hết hạn':($r['status']==='pending'?'Phiếu quà đang chờ nhận':$r['status'])));
  }elseif(in_array($r['prize'],['voucher','winner_voucher'],true)){
   $r['label']=$r['prize']==='winner_voucher'?'Voucher '.$r['value'].'%':'Voucher '.number_format_i18n($r['value']).'đ';
   $r['state_label']=$r['status']==='pending'?'Đang chờ cấp mã':'Chưa xác minh được mã';
   if($r['status']==='issued'&&$r['code']&&class_exists('WC_Coupon')){
    try{
     $cid=wc_get_coupon_id_by_code($r['code']);$c=$cid?new WC_Coupon($cid):null;
     if($c&&$c->get_id()&&(int)$c->get_meta('_mptr_reward_id')===$r['id']&&get_post_status($cid)==='publish'){
      $expiry=$c->get_date_expires();$r['expiry']=$expiry?wp_date('d/m/Y',$expiry->getTimestamp(),new DateTimeZone('Asia/Ho_Chi_Minh')):'';
      $r['state_label']=$expiry&&$expiry->getTimestamp()<=time()?'Đã hết hạn':($c->get_usage_limit()&&$c->get_usage_count()>=$c->get_usage_limit()?'Đã sử dụng':'Có thể sử dụng');
     }
    }catch(Throwable $e){}
   }
   if($r['state_label']!=='Có thể sử dụng')$r['code']='';
  }else{$r['code']='';$r['label']='Quà bảng xếp hạng';$r['state_label']=$r['status']==='fulfilled'?'Đã nhận quà':($r['status']==='pending'?'Chờ nhận quà':$r['status']);}
 }unset($r);
 return ['rows'=>$rows,'next'=>$more?(int)end($rows)['id']:0];
}
function mp2_reward_inventory_ajax(){
 nocache_headers();if(!is_user_logged_in()||!check_ajax_referer('mp2_screen','nonce',false))wp_send_json_error(['message'=>'Vui lòng đăng nhập lại.'],403);
 try{wp_send_json_success(mp2_reward_inventory(get_current_user_id(),absint($_POST['before']??0)));}
 catch(Throwable $e){wp_send_json_error(['message'=>'Chưa tải được kho quà.'],503);}
}
add_action('wp_ajax_mp2_reward_inventory','mp2_reward_inventory_ajax');

function mp2_screen_shield_state(){
  return ['dog'=>mp2_live14_shields('dog'),'cat'=>mp2_live14_shields('cat'),'cap'=>(int)mp2_live14_config()['legacy_limits']['shield_cap']];
}
/* Same eligibility and remaining balance as the transactional spin route.
 * No new reward rows, no inferred credits, no verification bypass. */
function mp2_screen_live_weeks($uid,$existing=[]){
 if(!$uid||!mpw_customer($uid))return ['weeks'=>[],'balance'=>null,'valid'=>false];
 global $wpdb;
 try{
  $settings=mptr_settings();$allowed=mpe_live_weeks($uid);$out=[];
  if(!is_array($allowed)||$wpdb->last_error)throw new RuntimeException('Chưa đọc được tuần thưởng.');
  foreach($allowed as $week){
   if(!is_string($week)||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$week))continue;
   $e=mptr_eligible($uid,$week,$settings);
   if($wpdb->last_error||!is_array($e)||!isset($e['remaining'])||!is_numeric($e['remaining']))throw new RuntimeException('Chưa đọc được số lượt.');
   $row=[];foreach($existing as $w)if(($w['week']??'')===$week){$row=$w;break;}
   $out[]=array_merge($row,$e,['week'=>$week,'remaining'=>max(0,(int)$e['remaining'])]);
  }
  return ['weeks'=>$out,'balance'=>array_sum(array_column($out,'remaining')),'valid'=>true];
 }catch(Throwable $e){return ['weeks'=>is_array($existing)?$existing:[],'balance'=>null,'valid'=>false];}
}
function mp2_screen_snapshot(){
 $s=mpts_state();$r=mptr_state();$battle=mp2_r94_battle_snapshot();$battle['shields']['cap']=(int)mp2_live14_config()['legacy_limits']['shield_cap'];$uid=get_current_user_id();$ledger=mp2_screen_live_weeks($uid,$r['weeks']??[]);$weeks=$ledger['weeks'];$customer=$uid&&mpw_customer($uid);$verified=$customer&&mpp_verified($uid);
 return ['team'=>$s['team']??'','logged'=>!empty($s['logged']),'streak'=>(int)($s['streak']??0),'flame_preview'=>!empty($s['flame_preview']),'checked'=>!empty($s['checked']),'today'=>$s['today']??'','days'=>$s['days']??[],'week'=>$s['week']??'','scores'=>$battle['scores'],'shields'=>$battle['shields'],'score_week'=>$battle['score_week'],'nonce'=>$s['nonce']??'','rewardNonce'=>$r['nonce']??'','prizes'=>$r['prizes']??[],'enabled'=>!empty($r['enabled']),'daily'=>$uid?mp2_mission_daily($uid):[],'weekly'=>$uid?mp2_mission_weekly($uid):[],'history'=>$r['history']??[],'weeks'=>$weeks,'balance'=>$ledger['balance'],'balance_verified'=>$ledger['valid'],'customer'=>(bool)$customer,'verified'=>(bool)$verified,'can_choose'=>!empty($s['can_choose']),'care_product'=>$uid?mp2_care_product_url():''];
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

// Use precisely the same ranking and tie order as the original leaderboard.
// Profile fields are read-only; never expose email, user ID or private metadata.
function mp2_rank_profile($entry,$uid){
 global $wpdb;
 [$teams]=mpts_tables();
 $team=(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $teams WHERE user_id=%d",$uid));
 if(in_array($team,['dog','cat'],true))$entry['team']=$team;
 $frame=(string)get_user_meta($uid,'mpp_avatar_frame',true);
 $entry['avatar']=esc_url_raw(mpp_avatar($uid));
 $entry['frame']=in_array($frame,['dog','cat','xmas'],true)&&mpp_frame_allowed($frame,$team,0)?$frame:'none';
 return $entry;
}
function mp2_screen_rank($uid){
 global $wpdb;$week=mptr_week();$sql=mplb_sql($week);
 $rows=$wpdb->get_results("SELECT * FROM ($sql) ranked ORDER BY points DESC,user_id ASC LIMIT 10");
 if($wpdb->last_error)throw new RuntimeException('Chưa tải được bảng xếp hạng.');
 $list=[];$self=null;
 foreach((array)$rows as $i=>$r){
  $entry=mp2_rank_profile(mplb_entry($r,$i+1,$uid),(int)$r->user_id);
  $list[]=$entry;if($entry['self'])$self=$entry;
 }
 if($uid&&!$self&&mpw_customer($uid)){
  $r=$wpdb->get_row($wpdb->prepare("SELECT * FROM ($sql) ranked WHERE user_id=%d",$uid));
  if($wpdb->last_error)throw new RuntimeException('Chưa tải được điểm cá nhân.');
  if($r){
   $rank=1+(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM ($sql) ranked WHERE points>%d OR (points=%d AND user_id<%d)",(int)$r->points,(int)$r->points,$uid));
   if($wpdb->last_error)throw new RuntimeException('Chưa tải được vị trí cá nhân.');
   $self=mp2_rank_profile(mplb_entry($r,$rank,$uid),$uid);
  }else $self=mp2_rank_profile(['rank'=>null,'name'=>mplb_name($uid),'points'=>0,'streak'=>mplb_streak($uid),'team'=>'','self'=>true],$uid);
 }
 return ['week'=>$week,'end'=>mptr_end($week),'rows'=>$list,'self'=>$self,'logged'=>!!$uid];
}

function mp2_screen_read(){
 nocache_headers();
 try{
  $uid=get_current_user_id();$out=['event_clock'=>mp2_event_clock()];try{$out['live_ready']=mp2_live14_open_status()['ready'];}catch(Throwable $e){$out['live_ready']=false;}
  if(isset($_POST['private'])&&$_POST['private']==='1'){if(!$uid||!check_ajax_referer('mp2_screen','nonce',false))wp_send_json_error(['message'=>'Phiên đăng nhập đã hết hạn. Tải lại trang.'],403);$out['state']=mp2_screen_snapshot();}
  try{$out['rank']=mp2_screen_rank($uid);}catch(Throwable $e){}
  try{$out['feed']=mp2_screen_feed();}catch(Throwable $e){}
  try{$battle=$out['state']??mp2_r94_battle_snapshot();$out['scores']=$battle['scores'];$out['shields']=$battle['shields'];$out['score_week']=$battle['score_week'];$out['shields']['cap']=(int)mp2_live14_config()['legacy_limits']['shield_cap'];}catch(Throwable $e){}
  wp_send_json_success($out);
 }catch(Throwable $e){wp_send_json_error(['message'=>'Chưa đồng bộ được dữ liệu.'],503);}
}
add_action('wp_ajax_mp2_screen_read','mp2_screen_read');
add_action('wp_ajax_nopriv_mp2_screen_read','mp2_screen_read');

/* Giftcode uses the existing Seller Center campaign, limit and reward ledger.
 * Giftcodes are separate from daily and weekly mission caps. */
function mp2_screen_giftcode_redeem(){
 nocache_headers();
 if(!is_user_logged_in()||!check_ajax_referer('mp2_screen','nonce',false))wp_send_json_error(['message'=>'Đăng nhập lại để nhập Giftcode.'],403);
 try{
  if(!function_exists('mpg_redeem')||!function_exists('mptr_lock'))throw new RuntimeException('Giftcode chưa sẵn sàng.');
  $raw=wp_unslash($_POST['code']??'');
  if(!is_string($raw)||strlen($raw)>64)throw new RuntimeException('Code không hợp lệ.');
  $uid=get_current_user_id();
  $result=mptr_lock(static function()use($uid,$raw){return mpg_redeem($uid,$raw);});
  $out=['result'=>$result];try{$out['state']=mp2_screen_snapshot();}catch(Throwable $e){}
  wp_send_json_success($out);
 }catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa xác nhận được Giftcode. Kiểm tra số lượt và thử lại.'],400);}
}
add_action('wp_ajax_mp2_giftcode','mp2_screen_giftcode_redeem');

