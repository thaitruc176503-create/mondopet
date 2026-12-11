<?php
/**
 * Plugin Name: MondoPet Address Book
 * Description: Saves customer delivery addresses as reusable cards on checkout and in the customer account.
 * Version: 1.0.5
 * Author: MondoPet
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }


// Add a clear order entry inside the customer account menu.
add_action( 'init', function () {
    add_rewrite_endpoint( 'dat-hang', EP_ROOT | EP_PAGES );
    if ( ! get_option( 'mpab_rewrite_flushed_101' ) ) {
        flush_rewrite_rules( false );
        update_option( 'mpab_rewrite_flushed_101', 1 );
    }
}, 20 );

add_filter( 'woocommerce_account_menu_items', function ( $items ) {
    $result = array();
    foreach ( $items as $key => $label ) {
        $result[ $key ] = $label;
        if ( 'dashboard' === $key ) { $result['dat-hang'] = 'Đặt hàng'; }
    }
    if ( ! isset( $result['dat-hang'] ) ) { $result = array( 'dat-hang' => 'Đặt hàng' ) + $result; }
    return $result;
}, 30 );

add_action( 'woocommerce_account_dat-hang_endpoint', function () {
    echo '<section class="mpab-order"><span>MONDOPET · SHOP</span><h2>Bắt đầu một đơn hàng mới</h2><p>Chọn món ngon cho bé, thêm vào giỏ hàng rồi xác nhận thông tin nhận hàng. Địa chỉ đã lưu sẽ xuất hiện để bạn chọn nhanh.</p><a href="' . esc_url( home_url( '/cua-hang/' ) ) . '">Khám phá sản phẩm &amp; đặt hàng <b>→</b></a></section>';
} );

function mpab_get_addresses( $user_id ) {
    $items = get_user_meta( $user_id, '_mpab_saved_addresses', true );
    return is_array( $items ) ? array_values( $items ) : array();
}

function mpab_address_summary( $a ) {
    $parts = array_filter( array(
        $a['address_1'] ?? '', $a['address_2'] ?? '',
        $a['ward'] ?? '', $a['city'] ?? '', $a['state'] ?? '',
    ) );
    return implode( ', ', $parts );
}

function mpab_frontend_assets_needed() {
    return ( function_exists( 'is_page' ) && is_page( array( 52, 53 ) ) )
        || ( function_exists( 'is_checkout' ) && is_checkout() )
        || ( function_exists( 'is_account_page' ) && is_account_page() );
}

add_shortcode( 'mpab_checkout_addresses', function () {
    if ( ! is_user_logged_in() ) {
        return '<section class="mpab-panel"><div class="mpab-heading"><span>ĐỊA CHỈ NHẬN HÀNG</span><h3>Lưu địa chỉ để đặt hàng nhanh hơn</h3></div><p class="mpab-help">Đăng nhập tài khoản trước khi điền thông tin để MondoPet lưu địa chỉ cho những lần mua sau.</p><a class="mpab-login" href="' . esc_url( home_url( '/tai-khoan/' ) ) . '">Đăng nhập / Tạo tài khoản →</a></section>';
    }
    return '<section class="mpab-panel"><div class="mpab-heading"><span>MONDOPET · ADDRESS BOOK</span><h3>Địa chỉ nhận hàng</h3><p class="mpab-help">Chọn thẻ đã lưu hoặc điền thông tin bên dưới. Địa chỉ mới sẽ tự động lưu vào tài khoản.</p></div><div class="mpab-cards"></div><label class="mpab-label">Tên thẻ địa chỉ<input type="text" class="mpab-label-input" maxlength="40" value="Nhà riêng" placeholder="Ví dụ: Nhà riêng, Công ty"></label><p class="mpab-status" aria-live="polite">Thông tin sẽ được lưu tự động khi bạn điền đủ địa chỉ.</p></section>';
} );

// Inline output avoids theme/footer and asset-optimizer timing issues on the checkout block.
add_action( 'wp_head', function () {
    if ( is_admin() || ! mpab_frontend_assets_needed() ) { return; }
    $file = __DIR__ . '/assets/address-book.css';
    if ( is_readable( $file ) ) {
        $css = file_get_contents( $file );
        if ( false !== $css ) { echo "\n<style id=\"mondopet-address-book-css\">\n" . $css . "\n</style>\n"; }
    }
}, 99 );

add_action( 'wp_footer', function () {
    if ( is_admin() || ! ( ( function_exists( 'is_page' ) && is_page( 52 ) ) || ( function_exists( 'is_checkout' ) && is_checkout() ) ) ) { return; }
    $user_id = get_current_user_id();
    $config = array(
        'ajaxUrl' => admin_url( 'admin-ajax.php' ),
        'nonce' => wp_create_nonce( 'mpab_save_address' ),
        'loggedIn' => is_user_logged_in(),
        'addresses' => $user_id ? mpab_get_addresses( $user_id ) : array(),
        'accountUrl' => home_url( '/tai-khoan/' ),
    );
    $js_file = __DIR__ . '/assets/address-book.js';
    if ( ! is_readable( $js_file ) ) { return; }
    $js = file_get_contents( $js_file );
    if ( false === $js ) { return; }
    echo "\n<script id=\"mondopet-address-book-data\">window.MPAB=" . wp_json_encode( $config, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . ";</script>\n";
    echo "<script id=\"mondopet-address-book-js\">\n" . $js . "\n</script>\n";
}, 99 );

add_action( 'wp_ajax_mpab_save_address', function () {
    check_ajax_referer( 'mpab_save_address', 'nonce' );
    if ( ! is_user_logged_in() ) { wp_send_json_error( array( 'message' => 'Vui lòng đăng nhập để lưu địa chỉ.' ), 401 ); }
    $keys = array( 'first_name', 'last_name', 'phone', 'address_1', 'address_2', 'ward', 'city', 'state', 'postcode', 'country' );
    $address = array();
    foreach ( $keys as $key ) {
        $raw = isset( $_POST[ $key ] ) ? wp_unslash( $_POST[ $key ] ) : '';
        $address[ $key ] = ( 'phone' === $key || 'postcode' === $key ) ? sanitize_text_field( $raw ) : sanitize_text_field( $raw );
    }
    $label = isset( $_POST['label'] ) ? sanitize_text_field( wp_unslash( $_POST['label'] ) ) : '';
    $label = $label ? ( function_exists( 'mb_substr' ) ? mb_substr( $label, 0, 40 ) : substr( $label, 0, 40 ) ) : 'Địa chỉ nhận hàng';
    if ( empty( $address['first_name'] ) || empty( $address['phone'] ) || empty( $address['address_1'] ) || ( empty( $address['city'] ) && empty( $address['state'] ) ) ) {
        wp_send_json_error( array( 'message' => 'Điền tên, số điện thoại, địa chỉ và tỉnh/thành để lưu.' ), 422 );
    }
    if ( empty( $address['country'] ) ) { $address['country'] = 'VN'; }
    $address['label'] = $label;
    $address['updated_at'] = current_time( 'mysql' );
    $user_id = get_current_user_id();
    $addresses = mpab_get_addresses( $user_id );
    $fingerprint = md5( wp_json_encode( array_map( 'strtolower', array_map( 'trim', $address ) ) ) );
    $found = false;
    foreach ( $addresses as $i => $existing ) {
        $old = $existing;
        unset( $old['label'], $old['updated_at'], $old['created_at'] );
        $old_fingerprint = md5( wp_json_encode( array_map( 'strtolower', array_map( 'trim', $old ) ) ) );
        if ( $old_fingerprint === $fingerprint || ( ( $existing['address_1'] ?? '' ) === $address['address_1'] && ( $existing['phone'] ?? '' ) === $address['phone'] ) ) {
            $address['created_at'] = $existing['created_at'] ?? current_time( 'mysql' );
            $addresses[ $i ] = $address;
            $found = true;
            break;
        }
    }
    if ( ! $found ) {
        $address['created_at'] = current_time( 'mysql' );
        array_unshift( $addresses, $address );
        $addresses = array_slice( $addresses, 0, 8 );
    }
    update_user_meta( $user_id, '_mpab_saved_addresses', array_values( $addresses ) );

    // Keep WooCommerce's default shipping fields in sync for the next checkout.
    foreach ( array( 'first_name', 'last_name', 'address_1', 'address_2', 'city', 'state', 'postcode', 'country' ) as $key ) {
        update_user_meta( $user_id, 'shipping_' . $key, $address[ $key ] );
    }
    update_user_meta( $user_id, 'billing_first_name', $address['first_name'] );
    update_user_meta( $user_id, 'billing_last_name', $address['last_name'] );
    update_user_meta( $user_id, 'billing_phone', $address['phone'] );
    update_user_meta( $user_id, 'shipping_phone', $address['phone'] );
    wp_send_json_success( array( 'addresses' => mpab_get_addresses( $user_id ), 'message' => 'Đã tự động lưu địa chỉ.' ) );
} );

add_action( 'woocommerce_account_dashboard', function () {
    if ( ! is_user_logged_in() ) { return; }
    $addresses = mpab_get_addresses( get_current_user_id() );
    echo '<section class="mpab-account"><h3>Địa chỉ nhận hàng đã lưu</h3>';
    if ( empty( $addresses ) ) {
        echo '<p>Bạn chưa có địa chỉ đã lưu. Khi điền thông tin nhận hàng ở bước thanh toán, MondoPet sẽ tự động lưu để bạn dùng cho lần sau.</p>';
    } else {
        echo '<div class="mpab-account-grid">';
        foreach ( $addresses as $a ) {
            echo '<article class="mpab-account-card"><strong>' . esc_html( $a['label'] ?? 'Địa chỉ nhận hàng' ) . '</strong><span>' . esc_html( trim( ( $a['first_name'] ?? '' ) . ' ' . ( $a['last_name'] ?? '' ) ) ) . ' · ' . esc_html( $a['phone'] ?? '' ) . '</span><p>' . esc_html( mpab_address_summary( $a ) ) . '</p></article>';
        }
        echo '</div>';
    }
    echo '</section>';
}, 25 );
