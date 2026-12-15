<?php
defined('ABSPATH')||exit;
$view=mp_get('mp');$pet=mp_get('pet');$cat=mp_get('cat');$q=mp_get('q');$sort=mp_get('sort');
$mp_profile=mp_profile_shell()&&$view!=='track';
if($mp_profile&&function_exists('mpp_prepare_profile'))mpp_prepare_profile();
$home=!$view&&(is_front_page()||is_home());
$cats=['thuc-an'=>'Thức ăn','banh-thuong'=>'Bánh thưởng','ve-sinh'=>'Vệ sinh','do-choi'=>'Đồ chơi','phu-kien'=>'Phụ kiện','cham-soc'=>'Chăm sóc'];
if(is_cart()||is_checkout()||is_account_page())wp_enqueue_script('wc-country-select');
if(is_cart())wp_enqueue_script('wc-cart');if(is_checkout())wp_enqueue_script('wc-checkout');
$mp442_catalog=$home||$view==='shop'||is_shop()||is_product_taxonomy();
if($mp442_catalog)wp_enqueue_script('wc-add-to-cart');
wp_enqueue_style('mp-cart-motion',plugins_url('cart-motion.css',__FILE__),[],'1.3.8');
wp_enqueue_script('mp-cart-motion',plugins_url('cart-motion.js',__FILE__),$mp442_catalog?['jquery','wc-add-to-cart']:['jquery'],'1.3.8',true);
$mp442_flash=mp442_flash();
wp_enqueue_style('mp-customer-layout',plugins_url('customer-layout.css',__FILE__),[],'1.3.13');
wp_enqueue_script('mp-customer-layout',plugins_url('customer-layout.js',__FILE__),[],'1.3.11',true);
?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><?php wp_head();?><link rel="stylesheet" href="<?=mp_asset('style.css')?>"><link rel="stylesheet" href="<?=mp_asset('lucian.css').'?v=1.3.14'?>"><script defer src="<?=mp_asset('lucian.js').'?v=1.3.14'?>"></script><link rel="stylesheet" href="<?=mp_asset('studio.css').'?v=1.3.14'?>"><script defer src="<?=mp_asset('studio.js')?>"></script></head><body <?php body_class('mp woocommerce mp-lucian boutique');?>>
<details class="bar shop-news"><summary><span>Miễn phí giao hàng toàn quốc</span> <?=mp_glyph('down')?></summary><div>Miễn phí giao hàng toàn quốc · Thanh toán khi nhận hàng · <a href="<?=mp_link(['mp'=>'track'])?>">Theo dõi đơn SPX</a></div></details>
<header class="top"><div class="shell row"><a class="logo" href="<?=mp_link()?>"><img alt="Mondo PANI" src="<?=mp_asset('logo-header.webp')?>"></a>
<form class="search u233" action="<?=mp_link()?>"><input type="hidden" name="mp" value="shop"><input aria-label="Tìm sản phẩm" type="search" name="q" placeholder="Tìm món ngon, đồ chơi cho bé…" value="<?=esc_attr($q)?>"><button>Tìm</button><div class="suggest" hidden><?php foreach(array_slice($cats,0,4) as $term=>$label):?><a href="<?=mp_link(['mp'=>'shop','cat'=>$term])?>"><?=esc_html($label)?></a><?php endforeach;?></div></form>
<a class="mp-track-link" href="<?=mp_link(['mp'=>'track'])?>">Tra đơn</a><a class="wide" href="<?=esc_url(mp_profile_url())?>">Tài khoản</a><?=mp442_cart_link()?></div></header>
<p class="u442-live" role="status" aria-live="polite"></p><?php if($mp442_flash&&!is_checkout()):?><span class="u442-flash" hidden data-product="<?=absint($mp442_flash['id'])?>" data-image="<?=esc_url($mp442_flash['image'])?>"></span><?php endif;?>
<main class="shell">
<?php if(mp_test_customer()):?><div class="row preview"><strong>🧪 Cửa hàng thử nghiệm · Không thu tiền, không giao hàng thật</strong><a href="<?=esc_url(home_url('/?mpe_join=1'))?>">Vòng quay &amp; cuộc đua →</a></div><?php endif;?>
<?php if(mp_staff()):?><div class="row preview"><a href="<?=mp_link(['mp'=>'seller'])?>">← Seller Center</a> <?=mp_locked()?'Xem trước · Chưa mở bán':''?></div><?php endif;?>
<?php if(!$mp_profile&&($home||$view==='shop'||is_shop()||is_product_taxonomy())):?>
<nav class="chips"><?php foreach([''=>'Tất cả','cho'=>'Cho chó','meo'=>'Cho mèo'] as $s=>$name)echo '<a class="'.($pet===$s&&!$cat?'on':'').'" href="'.mp_link(['mp'=>'shop','pet'=>$s]).'">'.$name.'</a>';
foreach($cats as $s=>$name)echo '<a class="'.($cat===$s?'on':'').'" href="'.mp_link(['mp'=>'shop','cat'=>$s,'pet'=>$pet]).'">'.$name.'</a>';?></nav>
<?php if($home):?><div class="team-title"><h2><span>Hôm nay</span> <span>mua gì</span> <em>cho bé?</em></h2><a href="<?=mp_link(['mp'=>'shop','sort'=>'sale'])?>">Đang giảm giá <?=mp_glyph('out')?></a></div><div class="u231"><div class="pair"><?php mp_posters();?></div></div><?php endif;?>
<div class="row section"><h1><?=esc_html($q?'Tìm “'.$q.'”':($cats[$cat]??(['cho'=>'Dành cho chó','meo'=>'Dành cho mèo'][$pet]??(is_product_taxonomy()?single_term_title('',false):'Gợi ý cho bé'))))?></h1>
<form action="<?=mp_link()?>"><input type="hidden" name="mp" value="shop"><?php foreach(compact('pet','cat','q') as $key=>$v)echo '<input type="hidden" name="'.$key.'" value="'.esc_attr($v).'">';?><select name="sort" aria-label="Sắp xếp" onchange="this.form.submit()"><?php foreach([''=>'Mới nhất','popular'=>'Bán chạy','sale'=>'Đang giảm giá','asc'=>'Giá tăng dần','desc'=>'Giá giảm dần'] as $v=>$l)echo '<option value="'.$v.'" '.selected($v,$sort,false).'>'.$l.'</option>';?></select></form></div>
<?php
$page=max(1,absint(mp_get('pg')));$args=['post_type'=>'product','post_status'=>'publish','posts_per_page'=>20,'paged'=>$page,'s'=>$q,'tax_query'=>[['taxonomy'=>'product_visibility','field'=>'name','terms'=>['exclude-from-catalog'],'operator'=>'NOT IN']]];
foreach([$pet,$cat] as $term)if($term)$args['tax_query'][]=['taxonomy'=>'product_cat','field'=>'slug','terms'=>$term];
if(is_product_taxonomy())$args['tax_query'][]=['taxonomy'=>get_queried_object()->taxonomy,'terms'=>get_queried_object_id()];
if(in_array($sort,['asc','desc','popular'])){$args['meta_key']=$sort==='popular'?'total_sales':'_price';$args['orderby']='meta_value_num';$args['order']=$sort==='asc'?'ASC':'DESC';}
if($sort==='sale')$args['post__in']=array_merge([0],wc_get_product_ids_on_sale());
$loop=new WP_Query($args);wc_print_notices();
if(!$loop->have_posts()){echo '<div class="box empty">'.($home?'Laiky và Mơ đang chuẩn bị kệ hàng.':'Chưa có sản phẩm phù hợp. <a href="'.mp_link().'">Xem tất cả</a>').(mp_staff()?' <a class="cta" href="'.mp_link(['mp'=>'seller','tab'=>'products']).'">Thêm sản phẩm</a>':'').'</div>';}
echo '<div class="grid">';
while($loop->have_posts()):$loop->the_post();$p=wc_get_product(get_the_ID());if(!$p||!$p->is_visible())continue;?>
<article class="card"><a href="<?=esc_url($p->get_permalink())?>"><?=$p->get_image('woocommerce_thumbnail')?><h3><?=esc_html($p->get_name())?></h3></a><strong><?=$p->get_price_html()?></strong><div class="row"><small><?=$p->is_in_stock()?'Còn hàng':'Hết hàng'?></small><?php $mp442_ajax=$p->is_type('simple')&&$p->supports('ajax_add_to_cart')&&$p->is_purchasable()&&$p->is_in_stock()&&!mp_locked();?><a class="cta u442-add<?=$mp442_ajax?' add_to_cart_button ajax_add_to_cart':''?>" href="<?=esc_url($p->add_to_cart_url())?>" data-product_id="<?=absint($p->get_id())?>" data-quantity="1" aria-label="<?=esc_attr($p->add_to_cart_description())?>"<?=$mp442_ajax?' rel="nofollow"':''?>><?=esc_html($p->add_to_cart_text())?></a></div></article>
<?php endwhile;wp_reset_postdata();echo '</div><div class="pager">'.wp_kses_post(paginate_links(['base'=>add_query_arg('pg','%#%'),'format'=>'','total'=>$loop->max_num_pages,'current'=>$page])).'</div>';
elseif(!$mp_profile&&is_product()):while(have_posts()):the_post();woocommerce_breadcrumb();wc_get_template_part('content','single-product');endwhile;
elseif($mp_profile||is_cart()||is_checkout()||is_account_page()||$view==='track'):
$title=$view==='track'?(mp_get('order')!==''?'Chi tiết đơn hàng':'Đơn hàng của bạn'):(is_cart()?'Giỏ hàng':(is_checkout()&&!is_wc_endpoint_url('order-received')&&!is_wc_endpoint_url('order-pay')?'Xác nhận đơn hàng':get_the_title(get_queried_object_id())));echo '<h1'.($mp_profile?' class="mp-profile-page-title"':'').'>'.esc_html($mp_profile?'Tài khoản của bạn':$title).'</h1><div class="box'.($mp_profile?' mp-account-profile-box':'').'">';
if($view==='track'){if(mp_get('order')!=='')mp141_order_detail(absint(mp_get('order')));else mp141_customer_orders();}elseif($mp_profile){
 // Existing Team Add-on mounts its real profile at this WooCommerce wrapper. No old dashboard HTML is emitted.
 echo '<div class="woocommerce mpp-account-layout mp-profile-shell"><div class="woocommerce-MyAccount-content" hidden style="display:none"></div><div class="mp-profile-placeholder" role="status"><span class="mp-profile-skeleton" aria-hidden="true"></span><strong>Đang tải hồ sơ MondoPet…</strong></div><noscript><p>Vui lòng bật JavaScript để xem hồ sơ. <a href="'.mp_link(['mp'=>'track']).'">Đơn hàng của bạn</a></p></noscript></div>';
 }else echo do_shortcode(is_cart()?'[woocommerce_cart]':(is_checkout()?'[woocommerce_checkout]':'[woocommerce_my_account]'));echo '</div>';
