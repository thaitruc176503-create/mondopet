(function(){'use strict';
const host=document.querySelector('body.mp90-arena');if(!host)return;
const toggle=document.getElementById('mp95-menu'),stage=document.getElementById('mp95-stage');if(!toggle||!stage)return;
const norm=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
const folded=new Set();let expanded=false,active=null,attempted=null;
function syncMenu(){host.classList.toggle('mp95-expanded',expanded);toggle.setAttribute('aria-expanded',String(expanded));toggle.setAttribute('aria-label',expanded?'Đóng danh mục':'Mở danh mục');toggle.textContent=expanded?'✕':'☰';}
toggle.addEventListener('click',()=>{expanded=!expanded;syncMenu();});
function fold(e,root){if(!e||e===root||e===stage||e===host||e.contains(stage)||e.contains(toggle)||e.contains(root)||e.matches('dialog,script,style,link')||e.querySelector('dialog,.mptr-wheel'))return false;if(!folded.has(e)){e.classList.add('mp95-fold');folded.add(e);}return true;}
function hideLobby(root){
 const headings=[...host.querySelectorAll('h1,h2,h3,h4,strong,b,div,span')].filter(e=>e.childElementCount<=1&&/^(Sảnh vui chơi|Chơi\s*&\s*nhận thưởng|Trung tâm thử thách)$/iu.test(norm(e)));
 for(const h of headings){let target=null;for(let e=h.parentElement;e&&e!==host&&e!==root&&!e.contains(stage)&&!e.contains(root)&&!e.contains(toggle);e=e.parentElement){const t=norm(e);if(/Nhiệm vụ ngày/iu.test(t)&&/Nhiệm vụ tuần/iu.test(t)&&/Bảng xếp hạng/iu.test(t)&&/Vòng quay/iu.test(t)){target=e;break;}}
 if(target){fold(target,root); // Fold the heading/summary too when it sits beside the menu grid.
   for(let e=h.parentElement;e&&e!==target&&!e.contains(target)&&!e.contains(root)&&!e.contains(stage)&&!e.contains(toggle);e=e.parentElement){if(norm(e).length>900)break; if(/Sảnh vui chơi/iu.test(norm(e))&&/Đội của Sen|Lượt quay khả dụng/iu.test(norm(e))) {fold(e,root);break;}}
 } else {for(let e=h.parentElement;e&&e!==root&&e!==host&&!e.contains(stage)&&!e.contains(root)&&!e.contains(toggle);e=e.parentElement){if(/Đội của Sen|Lượt quay khả dụng/iu.test(norm(e))){fold(e,root);break;}}}
 }
 // Also find card grids independently, even when their heading is in a separate block.
 for(const e of host.querySelectorAll('section,div,nav')){if(e===root||e.contains(root)||e.contains(stage)||e.contains(toggle)||e.childElementCount<2||e.childElementCount>12||e.closest('dialog,.mp90-nav'))continue;const t=norm(e);if(t.length>800)continue;if(/Nhiệm vụ ngày/iu.test(t)&&/Nhiệm vụ tuần/iu.test(t)&&/Vòng quay/iu.test(t)&&/Bảng xếp hạng/iu.test(t)&&!Array.from(e.children).some(c=>/Nhiệm vụ ngày/iu.test(norm(c))&&/Nhiệm vụ tuần/iu.test(norm(c))&&/Bảng xếp hạng/iu.test(norm(c))))fold(e,root);}
}
function render(){
 const root=document.getElementById('mpts-root');
 hideLobby(root);
 if(!root)return;
 // Keep all original event handlers, no cloned or rewritten buttons.
 if(!stage.contains(root)&&!root.contains(stage))stage.append(root);
 const wheel=root.querySelector('.mptr-wheel');
 const dlg=wheel?.closest('dialog')||root.querySelector('dialog.mptr-reward-dialog');
 if(dlg&&!wheel&&attempted!==dlg){const trigger=root.querySelector('.mptr-open-rewards');if(trigger&&!trigger.disabled){attempted=dlg;trigger.click();if(dlg.open&&dlg.matches(':modal'))dlg.close();}}
 if(!wheel)return;
 const pane=wheel.closest('.mptr-panel')||wheel.parentElement;
 const top=dlg||[...root.children].find(c=>c.contains(wheel));if(!top)return;
 if(dlg){if(dlg.open&&dlg.matches(':modal'))dlg.close();if(!dlg.open){if(typeof dlg.show==='function')dlg.show();else dlg.setAttribute('open','');}dlg.classList.add('mp92-inline');}
 if(active!==top){active=top;if(top.parentElement===root&&root.firstElementChild!==top)root.prepend(top);top.classList.add('mp95-wheel-first');}
 for(const e of Array.from(root.children))if(e!==top&&!e.contains(top))fold(e,root);
 const width=wheel.offsetWidth||224,available=Math.max(180,Math.min(300,pane.clientWidth-16));if(width>0){const scale=String(available/width),extra=`${Math.max(0,available-width)}px`;if(wheel.style.getPropertyValue('--mp92-scale')!==scale)wheel.style.setProperty('--mp92-scale',scale);if(wheel.style.getPropertyValue('--mp92-extra')!==extra)wheel.style.setProperty('--mp92-extra',extra);}
 const history=pane.querySelector('.mptr-history');if(history&&!history.parentElement.matches('details.mp92-history')){const details=document.createElement('details');details.className='mp92-history';const summary=document.createElement('summary');summary.textContent='🎁 Kho quà & lịch sử';const previous=history.previousElementSibling;history.before(details);details.append(summary);if(previous?.tagName==='H3'&&/Kho quà/i.test(previous.textContent))previous.hidden=true;details.append(history);}
 const fallback=document.getElementById('mp90-fallback');if(fallback)fallback.hidden=true;
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render();});}
const observer=new MutationObserver(schedule);observer.observe(host,{childList:true,subtree:true});window.addEventListener('resize',schedule,{passive:true});syncMenu();schedule();
})();
