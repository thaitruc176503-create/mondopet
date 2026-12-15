<?php
defined('ABSPATH') || exit;
require_once __DIR__.'/score-query.php';
/* 14-slot live engine on the existing reward ledger. No customer migration.
 * Disabled until administrator preflight; never mix QA draws and live rewards.
 */
function mp2_live14_config(){
 $r=require __DIR__.'/legacy-rules-baseline.php';
 return $r;
}
function mp2_live14_table(){global $wpdb;return $wpdb->prefix.'mp2_live_batches';}
function mp2_live14_install(){
 if(get_option('mp2_live14_schema')==='1')return;
 global $wpdb;require_once ABSPATH.'wp-admin/includes/upgrade.php';
 $table=mp2_live14_table();$collation=$wpdb->get_charset_collate();
 dbDelta("CREATE TABLE $table (
 id bigint unsigned NOT NULL AUTO_INCREMENT,
 user_id bigint unsigned NOT NULL,
 request_id varchar(64) NOT NULL,
 week date NOT NULL,
 response longtext NOT NULL,
 created_at datetime NOT NULL,
 PRIMARY KEY  (id),
 UNIQUE KEY request_once (user_id,request_id)
 ) ENGINE=InnoDB $collation;");
 if($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($table)))===$table)update_option('mp2_live14_schema','1',false);
}
// Schema creation is a maintenance operation, never run on storefront init.
function mp2_live14_health($include_batch=true){
 global $wpdb;$errors=[];
 if(!is_readable(__DIR__.'/../assets/screen-v3.js')||!class_exists('WC_Coupon'))$errors[]='Thiếu giao diện hoặc WooCommerce.';
 foreach(['mptr_award','mptr_coupon','mptr_eligible','mptr_lock','mptr_results','mptr_race_bonus','mptr_settings','mptr_snack_available','mptr_snack_product','mptr_gift_expiry','mpw_week_bounds','mptr_budget_left','mpts_state','mpe_live_weeks','mpw_customer','mpp_verified'] as $fn)if(!function_exists($fn))$errors[]='Thiếu '.$fn;
 if($errors)return $errors;
 $file=(new ReflectionFunction('mptr_race_bonus'))->getFileName();
 if(!$file||hash_file('sha256',$file)!=='5fad2aa581879b151202a4d26d4d9bf41346b97d9330bb619b95e61c604ad690')$errors[]='Phiên bản sổ điểm gốc chưa được xác minh.';
 $tables=[mptr_table(),mpts_tables()[0],mpts_tables()[1]];if($include_batch)$tables[]=mp2_live14_table();
 foreach($tables as $t){
  $engine=$wpdb->get_var($wpdb->prepare('SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=%s',$t));
  if($wpdb->last_error||strcasecmp((string)$engine,'InnoDB')!==0)$errors[]='Bảng chưa hỗ trợ giao dịch: '.$t;
 }
 $cfg=mp2_live14_config();$s=mptr_settings();
 if(count($cfg['outcomes'])!==14||array_sum(array_column($cfg['outcomes'],'weight'))!==1000000)$errors[]='Cấu hình tỷ lệ không hợp lệ.';
 if(empty($s['snack_product_id'])||!mptr_snack_product($s['snack_product_id']))$errors[]='Chưa chọn sản phẩm quà đặc biệt thật trong Seller Center.';
 if(empty($s['enabled'])||(int)$s['budget']<20000||empty($s['snack_cap']))$errors[]='Chưa cấu hình ngân sách hoặc giới hạn quà.';
 return $errors;
}
// Public availability only; no product identifiers, budget amounts or database details.
function mp2_live14_open_status(){
 global $wpdb;
 if(!mp2_live14_enabled())return ['ready'=>false,'reason'=>'disabled'];
 $errors=mp2_live14_health(false);
 if($errors){
  // Categorise existing preflight results, never expose internal paths or SQL.
  foreach($errors as $error)if(str_contains($error,'Thiếu ')||str_contains($error,'Phiên bản sổ điểm')||str_contains($error,'Bảng chưa hỗ trợ')||str_contains($error,'Cấu hình tỷ lệ'))return ['ready'=>false,'reason'=>'verification'];
  $settings=mptr_settings();
  if(empty($settings['enabled']))return ['ready'=>false,'reason'=>'program'];
  if(empty($settings['snack_product_id'])||!mptr_snack_product($settings['snack_product_id']))return ['ready'=>false,'reason'=>'gift'];
  if((int)$settings['budget']<20000||empty($settings['snack_cap']))return ['ready'=>false,'reason'=>'limits'];
  return ['ready'=>false,'reason'=>'configuration'];
 }
 $s=mptr_settings();$limits=mp2_live14_config()['legacy_limits'];$week=mptr_week();
 $left=mptr_budget_left($week,array_merge($s,['budget'=>min((int)$s['budget'],(int)$limits['budget'])]));
 if($wpdb->last_error||$left<20000)return ['ready'=>false,'reason'=>'budget'];
 $giftcap=min((int)$s['snack_cap'],(int)$limits['weekly_gift_cap']);$t=mptr_table();
 $used=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $t WHERE week=%s AND prize='snack'",$week));
 if($wpdb->last_error||$used>=$giftcap||!mptr_snack_available((int)$s['snack_product_id'])||$wpdb->last_error)return ['ready'=>false,'reason'=>'stock'];
 return ['ready'=>true,'reason'=>''];
}
function mp2_live14_public_status(){
 nocache_headers();
 try{$status=mp2_live14_open_status();wp_send_json_success(['enabled'=>mp2_live14_enabled(),'ready'=>$status['ready'],'slots'=>14]);}
 catch(Throwable $e){wp_send_json_success(['enabled'=>mp2_live14_enabled(),'ready'=>false,'slots'=>14]);}
}
add_action('wp_ajax_mp2_live14_status','mp2_live14_public_status');
add_action('wp_ajax_nopriv_mp2_live14_status','mp2_live14_public_status');
function mp2_live14_enabled(){return defined('MONDOPLAY_LIVE14_REQUESTED')&&MONDOPLAY_LIVE14_REQUESTED===true;}
// Extend only the exact legacy aggregate, retaining its time boundaries and return shape.
// Existing personal leaderboard counts positive contributions, not damage received by the opposing team.
function mp2_live14_score_query($sql){
 global $wpdb;
 return mp2_rewrite_score_sql($sql,$wpdb->prefix.'mpts_rewards');
}
// Never perform option reads or nested queries from a database query filter.
// Pure exact-match SQL transformation; never calls options or the database.
if(mp2_live14_enabled())add_filter('query','mp2_live14_score_query',20);
function mp2_live14_event($uid,$week,$kind,$slot,$prize,$value){
 global $wpdb;
 $ok=$wpdb->insert(mptr_table(),['user_id'=>$uid,'week'=>$week,'kind'=>$kind,'slot'=>$slot,'prize'=>$prize,'value'=>$value,'cost'=>0,'status'=>'issued','created_at'=>current_time('mysql',true)]);
 if(!$ok)throw new RuntimeException('Chưa lưu được giao dịch game.');
 return (int)$wpdb->insert_id;
}
function mp2_live14_shields($team){
 global $wpdb;$t=mptr_table();[$a,$b]=mpw_week_bounds(mptr_week());
 $n=$wpdb->get_var($wpdb->prepare("SELECT COALESCE(SUM(CASE WHEN prize=%s THEN value ELSE -CAST(value AS SIGNED) END),0) FROM $t WHERE kind='mp2_shield' AND status='issued' AND prize IN (%s,%s) AND created_at >= %s AND created_at < %s",'shield_add_'.$team,'shield_add_'.$team,'shield_use_'.$team,gmdate('Y-m-d H:i:s',$a),gmdate('Y-m-d H:i:s',$b)));
 if($wpdb->last_error)throw new RuntimeException('Chưa đọc được khiên.');
 return max(0,(int)$n);
}
// Persist a terminal cancellation under the same ledger lock. A delayed duplicate
// with this request ID must never start a new draw after the client is released.
function mp2_live14_cancel($uid,$week,$count,$request,$message){
 global $wpdb;$table=mp2_live14_table();
 $engine=$wpdb->get_var($wpdb->prepare('SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=%s',$table));
 if($wpdb->last_error||strcasecmp((string)$engine,'InnoDB')!==0)throw new RuntimeException('Chưa xác minh được giao dịch. Vui lòng kiểm tra lại.');
 $payload=['cancelled'=>true,'count'=>$count,'message'=>$message];
 $ok=$wpdb->insert($table,['user_id'=>$uid,'request_id'=>$request,'week'=>$week,'response'=>wp_json_encode($payload),'created_at'=>current_time('mysql',true)]);
 if(!$ok||$wpdb->last_error)throw new RuntimeException('Chưa xác minh được giao dịch. Vui lòng kiểm tra lại.');
 return ['not_committed'=>true,'message'=>$message];
}
function mp2_live14_play($uid,$week,$count,$request,$reconcile=false){
 global $wpdb;
 if(!in_array($count,[1,3,5],true)||!preg_match('/^[a-zA-Z0-9_-]{16,64}$/D',$request))throw new RuntimeException('Yêu cầu quay không hợp lệ.');
 return mptr_lock(function()use($uid,$week,$count,$request,$reconcile,$wpdb){
  $btable=mp2_live14_table();$t=mptr_table();
  $exists=$wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s',$wpdb->esc_like($btable)));
  if($wpdb->last_error)throw new RuntimeException('Chưa kiểm tra được sổ giao dịch.');
  $prior=null;
  if($exists===$btable){
   $prior=$wpdb->get_row($wpdb->prepare("SELECT week,response FROM $btable WHERE user_id=%d AND request_id=%s",$uid,$request),ARRAY_A);
   if($wpdb->last_error)throw new RuntimeException('Chưa đọc được giao dịch trước.');
  }
  if($prior){
   $out=json_decode($prior['response'],true);
   if(is_array($out)&&!empty($out['cancelled'])&&$prior['week']===$week&&(int)($out['count']??0)===$count)return ['not_committed'=>true,'message'=>(string)($out['message']??'Lượt chưa sử dụng, bạn có thể quay lại.')];
   if(!is_array($out)||$prior['week']!==$week||count($out)!==$count)throw new RuntimeException('Mã giao dịch đã dùng.');
  }else{
   // Create/verify only on an authenticated valid request, never on page render.
   mp2_live14_install();
   if($reconcile)return mp2_live14_cancel($uid,$week,$count,$request,'Lượt trước chưa sử dụng. Bạn có thể quay tiếp.');
   try{
   if(!mp2_live14_enabled()||!mpw_customer($uid)||!mpp_verified($uid))throw new RuntimeException('Chưa đủ điều kiện quay.');
   if(mp2_live14_health(false))throw new RuntimeException('Cấu hình quà chưa sẵn sàng. Lượt được giữ nguyên.');
   if(!in_array($week,mpe_live_weeks($uid),true))throw new RuntimeException('Tuần thưởng không hợp lệ.');
   if(mp2_live14_health())throw new RuntimeException('Sổ giao dịch chưa sẵn sàng. Lượt được giữ nguyên.');
   $s=mptr_settings();$cfg=mp2_live14_config();$limits=$cfg['legacy_limits'];
   if(empty($s['enabled'])||!mpw_customer($uid)||!mpp_verified($uid)||!in_array($week,mpe_live_weeks($uid),true))throw new RuntimeException('Chưa đủ điều kiện quay.');
   $e=mptr_eligible($uid,$week,$s);if($wpdb->last_error)throw new RuntimeException('Chưa đọc được số lượt.');
   $team=(string)$wpdb->get_var($wpdb->prepare('SELECT team FROM '.mpts_tables()[0].' WHERE user_id=%d',$uid));
   if($wpdb->last_error||!in_array($team,['dog','cat'],true)||$e['remaining']<$count)throw new RuntimeException('Chưa đủ lượt hoặc chưa chọn đội.');
   $other=$team==='dog'?'cat':'dog';
   // Reserve worst-case exposure before the draw; never silently reroll or change approved odds.
   $budget=min((int)$s['budget'],(int)$limits['budget']);
   $left=mptr_budget_left($week,array_merge($s,['budget'=>$budget]));
   if($wpdb->last_error||$left<20000*$count)throw new RuntimeException('Ngân sách quà chưa đủ cho lượt này. Lượt của Sen vẫn được giữ.');
   $giftcap=min((int)$s['snack_cap'],(int)$limits['weekly_gift_cap']);
   $snacks=(int)$wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $t WHERE week=%s AND prize='snack'",$week));
   if($wpdb->last_error||$snacks+$count>$giftcap||!mptr_snack_available((int)$s['snack_product_id'])||$wpdb->last_error)throw new RuntimeException('Kho quà chưa đủ. Lượt của Sen vẫn được giữ.');
   // Conservative stock check for the entire batch, accounting for existing reservations.
   $product=mptr_snack_product((int)$s['snack_product_id']);$stock=$product?wc_get_product($product->get_stock_managed_by_id()):null;
   if(!$product||!$stock)throw new RuntimeException('Quà đặc biệt chưa sẵn sàng.');
   if($stock->managing_stock()){
    $pending=0;
    foreach((array)$wpdb->get_results("SELECT value,created_at FROM $t WHERE prize='snack' AND status='pending' AND value>0") as $row){
     $item=wc_get_product((int)$row->value);
     if($item&&(int)$item->get_stock_managed_by_id()===(int)$stock->get_id()&&(!mptr_gift_expiry((array)$row)||mptr_gift_expiry((array)$row)>time()))$pending++;
    }
    if($wpdb->last_error||$stock->get_stock_quantity()===null||(int)$stock->get_stock_quantity()-$pending<$count)throw new RuntimeException('Kho quà chưa đủ số lượng.');
   }
   }catch(RuntimeException $err){
    // No reward writes have started. Record a durable cancellation before returning.
    return mp2_live14_cancel($uid,$week,$count,$request,$err->getMessage());
   }
   if($wpdb->query('START TRANSACTION')===false)throw new RuntimeException('Chưa mở được giao dịch.');
   try{
    $out=[];$slots=array_column($cfg['outcomes'],null,'id');
    $spinDay=mptr_week();$eventClock=mp2_event_clock();
   for($i=0;$i<$count;$i++){
    if(mptr_week()!==$spinDay)throw new RuntimeException('Tuần vừa thay đổi. Lượt được giữ nguyên.');
     $slot=(int)$e['used']+1+$i;
     $draw=MondoPlay_V2_Wheel::draw($cfg['outcomes']);$p=$slots[$draw['id']];$amount=(int)$p['amount'];$actual=$amount;$blocked=false;
     $kind=$p['type'];$prize='badge';$value=0;$cost=0;$boost=['amount'=>$amount,'comeback'=>false,'fever'=>false];
     if(in_array($kind,['points','attack','steal'],true)){
      $currentScores=mp2_week_scores();if($wpdb->last_error||!isset($currentScores[$team],$currentScores[$other]))throw new RuntimeException('Chưa đọc được điểm đội.');
      $boost=mp2_event_amount($kind,$amount,$team,$currentScores,$eventClock['fever']);$amount=$actual=$boost['amount'];
     }
     if($kind==='points'){$prize='team_points_'.$team;$value=$amount;}
     elseif($kind==='extra_spin'){
      $prize='mission_credit';$value=$amount;
      mp2_live14_event($uid,$week,'mission',1000000+$slot,'mission_credit',$amount);
     }elseif($kind==='voucher'){$prize='voucher';$value=$amount;$cost=$amount;}
     elseif($kind==='gift'){$prize='snack';$value=(int)$s['snack_product_id'];}
     elseif($kind==='shield'){
      $actual=min($amount,max(0,(int)$limits['shield_cap']-mp2_live14_shields($team)));
      if($actual)mp2_live14_event($uid,$week,'mp2_shield',$slot,'shield_add_'.$team,$actual);
     }elseif($kind==='attack'||$kind==='steal'){
      if(mp2_live14_shields($other)>0){mp2_live14_event($uid,$week,'mp2_shield',$slot,'shield_use_'.$other,1);$blocked=true;$actual=0;}
      else{
       $actual=min($amount,max(0,(int)$currentScores[$other]));
       if($wpdb->last_error)throw new RuntimeException('Chưa đọc được điểm đội.');
       if($actual)mp2_live14_event($uid,$week,'mission',2000000+$slot,'team_debit_'.$other,$actual);
       if($kind==='steal'){$prize='team_points_'.$team;$value=$actual;}
      }
     }else throw new RuntimeException('Kết quả không hợp lệ.');
     $id=mptr_award($uid,$week,'spin',$slot,$prize,$value,$cost);
     $out[]=['id'=>$p['id'],'type'=>$kind,'amount'=>$actual,'base_amount'=>(int)$p['amount'],'comeback'=>$boost['comeback'],'fever'=>$boost['fever'],'blocked'=>$blocked,'reward_id'=>$id,'label'=>MondoPlay_V2_Wheel::LABELS[$p['id']]];
    }
    if(mptr_week()!==$spinDay)throw new RuntimeException('Tuần vừa thay đổi. Lượt được giữ nguyên.');
   $ok=$wpdb->insert($btable,['user_id'=>$uid,'request_id'=>$request,'week'=>$week,'response'=>wp_json_encode($out),'created_at'=>current_time('mysql',true)]);
    if(!$ok||$wpdb->query('COMMIT')===false)throw new RuntimeException('Chưa xác nhận được giao dịch.');
   }catch(Throwable $err){$wpdb->query('ROLLBACK');throw $err;}
  }
  // External WooCommerce coupon creation happens after ledger commit, using the existing idempotent retry.
  foreach($out as &$r){
   if($r['type']==='voucher')mptr_coupon((int)$r['reward_id'],mptr_settings());
   $row=$wpdb->get_row($wpdb->prepare("SELECT prize,value,status,code FROM $t WHERE id=%d AND user_id=%d",(int)$r['reward_id'],$uid),ARRAY_A);
   if(!$row||$wpdb->last_error)throw new RuntimeException('Giao dịch đã ghi nhận; chưa đọc được phần thưởng.');
   $r['reward']=$row;if($r['type']==='gift')$r['label']=mptr_snack_name((int)$row['value']);
  }unset($r);
  $scores=mp2_week_scores();$state=mptr_state();$state['scores']=$scores;
  return ['results'=>$out,'state'=>$state,'scores'=>$scores,'shields'=>['dog'=>mp2_live14_shields('dog'),'cat'=>mp2_live14_shields('cat')]];
 });
}
add_action('wp_ajax_mp2_live14_spin',function(){
 nocache_headers();
 if(!is_user_logged_in()||!check_ajax_referer('mp2_live14','nonce',false))wp_send_json_error(['message'=>'Vui lòng đăng nhập lại.'],403);
 try{
  $week=sanitize_text_field(wp_unslash($_POST['week']??''));$request=sanitize_text_field(wp_unslash($_POST['request']??''));$count=filter_var($_POST['count']??null,FILTER_VALIDATE_INT);
  if(!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$week)||$count===false)throw new RuntimeException('Yêu cầu không hợp lệ.');
  $result=mp2_live14_play(get_current_user_id(),$week,$count,$request,($_POST['reconcile']??'')==='1');
  if(!empty($result['not_committed']))wp_send_json_error($result,409);
  wp_send_json_success($result);
 }catch(Throwable $e){wp_send_json_error(['message'=>$e instanceof RuntimeException?$e->getMessage():'Chưa xử lý được lượt quay.','not_committed'=>false],400);}
});

