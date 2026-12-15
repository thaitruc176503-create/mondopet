<?php
/** Lucian UX/UI Prompt #211 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#211 */
if (!defined('ABSPATH')) exit;
require_once __DIR__.'/browser-help.php';
// Campaign metadata only; no new points, rewards or account tables.
function mpe_live_locked(){return function_exists('mp_locked') && mp_locked();}
function mpe_live_url(){return add_query_arg('mpe_join','1',home_url('/'));}
function mpe_live_show_cta(){return mpe_live_locked() && get_option('mpe_live_show_cta','yes')==='yes';}
// Admin manages presentation only. The campaign ledger and sales state are never changed here.
add_action('admin_menu',function(){
 if(!mpe_live_locked())return;
 add_submenu_page('woocommerce','Đăng ký sớm','Đăng ký sớm','manage_woocommerce','mpe-early-settings','mpe_live_admin_page');
});
function mpe_live_admin_page(){
 if(!current_user_can('manage_woocommerce'))wp_die('Không có quyền.', '', ['response'=>403]);
 if(!mpe_live_locked()){echo '<div class="wrap"><h1>Đăng ký sớm</h1><p>Cửa hàng đã mở bán. Khu vực đăng ký sớm đã tự ẩn; quyền lợi thành viên được giữ nguyên.</p></div>';return;}
 $s=mptr_settings();$show=mpe_live_show_cta();
 echo '<div class="wrap"><h1>Đăng ký sớm – MondoPet</h1><p>Chỉ quản lý chương trình tại đây. Khách tham gia trên trang chủ, không qua trang quản trị.</p>';
 if(isset($_GET['mpe_saved']))echo '<div class="notice notice-success is-dismissible"><p>Đã lưu hiển thị nút đăng ký sớm.</p></div>';
 echo '<p><strong>Trạng thái:</strong> Chưa mở bán. Nút đăng ký sớm tự ẩn khi mở bán; không xóa tài khoản, điểm, lượt quay hay voucher.</p><form method="post" action="'.esc_url(admin_url('admin-post.php')).'"><input type="hidden" name="action" value="mpe_save_early_settings">';
 wp_nonce_field('mpe_save_early_settings');
 echo '<p><label><input type="checkbox" name="mpe_show_cta" value="yes" '.checked($show,true,false).'> Hiển thị nút đăng ký sớm ở đầu trang Coming Soon</label></p><p class="description">Tắt nút này không đóng đường dẫn đã chia sẻ hoặc thay đổi quyền lợi thành viên.</p>';
 submit_button('Lưu hiển thị');echo '</form><hr><p>Quà chào mừng theo cấu hình chung: '.esc_html((string)(int)$s['welcome_signup']).' lượt xác minh email; '.esc_html((string)(int)$s['welcome_profile']).' lượt hoàn thiện hồ sơ.</p><p><a class="button" href="'.esc_url(admin_url('admin.php?page=mptr-rewards')).'">Điều chỉnh mini game & phần thưởng</a> <a class="button" href="'.esc_url(home_url('/?mp=seller')).'">Vận hành cửa hàng</a></p><p>Đường dẫn khách hàng: <code>'.esc_html(mpe_live_url()).'</code></p><p>Để kiểm tra khách thật, dùng trình duyệt ẩn danh và tài khoản Google khách hàng; không dùng tài khoản quản trị.</p></div>';
}
add_action('admin_post_mpe_save_early_settings',function(){
 if(!current_user_can('manage_woocommerce'))wp_die('Không có quyền.', '', ['response'=>403]);
 check_admin_referer('mpe_save_early_settings');
 if(mpe_live_locked())update_option('mpe_live_show_cta',isset($_POST['mpe_show_cta'])&&$_POST['mpe_show_cta']==='yes'?'yes':'no',false);
 wp_safe_redirect(admin_url('admin.php?page=mpe-early-settings&mpe_saved=1'));exit;
});
// Let Nextend handle its existing Google OAuth endpoint, not WordPress.com SSO.
// Only change forwarding on an explicit Google provider request; normal staff login is untouched.
function mpe_is_google_oauth_request(){
 $provider=$_GET['loginSocial']??'';
 return is_string($provider)&&strtolower($provider)==='google';
}
// true means forward to WordPress.com, not bypass that forwarding.
add_filter('jetpack_sso_bypass_login_forward_wpcom',function($forward){
 return mpe_is_google_oauth_request() ? false : $forward;
},PHP_INT_MAX);
add_filter('jetpack_remove_login_form',function($remove){
 return mpe_is_google_oauth_request() ? false : $remove;
},PHP_INT_MAX);

