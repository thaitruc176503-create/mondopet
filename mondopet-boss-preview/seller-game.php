<?php
if(!defined('ABSPATH'))exit;
function mpqa_seller_url(){return home_url('/?mp=seller&mpgame=1');}
// Add a single real link to the original Seller Center. Never intercept game clicks.
add_action('template_redirect',function(){
 if(($_GET['mp']??'')!=='seller'||!current_user_can('manage_options'))return;
 if(($_GET['mpgame']??'')==='1'){mpqa_seller_page();exit;}
 if(($_SERVER['REQUEST_METHOD']??'')==='GET')ob_start(function($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||stripos($html,'</body>')===false||strpos($html,'mpqa-seller-link')!==false)return $html;
 $link='<a id="mpqa-seller-link" style="display:inline-flex;align-items:center;gap:8px;padding:12px 18px;background:#d9f4e6;border:1px solid #87bba5;border-radius:12px;color:#174e3d;font-weight:800;text-decoration:none;margin:12px" href="'.esc_url(mpqa_seller_url()).'">🎮 MondoPlay · Quản lý game</a>';
 if(preg_match('~</nav>~i',$html,$m,PREG_OFFSET_CAPTURE)){$pos=$m[0][1];return substr_replace($html,$link,$pos,0);}return substr_replace($html,$link,strripos($html,'</body>'),0);
 });
},-9997);
function mpqa_seller_page(){
 if(!current_user_can('manage_options')){status_header(403);exit;}
 nocache_headers();header('X-Robots-Tag: noindex, nofollow');
 ob_start();mpqa_admin();$body=ob_get_clean();
 $live='<p>Không tìm thấy giao diện thưởng thật của Team &amp; Streak. Không chỉnh dữ liệu bằng cách đoán cấu trúc.</p>';
 if(function_exists('mptr_seller_inject'))$live='<p>Nhấn nút Mini game &amp; Phần thưởng để mở bộ điều khiển thưởng thật hiện hành. Không thay thế luật quay gốc.</p><div id="mptr-admin-anchor"></div>';
 $html='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seller Center · MondoPlay</title><style>*{box-sizing:border-box}body{margin:0;background:#eef6f3;color:#214139;font:15px/1.5 system-ui}header{background:#174e43;color:white;padding:16px 20px;display:flex;justify-content:space-between;gap:12px;align-items:center}header a{color:white}main{max-width:1120px;margin:auto;padding:16px}section{background:white;border:1px solid #c9e2d6;border-radius:16px;padding:16px;margin-bottom:16px;overflow:auto}h1,h2{line-height:1.2}table{width:100%;border-collapse:collapse}td,th{padding:9px;text-align:left;border-bottom:1px solid #e2ece7}input{max-width:100%;width:140px;border:1px solid #b1c9bf;padding:8px;border-radius:8px;font:inherit}input[name="labels[]"],input[name="users"]{width:220px}.button,button{border:0;background:#286e58;color:white;padding:10px 16px;border-radius:10px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}.button-primary{background:#175c46}.widefat{min-width:500px}.form-table{min-width:470px}.warn{color:#78531c;background:#fff3d9;border-radius:10px;padding:12px}</style></head><body><header><strong>MondoPet · Seller Center</strong><a href="'.esc_url(home_url('/?mp=seller')).'">← Quay về quản trị</a></header><main><h1>MondoPlay</h1><p><a class="button" href="'.esc_url(admin_url('tools.php?page=mp96-rank-prizes')).'">Công bố giải thưởng BXH</a> <a class="button" href="'.esc_url(home_url('/?mondo_boss_winners=1')).'">Xem công bố công khai</a></p><p class="warn">Hai phạm vi được cách ly: thưởng thật hiện hành và luật 14 ô kiểm thử. Không phát voucher thật từ kết quả thử.</p><section><h2>Phần thưởng thật đang hoạt động</h2>'.$live.'</section><section>'.$body.'</section></main></body></html>';
 if(function_exists('mptr_seller_inject')){try{$candidate=mptr_seller_inject($html);if(is_string($candidate))$html=$candidate;}catch(Throwable $e){}}
 echo $html;
}
