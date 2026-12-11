<?php
/**
 * Plugin Name: MondoPet Mobile Bottom Navigation
 * Description: Fixed four-column mobile navigation for the MondoPet storefront.
 * Version: 1.0.0
 * Author: MondoPet
 */
if (!defined('ABSPATH')) exit;

add_action('wp_footer', function () {
    if (is_admin() || is_customize_preview()) return;
    $items = [
        ['label' => 'Trang chủ', 'url' => home_url('/'), 'key' => 'home', 'icon' => '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'],
        ['label' => 'Cửa hàng', 'url' => home_url('/cua-hang/'), 'key' => 'shop', 'icon' => '<path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>'],
        ['label' => 'Giỏ hàng', 'url' => home_url('/gio-hang/'), 'key' => 'cart', 'icon' => '<path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 7H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>'],
        ['label' => 'Tài khoản', 'url' => home_url('/tai-khoan/'), 'key' => 'account', 'icon' => '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'],
    ];
    $path = trim(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');
    $active = 'home';
    if (strpos($path, 'cua-hang') === 0 || strpos($path, 'danh-muc-san-pham') === 0 || strpos($path, 'san-pham') === 0) $active = 'shop';
    elseif (strpos($path, 'gio-hang') === 0 || strpos($path, 'thanh-toan') === 0) $active = 'cart';
    elseif (strpos($path, 'tai-khoan') === 0) $active = 'account';
    $count = function_exists('WC') && WC()->cart ? WC()->cart->get_cart_contents_count() : 0;
    ?>
    <nav class="mondopet-mobile-nav" aria-label="Điều hướng cửa hàng">
      <?php foreach ($items as $item): $is_active = $active === $item['key']; ?>
        <a class="mp-nav-item <?php echo $is_active ? 'is-active' : ''; ?>" href="<?php echo esc_url($item['url']); ?>" <?php echo $is_active ? 'aria-current="page"' : ''; ?>>
          <span class="mp-nav-icon-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><?php echo $item['icon']; ?></svg>
            <?php if ($item['key'] === 'cart' && $count > 0): ?><span class="mp-cart-count"><?php echo esc_html($count > 99 ? '99+' : $count); ?></span><?php endif; ?>
          </span>
          <span class="mp-nav-label"><?php echo esc_html($item['label']); ?></span>
        </a>
      <?php endforeach; ?>
    </nav>
    <style id="mondopet-mobile-nav-css">
      .mondopet-mobile-nav{display:none}
      @media (max-width:767px){
        body{padding-bottom:calc(66px + env(safe-area-inset-bottom, 0px)) !important}
        .mondopet-mobile-nav{position:fixed;left:0;right:0;bottom:0;z-index:999;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));height:62px;padding:5px 8px calc(5px + env(safe-area-inset-bottom, 0px));box-sizing:content-box;background:rgba(255,253,249,.96);border-top:1px solid rgba(111,82,60,.12);box-shadow:0 -5px 22px rgba(65,45,30,.09);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);font-family:inherit}
        .mondopet-mobile-nav .mp-nav-item{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#82766d;text-decoration:none!important;font-size:10px;font-weight:600;line-height:1.15;-webkit-tap-highlight-color:transparent}
        .mondopet-mobile-nav .mp-nav-icon-wrap{position:relative;display:flex;align-items:center;justify-content:center;width:29px;height:29px}
        .mondopet-mobile-nav svg{display:block;width:23px;height:23px}
        .mondopet-mobile-nav .mp-nav-item.is-active{color:#168f89}
        .mondopet-mobile-nav .mp-nav-item.is-active .mp-nav-icon-wrap:before{content:"";position:absolute;inset:0;border-radius:11px;background:rgba(22,143,137,.10)}
        .mondopet-mobile-nav .mp-nav-item.is-active svg{position:relative;stroke-width:2.1}
        .mondopet-mobile-nav .mp-nav-label{white-space:nowrap}
        .mondopet-mobile-nav .mp-cart-count{position:absolute;top:-4px;right:-7px;z-index:2;min-width:15px;height:15px;padding:0 3px;border-radius:99px;background:#b66d43;color:#fff;font-size:9px;font-weight:700;line-height:15px;text-align:center;box-sizing:border-box}
      }
      @media (min-width:768px){.mondopet-mobile-nav{display:none!important}}
    </style>
    <?php
}, 99);
