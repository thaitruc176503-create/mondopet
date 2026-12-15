<?php
/* Shared MondoPlay arena presentation. No mutation of scores or rewards. */
if(!defined('ABSPATH'))exit;
function mpa145_inject($html,$phase=0){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||stripos($html,'mpa145-assets')!==false)return $html;
 if(!preg_match('~<body\b[^>]*class=["\']([^"\']*)["\']~i',$html,$m))return $html;
 $classes=preg_split('/\s+/',trim($m[1]));
 if(array_intersect($classes,['seller','studio','wp-admin'])||isset($_GET['mp'])&&in_array($_GET['mp'],['seller','cart','checkout'],true))return $html;
 if(function_exists('is_checkout')&&is_checkout()||function_exists('is_cart')&&is_cart())return $html;
 $play=preg_match('~<title[^>]*>[^<]*MondoPlay~iu',$html)||stripos($html,'MondoPlay')!==false;
 if(!array_intersect($classes,['mp','mpe-live'])&&!$play)return $html;
 $cfg=['art'=>plugins_url('arena-laiky-mo.webp',__FILE__).'?v=1.2.47','ajax'=>admin_url('admin-ajax.php'),'life_base'=>plugins_url('',__FILE__),'life'=>json_decode('[{"name":"arena-dog-blink","x":30.961688819390147,"y":29.02777777777778,"w":8.913213448006255,"h":12.083333333333334},{"name":"arena-cat-blink","x":61.14151681000782,"y":34.166666666666664,"w":12.197028928850665,"h":10.555555555555555},{"name":"arena-dog-breath","x":10.398749022673965,"y":41.66666666666667,"w":22.51759186864738,"h":24.583333333333332},{"name":"arena-cat-breath","x":65.3635652853792,"y":48.61111111111111,"w":27.599687255668492,"h":24.444444444444443},{"name":"arena-dog-tail","x":3.2838154808444098,"y":20.833333333333336,"w":16.888193901485536,"h":24.305555555555554},{"name":"arena-cat-tail","x":80.14073494917905,"y":18.333333333333332,"w":16.575449569976545,"h":22.77777777777778}]',true)];
 $out='<style id="mpa145-assets">'.file_get_contents(__DIR__.'/arena.css').'</style><script>window.MPA145='.wp_json_encode($cfg,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';</script><script>'.file_get_contents(__DIR__.'/arena.js').'</script>';
 return substr_replace($html,$out,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){if(is_admin()||wp_doing_ajax()||(defined('REST_REQUEST')&&REST_REQUEST)||is_feed()||is_preview()||strtoupper($_SERVER['REQUEST_METHOD']??'')!=='GET')return;ob_start('mpa145_inject');},-22000);
