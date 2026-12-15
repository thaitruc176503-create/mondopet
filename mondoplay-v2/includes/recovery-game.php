<?php
defined('ABSPATH') || exit;
/* Recovery release: route-only replacement. No init-time checks, no global DB filters,
 * no changes to checkout, login, balances, existing coupons or other customer data.
 */
function mp2_recovery_game_route(){
 if(is_admin()||wp_doing_ajax()||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpgame']??'')!=='1'&&($_GET['mondoplay']??'')!=='1')return;
 if(isset($_GET['test'])||isset($_GET['loginSocial'])||isset($_GET['wc-ajax']))return;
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
 $early=home_url('/?mpe_join=1');
 $account=home_url('/?mp=account');
 $labels=MondoPlay_V2_Wheel::LABELS;
 $symbols=['points'=>'✦','extra_spin'=>'ϟ','attack'=>'⚔','steal'=>'◆','shield'=>'⬟','voucher'=>'🎟','gift'=>'🎁'];
 $short=['p10'=>['+10','ĐIỂM'],'p25'=>['+25','ĐIỂM'],'p50'=>['+50','ĐIỂM'],'p100'=>['+100','ĐIỂM'],'e2'=>['+2','LƯỢT'],'e3'=>['+3','LƯỢT'],'e5'=>['+5','LƯỢT'],'a20'=>['20','PHÁ'],'a50'=>['50','PHÁ'],'s20'=>['20','TRỘM'],'shield'=>['','KHIÊN'],'v5'=>['5K','VOUCHER'],'v20'=>['20K','VOUCHER'],'gift'=>['','QUÀ']];

 $ready=false;try{$ready=mp2_live14_enabled()&&!mp2_live14_health(false);}catch(Throwable $e){}
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPlay · Laiky &amp; Mơ</title>
 <link rel="stylesheet" href="<?php echo esc_url($assets.'wheel.css?v=5');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'recovery-game.css?v=1');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'screen-v3.css?v=9');?>"><link rel="stylesheet" href="<?php echo esc_url($legacy.'flame.css');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'theme-arena.css?v=4');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'home-polish.css?v=3');?>"></head>
 <body class="mp2-recovery"><main>
 <header><a href="<?php echo esc_url(home_url('/'));?>" aria-label="Về trang chủ">‹</a><strong>MONDOPLAY</strong><div class="mp2-head-tools"><button id="mp2-sound" type="button" aria-label="Bật âm thanh" aria-pressed="false">♫</button><button id="mp2-menu" type="button" aria-label="Danh mục" aria-haspopup="dialog">☰</button></div></header>
 <section class="mp2-recovery-poster"><div class="mp2-art" id="mp2-art" style="--art:url('<?php echo esc_url($legacy.'arena-laiky-mo.webp');?>')"><img class="mp2-base" src="<?php echo esc_url($legacy.'arena-laiky-mo.webp');?>" alt="Laiky và Mơ" width="1280" height="720"><div class="mp2-pet dog" aria-hidden="true"></div><div class="mp2-pet cat" aria-hidden="true"></div>
<?php $patches=[['dog-blink',30.9617,29.0278,8.9132,12.0833],['cat-blink',61.1415,34.1667,12.197,10.5556],['dog-breath',10.3987,41.6667,22.5176,24.5833],['cat-breath',65.3636,48.6111,27.5997,24.4444],['dog-tail',3.2838,20.8333,16.8882,24.3056],['cat-tail',80.1407,18.3333,16.5754,22.7778]];foreach($patches as [$n,$x,$y,$w,$h]):?><img aria-hidden="true" alt="" class="mp2-patch <?php echo esc_attr($n);?>" src="<?php echo esc_url($legacy.'arena-'.$n.'.webp');?>" style="left:<?php echo $x;?>%;top:<?php echo $y;?>%;width:<?php echo $w;?>%;height:<?php echo $h;?>%"><?php endforeach;?>
<div class="mp2-crowd left" aria-hidden="true"><i class="mp2-sen sen-1 crowd-pos-1" style="--delay:-0.03s"></i><i class="mp2-sen sen-2 crowd-pos-2" style="--delay:-0.21s"></i><i class="mp2-sen sen-3 crowd-pos-3" style="--delay:-0.13s"></i><i class="mp2-sen sen-4 crowd-pos-4" style="--delay:-0.32s"></i><i class="mp2-sen sen-5 crowd-pos-5" style="--delay:-0.43s"></i><i class="mp2-sen sen-6 crowd-pos-6" style="--delay:-0.17s"></i></div><div class="mp2-crowd right" aria-hidden="true"><i class="mp2-sen sen-7 crowd-pos-1" style="--delay:-0.08s"></i><i class="mp2-sen sen-8 crowd-pos-2" style="--delay:-0.26s"></i><i class="mp2-sen sen-9 crowd-pos-3" style="--delay:-0.18s"></i><i class="mp2-sen sen-10 crowd-pos-4" style="--delay:-0.37s"></i><i class="mp2-sen sen-11 crowd-pos-5" style="--delay:-0.48s"></i><i class="mp2-sen sen-12 crowd-pos-6" style="--delay:-0.22000000000000003s"></i></div><div class="mp2-core" aria-hidden="true"><img class="mp2-ai-gift" src="<?php echo esc_url('https://mondopet.shopping/wp-content/uploads/2026/12/mp2-ai-gift.png');?>" width="190" height="161" alt="" decoding="async"></div><div class="mp2-brawl" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><b>✦</b><em>⚡</em></div><div class="mp2-reaction dog" aria-hidden="true"></div><div class="mp2-reaction cat" aria-hidden="true"></div></div><div class="mp2-score"><span>Laiky <b data-score="dog"><?php echo esc_html(number_format_i18n($dog));?></b></span><span>Mơ <b data-score="cat"><?php echo esc_html(number_format_i18n($cat));?></b></span></div><div class="mp2-scorebar"><i style="width:<?php echo esc_attr($dog+$cat>0?100*max(0,$dog)/max(1,$dog+$cat):50);?>%"></i></div></section>
 <div class="mp2-quick"><button type="button" data-dialog="check"><span id="mp2-flame">🔥</span><span><b id="mp2-days"><?php echo $member?esc_html((int)($st['streak']??0)):'—';?></b> ngày · Điểm danh</span></button><span class="mp2-balance">ϟ <b id="mp2-balance"><?php echo $member?esc_html($balance):'—';?></b></span><button type="button" data-dialog="world">🎁 Thế giới</button></div>
 <section class="mp2-wheel-panel mp2-live-wheel" aria-label="Vòng quay thưởng thật"><div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc">
 <?php foreach($prizes as $i=>$p):?><div class="mp2-wheel-slot<?php echo $i>=2&&$i<=4?' mp2-flip':'';?>" data-id="<?php echo esc_attr('legacy-'.$i);?>" data-type="<?php echo esc_attr($p['key']);?>" data-label="<?php echo esc_attr($p['label']);?>" style="--angle:<?php echo esc_attr($i*360/max(1,count($prizes)));?>deg"><span class="mp2-slot-copy"><b class="mp2-slot-icon" aria-hidden="true"><?php echo esc_html($symbols[$p['key']]??'✦');?></b><strong class="mp2-slot-number"><?php echo esc_html($p['key']==='team_points'?'+'.(int)$p['value']:($p['key']==='voucher'?number_format_i18n((int)$p['value']).'đ':($p['key']==='extra'?'+1':'QUÀ')));?></strong><small class="mp2-slot-kind"><?php echo esc_html($p['key']==='team_points'?'ĐIỂM':($p['key']==='voucher'?'VOUCHER':($p['key']==='extra'?'LƯỢT':'ĐẶC BIỆT')));?></small></span></div><?php endforeach;?>
 </div><div class="mp2-wheel-hub">MONDO</div></div>
 <label class="mp2-live-week-label" for="mp2-live-week">Tuần thưởng</label><select id="mp2-live-week" class="mp2-live-week"><?php foreach($weeks as $w):?><option value="<?php echo esc_attr($w['week']);?>" <?php selected($w['week'],mptr_week());?>><?php echo esc_html($w['week'].' · '.(int)$w['remaining'].' lượt');?></option><?php endforeach;?></select>
 <?php if(!$member):?><button type="button" class="mp2-primary" data-dialog="check">Đăng nhập để chơi</button><?php else:?><button type="button" class="mp2-primary" id="mp2-live-spin" disabled>QUAY NGAY</button><?php endif;?>
 <p class="mp2-notice" role="status" id="mp2-spin-status"><?php echo $failed?'Chưa đọc được số dư.':'Phần thưởng theo cấu hình Seller Center.';?></p>
 </section>
 <div class="mp2-ticker"><button type="button" data-dialog="world" id="mp2-ticker">Thế giới quà · đang tải…</button></div>
<section class="mp2-folds" aria-label="Nhiệm vụ và quà"><details><summary>Nhiệm vụ ngày · đến +30 lượt <small id="mp2-daily-count"></small></summary><div id="mp2-daily" class="mp2-task-list"></div></details><details><summary>Nhiệm vụ tuần · thêm lượt quay <small id="mp2-weekly-count"></small></summary><div id="mp2-weekly" class="mp2-task-list"></div></details><details><summary>Kho quà & voucher</summary><div id="mp2-history" class="mp2-task-list"></div></details></section>
<section class="mp2-ranking"><h2 class="mp2-rank-art"><span>Bảng xếp hạng</span></h2><div class="mp2-rank-sub"><strong>🏆 BXH cá nhân</strong><small>Tuần này</small></div><div class="mp2-rank-head"><span>Hạng</span><span>Sen · Team · Lửa</span><span>Điểm</span></div><div id="mp2-ranks"><p>Đang tải…</p></div><div id="mp2-self" hidden></div><button id="mp2-more" type="button" aria-expanded="false" hidden>Xem thêm BXH</button><?php if(function_exists("mp96_prize_text")): ?><details class="mp2-rank-prizes"><summary>🎁 Giải thưởng BXH</summary><p><?php echo esc_html(mp96_prize_text());?></p><a href="<?php echo esc_url(home_url("/?mondo_boss_winners=1"));?>">Xem công bố kết quả</a></details><?php endif;?></section>
<dialog id="mp2-panel"><div class="mp2-dialog-head"><h2 id="mp2-panel-title">MondoPlay</h2><button data-close type="button" aria-label="Đóng">×</button></div><div id="mp2-panel-body"></div><p id="mp2-feedback" role="status"></p><button data-close type="button">Về vòng quay</button></dialog>
<template id="mp2-menu-template"><p>Vòng quay 14 ô · điểm, năng lượng, khiên, phá, trộm, voucher và quà đặc biệt.</p><button data-dialog="check" type="button">Điểm danh & huy hiệu</button><button data-dialog="world" type="button">Thế giới quà</button><button data-dialog="daily" type="button">Nhiệm vụ ngày</button><button data-dialog="weekly" type="button">Nhiệm vụ tuần</button><button data-dialog="history" type="button">Kho quà</button><p>Lượt và phần thưởng được xác nhận bằng sổ thưởng hiện tại.</p></template>

 </main><script>window.MP2_SCREEN=<?php echo wp_json_encode(['state'=>$snapshot,'liveReady'=>$ready,'liveNonce'=>wp_create_nonce('mp2_live14'),'player'=>get_current_user_id(),'ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_screen'),'rankAssets'=>['dog'=>$legacy.'team-dog-lounge-20261214.webp','cat'=>$legacy.'team-cat-lounge-20261214.webp','dogIcon'=>$legacy.'icons/dog.webp','catIcon'=>$legacy.'icons/cat.webp','frames'=>['dog'=>$legacy.'frames/dog.webp','cat'=>$legacy.'frames/cat.webp','xmas'=>$legacy.'frames/xmas.webp'],'flame'=>'https://mondopet.shopping/wp-content/uploads/2026/12/mp2-checkin-flame.png'],'login'=>wp_login_url(home_url('/?mondoplay=1'))],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;</script><script src="<?php echo esc_url($legacy.'flame.js');?>"></script><script src="<?php echo esc_url($assets.'screen-v3.js?v=8');?>"></script></body></html><?php
 exit;
}
add_action('template_redirect','mp2_recovery_game_route',-31000);

// The legacy bridge still supplies the original navigation. Change its destination
// by route replacement above; retire only the redundant lobby visual, not other actions.
function mp2_recovery_trim_lobby($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false)return $html;
 if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html))return $html;
 if(strpos($html,'mpg148-bridge')===false&&strpos($html,'mpvip-assets')===false)return $html;
 $html=str_replace('✦ Vào sảnh MondoPlay','✦ Vào MondoPlay',$html);
 $insert='<style id="mp2-retire-old-lobby">#mpvip-lobby{display:none!important}</style>';
 return substr_replace($html,$insert,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpe_join']??'')==='1'||(function_exists('mpp_account_route')&&mpp_account_route()))ob_start('mp2_recovery_trim_lobby');
},-30000); <section class="mp2-wheel-panel" aria-label="Vòng quay 14 ô"><div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc">
 <?php foreach($rules['outcomes'] as $i=>$p):?><div class="mp2-wheel-slot<?php echo $i>=4&&$i<=10?' mp2-flip':'';?>" data-id="<?php echo esc_attr($p['id']);?>" data-type="<?php echo esc_attr($p['type']);?>" data-label="<?php echo esc_attr($labels[$p['id']]);?>" aria-label="<?php echo esc_attr($labels[$p['id']]);?>" style="--angle:<?php echo esc_attr($i*360/14);?>deg"><span class="mp2-slot-copy"><b class="mp2-slot-icon" aria-hidden="true"><?php echo esc_html($symbols[$p['type']]);?></b><?php if($short[$p['id']][0]!==''):?><strong class="mp2-slot-number"><?php echo esc_html($short[$p['id']][0]);?></strong><?php endif;?><small class="mp2-slot-kind"><?php echo esc_html($short[$p['id']][1]);?></small></span></div><?php endforeach;?>
 </div><div class="mp2-wheel-hub">MONDO</div></div>
 <label class="mp2-live-week-label" for="mp2-live-week">Tuần thưởng</label><select id="mp2-live-week" class="mp2-live-week"><?php foreach($weeks as $w):?><option value="<?php echo esc_attr($w['week']);?>" <?php selected($w['week'],mptr_week());?>><?php echo esc_html($w['week'].' · '.(int)$w['remaining'].' lượt');?></option><?php endforeach;?></select>
 <fieldset class="mp2-multipliers"><legend>Số lượt quay</legend><?php foreach([1,3,5] as $n):?><label><input type="radio" name="count" value="<?php echo $n;?>" <?php checked($n,1);?>><span>x<?php echo $n;?></span></label><?php endforeach;?></fieldset>
 <?php if(!$member):?><button type="button" class="mp2-primary" data-dialog="check">Đăng nhập để chơi</button><?php else:?><button type="button" class="mp2-primary" id="mp2-live-spin" disabled>QUAY NGAY</button><?php endif;?>
 <p class="mp2-notice" role="status" id="mp2-spin-status"><?php echo $ready?'Vòng quay 14 ô · phần thưởng thật.':'Hệ thống quà chưa đủ điều kiện. Lượt của Sen được giữ nguyên.';?></p>
 </section>
 <div class="mp2-ticker"><button type="button" data-dialog="world" id="mp2-ticker">Thế giới quà · đang tải…</button></div>
