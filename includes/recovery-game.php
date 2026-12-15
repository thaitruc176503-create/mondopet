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
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPlay · Laiky &amp; Mơ</title>
 <link rel="stylesheet" href="<?php echo esc_url($assets.'wheel.css?v=5');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'recovery-game.css?v=1');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'screen-v3.css?v=6');?>"><link rel="stylesheet" href="<?php echo esc_url($legacy.'flame.css');?>"></head>
 <body class="mp2-recovery"><main>
 <header><a href="<?php echo esc_url(home_url('/'));?>" aria-label="Về trang chủ">‹</a><strong>MONDOPLAY</strong><div class="mp2-head-tools"><button id="mp2-sound" type="button" aria-label="Bật âm thanh" aria-pressed="false">♫</button><button id="mp2-menu" type="button" aria-label="Danh mục" aria-haspopup="dialog">☰</button></div></header>
 <section class="mp2-recovery-poster"><div class="mp2-art" id="mp2-art" style="--art:url('<?php echo esc_url($legacy.'arena-laiky-mo.webp');?>')"><img class="mp2-base" src="<?php echo esc_url($legacy.'arena-laiky-mo.webp');?>" alt="Laiky và Mơ" width="1280" height="720"><div class="mp2-pet dog" aria-hidden="true"></div><div class="mp2-pet cat" aria-hidden="true"></div>
<?php $patches=[['dog-blink',30.9617,29.0278,8.9132,12.0833],['cat-blink',61.1415,34.1667,12.197,10.5556],['dog-breath',10.3987,41.6667,22.5176,24.5833],['cat-breath',65.3636,48.6111,27.5997,24.4444],['dog-tail',3.2838,20.8333,16.8882,24.3056],['cat-tail',80.1407,18.3333,16.5754,22.7778]];foreach($patches as [$n,$x,$y,$w,$h]):?><img aria-hidden="true" alt="" class="mp2-patch <?php echo esc_attr($n);?>" src="<?php echo esc_url($legacy.'arena-'.$n.'.webp');?>" style="left:<?php echo $x;?>%;top:<?php echo $y;?>%;width:<?php echo $w;?>%;height:<?php echo $h;?>%"><?php endforeach;?>
<div class="mp2-crowd left" aria-hidden="true"><i class="mp2-sen sen-1 crowd-pos-1" style="--delay:-0.03s;--mirror:1"></i><i class="mp2-sen sen-2 crowd-pos-2" style="--delay:-0.21s;--mirror:1"></i><i class="mp2-sen sen-1 crowd-pos-3" style="--delay:-0.13s;--mirror:-1"></i><i class="mp2-sen sen-2 crowd-pos-4" style="--delay:-0.32s;--mirror:1"></i><i class="mp2-sen sen-1 crowd-pos-5" style="--delay:-0.43s;--mirror:-1"></i><i class="mp2-sen sen-2 crowd-pos-6" style="--delay:-0.17s;--mirror:1"></i></div><div class="mp2-crowd right" aria-hidden="true"><i class="mp2-sen sen-3 crowd-pos-1" style="--delay:-0.08s;--mirror:1"></i><i class="mp2-sen sen-4 crowd-pos-2" style="--delay:-0.26s;--mirror:1"></i><i class="mp2-sen sen-3 crowd-pos-3" style="--delay:-0.18s;--mirror:-1"></i><i class="mp2-sen sen-4 crowd-pos-4" style="--delay:-0.37s;--mirror:1"></i><i class="mp2-sen sen-3 crowd-pos-5" style="--delay:-0.48s;--mirror:-1"></i><i class="mp2-sen sen-4 crowd-pos-6" style="--delay:-0.22000000000000003s;--mirror:1"></i></div><div class="mp2-core" aria-hidden="true"><svg viewBox="0 0 80 82"><defs><linearGradient id="gift-body" x2=".8" y2="1"><stop stop-color="#fff2af"/><stop offset=".45" stop-color="#f7b844"/><stop offset="1" stop-color="#bb6526"/></linearGradient><linearGradient id="gift-ribbon" x2="1" y2="1"><stop stop-color="#fff5c8"/><stop offset="1" stop-color="#fae170"/></linearGradient></defs><path d="M38 24C4 25 7 0 24 8L40 23C63-7 78 14 57 22Z" fill="#e99134" stroke="#fff0aa" stroke-width="2"/><path d="M10 34L39 45 70 34 67 67 40 79 13 67Z" fill="url(#gift-body)" stroke="#ad702d"/><path d="M7 29L39 17 73 29 73 42 40 55 7 42Z" fill="url(#gift-body)" stroke="#fce8a5"/><path d="M32 20L42 17 50 20 18 34 18 45 12 43 12 32Z M33 40L45 44 45 77 35 81Z M51 22L64 26 33 39 33 53 24 50 24 36Z" fill="url(#gift-ribbon)"/></svg></div><div class="mp2-brawl" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><b>✦</b><em>⚡</em></div><div class="mp2-reaction dog" aria-hidden="true"></div><div class="mp2-reaction cat" aria-hidden="true"></div></div><div class="mp2-score"><span>Laiky <b data-score="dog"><?php echo esc_html(number_format_i18n($dog));?></b></span><span>Mơ <b data-score="cat"><?php echo esc_html(number_format_i18n($cat));?></b></span></div><div class="mp2-scorebar"><i style="width:<?php echo esc_attr($dog+$cat>0?100*max(0,$dog)/max(1,$dog+$cat):50);?>%"></i></div></section>
 <div class="mp2-quick"><button type="button" data-dialog="check"><span id="mp2-flame">🔥</span><span><b id="mp2-days"><?php echo $member?esc_html((int)($st['streak']??0)):'—';?></b> ngày · Điểm danh</span></button><span class="mp2-balance">ϟ <b id="mp2-balance"><?php echo $member?esc_html($balance):'—';?></b></span><button type="button" data-dialog="world">🎁 Thế giới</button></div>
 <section class="mp2-wheel-panel" aria-label="Vòng quay 14 ô"><div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc">
 <?php foreach($rules['outcomes'] as $i=>$p):?><div class="mp2-wheel-slot<?php echo $i>=4&&$i<=10?' mp2-flip':'';?>" data-id="<?php echo esc_attr($p['id']);?>" data-type="<?php echo esc_attr($p['type']);?>" data-label="<?php echo esc_attr($labels[$p['id']]);?>" aria-label="<?php echo esc_attr($labels[$p['id']]);?>" style="--angle:<?php echo esc_attr($i*360/14);?>deg"><span class="mp2-slot-copy"><b class="mp2-slot-icon" aria-hidden="true"><?php echo esc_html($symbols[$p['type']]);?></b><?php if($short[$p['id']][0]!==''):?><strong class="mp2-slot-number"><?php echo esc_html($short[$p['id']][0]);?></strong><?php endif;?><small class="mp2-slot-kind"><?php echo esc_html($short[$p['id']][1]);?></small></span></div><?php endforeach;?>
 </div><div class="mp2-wheel-hub">MONDO</div></div>
 <fieldset class="mp2-multipliers"><legend>Số lượt quay</legend><?php foreach([1,3,5] as $n):?><label><input type="radio" name="count" value="<?php echo $n;?>" <?php checked($n,1);?>><span>x<?php echo $n;?></span></label><?php endforeach;?></fieldset>
 <?php if(!$member):?><button type="button" class="mp2-primary" data-dialog="check">Đăng nhập để chơi</button><?php else:?><button type="button" class="mp2-primary" disabled>QUAY NGAY</button><?php endif;?>
 <p class="mp2-notice" role="status"><?php echo $failed?'Chưa đọc được số dư.':'Vòng quay mới đang tạm khóa phát thưởng để kiểm tra tích hợp.';?> Không trừ lượt.</p>
 </section>
 <div class="mp2-ticker"><button type="button" data-dialog="world" id="mp2-ticker">Thế giới quà · đang tải…</button></div>
