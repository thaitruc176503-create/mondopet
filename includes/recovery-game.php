<?php
defined('ABSPATH') || exit;
/* Recovery release: route-only replacement. No init-time checks, no global DB filters,
 * no changes to checkout, login, balances, existing coupons or other customer data.
 */
function mp2_recovery_game_route(){
 if(is_admin()||wp_doing_ajax()||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpgame']??'')!=='1'&&($_GET['mondoplay']??'')!=='1')return;
 if(isset($_GET['loginSocial'])||isset($_GET['wc-ajax']))return;
 if(!function_exists('mpts_state')||!function_exists('mptr_state'))return;
 nocache_headers();
 $st=[];$rewards=[];$failed=false;$snapshot=[];
 try{$snapshot=mp2_screen_snapshot();$st=$snapshot;$rewards=$snapshot;}catch(Throwable $e){$failed=true;}
 $rules=require __DIR__.'/legacy-rules-baseline.php';
 $assets=plugins_url('../assets/',__FILE__);$legacy=plugins_url('mondopet-team-addon/');
 $scores=$st['scores']??[];$dog=(int)($scores['dog']??0);$cat=(int)($scores['cat']??0);
 $weeks=is_array($rewards['weeks']??null)?$rewards['weeks']:[];
 $balance=0;foreach($weeks as $w)$balance+=max(0,(int)($w['remaining']??0));
 $member=is_user_logged_in();
 // Only recently registered accounts with no established streak or chosen team qualify. Fail closed.
 $guide_new_player=false;
 if($member&&!$failed){$registered=strtotime((string)wp_get_current_user()->user_registered.' UTC');$age=$registered?time()-$registered:-1;$guide_new_player=$age>=0&&$age<DAY_IN_SECONDS&&isset($snapshot['streak'])&&is_numeric($snapshot['streak'])&&(int)$snapshot['streak']===0&&!in_array($snapshot['team']??'', ['dog','cat'],true);}
$r72=($_GET['mp_version']??'')!=='r73';
 $early=home_url('/?mpe_join=1');
 $account=home_url('/?mp=account');
 $labels=MondoPlay_V2_Wheel::LABELS;
 $symbols=['points'=>'✦','extra_spin'=>'ϟ','attack'=>'⚔','steal'=>'◆','shield'=>'⬟','voucher'=>'🎟','gift'=>'🎁'];
 $short=['p10'=>['+10','ĐIỂM'],'p25'=>['+25','ĐIỂM'],'p50'=>['+50','ĐIỂM'],'p100'=>['+100','ĐIỂM'],'e2'=>['+2','LƯỢT'],'e3'=>['+3','LƯỢT'],'e5'=>['+5','LƯỢT'],'a20'=>['20','PHÁ'],'a50'=>['50','PHÁ'],'s20'=>['20','TRỘM'],'shield'=>['','KHIÊN'],'v5'=>['5K','VOUCHER'],'v20'=>['20K','VOUCHER'],'gift'=>['','QUÀ']];

 $ready=false;$reason='verification';try{$availability=mp2_live14_open_status();$ready=$availability['ready'];$reason=$availability['reason'];}catch(Throwable $e){}
 $status_labels=['disabled'=>'Chương trình đang tạm dừng','program'=>'Chưa bật chương trình quà','gift'=>'Chưa chọn quà đặc biệt','limits'=>'Chưa cấu hình hạn mức quà','budget'=>'Chưa đủ ngân sách quà','stock'=>'Kho quà chưa đủ','verification'=>'Chưa xác minh hệ thống thưởng','configuration'=>'Chưa hoàn tất cấu hình quà'];
 $status_label=$ready?'Quà thật':($status_labels[$reason]??'Đang kiểm tra quà');
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#25334e"><link rel="manifest" href="<?php echo esc_url($assets.'mondoplay.webmanifest');?>"><?php if(get_site_icon_url(180)):?><link rel="apple-touch-icon" href="<?php echo esc_url(get_site_icon_url(180));?>"><?php endif;?><title>MondoPlay · Laiky &amp; Mơ</title>
 <link rel="stylesheet" href="<?php echo esc_url($assets.'wheel.css?v=5');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'recovery-game.css?v=1');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'screen-v3.css?v=9');?>"><link rel="stylesheet" href="<?php echo esc_url($legacy.'flame.css');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'theme-arena.css?v=5');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'gacha.css?v=1');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'home-polish.css?v=3');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'arena3d.css?v=731');?>"><?php if($r72):?><link rel="stylesheet" href="<?php echo esc_url($assets.'r72-host.css?v=3');?>"><?php endif;?><link rel="stylesheet" href="<?php echo esc_url($assets.'entry-r84.css?v=5');?>"></head>
 <body class="mp2-recovery mp2-anime"><section id="mp2-entry-gate" role="status" aria-live="polite" aria-label="Đang tải Boss Đại Chiến" data-exit="<?php echo esc_url(home_url('/'));?>"><div class="mp2-load-scene"><div class="mp2-load-title"><span>MondoPlay</span><h1>BOSS ĐẠI CHIẾN</h1></div><div class="mp2-load-art" aria-hidden="true"><i class="mp2-load-ring"></i><div class="mp2-load-pet dog"></div><div class="mp2-load-pet cat"></div></div><div class="mp2-load-info"><div class="mp2-load-row"><span id="mp2-load-status">Đang kết nối dữ liệu…</span><b id="mp2-load-pct">0%</b></div><progress id="mp2-load-progress" max="100" value="0" aria-label="Tiến trình tải trò chơi"></progress><button type="button" id="mp2-load-retry" hidden>Tải lại</button></div></div></section><main>
 <header class="mp2-compact-head"><a href="<?php echo esc_url($member?$account:home_url('/'));?>" aria-label="<?php echo $member?'Về trang cá nhân':'Về trang chủ';?>">‹</a><strong>MondoPlay</strong><div class="mp2-head-tools"><button id="mp2-sound" type="button" aria-label="Bật âm thanh" aria-pressed="false">♫</button><button id="mp2-fullscreen" type="button" aria-label="Mở toàn màn hình" aria-pressed="false" title="Toàn màn hình"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="mp2-fs-enter" d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><path class="mp2-fs-exit" d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/></svg></button><button id="mp2-menu" type="button" aria-label="Danh mục" aria-haspopup="dialog">☰</button></div></header>
 <?php $team=in_array($st['team']??'', ['dog','cat'],true)?$st['team']:'none';?>
 <div class="mp2-identity-strip"><button type="button" id="mp2-my-team" class="mp2-my-team" data-team="<?php echo esc_attr($team);?>" data-dialog="check"><img id="mp2-team-icon" alt="" <?php if($team!=='none'):?>src="<?php echo esc_url($legacy.'icons/'.$team.'.webp');?>"<?php else:?>hidden<?php endif;?>><span><small>Đội của bạn</small><b id="mp2-team-name"><?php echo $team==='dog'?'Team Chó · Laiky':($team==='cat'?'Team Mèo · Mơ':($member?'Chọn team':'Chưa đăng nhập'));?></b></span><span aria-hidden="true">›</span></button><span class="mp2-balance"><span aria-hidden="true">ϟ</span> <b id="mp2-balance"><?php echo $member?esc_html($balance):'—';?></b><small>lượt</small></span></div>
 <div class="mp2-quick mp2-quick-new"><button type="button" class="mp2-check-cta" data-dialog="check"><span id="mp2-flame"><img src="https://mondopet.shopping/wp-content/uploads/2026/12/mp2-checkin-flame.png" alt="" width="48" height="48"></span><span class="mp2-check-copy"><strong>Điểm danh</strong><small>Chuỗi <b id="mp2-days"><?php echo $member?esc_html((int)($st['streak']??0)):'—';?></b> ngày · Huy hiệu</small></span><span id="mp2-check-state" class="mp2-check-state" aria-hidden="true">›</span></button><button type="button" class="mp2-world-cta" data-dialog="world"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4h4l10 4V6L7 10H3zM7 14l2 5h3l-2-4M20 9l2-1M20 15l2 1"/></svg><span>Thông báo<br>thế giới</span></button></div>
 <section class="mp2-wheel-panel mp2-gacha-panel" aria-label="Máy Gacha MondoPlay">
 <h2 class="mp2-gacha-title">MondoPlay · <?php echo esc_html($status_label);?></h2>
 <div class="mp2-gacha-stage" id="mp2-gacha-stage">
 <div class="mp2-arena-hud"><button type="button" id="mp2-fullscreen-back" aria-label="Thoát về cửa hàng" title="Thoát về cửa hàng"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6M8 12h12"/></svg></button><div class="mp2-floating-score"><div class="mp2-score" aria-label="Tỷ số hai đội" data-leading="<?php echo $dog>$cat?'dog':($cat>$dog?'cat':'tie');?>"><span data-side="dog">Laiky <b data-score="dog"><?php echo esc_html(number_format_i18n($dog));?></b><i class="mp2-score-delta" aria-hidden="true"></i></span><span data-side="cat">Mơ <b data-score="cat"><?php echo esc_html(number_format_i18n($cat));?></b><i class="mp2-score-delta" aria-hidden="true"></i></span></div><div class="mp2-scorebar"><i style="width:<?php echo esc_attr($dog+$cat>0?100*max(0,$dog)/max(1,$dog+$cat):50);?>%"></i></div><div class="mp2-shield-hud" aria-label="Khiên bảo vệ mỗi đội"><?php foreach(['dog'=>'Laiky','cat'=>'Mơ'] as $side=>$name):?><span data-shield-side="<?php echo esc_attr($side);?>" aria-label="<?php echo esc_attr('Khiên '.$name);?>"><svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 2 3 6v6c0 5 3.8 8.3 9 10 5.2-1.7 9-5 9-10V6z"/></svg><b data-shields="<?php echo esc_attr($side);?>"><?php echo isset($snapshot['shields'][$side])?esc_html((string)$snapshot['shields'][$side]):'—';?></b><small>/<?php echo (int)$rules['legacy_limits']['shield_cap'];?></small></span><?php endforeach;?></div></div> <div id="mp2-fever" class="mp2-fever"><span aria-hidden="true">🔥</span><strong id="mp2-fever-label">Giờ vàng x2 điểm</strong><time id="mp2-fever-count">20:00–21:00</time></div>
 <div class="mp2-battle-ticker"><b>Nhật ký chiến trường</b><div class="mp2-battle-window"><span id="mp2-battle-text">Sẵn sàng đại chiến!</span></div><button type="button" id="mp2-battle-pause" aria-label="Tạm dừng dòng chạy" aria-pressed="false">Ⅱ</button></div>
</div>
 <div id="mp2-comeback" class="mp2-comeback" hidden><span aria-hidden="true">ϟ</span> Lật kèo +20%</div>
 <div class="mp2-render-status" id="mp2-render-status" role="status"><span>Đang tải sân đấu MondoPlay…</span><button type="button" id="mp2-render-retry" hidden>Tải lại game</button></div>
 <div class="mp2-gacha-reveal" aria-live="polite" hidden><i class="mp2-gacha-item" aria-hidden="true"></i><strong></strong><small></small></div>
 <div class="mp2-arena-controls">
  <fieldset class="mp2-multipliers"><legend>Số viên nang</legend><?php foreach([1,3,5] as $n):?><label><input type="radio" name="count" value="<?php echo $n;?>" <?php checked($n,1);?>><span>x<?php echo $n;?></span></label><?php endforeach;?></fieldset>
 <?php if(!$member):?><button type="button" class="mp2-primary" data-dialog="check">Đăng nhập để chơi</button><?php else:?><button type="button" class="mp2-primary" id="mp2-live-spin" disabled>MỞ GACHA</button><?php endif;?>

 <p class="mp2-arena-hint" id="mp2-arena-hint" aria-live="polite"><?php echo $member?'Chọn số viên nang để chơi.':'Đăng nhập để quay và nhận quà thật.';?></p>
 <progress id="mp2-batch-progress" class="mp2-batch-progress" max="1" value="0" hidden aria-label="Tiến độ mở viên nang"></progress>
 <div class="mp2-arena-secondary"><span id="mp2-full-stats" aria-live="polite"></span><button type="button" data-dialog="care">Nhận thêm lượt</button><button type="button" data-dialog="menu">Menu</button></div>
 <div class="mp2-arena-shortcuts"><button type="button" data-dialog="history">Kho quà</button><button type="button" data-arena-jump="prizes">14 phần thưởng</button><button type="button" data-arena-jump="ranks">BXH</button></div>
 </div>
 </div>
 <details class="mp2-gacha-prizes"><summary>14 loại phần thưởng</summary><p class="mp2-notice">Khi quà hoặc voucher hết số lượng/ngân sách, ô đó được thay bằng +10 điểm cơ bản. Các lượt khác vẫn chơi bình thường.</p><div class="mp2-gacha-prize-grid" id="mp2-prize-list"><?php foreach($rules['outcomes'] as $p):?><div data-id="<?php echo esc_attr($p['id']);?>" data-type="<?php echo esc_attr($p['type']);?>" data-label="<?php echo esc_attr($labels[$p['id']]);?>"><i class="mp2-gacha-item" data-type="<?php echo esc_attr($p['type']);?>" aria-hidden="true"></i><span><?php echo esc_html($labels[$p['id']]);?></span></div><?php endforeach;?></div></details>
 <label class="mp2-live-week-label" for="mp2-live-week">Tuần thưởng</label><select id="mp2-live-week" class="mp2-live-week"><?php foreach($weeks as $w):?><option value="<?php echo esc_attr($w['week']);?>" <?php selected($w['week'],mptr_week());?>><?php echo esc_html($w['week'].' · '.(int)$w['remaining'].' lượt');?></option><?php endforeach;?></select>
 
 <p class="mp2-notice" role="status" id="mp2-spin-status"><?php echo $ready?'Gacha · 14 loại phần thưởng thật.':'Hệ thống quà chưa đủ điều kiện. Lượt của Sen được giữ nguyên.';?></p>
 </section>
 <div class="mp2-ticker"><button type="button" data-dialog="world" id="mp2-ticker">Thông báo thế giới · đang tải…</button></div>
<section class="mp2-folds" aria-label="Nhiệm vụ và quà"><details><summary>Nhiệm vụ ngày · tối đa 30 lượt <small id="mp2-daily-count"></small></summary><div id="mp2-daily" class="mp2-task-list"></div></details><details><summary>Nhiệm vụ tuần · tối đa 50 lượt <small id="mp2-weekly-count"></small></summary><div id="mp2-weekly" class="mp2-task-list"></div></details><details><summary>Kho quà & voucher</summary><div id="mp2-history" class="mp2-task-list"></div></details></section>
<section class="mp2-ranking"><h2 class="mp2-rank-art"><span>Bảng xếp hạng</span></h2><div class="mp2-rank-sub"><strong>🏆 BXH cá nhân · Điểm đóng góp</strong><small>Tuần này</small></div><div class="mp2-rank-head"><span>Hạng</span><span>Sen · Team · Lửa</span><span>Điểm</span></div><div id="mp2-ranks"><p>Đang tải…</p></div><div id="mp2-self" hidden></div><button id="mp2-more" type="button" aria-expanded="false" hidden>Xem thêm BXH</button><?php if(function_exists("mp96_prize_text")): ?><details class="mp2-rank-prizes"><summary>🎁 Giải thưởng BXH</summary><p><?php echo esc_html(mp96_prize_text());?></p><a href="<?php echo esc_url(home_url("/?mondo_boss_winners=1"));?>">Xem công bố kết quả</a></details><?php endif;?></section>
<dialog id="mp2-panel"><div class="mp2-dialog-head"><h2 id="mp2-panel-title">MondoPlay</h2><button data-close type="button" aria-label="Đóng">×</button></div><div id="mp2-panel-body"></div><p id="mp2-feedback" role="status"></p><button data-close type="button">Về máy Gacha</button></dialog>
<template id="mp2-menu-template"><p>Gacha 14 loại thưởng · điểm, năng lượng, khiên, phá, trộm, voucher và quà đặc biệt.</p><button data-dialog="check" type="button">Điểm danh & huy hiệu</button><button data-dialog="world" type="button">Thế giới quà</button><button data-dialog="daily" type="button">Nhiệm vụ ngày</button><button data-dialog="weekly" type="button">Nhiệm vụ tuần</button><button data-dialog="history" type="button">Kho quà</button><button data-dialog="care" type="button">Nhận thêm lượt</button><button data-dialog="ranks" type="button">BXH</button><button data-dialog="prizes" type="button">14 phần thưởng</button><button id="mp2-menu-sound" type="button">Bật/tắt âm thanh</button><p style="font-size:11px;line-height:1.45">Nhạc nền: <a href="https://web.incompetech.com/music/royalty-free/index.html?Search=Search&amp;isrc=USUAN1400024" target="_blank" rel="noopener noreferrer">Run Amok · Kevin MacLeod</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>), qua <a href="https://happysoulmusic.com/audio/run-amok-by-kevin-macleod-mp3/" target="_blank" rel="noopener noreferrer">Happy Soul Music</a>.</p><p>Lượt và phần thưởng được xác nhận bằng sổ thưởng hiện tại.</p></template>

 </main><script>window.MP2_SCREEN=<?php echo wp_json_encode(['state'=>$snapshot,'r72Url'=>$assets.'r72/index.html?v=970-bgm1','account'=>$account,'liveReady'=>$ready,'eventClock'=>mp2_event_clock(),'liveNonce'=>wp_create_nonce('mp2_live14'),'player'=>get_current_user_id(),'guideNewPlayer'=>$guide_new_player,'ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_screen'),'rankAssets'=>['dog'=>$legacy.'team-dog-lounge-20261214.webp','cat'=>$legacy.'team-cat-lounge-20261214.webp','dogIcon'=>$legacy.'icons/dog.webp','catIcon'=>$legacy.'icons/cat.webp','frames'=>['dog'=>$legacy.'frames/dog.webp','cat'=>$legacy.'frames/cat.webp','xmas'=>$legacy.'frames/xmas.webp'],'flame'=>'https://mondopet.shopping/wp-content/uploads/2026/12/mp2-checkin-flame.png'],'login'=>wp_login_url(home_url('/?mondoplay=1'))],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;</script><script src="<?php echo esc_url($legacy.'flame.js');?>"></script><script src="<?php echo esc_url($assets.($r72?'audio-r72.js?v=3':'audio-playful.js?v=5'));?>"></script><script src="<?php echo esc_url($assets.($r72?'screen-r72.js?v=970':'screen-v3.js?v=73'));?>"></script><?php if(!$r72):?><script type="module" src="<?php echo esc_url($assets.'arena3d.mjs?v=731');?>"></script><?php endif;?></body></html><?php
 exit;
}
add_action('template_redirect','mp2_recovery_game_route',-31000);

