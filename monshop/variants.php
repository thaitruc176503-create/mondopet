<?php
defined('ABSPATH') || exit;
// Use WooCommerce's own variation records, never a separate inventory table.
function mp_variant_attributes($p){return array_filter($p->get_attributes(),fn($a)=>$a instanceof WC_Product_Attribute&&$a->get_variation());}
function mp_variant_version($p){$a=[];foreach(mp_variant_attributes($p) as $k=>$v)$a[$k]=[$v->get_id(),$v->get_name(),$v->get_options()]; $children=[];foreach($p->get_children() as $id){$v=wc_get_product($id);if($v)$children[]=[$id,$v->get_status('edit'),$v->get_meta('_mp_variant_archived',true,'edit')];}return hash('sha256',wp_json_encode([$p->get_id(),$a,$children]));}
function mp_variant_parent($id){$p=wc_get_product($id);if(!$p||!$p->is_type('variable')||!current_user_can('edit_products')||!current_user_can('edit_post',$id))throw new Exception('Không thể sửa phân loại sản phẩm này.');if(mp_post('variant_version')!==mp_variant_version($p))throw new Exception('Danh sách phân loại vừa thay đổi. Hãy tải lại trang.');return $p;}
function mp_variant_sync($p){WC_Product_Variable::sync($p->get_id());wc_delete_product_transients($p->get_id());}
function mp_variant_reconcile($p){
 $attrs=$p->get_attributes();$changed=false;
 foreach($p->get_children() as $id){$v=wc_get_product($id);if(!$v||!$v->is_type('variation'))continue;
 foreach($v->get_attributes() as $key=>$value){if($value===''||!isset($attrs[$key])||!$attrs[$key]->get_variation())continue;$a=clone $attrs[$key];$options=$a->get_options();
 if($a->is_taxonomy()){$term=get_term_by('slug',$value,$a->get_name());if(!$term)continue;$option=(int)$term->term_id;if(in_array($option,array_map('intval',$options),true))continue;}
 else{$option=(string)$value;if(in_array($option,array_map('strval',$options),true))continue;}
 $options[]=$option;$a->set_options($options);$attrs[$key]=$a;$changed=true;}}
 if($changed){$p->set_attributes($attrs);$p->save();}
 mp_variant_sync($p);return $p->get_id();
}
function mp_variant_add($id){
 $p=mp_variant_parent($id);$attrs=$p->get_attributes();$active=mp_variant_attributes($p);if(!current_user_can('publish_products'))throw new Exception('Bạn chưa có quyền đăng phân loại.');
 if(!$active)throw new Exception('Sản phẩm chưa có thuộc tính phân loại. Hãy khai báo thuộc tính trong phần Nâng cao.');
 $input=isset($_POST['variant_option'])&&is_array($_POST['variant_option'])?wp_unslash($_POST['variant_option']):[];
 $values=[];foreach($active as $key=>$a){$a=clone $a;$raw=$input[$key]??'';$value=is_string($raw)?trim(sanitize_text_field($raw)):'';if($value===''||strlen($value)>180||str_contains($value,'|'))throw new Exception('Nhập đầy đủ và đúng tên phân loại.');$options=$a->get_options();
 if($a->is_taxonomy()){$term=get_term_by('slug',$value,$a->get_name());if(!$term)throw new Exception('Thuộc tính này cần chọn một giá trị đã có.');$value=$term->slug;$option=(int)$term->term_id;if(!in_array($option,array_map('intval',$options),true))$options[]=$option;}
 else{foreach($options as $old)if(strcasecmp((string)$old,$value)===0){$value=(string)$old;break;}if(!in_array($value,array_map('strval',$options),true))$options[]=$value;}
 $a->set_options($options);$attrs[$key]=$a;$values[$key]=$value;}
 $price=mp_post('price');$sale=mp_post('sale');$qty=mp_post('qty');$sku=mp_post('sku');
 if(!preg_match('/^[0-9]{1,12}$/D',$price)||(int)$price<=0||($sale!==''&&(!preg_match('/^[0-9]{1,12}$/D',$sale)||(int)$sale>=(int)$price))||!preg_match('/^[0-9]{1,9}$/D',$qty))throw new Exception('Nhập giá gốc dương, giá giảm nhỏ hơn giá gốc và tồn kho là số nguyên không âm.');
 if($sku!==''&&wc_get_product_id_by_sku($sku))throw new Exception('SKU đã tồn tại.');
 foreach($p->get_children() as $child){$v=wc_get_product($child);if(!$v)continue;$existing=$v->get_attributes();$match=true;foreach($values as $key=>$value){$old=(string)($existing[$key]??'');if($old!==''&&$old!==$value){$match=false;break;}}if($match)throw new Exception('Phân loại này đã tồn tại, có thể đang ẩn hoặc đã xóa, hoặc trùng phân loại “bất kỳ”. Hãy sửa hoặc khôi phục phân loại cũ.');}
 $v=new WC_Product_Variation();$v->set_parent_id($id);$v->set_attributes($values);$v->set_regular_price($price);$v->set_sale_price($sale);$v->set_sku($sku);$v->set_manage_stock(true);$v->set_stock_quantity((int)$qty);$v->set_stock_status((int)$qty>0?'instock':'outofstock');$v->set_status('publish');
 if(!empty($_FILES['variant_image']['name'])&&current_user_can('upload_files')){require_once ABSPATH.'wp-admin/includes/file.php';require_once ABSPATH.'wp-admin/includes/image.php';require_once ABSPATH.'wp-admin/includes/media.php';$pic=media_handle_upload('variant_image',0,[],['test_form'=>false,'mimes'=>['jpg|jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp']]);if(is_wp_error($pic))throw new Exception($pic->get_error_message());$v->set_image_id($pic);}
 // Save the parent's permitted attribute values before saving its child.
 $p->set_attributes($attrs);$p->save();$saved=$v->save();if(!$saved)throw new Exception('Chưa tạo được phân loại.');wc_delete_product_transients($id);mp_variant_reconcile(wc_get_product($id));return $saved;
}
// Soft deletion keeps variation IDs and existing order references intact.
function mp_variant_archived($v){return $v->get_meta('_mp_variant_archived',true,'edit')==='yes';}
function mp_variant_transition($id,$action){
 $p=mp_variant_parent($id);$vid=absint(mp_post('variation_id'));$v=wc_get_product($vid);
 if(!$v||!$v->is_type('variation')||$v->get_parent_id()!==$id||!current_user_can('edit_post',$vid)||!in_array($vid,$p->get_children(),true))throw new Exception('Không tìm thấy phân loại hợp lệ.');
 $archived=mp_variant_archived($v);
 switch($action){
 case 'variant_hide':if($archived||$v->get_status('edit')!=='publish')throw new Exception('Phân loại không đang bán.');$v->set_status('private');break;
 case 'variant_show':if($archived||!current_user_can('publish_products')||$v->get_status('edit')!=='private'||$v->get_regular_price('edit')==='')throw new Exception('Hãy khôi phục phân loại và kiểm tra giá trước khi hiển thị.');$v->set_status('publish');break;
 case 'variant_archive':if($archived||!current_user_can('delete_post',$vid)||mp_post('confirm_archive')!=='1')throw new Exception('Cần quyền xóa và xác nhận.');$v->set_status('private');$v->update_meta_data('_mp_variant_archived','yes');break;
 case 'variant_restore':if(!$archived)throw new Exception('Phân loại chưa bị xóa.');$v->delete_meta_data('_mp_variant_archived');$v->set_status('private');break;
 default:throw new Exception('Thao tác không hợp lệ.');
 }
 if(!$v->save())throw new Exception('Chưa lưu được trạng thái phân loại.');mp_variant_sync($p);return $vid;
}
add_filter('woocommerce_variation_is_visible',function($visible,$id,$parent,$v){return $visible&&$v->get_status('edit')==='publish'&&!mp_variant_archived($v);},100,4);
add_filter('woocommerce_variation_is_purchasable',function($can,$v){return $can&&$v->get_status('edit')==='publish'&&!mp_variant_archived($v);},100,2);
function mp_variant_controls($p,$v){
 if(!current_user_can('edit_post',$v->get_id()))return;
 $archived=mp_variant_archived($v);$action=$archived?'variant_restore':($v->get_status('edit')==='publish'?'variant_hide':'variant_show');
 $label=$archived?'Khôi phục':($action==='variant_hide'?'Ẩn phân loại':'Hiển thị lại');
 $fields=function()use($p,$v){ms_nonce();echo '<input type="hidden" name="id" value="'.intval($p->get_id()).'"><input type="hidden" name="variation_id" value="'.intval($v->get_id()).'"><input type="hidden" name="variant_version" value="'.esc_attr(mp_variant_version($p)).'">';};
 echo '<div class="mp-variant-actions"><form method="post" action="'.ms('products',['edit'=>$p->get_id()]).'">';$fields();echo '<button class="mp-variant-secondary" name="act" value="'.esc_attr($action).'">'.esc_html($label).'</button></form>';
 if(!$archived&&current_user_can('delete_post',$v->get_id())){echo '<details><summary class="mp-variant-delete">Xóa phân loại</summary><form method="post" action="'.ms('products',['edit'=>$p->get_id()]).'">';$fields();echo '<p>Ngừng bán và chuyển vào mục đã xóa. Không xóa đơn hàng, ảnh, giá hoặc tồn kho cũ.</p><label><input type="checkbox" name="confirm_archive" value="1" required> Xác nhận xóa phân loại này</label><button class="mp-variant-delete" name="act" value="variant_archive">Xác nhận xóa</button></form></details>';}
 echo '</div>';
}
function mp_variant_editor($p){$attrs=mp_variant_attributes($p);$children=[];$archived=[];foreach($p->get_children() as $id){$v=wc_get_product($id);if(!$v||!$v->is_type('variation'))continue;if(mp_variant_archived($v))$archived[]=$v;else $children[]=$v;}
 echo '<section class="box variants" id="v'.intval($p->get_id()).'"><h2>Phân loại sản phẩm ('.count($children).')</h2><p>Mỗi phân loại có giá, tồn kho và hình ảnh riêng. Khách chỉ mua được phân loại đang hiển thị.</p>';
 foreach($children as $v){echo '<div class="box"><div class="row">'.$v->get_image([60,60]).'<b>'.esc_html(wp_strip_all_tags(wc_get_formatted_variation($v,true,false,true))?:$v->get_name()).'</b> · #'.intval($v->get_id()).'</div><p><span class="signal '.($v->get_status('edit')!=='publish'?'amber':'').'">'.esc_html($v->get_status('edit')!=='publish'?'Đang ẩn':($v->get_regular_price()===''?'Chưa có giá':($v->is_in_stock()?'Đang bán':'Hết hàng'))).'</span></p>';mp_item_form($v);mp_variant_controls($p,$v);echo '</div>';}
 if($archived){echo '<details class="box"><summary>Phân loại đã xóa ('.count($archived).')</summary><p>Khôi phục sẽ đưa phân loại về trạng thái ẩn, chưa tự mở bán.</p>';foreach($archived as $v){echo '<div class="box"><b>'.esc_html(wp_strip_all_tags(wc_get_formatted_variation($v,true,false,true))?:$v->get_name()).'</b> · #'.intval($v->get_id());mp_variant_controls($p,$v);echo '</div>';}echo '</details>';}
 if(!$attrs){echo '<p>Chưa có thuộc tính phân loại. <a href="'.esc_url(get_edit_post_link($p->get_id(),'raw')).'">Khai báo trong WooCommerce ↗</a></p></section>';return;}
 ?>
 <form method="post" class="row"><?php ms_nonce();?><input type="hidden" name="id" value="<?=$p->get_id()?>"><input type="hidden" name="variant_version" value="<?=esc_attr(mp_variant_version($p))?>"><button name="act" value="variant_sync">Đồng bộ phân loại với WooCommerce</button></form>
 <form method="post" enctype="multipart/form-data" class="edit box"><?php ms_nonce();?><input type="hidden" name="id" value="<?=$p->get_id()?>"><input type="hidden" name="variant_version" value="<?=esc_attr(mp_variant_version($p))?>"><h3>+ Thêm phân loại</h3>
 <?php foreach($attrs as $key=>$a):?><label><?=esc_html(wc_attribute_label($a->get_name(),$p))?><?php if($a->is_taxonomy()):?><select required name="variant_option[<?=esc_attr($key)?>]"><option value="">Chọn giá trị</option><?php $terms=get_terms(['taxonomy'=>$a->get_name(),'hide_empty'=>false]);if(!is_wp_error($terms))foreach($terms as $term)echo '<option value="'.esc_attr($term->slug).'">'.esc_html($term->name).'</option>';?></select><?php else:?><input required maxlength="90" name="variant_option[<?=esc_attr($key)?>]" list="mp-opts-<?=esc_attr($key)?>" placeholder="Nhập hoặc chọn phân loại"><datalist id="mp-opts-<?=esc_attr($key)?>"><?php foreach($a->get_options() as $option)echo '<option value="'.esc_attr($option).'">';?></datalist><?php endif;?></label><?php endforeach;?>
 <div class="row"><label>Giá gốc (đ)<input required type="number" min="1" step="1" name="price"></label><label>Giá giảm (đ)<input type="number" min="0" step="1" name="sale"></label><label>Tồn kho<input required type="number" min="0" step="1" name="qty"></label><label>SKU<input name="sku"></label></div><label>Ảnh phân loại (không bắt buộc)<input type="file" name="variant_image" accept="image/png,image/jpeg,image/webp"></label><button name="act" value="variant_add">Thêm phân loại</button></form></section>
 <?php
}