// Only exempt the dedicated Google callback, never shop, cart or checkout.
function mpe_live_google_proxy(){
 if(!mpe_is_google_oauth_request() || is_admin() || wp_doing_ajax())return false;
 $uri=parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH);
 $expected=parse_url(home_url('/google-oauth/'),PHP_URL_PATH);
 return is_string($uri)&&is_string($expected)&&rtrim($uri,'/')===rtrim($expected,'/') && !isset($_GET['mp']) && !isset($_GET['wc-ajax']) && !isset($_GET['add-to-cart']);
}
add_filter('woocommerce_coming_soon_exclude',function($excluded){return mpe_live_google_proxy()?true:$excluded;},99);
// Monshop 1.3.0 uses an anonymous template_redirect callback at priority -5.
// Defer only that callback on the dedicated proxy route so Nextend can validate OAuth itself.
add_action('template_redirect',function(){
 if(!mpe_live_locked()||!mpe_live_google_proxy())return;
 nocache_headers();
 global $wp_filter;
 $hook=$wp_filter['template_redirect']??null;
 $file=realpath(WP_PLUGIN_DIR.'/monshop/monshop.php');
 if($file&&$hook instanceof WP_Hook){
  foreach($hook->callbacks[-5]??[] as $entry){
   $fn=$entry['function']??null;
   if(!($fn instanceof Closure))continue;
   try{$ref=new ReflectionFunction($fn);if(realpath($ref->getFileName())===$file)remove_action('template_redirect',$fn,-5);}catch(Throwable $e){}
  }
 }
 // If no OAuth handler exits, fall back to the registration screen, not the store.
 add_filter('template_include',function($template){
  nocache_headers();wp_safe_redirect(mpe_live_url(),302,'MondoPet OAuth fallback');exit;
 },PHP_INT_MAX);
},-10001);
// Nextend's own post-authentication redirect filters, not a simulated login.
function mpe_live_google_destination($url,$provider){
 if(!mpe_live_locked()||current_user_can('manage_woocommerce')||current_user_can('edit_posts'))return $url;
 if(isset($GLOBALS['mpe_google_login_uid'])&&(user_can((int)$GLOBALS['mpe_google_login_uid'],'manage_woocommerce')||user_can((int)$GLOBALS['mpe_google_login_uid'],'edit_posts')))return $url;
 // A successful Google login for the configured tester gets a dedicated permission check.
 // Other customers still go to the campaign, and staff keep their original redirect.
 $uid=(int)($GLOBALS['mpe_google_login_uid']??get_current_user_id());
 $user=$uid?get_userdata($uid):null;
 if($user&&function_exists('mpe_test_email')&&strtolower($user->user_email)===mpe_test_email())return add_query_arg('mpe_return',wp_generate_uuid4(),mpe_test_entry_url());
 return add_query_arg('mpe_return','1',mpe_live_url()).'#mpe-member';
}
add_action('nsl_google_login',function($uid){$GLOBALS['mpe_google_login_uid']=(int)$uid;},10,1);
add_action('nsl_google_register_new_user',function($uid){$GLOBALS['mpe_google_login_uid']=(int)$uid;},10,1);
add_filter('google_login_redirect_url','mpe_live_google_destination',99,2);
add_filter('google_register_redirect_url','mpe_live_google_destination',99,2);

