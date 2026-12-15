<?php
require_once __DIR__.'/../includes/round.php';
$p=['team'=>'dog','points'=>90,'spins'=>2];
$t=['dog'=>['points'=>120,'shields'=>0],'cat'=>['points'=>5,'shields'=>0]];
function expect($condition,$message) { if (!$condition) throw new RuntimeException($message); }
function runslot($p,$t,$type,$amount) {
    return MondoPlay_V2_Round::play($p,$t,[['id'=>'test','type'=>$type,'amount'=>$amount,'weight'=>1]],fn()=>1);
}
$r=runslot($p,$t,'steal',10);
expect($r['teams']['dog']['points']===125 && $r['teams']['cat']['points']===0 && $r['player']['points']===90 && $r['player']['spins']===1,'bounded steal');
$t['cat']['shields']=1;
$r=runslot($p,$t,'attack',10);
expect($r['result']['blocked'] && $r['teams']['cat']['points']===5 && $r['teams']['cat']['shields']===0,'shield blocks');
$r=runslot($p,$t,'points',10);
expect($r['player']['points']===100 && $r['teams']['dog']['points']===130,'point award');
$r=runslot($p,$t,'extra_spin',3);
expect($r['player']['spins']===4,'extra spin');
$p['spins']=0;
try { runslot($p,$t,'points',10); throw new LogicException('Expected no-spins error'); } catch (DomainException $e) {}
echo "Round rules passed\n";
