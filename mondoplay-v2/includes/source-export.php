<?php
defined('ABSPATH') || exit;
// Administrator-only source export. Never include database, credentials, wp-config, media or logs.
add_action('admin_menu',function(){
 add_management_page('MondoPlay – Mã nguồn gốc','MondoPlay – Mã nguồn gốc','manage_options','mp2-source-export',function(){
  if(!current_user_can('manage_options'))wp_die('Forbidden',403);
  $url=wp_nonce_url(admin_url('admin-post.php?action=mp2_source_export'),'mp2_source_export');
  echo '<div class="wrap"><h1>Mã nguồn Team &amp; Streak</h1><p>Tải riêng mã PHP, JavaScript và CSS của plugin hiện hành để đối chiếu. Không chứa cơ sở dữ liệu, hồ sơ khách hoặc wp-config.php.</p><a class="button button-primary" href="'.esc_url($url).'">Tải ZIP mã nguồn</a></div>';
 });
});
add_action('admin_post_mp2_source_export',function(){
 if(!current_user_can('manage_options')||!check_admin_referer('mp2_source_export'))wp_die('Forbidden',403);
 if(!class_exists('ZipArchive'))wp_die('Máy chủ không hỗ trợ ZIP.');
 $root=realpath(WP_PLUGIN_DIR.'/mondopet-team-addon');
 if(!$root||!is_file($root.'/mondopet-team-addon.php'))wp_die('Không tìm thấy plugin gốc.');
 $temp=wp_tempnam('mp2-legacy-source.zip');if(!$temp)wp_die('Không tạo được tệp tạm.');
 $zip=new ZipArchive();if($zip->open($temp,ZipArchive::CREATE|ZipArchive::OVERWRITE)!==true){@unlink($temp);wp_die('Không tạo được ZIP.');}
 try{
  $it=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root,FilesystemIterator::SKIP_DOTS));
  $count=0;$bytes=0;
  foreach($it as $file){
   if(!$file->isFile()||$file->isLink())continue;
   $path=$file->getRealPath();if(!$path||strpos($path,$root.DIRECTORY_SEPARATOR)!==0)continue;
   $rel=substr($path,strlen($root)+1);
   if(!preg_match('~\.(php|js|css)$~i',$rel)||preg_match('~(^|/)(?:\.|config|secret|credential|backup|cache|log)[^/]*(?:/|$)~i',$rel))continue;
   $size=$file->getSize();if(++$count>1000||($bytes+=$size)>30000000)throw new RuntimeException('Giới hạn ZIP.');
   if(!$zip->addFile($path,'mondopet-team-addon/'.$rel))throw new RuntimeException('Không thêm được tệp.');
  }
  if(!$count||!$zip->close())throw new RuntimeException('Không hoàn tất ZIP.');
  nocache_headers();header('Content-Type: application/zip');header('Content-Disposition: attachment; filename="mondopet-team-addon-source.zip"');header('Content-Length: '.filesize($temp));readfile($temp);@unlink($temp);exit;
 }catch(Throwable $e){@$zip->close();@unlink($temp);wp_die('Không xuất được mã nguồn.');}
});
