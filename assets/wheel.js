(()=>{'use strict';
const stage=document.querySelector('.mp2-wheel-stage'),disc=document.querySelector('.mp2-wheel-disc'),btn=document.querySelector('.mp2-motion-test'),result=document.querySelector('.mp2-wheel-result');if(!stage||!disc||!btn||!result)return;
const ids=[...disc.querySelectorAll('[data-id]')].map(el=>el.dataset.id);let angle=0;
btn.addEventListener('click',async()=>{if(btn.disabled)return;btn.disabled=true;stage.dataset.effect='';result.textContent='Đang xác nhận kết quả…';try{
const response=await fetch(btn.dataset.url,{method:'POST',credentials:'same-origin',body:new URLSearchParams({action:'mp2_wheel_test',nonce:btn.dataset.nonce})});const payload=await response.json(),s=payload.data;if(!response.ok||!payload.success||!s||!ids.includes(s.id))throw Error('Invalid server result');
const target=(360-ids.indexOf(s.id)*360/ids.length)%360;const current=((angle%360)+360)%360;const end=angle+360*5+((target-current+360)%360);const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduce&&disc.animate){const a=disc.animate([{transform:'rotate('+angle+'deg)'},{transform:'rotate('+end+'deg)'}],{duration:2800,easing:'cubic-bezier(.12,.72,.13,1)',fill:'forwards'});await a.finished;disc.style.transform='rotate('+target+'deg)';a.cancel()}else{disc.style.transform='rotate('+target+'deg)'}angle=target;stage.dataset.effect=s.effect;result.textContent=s.label+' — kết quả thử, không phát thưởng';
}catch(e){result.textContent='Không xác nhận được kết quả thử. Không phát thưởng.'}finally{btn.disabled=false}});
})();