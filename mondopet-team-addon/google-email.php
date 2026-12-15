<?php
/** Verify a customer's email from successful, server-side Nextend Google authentication. */
if (!defined('ABSPATH')) exit;
function mpp_google_true($value){return in_array($value,[true,1,'1','true'],true);}
function mpp_google_claims_match($uid,$claims){
 if(!is_array($claims)||!$uid||user_can($uid,'manage_woocommerce')||user_can($uid,'edit_posts'))return false;
 $u=get_userdata($uid);$email=$claims['email']??'';
 if(!$u||!is_string($email)||!is_email($email)||strcasecmp($email,$u->user_email)!==0)return false;
 $domain=strtolower(substr(strrchr($email,'@'),1));$hd=$claims['hd']??'';
 // Google is authoritative for its own Gmail addresses. This function is only
 // called with the successful Nextend Google provider's server-side data or
 // Google's authenticated userinfo response. Never use WordPress email alone.
 $verified=$claims['email_verified']??$claims['verified_email']??null;
 if(in_array($domain,['gmail.com','googlemail.com'],true)){
  // A normalized provider may omit the claim; an explicit negative is rejected.
  return $verified===null||$verified===''||mpp_google_true($verified);
 }
 return mpp_google_true($verified)&&is_string($hd)&&$hd!==''&&strcasecmp($hd,$domain)===0;
}
function mpp_google_provider_claims($provider){
 if(!is_object($provider)||!is_callable([$provider,'getId'])||!is_callable([$provider,'getAuthUserData'])||$provider->getId()!=='google')return [];
 $claims=[];foreach(['email','email_verified','verified_email','hd'] as $key){try{$claims[$key]=$provider->getAuthUserData($key);}catch(Throwable $e){$claims[$key]=null;}}
 return $claims;
}
// Take a request-local snapshot before Nextend clears provider data. No privilege
// or verification is granted by these filters. Only a successful auth hook can commit.
add_filter('nsl_google_is_login_allowed',function($allowed,$provider,$uid){
 if($allowed&&$uid){$claims=mpp_google_provider_claims($provider);if(!empty($claims['email']))$GLOBALS['mpp_google_pending'][(int)$uid]=$claims;}
 return $allowed;
},20,3);
add_filter('nsl_registration_user_data',function($userData,$provider,$error){
 $claims=mpp_google_provider_claims($provider);if(!empty($claims['email']))$GLOBALS['mpp_google_registration']=$claims;
 return $userData;
},20,3);
function mpp_google_mark_verified($uid,$provider,$access_token=null){
 $uid=(int)$uid;if(!$uid||user_can($uid,'manage_woocommerce')||user_can($uid,'edit_posts'))return;
 if(!is_object($provider)||!is_callable([$provider,'getId'])||$provider->getId()!=='google')return;
 $claims=mpp_google_provider_claims($provider);
 if(empty($claims['email']))$claims=$GLOBALS['mpp_google_pending'][$uid]??$GLOBALS['mpp_google_registration']??[];
 if(!mpp_google_claims_match($uid,$claims)){
  // Nextend's provider-specific successful login hook supplies the OAuth token.
  // Never read it from the browser or log it. No token is stored by this add-on.
  if(is_array($access_token))$access_token=$access_token['access_token']??null;
  if(!is_string($access_token)||strlen($access_token)>4096||!preg_match('/^[A-Za-z0-9._~+\/=\-]+$/D',$access_token))return;
  $res=wp_safe_remote_get('https://openidconnect.googleapis.com/v1/userinfo',['timeout'=>6,'redirection'=>0,'sslverify'=>true,'headers'=>['Authorization'=>'Bearer '.$access_token,'Accept'=>'application/json'],'limit_response_size'=>16384]);
  if(is_wp_error($res)||wp_remote_retrieve_response_code($res)!==200)return;
  $claims=json_decode(wp_remote_retrieve_body($res),true);
  if(!mpp_google_claims_match($uid,$claims))return;
 }
 $u=get_userdata($uid);if(!$u||strcasecmp($u->user_email,$claims['email'])!==0)return;
 update_user_meta($uid,'mpp_verified_email',hash('sha256',strtolower($u->user_email)));
 delete_user_meta($uid,'mpp_otp');delete_transient('mpp_mail_'.$uid);
 // mpp_get/mpp_save still grant via the existing ledger with duplicate checks.
}
add_action('nsl_google_register_new_user','mpp_google_mark_verified',30,2);
add_action('nsl_google_login','mpp_google_mark_verified',30,3);
// Both generic hooks are documented by Nextend; provider is checked above.
add_action('nsl_register_new_user','mpp_google_mark_verified',30,2);
add_action('nsl_login','mpp_google_mark_verified',30,2);
