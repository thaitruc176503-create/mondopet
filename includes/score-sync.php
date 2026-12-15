<?php
defined('ABSPATH') || exit;
/* One authoritative weekly race result. Existing weekly settlement keeps its
 * own original mptr_results() implementation, including its debit-aware SQL. */
function mp2_week_scores($week=null){
 global $wpdb;
 $week=$week??mptr_week();
 $result=mptr_results($week);
 if($wpdb->last_error||!is_array($result)||!is_array($result['scores']??null))throw new RuntimeException('Chưa đồng bộ được điểm thi đua.');
 $scores=$result['scores'];
 foreach(['dog','cat'] as $side)if(!isset($scores[$side])||!is_numeric($scores[$side]))throw new RuntimeException('Điểm thi đua chưa xác nhận.');
 return ['dog'=>(int)$scores['dog'],'cat'=>(int)$scores['cat']];
}
function mp2_sync_race_state($state){
 if(!is_array($state))throw new RuntimeException('Chưa đọc được trạng thái.');
 $state['scores']=mp2_week_scores();
 return $state;
}
// Existing homepage, account and early registration scripts already call mpts_state.
// Preserve all other fields and their original permissions. No new score table.
function mp2_shared_team_read(){
 nocache_headers();
 try{wp_send_json_success(mp2_sync_race_state(mpts_state()));}
 catch(Throwable $e){wp_send_json_error(['message'=>'Chưa đồng bộ được điểm thi đua.'],503);}
}
add_action('wp_ajax_mpts_state','mp2_shared_team_read',-10);
add_action('wp_ajax_nopriv_mpts_state','mp2_shared_team_read',-10);

// The early registration page also has a server-rendered first paint from
// the old team state. Replace only its exact documented score/track elements.
function mp2_early_score_html($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||strpos($html,'id="mpe-dog"')===false||strpos($html,'id="mpe-cat"')===false)return $html;
 try{$scores=mp2_week_scores();}catch(Throwable $e){return $html;}
 $total=max(1,$scores['dog']+$scores['cat']);
 foreach(['dog','cat'] as $team){
  $html=preg_replace_callback('~(<strong id="mpe-'.$team.'">)[^<]*(</strong>)~',static fn($m)=>$m[1].esc_html((string)$scores[$team]).' điểm'.$m[2],$html);
  $width=max(0,min(100,100*$scores[$team]/$total));
  $html=preg_replace_callback('~(<i id="mpe-track-'.$team.'" style="width:)[^"]*(")~',static fn($m)=>$m[1].esc_attr((string)$width).'%'.$m[2],$html);
 }
 return $html;
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mpe_join']??'')==='1')ob_start('mp2_early_score_html');
},-32600);
