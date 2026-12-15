/* MondoPlay original procedural audio. No sampled music or external downloads. */
(()=>{'use strict';
let ctx=null,master=null,music=null,fx=null,timer=null,enabled=false,step=0,next=0,lastDuck=0;
const voices=new Set();
const beat=60/142/2;
const lead=[76,0,79,81,79,0,74,76,72,0,76,79,77,0,74,0,77,0,81,84,81,79,77,0,74,76,79,0,72,0,74,0];
const bass=[48,48,55,48,50,50,57,50,53,53,60,53,55,55,62,55];
const hz=n=>440*Math.pow(2,(n-69)/12);
function voice(f,to,d,t,shape,vol,bus){
 if(!ctx||!bus||!enabled)return;
 const o=ctx.createOscillator(),g=ctx.createGain(),end=t+d;
 o.type=shape;o.frequency.setValueAtTime(f,t);
 o.frequency.exponentialRampToValueAtTime(Math.max(25,to),end);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.009,d*.2));g.gain.exponentialRampToValueAtTime(.0001,end);
 o.connect(g).connect(bus);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(end+.012);
}
function note(n,t,d=.11,vol=.13,shape='triangle'){voice(hz(n),hz(n)*.998,d,t,shape,vol,music)}
function schedule(){
 if(!enabled||!ctx||ctx.state!=='running'||document.hidden)return;
 if(next<ctx.currentTime)next=ctx.currentTime+.02;
 while(next<ctx.currentTime+.18){
  const i=step%32,n=lead[i];
  if(n)note(n,next,.12,.10);
  if(i%2===0){note(bass[Math.floor(i/2)],next,.13,.12,'sine');voice(110,53,.075,next,'sine',.10,music)}
  if(i%4===2)voice(920,330,.025,next,'triangle',.022,music);
  if(i%8===7)note(84,next,.048,.038,'sine');
  step++;next+=beat;
 }
}
function halt(){
 if(timer!==null){clearInterval(timer);timer=null}
 for(const o of voices){try{o.stop()}catch(e){}}voices.clear();
}
function start(){
 if(!enabled||document.hidden)return;
 try{
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!ctx){ctx=new A();master=ctx.createGain();music=ctx.createGain();fx=ctx.createGain();master.gain.value=.65;music.gain.value=.19;fx.gain.value=.60;music.connect(master);fx.connect(master);master.connect(ctx.destination)}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(timer===null){next=ctx.currentTime+.035;timer=setInterval(schedule,65);schedule()}
 }catch(e){}
}
function set(on){enabled=!!on;if(enabled)start();else halt()}
function hit(f,to,ms,delay=0,shape='triangle',v=.12){if(!ctx||!enabled||document.hidden)return;voice(f,to,ms/1000,ctx.currentTime+.014+delay/1000,shape,v,fx)}
function play(kind){
 if(!enabled||document.hidden)return;start();if(!ctx)return;
 try{
  const t=ctx.currentTime;lastDuck=t+.65;music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(.075,t,.025);music.gain.setTargetAtTime(.19,lastDuck,.14);
  if(kind==='combo'){for(let i=0;i<6;i++){hit(150+i*20,47,85,i*85,'triangle',.17);hit(i%2?780:440,i%2?270:900,65,i*85+20,'sine',.09)}hit(480,95,220,520,'triangle',.13)}
  else if(kind==='shield'){hit(510,1050,95,0,'triangle');hit(1100,250,180,95,'sine');[660,880,660].forEach((f,i)=>hit(f,f*.88,85,280+i*85,'triangle',.095))}
  else if(kind==='attack'){hit(160,43,150,0,'triangle',.19);hit(850,270,140,45,'sine');hit(440,620,70,220)}
  else if(kind==='steal'){hit(310,970,110,0,'sine');hit(970,410,95,120);hit(650,880,95,230)}
  else if(kind==='gift'){[72,76,79,84,86,84].forEach((n,i)=>{hit(hz(n),hz(n),220,i*90,'triangle',.13)});hit(110,55,180,0,'sine',.16)}
  else if(kind==='energy'||kind==='check'){hit(260,880,160,0,'sine');[76,79,84].forEach((n,i)=>hit(hz(n),hz(n),160,150+i*75,'triangle',.10))}
  else {hit(450,720,95);hit(720,550,100,105,'sine',.10)}
 }catch(e){}
}
function ticks(ms){
 if(!enabled||document.hidden)return;start();if(!ctx)return;
 const count=Math.max(3,Math.min(20,Math.floor(ms/78)));
 for(let i=0;i<count;i++){const p=i/(count-1);hit(1000-500*p,380,26,Math.pow(p,1.65)*Math.max(0,ms-38),'triangle',.065)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();else if(enabled)start()});
window.addEventListener('pagehide',halt);
window.MP2Audio={set,play,ticks};
})();