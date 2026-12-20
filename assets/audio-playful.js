/* MondoPlay: Run Amok — Kevin MacLeod (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/) and original procedural sound effects. */
(()=>{'use strict';
let ctx=null,master=null,music=null,fx=null,enabled=false,lastDuck=0,mediaNode=null,playPending=false,duckTimer=null;
const bg=new Audio('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-run-amok-kevin-macleod.mp3');bg.loop=true;bg.preload='auto';bg.volume=.28;bg.setAttribute('playsinline','');
const voices=new Set();
const hz=n=>440*Math.pow(2,(n-69)/12);
function voice(f,to,d,t,shape,vol,bus){
 if(!ctx||!bus||!enabled)return;
 const o=ctx.createOscillator(),g=ctx.createGain(),end=t+d;
 o.type=shape;o.frequency.setValueAtTime(f,t);
 o.frequency.exponentialRampToValueAtTime(Math.max(25,to),end);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.009,d*.2));g.gain.exponentialRampToValueAtTime(.0001,end);
 o.connect(g).connect(bus);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(end+.012);
}
function halt(){
 bg.pause();clearTimeout(duckTimer);duckTimer=null;bg.volume=mediaNode?1:.28;
 for(const o of voices){try{o.stop()}catch(e){}}voices.clear();
}
function start(){
 if(!enabled||document.hidden)return;
 try{
  const A=window.AudioContext||window.webkitAudioContext;
  if(A&&!ctx){ctx=new A();master=ctx.createGain();music=ctx.createGain();fx=ctx.createGain();master.gain.value=1.05;music.gain.value=.28;fx.gain.value=1.0;music.connect(master);fx.connect(master);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=10;limiter.attack.value=.003;limiter.release.value=.10;master.connect(limiter);limiter.connect(ctx.destination);
   try{mediaNode=ctx.createMediaElementSource(bg);mediaNode.connect(music);bg.volume=1}catch(e){bg.volume=.28}
  }
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
 }catch(e){}
 if(bg.paused&&!playPending){playPending=true;try{Promise.resolve(bg.play()).catch(()=>{}).finally(()=>{playPending=false;if(!enabled||document.hidden)bg.pause()})}catch(e){playPending=false}}
}
function set(on){enabled=!!on;if(enabled)start();else halt()}
function hit(f,to,ms,delay=0,shape='triangle',v=.12){if(!ctx||!enabled||document.hidden)return;voice(f,to,ms/1000,ctx.currentTime+.014+delay/1000,shape,v,fx)}
function play(kind){
 if(!enabled||document.hidden)return;start();if(!ctx)return;
 try{
  const t=ctx.currentTime;if(!['tap','menu','close'].includes(kind)){lastDuck=t+.65;music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(.11,t,.025);music.gain.setTargetAtTime(.28,lastDuck,.14);if(!mediaNode){bg.volume=.11;clearTimeout(duckTimer);duckTimer=setTimeout(()=>{bg.volume=.28},650);}}
  if(kind==='tap'){hit(830,470,65,0,'triangle',.18);hit(1250,850,35,32,'sine',.06)}
  else if(kind==='dog'){hit(290,520,90,0,'triangle',.10);hit(230,110,100,68,'triangle',.12);hit(310,480,65,155,'sine',.055)}
  else if(kind==='cat'){hit(680,880,95,0,'sine',.09);hit(880,420,180,83,'triangle',.075);hit(520,310,70,245,'sine',.035)}
  else if(kind==='menu'){hit(440,720,75,0,'triangle',.15);hit(760,1060,90,66,'sine',.13)}
  else if(kind==='close'){hit(820,360,90,0,'sine',.13)}
  else if(kind==='mix'){for(let i=0;i<7;i++)hit(190+i*43,110+i*28,45,i*49,'triangle',.16)}
  else if(kind==='drop'){hit(620,210,140,0,'sine',.22);hit(170,85,90,120,'triangle',.16)}
  else if(kind==='open'){hit(240,1020,95,0,'triangle',.19);hit(1250,580,140,80,'sine',.16);[76,81,84].forEach((n,i)=>hit(hz(n),hz(n),110,160+i*40,'triangle',.10))}
  else if(kind==='combo'){for(let i=0;i<6;i++){hit(150+i*20,47,85,i*85,'triangle',.17);hit(i%2?780:440,i%2?270:900,65,i*85+20,'sine',.09)}hit(480,95,220,520,'triangle',.13)}
  else if(kind==='shield'){hit(510,1050,95,0,'triangle');hit(1100,250,180,95,'sine');[660,880,660].forEach((f,i)=>hit(f,f*.88,85,280+i*85,'triangle',.095))}
  else if(kind==='attack'){hit(160,43,150,0,'triangle',.19);hit(850,270,140,45,'sine');hit(440,620,70,220)}
  else if(kind==='steal'){hit(310,970,110,0,'sine');hit(970,410,95,120);hit(650,880,95,230)}
  else if(kind==='gift'){[72,76,79,84,86,84].forEach((n,i)=>{hit(hz(n),hz(n),220,i*90,'triangle',.13)});hit(110,55,180,0,'sine',.16)}
  else if(kind==='energy'||kind==='check'){hit(260,880,160,0,'sine');[76,79,84].forEach((n,i)=>hit(hz(n),hz(n),160,150+i*75,'triangle',.10))}
  else {hit(450,720,95);hit(720,550,100,105,'sine',.10)}
 }catch(e){}
}
// Original synthesized stadium applause and whoops; no recorded voices or external audio.
let lastCheer=-Infinity;
function cheer(big=false){
 if(!enabled||document.hidden)return;start();if(!ctx||ctx.state!=='running'||!fx)return;
 const t=ctx.currentTime;if(t-lastCheer<.65)return;lastCheer=t;
 try{
 const length=Math.floor(ctx.sampleRate*.14),buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);
 let seed=171;for(let i=0;i<length;i++){seed=(seed*16807)%2147483647;data[i]=(seed/1073741823.5-1)*Math.pow(1-i/length,3);}
 for(let i=0;i<(big?15:9);i++){const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buffer;filter.type='bandpass';filter.frequency.value=900+(i%5)*350;filter.Q.value=.65;gain.gain.value=.038+(i%3)*.008;src.connect(filter).connect(gain).connect(fx);src.onended=()=>{voices.delete(src);src.disconnect();filter.disconnect();gain.disconnect()};voices.add(src);src.start(t+i*.038+(i%3)*.011);}
 for(let i=0;i<(big?5:3);i++){const f=350+i*72;voice(f,f*1.75,.21,t+.07+i*.09,'triangle',.029,fx);voice(f*1.5,f*1.03,.28,t+.22+i*.09,'sine',.035,fx);}
 }catch(e){}
}
function ticks(ms){
 if(!enabled||document.hidden)return;start();if(!ctx)return;
 const count=Math.max(3,Math.min(20,Math.floor(ms/78)));
 for(let i=0;i<count;i++){const p=i/(count-1);hit(1000-500*p,380,26,Math.pow(p,1.65)*Math.max(0,ms-38),'triangle',.065)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();else if(enabled)start()});
window.addEventListener('pagehide',halt);
window.MP2Audio={set,play,ticks,cheer};
try{enabled=localStorage.getItem('mp2-sound')!=='off'}catch{enabled=true}if(enabled)start();
})();