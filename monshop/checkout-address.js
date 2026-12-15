(function($){'use strict';
function init(){
 const form=document.querySelector('form.checkout.woocommerce-checkout'), billing=form&&form.querySelector('.woocommerce-billing-fields');
 if(!billing||form.dataset.mpAddressReady||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
 const fields=['first_name','phone','city','address_1','email'];
 const find=k=>billing.querySelector('[name="billing_'+k+'"]');
 if(fields.some(k=>!find(k)))return;
 const config=window.mpAddressConfig||{}, extra=find('address_2');
 const inputs=fields.map(find).concat(extra?[extra]:[]);
 if(extra){if(extra.value.trim())find('address_1').value=[find('address_1').value.trim(),extra.value.trim()].filter(Boolean).join(', ');extra.value='';extra.required=false;const row=extra.closest('.form-row');if(row)row.hidden=true;}
 if(config.loggedIn&&config.email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.email)){find('email').value=config.email;const row=find('email').closest('.form-row');if(row)row.hidden=true;}
 let addresses=Array.isArray(config.addresses)?config.addresses:[];
 const card=document.createElement('section');card.className='mp-delivery-card';card.innerHTML='<div class="mp-delivery-head"><span class="mp-delivery-pin" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span><div><h2>Địa chỉ nhận hàng</h2><small class="mp-delivery-tag"></small></div><button type="button" class="mp-delivery-edit">Thay đổi</button></div><strong class="mp-delivery-name"></strong><p class="mp-delivery-line"></p><small class="mp-delivery-email"></small>';
 const dialog=document.createElement('dialog');dialog.className='mp-delivery-dialog';dialog.setAttribute('aria-labelledby','mp-delivery-title');dialog.innerHTML='<div class="mp-delivery-modal-head"><div><h2 id="mp-delivery-title">Địa chỉ nhận hàng</h2><p>Điền thông tin để MondoPet giao hàng đúng nơi.</p></div><button type="button" class="mp-delivery-close" aria-label="Đóng">×</button></div><div class="mp-delivery-modal-body"></div><div class="mp-delivery-modal-foot"><p class="mp-delivery-message" role="status" aria-live="polite"></p><button type="button" class="mp-delivery-save"></button></div>';
 billing.before(card);billing.before(dialog);dialog.querySelector('.mp-delivery-modal-body').appendChild(billing);form.dataset.mpAddressReady='1';form.classList.add('mp-checkout-enhanced');
 const edit=card.querySelector('.mp-delivery-edit'),close=dialog.querySelector('.mp-delivery-close'),save=dialog.querySelector('.mp-delivery-save'),msg=dialog.querySelector('.mp-delivery-message');
 save.textContent=config.loggedIn?'Lưu địa chỉ mặc định':'Dùng địa chỉ này';
 let saved=inputs.map(e=>e.value),busy=false;
 const chooser=document.createElement('div');chooser.className='mp-address-choices';chooser.hidden=false;
 const tabs=document.createElement('div');tabs.className='mp-address-tabs';
 const oldBtn=document.createElement('button'),newBtn=document.createElement('button');oldBtn.type=newBtn.type='button';oldBtn.textContent='Địa chỉ đã lưu';newBtn.textContent='+ Địa chỉ mới';tabs.append(oldBtn,newBtn);
 const label=document.createElement('label');label.textContent='Chọn địa chỉ đã lưu';label.htmlFor='mp-address-select';const select=document.createElement('select');select.id='mp-address-select';const empty=document.createElement('p');empty.className='mp-address-empty';empty.textContent='Chưa có địa chỉ đã lưu. Hãy thêm địa chỉ mới.';chooser.append(tabs,label,select,empty);billing.before(chooser);
 function mode(isNew){oldBtn.setAttribute('aria-pressed',String(!isNew));newBtn.setAttribute('aria-pressed',String(isNew));label.hidden=select.hidden=isNew||!addresses.length;empty.hidden=isNew||!!addresses.length;billing.hidden=!isNew&&!addresses.length;save.disabled=!isNew&&!addresses.length;}
 oldBtn.addEventListener('click',()=>{if(addresses.length){select.value=select.value==='new'?'0':select.value;select.dispatchEvent(new Event('change'));}mode(false);});
 newBtn.addEventListener('click',()=>{select.value='new';select.dispatchEvent(new Event('change'));mode(true);});
 function choices(){select.replaceChildren();addresses.forEach((a,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=[a.first_name,a.address_1,a.city].filter(Boolean).join(' · ');select.append(o);});const n=document.createElement('option');n.value='new';n.textContent='+ Thêm địa chỉ mới';select.append(n);const match=addresses.findIndex(a=>['first_name','phone','city','address_1'].every(k=>a[k]===find(k).value.trim()));select.value=match<0?'new':String(match);mode(match<0);}
 select.addEventListener('change',()=>{if(select.value==='new'){mode(true);['first_name','phone','city','address_1'].forEach(k=>find(k).value='');if(extra)extra.value='';find('first_name').focus();}else{mode(false);const a=addresses[Number(select.value)];if(!a)return;['first_name','phone','city','address_1'].forEach(k=>find(k).value=a[k]||'');if(extra)extra.value='';if(!config.email&&a.email)find('email').value=a.email;}msg.textContent='';});
 function val(k){return find(k).value.trim();}
 function valid(){return fields.every(k=>val(k))&&/^[+\d().\s-]{8,25}$/.test(val('phone'))&&val('phone').replace(/\D/g,'').length>=9&&val('phone').replace(/\D/g,'').length<=15&&find('email').validity.valid;}
 function refresh(){const complete=valid();card.querySelector('.mp-delivery-tag').textContent=complete?(config.loggedIn?'Địa chỉ mặc định':'Địa chỉ của đơn này'):'Chưa có địa chỉ';card.querySelector('.mp-delivery-name').textContent=complete?val('first_name')+' · '+val('phone'):'Thêm thông tin người nhận';card.querySelector('.mp-delivery-line').textContent=complete?[val('address_1'),val('city')].join(', '):'Cần địa chỉ trước khi đặt hàng.';card.querySelector('.mp-delivery-email').textContent='';edit.textContent=complete?'Thay đổi':'Thêm địa chỉ';}
 function open(){if(dialog.open)return;saved=inputs.map(e=>e.value);msg.textContent='';choices();dialog.showModal();}
 function dismiss(){if(busy)return;inputs.forEach((e,i)=>e.value=saved[i]);dialog.close();refresh();edit.focus();}
 edit.addEventListener('click',open);close.addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
 // All changes use the original WooCommerce fields. No nested form or synthetic order submission.
 save.addEventListener('click',async()=>{if(busy)return;if(!valid()){msg.textContent='Vui lòng kiểm tra họ tên, số điện thoại, email và địa chỉ.';const bad=inputs.find(e=>!e.value.trim()||!e.validity.valid);if(bad)bad.focus();return;}
 busy=true;save.disabled=true;close.disabled=true;msg.textContent='Đang lưu địa chỉ…';try{
 if(config.loggedIn){const data=new URLSearchParams({action:'mp_save_delivery',nonce:config.nonce});inputs.forEach(e=>data.set(e.name,e.value.trim()));const res=await fetch(config.url,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:data.toString()});const result=await res.json();if(!res.ok||!result.success)throw new Error(result.data&&result.data.message||'Chưa lưu được địa chỉ.');if(Array.isArray(result.data.addresses))addresses=result.data.addresses;}
 saved=inputs.map(e=>e.value);dialog.close();refresh();$(document.body).trigger('update_checkout');edit.focus();
 }catch(e){msg.textContent=e.message||'Không thể lưu địa chỉ. Vui lòng thử lại.';}finally{busy=false;save.disabled=false;close.disabled=false;}
 });
 // Prevent accidental order submission while editing, or without a complete delivery address.
 form.addEventListener('click',e=>{if(e.target.closest('#place_order')&&(dialog.open||!valid())){e.preventDefault();e.stopImmediatePropagation();open();}},true);
 $(form).on('checkout_place_order.mpAddress',function(){if(dialog.open||!valid()){open();return false;}return true;});
 dialog.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();save.click();}});
 $(document.body).on('checkout_error.mpAddress',function(){if(!valid()||billing.querySelector('.woocommerce-invalid'))open();});
 $(document.body).on('updated_checkout.mpAddress',function(){if(!dialog.open)refresh();});
 refresh();if(!valid())open();
 // Ordinary checkout fields remain the fallback without JavaScript.
}
$(init);$(document.body).on('updated_checkout',init);
})(jQuery);
