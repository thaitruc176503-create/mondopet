<?php
defined('ABSPATH') || exit;
/* Adapt only existing reward-state and daily/weekly mission requests.
 * No database query filter; no changes to old balance, gift or login functions. */
function mp2_shared_reward_state(){
 $state=mp2_sync_race_state(mptr_state());$uid=get_current_user_id();
 if($uid){$state['daily']=mp2_mission_daily($uid);$state['missions']=mp2_mission_weekly($uid);}else{foreach($state['daily']['tasks'] as &$t){$t['value']=mp2_mission_values()['daily'][(int)$t['id']];$t['prize']='mission_credit';}unset($t);}
 return $state;
}
function mp2_shared_mission_read(){
 nocache_headers();$uid=get_current_user_id();
 try{
  if($uid&&mpw_ref_join_pending($uid)&&mpp_verified($uid)&&!mpp_has_grant($uid,'ref_join'))mptr_lock(fn()=>mpw_ref_join_grant($uid));
  wp_send_json_success(mp2_shared_reward_state());
 }catch(Throwable $e){wp_send_json_error(['message'=>'Chưa đồng bộ được nhiệm vụ. Vui lòng thử lại.'],503);}
}
add_action('wp_ajax_mptr_state','mp2_shared_mission_read',-5);
add_action('wp_ajax_nopriv_mptr_state','mp2_shared_mission_read',-5);
function mp2_shared_mission_action(){
 $op=$_POST['op']??'';if(!in_array($op,['daily','mission'],true))return;
 nocache_headers();
 if(!is_user_logged_in()||!check_ajax_referer('mptr_action','nonce',false))wp_send_json_error(['message'=>'Vui lòng đăng nhập lại.'],403);
 try{
  $uid=get_current_user_id();$which=$op==='daily'?'daily':'weekly';$id=absint($_POST['mission']??0);
  $period=sanitize_text_field(wp_unslash($_POST[$op==='daily'?'date':'week']??''));
  $answer=wp_unslash($_POST['answer']??'');
  $result=mp2_mission_claim($uid,$which,$id,$period,$answer);
  $state=mp2_shared_reward_state();
  wp_send_json_success(['result'=>$result,'state'=>$state]);
 }catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa xử lý được nhiệm vụ. Vui lòng thử lại.'],400);}
}
add_action('wp_ajax_mptr_action','mp2_shared_mission_action',-5);
/* Legacy rewards.js is inlined by Team & Streak. Update only its exact copy;
 * leave all legacy HTML, account dialogs and handlers intact. */
function mp2_shared_mission_copy($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300)return $html;
 if(!str_contains($html,'function renderDaily(message)')||!str_contains($html,'function renderMissions(message)'))return $html;
 if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html))return $html;
 return strtr($html,[
  'Điểm đã nhận cộng dồn đến hết tuần.'=>'Lượt quay đã nhận được ghi vào tài khoản.',
  "t.id===1?'+10 điểm tổng':'+'+t.value+' điểm đội'"=>"'+'+t.value+' lượt quay'",
  'Điểm danh +1 và thưởng nhiệm vụ +9 điểm.'=>'Điểm danh và nhận +2 lượt quay; điểm cũ được giữ nguyên.',
  'Điểm khi lấy link;'=>'Nhận lượt khi lấy link;',
  'Nhận thêm 9 điểm'=>'Nhận +2 lượt',
  'Điểm danh & nhận điểm'=>'Điểm danh & nhận lượt',
  'Lấy link & nhận điểm'=>'Lấy link & nhận lượt',
  'Mỗi bạn mới hợp lệ được +1 lượt quay'=>'Giới thiệu bạn hợp lệ: tối đa +5 lượt/tuần',
  "'+1 lượt/bạn'"=>"'Tối đa +5 lượt/tuần'",
  'bạn nhận +1 lượt, người được mời'=>'bạn nhận tối đa +5 lượt/tuần, người được mời'
 ]);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||is_preview()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mp']??'')==='seller'||($_GET['mondoplay']??'')==='1'||($_GET['mpgame']??'')==='1')return;
 $early=($_GET['mpe_join']??'')==='1';
 $path=wp_parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);$root=wp_parse_url(home_url('/'),PHP_URL_PATH);
 if(!$early&&rtrim((string)$path,'/')!==rtrim((string)$root,'/')&&!(function_exists('mpp_account_route')&&mpp_account_route()))return;
 ob_start('mp2_shared_mission_copy');
},-32000);
