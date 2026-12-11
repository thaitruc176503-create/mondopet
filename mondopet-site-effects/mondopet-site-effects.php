<?php
/**
 * Plugin Name: MondoPet Site Effects
 * Description: Site-wide snow, pet peek animations and scroll reveals for the MondoPet storefront.
 * Version: 1.0.6
 * Author: MondoPet
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'wp_enqueue_scripts', function () {
    if ( is_admin() ) { return; }
    $base = plugin_dir_url( __FILE__ );
    wp_enqueue_style( 'mondopet-site-effects', $base . 'assets/site-effects.css', array(), '1.0.6' );
    // Load in the document head so the global effects initialize independently
    // of the active theme's footer/template-part rendering.
    wp_enqueue_script( 'mondopet-site-effects', $base . 'assets/site-effects.js', array(), '1.0.6', false );
    wp_add_inline_script( 'mondopet-site-effects', 'window.MPFX_HOME = ' . ( is_front_page() ? 'true' : 'false' ) . ';', 'before' );
}, 30 );
