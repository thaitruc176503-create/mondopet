<?php
/**
 * Plugin Name: MondoPet — Boss Đại Chiến Preview
 * Description: MondoPlay dùng đấu trường Team & Streak hiện hành; không tạo dữ liệu trò chơi thứ hai.
 * Version: 0.9.9
 */
if (!defined('ABSPATH')) exit;
require_once __DIR__.'/qa.php';
require_once __DIR__.'/seller-game.php';
require_once __DIR__.'/rank-publish.php';
require_once __DIR__.'/early-rank.php';
function mpboss70_preview_url(){ return home_url('/?mondoplay=1'); }
add_action('admin_menu', function(){
 add_management_page('Boss Đại Chiến','Boss Đại Chiến','manage_options','mondopet-boss-preview',function(){echo '<div class="wrap"><h1>Boss Đại Chiến</h1><p>Mở đấu trường dùng chung hệ thống Team & Streak hiện tại.</p><a class="button button-primary" href="'.esc_url(mpboss70_preview_url()).'">Mở MondoPlay</a></div>';});
});
add_action('template_redirect', function(){
 if (isset($_GET['mondoplay']) && $_GET['mondoplay']==='1') { if(isset($_GET['test']) && $_GET['test']==='1') mpqa_page(); else mpboss90_game(); exit; }
 if (isset($_GET['mondo_boss_winners']) && $_GET['mondo_boss_winners']==='1') { mpboss80_public(); exit; }
 if (isset($_GET['mondo_boss_preview']) && $_GET['mondo_boss_preview']==='1') { wp_safe_redirect(home_url('/?mondoplay=1'),302); exit; }
 if(is_admin()||wp_doing_ajax()||is_feed()||(defined('REST_REQUEST')&&REST_REQUEST)||($_SERVER['REQUEST_METHOD']??'')!=='GET')return;
 if(isset($_GET['mp']) && $_GET['mp']==='seller')return;
 ob_start('mpboss70_nav_html');
},-9999);
function mpboss70_nav_html($html,$phase=0){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||stripos($html,'</html>')===false||strpos($html,'mpboss90-entry')!==false)return $html;
 if(preg_match('~<title[^>]*>[^<]*Seller Center~iu',$html))return $html;
 $url=esc_url(home_url('/?mondoplay=1'));
 $soon=(bool)preg_match('~<title[^>]*>[^<]*Sắp ra mắt~iu',$html);
 $link='<a id="mpboss90-entry" class="mpboss90-entry" href="'.$url.'"><span aria-hidden="true">🎮</span><span>MondoPlay</span></a>';
 $section='<div class="mpboss90-entry-wrap">'.$link.'</div>';
 if(mp99_is_early_html($html) || $soon || (function_exists('mpp_account_route') && mpp_account_route()) || preg_match('~<title[^>]*>[^<]*(Đăng ký sớm|Trang cá nhân|Tài khoản|Hội sen tiên phong)~iu',$html)){return mp96_rank_html($html);}
 $html=substr_replace($html,$section,strripos($html,'</body>'),0);
 $code=<<<'HTML'
