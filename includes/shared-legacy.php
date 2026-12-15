<?php
defined('ABSPATH') || exit;
/* Shared legacy ledger bridge, verified against Team & Streak 1.2.49 source.
 * No replacement of customer records or historical rewards.
 */
add_filter('option_mptr_settings',function($s){
 if(!is_array($s)||!function_exists('mpe_sales_closed')||!mpe_sales_closed())return $s;
 $s['welcome_signup']=50;
 return $s;
},20);
// Preserve stored settings; new verified registrations use the approved 50 spins.
function mp2_daily_credit_locked($uid,$date,$daily=false){
 global $wpdb;
 if(!function_exists('mpd_state')||!function_exists('mptr_award')||!function_exists('mptr_eligible'))throw new RuntimeException('Chưa kết nối được sổ thưởng.');
 $d=mpd_state($uid);$s=mptr_settings();
 if(!$d['customer']||!$d['verified']||!in_array($d['team'],['dog','cat'],true))throw new RuntimeException('Xác minh email và chọn đội trước.');
 if($date!==$d['date']||$d['week']!==mptr_week())throw new RuntimeException('Ngày đã thay đổi. Hãy tải lại.');
 if(empty($s['enabled']))throw new RuntimeException('Chương trình đang tạm dừng.');
 // Reuse original daily task, preserving its team points. Existing completed task is never duplicated.
 $task=$d['tasks'][0]??[];
 if(($task['id']??0)!==1)throw new RuntimeException('Chưa xác định được nhiệm vụ điểm danh.');
 if($daily){
  if(empty($task['claimed']))mpd_claim($uid,1,$date,'');
 }elseif(empty($d['checked'])){
  [, $day_table]=mpts_tables();
  $ok=$wpdb->query($wpdb->prepare("INSERT IGNORE INTO $day_table (user_id,day,team) VALUES (%d,%s,%s)",$uid,$date,$d['team']));
  if($ok===false)throw new RuntimeException('Chưa lưu được điểm danh.');
 }
 $after=mpd_state($uid);
 if(empty($after['checked']))throw new RuntimeException('Chưa xác nhận điểm danh.');
 // Slots 101..107 are disjoint from weekly mission slots 1..6.
 $slot=101+intdiv((int)$d['base'],10);$t=mptr_table();
 $id=$wpdb->get_var($wpdb->prepare("SELECT id FROM $t WHERE user_id=%d AND week=%s AND kind='mission' AND slot=%d",$uid,$d['week'],$slot));
 if($wpdb->last_error)throw new RuntimeException('Chưa kiểm tra được sổ thưởng.');
 if(!$id)mptr_award($uid,$d['week'],'mission',$slot,'mission_credit',10,0);
 return $after;
}
// Both check-in entry points use the same transaction and existing advisory lock.
function mp2_daily_credit($uid,$date,$daily=false){
 global $wpdb;
 return mptr_lock(function()use($uid,$date,$daily,$wpdb){
  $tables=[mpts_tables()[1],mptr_table()];
  foreach($tables as $table){
   $engine=$wpdb->get_var($wpdb->prepare("SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=%s",$table));
   if(strcasecmp((string)$engine,'InnoDB')!==0)throw new RuntimeException('Sổ điểm danh chưa sẵn sàng nhận thưởng mới.');
  }
  if($wpdb->query('START TRANSACTION')===false)throw new RuntimeException('Chưa mở được giao dịch.');
  try{
   $out=mp2_daily_credit_locked($uid,$date,$daily);
   if($wpdb->query('COMMIT')===false)throw new RuntimeException('Chưa xác nhận giao dịch.');
   return $out;
  }catch(Throwable $e){$wpdb->query('ROLLBACK');throw $e;}
 });
}
function mp2_native_check(){
 if(($_POST['op']??'')!=='check'||!function_exists('mptr_lock'))return;
 nocache_headers();$uid=get_current_user_id();
 if(!$uid||!check_ajax_referer('mpts_action','nonce',false))wp_send_json_error(['message'=>'Vui lòng đăng nhập lại.'],403);
 // Preserve original check-in eligibility for unverified and staff users; no bonus for them.
 if(!mpw_customer($uid)||!mpp_verified($uid)||empty(mptr_settings()['enabled']))return;
 try{mp2_daily_credit($uid,mpd_clock()['date']);wp_send_json_success(mpts_state());}
 catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa lưu được điểm danh.'],400);}
}
add_action('wp_ajax_mpts_action','mp2_native_check',0);
add_action('wp_ajax_mptr_action',function(){
 if(($_POST['op']??'')!=='daily'||(string)($_POST['mission']??'')!=='1'||!function_exists('mptr_lock'))return;
 nocache_headers();$uid=get_current_user_id();
 if(!$uid||!check_ajax_referer('mptr_action','nonce',false))wp_send_json_error(['message'=>'Vui lòng đăng nhập lại.'],403);
 try{$date=sanitize_text_field(wp_unslash($_POST['date']??''));mp2_daily_credit($uid,$date,true);wp_send_json_success(['result'=>['message'=>'Đã xác nhận điểm danh và 10 lượt của ngày hôm nay.','label'=>'+10 lượt/ngày','reward'=>['prize'=>'mission_credit','value'=>10,'status'=>'issued','code'=>'']],'state'=>mptr_state()]);}
 catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa lưu được điểm danh.'],400);}
},0);
// Remove the exact old lobby navigation injector from the rendered customer HTML.
// The old URL redirects to the canonical real wheel, no separate game records.
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpgame']??'')==='1'&&count($_GET)===1){wp_safe_redirect(home_url('/?mondoplay=1'),302);exit;}
 ob_start(function($html,$phase){
  if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false)return $html;
  if(!preg_match('~<body\b[^>]*class=["\x27][^"\x27]*\b(?:mp|mpe-live)\b~i',$html))return $html;
  if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html))return $html;
  $html=preg_replace('~<script id="mpg148-bridge">.*?</script>~is','',$html)??$html;
  $html=preg_replace('~<script src=["\x27][^"\x27]*mondopet-team-addon/play-vip\.js[^"\x27]*["\x27][^>]*></script>~is','',$html)??$html;
  $base=plugins_url('../assets/',__FILE__);
  $insert='<style>#mpvip-lobby{display:none!important}</style><script>window.MP2_REAL_GAME='.wp_json_encode(home_url('/?mondoplay=1'),JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';</script><script src="'.esc_url($base.'canonical-entry.js?v=1').'"></script>';
  return substr_replace($html,$insert,strripos($html,'</body>'),0);
 });
},-30000);
