<?php
require __DIR__.'/../includes/score-query.php';
function check($ok,$name){if(!$ok)throw new RuntimeException($name);echo "PASS $name\n";}
$table='wp_test_mpts_rewards';
$sql="SELECT prize,SUM(value) n FROM $table WHERE status='issued' AND prize IN ('team_points_dog','team_points_cat') AND ((kind IN ('spin','mission') AND created_at >= '2026-12-13 17:00:00' AND created_at < '2026-12-20 17:00:00') OR (kind='daily' AND week='2026-12-14')) GROUP BY prize";
$r=mp2_rewrite_score_sql($sql,$table);
check($r!==$sql,'debit-aware original score query');
check(str_contains($r,'-CAST(value AS SIGNED)'),'signed debit');
check(str_contains($r,"created_at >= '2026-12-13 17:00:00' AND created_at < '2026-12-20 17:00:00'"),'exact weekly boundaries');
check(mp2_rewrite_score_sql($r,$table)===$r,'idempotent filter');
foreach(['SELECT option_value FROM wp_options','START TRANSACTION','COMMIT','ROLLBACK','SELECT * FROM '.$table,str_replace("kind='daily'","kind='other'",$sql)] as $unrelated)check(mp2_rewrite_score_sql($unrelated,$table)===$unrelated,'unrelated SQL unchanged');
