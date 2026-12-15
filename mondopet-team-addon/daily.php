<?php
/** Daily missions: same reward ledger, week totals and serialized award lock. */
if (!defined('ABSPATH')) exit;
function mpd_clock($date=null){$day=$date??mpts_today();return ['date'=>$day->format('Y-m-d'),'week'=>$day->modify('monday this week')->format('Y-m-d'),'base'=>((int)$day->format('N')-1)*10];}
function mpd_quiz($date){
 $bank=[
 ['Chó mèo nên luôn có sẵn thứ gì?',['Nước sạch','Nước ngọt','Trà sữa'],0],
 ['Khi đưa chó đi dạo nơi công cộng, nên dùng gì?',['Dây dắt phù hợp','Dây điện','Không cần dây dắt'],0],
 ['Vật nào phù hợp để mèo cào móng?',['Dây sạc','Trụ cào móng','Rèm cửa'],1],
 ['Khi mèo muốn nghỉ ngơi, nên làm gì?',['Đánh thức liên tục','Bắt bế','Để mèo nghỉ nơi yên tĩnh'],2],
 ['Đồ chơi thú cưng bị rách và lộ chi tiết nhỏ nên làm gì?',['Thay hoặc bỏ đồ chơi hỏng','Tiếp tục cho chơi','Cho ăn phần bị rách'],0],
 ['Nơi đặt bát nước nên như thế nào?',['Nơi dễ tiếp cận, sạch sẽ','Bên cạnh chất tẩy rửa','Nơi không thể với tới'],0],
 ['Khi gặp một chú chó lạ, nên làm gì trước khi vuốt ve?',['Ôm ngay','Hỏi người chăm sóc và quan sát chú chó','Chạy theo'],1],
 ['Khay cát của mèo cần được làm gì thường xuyên?',['Đổ thêm nước ngọt','Che kín cả ngày','Dọn sạch'],2],
 ['Khi chọn đồ chơi cho chó mèo, nên ưu tiên gì?',['Kích cỡ phù hợp và an toàn','Chi tiết dễ nuốt','Vật sắc nhọn'],0],
 ['Khi thú cưng ăn xong, nên làm gì với bát ăn?',['Để bẩn nhiều ngày','Rửa sạch thường xuyên','Cho vào chỗ chứa hóa chất'],1],
 ['Khi chó mèo có dấu hiệu bất thường kéo dài, nên hỏi ai?',['Bác sĩ thú y','Người bán đồ điện','Không cần hỏi ai'],0],
 ['Khi trời nóng, thú cưng nên được nghỉ ở đâu?',['Trong xe đóng kín','Ngoài nắng gắt','Nơi mát, thông thoáng và có nước'],2],
 ['Khi làm quen với mèo mới, nên làm gì?',['Cho mèo thời gian thích nghi','Ép mèo tiếp xúc ngay','Đuổi bắt mèo'],0],
 ['Chọn thức ăn cho thú cưng nên dựa vào điều gì?',['Màu bao bì','Loài, độ tuổi và nhu cầu dinh dưỡng','Hình quảng cáo'],1],
 ];$n=(int)floor((new DateTimeImmutable($date.' 00:00:00',new DateTimeZone('UTC')))->getTimestamp()/86400);return $bank[(($n%count($bank))+count($bank))%count($bank)];
}
function mpd_values(){return [1=>9,2=>5,3=>5,4=>5,5=>10];}
function mpd_slots($uid,$clock){global $wpdb;$t=mptr_table();return array_map('intval',(array)$wpdb->get_col($wpdb->prepare("SELECT slot FROM $t WHERE user_id=%d AND week=%s AND kind='daily' AND status='issued' AND slot BETWEEN %d AND %d",$uid,$clock['week'],$clock['base']+1,$clock['base']+5)));}
function mpd_state($uid){global $wpdb;$c=mpd_clock();$valid=$uid&&mpw_customer($uid);$verified=$valid&&mpp_verified($uid);[$t,$d]=mpts_tables();$team=$valid?(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $t WHERE user_id=%d",$uid)):'';$checked=$valid&&!!$wpdb->get_var($wpdb->prepare("SELECT team FROM $d WHERE user_id=%d AND day=%s",$uid,$c['date']));$slots=$valid?mpd_slots($uid,$c):[];$labels=[1=>'🔥 Điểm danh giữ lửa',2=>'📣 Cổ vũ đội của bạn',3=>'🧠 Câu đố thú cưng',4=>'🔗 Lấy link mời bạn',5=>'🎁 Rương quà hằng ngày'];$tasks=[];$done=0;foreach(mpd_values() as $id=>$value){$claimed=in_array($c['base']+$id,$slots,true);$tasks[]=['id'=>$id,'label'=>$labels[$id],'value'=>$value,'claimed'=>$claimed];if($id<5&&$claimed)$done++;}[$question,$choices]=mpd_quiz($c['date']);return array_merge($c,['verified'=>(bool)$verified,'customer'=>(bool)$valid,'team'=>$team,'checked'=>(bool)$checked,'tasks'=>$tasks,'done'=>$done,'quiz'=>['question'=>$question,'choices'=>$choices],'referral'=>$verified?mpw_ref_url($uid):'']);}
// Must run inside mptr_lock. Date is supplied by the server and stale clients cannot claim a new day.
function mpd_claim($uid,$id,$date,$answer){global $wpdb;$c=mpd_clock();$values=mpd_values();if($date!==$c['date'])throw new RuntimeException('Ngày mới đã bắt đầu. Hãy tải lại nhiệm vụ.');if(!isset($values[$id]))throw new RuntimeException('Nhiệm vụ không hợp lệ.');if(!mpw_customer($uid)||!mpp_verified($uid))throw new RuntimeException('Xác minh email để nhận thưởng nhiệm vụ ngày.');[$t,$d]=mpts_tables();$team=(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $t WHERE user_id=%d",$uid));if(!in_array($team,['dog','cat'],true))throw new RuntimeException('Chọn Team Chó hoặc Team Mèo trước.');$slots=mpd_slots($uid,$c);$slot=$c['base']+$id;if(in_array($slot,$slots,true))throw new RuntimeException('Bạn đã nhận điểm nhiệm vụ này hôm nay.');
 if($id===1){$ok=$wpdb->query($wpdb->prepare("INSERT IGNORE INTO $d (user_id,day,team) VALUES (%d,%s,%s)",$uid,$c['date'],$team));if($ok===false)throw new RuntimeException('Chưa lưu được điểm danh.');}
 else{if(!in_array($c['base']+1,$slots,true))throw new RuntimeException('Hoàn thành nhiệm vụ giữ lửa trước nhé.');}
 $locked=(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $d WHERE user_id=%d AND day=%s",$uid,$c['date']));if($locked!==$team)throw new RuntimeException('Đội không khớp với lần điểm danh hôm nay.');
 if($id===3&&(!is_string($answer)||!preg_match('/^[0-2]$/D',$answer)||(int)$answer!==mpd_quiz($c['date'])[2]))throw new RuntimeException('Chưa đúng rồi, Sen thử lại nhé!');
 if($id===5){foreach([1,2,3,4] as $required)if(!in_array($c['base']+$required,$slots,true))throw new RuntimeException('Hoàn thành đủ 4 nhiệm vụ để mở rương.');}
 if(mpd_clock()['date']!==$c['date'])throw new RuntimeException('Ngày mới đã bắt đầu. Hãy tải lại nhiệm vụ.');
 $prize='team_points_'.$team;mptr_award($uid,$c['week'],'daily',$slot,$prize,$values[$id],0);return ['message'=>'Đã cộng điểm cho đội.','label'=>'+'.$values[$id].' điểm đội','reward'=>['prize'=>$prize,'value'=>$values[$id],'status'=>'issued','code'=>'']];
}
