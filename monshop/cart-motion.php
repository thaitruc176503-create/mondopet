<?php
/* Lucian UX/UI Prompt #442 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#442 */
defined('ABSPATH') || exit;
function mp442_cart_link(){
 $count=WC()->cart?WC()->cart->get_cart_contents_count():0;
 return '<a class="cartlink u442-cart" href="'.esc_url(wc_get_cart_url()).'" aria-label="'.esc_attr(sprintf('Giỏ hàng, %d sản phẩm',$count)).'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8zM9 7V6a3 3 0 0 1 6 0v1"/></svg><span class="u442-cart-label">Giỏ hàng</span><span class="u442-bd" aria-hidden="true">'.intval($count).'</span></a>';
}
add_filter('woocommerce_add_to_cart_fragments',function($fragments){$fragments['a.u442-cart']=mp442_cart_link();return $fragments;});
// Native form submissions still use the original WooCommerce form handler, stock validation and redirects.
add_action('woocommerce_add_to_cart',function($key,$product_id,$quantity,$variation_id,$variation,$data){
 if(wp_doing_ajax()||defined('REST_REQUEST')&&REST_REQUEST||mp_post('mp_now')||!WC()->session||mp_locked()&&!mp_staff()&&!mp_test_customer())return;
 $requested=absint(mp_post('add-to-cart')?:mp_get('add-to-cart'));
 if(!$requested||!in_array($requested,[(int)$product_id,(int)$variation_id],true))return;
 $p=wc_get_product($variation_id?:$product_id);if(!$p)return;
 $img=wp_get_attachment_image_url($p->get_image_id(),'woocommerce_thumbnail')?:wc_placeholder_img_src('woocommerce_thumbnail');
 WC()->session->set('mp442_added',['id'=>(int)$product_id,'image'=>esc_url_raw($img),'time'=>time()]);
},20,6);
function mp442_flash(){
 if(!WC()->session)return [];
 $data=WC()->session->get('mp442_added',[]);WC()->session->__unset('mp442_added');
 return is_array($data)&&!empty($data['time'])&&time()-(int)$data['time']<120?$data:[];
}
