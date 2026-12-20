<?php
// Baseline from Boss Đại Chiến 0.9.9, adjusted per owner requests; residual assigned to 5K and confirmed by owner.
// Weights in millionths; not evidence of live Seller Center overrides.
// Do not activate until voucher/gift fulfillment and eligibility are implemented.
return [
 'version'=>'owner-14-r101',
 'owner_approved_odds'=>true,
 'approved_for_live'=>false,
 'welcome_signup'=>50,
 'outcomes'=>[
 ['id'=>'p10','type'=>'points','amount'=>10,'weight'=>105000],
 ['id'=>'p25','type'=>'points','amount'=>25,'weight'=>54000],
 ['id'=>'p50','type'=>'points','amount'=>50,'weight'=>70000],
 ['id'=>'p100','type'=>'points','amount'=>100,'weight'=>20000],
 ['id'=>'e2','type'=>'extra_spin','amount'=>2,'weight'=>197450],
 ['id'=>'e3','type'=>'extra_spin','amount'=>3,'weight'=>70000],
 ['id'=>'e5','type'=>'extra_spin','amount'=>5,'weight'=>20000],
 ['id'=>'a20','type'=>'attack','amount'=>20,'weight'=>170000],
 ['id'=>'a50','type'=>'attack','amount'=>50,'weight'=>150000],
 ['id'=>'s20','type'=>'steal','amount'=>20,'weight'=>91000],
 ['id'=>'shield','type'=>'shield','amount'=>1,'weight'=>50000],
 ['id'=>'v5','type'=>'voucher','amount'=>5000,'weight'=>2380],
 ['id'=>'v20','type'=>'voucher','amount'=>20000,'weight'=>100],
 ['id'=>'gift','type'=>'gift','amount'=>0,'weight'=>70],
 ],
 'legacy_limits'=>['weekly_gift_cap'=>7,'shield_cap'=>5,'budget'=>1000000],
];