add_action('admin_menu',function(){
 add_management_page('MondoPlay 14 ô','MondoPlay 14 ô','manage_options','mp2-live14-health',function(){
  if(!current_user_can('manage_options'))return;
  $errors=mp2_live14_health();$cfg=mp2_live14_config();
  echo '<div class="wrap"><h1>Vòng quay 14 ô · Kiểm tra tích hợp</h1><p>Bộ xử lý thật dùng sổ lượt, voucher và điểm hiện tại.</p><p>14 ô / '.esc_html(array_sum(array_column($cfg['outcomes'],'weight'))).' trọng số.</p>';
  if($errors){echo '<ul>';foreach($errors as $err)echo '<li>'.esc_html($err).'</li>';echo '</ul>';}else echo '<p>Đã qua kiểm tra cấu trúc cơ bản.</p>';
  echo '<p>Trạng thái: '.(mp2_live14_enabled()?'Đã bật':'Chưa bật').'</p><p>Không tự phát thưởng thử hoặc xóa bản ghi khách.</p></div>';
 });
});

// Automatic activation removed after production incident. Require verified cutover.
// Old clients cannot bypass the new weighted wheel.
add_action('wp_ajax_mptr_action',function(){
 if(($_POST['op']??'')==='spin'&&mp2_live14_enabled())wp_send_json_error(['message'=>'Vòng 6 ô đã ngừng. Hãy mở MondoPlay 14 ô.'],409);
},-10);
