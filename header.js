(function(){'use strict';
const cfg=window.MPFIX_CONFIG||{}, root=document.documentElement;
function fitCat(){
 for(const img of document.querySelectorAll('body.mp .launch .duo .pair > #mo.poster img[alt="Mơ"],body.mp .u231 .pair > #mo.poster img[alt="Mơ"]')){
  const props={width:'42%',height:'86%',right:'2%',left:'auto',top:'auto',bottom:'0', 'object-fit':'contain','object-position':'center bottom'};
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
 if(!d||!c||!cfg.bag||!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const dog=d.querySelector('img[alt="Laiky"]'),cat=c.querySelector('img[alt="Mơ"]');
 if(!dog||!cat)return;
 const bag=new Image();bag.className='mpfix-fly';bag.alt='';bag.setAttribute('aria-hidden','true');bag.src=cfg.bag;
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
  if(busy||!ready()||!bag.complete||!bag.naturalWidth||Date.now()-last<22000)return;
  busy=true;last=Date.now();
  const animations=[];
  const animate=(el,frames,opt)=>{const a=el.animate(frames,opt);animations.push(a);return a;};
  const star=document.createElement('span');star.className='mpfix-stars';star.textContent='✦ ✧ ✦';star.setAttribute('aria-hidden','true');
  try{
   document.body.append(bag);
   let from=point(dog,.52,.45),to=point(cat,.45,.31);
   await arc(from,to,345,670);
   bag.style.visibility='hidden';
   const sp=point(cat,.47,.14);star.style.transform='translate('+sp.x+'px,'+sp.y+'px)';document.body.append(star);
   animate(star,[{opacity:0},{opacity:1},{opacity:0}],{duration:650,easing:'ease-out'});
   animate(cat,[{translate:'0 0'},{translate:'5px 0'},{translate:'-4px 0'},{translate:'0 0'}],{duration:450});
   await wait(640);star.remove();if(!ready())return;
   animate(cat,[{translate:'0 0'},{translate:'-5px -3px'},{translate:'0 0'}],{duration:260});
   await arc(point(cat,.48,.44),point(dog,.52,.31),-350,690);
   const mouth=point(dog,.52,.31);bag.style.transform=at(mouth,0,0);await bag.animate([{transform:at(mouth,0,1),opacity:1},{transform:at(mouth,0,.1),opacity:0}],{duration:260}).finished;
   animate(dog,[{translate:'0 0'},{translate:'0 -4px'},{translate:'0 0'}],{duration:340});
   await wait(340);
  }catch(e){}finally{star.remove();bag.remove();bag.style.visibility='hidden';animations.forEach(a=>a.cancel());busy=false;}
 }
 let timer;
 function check(){if(ready()&&!visible){visible=true;clearTimeout(timer);timer=setTimeout(play,1800);}else if(!ready()){visible=false;clearTimeout(timer);}}
 bag.addEventListener('load',check);const obs=new IntersectionObserver(check,{threshold:[0,.15,.5]});obs.observe(d);obs.observe(c);
 document.addEventListener('visibilitychange',check);check();setInterval(()=>{if(ready())play();},26000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();