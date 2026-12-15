<?php
if(!defined('ABSPATH'))exit;
function mp99_is_early_html($html){
 return is_string($html) && (preg_match('~<title[^>]*>[^<]*(?:Đăng ký sớm|Hội sen tiên phong)~iu',$html) || (stripos($html,'HỘI SEN TIÊN PHONG')!==false && stripos($html,'Bảng xếp hạng Sen')!==false));
}
function mp99_early_assets($html){
 if(!is_string($html)||stripos($html,'</body>')===false||strpos($html,'mp99-early-rank')!==false)return $html;
 $cfg=wp_json_encode(['prizes'=>mp96_prize_text(),'url'=>home_url('/?mondo_boss_winners=1')],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
 $css='<style id="mp99-early-style">.mp99-early-card{border-radius:20px}.mp99-early-controls{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;margin:10px 0;box-sizing:border-box}.mp99-early-toggle{padding:9px 12px;min-height:44px;border:1px solid #88c6af;border-radius:12px;font:700 13px/1.3 system-ui;background:#d9f3e7;color:#164c3e;cursor:pointer}.mp99-early-link{color:inherit;text-decoration:underline;font-size:13px}.mp99-prizes{margin:8px 0 14px;padding:12px;border:1px solid #d2aa62;background:#fff2d3;color:#553a18;border-radius:14px;text-align:left}.mp99-prizes strong{font-size:15px}.mp99-prizes p{margin:5px 0 0;white-space:pre-wrap;font-size:13px;line-height:1.45}.mp99-fold-hidden{display:none!important}.mp99-early-toggle:focus-visible{outline:3px solid #277b65;outline-offset:2px}</style>';
 return substr_replace($html,$css.'<script id="mp99-early-rank">window.MP99_DATA='.$cfg.';'.file_get_contents(__DIR__.'/early-rank.js').'</script>',strripos($html,'</body>'),0);
}
// Some early-access views are rendered before template_redirect (or from a GET AJAX view).
// This fallback only augments full HTML documents with the actual early-access markers.
add_action('init',function(){
 if(($_SERVER['REQUEST_METHOD']??'')!=='GET'||(is_admin()&&!wp_doing_ajax())||(defined('REST_REQUEST')&&REST_REQUEST)||defined('WP_CLI')&&WP_CLI)return;
 ob_start(function($html,$phase){if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||http_response_code()>=300||!mp99_is_early_html($html)||stripos($html,'</html>')===false)return $html;return mp99_early_assets($html);});
},-9999);
