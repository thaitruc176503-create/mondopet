<?php
defined('ABSPATH') || exit;
// Owner-only controls, using the actual existing reward settings and the live cap.
function mp2_gift_settings_url(){return home_url('/?mp=seller&mp2_rewards=1');}
function mp2_gift_settings_allowed(){return current_user_can('manage_woocommerce')||current_user_can('manage_options');}
function mp2_gift_settings_form(){
 if(!mp2_gift_settings_allowed())return;
 $s=mptr_settings();$cap=min(max(0,(int)$s['snack_cap']),(int)mp2_live14_config()['legacy_limits']['weekly_gift_cap']);
 global $wpdb;$t=mptr_table();$week=mptr_week();
 $used=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $t WHERE week=%s AND prize='snack'",$week));$countOk=!$wpdb->last_error;
 $product=(int)($s['snack_product_id']??0);$gift=$product&&mptr_snack_product($product)?mptr_snack_name($product):'Chưa chọn';
 echo '<h1>MondoPlay · Quản lý quà thật</h1>';
 if(($_GET['mp2_saved']??'')==='1')echo '<p role="status">Đã lưu hạn mức quà.</p>';
 if(($_GET['mp2_error']??'')==='1')echo '<p role="alert">Chưa lưu được cấu hình. Kiểm tra cài đặt quà gốc.</p>';
 echo '<p>Quà đang chọn: <strong>'.esc_html($gift).'</strong></p><p>Tuần '.esc_html($week).' · Đã cấp '.($countOk?esc_html((string)$used):'—').' / '.esc_html((string)$cap).' suất.</p>';
 echo '<form method="post" action="'.esc_url(admin_url('admin-post.php')).'"><input type="hidden" name="action" value="mp2_save_gift_cap">';
 wp_nonce_field('mp2_save_gift_cap');
 echo '<label for="mp2-gift-cap"><strong>Số suất quà đặc biệt tối đa mỗi tuần</strong></label><p><input id="mp2-gift-cap" name="gift_cap" type="number" min="0" max="10000" required value="'.esc_attr((string)$cap).'"></p><p>0 = tạm dừng quà đặc biệt. Tồn kho WooCommerce và quà đã cấp vẫn được kiểm tra. Không thu hồi quà cũ.</p><button type="submit">Lưu số suất quà</button></form><p>Khi quà hoặc voucher hết hạn mức, khách vẫn chơi; ô không còn khả dụng được thay bằng +10 điểm cơ bản.</p><p><a href="'.esc_url(admin_url('admin.php?page=mptr-rewards')).'">Chọn sản phẩm quà và cấu hình voucher gốc</a></p>';
}
add_action('admin_post_mp2_save_gift_cap',function(){
 if(!mp2_gift_settings_allowed())wp_die('Không có quyền.',403);
 check_admin_referer('mp2_save_gift_cap');
 $cap=filter_var($_POST['gift_cap']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>10000]]);
 $ok=false;
 if($cap!==false&&function_exists('mptr_lock'))try{
  $ok=mptr_lock(static function()use($cap){
   // The original option is already used by the legacy game settings bridge.
   // Refuse unknown schema rather than replacing the existing reward settings.
   $raw=get_option('mptr_settings',null);
   if(!is_array($raw)||!array_key_exists('snack_cap',$raw))return false;
   $raw['snack_cap']=$cap;update_option('mptr_settings',$raw,false);
   $actual=mptr_settings();
   if((int)($actual['snack_cap']??-1)!==$cap&&$cap!==0)return false;
   update_option('mp2_weekly_gift_cap',$cap,false);
   return (int)get_option('mp2_weekly_gift_cap',-1)===$cap;
  });
 }catch(Throwable $e){}
 wp_safe_redirect(add_query_arg($ok?'mp2_saved':'mp2_error','1',mp2_gift_settings_url()));exit;
});
add_action('admin_menu',function(){add_submenu_page('woocommerce','MondoPlay · Quản lý quà','MondoPlay · Quản lý quà','manage_woocommerce','mp2-gift-settings',function(){echo '<div class="wrap">';mp2_gift_settings_form();echo '</div>';});});
add_action('template_redirect',function(){
 if(($_GET['mp']??'')!=='seller'||!mp2_gift_settings_allowed()||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mp2_rewards']??'')==='1'){
  nocache_headers();header('X-Robots-Tag: noindex, nofollow');
  echo '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seller Center · Quản lý quà</title><style>body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#eef6f3;color:#213e39}header{padding:16px;background:#174e43;color:white}header a{color:white}main{max-width:680px;margin:20px auto;padding:20px;background:white;border-radius:16px;box-sizing:border-box}h1{font-size:24px}form{background:#f2f8f4;padding:16px;border:1px solid #b9d9cb;border-radius:12px}input{width:100%;max-width:180px;padding:10px;font:inherit;box-sizing:border-box}button{background:#246a55;border:0;color:white;font:700 16px system-ui;padding:12px 18px;border-radius:9px}a{color:#246a55}</style></head><body><header><a href="'.esc_url(home_url('/?mp=seller')).'">← Seller Center</a></header><main>';
  mp2_gift_settings_form();echo '</main></body></html>';exit;
 }
 ob_start(static function($html,$phase){
  if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||stripos($html,'</body>')===false||strpos($html,'id="mp2-seller-rewards"')!==false)return $html;
  $link='<a id="mp2-seller-rewards" style="display:inline-flex;margin:10px;padding:12px 16px;border-radius:10px;background:#e0f2e8;color:#175e49;font-weight:800;text-decoration:none" href="'.esc_url(mp2_gift_settings_url()).'">🎁 MondoPlay · Số suất quà</a>';
  if(preg_match('~</nav>~i',$html,$m,PREG_OFFSET_CAPTURE))return substr_replace($html,$link,$m[0][1],0);
  return substr_replace($html,$link,strripos($html,'</body>'),0);
 });
},-32400);
