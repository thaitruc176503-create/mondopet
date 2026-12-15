<?php
defined('ABSPATH') || exit;
/* Server-authoritative game events. No new tables or external assets. */
function mp2_event_clock($now=null){
 $now=$now===null?time():(int)$now;
 $local=(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Asia/Ho_Chi_Minh'));
 $start=$local->setTime(20,0,0);$end=$local->setTime(21,0,0);
 $active=$now >= $start->getTimestamp() && $now < $end->getTimestamp();
 $next=$active?$end:($now < $start->getTimestamp()?$start:$start->modify('+1 day'));
 return ['now'=>$now,'fever'=>$active,'until'=>$next->getTimestamp(),'zone'=>'Asia/Ho_Chi_Minh'];
}
function mp2_event_amount($kind,$base,$team,$scores,$fever){
 $base=max(0,(int)$base);$other=$team==='dog'?'cat':'dog';
 $combat=in_array($kind,['attack','steal'],true);
 $comeback=$combat&&isset($scores[$team],$scores[$other])&&((int)$scores[$other]-(int)$scores[$team]>=300);
 $double=$fever&&($combat||$kind==='points');
 return ['amount'=>intdiv($base*($comeback?120:100)*($double?2:1),100),'comeback'=>$comeback,'fever'=>$double];
}
function mp2_care_product_url(){
 if(!function_exists('wc_get_products'))return '';
 $products=wc_get_products(['status'=>'publish','limit'=>12,'orderby'=>'date','order'=>'DESC']);
 foreach($products as $p){if($p->is_visible()&&!post_password_required($p->get_id()))return add_query_arg('mp2_care','1',$p->get_permalink());}
 return '';
}
function mp2_care_token($uid,$pid,$day,$start){
 $raw=$uid.'|'.$pid.'|'.$day.'|'.$start;
 return $pid.'.'.$start.'.'.hash_hmac('sha256',$raw,wp_salt('nonce'));
}
function mp2_care_verify($uid,$day,$answer){
 if(!is_string($answer)||!preg_match('/^([1-9][0-9]*)\.([0-9]{10})\.([a-f0-9]{64})$/D',$answer,$m))return false;
 $pid=(int)$m[1];$start=(int)$m[2];$elapsed=time()-$start;
 if($elapsed<10||$elapsed>3600||get_post_type($pid)!=='product'||get_post_status($pid)!=='publish')return false;
 return hash_equals(mp2_care_token($uid,$pid,$day,$start),$answer);
}
// Issue visit proof only from a real product detail page, never a public AJAX start endpoint.
add_action('template_redirect',function(){
 if(!is_user_logged_in()||!function_exists('is_product')||!is_product()||($_GET['mp2_care']??'')!=='1')return;
 nocache_headers();if(!defined('DONOTCACHEPAGE'))define('DONOTCACHEPAGE',true);
},0);
add_action('wp_footer',function(){
 if(!is_user_logged_in()||!function_exists('is_product')||!is_product()||($_GET['mp2_care']??'')!=='1')return;
 $uid=get_current_user_id();$pid=get_queried_object_id();
 if(get_post_status($pid)!=='publish'||post_password_required($pid)||!function_exists('mp2_mission_daily'))return;
 try{$d=mp2_mission_daily($uid);$task=null;foreach($d['tasks'] as $t)if((int)$t['id']===2){$task=$t;break;}if(!$task||$task['claimed']||!$d['verified']||empty($d['remaining'])||(int)$task['value']<1)return;}catch(Throwable $e){return;}
 $cfg=['url'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_screen'),'day'=>$d['date'],'value'=>(int)$task['value'],'token'=>mp2_care_token($uid,$pid,$d['date'],time())];
 echo '<div id="mp2-care-visit" role="status" style="position:fixed;bottom:max(14px,env(safe-area-inset-bottom));right:12px;left:12px;z-index:99999;margin:auto;max-width:360px;padding:12px;border:1px solid #d5b77c;border-radius:12px;background:#27354f;color:#fff5dd;font:600 14px system-ui;box-shadow:0 3px 12px #0003">Chăm Boss · Xem sản phẩm 10 giây để nhận lượt.</div>';
 echo '<script>(function(c){var box=document.getElementById("mp2-care-visit"),elapsed=0,last=performance.now(),sent=false,iv;document.addEventListener("visibilitychange",function(){last=performance.now()});async function tick(){var now=performance.now();if(!document.hidden)elapsed+=Math.min(300,now-last);last=now;if(sent)return;var remain=Math.max(0,Math.ceil((10000-elapsed)/1000));box.textContent="Chăm Boss · "+remain+" giây để nhận +"+c.value+" lượt";if(elapsed<10000)return;sent=true;clearInterval(iv);try{var r=await fetch(c.url,{method:"POST",credentials:"same-origin",cache:"no-store",body:new URLSearchParams({action:"mp2_mission_claim",nonce:c.nonce,which:"daily",mission:"2",period:c.day,answer:c.token})});var j=await r.json();box.textContent=j.success?((j.data?.result?.message||"Đã nhận lượt MondoPlay.")+" Quay lại game nhé!"):(j.data?.message||"Chưa nhận được lượt.");if(j.success){try{localStorage.setItem("mp2-care-done",String(Date.now()))}catch(e){}}}catch(e){box.textContent="Mất kết nối. Tải lại sản phẩm để thử lại."}}iv=setInterval(tick,250)} )('.wp_json_encode($cfg,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).');</script>';
},100);
