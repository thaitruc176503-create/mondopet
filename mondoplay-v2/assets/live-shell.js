(()=>{'use strict';
const host=document.querySelector('body.mp90-arena'),toggle=document.querySelector('#mp95-menu'),stage=document.querySelector('#mp95-stage');
if(!host||!toggle||!stage)return;
const norm=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
let ready=false;let modal;
function openMenu(e){if(!ready||!modal)return;e.preventDefault();e.stopImmediatePropagation();if(!modal.open)modal.showModal()}
toggle.addEventListener('click',openMenu,true);
function action(label,pattern,root){const all=[...root.querySelectorAll('button,a')];return all.find(n=>!n.disabled&&!n.closest('.mptr-wheel,dialog')&&pattern.test(norm(n).replace(/^[^\p{L}]+/u,'')))||null}
function build(root){
 const categories=[['Nhiệm vụ ngày',/^Nhiệm vụ ngày$/iu],['Nhiệm vụ tuần',/^Nhiệm vụ tuần$/iu],['BXH',/^Bảng xếp hạng$/iu],['Kho quà',/^(Kho quà|Lịch sử quà)$/iu],['Voucher',/^(Voucher|Kho voucher)$/iu],['Luật chơi',/^(Luật chơi|Thể lệ)$/iu]];
 modal=document.createElement('dialog');modal.className='mp2-live-menu';modal.setAttribute('aria-label','Danh mục MondoPlay');const title=document.createElement('h2');title.textContent='Danh mục';const close=document.createElement('button');close.type='button';close.className='mp2-live-close';close.textContent='×';close.setAttribute('aria-label','Đóng');close.onclick=()=>modal.close();modal.append(title,close);
 for(const [label,pattern] of categories){const b=document.createElement('button');b.type='button';b.className='mp2-live-category';b.textContent=label+' ›';b.onclick=()=>{modal.close();const current=stage.querySelector('#mpts-root')||root;const target=action(label,pattern,current);if(target){target.click();}else{host.classList.add('mp95-expanded');toggle.setAttribute('aria-expanded','true');const original=[...root.querySelectorAll('button,a,summary')].find(n=>pattern.test(norm(n)));if(original){original.scrollIntoView({block:'center'});original.focus();}else root.scrollIntoView({block:'start'});}};modal.append(b)}
 const legacy=document.createElement('button');legacy.type='button';legacy.className='mp2-live-category';legacy.textContent='Tất cả chức năng hiện có ›';legacy.onclick=()=>{modal.close();host.classList.add('mp95-expanded');toggle.setAttribute('aria-expanded','true');root.scrollIntoView({block:'start'})};modal.append(legacy);
 const back=document.createElement('button');back.type='button';back.className='mp2-live-back';back.textContent='Về vòng quay';back.onclick=()=>modal.close();modal.append(back);modal.addEventListener('close',()=>toggle.focus());
 let outside=false;modal.addEventListener('pointerdown',e=>{outside=e.target===modal});modal.addEventListener('click',e=>{if(outside&&e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}outside=false});document.body.append(modal);
}
function refresh(){const root=stage.querySelector('#mpts-root'),wheel=root?.querySelector('.mptr-wheel');if(!root||!wheel||!wheel.querySelector('.mptr-disc'))return;if(!wheel.getClientRects().length)return;
 if(!ready){ready=true;host.classList.add('mp2-live-ready');build(root);const tpl=document.querySelector('#mp2-live-feed');if(tpl&&!document.querySelector('#mp2-live-winners'))stage.after(tpl.content.cloneNode(true));}
 const hall=document.querySelector('.mp90-hall');if(hall&&document.querySelector('#mp2-live-winners'))hall.hidden=true;
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
new MutationObserver(schedule).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden']});schedule();setTimeout(schedule,1500);
})();