<section class="mp2-folds" aria-label="Nhiệm vụ và quà"><details><summary>Nhiệm vụ ngày · đến +30 lượt <small id="mp2-daily-count"></small></summary><div id="mp2-daily" class="mp2-task-list"></div></details><details><summary>Nhiệm vụ tuần · thêm lượt quay <small id="mp2-weekly-count"></small></summary><div id="mp2-weekly" class="mp2-task-list"></div></details><details><summary>Kho quà & voucher</summary><div id="mp2-history" class="mp2-task-list"></div></details></section>
<section class="mp2-ranking"><h2 class="mp2-rank-art"><span>Bảng xếp hạng</span></h2><div class="mp2-rank-sub"><strong>🏆 BXH cá nhân</strong><small>Tuần này</small></div><div class="mp2-rank-head"><span>Hạng</span><span>Sen · Team · Lửa</span><span>Điểm</span></div><div id="mp2-ranks"><p>Đang tải…</p></div><div id="mp2-self" hidden></div><button id="mp2-more" type="button" aria-expanded="false" hidden>Xem thêm BXH</button><?php if(function_exists("mp96_prize_text")): ?><details class="mp2-rank-prizes"><summary>🎁 Giải thưởng BXH</summary><p><?php echo esc_html(mp96_prize_text());?></p><a href="<?php echo esc_url(home_url("/?mondo_boss_winners=1"));?>">Xem công bố kết quả</a></details><?php endif;?></section>
<dialog id="mp2-panel"><div class="mp2-dialog-head"><h2 id="mp2-panel-title">MondoPlay</h2><button data-close type="button" aria-label="Đóng">×</button></div><div id="mp2-panel-body"></div><p id="mp2-feedback" role="status"></p><button data-close type="button">Về vòng quay</button></dialog>
<template id="mp2-menu-template"><p>Vòng quay thưởng thật theo cấu hình Seller Center.</p><button data-dialog="check" type="button">Điểm danh & huy hiệu</button><button data-dialog="world" type="button">Thế giới quà</button><button data-dialog="daily" type="button">Nhiệm vụ ngày</button><button data-dialog="weekly" type="button">Nhiệm vụ tuần</button><button data-dialog="history" type="button">Kho quà</button><p>Lượt và phần thưởng được xác nhận bằng sổ thưởng hiện tại.</p></template>

 </main><script>window.MP2_SCREEN=<?php echo wp_json_encode(['state'=>$snapshot,'wheelPrizes'=>$prizes,'ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_screen'),'rankAssets'=>['dog'=>$legacy.'team-dog-lounge-20261214.webp','cat'=>$legacy.'team-cat-lounge-20261214.webp','dogIcon'=>$legacy.'icons/dog.webp','catIcon'=>$legacy.'icons/cat.webp','frames'=>['dog'=>$legacy.'frames/dog.webp','cat'=>$legacy.'frames/cat.webp','xmas'=>$legacy.'frames/xmas.webp'],'flame'=>'https://mondopet.shopping/wp-content/uploads/2026/12/mp2-checkin-flame.png'],'login'=>wp_login_url(home_url('/?mondoplay=1'))],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;</script><script src="<?php echo esc_url($legacy.'flame.js');?>"></script><script src="<?php echo esc_url($assets.'screen-v3.js?v=7');?>"></script></body></html><?php
 exit;
}
add_action('template_redirect','mp2_recovery_game_route',-31000);

// The legacy bridge still supplies the original navigation. Change its destination
// by route replacement above; retire only the redundant lobby visual, not other actions.
function mp2_recovery_trim_lobby($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false)return $html;
 if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html))return $html;
 if(strpos($html,'mpg148-bridge')===false&&strpos($html,'mpvip-assets')===false)return $html;
 $html=str_replace('✦ Vào sảnh MondoPlay','✦ Vào MondoPlay',$html);
 $insert='<style id="mp2-retire-old-lobby">#mpvip-lobby{display:none!important}</style>';
 return substr_replace($html,$insert,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpe_join']??'')==='1'||(function_exists('mpp_account_route')&&mpp_account_route()))ob_start('mp2_recovery_trim_lobby');
},-30000);
