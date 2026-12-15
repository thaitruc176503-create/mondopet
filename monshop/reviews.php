<?php
defined('ABSPATH')&&mp_staff()||exit;
if(!current_user_can('moderate_comments')){echo '<p>Chỉ nhân viên có quyền kiểm duyệt mới xem được mục này.</p>';return;}
$filter=$status==='hold'?'hold':'approve';?>
<nav class="chips"><?php foreach(['hold'=>'Chờ duyệt','approve'=>'Đã đăng'] as $key=>$l)echo '<a class="'.($key===$filter?'on':'').'" href="'.ms('reviews',['state'=>$key]).'">'.$l.'</a>';?></nav>
<?php $params=['post_type'=>'product','type'=>'review','status'=>$filter,'parent'=>0];
$total=ceil(get_comments($params+['count'=>true])/20);$reviews=get_comments($params+['number'=>20,'offset'=>($page-1)*20]);
if(!$reviews)echo '<div class="box empty">Chưa có đánh giá trong mục này.</div>';
foreach($reviews as $review):
 $rid=$review->comment_ID;$stars=min(5,absint(get_comment_meta($rid,'rating',true)));?>
<section class="box"><b><?=esc_html(get_the_title($review->comment_post_ID))?></b>
<p><?=esc_html($review->comment_author)?> · <?=esc_html(get_comment_date('d/m/Y',$review))?> · <?=$stars?$stars.'/5 sao':'Chưa chấm sao'?></p>
<p><?=nl2br(esc_html($review->comment_content))?></p>
<?php foreach(get_comments(['parent'=>$rid,'status'=>'approve','number'=>10]) as $reply)echo '<div class="preview">'.esc_html($reply->comment_author).' · '.esc_html($reply->comment_content).'</div>';?>
<form class="edit" method="post"><?php ms_nonce();?><input type="hidden" name="id" value="<?=$rid?>">
<?php if($filter==='approve'):?><label>Trả lời công khai<textarea name="message" maxlength="2000"></textarea></label><button name="act" value="reply">Đăng phản hồi</button> <button name="act" value="hold">Chuyển về chờ duyệt</button>
<?php else:?><button name="act" value="approve">Duyệt đánh giá</button><?php endif;?></form></section>
<?php endforeach;?>
