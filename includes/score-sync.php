<?php
defined('ABSPATH') || exit;
/* One committed ledger snapshot for scores and shields. No additional ledger. */
function mp2_r94_battle_snapshot($week=null){
 global $wpdb;
 $week=$week??mptr_week();$t=mptr_table();[, $daily]=mpts_tables();
 [$from,$until]=mpw_week_bounds($week);$a=gmdate('Y-m-d H:i:s',$from);$b=gmdate('Y-m-d H:i:s',$until);
 $sql="SELECT team,SUM(score_delta) score,SUM(shield_delta) shields FROM (
   SELECT team,COUNT(*) score_delta,0 shield_delta FROM $daily WHERE day BETWEEN %s AND %s AND team IN ('dog','cat') GROUP BY team
   UNION ALL
   SELECT RIGHT(prize,3) team,SUM(CASE WHEN prize IN ('team_debit_dog','team_debit_cat') THEN -CAST(value AS SIGNED) ELSE CAST(value AS SIGNED) END) score_delta,0 shield_delta FROM $t
   WHERE status='issued' AND (
     (prize IN ('team_points_dog','team_points_cat') AND ((kind IN ('spin','mission') AND created_at >= %s AND created_at < %s) OR (kind='daily' AND week=%s)))
     OR (prize IN ('team_debit_dog','team_debit_cat') AND kind='mp2_debit' AND created_at >= %s AND created_at < %s)
   ) GROUP BY RIGHT(prize,3)
   UNION ALL
   SELECT RIGHT(prize,3) team,0 score_delta,SUM(CASE WHEN prize IN ('shield_add_dog','shield_add_cat') THEN CAST(value AS SIGNED) ELSE -CAST(value AS SIGNED) END) shield_delta FROM $t
   WHERE kind='mp2_shield' AND status='issued' AND prize IN ('shield_add_dog','shield_add_cat','shield_use_dog','shield_use_cat') AND created_at >= %s AND created_at < %s GROUP BY RIGHT(prize,3)
 ) mp_battle GROUP BY team";
 $rows=$wpdb->get_results($wpdb->prepare($sql,$week,mptr_end($week),$a,$b,$week,$a,$b,$a,$b),ARRAY_A);
 if($wpdb->last_error||!is_array($rows))throw new RuntimeException('Chưa đồng bộ được điểm và khiên.');
 $scores=['dog'=>0,'cat'=>0];$shields=['dog'=>0,'cat'=>0];
 foreach($rows as $row){$team=$row['team'];if(isset($scores[$team])){$scores[$team]=(int)$row['score'];$shields[$team]=max(0,(int)$row['shields']);}}
 return ['score_week'=>$week,'scores'=>$scores,'shields'=>$shields];
}
// Grandfather all pre-R9.5 mission debits; no rows are changed or deleted.
function mp2_r95_team_totals($week=null){return mp2_r94_battle_snapshot($week)['scores'];}
function mp2_week_scores($week=null){return mp2_r95_team_totals($week);}
function mp2_r94_verify_settlement($snapshot){
 global $wpdb;$legacy=mptr_results($snapshot['score_week']);
 if($wpdb->last_error||!isset($legacy['scores']['dog'],$legacy['scores']['cat'])||['dog'=>(int)$legacy['scores']['dog'],'cat'=>(int)$legacy['scores']['cat']]!==$snapshot['scores'])throw new RuntimeException('Sổ điểm tuần chưa đồng bộ. Lượt được giữ nguyên.');
}
function mp2_r94_battle_read(){
 nocache_headers();
 try{$snapshot=mp2_r94_battle_snapshot();$snapshot['shields']['cap']=(int)mp2_live14_config()['legacy_limits']['shield_cap'];$settlement=mptr_results($snapshot['score_week']);$snapshot['settlement_synced']=isset($settlement['scores'])&&$settlement['scores']===$snapshot['scores'];$snapshot['score_revision']='r95';wp_send_json_success($snapshot);}
 catch(Throwable $e){wp_send_json_error(['message'=>'Chưa đồng bộ được điểm và khiên.'],503);}
}
add_action('wp_ajax_mp2_r94_battle_read','mp2_r94_battle_read');
add_action('wp_ajax_nopriv_mp2_r94_battle_read','mp2_r94_battle_read');
function mp2_sync_race_state($state){
 if(!is_array($state))throw new RuntimeException('Chưa đọc được trạng thái.');
 $snapshot=mp2_r94_battle_snapshot();$state['scores']=$snapshot['scores'];$state['shields']=$snapshot['shields'];$state['score_week']=$snapshot['score_week'];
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

