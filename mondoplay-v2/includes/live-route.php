<?php
defined('ABSPATH') || exit;
/* Enhance the actual rendered game, even when the legacy wheel is not yet initialized.
 * Never change a reward, spend a spin, or advertise the unpublished 14-slot configuration as live.
 */
function mp2_live_markup($html,$phase=0){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||strpos($html,'mp2-live-direct')!==false||stripos($html,'</body>')===false)return $html;
 if(!preg_match('~<body\b[^>]*class=["\x27][^"\x27]*\bmp90-arena\b~i',$html))return $html;
 $base=plugins_url('../assets/',__FILE__);$old=plugins_url('mondopet-team-addon/');
 $scores=[];try{if(function_exists('mpts_state')){$s=mpts_state();$scores=$s['scores']??[];}}catch(Throwable $e){}
 $valid=isset($scores['dog'],$scores['cat'])&&is_numeric($scores['dog'])&&is_numeric($scores['cat'])&&$scores['dog']>=0&&$scores['cat']>=0;
 $sum=$valid?(float)$scores['dog']+(float)$scores['cat']:0;
 $layers=[['dog-blink',30.9617,29.0278,8.9132,12.0833],['cat-blink',61.1415,34.1667,12.197,10.5556],['dog-breath',10.3987,41.6667,22.5176,24.5833],['cat-breath',65.3636,48.6111,27.5997,24.4444],['dog-tail',3.2838,20.8333,16.8882,24.3056],['cat-tail',80.1407,18.3333,16.5754,22.7778]];
 $poster='<section id="mp2-live-direct" data-ajax="'.esc_url(admin_url('admin-ajax.php')).'" class="mp2-live-poster"><div class="mp2-poster-art"><img class="mp2-poster-base" src="'.esc_url($old.'arena-laiky-mo.webp').'" width="1280" height="720" alt="Laiky và Mơ trong đấu trường">';
 foreach($layers as [$name,$x,$y,$w,$h])$poster.='<img class="mp2-poster-life mp2-'.$name.'" src="'.esc_url($old.'arena-'.$name.'.webp').'" alt="" aria-hidden="true" style="left:'.$x.'%;top:'.$y.'%;width:'.$w.'%;height:'.$h.'%">';
 $poster.='<span class="mp2-poster-glow" aria-hidden="true"></span></div><div class="mp2-poster-scores"><span>Laiky <b data-mp2-score="dog">'.($valid?esc_html(number_format_i18n($scores['dog'])):'—').'</b></span><span>Mơ <b data-mp2-score="cat">'.($valid?esc_html(number_format_i18n($scores['cat'])):'—').'</b></span></div><div class="mp2-poster-meter"><i style="width:'.esc_attr($sum?100*$scores['dog']/$sum:0).'%"></i><i style="width:'.esc_attr($sum?100*$scores['cat']/$sum:0).'%"></i></div><button type="button" id="mp2-direct-menu" aria-haspopup="dialog">☰ Danh mục &amp; luật chơi</button></section>';
 $rows=get_option('mpboss80_verified_winners',[]);$feed='<section id="mp2-live-winners" class="mp2-live-winners"><h2>Sen nhận thưởng</h2><p>Quà và voucher đã xác minh.</p>';$shown=0;
 if(is_array($rows))foreach(array_reverse($rows) as $row){
  if($shown>=6)break;
  if(!is_array($row)||!in_array($row['kind']??'',['coupon','gift'],true)||empty($row['name'])||empty($row['prize'])||empty($row['reference']))continue;
  $name=trim((string)$row['name']);$initial=preg_match('/^./u',$name,$match)?$match[0]:'Sen';
  $feed.='<article><b>'.esc_html($initial.'***').'</b><span>'.esc_html($row['prize']).'</span><small>'.esc_html($row['date']??'').'</small></article>';$shown++;
 }
 if(!$shown)$feed.='<p>Chưa có kết quả được công bố.</p>';
 $feed.='<a href="'.esc_url(home_url('/?mondo_boss_winners=1')).'">Xem tất cả ›</a></section>';
 $dialog='<dialog id="mp2-direct-dialog" class="mp2-live-menu" aria-labelledby="mp2-direct-title"><h2 id="mp2-direct-title">MondoPlay</h2><button type="button" class="mp2-live-close" aria-label="Đóng">×</button><details open><summary>Luật chơi &amp; cách chơi</summary><p>Đăng nhập bằng tài khoản của bạn, chọn đội, điểm danh và hoàn thành nhiệm vụ để tích lũy lượt. Khi có lượt khả dụng, bấm nút quay. Kết quả được lưu vào tài khoản theo chương trình hiện hành.</p><p>Điểm và chuỗi lửa dùng chung với trang chủ. Xem lượt, điều kiện và quà đang hoạt động trên vòng quay thật.</p><p>Bản 14 ô, quay x3/x5 và mức thưởng mới chưa áp dụng.</p></details><details><summary>Quà chơi &amp; voucher</summary><p>Phần thưởng hiện hành được hiển thị trên vòng quay. Kiểm tra quà và voucher trong tài khoản; không phải mọi lượt đều nhận voucher.</p><a href="'.esc_url(home_url('/tai-khoan/')).'">Mở tài khoản ›</a> · <a href="'.esc_url(home_url('/?mondo_boss_winners=1')).'">Quà đã công bố ›</a></details><details><summary>Nhiệm vụ ngày và tuần · BXH</summary><p>Mở các chức năng hiện hành để xem tiến độ và nhận thưởng đúng điều kiện.</p><button type="button" id="mp2-direct-legacy">Mở danh mục hiện hành</button></details><button type="button" class="mp2-live-back">Về vòng quay</button></dialog>';
 $p=strpos($html,'<div id="mp95-stage"');if($p===false)return $html;
 $html=substr_replace($html,$poster,$p,0);
 $p=strpos($html,'<section class="mp90-hall"');if($p!==false)$html=substr_replace($html,$feed,$p,0);else $dialog=$feed.$dialog;
 $insert=$dialog.'<link rel="stylesheet" href="'.esc_url($base.'live-shell.css?v=2').'"><script src="'.esc_url($base.'live-direct.js?v=1').'"></script>';
 return substr_replace($html,$insert,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||(defined('REST_REQUEST')&&REST_REQUEST))return;
 if(strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET'||($_GET['mondoplay']??'')!=='1'||isset($_GET['test']))return;
 ob_start('mp2_live_markup');
},-24000);
