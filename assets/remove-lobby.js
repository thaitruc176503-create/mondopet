(()=>{'use strict';
const norm=e=>(e?.textContent||'').normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase();
const pairs=[['đấu trường','đua điểm cùng đội'],['cấp lửa','bộ sưu tập huy hiệu'],['nhiệm vụ ngày','thử thách mỗi ngày'],['nhiệm vụ tuần','chinh phục cột mốc'],['vòng quay','quay & nhận thưởng'],['bảng xếp hạng','top sen đóng góp'],['kho vật phẩm','voucher và quà']];
const forbidden='dialog,[role="dialog"],.mptr-wheel,.mpa145-stage,.mpts-visible-race,.u379,#mp2-live-direct,#mp2-direct-dialog';
const safe=e=>e&&e!==document.body&&e!==document.documentElement&&!e.matches('main,#mpts-root,nav.mobile,header,footer,'+forbidden)&&!e.closest('dialog,[role="dialog"],.mptr-wheel')&&!e.querySelector(forbidden);
function hide(e){if(safe(e))e.classList.add('mp2-retired-lobby')}
function exactNodes(root,txt){return [...root.querySelectorAll('h1,h2,h3,h4,strong,b,small,span,p,div')].filter(e=>norm(e)===txt&&!Array.from(e.children).some(c=>norm(c)===txt))}
function run(){
 const markers=[...exactNodes(document,'sảnh vui chơi'),...exactNodes(document,'mondoplay / game lobby')];
 if(!markers.length)return;
 for(const mark of markers){
  if(mark.closest('dialog,[role="dialog"]'))continue;
  let hero=null,scope=null;
  for(let p=mark.parentElement;p&&p!==document.body;p=p.parentElement){
   const t=norm(p);
   if(!hero&&safe(p)&&t.includes('sảnh vui chơi')&&t.includes('lượt quay khả dụng')&&t.includes('ngày giữ lửa')&&t.length<700)hero=p;
   if(t.includes('sảnh vui chơi')&&pairs.filter(([a,b])=>t.includes(a)&&t.includes(b)).length>=5){scope=p;break}
   if(p.matches('main'))break;
  }
  if(!scope)continue;
  if(hero){
   // Prefer the full hero, not the heading alone.
   for(let p=hero.parentElement;p&&p!==scope&&safe(p);p=p.parentElement){const t=norm(p);if(t.length>700||pairs.some(([a,b])=>t.includes(a)&&t.includes(b)))break;if(t.includes('sảnh vui chơi')&&t.includes('lượt quay khả dụng'))hero=p;}
   hide(hero);
  }
  const cards=[];
  for(const [title,sub] of pairs){
   for(const leaf of exactNodes(scope,sub)){
    let card=null;
    for(let p=leaf.parentElement;p&&p!==scope;p=p.parentElement){
     if(!safe(p))break;const t=norm(p);if(t.length>250||pairs.filter(([a,b])=>t.includes(a)&&t.includes(b)).length>1)break;
     if(t.includes(title)&&t.includes(sub)){card=p;if(p.matches('button,a,[role="button"]'))break}
    }
    if(card)cards.push(card);
   }
  }
  // Collapse the card grid as a unit if it contains only identified cards.
  for(const card of cards){
   let group=card;
   for(let p=card.parentElement;p&&p!==scope&&safe(p);p=p.parentElement){const t=norm(p),n=pairs.filter(([a,b])=>t.includes(a)&&t.includes(b)).length;if(n>=5&&t.length<850&&!t.includes('sảnh vui chơi')&&Array.from(p.children).every(c=>cards.some(k=>c.contains(k)))){group=p;break}}
   hide(group)
  }
 }
}
let pending=false;function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;run()})}
function start(){schedule();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();