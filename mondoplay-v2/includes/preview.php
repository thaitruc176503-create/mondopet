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
    ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPlay 2.0 — Kiểm tra riêng</title><link rel="stylesheet" href="<?php echo esc_url($asset.'game.css');?>"><link rel="stylesheet" href="<?php echo esc_url($asset.'wheel.css?v=1');?>"></head><body>
    <main class="mp2-shell">
    <header class="mp2-top"><a href="<?php echo esc_url(home_url('/'));?>">‹ MondoPet</a><b>Mondo<span>Play</span></b><small>Kiểm tra riêng</small></header>
    <section class="mp2-arena" aria-label="Đấu điểm hai đội">
      <div class="mp2-beam"></div>
      <div class="mp2-character"><div class="mp2-art" aria-label="Vị trí ảnh Laiky"></div><strong>Laiky</strong><span>Team Chó</span><b><?php echo $state?esc_html(number_format_i18n($state['scores']['dog'])):'—';?></b></div>
      <div class="mp2-versus">VS</div>
      <div class="mp2-character mp2-cat"><div class="mp2-art" aria-label="Vị trí ảnh Mơ"></div><strong>Mơ</strong><span>Team Mèo</span><b><?php echo $state?esc_html(number_format_i18n($state['scores']['cat'])):'—';?></b></div>
    </section>
    <div class="mp2-track" role="img" aria-label="Tỷ lệ điểm đội"><?php if($state&&array_sum($state['scores'])>0):?><i style="width:<?php echo esc_attr(100*$state['scores']['dog']/array_sum($state['scores']));?>%"></i><?php endif;?></div>
    <nav class="mp2-menu" aria-label="Danh mục trò chơi">
    <?php foreach(['Quay','BXH','Kho quà','Voucher','Luật chơi'] as $i=>$label):?><button type="button" data-tab="<?php echo $i;?>" aria-selected="<?php echo $i===0?'true':'false';?>"><span class="mp2-icon-slot" aria-hidden="true"></span><?php echo esc_html($label);?></button><?php endforeach;?>
    </nav>
    <section class="mp2-panel" data-panel="0">
      <?php $wheel_rules=require __DIR__.'/legacy-rules-baseline.php'; ?>
      <div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc" aria-label="Vòng quay 14 ô"><?php foreach($wheel_rules['outcomes'] as $i=>$slot):?><div class="mp2-wheel-slot" data-id="<?php echo esc_attr($slot['id']);?>" style="--angle:<?php echo esc_attr($i*360/14);?>deg"><span><?php echo esc_html(MondoPlay_V2_Wheel::LABELS[$slot['id']]);?></span></div><?php endforeach;?></div><div class="mp2-wheel-hub">MONDO</div></div><p class="mp2-wheel-result" aria-live="polite">Vòng quay kiểm tra</p>
      <div class="mp2-info"><span>Chuỗi lửa <b><?php echo isset($state['streak'])?esc_html($state['streak']):'—';?></b></span><span>Lượt quay <b><?php echo isset($state['remaining'])?esc_html($state['remaining']):'—';?></b></span></div>
      <button class="mp2-spin" disabled>QUAY NGAY</button><button class="mp2-motion-test" type="button" data-url="<?php echo esc_url(admin_url('admin-ajax.php'));?>" data-nonce="<?php echo esc_attr(wp_create_nonce('mp2_wheel_test'));?>">Quay thử theo tỷ lệ (không thưởng)</button>
      <p class="mp2-note">Chưa mở chơi thật. Đang đối chiếu dữ liệu và luật thưởng.</p>
    </section>
    <?php foreach(['BXH','Kho quà','Voucher','Luật chơi'] as $i=>$label):?><section class="mp2-panel" data-panel="<?php echo $i+1;?>" hidden><h2><?php echo esc_html($label);?></h2><p class="mp2-note">Chưa kết nối chức năng này.</p></section><?php endforeach;?>
    <p class="mp2-note"><?php echo $state?'Điểm đội đọc từ hệ thống hiện tại. Không phát thưởng.':'Chưa đọc được dữ liệu gốc. Không dùng số liệu giả.';?> Hình minh họa và icon AI chưa được gắn.</p>
    </main><script src="<?php echo esc_url($asset.'game.js');?>"></script><script src="<?php echo esc_url($asset.'wheel.js?v=1');?>"></script></body></html><?php exit;
},-100000);
