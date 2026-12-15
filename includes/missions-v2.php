<?php
defined('ABSPATH') || exit;
// Campaign 2: separate slot namespace; no rewriting historical awards.
function mp2_mission_values(){return ['daily'=>[1=>2,2=>2,3=>8,4=>3,5=>15],'weekly'=>[1=>10,2=>10,3=>10,4=>5,5=>5,6=>10]];}
function mp2_mission_rows($uid,$week){global $wpdb;$rows=mptr_rows($uid,$week);if($wpdb->last_error)throw new RuntimeException('Chưa đọc được sổ lượt.');return array_values(array_filter($rows,static fn($r)=>$r['kind']==='mission'&&$r['prize']==='mission_credit'&&$r['status']==='issued'));}
function mp2_mission_credit($rows,$slot){$sum=0;foreach($rows as $r)if((int)$r['slot']===$slot)$sum+=max(0,(int)$r['value']);return $sum;}
function mp2_mission_done($rows,$slot){foreach($rows as $r)if((int)$r['slot']===$slot)return true;return false;}
function mp2_mission_usage($rows,$which,$base=0){
 $used=0;$referral=0;
 foreach($rows as $r){$slot=(int)$r['slot'];$value=max(0,(int)$r['value']);
  if($which==='daily'&&$slot>=410000+$base+1&&$slot<=410000+$base+5)$used+=$value;
  elseif($which==='weekly'){
   if($slot>=420001&&$slot<=420006)$used+=$value;
   elseif($slot>430000&&$slot<1000000){$used+=$value;$referral+=$value;}
  }
 }
 $cap=$which==='daily'?30:50;
 return ['cap'=>$cap,'earned'=>$used,'remaining'=>max(0,$cap-$used),'referral'=>$referral];
}
function mp2_mission_daily($uid){
 $d=mpd_state($uid);$rows=mp2_mission_rows($uid,$d['week']);$vals=mp2_mission_values()['daily'];$usage=mp2_mission_usage($rows,'daily',(int)$d['base']);$d['done']=0;
 foreach($d['tasks'] as &$task){$id=(int)$task['id'];$slot=410000+$d['base']+$id;$task['claimed']=mp2_mission_done($rows,$slot);$task['value']=$task['claimed']?mp2_mission_credit($rows,$slot):min($vals[$id],$usage['remaining']);$task['prize']='mission_credit';
  if($id===1)$task['label']='Cho Laiky/Mơ ăn sáng';elseif($id===2)$task['label']='Dạo quanh cửa hàng';elseif($id===4)$task['label']='Gọi đồng minh chi viện';
  if($id<5&&$task['claimed'])$d['done']++;
 }unset($task);
 $d['cap']=$usage['cap'];$d['earned']=$usage['earned'];$d['remaining']=$usage['remaining'];return $d;
}
function mp2_mission_weekly($uid){
 $w=mpw_state($uid);$rows=mp2_mission_rows($uid,$w['week']);$vals=mp2_mission_values()['weekly'];$usage=mp2_mission_usage($rows,'weekly');$done=0;$total=0;
 foreach($w['tasks'] as &$t){$id=(int)$t['id'];$t['prize']='mission_credit';
  if($id===4){$total++;$confirmed=max(0,(int)($t['confirmed']??0));$received=$usage['referral'];$available=min($usage['remaining'],max(0,$vals[4]-$received),max(0,$confirmed*$vals[4]-$received));$t['available']=$available;$t['received']=$received;$t['value']=$received>0&&!$available?$received:($available?:min($vals[4],$usage['remaining']));$t['per_friend']=$vals[4];$t['claimed']=$received>0&&!$available;$t['progress']=min(1,$confirmed);$t['target']=1;if($received>0)$done++;
  }else{$slot=420000+$id;$t['claimed']=mp2_mission_done($rows,$slot);$t['value']=$t['claimed']?mp2_mission_credit($rows,$slot):min($vals[$id],$usage['remaining']);if($id!==6){$total++;if($t['claimed'])$done++;}}
 }unset($t);
 foreach($w['tasks'] as &$t)if((int)$t['id']===6){$t['target']=$total;$t['progress']=$done;}unset($t);
 $w['cap']=$usage['cap'];$w['earned']=$usage['earned'];$w['remaining']=$usage['remaining'];return $w;
}
function mp2_mission_claim($uid,$which,$id,$period,$answer=''){
 global $wpdb;
 return mptr_lock(function()use($uid,$which,$id,$period,$answer,$wpdb){
  if(!mptr_settings()['enabled']||!mpw_customer($uid)||!mpp_verified($uid))throw new RuntimeException('Xác minh tài khoản trước khi nhận lượt.');
  [$t,$d]=mpts_tables();$team=(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $t WHERE user_id=%d",$uid));if($wpdb->last_error||!in_array($team,['dog','cat'],true))throw new RuntimeException('Chọn đội trước khi nhận lượt.');
  if($which==='daily'){
   $s=mp2_mission_daily($uid);if($s['date']!==$period)throw new RuntimeException('Ngày mới đã bắt đầu. Tải lại nhiệm vụ.');$week=$s['week'];$slot=410000+$s['base']+$id;
  }elseif($which==='weekly'){
   $s=mp2_mission_weekly($uid);if($s['week']!==$period)throw new RuntimeException('Tuần mới đã bắt đầu. Tải lại nhiệm vụ.');$week=$s['week'];$slot=420000+$id;
  }else throw new RuntimeException('Nhiệm vụ không hợp lệ.');
  $task=null;foreach($s['tasks'] as $x)if((int)$x['id']===$id){$task=$x;break;}
  if(!$task||$task['claimed'])throw new RuntimeException('Nhiệm vụ không hợp lệ hoặc đã nhận lượt.');
  $value=(int)$task['value'];
  if($value<1||empty($s['remaining']))throw new RuntimeException('Đã đạt giới hạn nhiệm vụ trong kỳ này.');
  if($which==='daily'){
   if(!in_array($id,[1,2,4],true)&&!$s['tasks'][0]['claimed'])throw new RuntimeException('Hoàn thành điểm danh trước nhé.');
   if($id===2&&!mp2_care_verify($uid,$s['date'],$answer))throw new RuntimeException('Mở trang sản phẩm và xem đủ 10 giây để nhận lượt.');
   if($id===3&&(!is_string($answer)||!preg_match('/^[0-2]$/D',$answer)||(int)$answer!==mpd_quiz($s['date'])[2]))throw new RuntimeException('Chưa đúng rồi, Sen thử lại nhé!');
   if($id===5&&$s['done']<4)throw new RuntimeException('Hoàn thành đủ 4 nhiệm vụ để mở rương.');
   if($id===1){$ok=$wpdb->query($wpdb->prepare("INSERT IGNORE INTO $d (user_id,day,team) VALUES (%d,%s,%s)",$uid,$s['date'],$team));if($ok===false)throw new RuntimeException('Chưa lưu được điểm danh.');}
   $locked=(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $d WHERE user_id=%d AND day=%s",$uid,$s['date']));if($wpdb->last_error||(!in_array($id,[2,4],true)&&$locked!==$team)||($locked!==''&&$locked!==$team)||mpd_clock()['date']!==$period)throw new RuntimeException('Điểm danh hoặc ngày chưa khớp.');
  }else{
   if($id===4){$n=(int)$task['confirmed'];$value=(int)$task['available'];if($n<1||$n>=570000||$value<1)throw new RuntimeException('Chưa có lượt giới thiệu mới.');$slot=430000+$n;}
   elseif($task['progress']<$task['target'])throw new RuntimeException('Chưa hoàn thành nhiệm vụ.');
   if(mptr_week()!==$period)throw new RuntimeException('Tuần mới đã bắt đầu.');
  }
  if($value<1||$value>(int)$s['remaining']||$value>50)throw new RuntimeException('Mức thưởng không hợp lệ.');
  // The legacy unique key (user,week,kind,slot) prevents double claim even on retries.
  mptr_award($uid,$week,'mission',$slot,'mission_credit',$value,0);
  return ['message'=>'Đã cộng '.$value.' lượt quay vào tài khoản.','label'=>'+'.$value.' lượt quay','reward'=>['prize'=>'mission_credit','value'=>$value,'status'=>'issued','code'=>'']];
 });
}
function mp2_mission_ajax(){nocache_headers();if(!is_user_logged_in()||!check_ajax_referer('mp2_screen','nonce',false))wp_send_json_error(['message'=>'Đăng nhập lại để nhận lượt.'],403);try{$which=sanitize_key(wp_unslash($_POST['which']??''));$id=absint($_POST['mission']??0);$period=sanitize_text_field(wp_unslash($_POST['period']??''));$answer=wp_unslash($_POST['answer']??'');$result=mp2_mission_claim(get_current_user_id(),$which,$id,$period,$answer);$out=['result'=>$result];try{$out['state']=mp2_screen_snapshot();}catch(Throwable $e){}wp_send_json_success($out);}catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa nhận được lượt. Vui lòng thử lại.'],400);}}
add_action('wp_ajax_mp2_mission_claim','mp2_mission_ajax');
