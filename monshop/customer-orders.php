<?php
defined('ABSPATH') || exit;
// Customer history and details share one Monshop route. WooCommerce remains the order data store.
function mp141_order_url($id){return add_query_arg(['mp'=>'track','order'=>absint($id)],home_url('/'));}
function mp141_owned_order($id){
 $uid=get_current_user_id();if(!$uid||!$id)return false;
 $o=wc_get_order($id);return $o instanceof WC_Order&&(int)$o->get_customer_id()===(int)$uid?$o:false;
}
// Use the same link in profile popups, WooCommerce order history and customer emails for registered orders.
add_filter('woocommerce_get_view_order_url',function($url,$order){return $order instanceof WC_Order&&(int)$order->get_customer_id()>0?mp141_order_url($order->get_id()):$url;},20,2);
function mp141_order_detail($id){
 echo '<div class="mp142-detail"><a class="mp142-back" href="'.mp_link(['mp'=>'track']).'">‹ Tất cả đơn hàng</a>';
 $o=mp141_owned_order($id);
 if(!$o){echo '<section class="mp141-order-empty"><p>'.(is_user_logged_in()?'Không tìm thấy đơn hàng của bạn.':'Đăng nhập bằng tài khoản đã đặt đơn để xem chi tiết.').'</p><a class="button" href="'.(is_user_logged_in()?mp_link(['mp'=>'track']):esc_url(wc_get_page_permalink('myaccount'))).'">'.(is_user_logged_in()?'Về đơn hàng':'Đăng nhập').'</a></section></div>';return;}
 $test=function_exists('mpe_test_order')&&mpe_test_order($o);$stage=(string)$o->get_meta('_mp_stage');$date=$o->get_date_created();$stages=mp_stages();
 echo '<section class="mp142-block"><div class="mp142-head"><h2>Đơn #'.esc_html($o->get_order_number()).'</h2><span>'.esc_html(wc_get_order_status_name($o->get_status())).'</span></div><small>'.esc_html($date?wc_format_datetime($date,'d/m/Y · H:i'):'').'</small>';
 if($test)echo '<p class="mp142-test">Đơn thử nghiệm · Không thu tiền, không giao hàng thật</p>';
 if(!$test&&isset($stages[$stage]))echo '<p class="mp142-stage">Shop · '.esc_html($stages[$stage]).'</p>';
 echo '</section>';
 if(!$test)mp141_tracking_panel($o);else echo '<section class="mp142-block"><h3>Vận đơn</h3><p>Đơn thử nghiệm không tạo vận đơn thật.</p></section>';
 echo '<section class="mp142-block"><h3>Sản phẩm</h3>';
 foreach($o->get_items('line_item') as $item){$product=$item->get_product();echo '<div class="mp141-order-item">'.($product?wp_kses_post($product->get_image('woocommerce_thumbnail',['loading'=>'lazy'])):'').'<div class="mp142-item-text"><b>'.esc_html($item->get_name()).'</b>'.wc_display_item_meta($item,['echo'=>false]).'<small>SL: '.absint($item->get_quantity()).'</small></div><strong class="mp142-item-price">'.wp_kses_post($o->get_formatted_line_subtotal($item)).'</strong></div>';}
 echo '<dl class="mp142-totals">';foreach($o->get_order_item_totals() as $key=>$total){echo '<div'.($key==='order_total'?' class="mp142-total"':'').'><dt>'.wp_kses_post($total['label']).'</dt><dd>'.wp_kses_post($total['value']).'</dd></div>';}echo '</dl></section>';
 $address=$o->get_formatted_shipping_address();if(!$address)$address=$o->get_formatted_billing_address();$phone=is_callable([$o,'get_shipping_phone'])?$o->get_shipping_phone():'';if(!$phone)$phone=$o->get_billing_phone();
 echo '<section class="mp142-block"><h3>Địa chỉ nhận hàng</h3><address>'.($address?wp_kses_post($address):'Chưa có thông tin địa chỉ.').'</address>';if($phone)echo '<p>'.esc_html($phone).'</p>';if($o->get_billing_email())echo '<p>'.esc_html($o->get_billing_email()).'</p>';if($o->get_customer_note())echo '<p><b>Ghi chú:</b> '.esc_html($o->get_customer_note()).'</p>';echo '</section>';
 if(!$test){echo '<div class="mp142-actions">';foreach(wc_get_account_orders_actions($o) as $key=>$a){if($key==='view'||empty($a['url'])||empty($a['name']))continue;echo '<a class="button" href="'.esc_url($a['url']).'">'.esc_html($a['name']).'</a>';}echo '<a class="mp142-support" href="'.mp_link(['mp'=>'claim','order'=>$o->get_id()]).'">Hỗ trợ đơn hàng</a></div>';}
 echo '</div>';
}
function mp141_customer_orders(){
 if(!is_user_logged_in()){
  echo '<div class="mp141-order-empty"><p>Đăng nhập để xem lịch sử và mã vận đơn của bạn.</p><a class="button" href="'.esc_url(wc_get_page_permalink('myaccount')).'">Đăng nhập tài khoản</a></div><details class="mp141-guest-track"><summary>Tra cứu bằng mã đơn và email</summary>'.do_shortcode('[woocommerce_order_tracking]').'</details>';return;
 }
 $page=max(1,absint(mp_get('opg')));$uid=get_current_user_id();
 $result=wc_get_orders(['customer_id'=>$uid,'type'=>'shop_order','limit'=>10,'page'=>$page,'paginate'=>true,'orderby'=>'date','order'=>'DESC','status'=>array_keys(wc_get_order_statuses())]);
 $orders=$result->orders??[];
 if(!$orders){echo '<div class="mp141-order-empty"><p>Chưa có đơn hàng.</p><a class="button" href="'.mp_link(['mp'=>'shop']).'">Khám phá cửa hàng</a></div>';}
 foreach($orders as $o){if(!$o instanceof WC_Order||(int)$o->get_customer_id()!==(int)$uid)continue;
  $test=function_exists('mpe_test_order')&&mpe_test_order($o);$spx=$o->get_meta('_mp_spx');$stage=$o->get_meta('_mp_stage');$date=$o->get_date_created();
  echo '<article class="mp141-order"><header><b>Đơn #'.esc_html($o->get_order_number()).'</b><span>'.esc_html(wc_get_order_status_name($o->get_status())).'</span></header><small>'.esc_html($date?wc_format_datetime($date):'').($test?' · Đơn thử nghiệm':'').'</small>';
  foreach($o->get_items() as $item){$product=$item->get_product();echo '<div class="mp141-order-item">'.($product?$product->get_image('woocommerce_thumbnail',['loading'=>'lazy']):'').'<div><b>'.esc_html($item->get_name()).'</b>'.wc_display_item_meta($item,['echo'=>false]).'<small>SL: '.absint($item->get_quantity()).'</small></div></div>';}
  echo '<div class="mp141-order-foot"><div><small>Tổng thanh toán</small><strong>'.wp_kses_post($o->get_formatted_order_total()).'</strong></div><a class="button" href="'.esc_url(mp141_order_url($o->get_id())).'">Chi tiết đơn ›</a></div>';
  if($spx)echo '<div class="mp141-order-stage">SPX · '.esc_html($spx).'</div>';else if(isset(mp_stages()[$stage]))echo '<div class="mp141-order-stage">Shop · '.esc_html(mp_stages()[$stage]).'</div>';
  echo '</article>';
 }
 if(($result->max_num_pages??0)>1){echo '<div class="mp141-order-pages">';if($page>1)echo '<a href="'.mp_link(['mp'=>'track','opg'=>$page-1]).'">‹ Trang trước</a>';if($page<$result->max_num_pages)echo '<a href="'.mp_link(['mp'=>'track','opg'=>$page+1]).'">Trang tiếp ›</a>';echo '</div>';}
}
function mp141_tracking_panel($order){
 if(!$order instanceof WC_Order)return;
 $spx=trim((string)$order->get_meta('_mp_spx'));
 echo '<section class="mp141-spx"><h3>Vận đơn SPX</h3>';
 if(!$spx){echo '<p>Shop chưa cập nhật mã vận đơn.</p></section>';return;}
 echo '<div class="mp141-spx-code"><strong>'.esc_html($spx).'</strong><button type="button" class="mp141-copy" data-copy="'.esc_attr($spx).'">Sao chép</button></div><p class="mp141-copy-status" role="status"></p><a class="button" href="https://spx.vn/vi" target="_blank" rel="noopener noreferrer">Kiểm tra tình trạng tại SPX ↗</a><small>Sao chép mã và nhập vào trang SPX để xem hành trình thực tế. Trạng thái do shop cập nhật được hiển thị riêng.</small></section>';
}
