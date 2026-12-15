<?php
// CLI only. Pass path to the privately exported legacy rewards.php as argument.
if(PHP_SAPI!=='cli')exit;
if(!isset($argv[1])||!is_file($argv[1]))throw new RuntimeException('Supply legacy rewards.php path');
define('ABSPATH','/isolated/');
function add_action(...$args){}
function add_filter(...$args){}
require __DIR__.'/../includes/score-query.php';
require $argv[1];
class FakeDB {
 public $prefix='wp_test_';public $seen='';
 public function prepare($sql,...$args){foreach($args as $a)$sql=preg_replace('/%s/',"'".$a."'", $sql,1);return $sql;}
 public function get_results($sql){$this->seen=$sql;return [(object)['prize'=>'team_points_dog','n'=>12],(object)['prize'=>'team_points_cat','n'=>-5]];}
}
$wpdb=new FakeDB();
function check($cond,$label){if(!$cond)throw new RuntimeException($label);echo "PASS $label\n";}
$r=mptr_race_bonus('2026-12-14');$original=$wpdb->seen;
$rewritten=mp2_rewrite_score_sql($original,mptr_table());
check($rewritten!==$original,'exact original legacy score query is rewritten');
check(str_contains($rewritten,"-CAST(value AS SIGNED)"),'signed debit');
check(str_contains($rewritten,"created_at >= '2026-12-13 17:00:00'"),'Vietnam week start retained');
check(str_contains($rewritten,"created_at < '2026-12-20 17:00:00'"),'Vietnam week end retained');
check(mp2_rewrite_score_sql($rewritten,mptr_table())===$rewritten,'idempotence');
foreach(['SELECT option_value FROM wp_options','START TRANSACTION','COMMIT','SELECT * FROM wp_test_mpts_rewards','SELECT prize,SUM(value) n FROM other_table',str_replace("kind='daily'","kind='other'",$original)] as $q)check(mp2_rewrite_score_sql($q,mptr_table())===$q,'unrelated query unchanged');
check($r===['dog'=>12,'cat'=>-5],'legacy return shape accepts signed scores');
