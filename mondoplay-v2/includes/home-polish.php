<?php
defined('ABSPATH') || exit;
function mp2_home_polish($html,$phase){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false)return $html;
 if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html))return $html;
 if(strpos($html,'mpa145-assets')===false&&strpos($html,'mpts-root')===false&&strpos($html,'mpe-live')===false)return $html;
 $base=plugins_url('../assets/',__FILE__);
 $insert='<link rel="stylesheet" href="'.esc_url($base.'home-polish.css?v=3').'"><script src="'.esc_url($base.'home-polish.js?v=1').'"></script>';
 return substr_replace($html,$insert,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||is_preview()||(defined('REST_REQUEST')&&REST_REQUEST)||strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
 if(($_GET['mondoplay']??'')==='1'||($_GET['mpgame']??'')==='1'||isset($_GET['mp']))return;
 $path=wp_parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);$root=wp_parse_url(home_url('/'),PHP_URL_PATH);
 if(rtrim((string)$path,'/')!==rtrim((string)$root,'/'))return;
 ob_start('mp2_home_polish');
},-32500);
