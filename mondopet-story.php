<?php
/**
 * Plugin Name: MondoPet Story
 * Description: Independent account-bound shop simulation, private owner pilot.
 * Version: 0.8.0
 */
defined('ABSPATH') || exit;
function mpstory_art_dir(){return WP_PLUGIN_DIR.'/mondopet-story-art/assets/';}
function mpstory_art_status(){
 $files=['shop-bg.png'=>[320,240],'char-thai.png'=>[32,64],'char-truc.png'=>[32,64],'char-laiky.png'=>[48,48],'char-mo.png'=>[32,32],'char-customer.png'=>[32,64],'prop-shelf.png'=>[64,64],'prop-oven.png'=>[64,64],'prop-counter.png'=>[96,64],'icon-ga-say.png'=>[32,32],'icon-tim-say.png'=>[32,32],'icon-mix.png'=>[32,32]];
 $ok=0;foreach($files as $file=>$size){$path=mpstory_art_dir().$file;$info=is_readable($path)?@getimagesize($path):false;if($info&&$info[0]===$size[0]&&$info[1]===$size[1]&&$info[2]===IMAGETYPE_PNG)$ok++;}
 return $ok.'/'.count($files).' PNG';
}
function mpstory_art_v2(){
 $names=['bg_shop','bg_market','bg_workshop','bg_shop_expanded','char_thai','char_truc','char_laiky','char_mo','char_tu1','char_tu2','char_ly','char_nga','char_trang','char_thao','char_phi','char_baby','mach_say','quay_tinh_tien','ke_hang','tu_bao_quan','ban_che_bien','xe_day','raw_ga','item_ga_say','item_tim_say','item_mix'];$out=[];
 foreach($names as $n){$file=$n.'.png';$path=WP_PLUGIN_DIR.'/mondopet-story-art-v2/assets/'.$file;if(is_readable($path)&&@getimagesize($path))$out[$file]=plugins_url('mondopet-story-art-v2/assets/'.$file);}
 return $out;
}
function mpstory_asset_urls(){
 $out=[];foreach(['bg_shop.png'=>'shop-bg.png','char_thai.png'=>'char-thai.png','char_truc.png'=>'char-truc.png','char_hanh.png'=>'char-customer.png','char_laiky.png'=>'char-laiky.png','char_mo.png'=>'char-mo.png','item_ga_say.png'=>'icon-ga-say.png','item_tim_say.png'=>'icon-tim-say.png','item_mix.png'=>'icon-mix.png','mach_say.png'=>'prop-oven.png','quay_tinh_tien.png'=>'prop-counter.png','ke_hang.png'=>'prop-shelf.png','icon_coin.png'=>null,'icon_heart.png'=>null] as $name=>$old){
  $local=__DIR__.'/assets/'.$name;
  if(is_readable($local))$out[$name]=plugin_dir_url(__FILE__).'assets/'.$name;
  elseif($old&&is_readable(mpstory_art_dir().$old))$out[$name]=plugins_url('mondopet-story-art/assets/'.$old);
  else $out[$name]=null;
 }$out['seat_wait.png']=plugin_dir_url(__FILE__).'assets/seat_wait.png';$out=array_replace($out,mpstory_art_v2());$title=WP_PLUGIN_DIR.'/mondopet-story-art-v3/assets/title_art.png';if(is_readable($title))$out['title_art.png']=plugins_url('mondopet-story-art-v3/assets/title_art.png');return $out;
}
require_once __DIR__.'/story-chapters.php';
require_once __DIR__.'/live-engine.php';
function mpstory_portraits_v3(){ $out=[];foreach(['thai','truc','laiky','mo','tu1','tu2','ly','nga','trang','thao','phi'] as $id){$file='portrait-'.$id.'-neutral.png';if(is_readable(WP_PLUGIN_DIR.'/mondopet-story-art-v3/assets/'.$file))$out[$id]=plugins_url('mondopet-story-art-v3/assets/'.$file);}return $out;}
function mpstory_portraits(){
 $files=['thai-neutral','thai-surprise','thai-soft','truc-neutral','truc-surprise','truc-angry','truc-happy','laiky-neutral','laiky-surprise','laiky-happy','mo-neutral','mo-angry','mo-happy'];$out=[];
 foreach($files as $name){$file='portrait-'.$name.'.png';$local=WP_PLUGIN_DIR.'/mondopet-story-portraits/assets/'.$file;if(is_readable($local))$out[$name]=plugins_url('mondopet-story-portraits/assets/'.$file);}
 return $out;
}
function mpstory_motion_assets(){
 $out=[];$roots=['thai'=>[32,64],'truc'=>[32,64],'laiky'=>[48,48],'mo'=>[32,32],'hanh'=>[32,64],'tu1'=>[32,64],'tu2'=>[32,64],'ly'=>[32,64],'nga'=>[32,64],'trang'=>[32,64],'thao'=>[32,64],'phi'=>[32,64],'cam'=>[32,64],'ba_bay'=>[32,64]];
 foreach($roots as $name=>$size)foreach(['idle','walk','work'] as $mode){$file='char_'.$name.'_'.$mode.'.png';$path=__DIR__.'/assets/motion/'.$file;$info=is_readable($path)?@getimagesize($path):false;
 if($info&&$info[2]===IMAGETYPE_PNG&&$info[0]%4===0&&$info[0]*$size[1]===4*$info[1]*$size[0])$out[$file]=plugin_dir_url(__FILE__).'assets/motion/'.$file;}
 foreach(['think','exclaim','sweat','heart','coin','smoke'] as $name){$file='emote_'.$name.'.png';$path=__DIR__.'/assets/motion/'.$file;if(is_readable($path)&&@getimagesize($path))$out[$file]=plugin_dir_url(__FILE__).'assets/motion/'.$file;}
 return $out;
}
function mpstory_oven_seconds($i,$n){return [20,28,35][$i]+[8,10,12][$i]*($n-1)+intdiv(($n-1)*($n-2),2);}
function mpstory_oven_qty($s){return (int)($s['oven']['n']??0);}
function mpstory_products(){return [
 ['name'=>'Vụn gà sấy','asset'=>'item_ga_say.png','raw'=>6000,'make'=>2000,'price'=>15000],
 ['name'=>'Tim gà sấy','asset'=>'item_tim_say.png','raw'=>9000,'make'=>3000,'price'=>22000],
 ['name'=>'Vụn sấy Mix','asset'=>'item_mix.png','raw'=>12000,'make'=>3000,'price'=>28000]
];}
function mpstory_initial(){return ['rev'=>0,'day'=>1,'phase'=>'prep','cash'=>300000,'debt'=>1000000,'raw'=>[0,0,0],'rawcost'=>[0,0,0],'stock'=>[0,0,0],'stockcost'=>[0,0,0],'prices'=>[15000,22000,28000],'sold'=>0,'idx'=>0,'revenue'=>0,'cogs'=>0,'expense'=>0,'rep'=>60,'combo'=>0,'best'=>0,'last'=>'','receipt'=>'','history'=>[],'log'=>[]];}
function mpstory_limit($s){return min(22,12+$s['day']);}
function mpstory_order($s){
 if($s['phase']!=='open'||$s['idx']>=mpstory_limit($s))return null;
 $i=$s['idx'];$d=$s['day'];$a=($i+$d-1)%3;
 if($d===1&&$i<3)$a=0;
 $q=[0,0,0];$q[$a]=1+($i%2);if($i%3===2)$q[($a+1)%3]++;
 $names=['Chị Hạnh','Tú 1','Tú 2','Ly','Nga','Trang','Thảo','Phi','Chú Ba','Chị Linh'];
 $p=mpstory_products();$budget=0;foreach($q as $k=>$n)$budget+=(int)floor($p[$k]['price']*1.2)*$n;
 return ['name'=>$names[$i%count($names)],'qty'=>$q,'budget'=>$budget];
}
function mpstory_int($x,$lo,$hi){if(!is_int($x)||$x<$lo||$x>$hi)throw new DomainException('Thông số không hợp lệ.');return $x;}
function mpstory_take_cost(&$qty,&$cost,$n){if($qty<$n)throw new DomainException('Kho không đủ hàng.');$v=$n===$qty?$cost:intdiv($cost*$n,$qty);$qty-=$n;$cost-=$v;return $v;}
function mpstory_transition($s,$a,$now=null){
 $now=$now??time();
 $p=mpstory_products();$op=$a['op']??'';$msg='';$d=$s['day'];$phase=$s['phase'];
 if($op==='story'){
  if($phase!=='prep')throw new DomainException('Đọc chương truyện trước giờ mở cửa.');
  $chapter=mpstory_chapter($d);if(!$chapter||isset($s['story_choices'][$d]))throw new DomainException('Chương này đã hoàn thành hoặc chưa mở.');
  $i=mpstory_int($a['i']??null,0,count($chapter['choices'])-1);$choice=$chapter['choices'][$i];$fee=$choice['cost'];
  if($s['cash']<$fee)throw new DomainException('Không đủ vốn cho lựa chọn này.');
  $s['cash']-=$fee;$s['expense']+=$fee;$s['rep']=max(0,min(100,$s['rep']+$choice['rep']));
  $s['story_choices'][$d]=$i;$msg=$choice['reply'];
 }elseif($op==='story_scene'){
  $scene=mpstory_scene($s);if(!$scene||$scene['stage']==='intro'||($a['scene']??null)!==$scene['id'])throw new DomainException('Cảnh truyện đã thay đổi.');
  $stage=$scene['stage'];$choices=$scene['choices'];$msg='Thái: Mình tiếp tục nhé.';
  if($choices){$i=mpstory_int($a['i']??null,0,count($choices)-1);$choice=$choices[$i];$fee=$choice['cost'];if($s['cash']<$fee)throw new DomainException('Không đủ vốn cho lựa chọn này.');$s['cash']-=$fee;$s['expense']+=$fee;$s['rep']=max(0,min(100,$s['rep']+$choice['rep']));$s['story_mid_choices'][$d]=$i;$msg=$choice['reply'];}
  if($stage==='prologue'){$s['prologue_done']=true;$msg='Trúc: Chào buổi sáng, mình bắt đầu ngày đầu tiên nhé!';}else $s['story_seen'][$d][$stage]=true;
 }elseif($op==='collect_oven'){
  $job=$s['oven']??null;if(!$job)throw new DomainException('Máy sấy chưa có mẻ.');
  if($now<$job['ready_at'])throw new DomainException('Mẻ sấy chưa hoàn thành.');
  $s['stock'][$job['i']]+=$job['n'];$s['stockcost'][$job['i']]+=$job['cost'];unset($s['oven']);$msg='Thái: Mẻ sấy xong! Hàng lên kệ rồi.';
 }elseif($op==='batch'||$op==='starter'){
  if(!in_array($phase,['prep','open'],true))throw new DomainException('Đã đóng cửa.');
  if(!empty($s['oven']))throw new DomainException('Máy sấy đang có mẻ. Thu hàng trước khi chạy mẻ mới.');
  if($op==='starter'){
   if($phase!=='prep'||$d!==1||$s['idx']!==0||array_sum($s['stock'])!==0||array_sum($s['raw'])!==0)throw new DomainException('Chỉ dùng khi tiệm ngày đầu còn trống.');
   $q=[6,3,3];
  }else{$i=mpstory_int($a['i']??null,0,2);$n=mpstory_int($a['n']??null,1,24);$q=[0,0,0];$q[$i]=$n;}
  $need=0;$cost=0;foreach($q as $i=>$n){$buy=max(0,$n-$s['raw'][$i]);$need+=$buy;$cost+=$buy*($p[$i]['raw']+($phase==='open'?1000:0))+$n*$p[$i]['make'];}
  if(array_sum($s['raw'])+array_sum($s['stock'])+$need>30)throw new DomainException('Kho tối đa 30 phần.');
  if($s['cash']<$cost)throw new DomainException('Không đủ vốn chuẩn bị mẻ này.');
  foreach($q as $i=>$n){if(!$n)continue;$buy=max(0,$n-$s['raw'][$i]);$v=$buy*($p[$i]['raw']+($phase==='open'?1000:0));$s['raw'][$i]+=$buy;$s['rawcost'][$i]+=$v;$c=mpstory_take_cost($s['raw'][$i],$s['rawcost'][$i],$n);if($op==='starter'){$s['stock'][$i]+=$n;$s['stockcost'][$i]+=$c+$n*$p[$i]['make'];}else{$s['oven']=['i'=>$i,'n'=>$n,'cost'=>$c+$n*$p[$i]['make'],'started_at'=>$now,'ready_at'=>$now+mpstory_oven_seconds($i,$n)];}}
  $s['cash']-=$cost;
  if($op==='starter'){$s['phase']='open';$msg='Trúc: Hàng sẵn rồi! Khách tới, chạm gói gà sấy để lấy hàng nhé.';}else{$msg='Thái: Đang sấy, chờ máy hoàn thành nhé.';}
 }elseif(in_array($op,['buy','make','price'],true)){
  if(!in_array($phase,['prep','open'],true))throw new DomainException('Đã đóng cửa.');
  $i=mpstory_int($a['i']??null,0,2);
  if($op==='price'){
   if($phase!=='prep')throw new DomainException('Chỉ chỉnh giá trước ca.');
   $s['prices'][$i]=mpstory_int($a['value']??null,5000,50000);$msg='Mơ: Đặt giá cho tỉnh táo nhé.';
  }else{
   $n=mpstory_int($a['n']??null,1,$op==='buy'?10:24);
   if($op==='buy'){
    if(array_sum($s['raw'])+array_sum($s['stock'])+mpstory_oven_qty($s)+$n>30)throw new DomainException('Kho tối đa 30 phần.');
    $unit=$p[$i]['raw']+($phase==='open'?1000:0);$v=$unit*$n;
    if($s['cash']<$v)throw new DomainException('Không đủ tiền nhập.');
    $s['cash']-=$v;$s['raw'][$i]+=$n;$s['rawcost'][$i]+=$v;$msg='Trúc: Nhập hàng rồi, Laiky tránh xa cái kho ra.';
   }else{
    if(!empty($s['oven']))throw new DomainException('Máy sấy đang bận.');$v=$p[$i]['make']*$n;if($s['cash']<$v)throw new DomainException('Không đủ tiền chế biến.');
    $c=mpstory_take_cost($s['raw'][$i],$s['rawcost'][$i],$n);$s['cash']-=$v;$s['oven']=['i'=>$i,'n'=>$n,'cost'=>$c+$v,'started_at'=>$now,'ready_at'=>$now+mpstory_oven_seconds($i,$n)];$msg='Thái: Máy đang chạy, đợi mẻ sấy nhé.';
   }
  }
 }elseif($op==='open'){
  if($phase!=='prep'||array_sum($s['stock'])===0)throw new DomainException('Chuẩn bị ít nhất một sản phẩm trước.');
  $s['phase']='open';$msg='Laiky: Mở cửa! Xin vía giàu, né vía làm việc.';
 }elseif($op==='serve'||$op==='skip'){
  $o=mpstory_order($s);if(!$o)throw new DomainException('Không còn khách trong ca.');
  if($op==='serve'){
   $bag=$a['bag']??null;if(!is_array($bag)||count($bag)!==3||array_values($bag)!==$o['qty'])throw new DomainException('Mơ: Đọc lại đơn đi, đừng bán bằng niềm tin.');
   $bill=0;foreach($bag as $i=>$n){if($s['stock'][$i]<$n)throw new DomainException('Thiếu thành phẩm.');$bill+=$s['prices'][$i]*$n;}
   if($bill>$o['budget'])throw new DomainException('Khách không đủ ngân sách. Có thể bỏ qua đơn.');
   foreach($bag as $i=>$n)if($n)$s['cogs']+=mpstory_take_cost($s['stock'][$i],$s['stockcost'][$i],$n);
   $s['combo']++;$s['best']=max($s['best'],$s['combo']);$tip=$s['combo']>=10?1500:($s['combo']>=5?1000:($s['combo']>=3?500:0));
   $s['cash']+=$bill+$tip;$s['revenue']+=$bill+$tip;$s['sold']++;$s['rep']=min(100,$s['rep']+1);
   $msg=['Trúc: Chốt đơn đẹp!','Thái: Đúng hàng, đúng tiền.','Laiky: Em sắp thành chủ tịch!','Mơ: Được đấy, hôm nay biết dùng não.'][$s['idx']%4];
  }else{$s['combo']=0;$s['rep']=max(0,$s['rep']-2);$msg='Mơ: Khách đi rồi. Thôi, lo đơn tiếp theo.';}
  $s['idx']++;
 }elseif($op==='close'){
  if(!empty($s['oven']))throw new DomainException('Thu mẻ sấy trước khi đóng cửa.');
  if($phase!=='open'||$s['idx']<mpstory_limit($s))throw new DomainException('Phục vụ hoặc bỏ qua các đơn còn lại trước.');
  $fee=min($s['cash'],35000);$s['cash']-=$fee;$s['expense']+=35000;$s['debt']+=35000-$fee;
  $s['history'][]=['day'=>$d,'sales'=>$s['sold'],'revenue'=>$s['revenue'],'profit'=>$s['revenue']-$s['cogs']-$s['expense'],'cash'=>$s['cash']];
  $s['history']=array_slice($s['history'],-30);$s['phase']='closed';$msg='Trúc: Đóng cửa. Mở sổ, đừng mở lý do.';
  if($d>=7&&$s['debt']>0)$msg.=' Bà Bảy: Đến hạn trả nợ rồi đấy.';
 }elseif($op==='pay'){
  if($phase!=='closed'||$d<7||$s['debt']===0)throw new DomainException('Chưa đến kỳ trả nợ.');
  $v=min($s['debt'],max(0,$s['cash']-80000));if(!$v)throw new DomainException('Giữ 80.000 xu làm vốn phục hồi.');
  $s['cash']-=$v;$s['debt']-=$v;$msg=$s['debt']===0?'Thái: Hết nợ rồi em ơi! Mơ: Mai kiếm tiền tiếp.':'Bà Bảy: Trả dần cũng được, giữ vốn mà làm ăn.';
 }elseif($op==='next'){
  if($phase!=='closed')throw new DomainException('Chưa tổng kết ngày.');
  $s['day']++;$s['phase']='prep';foreach(['sold','idx','revenue','cogs','expense','combo'] as $k)$s[$k]=0;
  $msg='Thái: Ngày mới rồi, mình làm tiếp nhé.';
 }else throw new DomainException('Thao tác không hợp lệ.');
 $s['rev']++;$s['last']=$msg;
 $s['log'][]=['rev'=>$s['rev'],'op'=>$op,'cash'=>$s['cash'],'raw'=>$s['raw'],'stock'=>$s['stock'],'debt'=>$s['debt']];
 $s['log']=array_slice($s['log'],-100);return $s;
}
function mpstory_table(){global $wpdb;return $wpdb->prefix.'mpstory_players';}
function mpstory_install(){
 global $wpdb;$t=mpstory_table();$collate=$wpdb->get_charset_collate();
 $ok=$wpdb->query("CREATE TABLE IF NOT EXISTS $t (uid bigint unsigned NOT NULL,rev bigint unsigned NOT NULL,state longtext NOT NULL,PRIMARY KEY(uid)) ENGINE=InnoDB $collate");
 if($ok===false)throw new RuntimeException('Không tạo được sổ game.');
}
register_activation_hook(__FILE__,'mpstory_install');
function mpstory_allowed(){return is_user_logged_in()&&(current_user_can('manage_options')||current_user_can('manage_woocommerce'));}
function mpstory_load($uid){
 global $wpdb;$t=mpstory_table();
 $row=$wpdb->get_row($wpdb->prepare("SELECT rev,state FROM $t WHERE uid=%d",$uid),ARRAY_A);
 if($wpdb->last_error)throw new RuntimeException('Không đọc được sổ game.');
 if(!$row){$json=wp_json_encode(mpstory_initial());$ok=$wpdb->query($wpdb->prepare("INSERT IGNORE INTO $t (uid,rev,state) VALUES (%d,0,%s)",$uid,$json));if($ok===false)throw new RuntimeException('Không khởi tạo được game.');$row=$wpdb->get_row($wpdb->prepare("SELECT rev,state FROM $t WHERE uid=%d",$uid),ARRAY_A);}
 $s=json_decode($row['state']??'',true);if(!is_array($s)||$s['rev']!==(int)$row['rev'])throw new RuntimeException('Sổ game không hợp lệ.');
 return $s;
}
function mpstory_view($s){
 unset($s['log'],$s['receipt']);$s['server_now']=time();$s['oven']=$s['oven']??null;$s=mpstory_live_normalize($s,(int)round(microtime(true)*1000));$s['order']=null;$s['waiting']=null;$s['limit']=mpstory_limit($s);$s['capacity']=mpstory_capacity($s);$s['batch_cap']=mpstory_batch_cap($s);$s['upgrade_defs']=mpstory_upgrade_defs();
 $s['has_save']=!empty($s['started'])||$s['rev']>0;$s['chapter']=mpstory_chapter($s['day']);$s['story_choice']=$s['story_choices'][$s['day']]??null;$s['scene']=mpstory_scene($s);
 return $s;
}
function mpstory_ajax(){
 nocache_headers();if(!mpstory_allowed()||!check_ajax_referer('mpstory','nonce',false))wp_send_json_error(['message'=>'Phiên đăng nhập không hợp lệ.'],403);
 $uid=get_current_user_id();
 try{
  $s=mpstory_load($uid);
  if(($_POST['mode']??'')==='read')wp_send_json_success(mpstory_view($s));
  $a=json_decode(wp_unslash($_POST['payload']??''),true);
  if(!is_array($a)||!is_string($a['id']??null)||!preg_match('/^[a-f0-9]{32}$/D',$a['id']))throw new DomainException('Yêu cầu không hợp lệ.');
  if($s['receipt']===$a['id'])wp_send_json_success(mpstory_view($s));
  if(($a['rev']??null)!==$s['rev'])wp_send_json_error(['message'=>'Tiến độ đã thay đổi. Đã tải lại sổ game.','state'=>mpstory_view($s)],409);
  $next=mpstory_live_transition($s,$a);$next['receipt']=$a['id'];
  global $wpdb;$t=mpstory_table();
  $ok=$wpdb->query($wpdb->prepare("UPDATE $t SET rev=%d,state=%s WHERE uid=%d AND rev=%d",$next['rev'],wp_json_encode($next),$uid,$s['rev']));
  if($ok===false)throw new RuntimeException('Không ghi được sổ game.');
  if($ok!==1)wp_send_json_error(['message'=>'Một thao tác khác đã được ghi.','state'=>mpstory_view(mpstory_load($uid))],409);
  wp_send_json_success(mpstory_view($next));
 }catch(DomainException $e){wp_send_json_error(['message'=>$e->getMessage()],422);}catch(Throwable $e){wp_send_json_error(['message'=>'Chưa xác nhận được giao dịch. Hãy tải lại tiến độ.'],503);}
}
add_action('wp_ajax_mpstory_action','mpstory_ajax');
function mpstory_test(){
 try{
  $s=mpstory_initial();$checks=0;
  try{mpstory_transition($s,['op'=>'buy','i'=>0,'n'=>11]);return 'FAIL invalid quantity';}catch(DomainException $e){$checks++;}
  for($d=1;$d<=7;$d++){
   $s=mpstory_transition($s,['op'=>'buy','i'=>0,'n'=>1]);$s=mpstory_transition($s,['op'=>'make','i'=>0,'n'=>1],1000);$s=mpstory_transition($s,['op'=>'collect_oven'],1020);$s=mpstory_transition($s,['op'=>'open']);
   while($o=mpstory_order($s)){
    foreach($o['qty'] as $i=>$n){$need=max(0,$n-$s['stock'][$i]);if($need){$s=mpstory_transition($s,['op'=>'buy','i'=>$i,'n'=>$need]);$s=mpstory_transition($s,['op'=>'make','i'=>$i,'n'=>$need],1000);$s=mpstory_transition($s,['op'=>'collect_oven'],1000+mpstory_oven_seconds($i,$need));}}
    $before=$s['cash'];$s=mpstory_transition($s,['op'=>'serve','bag'=>$o['qty']]);if($s['cash']<=$before||min($s['stock'])<0)return 'FAIL sale';$checks++;
   }
   $s=mpstory_transition($s,['op'=>'close']);if($d===7)$s=mpstory_transition($s,['op'=>'pay']);else $s=mpstory_transition($s,['op'=>'next']);
  }
  if($s['debt']!==0)return 'FAIL week balance: remaining '.$s['debt'];
  $profit=array_sum(array_column($s['history'],'profit'));$assets=$s['cash']+array_sum($s['rawcost'])+array_sum($s['stockcost']);if($assets-$s['debt']!==300000-1000000+$profit)return 'FAIL balance conservation';
  $t=mpstory_initial();foreach([['op'=>'make','i'=>0,'n'=>1],['op'=>'serve','bag'=>[1,0,0]],['op'=>'price','i'=>0,'value'=>-1]] as $bad){try{mpstory_transition($t,$bad);return 'FAIL invalid action';}catch(DomainException $e){$checks++;}}
  for($i=0;$i<3;$i++)$t=mpstory_transition($t,['op'=>'buy','i'=>0,'n'=>10]);try{mpstory_transition($t,['op'=>'buy','i'=>0,'n'=>1]);return 'FAIL capacity';}catch(DomainException $e){$checks++;}
  $starter=mpstory_transition(mpstory_initial(),['op'=>'starter']);if($starter['phase']!=='open'||$starter['stock']!==[6,3,3]||$starter['cash']!==171000)return 'FAIL starter accounting';
  $order=mpstory_order($starter);$sold=mpstory_transition($starter,['op'=>'serve','bag'=>$order['qty']]);if($sold['cash']!==186000||$sold['stock']!==[5,3,3])return 'FAIL first sale';
  $b=mpstory_transition($sold,['op'=>'batch','i'=>0,'n'=>2],1000);
  if($b['cash']!==168000||$b['stock'][0]!==5||$b['oven']['cost']!==18000||$b['oven']['ready_at']!==1028)return 'FAIL oven reservation';
  foreach([['op'=>'collect_oven'],['op'=>'batch','i'=>0,'n'=>1],['op'=>'close']] as $bad){try{mpstory_transition($b,$bad,1001);return 'FAIL oven guard';}catch(DomainException $e){$checks++;}}
  $b=mpstory_transition($b,['op'=>'collect_oven'],1028);if($b['stock'][0]!==7||$b['stockcost'][0]!==58000||isset($b['oven']))return 'FAIL batch accounting';
  try{mpstory_transition($b,['op'=>'collect_oven'],1029);return 'FAIL duplicate collect';}catch(DomainException $e){$checks++;}
  if(mpstory_oven_seconds(2,5)<=mpstory_oven_seconds(2,1))return 'FAIL duration';
  try{mpstory_transition($starter,['op'=>'starter']);return 'FAIL repeated starter';}catch(DomainException $e){$checks++;}
  $t=mpstory_transition(mpstory_initial(),['op'=>'story','i'=>1]);$chapter=mpstory_chapter(1);if($t['story_choices'][1]!==1||$t['cash']!==300000-$chapter['choices'][1]['cost']||$t['expense']!==$chapter['choices'][1]['cost'])return 'FAIL story ledger';
  try{mpstory_transition($t,['op'=>'story','i'=>0]);return 'FAIL duplicate story';}catch(DomainException $e){$checks++;}
  $x=mpstory_initial();if(mpstory_scene($x)['id']!=='1:intro')return 'FAIL auto intro';$x=mpstory_transition($x,['op'=>'story','i'=>1]);if(mpstory_scene($x)!==null)return 'FAIL intro replay';$x=mpstory_transition($x,['op'=>'starter']);$x['idx']=4;if(mpstory_scene($x)['id']!=='1:mid')return 'FAIL mid trigger';$x=mpstory_transition($x,['op'=>'story_scene','scene'=>'1:mid','i'=>0]);if(mpstory_scene($x)!==null)return 'FAIL mid replay';$x['phase']='closed';if(mpstory_scene($x)['id']!=='1:end')return 'FAIL ending trigger';$x=mpstory_transition($x,['op'=>'story_scene','scene'=>'1:end','i'=>0]);if(mpstory_scene($x)!==null)return 'FAIL ending replay';
  $y=mpstory_initial();$y['day']=3;$y['phase']='open';$y['idx']=4;$y['story_choices'][3]=1;$y=mpstory_transition($y,['op'=>'story_scene','scene'=>'3:mid','i'=>0]);if($y['cash']!==295000||$y['expense']!==5000||$y['rep']!==62)return 'FAIL mid ledger';
  return 'PASS '.($checks+13).' checks; 7 days; cash '.$s['cash'].'; debt 0';
 }catch(Throwable $e){return 'FAIL '.$e->getMessage();}
}
add_action('admin_menu',function(){add_menu_page('MondoPet Story','MondoPet Story','manage_options','mpstory',function(){echo '<div class="wrap"><h1>MondoPet Story · Thử nghiệm riêng</h1><p>'.esc_html(mpstory_test()).'</p><p><a class="button button-primary" href="'.esc_url(home_url('/?mondostory=1')).'">Vào chơi</a></p><p>Chỉ quản trị viên. Không dùng kho hoặc quà thật.</p></div>';},'dashicons-store');});
add_action('template_redirect',function(){
 if(!isset($_GET['mondostory']))return;
 nocache_headers();header('X-Robots-Tag: noindex, nofollow',true);
 if(!mpstory_allowed()){status_header(200);echo '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPet Story</title><body><h1>MondoPet Story · Hai Boss khởi nghiệp</h1><p>Bản chơi thử riêng dành cho quản trị viên.</p><h2>'.(strpos(mpstory_test(),'PASS ')===0?'Kiểm thử luật chơi: PASS':'Kiểm thử luật chơi: CHƯA ĐẠT').'</h2><h2>Đồ họa: '.esc_html(mpstory_art_status()).'</h2><h2>Chân dung: '.count(mpstory_portraits()).'/13 PNG</h2><h2>Đồ họa V2: '.count(mpstory_art_v2()).'/26 PNG</h2><h2>Chân dung chuẩn V3: '.count(mpstory_portraits_v3()).'/11 PNG</h2><h2>UX 0.8.0</h2><h2>Motion: '.count(mpstory_motion_assets()).' PNG</h2><h2>'.esc_html(mpstory_live_test()).'</h2><h2>'.esc_html(mpstory_opening_test()).'</h2><a href="'.esc_url(wp_login_url(home_url('/?mondostory=1'))).'">Đăng nhập quản trị</a> · <a href="'.esc_url(home_url('/?mondoplay=1')).'">Boss Đại Chiến</a></body></html>';exit;}
 try{$s=mpstory_load(get_current_user_id());}catch(Throwable $e){status_header(503);echo 'Chưa khởi tạo được sổ game.';exit;}
 $data=wp_json_encode(['state'=>mpstory_view($s),'products'=>mpstory_products(),'nonce'=>wp_create_nonce('mpstory'),'url'=>admin_url('admin-ajax.php'),'assets'=>plugin_dir_url(__FILE__).'assets/','art'=>mpstory_asset_urls(),'portraits'=>mpstory_portraits(),'portrait_v3'=>mpstory_portraits_v3(),'motion'=>mpstory_motion_assets(),'prologue'=>mpstory_prologue()],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
 ?><?php require __DIR__.'/ui/game-view.php'; exit;
},-32700);
