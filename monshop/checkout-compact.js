(function($){'use strict';
 const mobile=window.matchMedia('(max-width: 720px)');
 function wrap(el,label,extra){
  if(!el||el.parentElement.classList.contains('mp-compact-fold'))return;
  const d=document.createElement('details');d.className='mp-compact-fold '+(extra||'');
  const s=document.createElement('summary');s.textContent=label;d.appendChild(s);el.before(d);d.appendChild(el);return d;
 }
 function init(){
  const form=document.querySelector('form.checkout.woocommerce-checkout');if(!form||!form.classList.contains('mp-checkout-enhanced'))return;
  const root=form.closest('.woocommerce');if(!root)return;
  if(!mobile.matches){document.body.classList.remove('mp-compact-mobile');const card=root.querySelector('.mp-delivery-card'),anchor=form.querySelector('.mp-address-anchor');if(card&&anchor)anchor.after(card);root.querySelectorAll('.mp-compact-fold').forEach(d=>{const content=d.lastElementChild;if(content)d.before(content);d.remove();});const toggle=root.querySelector('.woocommerce-form-coupon-toggle');if(toggle&&toggle._mpOriginal){const info=toggle.querySelector('.woocommerce-info');info.replaceChildren(...toggle._mpOriginal);const link=info.querySelector('.showcoupon');if(link)link.textContent=toggle._mpOriginalLink;delete toggle._mpOriginal;delete toggle.dataset.mpCompact;}form.querySelectorAll('.mp-order-dock').forEach(d=>{const b=d.querySelector('#place_order');if(b)d.before(b);d.remove();});return;}
  document.body.classList.add('mp-compact-mobile');
  const card=root.querySelector('.mp-delivery-card');
  if(card&&form.contains(card)){let anchor=form.querySelector('.mp-address-anchor');if(!anchor){anchor=document.createElement('span');anchor.className='mp-address-anchor';anchor.hidden=true;card.before(anchor);}const first=[...root.children].find(e=>e.matches('.woocommerce-form-coupon-toggle,form.checkout_coupon,.mptr-coupon-picker,.mptr-gift-picker,form.checkout'));if(first)first.before(card);}
  const toggle=root.querySelector('.woocommerce-form-coupon-toggle');
  if(toggle){const link=toggle.querySelector('.showcoupon');const info=toggle.querySelector('.woocommerce-info');if(link&&info&&!toggle.dataset.mpCompact){toggle.dataset.mpCompact='1';toggle._mpOriginal=[...info.childNodes];toggle._mpOriginalLink=link.textContent;const label=document.createElement('strong');label.textContent='Voucher';info.replaceChildren(label,link);link.textContent='Chọn / nhập mã';}}
  const gift=root.querySelector('section.mptr-gift-picker');wrap(gift,'Quà Snack · Chọn quà 0đ','mp-compact-gift');
  const notes=form.querySelector('#order_comments');if(notes){const block=notes.closest('.woocommerce-additional-fields');if(block){const d=wrap(block,'Ghi chú cho shop (không bắt buộc)','mp-compact-notes');if(d&&notes.value.trim())d.open=true;}}
  const table=form.querySelector('.woocommerce-checkout-review-order-table'), button=form.querySelector('#place_order');
  const total=table&&table.querySelector('tr.order-total td');
  if(button&&total&&button.closest('.place-order')){
   let dock=button.closest('.mp-order-dock');if(!dock){dock=document.createElement('div');dock.className='mp-order-dock';const summary=document.createElement('div');summary.className='mp-order-dock-total';const cap=document.createElement('small');cap.textContent='Tổng thanh toán';const amount=document.createElement('strong');amount.className='mp-order-dock-amount';amount.setAttribute('aria-live','polite');summary.append(cap,amount);dock.append(summary);button.before(dock);dock.append(button);}
   dock.querySelector('.mp-order-dock-amount').textContent=total.textContent.trim();
  }
 }
 $(init);$(document.body).on('updated_checkout.mpCompact',init);
 if(mobile.addEventListener)mobile.addEventListener('change',init);else mobile.addListener(init);
})(jQuery);
