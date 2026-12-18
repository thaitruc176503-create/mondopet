/* R7.2: single original owner-supplied soundtrack, independent from game SFX and voice. */
(()=>{'use strict';
 const bg=new Audio('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-background.mp3');bg.loop=true;bg.preload='auto';bg.volume=.35;bg.setAttribute('playsinline','');
 let enabled=true,activated=false,ctx=null,gain=null,source=null,pending=false,duckUntil=0;
 function init(){if(ctx)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();gain=ctx.createGain();gain.gain.value=.35;source=ctx.createMediaElementSource(bg);source.connect(gain);gain.connect(ctx.destination);bg.volume=1}catch{ctx=null;gain=null;bg.volume=.35}}
 function start(){if(!activated||!enabled||document.hidden)return;init();if(ctx?.state!=='running')ctx?.resume().catch(()=>{});if(bg.paused&&!pending){pending=true;Promise.resolve(bg.play()).catch(()=>{}).finally(()=>{pending=false;if(!enabled||document.hidden)bg.pause()})}}
 function unlock(){activated=true;start()}
 function set(on){enabled=!!on;if(enabled)start();else bg.pause()}
 function duck(ms){if(!enabled||!activated||document.hidden||!gain||!ctx)return;const t=ctx.currentTime;duckUntil=Math.max(duckUntil,t+Math.min(4,Math.max(.25,Number(ms)/1000)));gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.14,t,.035);gain.gain.setTargetAtTime(.35,duckUntil,.18)}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)bg.pause();else start()});window.addEventListener('pagehide',()=>bg.pause());
 window.MP2Audio={set,unlock,duck,play(){},ticks(){},cheer(){}};
})();
