<?php
defined('ABSPATH') || exit;
/* Read-only reward readiness report. No schema creation, option writes, draws or credits. */
function mp2_reward_readiness(){
 global $wpdb;
 $report=[];$add=function($name,$ok,$detail='')use(&$report){$report[]=['name'=>$name,'ok'=>(bool)$ok,'detail'=>$detail];};
 $cfg=mp2_live14_config();
 $ids=array_column($cfg['outcomes'],'id');$sum=array_sum(array_column($cfg['outcomes'],'weight'));
 $add('14 ô / trọng số',count($ids)===14&&count(array_unique($ids))===14&&$sum===1000000,count($ids).' ô · '.$sum.' / 1.000.000');
 $required=['mptr_settings','mptr_award','mptr_coupon','mptr_lock','mptr_eligible','mptr_budget_left','mptr_snack_available','mptr_snack_product','mptr_gift_row','mptr_gift_pending','mptr_gift_order_valid','mptr_results','mptr_race_bonus','mpts_tables','mptr_table','mpe_live_weeks','mpw_customer','mpp_verified'];
 $missing=array_values(array_filter($required,static fn($fn)=>!function_exists($fn)));
 $add('Hàm tích hợp gốc',!$missing,$missing?implode(', ',$missing):'Có đủ các hàm cần thiết.');
 if($missing)return $report;
 $source=(new ReflectionFunction('mptr_race_bonus'))->getFileName();
 $add('Phiên bản sổ thưởng',is_readable($source)&&hash_file('sha256',$source)==='5fad2aa581879b151202a4d26d4d9bf41346b97d9330bb619b95e61c604ad690','Đối chiếu SHA-256 với mã nguồn gốc đã kiểm tra.');
 foreach(array_merge([mptr_table()],mpts_tables(),[$wpdb->prefix.'mp2_live_batches']) as $table){
  $engine=$wpdb->get_var($wpdb->prepare('SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=%s',$table));
  $add('Bảng '.$table,!$wpdb->last_error&&strcasecmp((string)$engine,'InnoDB')===0,$engine?:'Chưa xác minh hoặc chưa tồn tại.');
 }
 $s=mptr_settings();$week=mptr_week();$budget=min((int)$s['budget'],(int)$cfg['legacy_limits']['budget']);
 $left=mptr_budget_left($week,array_merge($s,['budget'=>$budget]));$add('Ngân sách voucher',!$wpdb->last_error&&$left>=20000,number_format_i18n($left).'đ còn lại; voucher chỉ được cấp khi đủ ngân sách cho từng ô.');
 $id=(int)($s['snack_product_id']??0);$product=$id?mptr_snack_product($id):null;
 $add('Sản phẩm quà thật',!!$product,$product?mptr_snack_name($id):'Chưa chọn sản phẩm hợp lệ trong Seller Center.');
 $available=$product&&mptr_snack_available($id);
 $add('Tồn kho quà',!!$available&&!$wpdb->last_error,$available?'Có hàng theo kiểm tra của sổ quà gốc.':'Chưa có hàng hoặc chưa chọn quà.');
 $cap=min((int)$s['snack_cap'],(int)$cfg['legacy_limits']['weekly_gift_cap']);$t=mptr_table();$used=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $t WHERE week=%s AND prize='snack'",$week));
 $add('Hạn mức quà tuần',!$wpdb->last_error&&$cap>$used,$used.' / '.$cap.' phiếu đã cấp; chỉnh hạn mức trong MondoPlay · Số suất quà.');
 $add('WooCommerce voucher',class_exists('WC_Coupon'),'Voucher thật do bộ cấp mã gốc quản lý.');
 $add('Bật chương trình gốc',!empty($s['enabled']),'Tắt chương trình sẽ dừng quay. Hết quà riêng lẻ không dừng quay.');
 return $report;
}
add_action('admin_menu',function(){
 add_submenu_page('woocommerce','MondoPlay · Kiểm tra quà 14 ô','MondoPlay · Kiểm tra quà','manage_woocommerce','mp2-reward-readiness',function(){
  if(!current_user_can('manage_woocommerce'))return;
  echo '<div class="wrap"><h1>MondoPlay · Kiểm tra hệ thống quà 14 ô</h1><p>Chỉ đọc, không phát quà, không trừ lượt, không bật vòng quay mới.</p><table class="widefat striped"><thead><tr><th>Hạng mục</th><th>Kết quả</th><th>Chi tiết</th></tr></thead><tbody>';
  try{foreach(mp2_reward_readiness() as $r)echo '<tr><td>'.esc_html($r['name']).'</td><td>'.($r['ok']?'Đạt':'Cần xử lý').'</td><td>'.esc_html($r['detail']).'</td></tr>';}catch(Throwable $e){echo '<tr><td colspan="3">Không đọc được cấu hình. Không có thay đổi dữ liệu.</td></tr>';}
  echo '</tbody></table><p><a href="'.esc_url(admin_url('admin.php?page=mptr-rewards')).'">Cấu hình quà gốc trong Seller Center</a> · <a href="'.esc_url(mp2_gift_settings_url()).'">Chỉnh số suất quà tuần</a></p><p>Kiểm tra thực tế voucher, đổi quà trong đơn và giao dịch 14 ô vẫn bắt buộc trước khi mở thưởng.</p></div>';
 });
});
