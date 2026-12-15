<?php
// CLI-only exhaustive selection test; no WordPress or customer data.
if(PHP_SAPI!=='cli')exit;
require __DIR__.'/../includes/wheel.php';
$rules=require __DIR__.'/../includes/legacy-rules-baseline.php';
$expected=array_column($rules['outcomes'],'weight','id');
$actual=array_fill_keys(array_keys($expected),0);
for($n=1;$n<=1000000;$n++){
 $result=MondoPlay_V2_Wheel::draw($rules['outcomes'],static fn($a,$b)=>$n);
 $actual[$result['id']]++;
}
if($actual!==$expected)throw new RuntimeException('Odds mismatch');
foreach($actual as $id=>$count)echo "$id: $count\n";
echo 'PASS 1,000,000 deterministic draws; 14 outcomes exactly matched'.PHP_EOL;
