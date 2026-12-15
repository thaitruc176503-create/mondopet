<?php
if(!defined('ABSPATH'))exit;
// Read-only, private, lightweight lookup. The frame is selected by the existing profile save endpoint.
add_action('wp_ajax_mpfr_current',function(){
 nocache_headers();$uid=get_current_user_id();$frame='none';
 if(mpw_customer($uid)){
  $candidate=(string)get_user_meta($uid,'mpp_avatar_frame',true);
  if($candidate==='xmas')$frame='xmas';
  elseif(in_array($candidate,['dog','cat'],true)){
   global $wpdb;[$table]=mpts_tables();
   $team=(string)$wpdb->get_var($wpdb->prepare("SELECT team FROM $table WHERE user_id=%d",$uid));
   if(mpp_frame_allowed($candidate,$team,0))$frame=$candidate;
  }
 }
 wp_send_json_success(['frame'=>$frame]);
});
