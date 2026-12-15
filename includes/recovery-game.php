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
 $st=[];$rewards=[];$failed=false;
 try{$st=mpts_state();$rewards=mptr_state();}catch(Throwable $e){$failed=true;}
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
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPlay · Laiky &amp; Mơ</title>
 <link rel="stylesheet" href="<?php echo esc_url($assets.'wheel.css?v=5');?>"><link rel="stylesheet" href="<?php echo esc_url($assets.'recovery-game.css?v=1');?>"></head>
 <body class="mp2-recovery"><main>
 <header><a href="<?php echo esc_url(home_url('/'));?>" aria-label="Về trang chủ">‹</a><strong>MONDOPLAY</strong><button id="mp2-menu" type="button" aria-label="Danh mục" aria-haspopup="dialog">☰</button></header>
 <section class="mp2-recovery-poster"><img src="<?php echo esc_url($legacy.'arena-laiky-mo.webp');?>" alt="Laiky và Mơ" width="1280" height="720"><div class="mp2-score"><span>Laiky <b><?php echo esc_html(number_format_i18n($dog));?></b></span><span>Mơ <b><?php echo esc_html(number_format_i18n($cat));?></b></span></div><div class="mp2-scorebar"><i style="width:<?php echo esc_attr($dog+$cat>0?100*max(0,$dog)/max(1,$dog+$cat):50);?>%"></i></div></section>
 <section class="mp2-wallet"><span>🔥 <b><?php echo $member?esc_html((int)($st['streak']??0)):'—';?></b> ngày giữ lửa</span><span>ϟ <b><?php echo $member?esc_html($balance):'—';?></b> lượt</span></section>
 <section class="mp2-wheel-panel" aria-label="Vòng quay 14 ô"><div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc">
 <?php foreach($rules['outcomes'] as $i=>$p):?><div class="mp2-wheel-slot" data-id="<?php echo esc_attr($p['id']);?>" style="--angle:<?php echo esc_attr($i*360/14);?>deg"><span><b aria-hidden="true"><?php echo esc_html($symbols[$p['type']]);?></b><?php echo esc_html($labels[$p['id']]);?></span></div><?php endforeach;?>
 </div><div class="mp2-wheel-hub">MONDO</div></div>
 <fieldset class="mp2-multipliers"><legend>Số lượt quay</legend><?php foreach([1,3,5] as $n):?><label><input type="radio" name="count" value="<?php echo $n;?>" <?php checked($n,1);?>><span>x<?php echo $n;?></span></label><?php endforeach;?></fieldset>
 <?php if(!$member):?><a class="mp2-primary" href="<?php echo esc_url($early);?>">Đăng ký sớm / đăng nhập</a><?php else:?><button type="button" class="mp2-primary" disabled>QUAY NGAY</button><?php endif;?>
 <p class="mp2-notice" role="status"><?php echo $failed?'Chưa đọc được số dư.':'Vòng quay mới đang tạm khóa phát thưởng để kiểm tra tích hợp.';?> Không trừ lượt.</p>
 </section>
 <section class="mp2-journey"><div><strong>Điểm danh giữ lửa</strong><small><?php echo !empty($st['checked'])?'Đã điểm danh hôm nay':'Giữ chuỗi lửa mỗi ngày';?></small></div><a href="<?php echo esc_url($early);?>">Mở ›</a></section>
 <dialog id="mp2-menu-dialog"><div class="mp2-dialog-head"><h2>MondoPlay</h2><button id="mp2-close" type="button" aria-label="Đóng">×</button></div>
 <details open><summary>Luật chơi &amp; cách chơi</summary><p>Vòng quay có 14 ô, gồm điểm đội, năng lượng, tấn công, trộm điểm, khiên, voucher và quà đặc biệt. Chức năng quay thật đang tạm khóa.</p></details>
 <a href="<?php echo esc_url($early);?>">Điểm danh, nhiệm vụ &amp; xếp hạng ›</a><a href="<?php echo esc_url($account);?>">Tài khoản, voucher &amp; quà ›</a><a href="<?php echo esc_url(home_url('/?mondo_boss_winners=1'));?>">Sen nhận thưởng đã công bố ›</a>
 <button id="mp2-back" type="button">Về vòng quay</button></dialog>
 </main><script src="<?php echo esc_url($assets.'recovery-game.js?v=1');?>"></script></body></html><?php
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
