<?php
if (!defined('ABSPATH')) exit;
// Only identify known embedded app browsers; never bypass Google's OAuth policy.
function mpe_embedded_browser($ua){
 if(!is_string($ua))return '';
 if(preg_match('/Zalo|ZaloWebView/i',$ua))return 'Zalo';
 if(preg_match('/FBAN\/Messenger|FB_IAB\/MESSENGER|MessengerForiOS|Messenger/i',$ua))return 'Messenger';
 if(preg_match('/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i',$ua))return 'Facebook';
 if(preg_match('/Instagram/i',$ua))return 'Instagram';
 return '';
}
function mpe_browser_help($url,$embedded){?>
<div class="mpe-browser-help" data-app="<?php echo esc_attr($embedded);?>">
 <details class="mpe-browser-details" <?php if($embedded)echo 'open';?>>
  <summary>Không thấy nút Google? <span aria-hidden="true">⌄</span></summary>
  <div class="mpe-browser-card">
   <div class="mpe-browser-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg></div>
   <h3>Sen ơi, mở trình duyệt nhé!</h3>
   <p class="mpe-browser-message">Google có thể không hỗ trợ đăng nhập trong trình duyệt tích hợp của ứng dụng.</p>
   <div class="mpe-browser-steps"><b>1.</b><span>Nhấn dấu <strong>···</strong> hoặc menu của ứng dụng.</span><b>2.</b><span>Chọn <strong>Mở bằng trình duyệt ngoài</strong> (Safari hoặc Chrome), nếu có.</span><b>3.</b><span>Nếu không có lựa chọn đó, sao chép liên kết bên dưới và dán vào Safari hoặc Chrome.</span></div>
   <label class="mpe-browser-label">Liên kết đăng ký sớm<input class="mpe-browser-url" type="url" readonly value="<?php echo esc_url($url);?>" autocomplete="off" spellcheck="false"></label>
   <button type="button" class="mpe-browser-copy">Sao chép đường dẫn</button>
   <p class="mpe-browser-status" role="status" aria-live="polite"></p>
  </div>
 </details>
</div>
<?php }