elseif($view==='claim'):
if(mp_post('send')&&wp_verify_nonce(mp_post('token'),'mpclaim')){
 $id=absint(mp_post('order'));$order=wc_get_order($id);$url=esc_url_raw(mp_post('video'),['https']);
 if($order&&$order instanceof WC_Order&&is_email(mp_post('email'))&&strcasecmp($order->get_billing_email(),mp_post('email'))===0&&$url&&mp_post('desc')&&!get_transient('mp_claim_'.$id)){
 $res=wp_insert_post(['post_type'=>'mp_claim','post_status'=>'private','post_title'=>'Đơn #'.$id,'post_content'=>sanitize_textarea_field(wp_unslash($_POST['desc'])),'meta_input'=>['_video'=>$url,'_order'=>$id]]);
 if($res){set_transient('mp_claim_'.$id,1,300);$order->add_order_note('Có khiếu nại mới trong Seller Center.');echo '<p class="preview">Đã nhận yêu cầu #'.intval($res).'</p>';}else echo '<p>Chưa lưu được. Vui lòng thử lại.</p>';
 }else echo '<p>Kiểm tra mã đơn, email và đường dẫn video. Nếu vừa gửi, vui lòng chờ 5 phút.</p>';
}?>
<form class="box edit" method="post"><h1>Hỗ trợ đơn hàng</h1><?php wp_nonce_field('mpclaim','token');?><label>Mã đơn<input required name="order" type="number" value="<?=esc_attr(mp_get('order'))?>"></label><label>Email đặt hàng<input type="email" name="email" required></label><label>Nội dung<textarea name="desc" required></textarea></label><label>Liên kết HTTPS tới video mở hàng đầy đủ<input type="url" pattern="https://.*" name="video" required></label><p>Hãy cấp quyền xem cho shop và che thông tin cá nhân trên kiện hàng.</p><button name="send" value="1">Gửi khiếu nại</button></form>
<?php endif;?>
<?php if($home):
$film=absint(get_option('mp_intro_attachment'));if($film&&wp_attachment_is('video',$film)):?>
<section class="u247"><video aria-label="Giới thiệu MondoPet" preload="metadata" controls muted playsinline src="<?=esc_url(wp_get_attachment_url($film))?>"></video></section>
<?php endif;?><section class="u211"><h2>Đơn hàng của bạn</h2><p>Đăng nhập để xem lại những món đã mua cho bé.</p><a href="<?=esc_url(mp_profile_url())?>"><span>Tài khoản của tôi →</span></a></section><?php endif;?></main>
<footer class="shell"><b>MondoPet · PANI</b>　<a href="<?=mp_link(['mp'=>'claim'])?>">Khiếu nại & đổi trả</a>　<a href="<?=mp_link(['mp'=>'track'])?>">Theo dõi đơn</a></footer>
<nav class="mobile"><a href="<?=mp_link()?>">Trang chủ</a><a href="<?=mp_link(['mp'=>'shop'])?>">Cửa hàng</a><a href="<?=mp_link(['mp'=>'track'])?>">Đơn hàng</a><a href="<?=esc_url(mp_profile_url())?>"<?=$mp_profile?' aria-current="page" class="on"':''?>>Tài khoản</a></nav>
<?php wp_footer();?></body></html>