<style id="mpboss90-entry-style">.mpboss90-entry-wrap{display:flex;justify-content:center;margin:8px auto;max-width:100%;padding:0 14px}.mpboss90-entry{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:8px 18px;box-sizing:border-box;background:#afe7d1;border:1px solid #87c8b4;border-radius:14px;color:#18483e!important;font:800 14px/1.2 system-ui;text-decoration:none!important}.mpboss90-entry:focus-visible{outline:3px solid #247e80;outline-offset:2px}.mpboss90-nav{grid-template-columns:repeat(5,minmax(0,1fr))!important}.mpboss90-nav .mpboss90-entry{flex-direction:column;gap:2px;font-size:10px;padding:5px 2px;min-width:0;box-shadow:0 3px 0 #76b59e;align-self:center}.mpboss90-entry-wrap[hidden]{display:none!important}</style>
<script>(function(){function run(){const link=document.getElementById('mpboss90-entry');if(!link)return;const norm=e=>(e.textContent||'').replace(/\s+/g,' ').trim().toLowerCase();for(const nav of document.querySelectorAll('nav.mobile,nav,[role="navigation"]')){const kids=Array.from(nav.children);if(kids.length!==4||!kids.every(x=>x.matches('a,button')))continue;if(!kids.some(x=>norm(x).includes('trang chủ'))||!kids.some(x=>norm(x).includes('cửa hàng'))||!kids.some(x=>norm(x).includes('tài khoản')))continue;const existing=kids.find(x=>/vui chơi|mondoplay/i.test(norm(x)));if(existing){if(existing.tagName==='A'){existing.href=link.href;const textNodes=[...existing.childNodes].filter(n=>n.nodeType===3&&/vui chơi|mondoplay/i.test(n.textContent));for(const n of textNodes)n.textContent='MondoPlay';for(const e of existing.querySelectorAll('span,small'))if(/^(vui chơi|mondoplay)$/i.test(norm(e)))e.textContent='MondoPlay';existing.classList.add('mpboss90-entry');link.parentElement.hidden=true;}return;}const wrap=link.parentElement;nav.insertBefore(link,kids[2]);nav.classList.add('mpboss90-nav');wrap.hidden=true;return;}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();})();</script>
HTML;
 return mp96_rank_html(substr_replace($html,$code,strripos($html,'</body>'),0));
}
function mpboss90_game(){
 if(!defined('DONOTCACHEPAGE'))define('DONOTCACHEPAGE',true);nocache_headers();header('Content-Type: text/html; charset=UTF-8');header('X-Robots-Tag: noindex, nofollow');
 $home=esc_url(home_url('/'));$route=esc_url(home_url('/?mondoplay=1'));$account=esc_url(home_url('/tai-khoan/'));$shop=esc_url(home_url('/cua-hang/'));$orders=esc_url(home_url('/?mp=track'));$board=esc_url(home_url('/?mondo_boss_winners=1'));
 $state=[];if(function_exists('mpts_state')){try{$state=(array)mpts_state();}catch(Throwable $e){$state=[];}}
 $u=get_current_user_id();$avatar=$u&&function_exists('mpp_avatar')?mpp_avatar($u):'';$profile=$avatar?'<img src="'.esc_url($avatar).'" alt="">':'<span aria-hidden="true">◎</span>';
 $score='';if(isset($state['scores']['dog'],$state['scores']['cat']))$score='<div class="mp90-score"><div><small>TEAM CHÓ</small><b>'.esc_html((string)$state['scores']['dog']).'</b></div><strong>VS</strong><div><small>TEAM MÈO</small><b>'.esc_html((string)$state['scores']['cat']).'</b></div></div>';
 $html='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPlay · Boss Đại Chiến</title><style>'.file_get_contents(__DIR__.'/arena.css').'</style></head><body class="mp mp90-arena"><header class="mp90-head"><button type="button" id="mp95-menu" aria-expanded="false" aria-label="Mở danh mục">☰</button><a href="'.$home.'" class="mp90-brand">Mondo<span>Play</span></a><a href="'.$account.'" class="mp90-account">'.$profile.'<small>Trang cá nhân</small></a></header><main class="mp90-main"><section class="mp90-hero"><small>MONDOPLAY · ĐẤU TRƯỜNG TEAM CHÓ – TEAM MÈO</small><h1>Boss Đại Chiến</h1>'.$score.(mpqa_allowed()?'<p><a style="color:#fff;text-decoration:underline" href="'.esc_url(home_url('/?mondoplay=1&test=1')).'">Kiểm thử luật 14 ô (không phát quà thật) →</a></p>':'').'</section><div id="mp95-stage" aria-label="Bàn quay"></div><div id="mp90-fallback" role="status"><p>Đang kết nối đấu trường hiện tại…</p><a href="'.$home.'#mpts-root">Mở đấu trường gốc nếu chưa tải được</a></div><h2 id="mp90-compat-heading" hidden>Gợi ý cho bé</h2><section class="mp90-hall"><div><small>MONDOPLAY</small><h2>Sảnh vinh danh</h2><p>Kết quả trúng thưởng đã xác minh.</p></div><a href="'.$board.'">Xem công bố quà ›</a></section></main><nav class="mp90-nav" aria-label="Điều hướng MondoPet"><a href="'.$home.'">⌂<span>Trang chủ</span></a><a href="'.$shop.'">▣<span>Cửa hàng</span></a><a class="mp90-active" href="'.$route.'" aria-current="page">🎮<span>MondoPlay</span></a><a href="'.$orders.'">▤<span>Đơn hàng</span></a><a href="'.$account.'">◎<span>Tài khoản</span></a></nav><a href="'.$route.'" hidden>Trang chủ</a></body></html>';
 // Reuse the currently installed Team & Streak frontend and its own AJAX handlers, not a duplicate engine.
 if(function_exists('mpts_inject')){try{$candidate=mpts_inject($html,PHP_OUTPUT_HANDLER_FINAL);if(is_string($candidate)&&strpos($candidate,'mpts-assets')!==false)$html=$candidate;}catch(Throwable $e){}}
 $script=<<<'HTML'
<script>(function(){function ready(){const root=document.getElementById('mpts-root');if(!root||(!root.querySelector('button,a')&&!root.querySelector('.mptr-hub')))return false;document.getElementById('mp90-fallback').hidden=true;const score=document.querySelector('.mp90-score');if(score)score.hidden=true;return true;}if(ready())return;let n=0;const timer=setInterval(()=>{if(ready()||++n>30){clearInterval(timer);if(!ready()){const p=document.querySelector('#mp90-fallback p');if(p)p.textContent='Chưa tải được các chức năng đấu trường. Hãy dùng lối vào gốc bên dưới.';}}},300);})();</script>
HTML;
 if(strpos($html,'mpts-assets')===false)$html=str_replace('Đang kết nối đấu trường hiện tại…','Chưa kết nối được giao diện đấu trường. Dùng lối vào gốc bên dưới.',$html);
 // CSS follows the original assets so the new visual language is applied only inside this page.
 echo mp96_rank_html(substr_replace($html,'<style>'.file_get_contents(__DIR__.'/arena.css').'</style>'.$script.'<script>'.file_get_contents(__DIR__.'/wheel-inline.js').'</script>',strripos($html,'</body>'),0));
}

// Public board intentionally excludes all demo data. Manual publication is capability + nonce checked.
function mpboss80_public(){
 if(!defined('DONOTCACHEPAGE'))define('DONOTCACHEPAGE',true);nocache_headers();header('Content-Type: text/html; charset=UTF-8');
 $rows=get_option('mpboss80_verified_winners',[]);if(!is_array($rows))$rows=[];
 echo '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPlay · Sảnh vinh danh</title><style>body{margin:0;background:#eff5f4;font:16px system-ui;color:#263e40}main{max-width:650px;margin:auto;padding:20px}header{padding:24px;background:linear-gradient(135deg,#30234d,#68457f);border:2px solid #edcb75;color:#fff0bc;border-radius:22px;text-align:center}h1{margin:8px 0}article{background:#fff;margin:12px 0;padding:16px;border-radius:14px;border:1px solid #d4e2df}article.special{background:#fff2c6;border-color:#d4a94f}small{display:block;color:#52666b}a{display:inline-block;margin-top:16px;color:#27675f}</style></head><body><main><header><small style="color:inherit">MONDOPLAY · BOSS ĐẠI CHIẾN</small><h1>Sảnh vinh danh</h1><p>Kết quả trúng thưởng đã xác minh</p></header>';
 echo mp96_prize_markup();
 if(!$rows)echo '<article>Chưa có kết quả trúng thưởng được xác minh và công bố.</article>';
 foreach(array_reverse($rows) as $i=>$row){if($i===5)echo '<details><summary>Xem thêm kết quả trúng thưởng</summary>';$gift=($row['kind']??'')==='gift';echo '<article class="'.($gift?'special':'').'">'.($gift?'<strong>✦ JACKPOT · QUÀ ĐẶC BIỆT</strong>':'<strong>Voucher</strong>').'<h2>'.esc_html($row['name']??'').'</h2><p>'.esc_html($row['prize']??'').'</p><small>'.esc_html($row['team']??'').' · '.esc_html($row['date']??'').'</small></article>';}
 if(count($rows)>5)echo '</details>';
 echo '<p><small>Chỉ công bố tên hiển thị được phép công khai; không đăng thông tin liên hệ.</small></p><a href="'.esc_url(home_url('/')).'">← MondoPet</a></main></body></html>';
}
add_action('admin_menu',function(){add_management_page('Sảnh vinh danh','MondoPlay · Công bố quà','manage_options','mpboss80-winners','mpboss80_admin');});
function mpboss80_admin(){
 if(!current_user_can('manage_options'))return;
 $rows=get_option('mpboss80_verified_winners',[]);if(!is_array($rows))$rows=[];
 if($_SERVER['REQUEST_METHOD']==='POST'&&isset($_POST['mpboss80_publish'])){check_admin_referer('mpboss80_publish');$name=sanitize_text_field(wp_unslash($_POST['name']??''));$prize=sanitize_text_field(wp_unslash($_POST['prize']??''));$kind=sanitize_key($_POST['kind']??'');$team=sanitize_text_field(wp_unslash($_POST['team']??''));$ref=sanitize_text_field(wp_unslash($_POST['reference']??''));if($name&&$prize&&$ref&&in_array($kind,['gift','coupon'],true)&&isset($_POST['confirmed'])){if(!in_array($ref,array_column($rows,'reference'),true)){$rows[]=['name'=>$name,'prize'=>$prize,'kind'=>$kind,'team'=>$team,'reference'=>$ref,'date'=>wp_date('d/m/Y H:i')];update_option('mpboss80_verified_winners',$rows,false);echo '<div class="notice notice-success"><p>Đã công bố bản ghi xác minh.</p></div>';}else echo '<div class="notice notice-error"><p>Mã đối soát đã tồn tại.</p></div>';}else echo '<div class="notice notice-error"><p>Thiếu thông tin xác minh hoặc sự đồng ý công bố.</p></div>';}
 echo '<div class="wrap"><h1>Sảnh vinh danh · công bố kết quả thật</h1><p>Chỉ nhập kết quả thật đã kiểm chứng. Không kết nối tự động với vòng quay thử và không phát thưởng từ biểu mẫu này.</p><p><a href="'.esc_url(home_url('/?mondo_boss_winners=1')).'">Mở bảng công khai</a></p><form method="post">';wp_nonce_field('mpboss80_publish');echo '<p><label>Tên hiển thị <input name="name" required maxlength="100"></label></p><p><label>Team <select name="team"><option>Team Chó</option><option>Team Mèo</option></select></label></p><p><label>Loại <select name="kind"><option value="gift">Quà đặc biệt</option><option value="coupon">Voucher</option></select></label></p><p><label>Quà thực tế / biến thể <input name="prize" required maxlength="200"></label></p><p><label>Mã đối soát nội bộ (không công khai) <input name="reference" required maxlength="100"></label></p><p><label><input type="checkbox" name="confirmed" required> Đã xác minh trúng thưởng thật và được phép công bố tên hiển thị.</label></p><button class="button button-primary" name="mpboss80_publish" value="1">Công bố</button></form><p>Số bản ghi: '.count($rows).'</p></div>';
}

// Coming Soon display only; never change registration handlers or eligibility.
function mpboss83_soon($html){
 if(!preg_match('~<title[^>]*>[^<]*MondoPet\s*•\s*Sắp ra mắt[^<]*</title>~iu',$html)||strpos($html,'mpboss91-soon-style')!==false)return $html;
 $style=<<<'HTML'
<style id="mpboss91-soon-style">
.mpboss83-account,.mpboss83-top,.mpboss82-fallback,.mpboss90-entry-wrap{display:none!important}
.launch .mpboss91-theme{width:max-content!important;max-width:calc(100% - 24px)!important;min-height:0!important;margin:0 auto 6px!important;padding:4px 8px!important;gap:8px!important;border-radius:14px!important;box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:center!important;}
.launch .mpboss91-theme button,.launch .mpboss91-theme [role="switch"],.launch .mpboss91-theme label:has(input[type=checkbox]){min-width:44px!important;max-width:92px!important;min-height:30px!important;max-height:44px!important;flex-shrink:0!important;}
.launch .mpboss91-theme .mpboss91-theme-sub{display:none!important}
.launch .mpboss91-theme .mpboss91-theme-title{font-size:12px!important;line-height:1.2!important;white-space:nowrap!important;}
.launch .mpboss91-register{font-weight:800!important;text-transform:none!important;letter-spacing:0!important;min-height:44px!important;}
@media(max-width:720px){.mp-lucian .launch header{padding:8px 0!important;min-height:0!important}.mp-lucian .launch header .logo{width:92px!important;height:auto!important;max-height:54px!important}.mp-lucian .launch header .logo img{max-height:54px!important;object-fit:contain!important}.mp-lucian .launch .u419{padding:8px 12px 12px!important}.mp-lucian .launch .u419 h1{font-size:clamp(31px,8.7vw,44px)!important;line-height:1.04!important;margin:10px auto 6px!important}.mp-lucian .launch .u419 p{font-size:13px!important;line-height:1.35!important;margin:5px auto 10px!important}.mp-lucian .launch .u252{width:min(235px,90%)!important}.mp-lucian .launch .u252 summary{height:30px!important;font-size:12px!important}.mp-lucian .launch .actions{gap:8px!important;margin:8px auto!important}.mp-lucian .launch .actions a{font-size:13px!important;min-height:40px!important;height:auto!important;padding:7px 13px!important}.mp-lucian .launch .duo{margin:8px auto!important;width:92%!important}.mp-lucian .launch .duo .pair{gap:8px!important;margin:0!important}.mp-lucian .launch .duo .poster{border-radius:16px!important;aspect-ratio:2.05!important}.mp-lucian .launch .duo .poster h2{margin:2cqw 0!important}.mp-lucian .launch .close{margin:12px auto 6px!important}}
</style>
<script id="mpboss91-soon-js">(function(){'use strict';function norm(s){return (s||'').normalize('NFC').replace(/\s+/g,' ').trim();}function texts(el){var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);var n,a=[];while(n=w.nextNode())a.push(n);return a;}function run(){var launch=document.querySelector('main.launch');if(!launch)return;for(var el of launch.querySelectorAll('a,button,summary')){if(el.closest('#mpts-root,dialog,[role="dialog"]'))continue;var t=norm(el.textContent);if(/vòng quay\s*&\s*cuộc đua/iu.test(t)){for(var n of texts(el)){if(/vòng quay\s*&\s*cuộc đua/iu.test(n.nodeValue)){n.nodeValue=n.nodeValue.replace(/vòng quay\s*&\s*cuộc đua/iu,'Đăng ký sớm');}}el.classList.add('mpboss91-register');if(el.hasAttribute('aria-label'))el.setAttribute('aria-label','Đăng ký sớm');if(el.hasAttribute('title'))el.setAttribute('title','Đăng ký sớm');}}for(var e of launch.querySelectorAll('span,strong,b,p,div,label,small')){if(e.children.length||!/^giao diện ngày\s*\/\s*đêm$/iu.test(norm(e.textContent)))continue;var q=e.parentElement;for(var i=0;q&&q!==launch&&i<4;i++,q=q.parentElement){if(q.querySelector('button,[role="switch"],input[type="checkbox"],label')&&norm(q.textContent).length<150){q.classList.add('mpboss91-theme');e.classList.add('mpboss91-theme-title');e.textContent='Ngày / Đêm';for(var sub of q.querySelectorAll('span,small,p,div'))if(!sub.children.length&&/^đổi màu mondopet$/iu.test(norm(sub.textContent)))sub.classList.add('mpboss91-theme-sub');break;}}}}function start(){run();var obs=new MutationObserver(run);obs.observe(document.body,{childList:true,subtree:true});setTimeout(function(){obs.disconnect();},4500);}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();})();</script>
HTML;
 // Rename only the existing visible registration entry; do not touch href, form, redirects or click handlers.
 $html=preg_replace_callback('~<(a|button)\b[^>]*>.*?</\1\s*>~isu',function($m){if(!preg_match('~Vòng quay\s*(?:&amp;|&)\s*cuộc đua~iu',strip_tags($m[0])))return $m[0];return preg_replace('~Vòng quay\s*(?:&amp;|&)\s*cuộc đua~iu','Đăng ký sớm',$m[0]);},$html);
 return substr_replace($html,$style,strripos($html,'</body>'),0);
}
