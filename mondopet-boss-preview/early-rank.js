(function(){'use strict';
const cfg=window.MP99_DATA;if(!cfg||window.MP99_EARLY)return;
const norm=e=>(e?.textContent||'').normalize('NFC').replace(/\s+/g,' ').trim();
const seen=new WeakMap();
function isEarly(){const title=document.title||'';const body=(document.body?.innerText||'').normalize('NFC').replace(/\s+/g,' ').trim();return /đăng ký sớm|hội sen tiên phong/i.test(title)||(/hội sen tiên phong/i.test(body)&&/đăng ký sớm/i.test(body))||(/đăng ký sớm.{0,10}quà về trước/i.test(body)&&/coming soon/i.test(body));}
window.MP99_EARLY={isEarly};
function candidate(h){
 let card=null;
 for(let p=h.parentElement,i=0;p&&i<6;p=p.parentElement,i++){
  if(p.matches('body,html,main,nav,footer,dialog,[role="dialog"],#mpts-root')||p.querySelector('.mptr-wheel,dialog')||norm(p).length>18000)break;
  if(/đấu trường chó\s*[–—-]\s*mèo|đăng ký sớm.{0,10}quà về trước|nhiệm vụ ngày/i.test(norm(p)))break;
  if(/top\s*\d+\s*đóng góp|đóng góp trong tuần|xếp hạng cá nhân|ngày liên tục/iu.test(norm(p))||p.querySelector('table,ol,[role="table"],.mptr-rank-list,.mpts-rank-list')){card=p;let top=h;while(top.parentElement&&top.parentElement!==card)top=top.parentElement;const rest=Array.from(card.children).filter(c=>c!==top&&!c.matches('script,style,link'));if(rest.some(c=>!/^(top\s*\d+\s*đóng góp trong tuần|đóng góp trong tuần)$/iu.test(norm(c))))return {card,top};}
 }
 if(card){let top=h;while(top.parentElement&&top.parentElement!==card)top=top.parentElement;return {card,top};}return null;
}
function build(h){const found=candidate(h);if(!found)return;const {card,top}=found;if(seen.has(card)||card.querySelector(':scope > .mp99-early-controls'))return;const old=card.querySelector(':scope > .mp96-rank-toggle');if(old)return;
 const box=document.createElement('div');box.className='mp99-early-controls';const b=document.createElement('button');b.type='button';b.className='mp99-early-toggle';const a=document.createElement('a');a.className='mp99-early-link';a.href=cfg.url;a.textContent='Công bố kết quả';box.append(b,a);
 const prize=document.createElement('section');prize.className='mp99-prizes';const title=document.createElement('strong');title.textContent='🏆 Giải thưởng BXH';const info=document.createElement('p');info.textContent=cfg.prizes||'Chưa có giải thưởng BXH được công bố.';prize.append(title,info);
 top.after(box,prize);card.classList.add('mp99-early-card');let expanded=false;
 function update(){for(const c of card.children){if(c===top||c===box||c===prize||c.matches('script,style,link')||/^(top\s*\d+\s*đóng góp trong tuần|đóng góp trong tuần)$/iu.test(norm(c)))continue;c.classList.toggle('mp99-fold-hidden',!expanded);}const label=expanded?'Thu gọn BXH ↑':'Mở rộng BXH ↓';if(b.textContent!==label)b.textContent=label;if(b.getAttribute('aria-expanded')!==String(expanded))b.setAttribute('aria-expanded',String(expanded));}
 b.addEventListener('click',()=>{expanded=!expanded;update()});seen.set(card,update);update();
}
function run(){if(!isEarly())return;document.body.classList.add('mp99-early');for(const h of document.querySelectorAll('h1,h2,h3,h4,[role="heading"],div,span,strong,b')){if(h.closest('nav,dialog,[role="dialog"],.mp99-prizes,.mp96-rank-panel'))continue;if(!/^Bảng xếp hạng Sen$/iu.test(norm(h)))continue;if([...h.children].some(c=>norm(c)===norm(h)))continue;build(h);}for(const c of document.querySelectorAll('.mp99-early-card'))seen.get(c)?.();}
let pending=false;function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;run()})}function start(){run();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
