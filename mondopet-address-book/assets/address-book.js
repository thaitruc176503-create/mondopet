(function(){
  'use strict';
  if (window.__mondopetAddressBook) return;
  window.__mondopetAddressBook = true;
  var cfg = window.MPAB || {};
  var timer = 0, busy = false, lastPayload = '';
  function esc(s){ return String(s || '').replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function field(key){
    var ids = ['shipping-' + key, 'shipping_' + key, 'billing-' + key, 'billing_' + key];
    for (var i=0;i<ids.length;i++){
      var el = document.getElementById(ids[i]);
      if (el) return el;
    }
    var names = ['shipping_' + key, 'billing_' + key];
    for (var j=0;j<names.length;j++){
      var found = document.querySelector('[name="' + names[j] + '"]');
      if (found) return found;
    }
    return null;
  }
  function read(){
    var out = {};
    ['first_name','last_name','phone','address_1','address_2','ward','city','state','postcode','country'].forEach(function(k){var el=field(k);out[k]=el?String(el.value||'').trim():'';});
    if (!out.phone){var phone=document.querySelector('#billing-phone,input[name="billing_phone"],input[autocomplete="tel"]');out.phone=phone?String(phone.value||'').trim():'';}
    return out;
  }
  function setField(key,value){
    var el=field(key); if(!el) return;
    el.value=value||'';
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function addressText(a){return [a.address_1,a.address_2,a.ward,a.city,a.state].filter(Boolean).join(', ');}
  function renderCards(panel){
    var list=panel.querySelector('.mpab-cards');
    if(!list) return;
    var items=Array.isArray(cfg.addresses)?cfg.addresses:[];
    list.innerHTML=items.map(function(a,i){return '<button type="button" class="mpab-card" data-index="'+i+'"><span class="mpab-card-top"><b>'+esc(a.label||'Địa chỉ nhận hàng')+'</b><small>'+(i===0?'Mặc định':'Chọn địa chỉ')+'</small></span><strong>'+esc([a.first_name,a.last_name].filter(Boolean).join(' '))+' · '+esc(a.phone)+'</strong><span>'+esc(addressText(a))+'</span></button>';}).join('');
    list.querySelectorAll('.mpab-card').forEach(function(btn){btn.addEventListener('click',function(){var a=items[Number(btn.dataset.index)];if(!a)return;['first_name','last_name','phone','address_1','address_2','ward','city','state','postcode','country'].forEach(function(k){setField(k,a[k]||'');});panel.querySelector('.mpab-status').textContent='Đã điền địa chỉ đã lưu.';});});
  }
  function panelHTML(){
    if(!cfg.loggedIn) return '<section class="mpab-panel"><div class="mpab-heading"><span>ĐỊA CHỈ NHẬN HÀNG</span><h3>Lưu địa chỉ để đặt hàng nhanh hơn</h3></div><p class="mpab-help">Đăng nhập tài khoản để lưu và dùng lại địa chỉ nhận hàng ở những lần mua sau.</p><a class="mpab-login" href="'+esc(cfg.accountUrl||'/tai-khoan/')+'">Đăng nhập / Tạo tài khoản →</a></section>';
    return '<section class="mpab-panel"><div class="mpab-heading"><span>MONDOPET · ADDRESS BOOK</span><h3>Địa chỉ nhận hàng</h3><p class="mpab-help">Điền thông tin bên dưới, địa chỉ sẽ tự động lưu vào tài khoản để dùng cho lần sau.</p></div><div class="mpab-cards"></div><label class="mpab-label">Tên thẻ địa chỉ<input type="text" class="mpab-label-input" maxlength="40" value="Nhà riêng" placeholder="Ví dụ: Nhà riêng, Công ty"></label><p class="mpab-status" aria-live="polite">Thông tin sẽ được lưu tự động khi bạn điền đủ địa chỉ.</p></section>';
  }
  function inject(){
    var existing=document.querySelector('.mpab-panel');
    if(existing){renderCards(existing);return;}
    var checkout=document.querySelector('.wc-block-checkout');
    if(!checkout) return;
    var target=checkout.querySelector('.wp-block-woocommerce-checkout-shipping-address-block') || checkout.querySelector('.wp-block-woocommerce-checkout-contact-information-block') || checkout.firstElementChild;
    if(!target) return;
    var holder=document.createElement('div');holder.innerHTML=panelHTML();
    var panel=holder.firstElementChild;
    target.parentNode.insertBefore(panel,target);
    renderCards(panel);
  }
  function save(){
    if(!cfg.loggedIn || busy) return;
    var panel=document.querySelector('.mpab-panel'); if(!panel) return;
    var a=read();
    if(!a.first_name || !a.phone || !a.address_1 || (!a.city && !a.state)) return;
    var label=(panel.querySelector('.mpab-label-input')||{}).value || 'Địa chỉ nhận hàng';
    a.label=label;
    var payload=JSON.stringify(a); if(payload===lastPayload) return;
    busy=true; panel.querySelector('.mpab-status').textContent='Đang lưu địa chỉ…';
    var body=new URLSearchParams();body.set('action','mpab_save_address');body.set('nonce',cfg.nonce||'');
    Object.keys(a).forEach(function(k){body.set(k,a[k]||'');});
    fetch(cfg.ajaxUrl,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'},body:body.toString()})
      .then(function(r){return r.json();})
      .then(function(r){if(r&&r.success){cfg.addresses=r.data.addresses||[];lastPayload=payload;renderCards(panel);panel.querySelector('.mpab-status').textContent='✓ Đã tự động lưu địa chỉ vào tài khoản.';}else{panel.querySelector('.mpab-status').textContent=(r&&r.data&&r.data.message)||'Chưa lưu được địa chỉ. Vui lòng kiểm tra lại.';}})
      .catch(function(){panel.querySelector('.mpab-status').textContent='Mất kết nối, địa chỉ chưa được lưu.';})
      .finally(function(){busy=false;});
  }
  function schedule(){if(!cfg.loggedIn)return;window.clearTimeout(timer);timer=window.setTimeout(save,1400);}
  function init(){
    if (!document.querySelector('.wc-block-checkout')) return;
    inject();
    document.addEventListener('input',function(e){if(e.target&&(/^(shipping|billing)[-_]/.test(e.target.id||'')||/^(shipping|billing)_/.test(e.target.name||'')||e.target.matches('#billing-phone,input[autocomplete="tel"]')))schedule();},true);
    document.addEventListener('change',function(e){if(e.target&&(/^(shipping|billing)[-_]/.test(e.target.id||'')||/^(shipping|billing)_/.test(e.target.name||'')))schedule();},true);
    var obs=new MutationObserver(function(){inject();});obs.observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
