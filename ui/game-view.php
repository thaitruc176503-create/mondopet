<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MondoPet Story · 0.7.1</title>
<link rel="stylesheet" href="<?php echo esc_url(plugins_url('game.css',__FILE__).'?v=071'); ?>">
</head><body>
<main class="app" id="app">
<header class="header"><div class="brand"><div><small>MONDOPET STORY</small><strong>Tiệm nhỏ, nợ to!</strong></div><button id="mainMenu" aria-label="Màn hình chính">☰</button><button id="chapterBtn" data-panel="story">Chương</button><button id="mute" aria-label="Âm thanh">♫</button><a href="<?php echo esc_url(home_url('/?mondoplay=1')); ?>">Đại Chiến</a></div><div class="hud" id="hud"></div></header>
<section class="world" id="world" aria-label="Sân chơi MondoPet">
 <div class="stage" id="stage" aria-label="Sân chơi 4:3">
  <div class="layer background" id="backgroundLayer"><img id="shopBackground" width="320" height="240" alt="" draggable="false"></div>
  <div class="layer entities" id="entityLayer"></div>
  <div class="layer overlay-ui" id="uiLayer"><div class="order-bubble" id="orderBubble" hidden></div><div id="stageSpeech" class="stage-speech" hidden></div><img id="ovenSmoke" class="oven-smoke" alt="" hidden><div id="ovenMeter" class="oven-meter" hidden><div class="oven-track"><div id="ovenFill"></div></div><b id="ovenTime"></b></div></div>
 </div><div id="assetNotice" class="asset-notice" role="status" hidden>Thiếu ảnh PNG. Kiểm tra thư mục assets.</div>
</section>
<div class="say" id="say" aria-live="polite"></div>
<section class="play" id="game" aria-label="Quản lý và bán hàng"></section>
<div class="overlay" id="overlay" hidden><section class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle"><header class="modalhead"><b id="mtitle"></b><button id="mclose" aria-label="Đóng">×</button></header><div class="modalbody" id="mbody"></div></section></div>
<section class="title-screen" id="titleScreen" role="dialog" aria-label="Màn hình mở đầu MondoPet"><img id="titleBackdrop" alt="" draggable="false"><div class="title-content"><small>MONDOPET STORY</small><h1>Tiệm nhỏ,<br>nợ to!</h1><p id="titleStatus"></p><div id="titleActions"></div></div></section>
<section class="cutscene" id="cutscene" role="dialog" aria-modal="true" aria-labelledby="sceneTitle" hidden>
 <header class="scene-head"><b id="sceneTitle"></b><span id="sceneCounter"></span></header>
 <div class="scene-settings"><button id="sceneSound" data-scene="sound">Âm thanh: Bật</button><button id="sceneShake" data-scene="shake">Rung: Bật</button></div>
 <div class="scene-frame" id="sceneFrame"><div class="scene-portrait-wrap"><img id="scenePortrait" width="64" height="64" alt="" hidden></div>
 <div class="scene-dialogue"><b id="sceneWho"></b><p id="sceneText" aria-live="polite"></p><div id="sceneControls" class="scene-controls"></div></div></div>
</section>
</main>
<script>window.MPSTORY_BOOT=<?php echo $data; ?>;</script>
<script src="<?php echo esc_url(plugins_url('game.js',__FILE__).'?v=071'); ?>"></script>
</body></html>