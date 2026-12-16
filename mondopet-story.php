<?php
/**
 * Plugin Name: MondoPet Story
 * Description: Independent account-bound shop simulation, private owner pilot.
 * Version: 0.1.1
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
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPet Story</title><style>
 *{box-sizing:border-box}body{margin:0;background:#dce9df;color:#183b32;font:16px system-ui,sans-serif}main{max-width:760px;margin:auto;min-height:100dvh;background:#f9f4e5;padding:12px 12px 28px}a{color:#165b4a}h1{font-size:23px;margin:8px 0}h2{font-size:18px;margin:10px 0}.top{display:flex;justify-content:space-between;align-items:center;gap:8px}.hud{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}.hud div,.panel{background:#fffdf6;border:1px solid #c9d7c5;border-radius:12px;padding:10px}.hud b{display:block;font-size:17px}.hud small,small{color:#52665d}.scene{position:relative;overflow:hidden;border:3px solid #795f49;border-radius:12px;background:linear-gradient(#c5e4d1 0 30%,#f1d9b8 30% 75%,#d6b68a 75%);height:218px;display:flex;align-items:end;justify-content:space-around;padding:25px 8px 32px}.scene:before{content:"MONDOPET";position:absolute;top:0;left:0;right:0;text-align:center;background:repeating-linear-gradient(90deg,#72ae93 0 24px,#e9f2d4 24px 48px);border-bottom:4px solid #537762;font-weight:1000;letter-spacing:5px;padding:10px;color:#14392f;text-shadow:1px 1px #fff}.scene:after{content:"";position:absolute;bottom:0;left:0;right:0;height:27px;background:repeating-linear-gradient(90deg,#bd9166 0 40px,#b2865e 40px 43px);border-top:6px solid #8c694d}.actor{position:relative;z-index:1;text-align:center;width:24%;font-weight:800;font-size:13px}.actor svg{display:block;width:100%;height:104px;image-rendering:pixelated;animation:bob 2s steps(2,end) infinite}.actor:nth-child(2n) svg{animation-delay:.7s}.actor:nth-child(3) svg{height:77px}.actor:nth-child(4) svg{height:64px}.actor span{background:#fff9e8;padding:2px 8px;border-radius:6px}.say{min-height:57px;padding:10px 12px;background:#234a3e;color:#fff9e8;border-radius:10px;margin:8px 0;font-size:14px}.chapter{font-size:13px;color:#456052}.panel{margin:8px 0}button,input{font:inherit}button{border:1px solid #97b5a3;border-radius:9px;background:#e4f1e5;color:#153b31;font-weight:700;padding:10px 9px;min-height:44px;cursor:pointer;touch-action:manipulation}button.primary{background:#255e49;color:white;border-color:#255e49}button:disabled{opacity:.45;cursor:default}.products{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.product{background:#f0f4e8;border-radius:10px;padding:8px;display:grid;gap:5px;align-content:start}.product h3{font-size:14px;margin:0;min-height:36px}.product button{font-size:13px;padding:5px}.product input{width:100%;min-width:0;padding:7px;border:1px solid #aac1af;border-radius:7px;font-size:13px}.row{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.wide{width:100%}.order{background:#fff3ca;border:1px solid #c8b57a;padding:12px;border-radius:10px}.error{color:#9a2d2d;min-height:20px;font-size:13px}.progress{height:7px;background:#d8e1d4;border-radius:5px;overflow:hidden}.progress i{display:block;background:#499575;height:100%}.bag{display:flex;gap:5px;align-items:center;justify-content:space-between}.bag button{min-width:32px}.foot{font-size:12px;color:#52665d;margin-top:12px}@keyframes bob{50%{transform:translateY(-3px)}}@media(prefers-reduced-motion:reduce){.actor svg{animation:none}}@media(max-width:380px){main{padding:8px}.product{padding:5px}.hud b{font-size:14px}.product button{font-size:12px}}
 /* Full-screen game shell: only the content panel may scroll. */
 html,body{width:100%;height:100%;margin:0;overflow:hidden;overscroll-behavior:none}
 body{position:fixed;inset:0;touch-action:manipulation}
 main{position:relative;display:flex;flex-direction:column;gap:5px;width:100%;height:100vh;height:100dvh;height:var(--mpstory-vh,100dvh);min-height:0;overflow:hidden;padding:calc(7px + env(safe-area-inset-top,0px)) calc(9px + env(safe-area-inset-right,0px)) calc(7px + env(safe-area-inset-bottom,0px)) calc(9px + env(safe-area-inset-left,0px))}
 .top,h1,.hud,.scene,.say,.statusbar{flex:none}
 .top{font-size:12px;min-height:22px}.top a{font-weight:700;text-decoration:none}
 h1{font-size:19px;line-height:1.15;margin:0}.hud{margin:0;gap:5px}.hud div{padding:5px 8px}.hud b{font-size:16px}.hud small{font-size:11px}
 .scene{height:clamp(100px,23dvh,185px);padding:22px 8px 20px}.scene:before{padding:5px;letter-spacing:4px;font-size:13px}.scene:after{height:15px;border-top-width:4px}.actor svg{height:clamp(39px,11dvh,88px)}.actor:nth-child(3) svg{height:clamp(35px,8dvh,65px)}.actor:nth-child(4) svg{height:clamp(29px,7dvh,56px)}.actor{font-size:11px}
 .say{margin:0;min-height:0;max-height:52px;overflow:auto;padding:6px 9px;font-size:13px;line-height:1.35;overscroll-behavior:contain}
 #game{min-height:0;flex:1;display:flex;flex-direction:column;overflow:hidden;gap:4px}
 .game-content{min-height:0;flex:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:0 1px 4px;scrollbar-width:thin}
 .game-dock{flex:none;background:#e8eddb;border:1px solid #c3d2c0;border-radius:10px;padding:6px;display:grid;gap:4px}
 .game-dock .panel{margin:0;padding:5px;background:transparent;border:none}.game-dock .row{gap:4px}.game-dock .row button{flex:1}.game-dock button{min-height:42px;padding:7px;font-size:13px}.game-dock:empty{display:none}
 .panel{margin:5px 0;padding:7px}.order{padding:8px}.order p{margin:4px 0}.chapter{font-size:11px}h2{font-size:15px;margin:3px 0 6px}
 .statusbar{display:flex;align-items:center;gap:6px;min-height:30px}.statusbar #reload{font-size:11px;min-height:30px;padding:3px 8px;white-space:nowrap}.statusbar .error{flex:1;font-size:11px;min-width:0;min-height:0;max-height:36px;overflow:auto}.foot{display:none}
 @media(max-height:650px){main{gap:3px}.scene{height:clamp(80px,19dvh,120px)}.actor svg{height:47px}.actor:nth-child(3) svg{height:38px}.actor:nth-child(4) svg{height:33px}.say{font-size:12px;max-height:38px}.hud div{padding:3px 6px}.hud b{font-size:14px}.top{min-height:18px}h1{font-size:16px}}
 @media(orientation:landscape) and (max-height:550px){main{max-width:none;display:grid;grid-template-columns:minmax(160px,37%) minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr) auto auto;gap:4px 9px}.top{grid-column:1/-1;grid-row:1}h1{grid-column:1;grid-row:2}.hud{grid-column:1;grid-row:3}.scene{grid-column:1;grid-row:4;height:100%;min-height:0}.say{grid-column:1;grid-row:5;max-height:36px}.statusbar{grid-column:1/-1;grid-row:6}#game{grid-column:2;grid-row:2/6;min-height:0}.actor svg{height:clamp(35px,13dvh,72px)}}
 </style></head><body><main><div class="top"><small>MONDOPLAY / BẢN CHƠI THỬ RIÊNG</small><a href="<?php echo esc_url(home_url('/?mondoplay=1')); ?>">Đại Chiến</a></div><h1>Tiệm nhỏ, nợ to!</h1><div id="hud" class="hud"></div><div class="scene" aria-label="Cửa tiệm của Thái, Trúc, Laiky và Mơ">
 <?php foreach(['Thái','Trúc','Laiky','Mơ'] as $i=>$name): ?><div class="actor">
 <?php if($i<2): ?><svg viewBox="0 0 64 84" shape-rendering="crispEdges" aria-hidden="true"><path fill="#35342e" d="M16 8h32v9h8v31H8V17h8z"/><path fill="#f0c4a1" d="M16 20h32v30H16z"/><path fill="<?php echo $i?'#e2b9a5':'#b6d8e2';?>" d="M12 50h40v24H12z"/><path fill="#424b49" d="M17 74h12v10H17zm18 0h12v10H35z"/><path fill="#2f3530" d="M20 29h5v5h-5zm19 0h5v5h-5z"/><?php if(!$i): ?><path fill="none" stroke="#363630" stroke-width="2" d="M17 27h12v10H17zM35 27h12v10H35zM29 31h6"/><?php endif;?><path fill="#9e5e53" d="M28 40h8v2h-8z"/></svg>
 <?php elseif($i===2): ?><svg viewBox="0 0 64 64" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fffdf1" stroke="#a8b8b2" stroke-width="2" d="M8 7h12l5 12h14l5-12h12v30h5v14H3V37h5z"/><path fill="#3d4947" d="M17 27h6v6h-6zm24 0h6v6h-6zM28 35h8v5h-8z"/><path fill="#68a4d1" d="M13 43h38v9H38l-6 9-8-9H13z"/><path fill="#d98e9b" d="M28 44h8v4h-8z"/></svg>
 <?php else: ?><svg viewBox="0 0 64 64" shape-rendering="crispEdges" aria-hidden="true"><path fill="#d4aa6b" stroke="#986f45" stroke-width="2" d="M8 6h8l12 13h8L48 6h8v43h-5v6H13v-6H8z"/><path fill="#e9c88e" d="M15 32h34v15H15z"/><path fill="#35352a" d="M16 26h10v4H16zm23 0h10v4H39zM29 36h6v3h-6z"/><path fill="#dd8faa" d="M9 12h10v4h8v-4h10v14H27v-4h-8v4H9z"/></svg><?php endif; ?>
 <span><?php echo esc_html($name);?></span></div><?php endforeach; ?></div><div id="say" class="say" aria-live="polite"></div><div id="game"></div><div class="statusbar"><div id="error" class="error" role="alert"></div><button id="reload">Đọc lại tiến độ</button></div><p class="foot">Xu, kho và nợ đều là dữ liệu ảo, lưu riêng theo tài khoản. Không trừ lượt Gacha, không dùng kho thật. Bản thử nghiệm: ca bán theo lượt, chưa có đồng hồ áp lực.</p></main><script>
 const boot=<?php echo $data; ?>;
 let s=boot.state,bag=[0,0,0],busy=false,pending=null;
 const el=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('vi-VN'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const chapters=['Thái: Mở tiệm bằng vốn thật, đừng bán bằng niềm tin.','Mơ: Khách là thượng đế, nhưng đừng để thượng đế mặc cả hết lãi.','Trúc: Laiky, mày nhìn cái kho bằng ánh mắt gì đấy?','Mơ: Tiệm Mun bên kia sale. Mày bớt hoảng, xem lại giá đi.','Laiky: Idol khu phố xin phép nhận đơn!','Thái: Sổ nợ vẫn còn. Tối nay mình cố thêm một chút nhé em.','Trúc: Bà Bảy tới rồi. Mơ, mở sổ cho chị.'];
 let audio;function sound(ok){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(ok?660:220,t);o.frequency.setValueAtTime(ok?880:150,t+.07);g.gain.setValueAtTime(.04,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);}catch(e){}}
 function render(){
 el('hud').innerHTML='<div><small>Ngày</small><b>'+s.day+'</b></div><div><small>Tiền mặt</small><b>'+fmt(s.cash)+'</b></div><div><small>Nợ</small><b>'+fmt(s.debt)+'</b></div>';
 el('say').textContent=s.last||chapters[Math.min(s.day-1,6)];
 let dock='';let h='<div class="chapter">Ngày '+s.day+' · '+esc(chapters[Math.min(s.day-1,6)])+'</div>';
 h+='<div class="panel"><div class="row"><b>'+({prep:'Chuẩn bị mở cửa',open:'Đang bán hàng',closed:'Tổng kết'}[s.phase])+'</b><small>Uy tín '+s.rep+'/100 · Combo '+s.combo+'</small></div><div class="progress"><i style="width:'+Math.min(100,s.idx/s.limit*100)+'%"></i></div><small>'+s.idx+'/'+s.limit+' khách · Kho '+(s.raw.reduce((a,b)=>a+b,0)+s.stock.reduce((a,b)=>a+b,0))+'/30</small></div>';
 if(s.phase!=='closed'){
 if(s.order){h+='<div class="order"><b>'+esc(s.order.name)+'</b><p>'+s.order.qty.map((n,i)=>n?esc(boot.products[i].name)+' × '+n:'').filter(Boolean).join(' · ')+'</p><small>Ngân sách '+fmt(s.order.budget)+' xu</small></div>';}
 h+='<section class="panel"><h2>Kho & quầy chế biến</h2><div class="products">';
 boot.products.forEach((p,i)=>{h+='<div class="product"><h3>'+p.icon+' '+esc(p.name)+'</h3><small>Nguyên liệu: '+s.raw[i]+'<br>Thành phẩm: '+s.stock[i]+'</small><button data-op="buy" data-i="'+i+'" data-n="1">Nhập 1 · '+fmt(p.raw+(s.phase==='open'?1000:0))+'</button><button data-op="buy" data-i="'+i+'" data-n="5">Nhập 5</button><button data-op="make" data-i="'+i+'" data-n="1" '+(!s.raw[i]?'disabled':'')+'>Sấy 1 · '+fmt(p.make)+'</button><button data-op="make" data-i="'+i+'" data-n="'+Math.min(5,s.raw[i])+'" '+(!s.raw[i]?'disabled':'')+'>Sấy tối đa 5</button>';
 if(s.phase==='prep')h+='<label><small>Giá bán</small><input id="price'+i+'" type="number" min="5000" max="50000" step="1000" value="'+s.prices[i]+'"></label><button data-op="price" data-i="'+i+'">Lưu giá</button>';
 if(s.order)h+='<small>Giá '+fmt(s.prices[i])+'</small><div class="bag"><button data-local="minus" data-i="'+i+'" '+(!bag[i]?'disabled':'')+'>−</button><b>'+bag[i]+'</b><button data-local="plus" data-i="'+i+'" '+(bag[i]>=s.stock[i]?'disabled':'')+'>+</button></div>';
 h+='</div>';});h+='</div></section>';
 if(s.phase==='prep')dock+='<button class="primary wide" data-op="open">Mở cửa đón khách</button>';
 else if(s.order)dock+='<div class="panel"><div class="row"><b>Giỏ: '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0))+' xu</b><small>Doanh thu '+fmt(s.revenue)+'</small></div><div class="row"><button data-op="skip">Bỏ qua khách</button><button class="primary" data-op="serve">Đóng gói & thanh toán</button></div></div>';
 else dock+='<button class="primary wide" data-op="close">Đóng cửa & tổng kết</button>';
 }else{let r=s.history.at(-1);h+='<section class="panel"><h2>Sổ cuối ngày</h2><p>Đơn đúng: '+r.sales+' / '+s.limit+'</p><p>Doanh thu: '+fmt(r.revenue)+' xu</p><p>Lợi nhuận hoạt động: <b>'+fmt(r.profit)+' xu</b></p><p>Tiền mặt: '+fmt(s.cash)+' xu</p><p>Giá vốn tồn kho: '+fmt(s.stockcost.reduce((a,b)=>a+b,0)+s.rawcost.reduce((a,b)=>a+b,0))+' xu</p>';
 h+='</section>';if(s.day>=7&&s.debt>0)dock+='<button class="wide" data-op="pay">Trả nợ (giữ 80.000 xu vốn)</button>';
 dock+='<button class="primary wide" data-op="next">Sang ngày tiếp theo</button>';}
 const prior=el('game').querySelector('.game-content');const top=prior?.scrollTop||0;
 el('game').innerHTML='<div class="game-content" tabindex="0" aria-label="Bảng điều khiển cửa tiệm">'+h+'</div><div class="game-dock">'+dock+'</div>';
 el('game').querySelector('.game-content').scrollTop=top;
 if(busy||pending)el('game').querySelectorAll('button,input').forEach(x=>x.disabled=true);
 }
 async function request(a){
  if(busy)return;busy=true;el('error').textContent='';render();
  try{
   const form=new URLSearchParams({action:'mpstory_action',nonce:boot.nonce,mode:a?'write':'read',payload:a?JSON.stringify(a):''});
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);let j;
   try{const r=await fetch(boot.url,{method:'POST',credentials:'same-origin',body:form,signal:ctrl.signal});j=await r.json();}finally{clearTimeout(timer);}
   if(j.success){s=j.data;pending=null;bag=[0,0,0];sound(true);}
   else{if(j.data?.state){s=j.data.state;bag=[0,0,0];pending=null;}else if(j.data?.message&&!j.data.message.startsWith('Chưa xác nhận'))pending=null;el('error').textContent=j.data?.message||'Không xác nhận được thao tác.';sound(false);}
  }catch(e){el('error').textContent='Mất kết nối. Bấm Đọc lại tiến độ trước khi thao tác tiếp.';}
  finally{busy=false;render();}
 }
 function id(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
 el('game').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy||pending)return;const i=Number(b.dataset.i||0);
 if(b.dataset.local){bag[i]=Math.max(0,Math.min(s.stock[i],bag[i]+(b.dataset.local==='plus'?1:-1)));render();return;}
 const op=b.dataset.op;if(!op)return;const a={op,i,rev:s.rev,id:id()};if(b.dataset.n)a.n=Number(b.dataset.n);if(op==='price')a.value=Number(el('price'+i).value);if(op==='serve')a.bag=bag.slice();pending=a;request(a);});
 el('reload').onclick=()=>request(pending||null);
 function fitViewport(){const v=window.visualViewport;const h=v&&v.scale===1?v.height:window.innerHeight;if(h>0)document.documentElement.style.setProperty('--mpstory-vh',Math.floor(h)+'px');}
 fitViewport();window.addEventListener('resize',fitViewport,{passive:true});window.visualViewport?.addEventListener('resize',fitViewport,{passive:true});
 render();
 </script></body></html><?php exit;
},-32700);
