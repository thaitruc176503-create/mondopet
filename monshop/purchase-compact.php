<?php
/** Compact cart and checkout presentation; no change to order, coupon or stock processing. */
defined('ABSPATH') || exit;
function mp139_review_context(){
 if(!function_exists('is_checkout'))return false;
 if(isset($_GET['wc-ajax'])&&is_string($_GET['wc-ajax'])&&$_GET['wc-ajax']==='update_order_review')return true;
 return !is_admin()&&mp_address_checkout_view();
}
add_filter('woocommerce_cart_item_name',function($name,$item,$key){
 if(!mp139_review_context()||empty($item['data'])||!($item['data'] instanceof WC_Product))return $name;
 $p=$item['data'];return '<span class="mp139-review-photo" aria-hidden="true">'.$p->get_image('woocommerce_thumbnail',['loading'=>'lazy','alt'=>'']).'</span><span class="mp139-review-name">'.$name.'</span>';
},30,3);
add_filter('woocommerce_cart_item_subtotal',function($html,$item,$key){
 if(!mp139_review_context()&&(!function_exists('is_cart')||!is_cart()))return $html;
 if(!empty($item['_mptr_gift'])||empty($item['data'])||!WC()->cart)return $html;
 $p=$item['data'];$regular=$p->get_regular_price();$price=$p->get_price();$qty=(int)$item['quantity'];
 if($regular===''||$price===''||$qty<1||(float)$regular<=(float)$price)return $html;
 $orig=WC()->cart->display_prices_including_tax()?wc_get_price_including_tax($p,['qty'=>$qty,'price'=>(float)$regular]):wc_get_price_excluding_tax($p,['qty'=>$qty,'price'=>(float)$regular]);
 return '<span class="mp139-sale-total"><del>'.wc_price($orig).'</del><span>'.$html.'</span></span>';
},30,3);
add_action('wp_enqueue_scripts',function(){
 if(!function_exists('is_cart')||!is_cart())return;
 wp_enqueue_style('mp139-cart',plugins_url('purchase-compact.css',__FILE__),[],'1.3.10');
 wp_enqueue_script('mp139-cart',plugins_url('purchase-compact.js',__FILE__),['jquery','wc-cart'],'1.3.10',true);
},31);
