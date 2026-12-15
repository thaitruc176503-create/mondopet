<?php
defined('ABSPATH') || exit;
/* Scoped presentation enhancement for the existing home/Coming Soon race.
 * No new player data, points, check-in action, or reward grants.
 */
add_action('template_redirect',function(){
    if(is_admin()||wp_doing_ajax()||is_feed()||is_preview()||(defined('REST_REQUEST')&&REST_REQUEST))return;
    if(strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET'||!empty($_GET))return;
    $path=wp_parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);
    $root=wp_parse_url(home_url('/'),PHP_URL_PATH);
    if(rtrim((string)$path,'/')!==rtrim((string)$root,'/'))return;
    ob_start(function($html,$phase){
        if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||stripos($html,'mp2-home-supporters')!==false)return $html;
        if(!preg_match('~<body\b[^>]*class=["\x27][^"\x27]*\bmp\b~i',$html)||strpos($html,'mpa145-assets')===false)return $html;
        $base=plugins_url('../assets/',__FILE__);
        $insert='<link id="mp2-home-supporters" rel="stylesheet" href="'.esc_url($base.'home-supporters.css?v=1').'"><script src="'.esc_url($base.'home-supporters.js?v=1').'"></script>';
        return substr_replace($html,$insert,strripos($html,'</body>'),0);
    });
},-23000);
