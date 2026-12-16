<?php
/**
 * Plugin Name: MondoPet Story
 * Description: Independent account-bound shop simulation, private owner pilot.
 * Version: 0.4.0
 */
defined('ABSPATH') || exit;
function mpstory_art_dir(){return WP_PLUGIN_DIR.'/mondopet-story-art/assets/';}
function mpstory_art_status(){
 $files=['shop-bg.png'=>[320,240],'char-thai.png'=>[32,64],'char-truc.png'=>[32,64],'char-laiky.png'=>[48,48],'char-mo.png'=>[32,32],'char-customer.png'=>[32,64],'prop-shelf.png'=>[64,64],'prop-oven.png'=>[64,64],'prop-counter.png'=>[96,64],'icon-ga-say.png'=>[32,32],'icon-tim-say.png'=>[32,32],'icon-mix.png'=>[32,32]];
 $ok=0;foreach($files as $file=>$size){$path=mpstory_art_dir().$file;$info=is_readable($path)?@getimagesize($path):false;if($info&&$info[0]===$size[0]&&$info[1]===$size[1]&&$info[2]===IMAGETYPE_PNG)$ok++;}
 return $ok.'/'.count($files).' PNG';
}
function mpstory_products(){return [
 ['name'=>'Vụn gà sấy','asset'=>'icon-ga-say.png','raw'=>6000,'make'=>2000,'price'=>15000],
 ['name'=>'Tim gà sấy','asset'=>'icon-tim-say.png','raw'=>9000,'make'=>3000,'price'=>22000],
 ['name'=>'Vụn sấy Mix','asset'=>'icon-mix.png','raw'=>12000,'make'=>3000,'price'=>28000]
];}
function mpstory_initial(){return ['rev'=>0,'day'=>1,'phase'=>'prep','cash'=>300000,'debt'=>1000000,'raw'=>[0,0,0],'rawcost'=>[0,0,0],'stock'=>[0,0,0],'stockcost'=>[0,0,0],'prices'=>[15000,22000,28000],'sold'=>0,'idx'=>0,'revenue'=>0,'cogs'=>0,'expense'=>0,'rep'=>60,'combo'=>0,'best'=>0,'last'=>'','receipt'=>'','history'=>[],'log'=>[]];}
function mpstory_limit($s){return min(22,12+$s['day']);}
function mpstory_order($s){
 if($s['phase']!=='open'||$s['idx']>=mpstory_limit($s))return null;
 $i=$s['idx'];$d=$s['day'];$a=($i+$d-1)%3;
 if($d===1&&$i<3)$a=0;
 $q=[0,0,0];$q[$a]=1+($i%2);if($i%3===2)$q[($a+1)%3]++;
 $names=['Chị Hạnh','Anh Minh','Bà Lan','Chú Ba','Chị Linh','Anh Nam'];
 $p=mpstory_products();$budget=0;foreach($q as $k=>$n)$budget+=(int)floor($p[$k]['price']*1.2)*$n;
 return ['name'=>$names[$i%6],'qty'=>$q,'budget'=>$budget];
}
function mpstory_int($x,$lo,$hi){if(!is_int($x)||$x<$lo||$x>$hi)throw new DomainException('Thông số không hợp lệ.');return $x;}
function mpstory_take_cost(&$qty,&$cost,$n){if($qty<$n)throw new DomainException('Kho không đủ hàng.');$v=$n===$qty?$cost:intdiv($cost*$n,$qty);$qty-=$n;$cost-=$v;return $v;}
function mpstory_transition($s,$a){
 $p=mpstory_products();$op=$a['op']??'';$msg='';$d=$s['day'];$phase=$s['phase'];
 if($op==='batch'||$op==='starter'){
  if(!in_array($phase,['prep','open'],true))throw new DomainException('Đã đóng cửa.');
  if($op==='starter'){
   if($phase!=='prep'||$d!==1||$s['idx']!==0||array_sum($s['stock'])!==0||array_sum($s['raw'])!==0)throw new DomainException('Chỉ dùng khi tiệm ngày đầu còn trống.');
   $q=[6,3,3];
  }else{$i=mpstory_int($a['i']??null,0,2);$n=mpstory_int($a['n']??null,1,10);$q=[0,0,0];$q[$i]=$n;}
  $need=0;$cost=0;foreach($q as $i=>$n){$buy=max(0,$n-$s['raw'][$i]);$need+=$buy;$cost+=$buy*($p[$i]['raw']+($phase==='open'?1000:0))+$n*$p[$i]['make'];}
  if(array_sum($s['raw'])+array_sum($s['stock'])+$need>30)throw new DomainException('Kho tối đa 30 phần.');
  if($s['cash']<$cost)throw new DomainException('Không đủ vốn chuẩn bị mẻ này.');
  foreach($q as $i=>$n){if(!$n)continue;$buy=max(0,$n-$s['raw'][$i]);$v=$buy*($p[$i]['raw']+($phase==='open'?1000:0));$s['raw'][$i]+=$buy;$s['rawcost'][$i]+=$v;$c=mpstory_take_cost($s['raw'][$i],$s['rawcost'][$i],$n);$s['stock'][$i]+=$n;$s['stockcost'][$i]+=$c+$n*$p[$i]['make'];}
  $s['cash']-=$cost;
  if($op==='starter'){$s['phase']='open';$msg='Trúc: Hàng sẵn rồi! Khách tới, chạm gói gà sấy để lấy hàng nhé.';}else{$msg='Thái: Hàng lên kệ rồi. Laiky, đừng kiểm định bằng mồm!';}
 }elseif(in_array($op,['buy','make','price'],true)){
  if(!in_array($phase,['prep','open'],true))throw new DomainException('Đã đóng cửa.');
  $i=mpstory_int($a['i']??null,0,2);
  if($op==='price'){
   if($phase!=='prep')throw new DomainException('Chỉ chỉnh giá trước ca.');
   $s['prices'][$i]=mpstory_int($a['value']??null,5000,50000);$msg='Mơ: Đặt giá cho tỉnh táo nhé.';
  }else{
   $n=mpstory_int($a['n']??null,1,10);
   if($op==='buy'){
    if(array_sum($s['raw'])+array_sum($s['stock'])+$n>30)throw new DomainException('Kho tối đa 30 phần.');
    $unit=$p[$i]['raw']+($phase==='open'?1000:0);$v=$unit*$n;
    if($s['cash']<$v)throw new DomainException('Không đủ tiền nhập.');
    $s['cash']-=$v;$s['raw'][$i]+=$n;$s['rawcost'][$i]+=$v;$msg='Trúc: Nhập hàng rồi, Laiky tránh xa cái kho ra.';
   }else{
    $v=$p[$i]['make']*$n;if($s['cash']<$v)throw new DomainException('Không đủ tiền chế biến.');
    $c=mpstory_take_cost($s['raw'][$i],$s['rawcost'][$i],$n);$s['cash']-=$v;$s['stock'][$i]+=$n;$s['stockcost'][$i]+=$c+$v;$msg='Thái: Mẻ này xong rồi, đóng hàng thôi.';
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
function mpstory_view($s){unset($s['log'],$s['receipt']);$s['order']=mpstory_order($s);$s['limit']=mpstory_limit($s);return $s;}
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
  $next=mpstory_transition($s,$a);$next['receipt']=$a['id'];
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
   $s=mpstory_transition($s,['op'=>'buy','i'=>0,'n'=>1]);$s=mpstory_transition($s,['op'=>'make','i'=>0,'n'=>1]);$s=mpstory_transition($s,['op'=>'open']);
   while($o=mpstory_order($s)){
    foreach($o['qty'] as $i=>$n){$need=max(0,$n-$s['stock'][$i]);if($need){$s=mpstory_transition($s,['op'=>'buy','i'=>$i,'n'=>$need]);$s=mpstory_transition($s,['op'=>'make','i'=>$i,'n'=>$need]);}}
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
  $b=mpstory_transition($sold,['op'=>'batch','i'=>0,'n'=>2]);if($b['cash']!==168000||$b['stock'][0]!==7||$b['stockcost'][0]!==58000)return 'FAIL batch accounting';
  try{mpstory_transition($starter,['op'=>'starter']);return 'FAIL repeated starter';}catch(DomainException $e){$checks++;}
  return 'PASS '.($checks+5).' checks; 7 days; cash '.$s['cash'].'; debt 0';
 }catch(Throwable $e){return 'FAIL '.$e->getMessage();}
}
add_action('admin_menu',function(){add_menu_page('MondoPet Story','MondoPet Story','manage_options','mpstory',function(){echo '<div class="wrap"><h1>MondoPet Story · Thử nghiệm riêng</h1><p>'.esc_html(mpstory_test()).'</p><p><a class="button button-primary" href="'.esc_url(home_url('/?mondostory=1')).'">Vào chơi</a></p><p>Chỉ quản trị viên. Không dùng kho hoặc quà thật.</p></div>';},'dashicons-store');});
add_action('template_redirect',function(){
 if(!isset($_GET['mondostory']))return;
 nocache_headers();header('X-Robots-Tag: noindex, nofollow',true);
 if(!mpstory_allowed()){status_header(200);echo '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPet Story</title><body><h1>MondoPet Story · Hai Boss khởi nghiệp</h1><p>Bản chơi thử riêng dành cho quản trị viên.</p><h2>'.(strpos(mpstory_test(),'PASS ')===0?'Kiểm thử luật chơi: PASS':'Kiểm thử luật chơi: CHƯA ĐẠT').'</h2><h2>Đồ họa: '.esc_html(mpstory_art_status()).'</h2><a href="'.esc_url(wp_login_url(home_url('/?mondostory=1'))).'">Đăng nhập quản trị</a> · <a href="'.esc_url(home_url('/?mondoplay=1')).'">Boss Đại Chiến</a></body></html>';exit;}
 try{$s=mpstory_load(get_current_user_id());}catch(Throwable $e){status_header(503);echo 'Chưa khởi tạo được sổ game.';exit;}
 $data=wp_json_encode(['state'=>mpstory_view($s),'products'=>mpstory_products(),'nonce'=>wp_create_nonce('mpstory'),'url'=>admin_url('admin-ajax.php'),'assets'=>plugins_url('mondopet-story-art/assets/')],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPet Story · 0.4.0</title><style>
:root{color-scheme:light;--ink:#294940;--cream:#fff7e3;--green:#326b58;--line:#c4b08a}*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none}body{position:fixed;inset:0;background:#183b33;color:var(--ink);font:15px system-ui,sans-serif}button,input{font:inherit}button{cursor:pointer;touch-action:manipulation;border:0;font-weight:750;color:var(--ink);border-radius:12px;background:#e7ead6;min-height:40px;padding:7px 10px}button:disabled{opacity:.45;cursor:default}button:focus-visible,a:focus-visible{outline:3px solid #dba84b;outline-offset:2px}.primary{background:#357358;color:white;box-shadow:0 3px #234a3d}.app{height:100vh;height:100dvh;height:var(--vh,100dvh);max-width:650px;margin:auto;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:7px;padding:calc(7px + env(safe-area-inset-top)) calc(9px + env(safe-area-inset-right)) calc(7px + env(safe-area-inset-bottom)) calc(9px + env(safe-area-inset-left));background:#e9e8d6;overflow:hidden}.header{display:grid;gap:5px}.brand{display:flex;align-items:center;justify-content:space-between;gap:8px}.brand strong{font-size:17px;letter-spacing:-.4px}.brand a{font-size:11px;color:#396353;text-decoration:none}.brand button{min-height:30px;padding:4px 10px;font-size:12px}.hud{display:grid;grid-template-columns:1fr 1.45fr 1.25fr;gap:5px}.hud div{background:#fffaec;border:1px solid #c4d4bc;border-radius:9px;padding:5px 8px}.hud small{display:block;font-size:10px;color:#5b6d5e}.hud b{font-size:clamp(12px,3.7vw,19px);font-variant-numeric:tabular-nums}.world{position:relative;min-height:0;overflow:hidden;border:2px solid #527d67;border-radius:15px;background:#b9d6b0;isolation:isolate}.cashpop{position:absolute;top:43%;left:50%;font-size:23px;font-weight:1000;color:#236c43;text-shadow:0 1px #fff,1px 0 #fff;pointer-events:none;animation:rise .85s ease-out forwards;z-index:3}.say{background:#254d40;color:#fff4d9;padding:7px 10px;border-radius:10px;font-size:12px;min-height:39px;display:flex;align-items:center;gap:8px;line-height:1.35}.say b{color:#f6cc78;white-space:nowrap}.play{display:grid;gap:5px;min-width:0}.order{background:#fffaec;border:1px solid #d9c9a3;border-radius:12px;padding:6px 9px;min-height:39px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px}.order b{display:block;font-size:13px}.order small{font-size:10px;color:#657265}.rack{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.item{min-width:0;background:#fff9e7;border:1px solid #d4c39f;border-radius:11px;padding:4px;display:grid;gap:2px;text-align:center}.item strong{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.item .icon{font-size:23px;line-height:1.1}.item small{font-size:10px;color:#526b58}.step{display:flex;align-items:center;justify-content:space-between;gap:3px}.step button{padding:0;min-height:32px;min-width:32px;background:#dcebd6;font-size:20px}.step b{font-size:15px}.actions{display:flex;gap:5px}.actions button{flex:1;min-width:0;font-size:12px;min-height:40px}.actions .primary{flex:2}.nav{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.nav button{display:grid;gap:1px;justify-items:center;font-size:10px;padding:4px;min-height:37px;border:1px solid #b3c3a8;background:#dce8cf}.nav button span{font-size:18px;line-height:1}.err{font-size:12px;color:#8d322c;min-height:0}.err:empty{display:none}.overlay{position:absolute;inset:0;background:#132c25aa;z-index:10;display:grid;place-items:center;padding:12px}.overlay[hidden]{display:none}.modal{width:min(100%,420px);max-height:90%;min-height:0;display:flex;flex-direction:column;background:#fff8e8;border:2px solid #ac986f;border-radius:18px;box-shadow:0 12px 30px #112e2866;overflow:hidden}.modalhead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px;background:#e4ebd6}.modalhead b{font-size:17px}.modalhead button{min-width:36px;min-height:36px;padding:4px}.modalbody{padding:12px;overflow:auto;overscroll-behavior:contain;min-height:0}.goods{display:grid;grid-template-columns:1fr auto;gap:7px;align-items:center;padding:10px 0;border-bottom:1px solid #dcd2b8}.goods b{display:block;font-size:14px}.goods small{font-size:12px;color:#597060}.goods .buttons{display:flex;gap:4px}.goods button{font-size:12px;min-width:40px}.goods input{width:90px;min-height:40px;border:1px solid #b4c2a8;border-radius:8px;padding:6px;font-size:16px}.stat{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #e1d7c0;font-size:14px}.stat b{font-variant-numeric:tabular-nums}.modal p{font-size:13px}.modal .wide{width:100%;margin-top:8px}.app{position:relative}.busy .world{cursor:progress}@keyframes rise{from{opacity:1;transform:translate(-50%,0)}to{opacity:0;transform:translate(-50%,-45px)}}@media(max-height:650px){.app{gap:4px}.brand strong{font-size:15px}.hud div{padding:3px 6px}.hud b{font-size:14px}.say{min-height:30px;font-size:11px;padding:4px 8px}.order{min-height:32px;padding:4px 6px}.rack .icon{font-size:18px}.item{padding:2px}.nav button{min-height:33px}.actions button{min-height:36px}.brand button{min-height:25px}}@media(orientation:landscape) and (max-height:550px){.app{max-width:none;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}.header{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}.hud{flex:1;max-width:380px}.world{grid-column:1;grid-row:2}.say{grid-column:1;grid-row:3}.play{grid-column:2;grid-row:2/4;align-content:center}.overlay{grid-column:1/-1;grid-row:1/-1}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important}}
/* PNG scene only. Layer stacking contexts isolate depth sorting from UI. */
.world{display:grid;place-items:center;position:relative;min-width:0;min-height:0;background:#202f2a;border:0}
.stage{position:relative;aspect-ratio:4/3;isolation:isolate;overflow:hidden;flex:none}
.layer{position:absolute;inset:0;isolation:isolate}
.background{z-index:1;pointer-events:none}
.background img{width:100%;height:100%;object-fit:fill;display:block}
.entities{z-index:2;pointer-events:none}
.sprite{position:absolute;display:block;object-fit:contain;transform:translate(-50%,-100%);pointer-events:none}
.overlay-ui{z-index:3;pointer-events:none}
.entity-label{position:absolute;transform:translate(-50%,-100%);font-size:clamp(9px,2.7vw,13px);white-space:nowrap;padding:3px 5px;line-height:1.2;background:#fff9e9;color:#294940;border:1px solid #a9936a;border-radius:5px;text-align:center;min-height:0}
button.entity-label{pointer-events:auto;min-height:24px}
.sprite,.background img,.item-icon{image-rendering:crisp-edges;image-rendering:pixelated}
.sprite[hidden],.background img[hidden],.item-icon[hidden]{display:none!important}
.item-icon{width:32px;height:32px;object-fit:contain;margin:auto;display:block}
.goods .item-icon{display:inline-block;vertical-align:middle;margin-right:4px}
.asset-notice{position:absolute;bottom:3px;left:3px;right:3px;z-index:4;background:#fff8df;color:#644e2e;font-size:11px;padding:4px;text-align:center}
.asset-notice[hidden],.stage-speech[hidden]{display:none}
.stage-speech{position:absolute;transform:translate(-50%,-100%);z-index:2;background:#fff9e9;border:1px solid #a9936a;border-radius:8px;padding:5px 7px;color:#294940;font-size:clamp(9px,2.6vw,13px);width:40%;text-align:center;line-height:1.25}
.entity-label{max-width:80%;white-space:normal}

.cashpop{z-index:1}
/* Gameplay tray: large product tap targets, minimal forms. */
.pick{display:grid;justify-items:center;gap:2px;background:transparent;width:100%;padding:3px;min-height:66px}.pick:disabled{opacity:.7}.pick .item-icon{width:40px;height:40px}.pick strong{font-size:12px}.pick .count{font-size:15px;color:#315c48}.item.matched{border-color:#6ea386;background:#e4f0d8}.restock{font-size:11px;min-height:28px;padding:3px;background:#f2dca9}.step small{font-size:9px}.step button{min-width:36px;min-height:32px}.nav button{font-size:12px}.actions .primary{min-height:44px}.entity-label{font-size:10px}.world{background:#253e32}.item-icon{flex:none}
@media(max-height:650px){.pick .item-icon{width:30px;height:30px}.pick{min-height:50px}.actions .primary{min-height:36px}.step button{min-height:27px}.restock{min-height:24px}.nav button{font-size:11px}}
</style></head><body><main class="app" id="app"><header class="header"><div class="brand"><strong>Tiệm nhỏ, nợ to!</strong><button id="mute" aria-label="Âm thanh">♫</button><a href="<?php echo esc_url(home_url('/?mondoplay=1')); ?>">Đại Chiến ↗</a></div><div class="hud" id="hud"></div></header>
<div class="world" id="world" aria-label="Sân chơi MondoPet"><div id="stage" class="stage" aria-label="Khung cảnh cố định 4:3">
<div class="layer background" id="backgroundLayer"><img id="shopBackground" width="320" height="240" alt="" draggable="false"></div>
<div class="layer entities" id="entityLayer"></div>
<div class="layer overlay-ui" id="uiLayer"><div id="stageSpeech" class="stage-speech" hidden></div></div>
</div><div id="assetNotice" class="asset-notice" role="status" hidden>Chưa có bộ ảnh PNG chính thức. Các điểm tương tác vẫn dùng được.</div></div>
<div class="say" id="say" aria-live="polite"></div><section class="play" id="game"></section>
<div class="overlay" id="overlay" hidden><section class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle"><header class="modalhead"><b id="mtitle"></b><button id="mclose" aria-label="Đóng">✕</button></header><div class="modalbody" id="mbody"></div></section></div></main><script>
const boot=<?php echo $data; ?>;
let s=boot.state,bag=[0,0,0],busy=false,pending=null,panel='',error='',talk='',muted=false,audio,dialogueIndex=0,guestKey='',guestMotion=0;
const el=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('vi-VN'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P=boot.products, names=['Gà sấy','Tim sấy','Mix'];
const W=320,H=240;
// All positions use world pixels; x/y are the bottom-center ground contact.
const manifest=[
 {id:'shelf',file:'prop-shelf.png',x:49,y:134,w:64,h:64,name:'Kệ hàng',panel:'market'},
 {id:'oven',file:'prop-oven.png',x:269,y:137,w:64,h:64,name:'Máy sấy',panel:'make'},
 {id:'thai',file:'char-thai.png',x:121,y:151,w:32,h:64,name:'Thái',talk:'thai'},
 {id:'truc',file:'char-truc.png',x:197,y:151,w:32,h:64,name:'Trúc',talk:'truc'},
 {id:'counter',file:'prop-counter.png',x:160,y:178,w:96,h:64,name:'Thu ngân',panel:'book'},
 {id:'mo',file:'char-mo.png',x:231,y:191,w:32,h:32,name:'Mơ',talk:'mo'},
 {id:'laiky',file:'char-laiky.png',x:82,y:207,w:48,h:48,name:'Laiky',talk:'laiky'},
 {id:'guest',file:'char-customer.png',x:161,y:229,w:32,h:64,name:'Khách'}
];
const assetURL=file=>boot.assets+file;
const missing=new Set(), sprites=new Map();
function imageState(img,file){
 img.addEventListener('error',()=>{missing.add(file);img.hidden=true;el('assetNotice').hidden=false;});
 img.addEventListener('load',()=>{missing.delete(file);img.hidden=false;el('assetNotice').hidden=missing.size===0;});
}
function placeEntity(e,x=e.x,y=e.y){
 const node=sprites.get(e.id);if(!node)return;
 node.sprite.style.left=(100*x/W)+'%';node.sprite.style.top=(100*y/H)+'%';
 node.sprite.style.zIndex=String(Math.round(y)*16+manifest.indexOf(e)+1);
 node.label.style.left=(100*x/W)+'%';node.label.style.top=(100*(y-e.h-3)/H)+'%';
}
function initStage(){
 const bg=el('shopBackground');imageState(bg,'shop-bg.png');bg.src=assetURL('shop-bg.png');
 for(const e of manifest){
  const sprite=document.createElement('img');sprite.className='sprite';sprite.alt='';sprite.draggable=false;
  sprite.width=e.w;sprite.height=e.h;sprite.style.width=(100*e.w/W)+'%';sprite.style.height=(100*e.h/H)+'%';
  imageState(sprite,e.file);sprite.src=assetURL(e.file);el('entityLayer').appendChild(sprite);
  const label=document.createElement(e.panel||e.talk?'button':'div');label.className='entity-label';label.textContent=e.name;
  if(e.panel)label.dataset.panel=e.panel;if(e.talk)label.dataset.talk=e.talk;
  el('uiLayer').appendChild(label);sprites.set(e.id,{sprite,label});placeEntity(e);
 }
}
function itemIcon(i){return '<img class="item-icon" src="'+esc(assetURL(P[i].asset))+'" width="32" height="32" alt="" draggable="false">';}
function syncStage(){
 const e=manifest.find(e=>e.id==='guest'),node=sprites.get('guest');if(!node)return;
 node.sprite.style.display=s.order?'':'none';node.label.style.display=s.order?'':'none';
 node.label.textContent=s.order?s.order.name+' · '+s.order.qty.map((n,i)=>n?names[i]+' ×'+n:'').filter(Boolean).join(' / '):'Khách';
 const key=s.order?s.day+':'+s.idx:'';
 if(key!==guestKey){guestKey=key;const generation=++guestMotion;if(key&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){const start=performance.now();const move=t=>{if(generation!==guestMotion)return;const p=Math.min(1,(t-start)/650);placeEntity(e,290+(e.x-290)*p,238+(e.y-238)*p);if(p<1)requestAnimationFrame(move);};requestAnimationFrame(move);}else placeEntity(e);} 
}
function fitStage(){
 const box=el('world'),stage=el('stage');const w=Math.max(0,Math.min(box.clientWidth,box.clientHeight*W/H));
 stage.style.width=w+'px';stage.style.height=(w*H/W)+'px';
}
const chapters=['Trúc: Mở tiệm thôi, đứa nào báo thì tự kiểm điểm.','Mơ: Khách là thượng đế, chứ không phải chủ nợ.','Trúc: Laiky, mày nhìn kho bằng ánh mắt gì đấy?','Mơ: Tiệm Mun sale rồi. Đừng hoảng, xem lại giá.','Laiky: Idol khu phố xin nhận đơn!','Thái: Tối nay mình cố thêm chút nhé em.','Trúc: Bà Bảy tới rồi, Mơ mở sổ cho chị.'];
const lines={thai:['Thái: Anh sửa máy được, sửa tính con Mơ thì chịu.','Thái: Trúc ơi, anh đóng hàng xong rồi.'],truc:['Trúc: Laiky, mày tránh cái kho ra hộ chị.','Trúc: Anh yêu, khách đang cầm tiền kìa.'],mo:['Mơ: Ông Thái, con chó kia lại nhìn kho.','Mơ: Vào đây ngắm tao hay bán hàng?','Mơ: Đừng có manifest nữa, đi làm.'],laiky:['Laiky: Em không ăn vụng, em ăn công khai.','Laiky: Mẹ Trúc ơi, em xin vía giàu!','Laiky: Em đang kiểm định chất lượng bằng niềm tin.']};
function sound(ok){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(ok?660:220,t);o.frequency.setValueAtTime(ok?880:150,t+.07);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);}catch(e){}}
function btn(op,label,i=0,n=0,disabled=false){return '<button data-op="'+op+'" data-i="'+i+'" data-n="'+n+'" '+(disabled?'disabled':'')+'>'+label+'</button>'}
function render(){
 el('hud').innerHTML='<div><small>NGÀY '+s.day+'</small><b>'+({prep:'Chuẩn bị',open:'Mở cửa',closed:'Đóng cửa'}[s.phase])+'</b></div><div><small>◉ TIỀN MẶT</small><b>'+fmt(s.cash)+'</b></div><div><small>NỢ CÒN LẠI</small><b>'+fmt(s.debt)+'</b></div>';
 const text=talk||s.last||chapters[Math.min(s.day-1,6)],colon=text.indexOf(':');
 const speaker=text.slice(0,colon);const entity=manifest.find(e=>e.name===speaker&&e.talk);const speech=el('stageSpeech');
 speech.hidden=!talk||!entity;
 if(talk&&entity){speech.textContent=text.slice(colon+1).trim();speech.style.left=(100*Math.max(66,Math.min(W-66,entity.x))/W)+'%';speech.style.top=(100*Math.max(48,entity.y-entity.h-25)/H)+'%';}el('say').innerHTML=colon>=0?'<b>'+esc(text.slice(0,colon))+'</b><span>'+esc(text.slice(colon+1))+'</span>':esc(text);
 syncStage();
 const qty=s.raw.reduce((a,b)=>a+b,0)+s.stock.reduce((a,b)=>a+b,0);
 const fresh=s.day===1&&s.phase==='prep'&&qty===0;
 const ready=!!s.order&&bag.every((n,i)=>n===s.order.qty[i]);
 let h='<div class="order"><div><b>'+(s.order?esc(s.order.name)+' · '+s.order.qty.map((n,i)=>n?names[i]+' ×'+n:'').filter(Boolean).join(' · '):s.phase==='prep'?(fresh?'Ngày đầu · Khai trương tiệm nhỏ':'Chuẩn bị hàng để mở cửa'):s.phase==='closed'?'Đã tổng kết ca bán':'Hết khách trong ca')+'</b><small>'+ (s.order?'Ngân sách '+fmt(s.order.budget)+' · Giỏ '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0)):'Kho '+qty+'/30 · Uy tín '+s.rep)+'</small></div><small>'+s.idx+'/'+s.limit+' khách<br>Combo '+s.combo+'</small></div>';
 if(s.phase!=='closed'){
 h+='<div class="rack">';
 P.forEach((p,i)=>{const n=s.order?s.order.qty[i]:0;const shortage=Math.max(0,n-s.stock[i]);const matched=!!s.order&&n>0&&bag[i]===n;
 h+='<div class="item '+(matched?'matched':'')+'"><button class="pick" data-local="plus" data-i="'+i+'" '+(!s.order||bag[i]>=s.stock[i]?'disabled':'')+'>'+itemIcon(i)+'<strong>'+names[i]+'</strong><small>Kho '+s.stock[i]+' · '+fmt(s.prices[i])+'</small>'+(s.order?'<b class="count">'+bag[i]+'/'+n+'</b>':'')+'</button>';
 if(s.order){h+='<div class="step"><button data-local="minus" data-i="'+i+'" '+(!bag[i]?'disabled':'')+' aria-label="Bỏ một '+names[i]+'">−</button><small>'+ (matched?'Đã đủ':'Chạm ảnh lấy hàng')+'</small></div>'+(shortage?'<button class="restock" data-op="batch" data-i="'+i+'" data-n="'+Math.min(5,Math.max(2,shortage))+'">Làm thêm '+Math.min(5,Math.max(2,shortage))+'</button>':'');}
 else if(!fresh)h+='<button data-op="batch" data-i="'+i+'" data-n="5">Làm mẻ 5</button>';
 h+='</div>';});h+='</div>';
 }
 h+='<div class="actions">';
 if(s.phase==='prep')h+=fresh?'<button class="primary" data-op="starter">Chuẩn bị 12 gói & mở tiệm · 129.000 xu</button>':'<button class="primary" data-op="open" '+(!s.stock.some(n=>n)?'disabled':'')+'>Mở cửa đón khách</button>';
 else if(s.order)h+='<button data-op="skip">Bỏ qua</button><button class="primary" data-op="serve" '+(!ready?'disabled':'')+'>'+(ready?'Giao hàng · '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0)):'Chọn đủ món khách gọi')+'</button>';
 else if(s.phase==='open')h+='<button class="primary" data-op="close">Đóng cửa · Tổng kết</button>';
 else h+='<button data-panel="book">Tổng kết</button><button class="primary" data-op="next">Ngày tiếp theo →</button>';
 h+='</div><div class="nav"><button data-panel="market">Nhập hàng</button><button data-panel="make">Chế biến</button><button data-panel="price">Định giá</button><button data-panel="book">Sổ sách</button></div><div class="err" role="alert">'+esc(error)+'</div>';
 if(pending)h+='<button id="retry">↻ Kiểm tra lại giao dịch</button>';
 el('game').innerHTML=h;if(s.phase==='closed'&&!panel&&s.day>=7&&s.debt>0){/* debt remains available in ledger */}
 if(busy||pending)el('game').querySelectorAll('[data-op],[data-local]').forEach(x=>x.disabled=true);
 if(panel)renderPanel();
}
function renderPanel(){
 const titles={market:'Chợ đầu mối',make:'Máy sấy của Thái',price:'Bảng giá của Trúc',book:'Sổ sách của Mơ'};el('mtitle').textContent=titles[panel];let h='';
 if(panel==='market'||panel==='make'||panel==='price'){
 if(s.phase==='closed')h='<p>Đã đóng cửa. Sang ngày mới để tiếp tục.</p>';
 else P.forEach((p,i)=>{const q=panel==='market'?s.raw[i]:s.stock[i],cost=panel==='market'?p.raw+(s.phase==='open'?1000:0):p.make;h+='<div class="goods"><div><b>'+itemIcon(i)+' '+esc(p.name)+'</b><small>'+(panel==='price'?'Giá hiện tại '+fmt(s.prices[i]):panel==='market'?'Nguyên liệu '+q+' · '+fmt(cost)+'/phần':'Nguyên liệu '+s.raw[i]+' · Thành phẩm '+q+' · '+fmt(cost)+'/phần')+'</small></div><div class="buttons">';
 if(panel==='price')h+=s.phase==='prep'?'<input type="number" min="5000" max="50000" id="price'+i+'" value="'+s.prices[i]+'">'+btn('price','Lưu',i):'<small>Chỉnh trước ca</small>';
 else h+=btn(panel==='market'?'buy':'make','+1',i,1,panel==='make'&&!s.raw[i])+btn(panel==='market'?'buy':'make','+5',i,panel==='make'?Math.min(5,s.raw[i]):5,panel==='make'&&!s.raw[i]);h+='</div></div>';});
 }else{
 const r=s.history[s.history.length-1];h+=[['Tiền mặt',s.cash],['Nợ',s.debt],['Giá vốn tồn kho',s.stockcost.reduce((a,b)=>a+b,0)+s.rawcost.reduce((a,b)=>a+b,0)],['Doanh thu ca',s.revenue],['Lợi nhuận ca',s.revenue-s.cogs-s.expense]].map(x=>'<div class="stat"><span>'+x[0]+'</span><b>'+fmt(x[1])+' xu</b></div>').join('');
 if(r&&s.phase==='closed')h+='<p>Ngày '+r.day+' · '+r.sales+' đơn thành công.</p>';
 if(s.phase==='closed'&&s.day>=7&&s.debt>0)h+='<button class="wide primary" data-op="pay">Trả nợ · giữ 80.000 vốn</button>';
 h+='<p>Tiền ảo, không ảnh hưởng kho thật hay Boss Đại Chiến.</p><button class="wide" id="read">Đọc lại tiến độ</button>';
 }
 if(error)h+='<p class="err">'+esc(error)+'</p>';if(pending)h+='<button class="wide" id="retryModal">↻ Kiểm tra lại giao dịch</button>';
 el('mbody').innerHTML=h;el('overlay').hidden=false;
 if(busy||pending)el('mbody').querySelectorAll('[data-op],input').forEach(x=>x.disabled=true);
}
function pop(v){const x=document.createElement('div');x.className='cashpop';x.textContent='+'+fmt(v);el('uiLayer').appendChild(x);setTimeout(()=>x.remove(),900);}
async function request(a){if(busy)return;busy=true;error='';render();
 try{const form=new URLSearchParams({action:'mpstory_action',nonce:boot.nonce,mode:a?'write':'read',payload:a?JSON.stringify(a):''}),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);let j;
 try{const r=await fetch(boot.url,{method:'POST',credentials:'same-origin',body:form,signal:ctrl.signal});j=await r.json();}finally{clearTimeout(timer);}
 if(j.success){const old=s;s=j.data;pending=null;talk='';if(!a||a.op==='serve'||a.op==='skip'||s.idx!==old.idx)bag=[0,0,0];else bag=bag.map((n,i)=>Math.min(n,s.stock[i]));if(a?.op==='serve'&&s.cash>old.cash){pop(s.cash-old.cash);}if(a?.op==='batch'&&panel==='make')panel='';sound(true);}
 else{if(j.data?.state){s=j.data.state;bag=[0,0,0];pending=null;}else if(j.data?.message&&!j.data.message.startsWith('Chưa xác nhận'))pending=null;error=j.data?.message||'Chưa xác nhận được giao dịch.';sound(false);}
 }catch(e){error='Mất kết nối. Kiểm tra lại giao dịch trước khi chơi tiếp.';}finally{busy=false;render();}
}
function id(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
el('app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='mute'){muted=!muted;b.textContent=muted?'♪ ×':'♫';return;}
 if(b.id==='mclose'){panel='';el('overlay').hidden=true;return;}
 if(b.id==='retry'||b.id==='retryModal'||b.id==='read'){request(pending||null);return;}
 if(b.dataset.panel){panel=b.dataset.panel;renderPanel();return;}
 if(b.dataset.talk){const a=lines[b.dataset.talk];talk=a[dialogueIndex++%a.length];render();return;}
 if(busy||pending)return;const i=Number(b.dataset.i||0);
 if(b.dataset.local){bag[i]=Math.max(0,Math.min(s.stock[i],bag[i]+(b.dataset.local==='plus'?1:-1)));sound(true);render();return;}
 const op=b.dataset.op;if(!op)return;const a={op,i,rev:s.rev,id:id()};if(Number(b.dataset.n)>0)a.n=Number(b.dataset.n);if(op==='price')a.value=Number(el('price'+i).value);if(op==='serve')a.bag=bag.slice();pending=a;request(a);
});
function fit(){const v=window.visualViewport,h=v&&v.scale===1?v.height:window.innerHeight;if(h>0)document.documentElement.style.setProperty('--vh',Math.floor(h)+'px')}
initStage();fit();fitStage();window.addEventListener('resize',()=>{fit();fitStage()},{passive:true});window.visualViewport?.addEventListener('resize',()=>{fit();fitStage()},{passive:true});if(window.ResizeObserver)new ResizeObserver(fitStage).observe(el('world'));
el('app').addEventListener('error',e=>{if(e.target.classList?.contains('item-icon'))e.target.hidden=true;},true);
render();
 </script></body></html><?php exit;
},-32700);
