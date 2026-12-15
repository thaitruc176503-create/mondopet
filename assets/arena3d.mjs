/* MondoPlay 2.5D presentation only. Existing server results and screen-v3 own all rewards. */
const host=document.querySelector('#mp2-gacha-stage');
if(host){
const style=document.createElement('style');
style.textContent=String.raw`
html.mp2-25d .mp2-recovery main{padding-inline:8px}
html.mp2-25d .mp2-recovery .mp2-recovery-poster .mp2-art{display:none}
html.mp2-25d .mp2-recovery .mp2-recovery-poster{border-radius:14px;background:#f5faf6;border:1px solid #fff8;box-shadow:0 3px 8px #31545f20}
html.mp2-25d .mp2-recovery .mp2-gacha-panel{padding:7px 7px 12px;background:#f1f7ee;border:1px solid white;border-radius:23px;box-shadow:0 4px 0 #a7c7b8,0 8px 18px #2a57642b}
html.mp2-25d .mp2-recovery .mp2-gacha-title{font-size:17px;font-weight:900;color:#305866;margin:2px 0 6px;text-shadow:none}
html.mp2-25d .mp2-gacha-stage{width:100%;min-width:0;max-width:none;height:auto;aspect-ratio:1/1.04;max-height:470px;border-radius:17px;overflow:hidden;background:#d2e9df;isolation:isolate}
html.mp2-25d .mp2-gacha-machine,html.mp2-25d .mp2-gacha-platform{display:none!important}
.mp25-scene{position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate;background:radial-gradient(ellipse at 50% 17%,#fffce9 0%,#e5f8f5 24%,#a7dce5 61%,#85bdcb 100%)}
.mp25-scene:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 18%,#fff5 19%,transparent 26%);opacity:.24}
.mp25-floor{position:absolute;bottom:-18%;left:-15%;width:130%;height:48%;border-radius:50%;background:radial-gradient(ellipse at 50% 25%,#eaf6d9,#c8e3be 62%,#a7cfab);box-shadow:0 -2px 0 #fff8}
.mp25-plinth{position:absolute;left:7%;right:7%;bottom:7%;height:17%;border-radius:50%;background:linear-gradient(#fff4da 0 40%,#d2b88a 43% 66%,#a98f66 74%);box-shadow:0 8px 12px #416c6c40}
.mp25-plinth:after{content:"";position:absolute;inset:0 0 25%;border-radius:50%;background:radial-gradient(ellipse at 48% 22%,#f7fff1,#b4dfc6);border:2px solid #fff7e1;box-shadow:inset 0 -4px 0 #72af9e66}
.mp25-machine{position:absolute;left:22%;width:56%;top:5%;bottom:13%;filter:drop-shadow(0 7px 5px #4b6d6240);transform-origin:50% 94%}
.mp25-base{position:absolute;left:8%;right:8%;bottom:0;height:48%;border-radius:22% 22% 19% 19%;background:linear-gradient(100deg,#438d86,#80d0b6 12%,#d3f5d9 42%,#9bd9c2 68%,#459a96 100%);box-shadow:inset 0 2px 1px #fff9,inset 0 -7px 0 #297b7970,0 3px 0 #377d7c}
.mp25-base:before{content:"";position:absolute;inset:7% 10% 14%;border-radius:20%;background:linear-gradient(145deg,#f7ffec,#c0e9d6);box-shadow:inset 0 2px 0 #fff9,0 2px 2px #50978b70;border:1px solid #eaffed}
.mp25-trim{position:absolute;left:3%;right:3%;bottom:40%;height:10%;border-radius:50%;background:linear-gradient(#ffefb7,#f7d17e 35%,#bc8435 76%,#eec570);box-shadow:0 4px 3px #805c3440,inset 0 2px 0 #fffce7}
.mp25-rim{position:absolute;left:8%;right:8%;top:7%;height:7%;background:linear-gradient(#fff7d7,#e8bd67 68%,#b98b45);border-radius:50%;z-index:3;box-shadow:0 3px 2px #704c2940}
.mp25-top{position:absolute;left:25%;right:25%;height:12%;top:0;border-radius:50% 50% 18% 18%;background:linear-gradient(115deg,#fffce4,#f4dfaa 75%,#d2b773);z-index:4;box-shadow:inset 0 2px 0 #fff,0 2px 3px #8b714044}
.mp25-top:after{content:"✦";position:absolute;inset:0;color:#bd9150;text-align:center;font-size:clamp(16px,6vw,30px);line-height:1.05;text-shadow:0 1px #fff9}
.mp25-globe{position:absolute;left:5%;right:5%;top:10%;height:46%;overflow:hidden;border-radius:44% 44% 29% 29%;border:2px solid #eaffffb0;background:radial-gradient(ellipse at 27% 13%,#ffffffa8,transparent 37%),linear-gradient(140deg,#f0ffff66,#b1e7ed70 48%,#579eac73);box-shadow:inset 0 0 12px #efffff,inset -8px -5px 9px #4c91a44a,0 3px 6px #49969f30;z-index:2}
.mp25-globe:after{content:"";position:absolute;left:10%;top:8%;width:13%;height:55%;border-radius:50%;background:linear-gradient(#fff,#fff1);transform:rotate(19deg);opacity:.7;z-index:6}
.mp25-ball{position:absolute;left:var(--x);top:var(--y);width:28%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 22%,#fff 0 5%,#ffffffb5 8%,transparent 22%),linear-gradient(165deg,#efffffbb 0 45%,#fff8 46% 49%,var(--c) 50%,var(--d) 94%);border:1px solid #fff9;box-shadow:inset -3px -4px 5px #38607944,0 3px 4px #28616b44;transform:rotate(var(--r));z-index:var(--z)}
.mp25-label{position:absolute;left:20%;right:20%;bottom:29%;height:11%;display:grid;place-items:center;color:#337b75;font-size:clamp(9px,3vw,14px);font-weight:950;letter-spacing:.09em;text-shadow:0 1px #fff;z-index:2}
.mp25-knob{position:absolute;left:39%;width:22%;aspect-ratio:1;bottom:15%;border-radius:50%;background:linear-gradient(135deg,#fff8d6,#f0c56e 45%,#ba863b);box-shadow:0 3px 0 #996d36,inset 0 1px 0 #fff;z-index:3}
.mp25-knob:before{content:"";position:absolute;inset:19% 40%;border-radius:10px;background:linear-gradient(90deg,#fff2bd,#c78e3a);transform:rotate(38deg);box-shadow:0 1px 2px #79572888}
.mp25-slot{position:absolute;bottom:3%;left:30%;width:40%;height:11%;border:3px solid #e2bd79;border-bottom:4px solid #b88c49;border-radius:10px 10px 5px 5px;background:linear-gradient(#2d5059,#547776);box-shadow:inset 0 3px 5px #163b4488;z-index:4}
.mp25-pet{position:absolute;bottom:13%;width:29%;z-index:5;transform-origin:50% 95%;text-align:center;animation:mp25-breathe 3.3s ease-in-out infinite}
.mp25-pet.dog{left:1%;--team:#408d70;--trim:#d7f0de;--dir:1}.mp25-pet.cat{right:1%;--team:#437eaa;--trim:#d9edfa;--dir:-1;animation-delay:-1.3s}
.mp25-portrait{width:100%;aspect-ratio:1/1.05;border-radius:47% 47% 38% 38%;background:linear-gradient(145deg,#fffef6,var(--trim));border:3px solid #fff5d8;box-shadow:0 4px 0 #719e93,0 6px 8px #315c6240;overflow:hidden;position:relative}
.mp25-portrait:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 2px 4px #fff8,inset 0 -3px 5px #345a6433}
.mp25-portrait img{width:100%;height:100%;display:block;object-fit:cover;object-position:center}
.mp25-name{position:relative;margin:-8% auto 0;width:82%;padding:4px 0;border-radius:10px;background:linear-gradient(#ffffff44,transparent),var(--team);color:white;font-weight:900;font-size:clamp(11px,3.3vw,15px);border:2px solid #fff6dd;text-shadow:0 1px #315b6170;box-shadow:0 2px 0 #3b697566}
.mp25-fx{position:absolute;top:8%;left:36%;right:36%;height:40%;display:grid;place-items:center;font-size:clamp(28px,10vw,50px);font-weight:900;color:#f7cc64;text-shadow:0 2px #fff5bc,0 4px 6px #77522d55;opacity:0;z-index:6}
.mp25-scene[data-action]:not([data-action=idle]) .mp25-fx{animation:mp25-spark .7s ease-out both}
.mp25-scene .mp25-pet.is-winner{animation:mp25-hop .36s ease-in-out 3 alternate}
.mp25-scene .mp25-pet.is-loser{animation:mp25-wobble .17s ease-in-out 5 alternate}
.mp25-scene[data-action=shield] .is-winner .mp25-portrait,.mp25-scene[data-blocked=true] .is-winner .mp25-portrait{box-shadow:0 0 0 3px #eaffff,0 0 0 6px #79d8e9,0 0 18px #79d8e9}
.mp2-gacha-stage.is-mixing .mp25-machine{animation:mp25-shake .19s ease-in-out infinite alternate}
.mp2-gacha-stage.is-mixing .mp25-ball{animation:mp25-mix .48s var(--delay) ease-in-out infinite alternate}
.mp2-gacha-stage.is-mixing .mp25-knob{animation:mp25-turn var(--mix-time,1s) ease-in-out both}
html.mp2-25d .mp2-gacha-capsule{width:15%;left:42.5%;top:77%;z-index:8}
html.mp2-25d .mp2-gacha-reveal{top:11%;z-index:9;min-height:76px;width:min(75%,230px);pointer-events:none}
html.mp2-25d .mp2-comic-bubble{top:56%;z-index:10;max-width:42%}
html.mp2-25d .mp2-recovery .mp2-gacha-panel .mp2-primary{width:95%;min-height:48px;background:linear-gradient(#f6bc87,#e8895f 55%,#cf6a49);border:2px solid #ffebcc;color:white;box-shadow:0 4px 0 #ae5b43,inset 0 2px 0 #fff1bd;text-shadow:0 2px #ae5b43}
@keyframes mp25-breathe{50%{transform:scale(1.025,1.035)}}@keyframes mp25-hop{to{transform:translateY(-12%) rotate(calc(var(--dir)*4deg))}}@keyframes mp25-wobble{to{transform:translateX(calc(var(--dir)*-7%)) rotate(calc(var(--dir)*8deg))}}@keyframes mp25-shake{to{transform:rotate(1.2deg)}}@keyframes mp25-mix{to{transform:translate(var(--dx),var(--dy)) rotate(calc(var(--r) + 110deg))}}@keyframes mp25-turn{to{transform:rotate(360deg)}}@keyframes mp25-spark{0%{opacity:0;transform:scale(.3) translateY(40%)}40%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:translateY(-40%) scale(.8)}}
@media(max-height:680px){html.mp2-25d .mp2-gacha-stage{max-height:340px}}
@media(prefers-reduced-motion:reduce){.mp25-scene *{animation:none!important}.mp25-fx{display:none}}
`;
const scene=document.createElement('div');
scene.className='mp25-scene';scene.setAttribute('aria-hidden','true');
const machine=document.createElement('div');machine.className='mp25-machine';
scene.innerHTML='<div class="mp25-floor"></div><div class="mp25-plinth"></div>';
machine.innerHTML='<div class="mp25-base"></div><div class="mp25-globe"></div><div class="mp25-rim"></div><div class="mp25-top"></div><div class="mp25-trim"></div><div class="mp25-label">MONDO</div><div class="mp25-knob"></div><div class="mp25-slot"></div>';
const balls=[[7,48,12,'#eea6bc','#c66f9b'],[35,53,-18,'#f8d382','#ce9548'],[63,47,26,'#85cce5','#518caf'],[20,28,-22,'#a8dfb9','#62a788'],[48,29,15,'#c5b7eb','#8a77bf'],[37,7,32,'#ffdba6','#d5a26a'],[3,13,12,'#d3d9ef','#8b9fc4'],[68,16,-22,'#a9e5d8','#60b8a7']];
balls.forEach(([x,y,r,c,d],i)=>{const b=document.createElement('i');b.className='mp25-ball';for(const [k,v] of Object.entries({x:x+'%',y:y+'%',r:r+'deg',c,d,z:i+1,delay:-i*.12+'s',dx:(i%2?35:-36)+'%',dy:(i%3?-40:35)+'%'}))b.style.setProperty('--'+k,v);machine.querySelector('.mp25-globe').append(b)});
scene.append(machine);
const asset='https://mondopet.shopping/wp-content/uploads/2026/12/';
for(const [side,name,file] of [['dog','Laiky','Laiky.jpg'],['cat','Mơ','Mo.jpg']]){
const p=document.createElement('div');p.className='mp25-pet '+side;const portrait=document.createElement('div');portrait.className='mp25-portrait';const img=document.createElement('img');img.alt='';img.decoding='async';img.src=asset+file;portrait.append(img);const label=document.createElement('div');label.className='mp25-name';label.textContent=name;p.append(portrait,label);scene.append(p)}
const fx=document.createElement('div');fx.className='mp25-fx';scene.append(fx);
let timer;
function reset(){scene.dataset.action='idle';scene.dataset.blocked='false';scene.querySelectorAll('.mp25-pet').forEach(p=>p.classList.remove('is-winner','is-loser'));fx.textContent=''}
document.addEventListener('mp2:3d',e=>{const d=e.detail||{};if(d.phase)return;clearTimeout(timer);reset();if(!d.kind||d.kind==='idle')return;const side=d.team==='cat'?'cat':'dog',other=side==='dog'?'cat':'dog';const winner=d.blocked?other:side,loser=d.blocked?side:other;scene.dataset.action=d.kind;scene.dataset.blocked=String(!!d.blocked);scene.querySelector('.mp25-pet.'+winner).classList.add('is-winner');if(['attack','steal','combo'].includes(d.kind))scene.querySelector('.mp25-pet.'+loser).classList.add('is-loser');fx.textContent=({shield:'✦',gift:'✧',points:'✦',energy:'ϟ',attack:'✷',steal:'✦',combo:'✷'})[d.kind]||'✦';timer=setTimeout(reset,Math.max(300,Number(d.ms)||1400))});
document.head.append(style);host.prepend(scene);document.documentElement.classList.add('mp2-25d');host.dataset.renderer='css25d';
}
