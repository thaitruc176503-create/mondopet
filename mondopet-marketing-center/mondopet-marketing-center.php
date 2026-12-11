<?php
/**
 * Plugin Name: MondoPet Marketing Center
 * Description: Marketing Center front-end workspace for WooCommerce: voucher management and promotion reporting.
 * Version: 1.1.1
 * Author: MondoPet
 */
if (!defined('ABSPATH')) exit;

class MondoPet_Marketing_Center {
    const VERSION = '1.0.0';
    public function __construct() {
        add_shortcode('mondopet_marketing', [$this, 'render']);
        add_action('admin_post_mondopet_mc_save_coupon', [$this, 'save_coupon']);
        add_action('admin_post_mondopet_mc_delete_coupon', [$this, 'delete_coupon']);
        add_action('admin_post_mondopet_mc_save_sale', [$this, 'save_sale']);
        add_action('admin_post_mondopet_mc_clear_sale', [$this, 'clear_sale']);
    }
    private function allowed() { return is_user_logged_in() && (current_user_can('manage_woocommerce') || current_user_can('manage_options')); }
    private function url($tab='vouchers', $args=[]) { return add_query_arg(array_merge(['tab'=>$tab], $args), get_permalink()); }
    private function money($n) { return function_exists('wc_price') ? wc_price((float)$n) : esc_html(number_format((float)$n)); }
    public function save_coupon() {
        if (!$this->allowed()) wp_die('Bạn không có quyền thực hiện thao tác này.');
        check_admin_referer('mondopet_mc_save_coupon');
        if (!class_exists('WC_Coupon')) wp_die('WooCommerce chưa sẵn sàng.');
        $id = absint($_POST['coupon_id'] ?? 0);
        $code = wc_format_coupon_code(sanitize_text_field(wp_unslash($_POST['code'] ?? '')));
        $type = sanitize_key($_POST['discount_type'] ?? 'percent');
        $amount = wc_format_decimal(wp_unslash($_POST['amount'] ?? '0'));
        if (!$code || !in_array($type, ['percent','fixed_cart','fixed_product'], true) || (float)$amount <= 0) {
            wp_safe_redirect($this->url('vouchers', ['notice'=>'invalid'])); exit;
        }
        try {
            $coupon = $id ? new WC_Coupon($id) : new WC_Coupon();
            if ($id && !$coupon->get_id()) throw new Exception('not_found');
            $coupon->set_code($code);
            $coupon->set_discount_type($type);
            $coupon->set_amount($amount);
            $coupon->set_description(sanitize_textarea_field(wp_unslash($_POST['description'] ?? '')));
            $coupon->set_minimum_amount(wc_format_decimal(wp_unslash($_POST['minimum_amount'] ?? '0')));
            $coupon->set_maximum_amount(wc_format_decimal(wp_unslash($_POST['maximum_amount'] ?? '0')));
            $coupon->set_usage_limit(absint($_POST['usage_limit'] ?? 0));
            $coupon->set_usage_limit_per_user(absint($_POST['usage_limit_per_user'] ?? 0));
            $coupon->set_individual_use(!empty($_POST['individual_use']));
            $coupon->set_free_shipping(!empty($_POST['free_shipping']));
            $expiry = sanitize_text_field(wp_unslash($_POST['date_expires'] ?? ''));
            $coupon->set_date_expires($expiry ? $expiry : null);
            $coupon->save();
            wp_safe_redirect($this->url('vouchers', ['notice'=>'saved'])); exit;
        } catch (Exception $e) {
            wp_safe_redirect($this->url('vouchers', ['notice'=>'error'])); exit;
        }
    }
    public function delete_coupon() {
        if (!$this->allowed()) wp_die('Bạn không có quyền thực hiện thao tác này.');
        $id = absint($_POST['coupon_id'] ?? 0);
        check_admin_referer('mondopet_mc_delete_coupon_'.$id);
        $coupon = new WC_Coupon($id);
        if ($coupon->get_id()) $coupon->delete(true);
        wp_safe_redirect($this->url('vouchers', ['notice'=>'deleted'])); exit;
    }
    public function save_sale() {
        if (!$this->allowed()) wp_die('Bạn không có quyền thực hiện thao tác này.');
        check_admin_referer('mondopet_mc_save_sale');
        $id = absint($_POST['product_id'] ?? 0);
        $product = wc_get_product($id);
        $price = wc_format_decimal(wp_unslash($_POST['sale_price'] ?? ''));
        if (!$product || !in_array($product->get_type(), ['simple','variation'], true) || $price === '' || (float)$price <= 0 || (float)$price >= (float)$product->get_regular_price()) {
            wp_safe_redirect($this->url('sales', ['notice'=>'sale_invalid'])); exit;
        }
        $from = sanitize_text_field(wp_unslash($_POST['sale_from'] ?? ''));
        $to = sanitize_text_field(wp_unslash($_POST['sale_to'] ?? ''));
        $product->set_sale_price($price);
        $product->set_date_on_sale_from($from ? wc_string_to_datetime($from.' 00:00:00') : null);
        $product->set_date_on_sale_to($to ? wc_string_to_datetime($to.' 23:59:59') : null);
        $product->save();
        wp_safe_redirect($this->url('sales', ['notice'=>'sale_saved'])); exit;
    }
    public function clear_sale() {
        if (!$this->allowed()) wp_die('Bạn không có quyền thực hiện thao tác này.');
        $id = absint($_POST['product_id'] ?? 0);
        check_admin_referer('mondopet_mc_clear_sale_'.$id);
        $product = wc_get_product($id);
        if ($product && in_array($product->get_type(), ['simple','variation'], true)) {
            $product->set_sale_price('');
            $product->set_date_on_sale_from(null);
            $product->set_date_on_sale_to(null);
            $product->save();
        }
        wp_safe_redirect($this->url('sales', ['notice'=>'sale_cleared'])); exit;
    }
    private function coupon_form($coupon=null) {
        $editing = $coupon && $coupon->get_id();
        $v = function($method, $default='') use ($coupon) { return $coupon && method_exists($coupon,$method) ? $coupon->$method() : $default; };
        ob_start(); ?>
        <form class="mpmc-form" method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
          <input type="hidden" name="action" value="mondopet_mc_save_coupon"><input type="hidden" name="coupon_id" value="<?php echo esc_attr($editing?$coupon->get_id():0); ?>">
          <?php wp_nonce_field('mondopet_mc_save_coupon'); ?>
          <div class="mpmc-formgrid">
            <label>Mã voucher<input required name="code" value="<?php echo esc_attr($v('get_code')); ?>" placeholder="VD: MONDO10" <?php echo $editing?'readonly':''; ?>></label>
            <label>Loại giảm giá<select name="discount_type"><option value="percent" <?php selected($v('get_discount_type','percent'),'percent'); ?>>Giảm theo %</option><option value="fixed_cart" <?php selected($v('get_discount_type'),'fixed_cart'); ?>>Giảm tiền toàn đơn</option><option value="fixed_product" <?php selected($v('get_discount_type'),'fixed_product'); ?>>Giảm tiền từng sản phẩm</option></select></label>
            <label>Mức giảm<input required type="number" min="0.01" step="0.01" name="amount" value="<?php echo esc_attr($v('get_amount')); ?>"></label>
            <label>Đơn tối thiểu (đ)<input type="number" min="0" step="1000" name="minimum_amount" value="<?php echo esc_attr($v('get_minimum_amount','0')); ?>"></label>
            <label>Giảm tối đa (đ)<input type="number" min="0" step="1000" name="maximum_amount" value="<?php echo esc_attr($v('get_maximum_amount','0')); ?>"><small>Chỉ áp dụng khi loại giảm là phần trăm.</small></label>
            <label>Hết hạn<input type="date" name="date_expires" value="<?php $d=$v('get_date_expires'); echo esc_attr($d ? $d->date('Y-m-d') : ''); ?>"></label>
            <label>Tổng lượt sử dụng<input type="number" min="0" name="usage_limit" value="<?php echo esc_attr($v('get_usage_limit','0')); ?>"><small>0 = không giới hạn.</small></label>
            <label>Lượt dùng mỗi khách<input type="number" min="0" name="usage_limit_per_user" value="<?php echo esc_attr($v('get_usage_limit_per_user','0')); ?>"><small>0 = không giới hạn.</small></label>
          </div>
          <label>Mô tả nội bộ<textarea name="description" rows="2"><?php echo esc_textarea($v('get_description')); ?></textarea></label>
          <div class="mpmc-checks"><label><input type="checkbox" name="individual_use" value="1" <?php checked($v('get_individual_use')); ?>> Không cộng dồn voucher</label><label><input type="checkbox" name="free_shipping" value="1" <?php checked($v('get_free_shipping')); ?>> Tặng phí vận chuyển</label></div>
          <button class="mpmc-btn mpmc-primary" type="submit"><?php echo $editing?'Lưu thay đổi':'Tạo voucher'; ?></button>
        </form><?php return ob_get_clean();
    }
    public function render() {
        if (!$this->allowed()) return '<div class="mpmc-denied">Khu vực dành cho quản trị cửa hàng. Vui lòng đăng nhập bằng tài khoản quản trị.</div>';
        if (!class_exists('WooCommerce')) return '<p>WooCommerce chưa được kích hoạt.</p>';
        $tab = sanitize_key($_GET['tab'] ?? 'overview');
        $tabs = ['overview'=>'Tổng quan','vouchers'=>'Mã giảm giá','sales'=>'Sản phẩm SALE','reports'=>'Hiệu quả'];
        $notice = sanitize_key($_GET['notice'] ?? '');
        $coupon_posts = get_posts(['post_type'=>'shop_coupon','post_status'=>['publish','draft','pending','private','future'],'numberposts'=>100,'orderby'=>'date','order'=>'DESC']); $coupons = array_map(function($post){ return new WC_Coupon($post->ID); }, $coupon_posts);
        $now = current_time('timestamp'); $active=0; foreach($coupons as $c){ if($c->get_status()==='publish' && (!$c->get_date_expires() || $c->get_date_expires()->getTimestamp()>$now)) $active++; }
        $orders = wc_get_orders(['limit'=>-1,'status'=>['wc-processing','wc-completed'],'date_created'=>'>'.(time()-30*DAY_IN_SECONDS)]);
        $orders30=count($orders); $sales30=0; $discount30=0; $couponOrders=0;
        foreach($orders as $o){ $sales30+=(float)$o->get_total(); $discount30+=(float)$o->get_discount_total(); if($o->get_coupon_codes()) $couponOrders++; }
        $edit_id=absint($_GET['edit'] ?? 0); $editing=$edit_id?new WC_Coupon($edit_id):null;
        $products=wc_get_products(['status'=>'publish','limit'=>200,'type'=>['simple','variation'],'orderby'=>'date','order'=>'DESC']); $sale_products=array_filter($products,function($p){return $p->is_on_sale();});
        ob_start(); ?>
        <div class="mpmc-wrap">
          <style>
          .mpmc-wrap{--mp:#087f78;--mpdark:#075e59;color:#172b2a;font:inherit}.mpmc-wrap *{box-sizing:border-box}.mpmc-head{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 20px}.mpmc-kicker{font-size:12px;color:#67817f;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.mpmc-head h2{font-size:27px;line-height:1.2;margin:4px 0;color:#102f2d}.mpmc-head p{margin:0;color:#6b7e7c}.mpmc-tabs{display:flex;gap:7px;overflow:auto;padding:5px;background:#f1f6f5;border-radius:13px;margin:0 0 20px}.mpmc-tabs a{white-space:nowrap;padding:10px 15px;border-radius:9px;text-decoration:none;color:#496260;font-weight:650;font-size:14px}.mpmc-tabs a.is-active{background:#fff;color:var(--mpdark);box-shadow:0 2px 8px #173b3712}.mpmc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:18px}.mpmc-stat,.mpmc-panel{background:#fff;border:1px solid #e5eeec;border-radius:15px;padding:17px;box-shadow:0 4px 18px #163d3808}.mpmc-stat small{display:block;color:#718481;font-size:12px}.mpmc-stat strong{display:block;font-size:25px;margin-top:7px;color:#153b37}.mpmc-panel{margin-bottom:16px}.mpmc-panel h3{font-size:17px;margin:0 0 13px;color:#173c38}.mpmc-muted{color:#718481;font-size:13px}.mpmc-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:9px;padding:10px 15px;font-weight:700;text-decoration:none;cursor:pointer}.mpmc-primary{background:var(--mp);color:white}.mpmc-secondary{background:#edf5f4;color:#175d57}.mpmc-formgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.mpmc-form label{display:block;font-size:13px;font-weight:650;color:#385653;margin-bottom:12px}.mpmc-form input:not([type=checkbox]),.mpmc-form select,.mpmc-form textarea{display:block;width:100%;margin-top:6px;border:1px solid #d8e5e2;border-radius:9px;padding:10px 11px;background:#fff;color:#183936;min-height:42px}.mpmc-form small{display:block;color:#879794;font-weight:400;margin-top:3px}.mpmc-checks{display:flex;gap:20px;flex-wrap:wrap;margin:2px 0 15px}.mpmc-checks label{font-weight:500}.mpmc-tablewrap{overflow:auto}.mpmc-table{width:100%;border-collapse:collapse;min-width:640px}.mpmc-table th,.mpmc-table td{text-align:left;padding:12px 10px;border-bottom:1px solid #edf2f1;font-size:13px;vertical-align:middle}.mpmc-table th{color:#718481;font-weight:700;background:#f8fbfa}.mpmc-code{font-weight:800;letter-spacing:.04em;color:#125f59}.mpmc-pill{display:inline-block;padding:4px 8px;border-radius:30px;background:#e8f6f0;color:#14704c;font-size:11px;font-weight:750}.mpmc-pill.off{background:#f1f3f3;color:#6f7c7a}.mpmc-actions{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.mpmc-inline{display:inline}.mpmc-notice{padding:11px 14px;border-radius:10px;background:#edf8f4;color:#17634c;margin-bottom:14px;font-size:13px}.mpmc-denied{padding:20px;background:#fff5f2;border:1px solid #f3d9d0;border-radius:12px}.mpmc-empty{padding:25px;text-align:center;color:#718481}.mpmc-feature{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap}.mpmc-product{display:flex;align-items:center;gap:10px}.mpmc-product img{width:44px;height:44px;object-fit:cover;border-radius:8px}.mpmc-danger{color:#a13c35;background:#fff0ee;border:0;border-radius:8px;padding:7px 9px;cursor:pointer}.mpmc-link{color:#087f78;font-weight:700;text-decoration:none}@media(max-width:700px){.mpmc-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mpmc-stat{padding:13px}.mpmc-stat strong{font-size:20px}.mpmc-head h2{font-size:23px}.mpmc-formgrid{grid-template-columns:1fr}.mpmc-panel{padding:13px}}
          </style>
          <div class="mpmc-head"><div><div class="mpmc-kicker">MONDOPET SELLER CENTER</div><h2>Marketing Center</h2><p>Quản lý ưu đãi và theo dõi hiệu quả bán hàng.</p></div><a class="mpmc-btn mpmc-secondary" href="<?php echo esc_url(site_url('/trung-tam-quan-tri/')); ?>">← Seller Center</a></div>
          <nav class="mpmc-tabs"><?php foreach($tabs as $key=>$label): ?><a class="<?php echo $tab===$key?'is-active':''; ?>" href="<?php echo esc_url($this->url($key)); ?>"><?php echo esc_html($label); ?></a><?php endforeach; ?></nav>
          <?php if($notice): ?><div class="mpmc-notice"><?php echo esc_html(['saved'=>'Đã lưu voucher vào WooCommerce.','deleted'=>'Đã xóa voucher.','invalid'=>'Vui lòng kiểm tra mã và mức giảm.','error'=>'Không thể lưu voucher. Mã có thể đã tồn tại hoặc dữ liệu không hợp lệ.','sale_invalid'=>'Giá SALE phải lớn hơn 0 và thấp hơn giá gốc; chỉ hỗ trợ sản phẩm đơn hoặc từng phân loại.','sale_saved'=>'Đã cập nhật giá SALE và lịch áp dụng trên WooCommerce.','sale_cleared'=>'Đã gỡ giá SALE khỏi sản phẩm.'][$notice] ?? 'Thao tác đã hoàn tất.'); ?></div><?php endif; ?>
          <?php if($tab==='overview'): ?>
            <div class="mpmc-stats"><div class="mpmc-stat"><small>Voucher đang hoạt động</small><strong><?php echo esc_html($active); ?></strong></div><div class="mpmc-stat"><small>Đơn hàng 30 ngày</small><strong><?php echo esc_html($orders30); ?></strong></div><div class="mpmc-stat"><small>Doanh thu 30 ngày</small><strong><?php echo wp_kses_post($this->money($sales30)); ?></strong></div><div class="mpmc-stat"><small>Đơn có sử dụng voucher</small><strong><?php echo esc_html($couponOrders); ?></strong></div></div>
            <div class="mpmc-panel"><div class="mpmc-feature"><div><h3>Trung tâm khuyến mãi</h3><p class="mpmc-muted">Tạo mã giảm giá áp dụng trực tiếp tại giỏ hàng và thanh toán WooCommerce.</p></div><a class="mpmc-btn mpmc-primary" href="<?php echo esc_url($this->url('vouchers')); ?>">+ Tạo voucher</a></div></div>
            <div class="mpmc-panel"><h3>Hiệu quả ưu đãi trong 30 ngày</h3><div class="mpmc-stats" style="margin:0"><div><small class="mpmc-muted">Tổng giảm giá ghi nhận</small><strong style="font-size:20px"><?php echo wp_kses_post($this->money($discount30)); ?></strong></div><div><small class="mpmc-muted">Sản phẩm đang SALE</small><strong style="font-size:20px"><?php echo esc_html(count($sale_products)); ?></strong></div></div></div>
          <?php elseif($tab==='vouchers'): ?>
            <div class="mpmc-panel"><h3><?php echo $editing?'Chỉnh sửa voucher':'Tạo voucher mới'; ?></h3><?php echo $this->coupon_form($editing); ?></div>
            <div class="mpmc-panel"><div class="mpmc-feature"><h3>Danh sách voucher</h3><span class="mpmc-muted"><?php echo esc_html(count($coupons)); ?> mã gần nhất</span></div><div class="mpmc-tablewrap"><table class="mpmc-table"><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Đã dùng</th><th>Hạn dùng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
            <?php if(!$coupons): ?><tr><td colspan="6" class="mpmc-empty">Chưa có voucher. Tạo mã đầu tiên để bắt đầu.</td></tr><?php else: foreach($coupons as $c): $expired=$c->get_date_expires() && $c->get_date_expires()->getTimestamp()<$now; $isactive=$c->get_status()==='publish'&&!$expired; ?><tr><td><span class="mpmc-code"><?php echo esc_html($c->get_code()); ?></span></td><td><?php echo esc_html($c->get_amount().($c->get_discount_type()==='percent'?'%':'đ')); ?></td><td><?php echo esc_html($c->get_usage_count()); ?><?php echo $c->get_usage_limit()?' / '.esc_html($c->get_usage_limit()):''; ?></td><td><?php echo $c->get_date_expires()?esc_html($c->get_date_expires()->date_i18n('d/m/Y')):'Không giới hạn'; ?></td><td><span class="mpmc-pill <?php echo $isactive?'':'off'; ?>"><?php echo $isactive?'Đang hoạt động':($expired?'Hết hạn':'Bản nháp'); ?></span></td><td><div class="mpmc-actions"><a class="mpmc-link" href="<?php echo esc_url($this->url('vouchers',['edit'=>$c->get_id()])); ?>">Sửa</a><form class="mpmc-inline" method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" onsubmit="return confirm('Xóa voucher này khỏi WooCommerce?')"><input type="hidden" name="action" value="mondopet_mc_delete_coupon"><input type="hidden" name="coupon_id" value="<?php echo esc_attr($c->get_id()); ?>"><?php wp_nonce_field('mondopet_mc_delete_coupon_'.$c->get_id()); ?><button class="mpmc-danger" type="submit">Xóa</button></form></div></td></tr><?php endforeach; endif; ?>
            </tbody></table></div></div>
          <?php elseif($tab==='sales'): ?>
            <div class="mpmc-panel"><h3>Tạo / lên lịch giá SALE</h3><p class="mpmc-muted">Chọn sản phẩm hoặc từng phân loại (ví dụ 50g, 100g, 200g). Giá được lưu trực tiếp vào WooCommerce; website tự hiển thị nhãn SALE theo giá khuyến mãi.</p><form class="mpmc-form" method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>"><input type="hidden" name="action" value="mondopet_mc_save_sale"><?php wp_nonce_field('mondopet_mc_save_sale'); ?><div class="mpmc-formgrid"><label>Sản phẩm / phân loại<select name="product_id" required><option value="">Chọn sản phẩm</option><?php foreach($products as $pr): ?><option value="<?php echo esc_attr($pr->get_id()); ?>"><?php echo esc_html($pr->get_name().' — '.($pr->get_sku()?:'Không SKU').' — Giá gốc '.wp_strip_all_tags($this->money($pr->get_regular_price()))); ?></option><?php endforeach; ?></select></label><label>Giá khuyến mãi (đ)<input required type="number" min="1" step="1" name="sale_price" placeholder="Nhập giá SALE"></label><label>Bắt đầu từ<input type="date" name="sale_from"><small>Để trống nếu áp dụng ngay.</small></label><label>Kết thúc vào<input type="date" name="sale_to"><small>Để trống nếu không đặt ngày kết thúc.</small></label></div><button class="mpmc-btn mpmc-primary" type="submit">Lưu chương trình SALE</button></form></div>
            <div class="mpmc-panel"><h3>Sản phẩm đang giảm giá</h3><div class="mpmc-tablewrap"><table class="mpmc-table"><thead><tr><th>Sản phẩm / phân loại</th><th>Giá gốc</th><th>Giá SALE</th><th>Thời gian</th><th>Thao tác</th></tr></thead><tbody><?php if(!$sale_products): ?><tr><td colspan="5" class="mpmc-empty">Chưa có sản phẩm nào được đặt giá SALE.</td></tr><?php else: foreach($sale_products as $p): ?><tr><td><div class="mpmc-product"><?php echo $p->get_image('thumbnail'); ?><strong><?php echo esc_html($p->get_name()); ?></strong></div></td><td><?php echo wp_kses_post($this->money($p->get_regular_price())); ?></td><td><strong><?php echo wp_kses_post($this->money($p->get_sale_price())); ?></strong></td><td><?php $from=$p->get_date_on_sale_from();$to=$p->get_date_on_sale_to(); echo esc_html(($from?$from->date_i18n('d/m/Y'):'Ngay lập tức').' – '.($to?$to->date_i18n('d/m/Y'):'Không đặt hạn')); ?></td><td><form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" onsubmit="return confirm('Gỡ giá SALE của sản phẩm này?')"><input type="hidden" name="action" value="mondopet_mc_clear_sale"><input type="hidden" name="product_id" value="<?php echo esc_attr($p->get_id()); ?>"><?php wp_nonce_field('mondopet_mc_clear_sale_'.$p->get_id()); ?><button class="mpmc-danger" type="submit">Gỡ SALE</button></form></td></tr><?php endforeach; endif; ?></tbody></table></div></div>
          <?php elseif($tab==='reports'): ?>
            <div class="mpmc-stats"><div class="mpmc-stat"><small>Đơn hàng 30 ngày</small><strong><?php echo esc_html($orders30); ?></strong></div><div class="mpmc-stat"><small>Đơn dùng voucher</small><strong><?php echo esc_html($couponOrders); ?></strong></div><div class="mpmc-stat"><small>Doanh thu 30 ngày</small><strong><?php echo wp_kses_post($this->money($sales30)); ?></strong></div><div class="mpmc-stat"><small>Giảm giá đã ghi nhận</small><strong><?php echo wp_kses_post($this->money($discount30)); ?></strong></div></div>
            <div class="mpmc-panel"><h3>Ghi chú dữ liệu</h3><p class="mpmc-muted">Báo cáo lấy đơn hàng WooCommerce trong 30 ngày gần nhất. “Đơn dùng voucher” được đếm từ mã coupon gắn trong đơn. Doanh thu là tổng giá trị đơn hàng trong phạm vi thống kê, không phải lợi nhuận.</p></div>
          <?php else: ?><div class="mpmc-panel">Không tìm thấy mục này.</div><?php endif; ?>
        </div><?php return ob_get_clean();
    }
}
new MondoPet_Marketing_Center();
