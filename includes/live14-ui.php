<?php
defined('ABSPATH') || exit;
function mp2_live14_markup(){
 if(!mp2_live14_enabled())return '';
 $cfg=mp2_live14_config();$state=mptr_state();$weeks=$state['weeks']??[];$total=0;
 foreach($weeks as $w)$total+=max(0,(int)$w['remaining']);
 $assets=plugins_url('../assets/',__FILE__);
 $config=['ajax'=>admin_url('admin-ajax.php'),'nonce'=>wp_create_nonce('mp2_live14'),'weeks'=>$weeks,'user'=>get_current_user_id()];
 $h='<section id="mp2-real-wheel" class="mp2-real-wheel"><h2>Vòng quay MondoPlay</h2><p class="mp2-energy">Năng lượng: <b id="mp2-real-balance">'.esc_html($total).'</b> lượt</p><div class="mp2-wheel-stage"><div class="mp2-pointer"></div><div class="mp2-wheel-disc">';
 foreach($cfg['outcomes'] as $i=>$slot){
  $icon=['points'=>'✦','extra_spin'=>'ϟ','attack'=>'⚔','steal'=>'◆','shield'=>'⬟','voucher'=>'🎟','gift'=>'🎁'][$slot['type']];
  $h.='<div class="mp2-wheel-slot" data-id="'.esc_attr($slot['id']).'" style="--angle:'.esc_attr($i*360/14).'deg"><span><b aria-hidden="true">'.$icon.'</b>'.esc_html(MondoPlay_V2_Wheel::LABELS[$slot['id']]).'</span></div>';
 }
 $h.='</div><div class="mp2-wheel-hub">MONDO</div></div><p class="mp2-wheel-result" aria-live="polite"></p>';
 if(!$state['logged'])$h.='<p><a href="'.esc_url(home_url('/?mpe_join=1')).'">Đăng ký sớm / đăng nhập</a></p>';
 else{
  $h.='<label>Tuần thưởng <select id="mp2-real-week">';
  foreach($weeks as $w)$h.='<option value="'.esc_attr($w['week']).'" data-remaining="'.esc_attr($w['remaining']).'">'.esc_html($w['week'].' · '.$w['remaining'].' lượt').'</option>';
  $h.='</select></label><fieldset class="mp2-multipliers"><legend>Số lượt quay</legend>';
  foreach([1,3,5] as $n)$h.='<label><input name="mp2-real-count" type="radio" value="'.$n.'" '.checked($n,1,false).'><span>x'.$n.'</span></label>';
  $h.='</fieldset><button type="button" id="mp2-real-spin" class="mp2-motion-test">QUAY NGAY</button><ol class="mp2-batch-results" hidden></ol>';
 }
 $h.='<p class="mp2-real-note">Quà và lượt được ghi vào tài khoản. Khi không đủ ngân sách hoặc kho quà, hệ thống giữ nguyên lượt.</p></section>';
 return $h.'<link rel="stylesheet" href="'.esc_url($assets.'wheel.css?v=5').'"><link rel="stylesheet" href="'.esc_url($assets.'live14.css?v=1').'"><script>window.MP2_REAL14='.wp_json_encode($config,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';</script><script src="'.esc_url($assets.'live14.js?v=1').'"></script>';
}
// Insert ahead of the old game stage; preserve native account and mission actions.
add_action('template_redirect',function(){
 if(($_GET['mondoplay']??'')!=='1'||isset($_GET['test'])||!mp2_live14_enabled()||wp_doing_ajax())return;
 ob_start(function($html,$phase){
  if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||strpos($html,'id="mp2-real-wheel"')!==false)return $html;
  $p=strpos($html,'<div id="mp95-stage"');if($p===false)return $html;
  try{$markup=mp2_live14_markup();}catch(Throwable $e){return $html;}
  return substr_replace($html,$markup,$p,0);
 });
},-24500);