// The legacy bridge still supplies the original navigation. Change its destination
// by route replacement above; retire only the redundant lobby visual, not other actions.
// Target only the explicitly identified lobby element; retain surrounding HTML byte-for-byte.
function mp2_remove_legacy_lobby($html){
 // Scan real tags, skipping script/style text, comments, and quoted attributes.
 $tokens='~<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:[^>"\x27]|"[^"]*"|\x27[^\x27]*\x27)*>[\s\S]*?</\1\s*>|</?([a-z][a-z0-9:-]*)\b(?:[^>"\x27]|"[^"]*"|\x27[^\x27]*\x27)*>~i';
 if(!preg_match_all($tokens,$html,$parts,PREG_SET_ORDER|PREG_OFFSET_CAPTURE))return $html;
 $tag='';$depth=0;$start=0;$ranges=[];
 foreach($parts as $part){
  $token=$part[0][0];$pos=$part[0][1];$name=strtolower($part[2][0]??'');
  if($name==='')continue;
  $closing=str_starts_with($token,'</');
  if($depth===0){
   if(!$closing&&preg_match('~\s+id\s*=\s*(?:"mpvip-lobby"|\x27mpvip-lobby\x27|mpvip-lobby(?=\s|>))~i',$token)){
    $tag=$name;$start=$pos;$depth=1;
   }
   continue;
  }
  if($name!==$tag)continue;
  if($closing)$depth--;
  elseif(!str_ends_with($token,'/>'))$depth++;
  if($depth===0)$ranges[]=[$start,$pos+strlen($token)-$start];
 }
 foreach(array_reverse($ranges) as [$offset,$len])$html=substr_replace($html,'',$offset,$len);
 return $html;
}
function mp2_recovery_trim_lobby($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false)return $html;
 if(strpos($html,'mpvip-lobby')===false&&strpos($html,'mpg148-bridge')===false&&strpos($html,'mpvip-assets')===false&&!(function_exists('mpp_account_route')&&mpp_account_route()))return $html;
 $html=str_replace('✦ Vào sảnh MondoPlay','✦ Vào MondoPlay',$html);
 // Remove the obsolete lobby node, not the legacy plugin or its data handlers.
 $html=mp2_remove_legacy_lobby($html);
 $insert='<script id="mp2-retire-old-lobby">(function(){function retire(){document.querySelectorAll("#mpvip-lobby").forEach(function(n){n.remove()})}retire();if(window.MutationObserver){var observer=new MutationObserver(retire);observer.observe(document.body,{childList:true,subtree:true});window.addEventListener("pagehide",function(){observer.disconnect()},{once:true})}})();</script>';
 if(function_exists('mpp_account_route')&&mpp_account_route()){
  $insert.='<style id="mp2-account-navigation">.mp2-account-game-link{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;min-height:44px!important;box-sizing:border-box!important;padding:9px 16px!important;border-radius:13px!important;border:1px solid #b4a0cd!important;background:linear-gradient(135deg,#4a5d85,#574267)!important;color:#fff4d8!important;text-decoration:none!important;font-weight:850!important;box-shadow:0 2px 0 #30364d!important}.mp2-account-game-link::before{content:"✦";font-size:17px;color:#ffda8d}.mp2-account-game-link:active{translate:0 1px}.mp2-account-game-link:focus-visible{outline:2px solid #6b9bd0;outline-offset:3px}.mp2-account-nav-control{border-radius:12px!important;min-height:40px!important;box-sizing:border-box!important}.mp2-account-nav-control:focus-visible{outline:2px solid #6b9bd0;outline-offset:2px}</style>';
  $insert.='<script id="mp2-account-nav-script">(function(){function polish(){document.querySelectorAll("a[href],button").forEach(function(el){if(el.closest("dialog,[role=dialog],#mpvip-lobby"))return;var txt=(el.textContent||"").trim(),u;try{u=new URL(el.getAttribute("href")||"",location.href)}catch(e){}var game=(u&&u.origin===location.origin&&(u.searchParams.get("mondoplay")==="1"||u.searchParams.get("mpgame")==="1"))||/^(?:[✦🎮]\\s*)?(?:Vào (?:sảnh )?)?MondoPlay$/i.test(txt);if(game)el.classList.add("mp2-account-game-link");else if(el.closest("nav,[role=navigation]")&&txt)el.classList.add("mp2-account-nav-control")})}polish();document.addEventListener("DOMContentLoaded",polish,{once:true});var root=document.querySelector("main")||document.body;if(root&&window.MutationObserver){var obs=new MutationObserver(polish);obs.observe(root,{childList:true,subtree:true});window.addEventListener("pagehide",function(){obs.disconnect()},{once:true})}})();</script>';
 }

 return substr_replace($html,$insert,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpe_join']??'')==='1'||(function_exists('mpp_account_route')&&mpp_account_route()))ob_start('mp2_recovery_trim_lobby');
},-30000);



