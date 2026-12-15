<?php
defined('ABSPATH') || exit;
// Live presentation bridge: reuse existing game handler and native reward AJAX.
// No new odds, credits, claims or changes to the legacy ledger.
add_action('template_redirect',function(){
    if(is_admin()||wp_doing_ajax()||is_feed()||(defined('REST_REQUEST')&&REST_REQUEST))return;
    if(strtoupper($_SERVER['REQUEST_METHOD']??'GET')!=='GET'||($_GET['mondoplay']??'')!=='1'||count($_GET)!==1)return;
    if(!function_exists('mpboss90_game')||!function_exists('mpts_inject'))return;
    $level=ob_get_level();ob_start();
    try{
        mpboss90_game();
        $html=ob_get_clean();
    }catch(Throwable $e){while(ob_get_level()>$level)ob_end_clean();return;}
    if(!is_string($html)||strpos($html,'mpts-assets')===false||strpos($html,'mp95-stage')===false||stripos($html,'</body>')===false)return;
    if(function_exists('mpa145_inject')&&strpos($html,'mpa145-assets')===false){try{$art=mpa145_inject($html,PHP_OUTPUT_HANDLER_FINAL);if(is_string($art))$html=$art;}catch(Throwable $e){}}
    $base=plugins_url('../assets/',__FILE__);
    $rows=get_option('mpboss80_verified_winners',[]);$feed='<section id="mp2-live-winners" class="mp2-live-winners"><h2>Sen nhận thưởng</h2><p>Quà và voucher đã xác minh.</p>';$shown=0;
    if(is_array($rows))foreach(array_reverse($rows) as $row){
        if($shown>=6)break;
        if(!is_array($row)||!in_array($row['kind']??'',['coupon','gift'],true)||empty($row['name'])||empty($row['prize'])||empty($row['reference']))continue;
        $name=trim((string)$row['name']);$initial=preg_match('/^./u',$name,$match)?$match[0]:'Sen';
        $feed.='<article><b>'.esc_html($initial.'***').'</b><span>'.esc_html($row['prize']).'</span><small>'.esc_html($row['date']??'').'</small></article>';$shown++;
    }
    if(!$shown)$feed.='<p>Chưa có kết quả được công bố.</p>';
    $feed.='<a href="'.esc_url(home_url('/?mondo_boss_winners=1')).'">Xem tất cả ›</a></section>';
    $insert='<template id="mp2-live-feed">'.$feed.'</template><link rel="stylesheet" href="'.esc_url($base.'live-shell.css?v=1').'"><script src="'.esc_url($base.'live-shell.js?v=1').'"></script>';
    if(strpos($html,'mpa145-assets')!==false)$insert.='<link id="mp2-home-supporters" rel="stylesheet" href="'.esc_url($base.'home-supporters.css?v=3').'"><script src="'.esc_url($base.'home-supporters.js?v=3').'"></script>';
    $insert.='<link rel="stylesheet" href="'.esc_url($base.'compact-live.css?v=1').'"><script src="'.esc_url($base.'compact-live.js?v=1').'"></script>';
    nocache_headers();echo substr_replace($html,$insert,strripos($html,'</body>'),0);exit;
},-10001);
