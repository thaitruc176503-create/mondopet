<?php
defined('ABSPATH') || exit;
// A shared daily check-in card, backed by the existing verified-customer daily mission.
function mp2_early_check_state(){
 $uid=get_current_user_id();
 if(!$uid||!function_exists('mpd_state')||!function_exists('mpts_state'))return null;
 $d=mpd_state($uid);$s=mpts_state();
 return ['checked'=>!empty($d['checked']),'verified'=>!empty($d['verified']),'customer'=>!empty($d['customer']),'team'=>(string)($d['team']??''),'date'=>(string)($d['date']??''),'streak'=>isset($s['streak'])?max(0,(int)$s['streak']):null];
}
add_action('wp_ajax_mp2_daily_checkin',function(){
 nocache_headers();
 if(!check_ajax_referer('mp2_daily_checkin','nonce',false)||!get_current_user_id())wp_send_json_error(['message'=>'Phiên đăng nhập đã hết hạn.'],403);
 if(!function_exists('mptr_lock')||!function_exists('mpd_claim')||!function_exists('mptr_settings'))wp_send_json_error(['message'=>'Chưa kết nối được điểm danh.'],503);
 try{
  $data=mptr_lock(function(){
   $state=mp2_early_check_state();
   if(!$state||!$state['customer']||!$state['verified']||!in_array($state['team'],['dog','cat'],true))throw new RuntimeException('Xác minh email và chọn đội trước khi điểm danh.');
   $settings=mptr_settings();if(empty($settings['enabled']))throw new RuntimeException('Chương trình đang tạm dừng.');
   $date=sanitize_text_field(wp_unslash($_POST['date']??''));
   if($date!==$state['date'])throw new RuntimeException('Ngày đã thay đổi. Hãy tải lại trang.');
   if(!$state['checked'])mpd_claim(get_current_user_id(),1,$date,'');
   $after=mp2_early_check_state();if(!$after||!$after['checked'])throw new RuntimeException('Chưa xác nhận điểm danh.');
   return $after;
  });
  wp_send_json_success($data);
 }catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa xử lý được điểm danh.'],400);}
});
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 ob_start(function($html,$phase){
  if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||strpos($html,'mp2-early-fix')!==false)return $html;
  $launch=preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html);
  $early=($_GET['mpe_join']??'')==='1'&&preg_match('~<body\b[^>]*class=["\x27][^"\x27]*\bmpe-live\b~i',$html);
  if(!$launch&&!$early)return $html;
  $base=plugins_url('../assets/',__FILE__);
  $insert='<link id="mp2-early-fix" rel="stylesheet" href="'.esc_url($base.'early-fix.css?v=1').'">';
  if(!$early)return substr_replace($html,$insert,strripos($html,'</body>'),0);
  $state=null;try{$state=mp2_early_check_state();}catch(Throwable $e){}
  $config=['ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_daily_checkin'),'game'=>home_url('/?mondoplay=1'),'state'=>$state];
  $insert.='<script>window.MP2_EARLY='.wp_json_encode($config,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';</script><script src="'.esc_url($base.'early-fix.js?v=1').'"></script>';
  return substr_replace($html,$insert,strripos($html,'</body>'),0);
 });
},-26000);
