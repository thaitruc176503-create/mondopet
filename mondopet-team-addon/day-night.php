<?php
/* Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447 */
if(!defined('ABSPATH'))exit;
function mp447_inject($html,$phase=0){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</head>')===false||stripos($html,'</body>')===false||strpos($html,'mp447-assets')!==false)return $html;
 if(!preg_match('~<body\b[^>]*class=["\']([^"\']*)["\']~i',$html,$m))return $html;
 $classes=preg_split('/\s+/',trim($m[1]));if(!array_intersect($classes,['mp','mpe-live'])||array_intersect($classes,['seller','studio'])||isset($_GET['mp'])&&$_GET['mp']==='seller')return $html;
 $js=file_get_contents(__DIR__.'/day-night.js');$init=file_get_contents(__DIR__.'/day-night-init.js');$css=file_get_contents(__DIR__.'/day-night.css');$palette=file_get_contents(__DIR__.'/customer-theme.css');if(!$js||!$init||!$css||!$palette)return $html;
 // Set saved preference before paint. Place palette last to cover styles injected later in the page.
 $head='<script id="mp447-assets">'.$init.'</script><style>'.$css.'</style>';
 $start=stripos($html,'<head>');if($start===false)return $html;$html=substr_replace($html,$head,$start+6,0);
 return substr_replace($html,'<style id="mp447-palette">'.$palette.'</style><script>'.$js.'</script>',strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){if(is_admin()||wp_doing_ajax()||(defined('REST_REQUEST')&&REST_REQUEST)||is_feed()||is_preview()||strtoupper($_SERVER['REQUEST_METHOD']??'')!=='GET')return;ob_start('mp447_inject');},-21000);
