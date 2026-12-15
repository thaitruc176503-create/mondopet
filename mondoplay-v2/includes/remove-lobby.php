<?php
defined('ABSPATH') || exit;
// Remove only the redundant legacy lobby from customer presentation.
// Do not remove the legacy plugin, AJAX actions, reward records, or native dialogs.
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(isset($_GET['test'])||isset($_GET['mp'])&&in_array($_GET['mp'],['seller','cart','checkout'],true))return;
 ob_start(function($html,$phase){
  if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||strpos($html,'mp2-lobby-removal')!==false)return $html;
  if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html))return $html;
  if(!preg_match('~<body\b[^>]*class=["\x27][^"\x27]*\b(?:mp|mpe-live)\b~i',$html))return $html;
  $base=plugins_url('../assets/',__FILE__);
  $insert='<style id="mp2-lobby-removal">.mp2-retired-lobby{display:none!important}</style><script src="'.esc_url($base.'remove-lobby.js?v=1').'"></script>';
  return substr_replace($html,$insert,strripos($html,'</body>'),0);
 });
},-25000);
