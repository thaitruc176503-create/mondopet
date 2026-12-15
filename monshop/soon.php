<?php defined('ABSPATH')||exit;?><!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MondoPet • Sắp ra mắt</title><link rel="stylesheet" href="<?=mp_asset('style.css')?>"><link rel="stylesheet" href="<?=mp_asset('lucian.css').'?v=1.3.14'?>"><script defer src="<?=mp_asset('lucian.js').'?v=1.3.14'?>"></script></head>
<body class="mp mp-lucian"><main class="launch u216">
<div class="u226" aria-hidden="true"><canvas class="u226-cv"></canvas></div>
<header class="row shell entrance"><div class="logo"><img alt="Mondo PANI" src="<?=mp_asset('logo.webp')?>"></div><a class="staff" href="<?=esc_url(wp_login_url(home_url('/?mp=seller')))?>">Đăng nhập nhân viên</a></header>
<section class="u419">
<details class="u252 entrance" style="--d:180"><summary><i></i><span class="roll"><span>Sắp ra mắt</span></span><b aria-hidden="true">⌄</b></summary>
<div class="news"><strong>MondoPet đang chuẩn bị mở cửa</strong><p>Shop chưa nhận đơn. Khi mở bán, bạn có thể chọn thanh toán lúc nhận hàng và được miễn phí giao hàng toàn quốc.</p></div></details>
<h1><?php foreach(['Laiky','&','Mơ','sắp','mở','cửa!'] as $k=>$word){if($k===3)echo '<br>';echo '<span class="word"><span style="--i:'.$k.'">'.$word.'</span></span> ';}?></h1>
<p class="entrance" style="--d:620">Đồ ăn ngon, đồ dùng xinh cho chó mèo.</p>
<div class="actions entrance" style="--d:760"><a href="#laiky">Gặp Laiky <span>↓</span></a><a href="#mo">Gặp Mơ <span>↓</span></a></div>
</section>
<div class="shell duo"><div class="pair entrance" style="--d:900"><?php mp_posters(false);?></div></div>
<p class="close">Hẹn gặp bạn tại MondoPet</p>
</main></body></html>