function mpe_live_campaign(){
 if(!function_exists('mp_locked'))return;
 if(mpe_live_locked()&&!get_option('mpe_live_start_week'))add_option('mpe_live_start_week',mptr_week(),'','no');
 if(!mpe_live_locked()&&get_option('mpe_live_start_week')&&!get_option('mpe_live_opened_at'))add_option('mpe_live_opened_at',time(),'','no');
}
add_action('init','mpe_live_campaign',30);
// Preserve eligible unspent weeks during early access; the original ledger is authoritative.
function mpe_live_weeks($uid){
 $weeks=[mptr_week(-1),mptr_week()];$start=(string)get_option('mpe_live_start_week','');
 if(!$uid||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$start))return $weeks;
 $opened=(int)get_option('mpe_live_opened_at',0);$end=$opened?(new DateTimeImmutable('@'.$opened))->setTimezone(new DateTimeZone('Asia/Ho_Chi_Minh'))->modify('monday this week')->format('Y-m-d'):mptr_week();
 global $wpdb;$r=mptr_table();[, $d]=mpts_tables();
 $old=(array)$wpdb->get_col($wpdb->prepare("SELECT DISTINCT week FROM $r WHERE user_id=%d AND week BETWEEN %s AND %s",$uid,$start,$end));
 $days=(array)$wpdb->get_col($wpdb->prepare("SELECT DISTINCT DATE_SUB(day, INTERVAL WEEKDAY(day) DAY) FROM $d WHERE user_id=%d AND day BETWEEN %s AND %s",$uid,$start,mptr_end($end)));
 $settings=mptr_settings();foreach(array_unique(array_merge($old,$days)) as $w){if($w<$start||$w>$end||in_array($w,$weeks,true))continue;$e=mptr_eligible($uid,$w,$settings);if($e['remaining']>0||($e['winner']&&!$e['claimed']))$weeks[]=$w;else foreach(mptr_rows($uid,$w) as $row)if($row['status']==='pending'&&in_array($row['prize'],['voucher','winner_voucher'],true)){$weeks[]=$w;break;}}
 sort($weeks);return array_values(array_unique($weeks));
}
// Coupons earned before launch get at least their originally configured validity from the launch date.
add_filter('woocommerce_coupon_get_date_expires',function($expiry,$coupon){
 if(!$expiry||!is_object($expiry)||!is_object($coupon)||!method_exists($coupon,'get_meta'))return $expiry;
 $start=(string)get_option('mpe_live_start_week','');$opened=(int)get_option('mpe_live_opened_at',0);$rid=(int)$coupon->get_meta('_mptr_reward_id');
 if(!$start||!$rid)return $expiry;global $wpdb;$t=mptr_table();$row=$wpdb->get_row($wpdb->prepare("SELECT week,created_at FROM $t WHERE id=%d AND code=%s",$rid,$coupon->get_code()),ARRAY_A);
 if(!$row||$row['week']<$start)return $expiry;$created=$coupon->get_date_created('edit');if(!$created)return $expiry;$at=$created->getTimestamp();
 if($opened&&$at>=$opened)return $expiry;if(!$opened&&mpe_live_locked())return null;if(!$opened)return $expiry;
 $duration=max(DAY_IN_SECONDS,$expiry->getTimestamp()-$at);$result=clone $expiry;$result->setTimestamp(max($expiry->getTimestamp(),$opened+$duration));return $result;
},20,2);
// Add only a CTA to the actual Monshop Coming Soon HTML. Do not replace its background, posters or staff controls.
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||strtoupper($_SERVER['REQUEST_METHOD']??'')!=='GET')return;
 if(isset($_GET['mpe_join'])&&$_GET['mpe_join']==='1'){mpe_live_render();exit;}
 if(!mpe_live_show_cta()||current_user_can('manage_woocommerce'))return;
 ob_start(function($html,$phase){if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||strpos($html,'mpe-live-cta')!==false||!preg_match('~<main\b[^>]*class=["\'][^"\']*\blaunch\b~i',$html)||strpos($html,'Gặp Laiky')===false)return $html;
 $cta='<div class="mpe-live-cta"><a href="'.esc_url(mpe_live_url()).'"><span>'.(is_user_logged_in()?'🎡 Vòng quay & cuộc đua':'🎁 Đăng ký sớm ngay').' <span aria-hidden="true">→</span></span></a></div><style>/* Lucian UX/UI #211 · MIT License (c) 2026 Seokwoooo */.mpe-live-cta{text-align:center;margin:16px auto;position:relative;z-index:2}.mpe-live-cta a{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;padding:3px;border-radius:999px;text-decoration:none;box-shadow:0 10px 25px #25846b40;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}.mpe-live-cta a:before{content:"";position:absolute;inset:-120px;background:conic-gradient(#55c8a4,#90cffa,#d8f2dd,#55c8a4);animation:mpe-cta-ring 4s linear infinite;z-index:-1}@keyframes mpe-cta-ring{to{transform:rotate(360deg)}}.mpe-live-cta a>span{padding:12px 24px;border-radius:999px;background:#176b58;color:white;font-weight:750}.mpe-live-cta a:hover{transform:translateY(-2px)}.mpe-live-cta a:hover:before{animation-duration:1.4s}.mpe-live-cta a:focus-visible{outline:2px solid #176b58;outline-offset:4px}@media(prefers-reduced-motion:reduce){.mpe-live-cta a,.mpe-live-cta a:before{animation:none!important;transition:none!important}}</style>';
 $p=stripos($html,'<div class="actions entrance"');if($p===false)return $html;$end=stripos($html,'</div>',$p);return $end===false?$html:substr_replace($html,$cta,$end+6,0);
 });
},-10000);
function mpe_live_render(){
 if(!mpe_live_locked()){wp_safe_redirect(function_exists('wc_get_page_permalink')?wc_get_page_permalink('myaccount'):home_url('/tai-khoan/'));exit;}
 nocache_headers();header('Content-Type: text/html; charset=UTF-8');header('X-Robots-Tag: noindex, nofollow');
 $member=is_user_logged_in();$staff=current_user_can('manage_woocommerce')||current_user_can('edit_posts');$s=mptr_settings();$st=mpts_state();$home=home_url('/');$url=mpe_live_url();if(!$member&&isset($_GET['mpw_ref'])){$ref=wp_unslash($_GET['mpw_ref']);if(mpw_ref_owner($ref))$url=add_query_arg('mpw_ref',$ref,$url);}$dog=add_query_arg('v','1.2.25',plugins_url('team-dog-lounge-20261214.webp',__FILE__));$cat=add_query_arg('v','1.2.25',plugins_url('team-cat-lounge-20261214.webp',__FILE__));
 $embedded=$member?'':mpe_embedded_browser($_SERVER['HTTP_USER_AGENT']??'');
 $login='';if(!$member&&!$embedded&&shortcode_exists('nextend_social_login'))$login=do_shortcode('[nextend_social_login provider="google" login="1" link="0" unlink="0" align="center" redirect="'.esc_url_raw($url.'#mpe-member').'" customlabel="Đăng ký bằng Google"]');
 $cfg=['ajax'=>admin_url('admin-ajax.php'),'dashboard'=>true,'earlyAccess'=>true,'adminPreview'=>$staff,'logout'=>wp_logout_url($home),'home'=>$home,'account'=>$url,'dog'=>$dog,'cat'=>$cat];
 ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPet · Đăng ký sớm</title><?php if(!$member)wp_head();?><style>
 <?php readfile(__DIR__.'/leaderboard.css');readfile(__DIR__.'/flame.css');readfile(__DIR__.'/profile.css');readfile(__DIR__.'/rewards.css');readfile(__DIR__.'/browser-help.css');?>
 body.mpe-live{margin:0;background:linear-gradient(135deg,#e6f6ed,#e8f2ff 55%,#fff);font:16px/1.55 system-ui,sans-serif;color:#173a33}.mpe-live *{box-sizing:border-box}.mpe-live main{max-width:880px;margin:auto;padding:18px 14px 42px}.mpe-live .mpe-header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}.mpe-live a{color:#176b58}.mpe-live .mpe-hero{position:relative;isolation:isolate;overflow:hidden;border-radius:28px;background:radial-gradient(80% 60% at 50% 100%,#c9f2e8,transparent 80%),#fff;border:1px solid #deeee5;padding:28px 15px;text-align:center}.mpe-live .mpe-hero:before{content:"";position:absolute;inset:0;z-index:-1;background-image:linear-gradient(#8fb4a32c 1px,transparent 1px),linear-gradient(90deg,#8fb4a32c 1px,transparent 1px);background-size:26px 26px;mask:radial-gradient(ellipse,#000,transparent 75%)}.mpe-live h1{margin:8px 0;font-size:clamp(29px,6vw,48px);line-height:1.14;letter-spacing:-.04em}.mpe-live .mpe-grad{background:linear-gradient(90deg,#176b58,#347cbd,#278a6b,#176b58);background-size:200% 100%;background-clip:text;color:transparent;animation:mpe-live-grad 6s linear infinite}@keyframes mpe-live-grad{to{background-position:-200% 0}}.mpe-live .mpe-race{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:14px 0}.mpe-live .mpe-team{position:relative;overflow:hidden;min-height:130px;border-radius:20px;padding:14px;background:linear-gradient(135deg,#d8f0de,#f8fff8);border:1px solid #fff}.mpe-live .mpe-team.cat{background:linear-gradient(135deg,#dbe8ff,#f4f8ff)}.mpe-live .mpe-team img{position:absolute;right:0;bottom:0;width:55%;height:100%;object-fit:contain;object-position:bottom right}.mpe-live .mpe-team b,.mpe-live .mpe-team strong{position:relative;z-index:1;display:block;max-width:65%}.mpe-live .mpe-team strong{font-size:24px}.mpe-live .mpe-box{background:#fff;border:1px solid #dcece5;border-radius:22px;padding:20px;margin:12px 0}.mpe-live .mpe-google{padding:3px;border:1px solid #9dd9c6;border-radius:20px;box-shadow:0 6px 24px #4ab69925}.mpe-live button:focus-visible,.mpe-live a:focus-visible{outline:2px solid #176b58;outline-offset:3px}.mpe-live .mpe-note{font-size:13px;color:#56746b}.mpe-live .mpe-foot{text-align:center;font-size:13px;color:#56746b}.mpe-live #mpp-profile{margin:0 auto;max-width:100%}@media(prefers-reduced-motion:reduce){.mpe-live .mpe-grad{animation:none}}@media(max-width:400px){.mpe-live .mpe-team{padding:10px;min-height:116px}.mpe-live .mpe-team img{width:56%}.mpe-live .mpe-box{padding:14px}}
 </style></head><body class="mpe-live"><main><header class="mpe-header"><b>🐾 MondoPet · PANI</b><a href="<?php echo esc_url($home);?>">← Coming Soon</a></header><section class="mpe-hero"><small>HỘI SEN TIÊN PHONG</small><h1>Đăng ký sớm,<br><span class="mpe-grad">quà về trước!</span></h1><p>Cùng Laiky và Mơ giữ lửa mỗi ngày.</p></section><section class="mpe-race" aria-label="Điểm cuộc đua tuần này"><article class="mpe-team"><img src="<?php echo esc_url($dog);?>" alt="Laiky"><b>🐶 Team Chó</b><strong id="mpe-dog"><?php echo esc_html($st['scores']['dog']);?> điểm</strong><div class="mpe-flame-track" aria-hidden="true"><i id="mpe-track-dog" style="width:<?php echo (float)(100*$st['scores']['dog']/max(1,$st['scores']['dog']+$st['scores']['cat']));?>%"></i></div></article><article class="mpe-team cat"><img src="<?php echo esc_url($cat);?>" alt="Mơ"><b>🐱 Team Mèo</b><strong id="mpe-cat"><?php echo esc_html($st['scores']['cat']);?> điểm</strong><div class="mpe-flame-track" aria-hidden="true"><i id="mpe-track-cat" style="width:<?php echo (float)(100*$st['scores']['cat']/max(1,$st['scores']['dog']+$st['scores']['cat']));?>%"></i></div></article></section><div id="mpe-flame-guide"></div>
 <?php if(!$member):?><section class="mpe-box"><h2>Gia nhập MondoPet</h2><?php if($s['enabled']):?><p>Thành viên mới có thể nhận <?php echo (int)$s['welcome_signup'];?> lượt khi xác minh email và <?php echo (int)$s['welcome_profile'];?> lượt khi hoàn thiện hồ sơ và chọn đội.<?php if(mpw_ref_owner($_COOKIE['mpw_ref']??'')):?> <strong>🎁 Bạn được mời: thêm 1 lượt quay sau khi xác minh email!</strong><?php endif;?></p><?php else:?><p>Chương trình phần thưởng đang tạm dừng.</p><?php endif;?><div class="mpe-google" <?php if($embedded)echo 'hidden';?>><?php echo $login?:($embedded?'':'<p>Chưa kết nối được Google. Vui lòng thử lại sau.</p>');?></div><?php mpe_browser_help($url,$embedded);?><p class="mpe-note">Chỉ sử dụng tài khoản Google. Phần thưởng theo điều kiện chương trình và ngân sách hiện có.</p></section>
 <?php elseif($staff):?><section class="mpe-box"><p>Bạn đang xem bằng tài khoản quản trị. Để thử luồng khách, đăng nhập bằng tài khoản Google khách hàng riêng. Trang này không cấp thưởng cho quản trị viên.</p></section>
 <?php else:?><?php if(function_exists('mpe_test_allowed')&&mpe_test_allowed()):?><section class="mpe-box"><h2>🧪 Mua hàng thử nghiệm</h2><p>Chỉ bạn có quyền mua thử. Không thu tiền hoặc giao hàng thật.</p><a class="button" href="<?php echo esc_url(mpe_test_entry_url());?>">Vào cửa hàng thử nghiệm →</a></section><?php endif;?><section class="mpe-box" id="mpe-member"><h2>🎡 Vòng quay & giữ lửa</h2><p class="mpe-note">Dùng cùng hồ sơ, lượt quay và kho voucher với cửa hàng khi mở bán.</p></section><?php endif;?><p class="mpe-foot">Cửa hàng chưa nhận đơn · © MondoPet – PANI</p></main>
 <?php if($member&&!$staff):?><script>window.MPP_CONFIG=<?php echo wp_json_encode($cfg,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;window.MPTS_CONFIG={...window.MPP_CONFIG,profileMode:true};</script><script><?php readfile(__DIR__.'/flame.js');readfile(__DIR__.'/profile.js');readfile(__DIR__.'/rewards.js');?></script><script>
 (()=>{let busy=false;async function scores(){if(busy)return;busy=true;try{const r=await fetch(window.MPP_CONFIG.ajax,{method:'POST',credentials:'same-origin',cache:'no-store',body:new URLSearchParams({action:'mpts_state'})});const j=await r.json();if(j.success){for(const k of ['dog','cat']){document.getElementById('mpe-'+k).textContent=j.data.scores[k]+' điểm';document.getElementById('mpe-track-'+k).style.width=(100*j.data.scores[k]/Math.max(1,j.data.scores.dog+j.data.scores.cat))+'%';}}}catch(e){}finally{busy=false;}}document.addEventListener('mpp-profile-updated',scores);document.addEventListener('mpts-race-updated',scores);window.addEventListener('focus',scores);setInterval(()=>{if(!document.hidden)scores()},30000);})();
 </script><?php elseif(!$member):wp_footer();?><script><?php readfile(__DIR__.'/browser-help.js');?></script><?php endif;?><script>window.MPLB_CONFIG=<?php echo wp_json_encode(['ajax'=>admin_url('admin-ajax.php')],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;</script><script><?php if(!$member||$staff)readfile(__DIR__.'/flame.js');readfile(__DIR__.'/leaderboard.js');?></script><script>(function(){const target=document.getElementById('mpe-flame-guide');if(target&&window.MPFL){let s=<?php echo wp_json_encode(['streak'=>$st['streak'],'team'=>$st['team']],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);?>;target.append(window.MPFL.galleryButton(s));document.addEventListener('mpp-profile-updated',async()=>{try{const r=await fetch(window.MPLB_CONFIG.ajax,{method:'POST',credentials:'same-origin',cache:'no-store',body:new URLSearchParams({action:'mpts_state'})});const j=await r.json();if(j.success)target.replaceChildren(window.MPFL.galleryButton(j.data));}catch(e){}});}})();</script><?php if($member&&!$staff)echo mpgn_markup();?></body></html><?php exit;
}
