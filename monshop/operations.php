<?php
defined('ABSPATH') || exit;

function mp_item_version($p) {
 return hash('sha256',wp_json_encode([$p->get_id(),$p->get_sku('edit'),$p->get_regular_price('edit'),$p->get_sale_price('edit'),$p->get_stock_quantity('edit'),$p->get_manage_stock('edit'),$p->get_stock_status('edit')]));
}
function mp_update_item($id,$pricing) {
 $p=wc_get_product($id);
 if(!$p||!$p->is_type(['variation','simple'])||!current_user_can('edit_post',$p->get_parent_id()?:$id))throw new Exception('Không thể sửa mặt hàng này.');
 if(mp_post('version')!==mp_item_version($p))throw new Exception('Giá hoặc tồn kho vừa thay đổi. Kiểm tra lại trước khi lưu.');
 $qty=mp_post('qty');
 if($qty!==''&&!preg_match('/^[0-9]{1,9}$/D',$qty))throw new Exception('Số tồn phải là số nguyên không âm.');
 if($pricing){
 $price=mp_post('price');$sale=mp_post('sale');
 if(!preg_match('/^[0-9]{1,12}$/D',$price)||($sale!==''&&(!preg_match('/^[0-9]{1,12}$/D',$sale)||$sale>=$price)))throw new Exception('Nhập giá bằng đồng. Giá giảm phải thấp hơn giá gốc.');
 if($p->get_date_on_sale_from()||$p->get_date_on_sale_to())throw new Exception('Sản phẩm có lịch giảm giá. Hãy sửa giá trong phần Nâng cao.');
 $p->set_sku(mp_post('sku'));$p->set_regular_price($price);$p->set_sale_price($sale);
 }
 if($qty!==''){
 if($p->is_type('variation')&&$p->get_manage_stock()==='parent')throw new Exception('Phân loại dùng chung tồn kho. Hãy cập nhật sản phẩm cha trong phần Nâng cao.');
 $p->set_manage_stock(true);$p->set_stock_quantity((int)$qty);
 }elseif(!$pricing)throw new Exception('Vui lòng nhập số tồn.');
 if($pricing&&$p->is_type('variation')&&!empty($_FILES['variant_image']['name'])&&current_user_can('upload_files')){require_once ABSPATH.'wp-admin/includes/file.php';require_once ABSPATH.'wp-admin/includes/image.php';require_once ABSPATH.'wp-admin/includes/media.php';$pic=media_handle_upload('variant_image',0,[],['test_form'=>false,'mimes'=>['jpg|jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp']]);if(is_wp_error($pic))throw new Exception($pic->get_error_message());$p->set_image_id($pic);}
 $saved=$p->save();
 if($p->get_parent_id())WC_Product_Variable::sync($p->get_parent_id());
 return $saved;
}
function mp_item_form($p,$pricing=true){
 $shared=$p->is_type('variation')&&$p->get_manage_stock()==='parent';
 $scheduled=$p->get_date_on_sale_from()||$p->get_date_on_sale_to();
 if($shared||$scheduled)echo '<p>'.($shared?'Dùng tồn kho chung. ':'').($scheduled?'Giá theo lịch khuyến mãi. ':'').' <a href="'.esc_url(get_edit_post_link($p->get_parent_id()?:$p->get_id(),'raw')).'">Mở nâng cao ↗</a></p>';
 if(!$pricing&&$shared)return;
 if($scheduled){if($shared)return;$pricing=false;}
 ?>
 <form class="prices" method="post" enctype="multipart/form-data"><?php ms_nonce();?>
 <input type="hidden" name="id" value="<?=$p->get_id()?>">
 <input type="hidden" name="version" value="<?=mp_item_version($p)?>">
 <?php if($pricing):?>
 <label>SKU<input name="sku" value="<?=esc_attr($p->get_sku('edit'))?>"></label>
 <label>Giá gốc (đ)<input type="number" inputmode="numeric" required min="0" name="price" value="<?=esc_attr($p->get_regular_price('edit'))?>"></label>
 <label>Giá giảm (đ)<input type="number" inputmode="numeric" min="0" name="sale" placeholder="Không giảm" value="<?=esc_attr($p->get_sale_price('edit'))?>"></label>
 <?php if($p->is_type('variation')):?><label>Đổi ảnh phân loại<input type="file" name="variant_image" accept="image/png,image/jpeg,image/webp"></label><?php endif;?>
 <?php endif;if(!$shared):?>
 <label>Tồn kho<input type="number" inputmode="numeric" min="0" name="qty" <?=$pricing?'':'required'?> value="<?=esc_attr($p->get_stock_quantity('edit'))?>" placeholder="Chưa theo dõi"></label>
 <?php endif;?><button name="act" value="<?=$pricing?'pricing':'stock'?>"><?=$pricing?'Lưu phân loại':'Lưu tồn'?></button></form>
 <?php
}
function mp_variants($parent){
 echo '<section class="variants"><h2>Giá và tồn theo phân loại</h2>';
 foreach($parent->get_children() as $key){
 $v=wc_get_product($key);if(!$v||mp_variant_archived($v))continue;
 echo '<div class="box"><b>'.esc_html(wp_strip_all_tags(wc_get_formatted_variation($v,true,false,true))?:$v->get_name()).'</b> · #'.intval($key);
 mp_item_form($v);echo '</div>';
 }
 echo '</section>';
}
function mp_stock_badge($p){
 if(!$p->is_in_stock())return '<span class="signal red">Hết hàng</span>';
 if(!$p->managing_stock())return '';
 $qty=$p->get_stock_quantity();
 if($qty===null)return '';
 return '<span class="signal '.($qty<=wc_get_low_stock_amount($p)?'amber':'').'">'.($qty<=wc_get_low_stock_amount($p)?'Sắp hết · ':'Còn ').intval($qty).'</span>';
}
function mp_stages(){return ['waiting'=>'Chờ đóng gói','packed'=>'Đã đóng gói','shipped'=>'Đã giao cho SPX','delivered'=>'Đã giao khách','returned'=>'Hàng hoàn'];}
function mp_order_version($o){return hash('sha256',wp_json_encode([$o->get_status(),$o->get_meta('_mp_spx'),$o->get_meta('_mp_stage'),$o->get_meta('_mp_cod_received')]));}
function mp_save_delivery($o,$status){
 if(mp_post('order_version')!==mp_order_version($o))throw new Exception('Thông tin giao hàng vừa thay đổi. Hãy kiểm tra lại đơn.');
 $stage=mp_post('stage');$spx=mp_post('spx');
 if(!isset(mp_stages()[$stage]))throw new Exception('Chọn bước giao hàng.');
 if($stage==='shipped'&&!$spx)throw new Exception('Cần mã vận đơn trước khi bàn giao SPX.');
 if($stage==='delivered'&&in_array($status,['failed','cancelled']))throw new Exception('Kiểm tra lại đơn đã hủy hoặc thất bại.');
 $previous=$o->get_meta('_mp_stage');
 $o->update_meta_data('_mp_stage',$stage);$o->update_meta_data('_mp_spx',$spx);
 if($o->get_payment_method()==='cod'&&current_user_can('manage_woocommerce')){
 $received=mp_post('received')==='yes';
 if($received&&!$o->get_meta('_mp_cod_received')){
 if($stage!=='delivered')throw new Exception('Chỉ xác nhận thu hộ khi đã giao khách.');
 $o->update_meta_data('_mp_cod_received',time());$o->add_order_note('Đã xác nhận nhận tiền COD.',false,true);
 }elseif(!$received&&$o->get_meta('_mp_cod_received')){
 $o->delete_meta_data('_mp_cod_received');$o->add_order_note('Đã bỏ xác nhận nhận tiền COD.',false,true);
 }}
 if($previous!==$stage)$o->add_order_note('Vận chuyển · '.mp_stages()[$stage],false,true);
}
function mp_delivery_form($o){?>
 <input type="hidden" name="order_version" value="<?=mp_order_version($o)?>">
 <label>Vận chuyển<select name="stage"><?php foreach(mp_stages() as $key=>$label)echo '<option value="'.$key.'" '.selected($o->get_meta('_mp_stage')?:'waiting',$key,false).'>'.$label.'</option>';?></select></label>
 <?php if($o->get_payment_method()==='cod'):?><label><input type="checkbox" name="received" value="yes" <?=checked((bool)$o->get_meta('_mp_cod_received'),true,false)?>> Shop đã nhận tiền COD</label><?php endif;
}
add_action('woocommerce_order_details_after_order_table',function($order){
 $stage=$order->get_meta('_mp_stage');if(isset(mp_stages()[$stage]))echo '<p>Vận chuyển · <strong>'.esc_html(mp_stages()[$stage]).'</strong></p>';
},9);
function mp_register_bank(){
 if(!current_user_can('manage_options')||mp_bank())throw new Exception('Tài khoản đã cấu hình hoặc bạn không có quyền cập nhật.');
 $bank=mp_post('bank_name');$holder=mp_post('account_name');$number=preg_replace('/\s+/','',mp_post('account_number'));
 if(!$bank||!$holder||!preg_match('/^[0-9]{4,30}$/D',$number)||$number!==preg_replace('/\s+/','',mp_post('repeat_number')))throw new Exception('Kiểm tra ngân hàng, chủ tài khoản và hai lần nhập số tài khoản.');
 $accounts=array_values(array_filter((array)get_option('woocommerce_bacs_accounts',[]),function($a){return is_array($a)&&array_filter($a);}));
 $accounts[]=['account_name'=>$holder,'bank_name'=>$bank,'account_number'=>$number,'sort_code'=>'','iban'=>'','bic'=>''];
 update_option('woocommerce_bacs_accounts',$accounts);
 if(!mp_bank())throw new Exception('Chưa lưu được tài khoản.');
 if(mp_post('enable_bacs')==='yes'){
 $gateway=(array)get_option('woocommerce_bacs_settings',[]);$gateway['enabled']='yes';update_option('woocommerce_bacs_settings',$gateway);}
 return true;
}
function mp_bank_panel(){
 if(!current_user_can('manage_options'))return;
 $enabled=(get_option('woocommerce_bacs_settings',[])['enabled']??'no')==='yes';?>
 <section class="box"><h2>Chuyển khoản ngân hàng</h2>
 <?php if(mp_bank()):?>
 <p><?= $enabled?'Đã bật chuyển khoản':'Chưa bật chuyển khoản'?></p>
 <?php foreach((array)get_option('woocommerce_bacs_accounts',[]) as $account)if(!empty($account['account_number']))echo '<p>'.esc_html($account['bank_name']??'').' · •••• '.esc_html(substr($account['account_number'],-4)).'</p>';ms_admin('admin.php?page=wc-settings&tab=checkout&section=bacs','Quản lý tài khoản');
 else:?>
 <form class="edit" method="post" autocomplete="off"><?php ms_nonce();?>
 <p>Thông tin nhận tiền sẽ hiển thị cho khách chọn chuyển khoản. Shop tự kiểm tra tiền về trước khi giao. Không nhập số thẻ, mật khẩu hay OTP.</p>
 <div class="row"><label>Ngân hàng<input required name="bank_name"></label><label>Chủ tài khoản<input required name="account_name"></label></div>
 <div class="row"><label>Số tài khoản<input required name="account_number" inputmode="numeric"></label><label>Nhập lại số tài khoản<input required name="repeat_number" inputmode="numeric"></label></div>
 <label><input type="checkbox" name="enable_bacs" value="yes"> Bật lựa chọn chuyển khoản khi lưu</label>
 <button name="act" value="bank">Lưu tài khoản nhận tiền</button></form>
 <?php endif;?></section>
 <?php
}
