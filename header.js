(function(){'use strict';
const cfg=window.MPFIX_CONFIG||{}, root=document.documentElement;
function fitCat(){
 for(const img of document.querySelectorAll('body.mp .launch .duo .pair > #mo.poster img[alt="Mơ"],body.mp .u231 .pair > #mo.poster img[alt="Mơ"]')){
  const props={width:'45%',height:'94%',right:'2%',left:'auto',top:'auto',bottom:'0', 'object-fit':'contain','object-position':'center bottom'};
  for(const [k,v] of Object.entries(props))if(img.style.getPropertyValue(k)!==v||img.style.getPropertyPriority(k)!=='important')img.style.setProperty(k,v,'important');
 }
 const a=document.querySelector('body.mp .launch .mpe-live-cta > a');
 if(a){
  const game=new URL(location.origin+'/');game.searchParams.set('mondoplay','1');
  if(a.href!==game.href)a.href=game.href;
  const label=a.querySelector(':scope > span');
  if(label&&!/MondoPlay/.test(label.textContent)){label.textContent='🎡 Vào MondoPlay →';}
 }
}
function compact(){
 fitCat();
 const n=document.querySelector('.u447-setting');
 const h=document.querySelector('body.mp .launch > header.entrance, body.mpe-live .mpe-header, body.mp .top > .shell.row');
 if(!n||!h)return;
 if(n.parentElement!==h)h.appendChild(n);
 h.classList.add('mpfix-head');n.classList.add('mpfix-switch');
 const label=n.querySelector('.u447-label');
 if(label&&label.textContent!=='Ngày / Đêm')label.textContent='Ngày / Đêm';
 if(!n.dataset.mpfixHit){n.dataset.mpfixHit='1';n.addEventListener('click',e=>{if(!e.target.closest('button'))n.querySelector('button')?.click();});}
}
let scheduled=false;
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;compact();});}
function start(){
 compact();
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 const d=document.querySelector('body.mp .launch .duo .pair > #laiky.poster,body.mp .u231 .pair > #laiky.poster');
 const c=d?.parentElement?.querySelector(':scope > #mo.poster');
 if(!d||!c||!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const dog=d.querySelector('img[alt="Laiky"]'),cat=c.querySelector('img[alt="Mơ"]');
 if(!dog||!cat)return;
 const bag=new Image();bag.className='mpfix-fly';bag.alt='';bag.setAttribute('aria-hidden','true');const fallback="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2286%22%20height%3D%22108%22%20viewBox%3D%220%200%2086%20108%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22k%22%3E%3Cstop%20stop-color%3D%22%23b88c52%22%2F%3E%3Cstop%20offset%3D%22.45%22%20stop-color%3D%22%23f2d4a0%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23bf945e%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M12%203H74L70%2015Q79%2051%2081%2095L72%20104H14L5%2095Q8%2050%2016%2015Z%22%20fill%3D%22url(%23k)%22%20stroke%3D%22%23956738%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M13%209H73M10%2096H76%22%20stroke%3D%22%23a97b45%22%20stroke-width%3D%223%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%2229%22%20width%3D%2262%22%20height%3D%2241%22%20rx%3D%225%22%20fill%3D%22%23f8e8c8%22%2F%3E%3Ctext%20x%3D%2243%22%20y%3D%2246%22%20text-anchor%3D%22middle%22%20font-family%3D%22Arial%2Csans-serif%22%20font-size%3D%2215%22%20font-weight%3D%22900%22%20fill%3D%22%2326362f%22%3EMONDO%3C%2Ftext%3E%3Ctext%20x%3D%2243%22%20y%3D%2257%22%20text-anchor%3D%22middle%22%20font-size%3D%225.5%22%20font-family%3D%22Arial%2Csans-serif%22%20fill%3D%22%2351432d%22%3EPET%20FOOD%3C%2Ftext%3E%3Cpath%20d%3D%22M18%2074H68V89H18Z%22%20fill%3D%22%238c6541%22%20opacity%3D%22.65%22%2F%3E%3Cg%20fill%3D%22%23d7ae77%22%3E%3Ccircle%20cx%3D%2225%22%20cy%3D%2281%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%2236%22%20cy%3D%2284%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%2248%22%20cy%3D%2280%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%2259%22%20cy%3D%2285%22%20r%3D%223%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";bag.addEventListener('error',()=>{if(bag.src!==fallback)bag.src=fallback;},{once:true});bag.src=cfg.bag||fallback;
 let busy=false,last=0,visible=false;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const point=(el,x,y)=>{const r=el.getBoundingClientRect();return {x:r.left+r.width*x-23,y:r.top+r.height*y-30};};
 const onScreen=el=>{const r=el.getBoundingClientRect();return r.bottom>24&&r.top<innerHeight-24&&r.width>0&&r.height>0;};
 const ready=()=>!document.hidden&&onScreen(d)&&onScreen(c)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const at=(p,r=0,s=1)=>'translate('+p.x+'px,'+p.y+'px) rotate('+r+'deg) scale('+s+')';
 function arc(a,b,spin,ms){
  const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2-24};
  bag.style.visibility='visible';bag.style.transform=at(b,spin);
  return bag.animate([{transform:at(a,0)},{transform:at(mid,spin/2),offset:.5},{transform:at(b,spin)}],{duration:ms,easing:'cubic-bezier(.3,.1,.3,1)'}).finished;
 }
 async function play(){
  if(busy||!ready()||!bag.complete||!bag.naturalWidth||Date.now()-last<14000)return;
  busy=true;last=Date.now();
  const animations=[];
  const animate=(el,frames,opt)=>{const a=el.animate(frames,opt);animations.push(a);return a;};
  const star=document.createElement('span');star.className='mpfix-stars';star.textContent='✦ ✧ ✦';star.setAttribute('aria-hidden','true');
  try{
   document.body.append(bag);
   animate(dog,[{translate:'0 0'},{translate:'-3px -3px'},{translate:'3px 0'},{translate:'0 0'}],{duration:240});
   let from=point(dog,.52,.45),to=point(cat,.45,.31);
   await arc(from,to,345,670);
   bag.style.visibility='hidden';
   const sp=point(cat,.47,.14);star.style.transform='translate('+sp.x+'px,'+sp.y+'px)';document.body.append(star);
   animate(star,[{opacity:0},{opacity:1},{opacity:0}],{duration:650,easing:'ease-out'});
   animate(cat,[{translate:'0 0'},{translate:'5px 0'},{translate:'-4px 0'},{translate:'0 0'}],{duration:450});
   await wait(640);star.textContent='💢';star.style.transform='translate('+sp.x+'px,'+sp.y+'px)';animate(star,[{opacity:0},{opacity:1},{opacity:0}],{duration:380});await wait(380);star.remove();if(!ready())return;
   animate(cat,[{translate:'0 0'},{translate:'-5px -3px'},{translate:'0 0'}],{duration:260});
   await arc(point(cat,.48,.44),point(dog,.52,.31),-350,690);
   const mouth=point(dog,.52,.31);bag.style.transform=at(mouth,0,0);await bag.animate([{transform:at(mouth,0,1),opacity:1},{transform:at(mouth,0,.1),opacity:0}],{duration:260}).finished;
   animate(dog,[{translate:'0 0'},{translate:'0 -4px'},{translate:'0 0'}],{duration:340});
   await wait(340);
  }catch(e){}finally{star.remove();bag.remove();bag.style.visibility='hidden';animations.forEach(a=>a.cancel());busy=false;}
 }
 let timer;
 function check(){if(ready()&&!visible){visible=true;clearTimeout(timer);timer=setTimeout(play,750);}else if(!ready()){visible=false;clearTimeout(timer);}}
 bag.addEventListener('load',()=>{if(ready()){clearTimeout(timer);visible=true;timer=setTimeout(play,750);}});const obs=new IntersectionObserver(check,{threshold:[0,.15,.5]});obs.observe(d);obs.observe(c);
 document.addEventListener('visibilitychange',check);check();setInterval(()=>{if(ready())play();},16000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();