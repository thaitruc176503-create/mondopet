<?php
/**
 * Plugin Name: MondoPet — Compact header and mascot prank
 * Description: Move the existing Lucian switch to the header; restore the real-bag interaction only between the two original mascot posters.
 * Version: 1.0.0
 */
if (!defined('ABSPATH')) exit;
function mpfix_original_bag() {
 $dir=WP_PLUGIN_DIR.'/mondopet-banner-prank';
 if (!is_dir($dir)) return '';
 $matches=[]; $images=[];
 try {
  foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS)) as $file){
   if(!$file->isFile()||$file->isLink()||!preg_match('/\.(png|webp|gif|jpe?g)$/i',$file->getFilename())) continue;
   $relative=substr($file->getPathname(),strlen($dir)+1);
   $images[]=$relative;
   if(preg_match('/bag|pack|pouch|tui|túi|goi|gói|product/i',$file->getFilename())) $matches[]=$relative;
  }
 } catch(Exception $e){return '';}
 $chosen=count($matches)===1?$matches[0]:(count($images)===1?$images[0]:'');
 if(!$chosen)return '';
 return plugins_url('mondopet-banner-prank/'.implode('/',array_map('rawurlencode',explode('/',$chosen))));
}
function mpfix_header_html($html,$phase=0){
 if(!($phase&PHP_OUTPUT_HANDLER_FINAL)||!is_string($html)||http_response_code()>=300||stripos($html,'</body>')===false||strpos($html,'mpfix-header-assets')!==false) return $html;
 if(!preg_match('~<body\b[^>]*class=["\']([^"\']*)["\']~i',$html,$m))return $html;
 $classes=preg_split('/\s+/',trim($m[1]));
 if(!array_intersect($classes,['mp','mpe-live'])||array_intersect($classes,['seller','studio']))return $html;
 $css=file_get_contents(__DIR__.'/header.css');$js=file_get_contents(__DIR__.'/header.js');
 if(!$css||!$js)return $html;
 $cfg=wp_json_encode(['bag'=>mpfix_original_bag()],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT);
 $inject='<style id="mpfix-header-assets">'.$css.'</style><script>window.MPFIX_CONFIG='.$cfg.';'.$js.'</script>';
 return substr_replace($html,$inject,strripos($html,'</body>'),0);
}
add_action('template_redirect',function(){
 if(is_admin()||wp_doing_ajax()||is_feed()||(defined('REST_REQUEST')&&REST_REQUEST)||($_SERVER['REQUEST_METHOD']??'')!=='GET'||($_GET['mp']??'')==='seller')return;
 ob_start('mpfix_header_html');
},-30000);
