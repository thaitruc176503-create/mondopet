<?php
defined('ABSPATH') || exit;
require_once __DIR__.'/legacy-read.php';
add_action('wp_ajax_mp2_wheel_test',function(){
    if(!current_user_can('manage_options')) wp_send_json_error('Forbidden',403);
    check_ajax_referer('mp2_wheel_test','nonce');
    $rules=require __DIR__.'/legacy-rules-baseline.php';
    wp_send_json_success(MondoPlay_V2_Wheel::draw($rules['outcomes']));
});
// Private preview only. No legacy HTML/CSS/JS and no game mutation.
add_action('template_redirect',function(){
    if (($_GET['mondoplay_v2_preview']??'')!=='1') return;
    if (!current_user_can('manage_options')) { status_header(403); exit; }
    nocache_headers();
    header('X-Robots-Tag: noindex, nofollow');
    $state=null;
    try { $state=MondoPlay_V2_Legacy::current(); } catch (Throwable $e) {}
    $asset=plugins_url('../assets/',__FILE__);
    ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPlay 2.0 — Kiểm tra riêng</title><link rel="stylesheet" href="<?php echo esc_url($asset.'game.css?v=3');?>"><link rel="stylesheet" href="<?php echo esc_url($asset.'wheel.css?v=3');?>"></head><body>
    <main class="mp2-shell">
    <header class="mp2-top"><a href="<?php echo esc_url(home_url('/'));?>">‹ MondoPet</a><b>Mondo<span>Play</span></b><button type="button" class="mp2-open" aria-haspopup="dialog" aria-controls="mp2-drawer" aria-expanded="false"><span aria-hidden="true">☰</span> Menu</button></header>
    <section class="mp2-arena" aria-label="Đấu điểm hai đội">
      <div class="mp2-beam"></div>
      <div class="mp2-character"><div class="mp2-art"><svg viewBox="0 0 160 112" role="img" aria-label="Laiky Samoyed"><path d="M23 72Q-1 49 17 39Q31 46 36 65" fill="#fff" stroke="#a9c5c5" stroke-width="2"/><ellipse cx="79" cy="97" rx="52" ry="8" fill="#235d5330"/><path d="M35 76Q30 51 40 36L37 13Q39 3 48 12L65 29Q80 24 94 29L111 12Q120 5 122 17L120 36Q139 54 125 79L111 88Q103 105 88 97L80 92Q72 105 58 96L48 87Z" fill="#fffef5" stroke="#adc9c8" stroke-width="2.5"/><path d="M43 16L57 31L44 35ZM115 16L103 31L117 35Z" fill="#e8b4b1"/><ellipse cx="59" cy="53" rx="5" ry="7" fill="#253a43"/><ellipse cx="100" cy="53" rx="5" ry="7" fill="#253a43"/><ellipse cx="79" cy="69" rx="18" ry="12" fill="#eef2eb"/><path d="M72 64Q79 58 86 64Q85 70 79 72Q73 70 72 64" fill="#34464c"/><path d="M66 75Q79 91 93 75" fill="#713f4a"/><path d="M75 80Q81 77 86 81L83 88Q78 90 75 85" fill="#f49e9d"/><path d="M48 83L80 91L112 82L103 99L80 105L58 98Z" fill="#4eaa84"/><path d="M80 91L85 98L80 102L75 98Z" fill="#f9d276"/></svg></div><strong>Laiky</strong><span>Team Chó</span><b><?php echo $state?esc_html(number_format_i18n($state['scores']['dog'])):'—';?></b></div>
      <div class="mp2-versus" aria-hidden="true">VS</div><span class="mp2-reaction" aria-live="polite"></span>
      <div class="mp2-character mp2-cat"><div class="mp2-art"><svg viewBox="0 0 160 112" role="img" aria-label="Mơ mèo Anh golden shaded"><path d="M118 79Q153 76 144 50Q137 42 133 54" stroke="#9a724b" stroke-width="13" fill="none" stroke-linecap="round"/><ellipse cx="80" cy="99" rx="53" ry="7" fill="#234d6b30"/><path d="M31 52L34 16Q35 9 43 15L63 30Q80 25 98 30L119 15Q126 11 128 20L129 52Q143 80 115 91L104 100L89 94L76 100L61 93Q32 89 29 69Z" fill="#dcb079" stroke="#956e48" stroke-width="2.5"/><path d="M41 20L55 32L39 39ZM119 20L105 32L123 39Z" fill="#b98175"/><path d="M66 28L74 45M81 27L81 42M96 29L89 44" stroke="#96704c" stroke-width="3" stroke-linecap="round"/><path d="M40 73Q43 56 63 60L80 66L100 60Q120 56 122 73Q115 90 80 88Q46 88 40 73" fill="#f7e5bf"/><ellipse cx="58" cy="53" rx="9" ry="7" fill="#8dba84" stroke="#624f3e" stroke-width="2"/><ellipse cx="103" cy="53" rx="9" ry="7" fill="#8dba84" stroke="#624f3e" stroke-width="2"/><ellipse cx="58" cy="53" rx="3" ry="6" fill="#223a35"/><ellipse cx="103" cy="53" rx="3" ry="6" fill="#223a35"/><path d="M74 66Q80 62 86 66L80 72Z" fill="#ad7067"/><path d="M80 72Q74 79 68 74M80 72Q87 79 93 74M41 68L22 64M41 75L21 77M119 68L138 64M119 75L140 77" fill="none" stroke="#826447" stroke-width="1.5" stroke-linecap="round"/><path d="M52 86L80 94L109 85L101 99L80 105L60 99Z" fill="#6c98d7"/><circle cx="80" cy="98" r="4" fill="#ffd77a"/></svg></div><strong>Mơ</strong><span>Team Mèo</span><b><?php echo $state?esc_html(number_format_i18n($state['scores']['cat'])):'—';?></b></div>
    </section>
    <div class="mp2-track" role="img" aria-label="Tỷ lệ điểm đội"><?php if($state&&array_sum($state['scores'])>0):?><i style="width:<?php echo esc_attr(100*$state['scores']['dog']/array_sum($state['scores']));?>%"></i><?php endif;?></div>
    <section class="mp2-panel">
      <?php $wheel_rules=require __DIR__.'/legacy-rules-baseline.php'; ?>
      <div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc" aria-label="Vòng quay 14 ô"><?php foreach($wheel_rules['outcomes'] as $i=>$slot):?><div class="mp2-wheel-slot" data-id="<?php echo esc_attr($slot['id']);?>" style="--angle:<?php echo esc_attr($i*360/14);?>deg"><span><?php echo esc_html(MondoPlay_V2_Wheel::LABELS[$slot['id']]);?></span></div><?php endforeach;?></div><div class="mp2-wheel-hub">MONDO</div></div><p class="mp2-wheel-result" aria-live="polite">Vòng quay kiểm tra</p>
      <div class="mp2-info"><span>Chuỗi lửa <b><?php echo isset($state['streak'])?esc_html($state['streak']):'—';?></b></span><span>Lượt quay <b><?php echo isset($state['remaining'])?esc_html($state['remaining']):'—';?></b></span></div>
      <button class="mp2-spin" disabled>QUAY NGAY</button><button class="mp2-motion-test" type="button" data-url="<?php echo esc_url(admin_url('admin-ajax.php'));?>" data-nonce="<?php echo esc_attr(wp_create_nonce('mp2_wheel_test'));?>">Quay thử theo tỷ lệ (không thưởng)</button>
      <p class="mp2-note">Chưa mở chơi thật. Đang đối chiếu dữ liệu và luật thưởng.</p>
    </section>
    <dialog id="mp2-drawer" class="mp2-drawer" aria-labelledby="mp2-drawer-title"><div class="mp2-drawer-head"><button type="button" class="mp2-back" hidden aria-label="Về danh mục">‹</button><h2 id="mp2-drawer-title">Danh mục</h2><button type="button" class="mp2-close" aria-label="Đóng, về game">×</button></div>
      <nav class="mp2-drawer-menu" aria-label="Danh mục trò chơi"><?php foreach(['BXH','Kho quà','Voucher','Luật chơi'] as $i=>$label):?><button type="button" data-view="<?php echo $i;?>"><?php echo esc_html($label);?><span aria-hidden="true">›</span></button><?php endforeach;?></nav>
      <section data-view-panel="0" hidden><h3>Điểm hai đội hiện tại</h3><p>Team Chó: <?php echo $state?esc_html(number_format_i18n($state['scores']['dog'])):'—';?></p><p>Team Mèo: <?php echo $state?esc_html(number_format_i18n($state['scores']['cat'])):'—';?></p><p>Chưa kết nối bảng xếp hạng cá nhân và giải thưởng công khai.</p></section>
      <section data-view-panel="1" hidden><p>Kho quà chưa kết nối. Quà cũ vẫn giữ ở hệ thống hiện tại.</p></section>
      <section data-view-panel="2" hidden><p>Voucher chưa kết nối. Không thay đổi mã hoặc trạng thái đã sử dụng.</p></section>
      <section data-view-panel="3" hidden><p>14 ô thưởng. Máy chủ chọn kết quả theo tỷ lệ đã duyệt, vòng quay dừng theo kết quả đó.</p><table><thead><tr><th>Phần thưởng</th><th>Tỷ lệ</th></tr></thead><tbody><?php foreach($wheel_rules['outcomes'] as $slot):?><tr><td><?php echo esc_html(MondoPlay_V2_Wheel::LABELS[$slot['id']]);?></td><td><?php echo esc_html(rtrim(rtrim(number_format($slot['weight']/10000,3,'.',''),'0'),'.'));?>%</td></tr><?php endforeach;?></tbody></table><p>Đăng ký sớm: +50 lượt theo điều kiện xác minh. Bản kiểm tra chưa phát thưởng thật.</p></section>
      <button type="button" class="mp2-return">Về vòng quay</button></dialog>
    <p class="mp2-note"><?php echo $state?'Điểm đội đọc từ hệ thống hiện tại. Không phát thưởng.':'Chưa đọc được dữ liệu gốc. Không dùng số liệu giả.';?> Hình linh vật SVG mới, chưa phải bộ đồ họa hoàn chỉnh.</p>
    </main><script src="<?php echo esc_url($asset.'game.js?v=3');?>"></script><script src="<?php echo esc_url($asset.'wheel.js?v=3');?>"></script></body></html><?php exit;
},-100000);
