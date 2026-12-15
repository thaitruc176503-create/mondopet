<?php
defined('ABSPATH') || exit;
/* Scoped presentation enhancement for the existing home/Coming Soon race.
 * No new player data, points, check-in action, or reward grants.
 */
add_action('template_redirect',function(){
    if(is_admin()||wp_doing_ajax()||is_feed()||is_preview()||(defined('REST_REQUEST')&&REST_REQUEST))return;
    if(strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET')return;
    $early=isset($_GET['mpe_join'])&&$_GET['mpe_join']==='1';
    $game=isset($_GET['mondoplay'])&&$_GET['mondoplay']==='1'&&count($_GET)===1;
    if(!empty($_GET)&&!$game&&(!$early||array_diff(array_keys($_GET),['mpe_join','mpe_return','mpw_ref'])))return;
    $path=wp_parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);
    $root=wp_parse_url(home_url('/'),PHP_URL_PATH);
    if(rtrim((string)$path,'/')!==rtrim((string)$root,'/'))return;
    ob_start(function($html,$phase){
        if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||stripos($html,'mp2-home-supporters')!==false)return $html;
        // Coming Soon outer landing is protected: restore only its approved entry label.
        if(preg_match('~<main\b[^>]*class=["\x27][^"\x27]*\blaunch\b~i',$html)){
            return preg_replace_callback('~<a\b[^>]*href\s*=\s*(["\x27])([^"\x27]+)\1[^>]*>.*?</a\s*>~isu',function($m){
                $url=html_entity_decode($m[2],ENT_QUOTES,'UTF-8');
                $query=wp_parse_url($url,PHP_URL_QUERY);$args=[];
                if(!is_string($query))return $m[0];
                parse_str($query,$args);
                if(($args['mpe_join']??'')!=='1')return $m[0];
                return preg_replace('~(?<=>|^)([^<>]*?)(?:Vòng quay\s*(?:&amp;|&)\s*cuộc đua|Đăng ký sớm ngay|MondoPlay|Vui chơi)([^<>]*?)(?=<|$)~iu','$1Đăng ký sớm$2',$m[0]);
            },$html);
        }
        if(!preg_match('~<body\b[^>]*class=["\x27][^"\x27]*\b(?:mp|mpe-live)\b~i',$html)||strpos($html,'mpa145-assets')===false)return $html;
        $base=plugins_url('../assets/',__FILE__);
        $insert='<link id="mp2-home-supporters" rel="stylesheet" href="'.esc_url($base.'home-supporters.css?v=3').'"><script src="'.esc_url($base.'home-supporters.js?v=3').'"></script>';
        $insert.='<link rel="stylesheet" href="'.esc_url($base.'compact-live.css?v=1').'"><script src="'.esc_url($base.'compact-live.js?v=1').'"></script>';
        return substr_replace($html,$insert,strripos($html,'</body>'),0);
    });
},-23000);
