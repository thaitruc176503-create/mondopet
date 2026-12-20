/* MondoPlay background: Run Amok — Kevin MacLeod, CC BY 4.0.
 * https://incompetech.com/ | https://creativecommons.org/licenses/by/4.0/
 * Source: https://happysoulmusic.com/audio/run-amok-by-kevin-macleod-mp3/
 * Unmodified recording; parent owns the only music player.
 */
(()=>{'use strict';
 const LEVEL=.28,LOW=.11;
 const bg=new Audio('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-run-amok-kevin-macleod.mp3');bg.loop=true;bg.preload='auto';bg.volume=LEVEL;bg.setAttribute('playsinline','');
 let enabled=true,ctx=null,gain=null,source=null,pending=false,attempt=0,duckUntil=0,duckTimer;
 try{const saved=JSON.parse(localStorage.getItem('mp72-audio-v2')||'{}');if(typeof saved.music==='boolean')enabled=saved.music}catch{}
 function init(){
  if(ctx)return;
  try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();gain=ctx.createGain();gain.gain.value=LEVEL;source=ctx.createMediaElementSource(bg);source.connect(gain);gain.connect(ctx.destination);bg.volume=1}
  catch{try{ctx?.close()?.catch(()=>{})}catch{}ctx=null;gain=null;source=null;bg.volume=LEVEL}
 }
 function start(gesture=false){
  if(!enabled||document.hidden)return;
  if(gesture)init();
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
  if(bg.paused&&(!pending||gesture)){
   pending=true;const id=++attempt;
   try{Promise.resolve(bg.play()).catch(()=>{}).finally(()=>{if(id===attempt)pending=false;if(!enabled||document.hidden)bg.pause()})}catch{pending=false}
  }
 }
 function unlock(){start(true)}
 function stop(){++attempt;pending=false;bg.pause();clearTimeout(duckTimer);duckUntil=0;if(gain&&ctx){gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.value=LEVEL}else bg.volume=LEVEL}
 function set(on){enabled=!!on;if(enabled)start();else stop()}
 function duck(ms){
  if(!enabled||document.hidden)return;
  const span=Math.min(4,Math.max(.25,Number(ms)/1000||.25));
  if(gain&&ctx){const t=ctx.currentTime;duckUntil=Math.max(duckUntil,t+span);gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(LOW,t,.035);gain.gain.setTargetAtTime(LEVEL,duckUntil,.18)}
  else{bg.volume=LOW;clearTimeout(duckTimer);duckTimer=setTimeout(()=>{bg.volume=LEVEL},span*1000)}
 }
 // Try autoplay on arrival, retry synchronously on genuine input, including the iframe.
 for(const event of ['pointerup','click','keydown','touchend'])document.addEventListener(event,unlock,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start()});window.addEventListener('pagehide',stop);window.addEventListener('pageshow',()=>start());
 window.MP2Audio={set,unlock,duck,play(){},ticks(){},cheer(){}};
 start();
})();