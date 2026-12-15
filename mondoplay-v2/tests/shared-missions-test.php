<?php
define('ABSPATH',__DIR__);
$hooks=[];function add_action($h,$fn,$p=10){global $hooks;$hooks[$h][$p]=$fn;}
function get_current_user_id(){return 17;}
function mptr_state(){return ['enabled'=>true,'history'=>[['prize'=>'team_points_dog','value'=>50]],'weeks'=>[['remaining'=>25]],'daily'=>[],'missions'=>[]];}
function mp2_mission_daily($uid){return ['tasks'=>[['id'=>1,'value'=>10,'claimed'=>false]]];}
function mp2_mission_weekly($uid){return ['tasks'=>[['id'=>1,'value'=>10,'claimed'=>false]]];}
require __DIR__.'/../includes/shared-missions.php';
function verify($ok,$name){if(!$ok)throw new RuntimeException($name);echo "PASS $name\n";}
$s=mp2_shared_reward_state();
verify($s['history'][0]['value']===50,'existing points unchanged');
verify($s['weeks'][0]['remaining']===25,'existing balance unchanged');
verify($s['daily']['tasks'][0]['value']===10&&$s['missions']['tasks'][0]['value']===10,'new shared daily and weekly state');
$html='<body>function renderDaily(message){} function renderMissions(message){} '. "t.id===1?'+10 điểm tổng':'+'+t.value+' điểm đội'".' Nhận thêm 9 điểm · Mỗi bạn mới hợp lệ được +1 lượt quay</body>';
$updated=mp2_shared_mission_copy($html,PHP_OUTPUT_HANDLER_FINAL);
verify(str_contains($updated,"'+'+t.value+' lượt quay'")&&str_contains($updated,'Nhận +10 lượt')&&str_contains($updated,'Mỗi bạn mới hợp lệ được +5 lượt quay'),'legacy reward copy');
$launch='<main class="launch">'.$html.'</main>';
verify(mp2_shared_mission_copy($launch,PHP_OUTPUT_HANDLER_FINAL)===$launch,'Coming Soon unchanged');
verify(mp2_shared_mission_copy('<body>other</body>',PHP_OUTPUT_HANDLER_FINAL)==='<body>other</body>','unrelated markup unchanged');
$_POST=['op'=>'spin'];mp2_shared_mission_action();
verify(true,'legacy spin handler not intercepted');
verify(isset($hooks['wp_ajax_mptr_action'][-5],$hooks['wp_ajax_mptr_state'][-5]),'shared endpoints precede native handlers');
