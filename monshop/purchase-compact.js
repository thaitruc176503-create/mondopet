(function($){'use strict';
 const mobile=matchMedia('(max-width:720px)');
 const q=(s,r=document)=>r.querySelector(s);
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;};
 function fold(el,label){if(!el||el.closest('.mp139-fold,.mp-compact-fold'))return;const d=make('details','mp139-fold'),s=make('summary','',label);el.before(d);d.append(s,el);return d;}
 function cart(){
  if(!document.body.classList.contains('woocommerce-cart'))return;
  const form=q('form.woocommerce-cart-form'),totals=q('.cart_totals'),link=totals&&q('.checkout-button',totals),total=totals&&q('.order-total td',totals);
  document.body.classList.toggle('mp139-cart-mobile',mobile.matches&&!!form&&!!link&&!!total);
  if(!form||!link||!total)return;
  for(const input of form.querySelectorAll('input.qty:not([type=hidden])')){
   if(input.closest('.mp139-quantity')||input.readOnly||input.disabled)continue;
   const wrapper=make('div','mp139-quantity'),minus=make('button','mp139-step','−'),plus=make('button','mp139-step','+');
   minus.type=plus.type='button';minus.setAttribute('aria-label','Giảm số lượng');plus.setAttribute('aria-label','Tăng số lượng');
   input.before(wrapper);wrapper.append(minus,input,plus);
   function state(){const n=Number(input.value),min=input.min===''?0:Number(input.min),max=input.max===''?Infinity:Number(input.max);minus.disabled=n<=min||input.disabled;plus.disabled=n>=max||input.disabled;}
   for(const [b,delta] of [[minus,-1],[plus,1]])b.addEventListener('click',()=>{if(b.disabled)return;try{delta>0?input.stepUp():input.stepDown();}catch(e){return;}input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));const update=q('[name=update_cart]',form);if(update)update.disabled=false;state();});
   input.addEventListener('input',state);input.addEventListener('change',state);state();
  }
  // Keep coupon fields and the native update button in the original cart form.
  const coupon=q('td.actions .coupon',form);fold(coupon,'Voucher · Chọn hoặc nhập mã');
  const gift=q('section.mptr-gift-picker');fold(gift,'Quà Snack · Chọn quà 0đ');
  let dock=q('.mp139-cart-dock',totals);if(!dock){dock=make('div','mp139-cart-dock');const info=make('div','mp139-cart-amount');const label=make('small','','Tổng thanh toán');const val=make('strong','');val.setAttribute('aria-live','polite');info.append(label,val);link.before(dock);dock.append(info,link);}
  q('.mp139-cart-amount strong',dock).textContent=total.textContent.trim();
  if(!link.dataset.mp139Bound){link.dataset.mp139Bound='1';link.addEventListener('click',e=>{const f=q('form.woocommerce-cart-form'),u=f&&q('[name=update_cart]',f);if(u&&!u.disabled){e.preventDefault();u.click();const status=q('.mp139-cart-status')||make('p','mp139-cart-status');status.setAttribute('role','status');status.textContent='Đang cập nhật số lượng. Vui lòng kiểm tra tổng mới trước khi thanh toán.';if(!status.isConnected)dock.before(status);}});}
  const update=q('[name=update_cart]',form);if(update)update.textContent='Cập nhật giỏ hàng';
 }
 function checkout(){
  const form=q('form.checkout.woocommerce-checkout');if(!form||!document.body.classList.contains('mp-compact-mobile')||!mobile.matches)return;
  const root=form.closest('.woocommerce');if(!root)return;
  const table=q('.woocommerce-checkout-review-order-table',form);if(!table)return;
  // Keep the real checkout form, table and payment handlers. Recreate presentation-only heading after fragment refresh.
  const tbody=q('tbody',table);if(tbody&&!q('.mp139-shop-heading',tbody)){const row=make('tr','mp139-shop-heading'),td=make('td','');td.colSpan=2;const title=make('strong','','MondoPet'),edit=make('a','mp139-edit-cart','Sửa giỏ hàng ›');const cartLink=q('a.u442-cart');if(cartLink)edit.href=cartLink.href;td.append(title,edit);row.append(td);tbody.prepend(row);}
  const foot=q('tfoot',table);if(foot&&!q('.mp139-summary-heading',foot)){const row=make('tr','mp139-summary-heading'),td=make('td','','Tóm tắt đơn hàng');td.colSpan=2;row.append(td);foot.prepend(row);}
  // Move no form inside another form. Existing gift and coupon handlers remain unchanged.
  const coupon=q('form.checkout_coupon',root);const picker=q('.mptr-coupon-picker',root);
  if(coupon&&picker&&!coupon.contains(picker)){const field=q('[name=coupon_code]',coupon);if(field)(field.closest('.form-row')||field).before(picker);}
  const gift=q('.mptr-gift-picker',root);if(gift&&gift.tagName==='SECTION')fold(gift,'Quà Snack · Chọn quà 0đ');
  const name=q('.mp-order-dock-amount',form);if(name){const total=q('tr.order-total td',table);if(total)name.textContent=total.textContent.trim();}
 }
 function init(){cart();checkout();}
 $(init);$(document.body).on('updated_wc_div updated_cart_totals updated_checkout applied_coupon removed_coupon applied_coupon_in_checkout removed_coupon_in_checkout',init);
 if(mobile.addEventListener)mobile.addEventListener('change',init);else mobile.addListener(init);
})(jQuery);