<section class="mp2-folds" aria-label="Nhiệm vụ và quà"><details><summary>Nhiệm vụ ngày <small id="mp2-daily-count"></small></summary><div id="mp2-daily" class="mp2-task-list"></div></details><details><summary>Nhiệm vụ tuần <small id="mp2-weekly-count"></small></summary><div id="mp2-weekly" class="mp2-task-list"></div></details><details><summary>Kho quà & voucher</summary><div id="mp2-history" class="mp2-task-list"></div></details></section>
<section class="mp2-ranking"><h2>Bảng xếp hạng <small>Tuần này</small></h2><div class="mp2-rank-head"><span>Hạng · Sen</span><span>Team</span><span>Điểm</span><span>🔥</span></div><div id="mp2-ranks"><p>Đang tải…</p></div><p id="mp2-self"></p><button id="mp2-more" type="button" hidden>Xem thêm</button></section>
<dialog id="mp2-panel"><div class="mp2-dialog-head"><h2 id="mp2-panel-title">MondoPlay</h2><button data-close type="button" aria-label="Đóng">×</button></div><div id="mp2-panel-body"></div><p id="mp2-feedback" role="status"></p><button data-close type="button">Về vòng quay</button></dialog>
<template id="mp2-menu-template"><p>Chơi 14 ô: điểm đội, năng lượng, tấn công, trộm, khiên, voucher, quà đặc biệt.</p><button data-dialog="check" type="button">Điểm danh & huy hiệu</button><button data-dialog="world" type="button">Thế giới quà</button><button data-dialog="daily" type="button">Nhiệm vụ ngày</button><button data-dialog="weekly" type="button">Nhiệm vụ tuần</button><button data-dialog="history" type="button">Kho quà</button><p>Quay x3/x5: hiệu ứng ngắn hơn, tỷ lệ không đổi. Vòng quay thật hiện tạm khóa.</p></template>
<?php if(current_user_can('manage_options')): ?><details class="mp2-motion-lab"><summary>Kiểm tra chuyển động (quản trị, không thưởng)</summary><button type="button" data-demo="single">Khiên</button><button type="button" data-demo="triple">Combo x3</button><button type="button" data-demo="five">Combo x5</button><button type="button" data-demo="gift">Quà lớn</button></details><?php endif;?>
 </main><script>window.MP2_SCREEN=<?php echo wp_json_encode(['state'=>$snapshot,'ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_screen'),'login'=>wp_login_url(home_url('/?mondoplay=1'))],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;</script><script src="<?php echo esc_url($legacy.'flame.js');?>"></script><script src="<?php echo esc_url($assets.'screen-v3.js?v=3');?>"></script></body></html><?php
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
