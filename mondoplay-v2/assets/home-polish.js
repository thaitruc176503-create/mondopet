(()=>{'use strict';
const root=()=>document.querySelector('#mpts-root');
const norm=e=>(e?.textContent||'').trim().replace(/\s+/g,' ');
function sync(){
 for(const stage of document.querySelectorAll('#mpts-root .mpa145-stage,.mpe-race .mpa145-stage')){
  if(stage.classList.contains('mp2-home-art')||!stage.querySelector('.mpa145-picture'))continue;
  stage.classList.add('mp2-home-art');
  for(const old of stage.querySelectorAll('.mp2-fans,.mp2-home-gift,.mp2-home-spark'))old.remove();
  for(const [side,offset] of [['left',0],['right',6]]){const group=document.createElement('div');group.className='mp2-crowd '+side;group.setAttribute('aria-hidden','true');for(let i=0;i<6;i++){const el=document.createElement('i');el.className='mp2-sen sen-'+(offset+i+1)+' crowd-pos-'+(i+1);el.style.setProperty('--delay',(-.03-i*.08)+'s');group.append(el)}stage.append(group)}
  const gift=document.createElement('div');gift.className='mp2-core';gift.setAttribute('aria-hidden','true');const img=document.createElement('img');img.src='https://mondopet.shopping/wp-content/uploads/2026/12/mp2-ai-gift.png';img.alt='';gift.append(img);stage.append(gift)
 }
 const r=root();if(!r)return;
 for(const h of r.querySelectorAll('h2,h3,h4,strong,b')){if(!/Đua top cùng đồng đội/i.test(norm(h))||norm(h).length>45)continue;
  for(let p=h.parentElement;p&&p!==r;p=p.parentElement){const text=norm(p);if(text.length>650||p.querySelector('.mpts-visible-race,.u379,dialog'))break;
   if(/Bảng xếp hạng/i.test(text)&&/Vòng quay/i.test(text)&&/Nhiệm vụ ngày/i.test(text)&&/Nhiệm vụ tuần/i.test(text)){p.classList.add('mp2-home-actions-card');for(const b of p.querySelectorAll('button')){if(/Bảng xếp hạng|Vòng quay|Nhiệm vụ ngày|Nhiệm vụ tuần/i.test(norm(b))){b.classList.add('mp2-action');if(/Vòng quay/i.test(norm(b)))b.dataset.mp2Kind='wheel'}}break}
  }
 }
}
let pending=false;function run(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sync()})}
function init(){
 // Explicit customer clicks open the single live game; no automatic navigation.
 document.addEventListener('click',e=>{const b=e.target.closest('.mptr-open-rewards,.mptr-spin,.mptr-wheel-button');if(!b||b.closest('#mptr-admin-anchor,.mptr-admin-dialog'))return;e.preventDefault();e.stopImmediatePropagation();const u=new URL(location.origin+'/');u.searchParams.set('mondoplay','1');location.assign(u.href)},true);
 run();new MutationObserver(run).observe(document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();