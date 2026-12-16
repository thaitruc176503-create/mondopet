<?php
/**
 * Plugin Name: MondoPet Story
 * Description: Independent account-bound shop simulation, private owner pilot.
 * Version: 0.2.0
 */
defined('ABSPATH') || exit;
function mpstory_products(){return [
 ['name'=>'Vụn gà sấy','icon'=>'🍗','raw'=>6000,'make'=>2000,'price'=>15000],
 ['name'=>'Tim gà sấy','icon'=>'🥩','raw'=>9000,'make'=>3000,'price'=>22000],
 ['name'=>'Vụn sấy Mix','icon'=>'📦','raw'=>12000,'make'=>3000,'price'=>28000]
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
 if(in_array($op,['buy','make','price'],true)){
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
  return 'PASS '.($checks+1).' checks; 7 days; cash '.$s['cash'].'; debt 0';
 }catch(Throwable $e){return 'FAIL '.$e->getMessage();}
}
add_action('admin_menu',function(){add_menu_page('MondoPet Story','MondoPet Story','manage_options','mpstory',function(){echo '<div class="wrap"><h1>MondoPet Story · Thử nghiệm riêng</h1><p>'.esc_html(mpstory_test()).'</p><p><a class="button button-primary" href="'.esc_url(home_url('/?mondostory=1')).'">Vào chơi</a></p><p>Chỉ quản trị viên. Không dùng kho hoặc quà thật.</p></div>';},'dashicons-store');});
add_action('template_redirect',function(){
 if(!isset($_GET['mondostory']))return;
 nocache_headers();header('X-Robots-Tag: noindex, nofollow',true);
 if(!mpstory_allowed()){status_header(200);echo '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPet Story</title><body><h1>MondoPet Story · Hai Boss khởi nghiệp</h1><p>Bản chơi thử riêng dành cho quản trị viên.</p><h2>'.(strpos(mpstory_test(),'PASS ')===0?'Kiểm thử luật chơi: PASS':'Kiểm thử luật chơi: CHƯA ĐẠT').'</h2><a href="'.esc_url(wp_login_url(home_url('/?mondostory=1'))).'">Đăng nhập quản trị</a> · <a href="'.esc_url(home_url('/?mondoplay=1')).'">Boss Đại Chiến</a></body></html>';exit;}
 try{$s=mpstory_load(get_current_user_id());}catch(Throwable $e){status_header(503);echo 'Chưa khởi tạo được sổ game.';exit;}
 $data=wp_json_encode(['state'=>mpstory_view($s),'products'=>mpstory_products(),'nonce'=>wp_create_nonce('mpstory'),'url'=>admin_url('admin-ajax.php')],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPet Story · 0.2.0</title><style>
:root{color-scheme:light;--ink:#294940;--cream:#fff7e3;--green:#326b58;--line:#c4b08a}*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none}body{position:fixed;inset:0;background:#183b33;color:var(--ink);font:15px system-ui,sans-serif}button,input{font:inherit}button{cursor:pointer;touch-action:manipulation;border:0;font-weight:750;color:var(--ink);border-radius:12px;background:#e7ead6;min-height:40px;padding:7px 10px}button:disabled{opacity:.45;cursor:default}button:focus-visible,a:focus-visible{outline:3px solid #dba84b;outline-offset:2px}.primary{background:#357358;color:white;box-shadow:0 3px #234a3d}.app{height:100vh;height:100dvh;height:var(--vh,100dvh);max-width:650px;margin:auto;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:7px;padding:calc(7px + env(safe-area-inset-top)) calc(9px + env(safe-area-inset-right)) calc(7px + env(safe-area-inset-bottom)) calc(9px + env(safe-area-inset-left));background:#e9e8d6;overflow:hidden}.header{display:grid;gap:5px}.brand{display:flex;align-items:center;justify-content:space-between;gap:8px}.brand strong{font-size:17px;letter-spacing:-.4px}.brand a{font-size:11px;color:#396353;text-decoration:none}.brand button{min-height:30px;padding:4px 10px;font-size:12px}.hud{display:grid;grid-template-columns:1fr 1.45fr 1.25fr;gap:5px}.hud div{background:#fffaec;border:1px solid #c4d4bc;border-radius:9px;padding:5px 8px}.hud small{display:block;font-size:10px;color:#5b6d5e}.hud b{font-size:clamp(12px,3.7vw,19px);font-variant-numeric:tabular-nums}.world{position:relative;min-height:0;overflow:hidden;border:2px solid #527d67;border-radius:15px;background:#b9d6b0;isolation:isolate}.world svg{width:100%;height:100%;display:block}.spot{position:absolute;display:grid;place-items:center;min-height:34px;padding:3px 7px;border:1px solid #9c8a61;background:#fff8e1;box-shadow:0 2px 0 #8b775f55;font-size:11px;transform:translate(-50%,-50%);z-index:2;white-space:nowrap}.spot:active{transform:translate(-50%,-50%) scale(.94)}.spot.market{left:13%;top:28%}.spot.oven{left:83%;top:30%}.spot.register{left:79%;top:60%}.spot.cat{left:67%;top:44%}.spot.dog{left:26%;top:63%}.world .label{font-size:10px;fill:#365649;font-weight:bold;text-anchor:middle}.npc{animation:arrive .45s ease-out both}.moving .npc{animation:arrive .45s ease-out both}.bob{animation:bob 2s ease-in-out infinite;transform-box:fill-box;transform-origin:center bottom}.bob2{animation:bob 2.5s ease-in-out .5s infinite;transform-box:fill-box;transform-origin:center bottom}.blink{animation:blink 5s step-end infinite;transform-origin:center;transform-box:fill-box}.steam{animation:steam 2.2s infinite;transform-origin:center;transform-box:fill-box}.cashpop{position:absolute;top:43%;left:50%;font-size:23px;font-weight:1000;color:#236c43;text-shadow:0 1px #fff,1px 0 #fff;pointer-events:none;animation:rise .85s ease-out forwards;z-index:3}.say{background:#254d40;color:#fff4d9;padding:7px 10px;border-radius:10px;font-size:12px;min-height:39px;display:flex;align-items:center;gap:8px;line-height:1.35}.say b{color:#f6cc78;white-space:nowrap}.play{display:grid;gap:5px;min-width:0}.order{background:#fffaec;border:1px solid #d9c9a3;border-radius:12px;padding:6px 9px;min-height:39px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px}.order b{display:block;font-size:13px}.order small{font-size:10px;color:#657265}.rack{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.item{min-width:0;background:#fff9e7;border:1px solid #d4c39f;border-radius:11px;padding:4px;display:grid;gap:2px;text-align:center}.item strong{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.item .icon{font-size:23px;line-height:1.1}.item small{font-size:10px;color:#526b58}.step{display:flex;align-items:center;justify-content:space-between;gap:3px}.step button{padding:0;min-height:32px;min-width:32px;background:#dcebd6;font-size:20px}.step b{font-size:15px}.actions{display:flex;gap:5px}.actions button{flex:1;min-width:0;font-size:12px;min-height:40px}.actions .primary{flex:2}.nav{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.nav button{display:grid;gap:1px;justify-items:center;font-size:10px;padding:4px;min-height:37px;border:1px solid #b3c3a8;background:#dce8cf}.nav button span{font-size:18px;line-height:1}.err{font-size:12px;color:#8d322c;min-height:0}.err:empty{display:none}.overlay{position:absolute;inset:0;background:#132c25aa;z-index:10;display:grid;place-items:center;padding:12px}.overlay[hidden]{display:none}.modal{width:min(100%,420px);max-height:90%;min-height:0;display:flex;flex-direction:column;background:#fff8e8;border:2px solid #ac986f;border-radius:18px;box-shadow:0 12px 30px #112e2866;overflow:hidden}.modalhead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px;background:#e4ebd6}.modalhead b{font-size:17px}.modalhead button{min-width:36px;min-height:36px;padding:4px}.modalbody{padding:12px;overflow:auto;overscroll-behavior:contain;min-height:0}.goods{display:grid;grid-template-columns:1fr auto;gap:7px;align-items:center;padding:10px 0;border-bottom:1px solid #dcd2b8}.goods b{display:block;font-size:14px}.goods small{font-size:12px;color:#597060}.goods .buttons{display:flex;gap:4px}.goods button{font-size:12px;min-width:40px}.goods input{width:90px;min-height:40px;border:1px solid #b4c2a8;border-radius:8px;padding:6px;font-size:16px}.stat{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #e1d7c0;font-size:14px}.stat b{font-variant-numeric:tabular-nums}.modal p{font-size:13px}.modal .wide{width:100%;margin-top:8px}.app{position:relative}.busy .world{cursor:progress}@keyframes bob{50%{transform:translateY(-2px)}}@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}@keyframes arrive{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:translateX(0)}}@keyframes rise{from{opacity:1;transform:translate(-50%,0)}to{opacity:0;transform:translate(-50%,-45px)}}@keyframes steam{0%{opacity:.15;transform:translateY(5px)}65%{opacity:.8}100%{opacity:0;transform:translateY(-8px)}}@media(max-height:650px){.app{gap:4px}.brand strong{font-size:15px}.hud div{padding:3px 6px}.hud b{font-size:14px}.say{min-height:30px;font-size:11px;padding:4px 8px}.order{min-height:32px;padding:4px 6px}.rack .icon{font-size:18px}.item{padding:2px}.nav button{min-height:33px}.actions button{min-height:36px}.spot{min-height:27px;font-size:10px}.brand button{min-height:25px}}@media(orientation:landscape) and (max-height:550px){.app{max-width:none;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}.header{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}.hud{flex:1;max-width:380px}.world{grid-column:1;grid-row:2}.say{grid-column:1;grid-row:3}.play{grid-column:2;grid-row:2/4;align-content:center}.overlay{grid-column:1/-1;grid-row:1/-1}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important}}
</style></head><body><main class="app" id="app"><header class="header"><div class="brand"><strong>🐾 Tiệm nhỏ, nợ to!</strong><button id="mute" aria-label="Âm thanh">♫</button><a href="<?php echo esc_url(home_url('/?mondoplay=1')); ?>">Đại Chiến ↗</a></div><div class="hud" id="hud"></div></header>
<div class="world" id="world"><svg viewBox="0 0 360 360" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Cửa tiệm MondoPet, Thái và Trúc phục vụ khách, Laiky và Mơ đứng cạnh quầy">
<defs><pattern id="floor" width="36" height="26" patternUnits="userSpaceOnUse"><rect width="36" height="26" fill="#ddbc91"/><path d="M0 0H36V26" fill="none" stroke="#c9a77b"/></pattern><pattern id="awning" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#f5edcf"/><rect width="20" height="20" fill="#72a990"/></pattern><g id="bagshape"><path d="M0 2H13L12 6V22H1V6Z" fill="#efdfad" stroke="#a98150"/><rect x="2" y="10" width="9" height="6" rx="2" fill="#8bb69b"/><circle cx="6.5" cy="13" r="2" fill="#fff9dc"/></g><g id="human"><ellipse cx="0" cy="32" rx="19" ry="5" fill="#8c795b" opacity=".22"/><path d="M-10 15H-1V31H-12V27ZM2 15H11L13 27V31H2Z" fill="#445953"/><path d="M-14-5Q0-11 14-5L18 16H-18Z" fill="#f1d0a7" stroke="#a88765"/><path d="M-15-2L-22 14L-16 18L-7 3M15-2L22 14L16 18L7 3" fill="#e9b995" stroke="#a88765"/><rect x="-15" y="-32" width="30" height="31" rx="12" fill="#efc6a0" stroke="#aa825e"/><path d="M-16-12V-26Q-14-38 0-38Q15-38 16-25V-16L10-24H-10Z" fill="#41463c"/><circle cx="-6" cy="-16" r="1.8" fill="#3a4136"/><circle cx="6" cy="-16" r="1.8" fill="#3a4136"/><path d="M-3-8Q0-5 3-8" fill="none" stroke="#9f6751" stroke-width="1.4"/></g></defs>
<rect width="360" height="360" fill="#c0dcb3"/><path d="M0 0H360V60H0Z" fill="#b7d9d4"/><circle cx="310" cy="22" r="13" fill="#ffedaa"/><path d="M12 27Q24 10 42 25Q60 14 77 27Z" fill="#f8f5df"/><g fill="#87af81"><circle cx="14" cy="52" r="24"/><circle cx="344" cy="56" r="28"/><circle cx="22" cy="93" r="22"/><circle cx="345" cy="112" r="24"/></g><rect x="31" y="35" width="298" height="185" rx="4" fill="#f6e7c6" stroke="#917f5c" stroke-width="2"/><rect x="24" y="45" width="312" height="37" rx="4" fill="#486f57" stroke="#2c5541" stroke-width="2"/><text x="180" y="69" font-size="23" fill="#fff4cc" text-anchor="middle" font-weight="900" letter-spacing="2">MONDOPET</text><rect x="23" y="82" width="314" height="23" rx="2" fill="url(#awning)" stroke="#638d74"/><rect x="35" y="106" width="290" height="115" fill="#e7c6a0"/><rect x="42" y="113" width="68" height="70" rx="3" fill="#a77d55"/><rect x="48" y="119" width="56" height="57" fill="#f2dbb3"/><path d="M48 147H104" stroke="#a77d55" stroke-width="4"/><g><use href="#bagshape" x="51" y="122"/><use href="#bagshape" x="69" y="122"/><use href="#bagshape" x="87" y="122"/><use href="#bagshape" x="51" y="150"/><use href="#bagshape" x="69" y="150"/><use href="#bagshape" x="87" y="150"/></g><rect x="139" y="113" width="75" height="52" rx="3" fill="#a4c7bd" stroke="#946f4b" stroke-width="4"/><path d="M176 115V163M140 139H213" stroke="#f6e7c6" stroke-width="4"/><rect x="251" y="115" width="65" height="63" rx="5" fill="#8b9e93" stroke="#577064" stroke-width="2"/><rect x="258" y="124" width="51" height="34" rx="3" fill="#405b55"/><path d="M262 134H305M262 145H305" stroke="#b0bca0" stroke-width="2"/><circle cx="302" cy="168" r="3" fill="#f4ce73"/><g id="steam" class="steam" fill="none" stroke="#fff8db" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M271 115q-5-8 0-15M284 115q5-8 0-15"/></g>
<rect x="0" y="222" width="360" height="138" fill="url(#floor)"/><rect x="33" y="195" width="294" height="29" rx="3" fill="#b88d5b" stroke="#866846" stroke-width="2"/><rect x="37" y="223" width="286" height="32" fill="#719c7e" stroke="#547961" stroke-width="2"/><path d="M49 229H311V247H49Z" fill="#8db39a"/><text x="180" y="244" text-anchor="middle" font-size="12" fill="#f9efd0" font-weight="bold">SNACK CHO BOSS</text>
<g transform="translate(130 170)"><g class="bob"><use href="#human"/><path d="M-13-1H13L12 20H-12Z" fill="#a8c9d1"/><path d="M-14-21H-1V-12H-14ZM1-21H14V-12H1ZM-1-17H1" fill="none" stroke="#394c47" stroke-width="1.8"/></g><text y="42" class="label">Thái</text></g>
<g transform="translate(218 170)"><g class="bob2"><path d="M-21-26Q-21-48 0-45Q21-44 21-26V7H-21Z" fill="#4a4239"/><use href="#human"/><path d="M-13-1H13L12 20H-12Z" fill="#eac3af"/><path d="M-13-24Q-1-34 14-24" fill="none" stroke="#514337" stroke-width="6"/></g><text y="42" class="label">Trúc</text></g>
<g transform="translate(94 262)"><g class="bob"><ellipse cx="0" cy="20" rx="24" ry="6" fill="#9c815e" opacity=".25"/><ellipse cx="9" cy="4" rx="23" ry="16" fill="#faf7e6" stroke="#abbab0"/><path d="M27 3Q40-10 31-17Q20-15 22-4" fill="#fffbed" stroke="#b5c2b5" stroke-width="2"/><path d="M-22-27L-14-40L-4-27H10L22-40L25-21Q32 0 4 7Q-24 7-25-10Z" fill="#fffdf2" stroke="#a6b7b2" stroke-width="1.6"/><path d="M-16-27L-13-33L-8-25M14-26L21-33L21-24" fill="#e1b5ae"/><g class="blink" fill="#334c46"><circle cx="-9" cy="-13" r="3"/><circle cx="10" cy="-13" r="3"/></g><ellipse cx="1" cy="-5" rx="4" ry="3" fill="#34463e"/><path d="M-6 0Q1 8 8 0" fill="#bd777b"/><path d="M-14 6H15L1 22Z" fill="#6faacb" stroke="#4f8cab"/><path d="M-10 12V20M13 13V20" stroke="#e7e4d7" stroke-width="8" stroke-linecap="round"/></g><text y="35" class="label">Laiky ♀</text></g>
<g transform="translate(246 205)"><g class="bob2"><ellipse cy="15" rx="20" ry="4" fill="#8a7354" opacity=".25"/><path d="M16 9Q34 13 30-4" fill="none" stroke="#b58a50" stroke-width="8" stroke-linecap="round"/><ellipse cy="6" rx="17" ry="17" fill="#cfaa70"/><path d="M-20-22L-18-35L-5-26H7L19-35L21-21Q29 0 0 6Q-27 4-20-22Z" fill="#dfb77d" stroke="#a7804c" stroke-width="1.5"/><path d="M-11-9Q0-15 11-9L13 0Q0 5-13 0Z" fill="#efcea0"/><g class="blink" stroke="#53613b" stroke-width="2"><path d="M-13-15L-3-13M4-13L14-16"/></g><path d="M-2-5H3L0-2Z" fill="#986956"/><path d="M-14-29L-25-34V-22L-14-26L-3-22V-34Z" fill="#cf83a0" stroke="#a65e79"/><circle cx="-14" cy="-28" r="3" fill="#edafbc"/></g><text y="32" class="label">Mơ ♀</text></g>
<g id="guest" transform="translate(180 308)"><g class="npc"><use href="#human"/><path id="guestshirt" d="M-13-1H13L12 20H-12Z" fill="#d7a979"/><g transform="translate(28 14)"><ellipse rx="11" ry="8" fill="#c58c53"/><circle cx="-6" cy="-7" r="8" fill="#f1d5a3"/><circle cx="-9" cy="-8" r="1.5" fill="#584b38"/></g></g><rect x="-66" y="-75" width="132" height="25" rx="9" fill="#fff9e6" stroke="#b89e72"/><path d="M-7-50L0-43L7-50" fill="#fff9e6"/><text id="guesttext" x="0" y="-59" font-size="11" text-anchor="middle" fill="#365649" font-weight="bold">Khách tới!</text></g>
</svg><button class="spot market" data-panel="market">🧺 Chợ</button><button class="spot oven" data-panel="make">♨ Máy sấy</button><button class="spot register" data-panel="book">▤ Sổ sách</button><button class="spot cat" data-talk="mo">💬</button><button class="spot dog" data-talk="laiky">💬</button></div>
<div class="say" id="say" aria-live="polite"></div><section class="play" id="game"></section>
<div class="overlay" id="overlay" hidden><section class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle"><header class="modalhead"><b id="mtitle"></b><button id="mclose" aria-label="Đóng">✕</button></header><div class="modalbody" id="mbody"></div></section></div></main><script>
const boot=<?php echo $data; ?>;
let s=boot.state,bag=[0,0,0],busy=false,pending=null,panel='',error='',talk='',muted=false,audio,dialogueIndex=0;
const el=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('vi-VN'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P=boot.products, names=['Gà sấy','Tim sấy','Mix'], icons=['🍗','🥩','📦'];
const chapters=['Trúc: Mở tiệm thôi, đứa nào báo thì tự kiểm điểm.','Mơ: Khách là thượng đế, chứ không phải chủ nợ.','Trúc: Laiky, mày nhìn kho bằng ánh mắt gì đấy?','Mơ: Tiệm Mun sale rồi. Đừng hoảng, xem lại giá.','Laiky: Idol khu phố xin nhận đơn!','Thái: Tối nay mình cố thêm chút nhé em.','Trúc: Bà Bảy tới rồi, Mơ mở sổ cho chị.'];
const lines={mo:['Mơ: Ông Thái, con chó kia lại nhìn kho.','Mơ: Vào đây ngắm tao hay bán hàng?','Mơ: Đừng có manifest nữa, đi làm.'],laiky:['Laiky: Em không ăn vụng, em ăn công khai.','Laiky: Mẹ Trúc ơi, em xin vía giàu!','Laiky: Em đang kiểm định chất lượng bằng niềm tin.']};
function sound(ok){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(ok?660:220,t);o.frequency.setValueAtTime(ok?880:150,t+.07);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);}catch(e){}}
function btn(op,label,i=0,n=0,disabled=false){return '<button data-op="'+op+'" data-i="'+i+'" data-n="'+n+'" '+(disabled?'disabled':'')+'>'+label+'</button>'}
function render(){
 el('hud').innerHTML='<div><small>NGÀY '+s.day+'</small><b>'+({prep:'Chuẩn bị',open:'Mở cửa',closed:'Đóng cửa'}[s.phase])+'</b></div><div><small>◉ TIỀN MẶT</small><b>'+fmt(s.cash)+'</b></div><div><small>NỢ CÒN LẠI</small><b>'+fmt(s.debt)+'</b></div>';
 const text=talk||s.last||chapters[Math.min(s.day-1,6)],colon=text.indexOf(':');el('say').innerHTML=colon>=0?'<b>'+esc(text.slice(0,colon))+'</b><span>'+esc(text.slice(colon+1))+'</span>':esc(text);
 el('guest').style.display=s.order?'':'none';el('guesttext').textContent=s.order?s.order.name:'';
 el('guestshirt').setAttribute('fill',['#d7a979','#8db6a3','#a3b4d1','#d5a1af'][s.idx%4]);
 const qty=s.raw.reduce((a,b)=>a+b,0)+s.stock.reduce((a,b)=>a+b,0);
 let h='<div class="order"><div><b>'+(s.order?esc(s.order.name)+' · '+s.order.qty.map((n,i)=>n?names[i]+' ×'+n:'').filter(Boolean).join(' · '):s.phase==='prep'?'Chuẩn bị hàng để mở cửa':s.phase==='closed'?'Đã tổng kết ca bán':'Hết khách trong ca')+'</b><small>'+ (s.order?'Ngân sách '+fmt(s.order.budget)+' · Giỏ '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0)):'Kho '+qty+'/30 · Uy tín '+s.rep)+'</small></div><small>'+s.idx+'/'+s.limit+' khách<br>Combo '+s.combo+'</small></div>';
 if(s.phase!=='closed'){h+='<div class="rack">';P.forEach((p,i)=>{h+='<div class="item"><div class="icon">'+icons[i]+'</div><strong>'+names[i]+'</strong><small>Kho '+s.stock[i]+' · '+fmt(s.prices[i])+'</small>'+(s.order?'<div class="step"><button data-local="minus" data-i="'+i+'" '+(!bag[i]?'disabled':'')+'>−</button><b>'+bag[i]+'</b><button data-local="plus" data-i="'+i+'" '+(bag[i]>=s.stock[i]?'disabled':'')+'>+</button></div>':'<button data-panel="make">Chế biến</button>')+'</div>';});h+='</div>';}
 h+='<div class="actions">';
 if(s.phase==='prep')h+='<button class="primary" data-op="open" '+(!s.stock.some(n=>n)?'disabled':'')+'>Mở cửa đón khách</button>';
 else if(s.order)h+='<button data-op="skip">Bỏ qua</button><button class="primary" data-op="serve">✓ Giao hàng · '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0))+'</button>';
 else if(s.phase==='open')h+='<button class="primary" data-op="close">Đóng cửa · Tổng kết</button>';
 else h+='<button data-panel="book">Tổng kết</button><button class="primary" data-op="next">Ngày tiếp theo →</button>';
 h+='</div><div class="nav"><button data-panel="market"><span>🧺</span>Nhập hàng</button><button data-panel="make"><span>♨</span>Chế biến</button><button data-panel="price"><span>🏷</span>Định giá</button><button data-panel="book"><span>▤</span>Sổ sách</button></div><div class="err" role="alert">'+esc(error)+'</div>';
 if(pending)h+='<button id="retry">↻ Kiểm tra lại giao dịch</button>';
 el('game').innerHTML=h;
 if(busy||pending)el('game').querySelectorAll('[data-op],[data-local]').forEach(x=>x.disabled=true);
 if(panel)renderPanel();
}
function renderPanel(){
 const titles={market:'Chợ đầu mối',make:'Máy sấy của Thái',price:'Bảng giá của Trúc',book:'Sổ sách của Mơ'};el('mtitle').textContent=titles[panel];let h='';
 if(panel==='market'||panel==='make'||panel==='price'){
 if(s.phase==='closed')h='<p>Đã đóng cửa. Sang ngày mới để tiếp tục.</p>';
 else P.forEach((p,i)=>{const q=panel==='market'?s.raw[i]:s.stock[i],cost=panel==='market'?p.raw+(s.phase==='open'?1000:0):p.make;h+='<div class="goods"><div><b>'+icons[i]+' '+esc(p.name)+'</b><small>'+(panel==='price'?'Giá hiện tại '+fmt(s.prices[i]):panel==='market'?'Nguyên liệu '+q+' · '+fmt(cost)+'/phần':'Nguyên liệu '+s.raw[i]+' · Thành phẩm '+q+' · '+fmt(cost)+'/phần')+'</small></div><div class="buttons">';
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
function pop(v){const x=document.createElement('div');x.className='cashpop';x.textContent='+'+fmt(v);el('world').appendChild(x);setTimeout(()=>x.remove(),900);}
async function request(a){if(busy)return;busy=true;error='';render();
 try{const form=new URLSearchParams({action:'mpstory_action',nonce:boot.nonce,mode:a?'write':'read',payload:a?JSON.stringify(a):''}),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);let j;
 try{const r=await fetch(boot.url,{method:'POST',credentials:'same-origin',body:form,signal:ctrl.signal});j=await r.json();}finally{clearTimeout(timer);}
 if(j.success){const old=s;s=j.data;pending=null;talk='';if(!a||a.op==='serve'||a.op==='skip'||s.idx!==old.idx)bag=[0,0,0];else bag=bag.map((n,i)=>Math.min(n,s.stock[i]));if(a?.op==='serve'&&s.cash>old.cash){pop(s.cash-old.cash);const guest=el('guest');guest.classList.remove('npc');void guest.getBoundingClientRect();guest.classList.add('npc');}sound(true);}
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
 if(b.dataset.local){bag[i]=Math.max(0,Math.min(s.stock[i],bag[i]+(b.dataset.local==='plus'?1:-1)));render();return;}
 const op=b.dataset.op;if(!op)return;const a={op,i,rev:s.rev,id:id()};if(Number(b.dataset.n)>0)a.n=Number(b.dataset.n);if(op==='price')a.value=Number(el('price'+i).value);if(op==='serve')a.bag=bag.slice();pending=a;request(a);
});
function fit(){const v=window.visualViewport,h=v&&v.scale===1?v.height:window.innerHeight;if(h>0)document.documentElement.style.setProperty('--vh',Math.floor(h)+'px')}
fit();window.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('resize',fit,{passive:true});render();
 </script></body></html><?php exit;
},-32700);
