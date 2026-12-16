<?php
defined('ABSPATH') || exit;
function mpstory_upgrades($s){$u=$s['upgrades']??[];return ['seats'=>max(0,min(4,(int)($u['seats']??0))),'oven'=>max(0,min(5,(int)($u['oven']??0))),'pack'=>max(0,min(3,(int)($u['pack']??0))),'water'=>max(0,min(2,(int)($u['water']??0)))];}
function mpstory_capacity($s){return [2,3,5,8,12][mpstory_upgrades($s)['seats']];}
function mpstory_batch_cap($s){return [3,5,8,12,16,24][mpstory_upgrades($s)['oven']];}
function mpstory_dry_time($s,$i,$n){return (int)ceil(([4,5,6][$i]+[2,2,3][$i]*$n)*(1-.1*mpstory_upgrades($s)['oven']));}
function mpstory_upgrade_defs(){return [
 'seats'=>['name'=>'Bàn ghế chờ','prices'=>[80000,250000,600000,1500000],'effects'=>['2 chỗ','3 chỗ','5 chỗ','8 chỗ','12 chỗ']],
 'oven'=>['name'=>'Máy sấy','prices'=>[150000,350000,750000,1500000,3000000],'effects'=>['3 phần/mẻ','5 phần/mẻ · nhanh 10%','8 phần/mẻ · nhanh 20%','12 phần/mẻ · nhanh 30%','16 phần/mẻ · nhanh 40%','24 phần/mẻ · nhanh 50%']],
 'pack'=>['name'=>'Quầy đóng gói','prices'=>[120000,280000,650000],'effects'=>['Tốc độ cơ bản','Nhanh 15%','Nhanh 30%','Nhanh 45%']],
 'water'=>['name'=>'Nước cho khách chờ','prices'=>[100000,250000],'effects'=>['Kiên nhẫn cơ bản','Kiên nhẫn +15%','Kiên nhẫn +30%']]
];}
function mpstory_live_normalize($s,$now){
 $s['upgrades']=mpstory_upgrades($s);
 if(!isset($s['live'])||($s['live']['day']??0)!==$s['day'])$s['live']=['day'=>$s['day'],'ms'=>0,'last'=>$now,'next'=>$s['idx'],'arrival'=>0,'queue'=>[],'packing'=>null,'paused'=>false,'lost'=>0,'missed'=>0,'events'=>[],'event_id'=>0];
 return $s;
}
function mpstory_live_event(&$l,$kind,$id,$amount=0,$seat=-1){$l['events'][]=['seq'=>++$l['event_id'],'kind'=>$kind,'id'=>$id,'amount'=>$amount,'seat'=>$seat];$l['events']=array_slice($l['events'],-12);}
function mpstory_live_step($s,$now){
 $s=mpstory_live_normalize($s,$now);$l=&$s['live'];$delta=max(0,$now-$l['last']);$l['last']=$now;
 if($s['phase']!=='open'||$l['paused']||mpstory_scene($s))return $s;
 if($delta>4000)$delta=0;$l['ms']+=min(2500,$delta);$t=$l['ms'];
 if($l['packing']&&$l['packing']['end']<=$t){
  $a=$l['packing'];$l['packing']=null;$s['cogs']+=$a['cost'];$s['combo']++;$s['best']=max($s['best'],$s['combo']);$tip=$s['combo']>=10?1500:($s['combo']>=5?1000:($s['combo']>=3?500:0));$bill=$a['bill']+$tip;
  $s['cash']+=$bill;$s['revenue']+=$bill;$s['sold']++;$s['idx']++;$s['rep']=min(100,$s['rep']+1);$s['last']='Trúc: Chốt đơn đẹp!';mpstory_live_event($l,'paid',$a['id'],$bill,$a['seat']);
 }
 if(mpstory_scene($s))return $s;
 foreach($l['queue'] as $k=>$a){if($a['deadline']<=$t){unset($l['queue'][$k]);$s['idx']++;$l['lost']++;$s['combo']=0;$s['rep']=max(0,$s['rep']-2);$s['last']='Mơ: Khách chờ lâu quá, đi mất rồi.';mpstory_live_event($l,'left',$a['id'],0,$a['seat']);if(mpstory_scene($s))break;}}
 $l['queue']=array_values($l['queue']);if(mpstory_scene($s))return $s;
 if($l['next']<mpstory_limit($s)&&$t>=$l['arrival']){
  $id=$l['next']++;$l['arrival']=$t+5000+(($s['day']*137+$id*977)%3001);
  $used=array_column($l['queue'],'seat');if($l['packing'])$used[]=$l['packing']['seat'];$seat=-1;for($i=0;$i<mpstory_capacity($s);$i++)if(!in_array($i,$used,true)){$seat=$i;break;}
  if($seat<0){$s['idx']++;$l['missed']++;mpstory_live_event($l,'full',$id);}
  else{$fake=$s;$fake['idx']=$id;$o=mpstory_order($fake);$pat=[20,24,16,22,28,18,26,20,14,24][$id%10];if($s['day']<=2)$pat+=4;$pat=(int)round($pat*1000*(1+.15*$s['upgrades']['water']));
   $l['queue'][]=array_merge($o,['id'=>$id,'seat'=>$seat,'arrived'=>$t,'deadline'=>$t+$pat,'patience'=>$pat]);}
 }
 return $s;
}
function mpstory_live_transition($s,$a,$now=null){
 $now=$now??(int)round(microtime(true)*1000);$op=$a['op']??'';$s=mpstory_live_step($s,$now);$l=&$s['live'];
 if($op==='tick'){$s['rev']++;return $s;}
 if($op==='pause'||$op==='resume'){$l['paused']=$op==='pause';$l['last']=$now;$s['rev']++;return $s;}
 if($l['paused']&&$op!=='story'&&$op!=='story_scene')throw new DomainException('Tiếp tục ca bán trước.');
 if(mpstory_scene($s)&&!in_array($op,['story','story_scene'],true))throw new DomainException('Hoàn thành đoạn truyện trước.');
 if($op==='upgrade'){
  if(!in_array($s['phase'],['prep','closed'],true))throw new DomainException('Nâng cấp trước hoặc sau ca bán.');
  $k=$a['kind']??'';$defs=mpstory_upgrade_defs();if(!is_string($k)||!isset($defs[$k]))throw new DomainException('Nâng cấp không hợp lệ.');
  $lv=$s['upgrades'][$k];$fee=$defs[$k]['prices'][$lv]??null;if($fee===null)throw new DomainException('Đã đạt cấp tối đa.');
  if($s['cash']-$fee<80000)throw new DomainException('Cần giữ ít nhất 80.000 xu vốn.');
  $s['cash']-=$fee;$s['upgrades'][$k]++;$s['investment']=($s['investment']??0)+$fee;$s['last']='Thái: Nâng cấp '.$defs[$k]['name'].' xong rồi!';$s['rev']++;return $s;
 }
 if($op==='serve'||$op==='skip'){
  if($s['phase']!=='open')throw new DomainException('Chưa mở cửa.');
  $id=mpstory_int($a['guest']??null,0,10000);$found=null;foreach($l['queue'] as $k=>$o)if($o['id']===$id){$found=$k;break;}
  if($found===null)throw new DomainException('Khách đã rời đi hoặc đơn đã thay đổi.');$o=$l['queue'][$found];
  if($op==='serve'){
   if($l['packing'])throw new DomainException('Trúc đang đóng gói đơn khác.');
   $bag=$a['bag']??null;if(!is_array($bag)||array_values($bag)!==$o['qty'])throw new DomainException('Chưa đủ món khách gọi.');
   $bill=0;foreach($bag as $i=>$n){if($s['stock'][$i]<$n)throw new DomainException('Thiếu hàng.');$bill+=$s['prices'][$i]*$n;}
   if($bill>$o['budget'])throw new DomainException('Khách không đủ ngân sách.');
   $cost=0;foreach($bag as $i=>$n)if($n)$cost+=mpstory_take_cost($s['stock'][$i],$s['stockcost'][$i],$n);
   $duration=(int)ceil(min(3000,800+350*(array_sum($bag)-1))*(1-.15*$s['upgrades']['pack']));
   $l['packing']=array_merge($o,['cost'=>$cost,'bill'=>$bill,'start'=>$l['ms'],'end'=>$l['ms']+$duration]);$s['last']='Trúc: Đang đóng gói!';
  }else{$s['idx']++;$l['lost']++;$s['combo']=0;$s['rep']=max(0,$s['rep']-2);mpstory_live_event($l,'left',$id,0,$o['seat']);}
  unset($l['queue'][$found]);$l['queue']=array_values($l['queue']);$s['rev']++;return $s;
 }
 if($op==='close'&&($l['next']<mpstory_limit($s)||$l['queue']||$l['packing']))throw new DomainException('Còn khách đang chờ hoặc đóng gói.');
 if(in_array($op,['batch','make'],true)&&($a['n']??0)>mpstory_batch_cap($s))throw new DomainException('Mẻ vượt công suất máy sấy.');
 $next=mpstory_transition($s,$a,(int)floor($now/1000));
 if(in_array($op,['batch','make'],true)&&isset($next['oven']))$next['oven']['ready_at']=$next['oven']['started_at']+mpstory_dry_time($next,$next['oven']['i'],$next['oven']['n']);
 if($op==='next')unset($next['live']);
 if($op==='open'||$op==='starter'){$next['live']['last']=$now;$next['live']['arrival']=$next['live']['ms'];}
 return mpstory_live_normalize($next,$now);
}
function mpstory_live_test(){
 try{
  $s=mpstory_initial();$s['day']=8;$s['phase']='open';$s['stock']=[10,10,10];$s['stockcost']=[80000,120000,150000];$s['cash']=600000;$t=100000;
  $s=mpstory_live_transition($s,['op'=>'tick'],$t);if(count($s['live']['queue'])!==1)return 'FAIL arrival';
  for($i=0;$i<4;$i++){$t+=2000;$s=mpstory_live_transition($s,['op'=>'tick'],$t);}
  if(count($s['live']['queue'])!==2)return 'FAIL two seats';
  $a=$s['live']['queue'][1];$cash=$s['cash'];$s=mpstory_live_transition($s,['op'=>'serve','guest'=>$a['id'],'bag'=>$a['qty']],$t);
  if(!$s['live']['packing']||$s['cash']!==$cash||count($s['live']['queue'])!==1)return 'FAIL pack reservation';
  $t+=2000;$s=mpstory_live_transition($s,['op'=>'tick'],$t);if($s['cash']<=$cash||$s['sold']!==1||$s['live']['packing'])return 'FAIL settlement';
  $ms=$s['live']['ms'];$t+=90000;$s=mpstory_live_transition($s,['op'=>'tick'],$t);if($s['live']['ms']!==$ms)return 'FAIL offline';
  $s=mpstory_live_transition($s,['op'=>'pause'],$t);$t+=2000;$s=mpstory_live_transition($s,['op'=>'tick'],$t);if($s['live']['ms']!==$ms)return 'FAIL pause';
  $s=mpstory_live_transition($s,['op'=>'resume'],$t);for($i=0;$i<18;$i++){$t+=2000;$s=mpstory_live_transition($s,['op'=>'tick'],$t);}
  if(!$s['live']['lost']||count($s['live']['queue'])>2)return 'FAIL expiry/capacity';
  $z=mpstory_initial();$z['day']=8;$z['cash']=600000;$z=mpstory_live_transition($z,['op'=>'upgrade','kind'=>'seats'],1000);if(mpstory_capacity($z)!==3||$z['cash']!==520000||$z['investment']!==80000)return 'FAIL seat purchase';
  $z=mpstory_live_transition($z,['op'=>'upgrade','kind'=>'oven'],1000);if(mpstory_batch_cap($z)!==5||mpstory_dry_time($z,0,3)!==9)return 'FAIL oven upgrade';
  return 'PASS queue, capacity, packing, expiry, pause, offline, upgrades';
 }catch(Throwable $e){return 'FAIL '.$e->getMessage();}
}
