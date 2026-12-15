(()=>{'use strict';
const isHome=!new URLSearchParams(location.search).has('mondoplay');
const norm=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
function common(a,b,root){for(let p=a?.parentElement;p&&p!==root;p=p.parentElement)if(p.contains(b))return p;return null}
function wrap(target,cls,label){if(!target||target.closest('details.'+cls)||target.querySelector('dialog[open]'))return;const d=document.createElement('details');d.className=cls;const s=document.createElement('summary');s.textContent=label;target.before(d);d.append(s,target)}
function compact(){const root=document.querySelector('#mpts-root');if(!root)return;root.classList.add('mp2-compact-live');
 if(!isHome)return;
 const teams=[...root.querySelectorAll('.mpts-team')].filter(e=>!e.closest('dialog'));if(teams.length===2){const group=common(teams[0],teams[1],root);const race=root.querySelector('.mpts-visible-race');if(group&&race&&!group.contains(race)&&!race.contains(group)&&!group.querySelector('dialog')&&!race.closest('dialog')){
 const lock=teams.every(t=>/Đã khóa đội|Đội của bạn|Đội của Sen/i.test(norm(t)));if(lock)wrap(group,'mp2-team-details','Đội của bạn · xem đội');const block=group.closest('.mp2-team-details')||group;if(block.parentElement===race.parentElement&&block.compareDocumentPosition(race)&Node.DOCUMENT_POSITION_FOLLOWING)block.before(race);
 }}
 const heads=[...root.querySelectorAll('h2,h3,h4,strong,b')].filter(e=>/^Đua top cùng đồng đội$/iu.test(norm(e).replace(/^[^\p{L}]+/u,'')));for(const h of heads){for(let p=h.parentElement;p&&p!==root;p=p.parentElement){const t=norm(p);if(t.length<650&&/Bảng xếp hạng/i.test(t)&&/Vòng quay/i.test(t)&&/Nhiệm vụ ngày/i.test(t)&&/Nhiệm vụ tuần/i.test(t)&&!p.querySelector('.mpts-visible-race,.mpts-team,.u379,dialog')){wrap(p,'mp2-home-actions','Chơi & nhiệm vụ');break}}}
}
function gallery(){for(const d of document.querySelectorAll('dialog.mpfl-gallery')){if(d.dataset.mp2Close)return;d.dataset.mp2Close='1';let start=false;d.addEventListener('pointerdown',e=>{start=e.target===d});d.addEventListener('click',e=>{if(start&&e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}start=false})}}
let queued=false;function run(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;compact();gallery()})}function init(){run();new MutationObserver(run).observe(document.body,{childList:true,subtree:true})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();