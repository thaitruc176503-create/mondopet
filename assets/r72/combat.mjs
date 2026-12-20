import {hybridFrame,boneState,skinnedPoint} from './hybrid-rig-r843.mjs';
import {combatWave} from './combat-sound-r843.mjs';
import {RELEASE,THAI_PORTRAIT,THAI_PORTRAITS} from './guide-release.mjs?v=7';
import laikySkills from './bosses/laiky/skills.mjs';
import moSkills from './bosses/mo/skills.mjs';
import laikyVisuals from './bosses/laiky/visuals.mjs';
import moVisuals from './bosses/mo/visuals.mjs';
const bossVisuals={dog:laikyVisuals,cat:moVisuals};
const root72=new URL('./',import.meta.url), atlasRoot=new URL('../r73/',import.meta.url);
async function loadSource(){const parts=await Promise.all(Array.from({length:16},(_,i)=>fetch(new URL('source-'+String(i).padStart(2,'0')+'.txt',root72)).then(r=>{if(!r.ok)throw Error('Source R72');return r.text()})));const s=JSON.parse(parts.join(''));s.bay=new URL('bay.webp',atlasRoot).href;s.sheet=new URL('sheet.webp',atlasRoot).href;return s}
async function loadPack(){const p=await fetch(new URL('pack.json',atlasRoot)).then(r=>r.json());p.audio=await fetch(new URL('shield-audio.json',root72)).then(r=>r.json());return p}
async function atlasImages(p){let sheets=new Map();await Promise.all([...new Set([...Object.values(p.frames),...Object.values(p.fx)].map(v=>v.sheet))].map(async name=>{let i=new Image();i.src=new URL(name,atlasRoot);await i.decode();sheets.set(name,i)}));const cut=(v,w,h)=>{let c=document.createElement('canvas');c.width=w||v.rect[2];c.height=h||v.rect[3];c.getContext('2d').drawImage(sheets.get(v.sheet),...v.rect,0,0,c.width,c.height);return c};for(let [k,v] of Object.entries(p.frames))R7_IMAGES[k]=cut(v,v.width,v.height);for(let [k,v] of Object.entries(p.fx))R7_FX_IMAGES[k]=cut(v);R7_READY=true;}
const send=(type,data={})=>parent.postMessage({mpR72:true,type,...data},location.origin);
const loadProgress=(progress,label)=>send('loadProgress',{progress,label});loadProgress(5,'Đang tải dữ liệu game…');
window.addEventListener('error',()=>{if(!document.documentElement.dataset.bossArt)send('error',{message:'Không tải được tài nguyên game'})});
let live={logged:false,team:'',balance:null},goldUntil=0,liveEnabled=false,liveBusy=false,liveBatchId=null,liveEnd=null;

const [SRC,mp3Banks]=await Promise.all([loadSource(),Promise.all([0,1,2,3].map(i=>fetch(new URL('audio-'+i+'.json?v=2',root72)).then(r=>{if(!r.ok)throw Error('Audio bank '+i);return r.json()})))]);
loadProgress(30,'Đã tải dữ liệu và âm thanh');
const mp3Bank=Object.assign({},...mp3Banks);
Object.assign(SRC.sounds,mp3Bank,...await Promise.all(['laiky','mo'].map(b=>fetch(new URL('bosses/'+b+'/voice-point.json',root72)).then(r=>r.json()))));
const cinemaCtl=new AbortController(),cinemaTimer=setTimeout(()=>cinemaCtl.abort(),5000);
const cinemaReady=Promise.allSettled([0,1,2,3].map(i=>fetch(new URL('cinema-sfx-r844-'+i+'.json',root72),{signal:cinemaCtl.signal}).then(r=>{if(!r.ok)throw Error('Cinema sound bank');return r.json()}))).then(packs=>{
 for(const result of packs)if(result.status==='fulfilled')Object.assign(SRC.sounds,result.value);
 document.documentElement.dataset.combatSound=String(Object.keys(SRC.sounds).filter(k=>k.startsWith('cin_')).length);
}).finally(()=>clearTimeout(cinemaTimer));
const voiceCtl=new AbortController(),voiceTimer=setTimeout(()=>voiceCtl.abort(),6000);
try{const packs=await Promise.allSettled(['dog','cat'].map(t=>fetch(new URL('voice-'+t+'-r843.json',root72),{signal:voiceCtl.signal}).then(r=>{if(!r.ok)throw Error('Voice bank');return r.json()})));for(const v of packs)if(v.status==='fulfilled')Object.assign(SRC.sounds,v.value);document.documentElement.dataset.skillVoice=String(Object.keys(SRC.sounds).filter(k=>/^voice_(dog|cat)_(?!point$|strike$|taunt$)/.test(k)).length)}finally{clearTimeout(voiceTimer)}
await cinemaReady;


let tStep=-1,training=false,currentPage='menu',spins=0,career={rolls:0,damage:0,prizes:0};
function tutorialEvent(){} function teamUI(){for(const t of ['dog','cat']){$(t+'Panel').classList.toggle('selected',live.team===t);$(t+'Badge').hidden=live.team!==t}}
function openPage(page){$('drawer').hidden=false;$('menus').hidden=page!=='menu';for(const p of ['team','missions','weekly','wallet','rank','history','settings','guide'])$('page-'+p).hidden=p!==page;$('sheetTitle').textContent=page==='settings'?'Cài đặt':page==='guide'?'Hướng dẫn chơi':'Danh mục';currentPage=page}
function closePage(){$('drawer').hidden=true;currentPage='menu'}
function initUI(){
 restoreAudioSettings();
 for(let b of document.querySelectorAll('[data-page]')){
  b.querySelector('i').replaceChildren(Object.assign(new Image(),{src:menuIcon(b.dataset.page),alt:''}));
  b.querySelector('img').style.cssText='width:44px;height:44px;object-fit:contain';
  b.onclick=()=>{const page=b.dataset.page;if(page==='settings')openPage('settings');else if(page==='guide'){closePage();showGuideIntro(false)}else{const guided=guideActive&&GUIDE_STEPS[guideIndex]?.page===page;closePage();if(guided){guideWaiting=true;hideGuideUI()}send('panel',{page,guide:guided?page:null})}};
 }
 $('menu').onclick=()=>{openPage('menu');if(guideActive&&GUIDE_STEPS[guideIndex]?.id==='menu')guideNextStep()};
 $('weekly').onclick=()=>send('panel',{page:'weekly'});$('close').onclick=()=>currentPage==='menu'?closePage():openPage('menu');$('liveExit').onclick=()=>send('exit');
 $('guidePrev').onclick=()=>guideStep(guideIndex-1);$('guideNext').onclick=()=>guideNextStep();$('guideSkip').onclick=finishGuide;
 $('tNext').onclick=()=>{if(guideIntro){markReleaseSeen();startGuide()}else guideNextStep()};
 $('skipStep').onclick=()=>guideNextStep();$('skipAll').onclick=()=>{markReleaseSeen();finishGuide()};
 $('portrait').src=THAI_PORTRAIT; $('portrait').alt='Thái'; $('tName').textContent='Thái';
 window.addEventListener('resize',()=>{if(guideActive&&!guideWaiting)spotGuide()});
}
let guideIndex=0,guideKey='',guideAutoChecked=false,guideActive=false,guideIntro=false,guideWaiting=false,guideSpinWait=false,guideStateReceived=false;
const GUIDE_STEPS=[
 {id:'menu',target:'#menu',title:'Mở danh mục',text:'Nhấn nút danh mục đang sáng. Tất cả nhiệm vụ, đội, bảng xếp hạng và kho quà nằm ở đây.'},
 {id:'team',page:'team',target:'[data-page="team"]',title:'Chọn phe và giữ lửa',text:'Nhấn Chọn phe. Hãy chọn Laiky hoặc Mơ; nếu chưa đăng nhập, đăng nhập trước. Thái sẽ chỉ chỗ điểm danh trong bảng.'},
 {id:'missions',page:'missions',target:'[data-page="missions"]',title:'Kiếm lượt miễn phí',text:'Nhấn Nhiệm vụ để xem việc cần làm, nhận lượt ngày, tuần và nhập mã. Không cần quay trước khi có lượt.'},
 {id:'count',target:'#spinRow',title:'Chọn số viên nang',text:'Chạm ×1, ×3 hoặc ×5. Mỗi viên dùng một lượt thật. Nếu mới chơi, thử ×1 trước.'},
 {id:'spin',target:'#spin',title:'Mở Gacha',text:'Nhấn QUAY khi có lượt để mở viên nang. Đây là lượt thật, không phải mô phỏng. Nếu chưa muốn quay, chọn Tiếp tục.'},
 {id:'wallet',page:'wallet',target:'[data-page="wallet"]',title:'Xem quà của mình',text:'Nhấn Kho quà. Voucher và quà đã xác nhận đều được lưu trong tài khoản, không mất khi tải lại trang.'},
 {id:'rank',page:'rank',target:'[data-page="rank"]',title:'Theo dõi bảng xếp hạng',text:'Nhấn BXH để xem đóng góp của các sen. Phá điểm làm giảm điểm đối phương; trộm điểm chuyển điểm sang phe mình.'},
 {id:'weekly',page:'weekly',target:'[data-page="weekly"]',title:'Nhiệm vụ tuần',text:'Nhấn Quà tuần để xem nhiệm vụ tuần, theo dõi mục tiêu và giới hạn lượt nhận. Chú ý thời hạn mỗi tuần.'},
 {id:'finish',target:'#hud',title:'Sẵn sàng đại chiến',text:'Thanh điểm là tỷ số thật của hai phe. Khiên chặn đòn; Giờ vàng 20–21h nhân đôi điểm theo kết quả máy chủ. Chúc sen chơi vui!'}
];
function releaseKey(){return 'mp-guide-eligibility-v2-'+guideKey}
function guideEligibility(live){if(!live.logged||!guideKey||guideKey==='0'||typeof live.guideNewPlayer!=='boolean')return null;return live.guideNewPlayer;}
const guideStatusMemory=new Map();
function readGuideStatus(){try{return JSON.parse(localStorage.getItem(releaseKey())||'null')||guideStatusMemory.get(releaseKey())||null}catch{return guideStatusMemory.get(releaseKey())||null}}
function writeGuideStatus(value){guideStatusMemory.set(releaseKey(),value);try{localStorage.setItem(releaseKey(),JSON.stringify(value))}catch{}}
function markReleaseSeen(){if(guideEligibility(live)===true)writeGuideStatus({eligible:true,seen:true});}
function hideGuideUI(){$('tMask').hidden=true;$('tutorial').hidden=true}
function finishGuide(){guideActive=guideIntro=guideWaiting=guideSpinWait=false;hideGuideUI();closePage()}
function spotGuide(){
 const mask=$('tMask'),card=$('tutorial'),step=GUIDE_STEPS[guideIndex],target=!guideIntro&&step?document.querySelector(step.target):null,game=$('game');
 if(mask.hidden||card.hidden)return;mask.replaceChildren();mask.classList.toggle('r7-guide-no-spot',!target||!target.getClientRects().length);
 if(!target||!target.getClientRects().length){card.classList.remove('bottom');card.style.top='22%';card.style.bottom='auto';card.style.left='9px';card.style.right='9px';return}
 const p=target.getBoundingClientRect(),g=game.getBoundingClientRect(),rect={left:p.left-g.left-5,top:p.top-g.top-5,width:p.width+10,height:p.height+10};
 for(const cls of ['r7-spot-hole','r7-spot-ring']){let el=document.createElement('i');el.className=cls;Object.assign(el.style,Object.fromEntries(Object.entries(rect).map(([k,v])=>[k,v+'px'])));mask.appendChild(el)}
 const bottom=rect.top<g.height*.48;card.classList.toggle('bottom',bottom);card.style.top=bottom?'auto':'8%';card.style.bottom=bottom?'12px':'auto';
 // Keep chat separated from the highlighted area; narrow landscape uses the scene column.
 if(Math.abs(rect.top-g.height*.5)<g.height*.2&&g.width>g.height){card.style.left=rect.left>g.width*.5?'10px':Math.round(g.width*.53)+'px';card.style.right=rect.left>g.width*.5?Math.round(g.width*.50)+'px':'10px'}else{card.style.left='9px';card.style.right='9px'}
}
function guideStep(i){
 guideIntro=false;guideActive=true;guideWaiting=guideSpinWait=false;guideIndex=clamp(i,0,GUIDE_STEPS.length-1);
 const step=GUIDE_STEPS[guideIndex];if(step.page)openPage('menu');else if(step.id!=='menu')closePage();
 $('portrait').src=THAI_PORTRAITS[step.id==='finish'?3:step.id==='spin'||step.id==='team'?2:1];$('tName').textContent='Thái · '+step.title;$('tLine').textContent=step.text;$('tCount').textContent=(guideIndex+1)+' / '+GUIDE_STEPS.length;
 $('skipStep').hidden=step.id==='finish';$('skipStep').textContent='Bỏ bước';$('tNext').hidden=false;$('tNext').textContent=step.id==='finish'?'Hoàn tất':'Tiếp tục';$('skipAll').textContent='Đóng';
 $('tutorial').hidden=false;$('tMask').hidden=false;requestAnimationFrame(spotGuide)
}
function guideNextStep(){if(guideIntro){markReleaseSeen();startGuide();return}if(guideIndex>=GUIDE_STEPS.length-1){finishGuide();return}guideStep(guideIndex+1)}
function startGuide(){markReleaseSeen();closePage();guideStep(0)}
function showGuideIntro(auto=false){guideIntro=true;guideActive=true;$('portrait').src=THAI_PORTRAITS[0];$('tName').textContent=auto?'Thái · Chào mừng sen!':'Thái · '+RELEASE.title;$('tLine').textContent=auto?'Chào sen mới! Thái sẽ chỉ từng bước để bắt đầu. Khung sáng chỉ vị trí cần chạm. Sen có thể bỏ qua bất cứ lúc nào.':RELEASE.text;$('tCount').textContent='';$('skipStep').hidden=true;$('tNext').hidden=false;$('tNext').textContent='Hướng dẫn chơi';$('skipAll').textContent='Đã hiểu';$('tutorial').hidden=false;$('tMask').hidden=false;requestAnimationFrame(spotGuide)}
function maybeGuide(){if(!guideStateReceived||!ready||liveBusy||action||queue.length||revealUntil||guideActive)return;const eligible=guideEligibility(live);if(eligible===null)return;const prev=readGuideStatus();if(!eligible){if(prev?.eligible!==false)writeGuideStatus({eligible:false,seen:false});return;}if(prev?.eligible===true&&prev.seen)return;writeGuideStatus({eligible:true,seen:true});showGuideIntro(true)}
function menuIcon(k){if(SRC.menuIcons[k])return SRC.menuIcons[k];const art={team:'shield',missions:'crystal',weekly:'gift',wallet:'voucher',rank:'reward',history:'points',guide:'shield'};if(art[k])return SRC.fx[art[k]];let p=document.createElement('canvas');p.width=p.height=100;let x=p.getContext('2d');x.lineJoin='round';x.lineCap='round';x.fillStyle='#fff2b4';x.strokeStyle='#624578';x.lineWidth=4;function poly(a,fill){x.fillStyle=fill;x.beginPath();a.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.fill();x.stroke()}function rect(a,b,w,h,c){x.fillStyle=c;x.fillRect(a,b,w,h);x.strokeRect(a,b,w,h)}if(k==='weekly'||k==='rank'){poly([[22,17],[78,17],[70,52],[60,61],[40,61],[30,52]],'#ffcd56');x.lineWidth=7;x.beginPath();x.moveTo(25,23);x.bezierCurveTo(0,22,9,55,34,46);x.moveTo(75,23);x.bezierCurveTo(99,22,91,55,66,46);x.stroke();rect(45,61,10,16,'#f0b84e');rect(30,77,40,12,'#ffcf65')}else if(k==='wallet'){rect(15,30,70,48,'#9edfb3');rect(23,21,60,35,'#ffe698');x.fillStyle='#387454';x.font='bold 22px sans-serif';x.fillText('30K',30,46)}else if(k==='missions'||k==='history'){rect(24,13,54,75,'#ffe9a9');for(let i=0;i<3;i++){x.beginPath();x.moveTo(34,34+i*15);x.lineTo(67,34+i*15);x.stroke()}}else if(k==='settings'){let a=[];for(let i=0;i<32;i++){let q=i*Math.PI/16,r=i%4<2?39:30;a.push([50+Math.cos(q)*r,50+Math.sin(q)*r])}poly(a,'#8fceff');x.beginPath();x.arc(50,50,15,0,Math.PI*2);x.fillStyle='#fff9e8';x.fill();x.stroke()}else{poly([[10,25],[42,15],[50,40],[58,15],[90,25],[81,67],[50,88],[19,67]],'#d3b2ff');x.fillStyle='#fff6d1';for(let [a,b]of [[36,41],[50,33],[64,41],[50,57]]){x.beginPath();x.arc(a,b,7,0,Math.PI*2);x.fill()}}return p.toDataURL()}
function rewardIcon(k){return SRC.fx[k==='gift'?'gift':'voucher']}
function ultimateStage(a,dt){let u=clamp(dt/a.duration),alpha=.93*Math.sin(Math.PI*u)**.4;g.save();g.globalAlpha=alpha;g.fillStyle=a.team==='dog'?'#426eb8':'#9d4f99';g.fillRect(0,H*.27,W,H*.53);g.globalAlpha=alpha*.42;let im=fxArt[a.team==='dog'?'iceult':'fireult'];g.drawImage(im,-20,H*.28,W+40,H*.52);g.globalAlpha=alpha*.85;for(let j=0;j<3;j++)fxDraw(a.team==='dog'?'lightning':'firepillar',40+j*170,H*.57,155,(dt/900+j*.23)%1);g.restore()}
function ultimateCaption(a,dt){if(dt<a.hitTimes[0]-180){label(a.crit?'CHÍ MẠNG!':'TUYỆT KỸ',W/2,H*.43,27,'#fff4ad',.95)}}
// New sound bank: layered noise, resonant partials, capsule rattles, cinematic rising sweeps.
const soundBank={},decoding={},activeSounds=new Set();let fxBus=null,voiceBus=null,voiceSource=null,limiter=null,voiceSeq=0;
const audioPrefKey='mp72-audio-v2';
const audioIds=['sound','music','voice','lite','vibrate'];
function restoreAudioSettings(){try{let v=JSON.parse(localStorage.getItem(audioPrefKey)||'{}');for(const id of audioIds)if(typeof v[id]==='boolean')$(id).checked=v[id]}catch{};applyAudioPrefs(false)}
function saveAudioSettings(){try{localStorage.setItem(audioPrefKey,JSON.stringify(Object.fromEntries(audioIds.map(id=>[id,$(id).checked]))))}catch{}}
function applyAudioPrefs(gesture=true){saveAudioSettings();if(fxBus)fxBus.gain.value=$('sound').checked?1:0;if(voiceBus)voiceBus.gain.value=$('voice').checked?1:0;if(!$('voice').checked){voiceSeq++;try{voiceSource?.stop()}catch{}}send('music',{enabled:$('music').checked});if(gesture){try{parent.MP2Audio?.set($('music').checked);parent.MP2Audio?.unlock()}catch{};unlock()}}
function decodeSound(k){if(soundBank[k])return Promise.resolve(soundBank[k]);if(decoding[k])return decoding[k];const url=SRC.sounds[k];if(!url||!audio)return Promise.resolve(null);let buf;try{buf=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0)).buffer}catch{return Promise.resolve(null)};decoding[k]=new Promise(resolve=>{try{audio.decodeAudioData(buf,v=>{soundBank[k]=v;resolve(v)},()=>resolve(null))}catch{resolve(null)}}).finally(()=>{delete decoding[k]});return decoding[k]}
function initSound(){if(!audio)return;for(const k of Object.keys(SRC.sounds))decodeSound(k)}
function playBuffer(buffer,bus,vol,rate=1,pan=0){if(!buffer||!audio||audio.state!=='running'||!bus)return null;try{const s=audio.createBufferSource(),v=audio.createGain();s.buffer=buffer;s.playbackRate.value=rate;v.gain.value=vol;s.connect(v);let stereo=null;if(pan&&audio.createStereoPanner){stereo=audio.createStereoPanner();stereo.pan.value=pan;v.connect(stereo);stereo.connect(bus)}else v.connect(bus);activeSounds.add(s);s.onended=()=>{activeSounds.delete(s);try{s.disconnect();v.disconnect();stereo?.disconnect()}catch{}};s.start();return s}catch{return null}}
function sfx(kind,gain,rate=1){if(!$('sound').checked||!audio||audio.state!=='running')return;let vol=gain??({roll:.35,open:.52,critical:.53,charge:.43,fire:.35,ice:.35,icehit:.31,firehit:.31,steal:.38,points:.44,click:.31}[kind]||.39);if(soundBank[kind])playBuffer(soundBank[kind],fxBus,vol,rate);else{let started=performance.now();decodeSound(kind).then(b=>{if(performance.now()-started<160&&$('sound').checked&&!document.hidden)playBuffer(b,fxBus,vol,rate)})}}
const skillMaterial=id=>({dash:'body',claw:'paw',mirror:'shadow',illusion:'shadow',firetail:'fire',meteor:'fire',fire:'fire',fireult:'fire',storm:'electric',thunder:'electric',ice:'ice',iceult:'ice',frostwall:'ice',steal:'shadow'}[id]||'body');
const combatFoley={};
function physicalFoley(kind,vol,rate=1){if(!$('sound').checked||!audio||audio.state!=='running')return;try{let b=combatFoley[kind];if(!b){const sr=audio.sampleRate,len=Math.ceil(sr*.19);b=audio.createBuffer(1,len,sr);let d=b.getChannelData(0),seed=531,last=0;for(let i=0;i<len;i++){let t=i/sr;seed=(Math.imul(seed,1664525)+1013904223)>>>0;let n=seed/2147483648-1,hi=n-last;last=n;const env=Math.min(1,t/.002)*Math.exp(-t*(kind==='paw'?34:42));d[i]=env*(kind==='paw'?.27*hi+.10*n:.12*hi+.16*n)+.16*Math.sin(2*Math.PI*(kind==='paw'?88:62)*t)*Math.min(1,t/.003)*Math.exp(-t*48); }combatFoley[kind]=b;}playBuffer(b,fxBus,vol,rate)}catch{}}
// The four sound phases use separate, material-specific original waveforms.
const attackPitch={dash:.82,claw:1.17,mirror:1.20,illusion:.94,firetail:.88,meteor:.82,fire:1.15,fireult:.90,storm:1.17,thunder:.82,ice:1.12,iceult:.85,frostwall:.94,steal:1.03};
const layeredCombatBank=new Map();
function layeredCombat(mat,phase,variant,vol,duration=0){
 if(!$('sound').checked||!audio||audio.state!=='running'||document.hidden)return null;
 try{
  const key=[mat,phase,variant,duration].join(':');
  let b=layeredCombatBank.get(key);
  if(!b){const w=combatWave(mat,phase,variant,duration);b=audio.createBuffer(1,w.length,24000);b.copyToChannel(w,0);if(layeredCombatBank.size>=72)layeredCombatBank.delete(layeredCombatBank.keys().next().value);layeredCombatBank.set(key,b)}
  return playBuffer(b,fxBus,vol*(voiceSource&&activeSounds.has(voiceSource)?.59:1));
 }catch(e){console.warn('Combat sound fallback',e);return null}
}
function skillVariant(a,i=0){return ([...a.team+a.s.id].reduce((n,c)=>n+c.charCodeAt(0),0)+i*3)%9}
function cinemaPlay(a,mat,phase,variant,vol,pan=0,rate=1){
 if(!$('sound').checked||!audio||audio.state!=='running'||document.hidden)return false;
 const key='cin_'+mat+'_'+phase+'_'+(phase==='hit'||phase==='cast'?variant%2:0);
 if(!SRC.sounds[key])return false;
 const start=performance.now(),id=a.id;
 const play=b=>{
  if(!b||document.hidden||!$('sound').checked||action?.id!==id||performance.now()-start>110)return;
  const speaking=voiceSource&&activeSounds.has(voiceSource);
  const duck=speaking?(phase==='final'||phase==='block'?.82:.55):1;
  playBuffer(b,fxBus,vol*duck,rate,pan);
 };
 if(soundBank[key])play(soundBank[key]);else decodeSound(key).then(play);
 return true;
}
const arenaPan=t=>t==='dog'?-.30:.30;
function cinemaWindup(a){
 const m=skillMaterial(a.s.id),v=skillVariant(a);
 if(!cinemaPlay(a,m,'windup',v,.27,arenaPan(a.team)))layeredCombat(m,'cast',v,.13,.19);
}
function combatContact(a,i){
 const mat=skillMaterial(a.s.id),final=i===a.hitTimes.length-1,strong=final&&(a.s.tier>0||a.crit);
 const phase=strong?'final':'hit',vol=strong?.59: a.s.tier===2?.37:.44;
 const v=skillVariant(a,i),pan=arenaPan(other(a.team));
 const energy=a.s.tier===2?(final?.78:i===0?.61:.40+(i%2)*.06):strong?.68:.53;
 const rateVariation=1+((v%5)-2)*.035;
 const source=cinemaPlay(a,mat,phase,v,energy,pan,rateVariation)||layeredCombat(mat,phase,v,vol);
 // Second material is a quiet detail, never a duplicated full-volume impact.
 if(source&&a.s.tier===2&&final)cinemaPlay(a,a.team==='dog'?'electric':'shadow','after',v,.19,pan*.6);

 const rate=(attackPitch[a.s.id]||1)*(strong?.91:1);
 if(mat==='paw'||mat==='body'){if(!source)physicalFoley(mat,.35,rate);return;}
 const key={ice:'icehit',fire:'firehit',electric:'lightning',shadow:'steal'}[mat];
 if(!source)sfx(key,.25,rate);
 if(a.s.id==='firetail')cinemaPlay(a,'paw','hit',v,.16,pan,1.1);
}
function combatCharge(a){const mat=skillMaterial(a.s.id),sec=(a.hitTimes[0]-950)/1000;
 if(!cinemaPlay(a,mat,'charge',skillVariant(a),.51,arenaPan(a.team),1.8/sec))layeredCombat(mat,'charge',skillVariant(a),.46,sec);
 send('duck',{ms:Math.round(sec*1000+420)});
}
function combatCast(a){const mat=skillMaterial(a.s.id),v=skillVariant(a),source=cinemaPlay(a,mat,'cast',v,a.s.tier===2?.70:.51,arenaPan(a.team)*.42,a.s.tier===2?1.13:1.35);
 if(!source){layeredCombat(mat,'cast',v,a.s.tier===2?.54:.39);sfx(({ice:'ice',fire:'fire',electric:'wind',shadow:'wind',paw:'wind',body:'wind'})[mat],.09,attackPitch[a.s.id]||1)}
}
function capsuleClack(strength=2){sfx('clack'+Math.floor(Math.random()*4),Math.min(.28,.09+strength*.027))}
function startMusic(){/* parent plays the original shop theme; there is only one music player */}
function initVoice(){}
const voiceLines={dog:bossVisuals.dog.voice,cat:bossVisuals.cat.voice};
function voiceClip(a){if(SRC.sounds['voice_'+a.team+'_'+a.s.id])return a.s.id;return (a.team==='dog'?['ice','iceult','frostwall']:['claw','fireult','firetail','meteor','fire']).includes(a.s.id)?'strike':'taunt'}
let lastCatPoint=-Infinity,catPointBatch=null;
function playVoice(t,clip){if(!$('voice').checked||!audio||!SRC.sounds['voice_'+t+'_'+clip])return false;if(t==='cat'&&clip==='point'){const now=performance.now();if(now-lastCatPoint<75000||catPointBatch===liveBatchId)return false;lastCatPoint=now;catPointBatch=liveBatchId;}const seq=++voiceSeq,k='voice_'+t+'_'+clip,start=performance.now();const play=b=>{if(!b||seq!==voiceSeq||!$('voice').checked||performance.now()-start>350||document.hidden)return;try{voiceSource?.stop()}catch{}voiceSource=playBuffer(b,voiceBus,.94);if(voiceSource)send('duck',{ms:Math.round(b.duration*1000+100)})};if(soundBank[k])play(soundBank[k]);else decodeSound(k).then(play);return true}
const imageFrom=s=>Object.assign(new Image(),{src:s});














const livingRig=Object.fromEntries(Object.entries(SRC.livingRig).map(([t,r])=>[t,{...r,body:imageFrom(r.body),blink:imageFrom(r.blink),parts:r.parts.map(p=>({...p,img:imageFrom(p.img)})),lookup:{}}]));for(const r of Object.values(livingRig))r.parts.forEach(p=>r.lookup[p.name]=p);
function blinkPhase(t){let period=t==='dog'?3950:4870,q=(sim+(t==='cat'?1730:620))%period;return q<150?1:0;}
function bodyAngles(t,a,p){let idle=sim/1000+(t==='cat'?1.3:0),D=dir(t),o={};if(reduced())return o;
 o.tailRoot=D*Math.sin(idle*2.7)*.047;o.tailMid=D*Math.sin(idle*2.7-.65)*.022;o.tailTip=D*Math.sin(idle*2.7-1.3)*.049;
 o.head=Math.sin(idle*2.5)*.026;o.earL=Math.sin(idle*2.4)*.009;o.earR=Math.sin(idle*2.4+.9)*.008;o.scarf=Math.sin(idle*2.0)*.012;o.scarfTip=Math.sin(idle*3.0-.7)*.014;
 if(a?.kind==='points'&&a.team===t){let q=Math.sin(Math.PI*clamp((sim-a.t)/a.duration));o.head-=D*q*.025;o.tailRoot+=D*q*.08;o.tailTip+=D*q*.04;o.foreUpper=-D*q*.055;o.foreShin=D*q*.035;o.forePaw=D*q*.025;o.hindUpper=D*q*.03;o.hindShin=-D*q*.03;}
 if(a?.kind==='attack'&&a.team===t&&p.f===0){let q=clamp((sim-a.t)/a.duration);o.head+=D*Math.sin(Math.PI*q)*.047;o.tailMid+=D*Math.sin(q*TAU)*.035;}
 if(a?.team===t&&a.kind==='attack'){
 let dt=sim-a.t,u=clamp(dt/a.hitTimes[0]),pre=Math.sin(Math.PI*u),snap=Math.max(0,...a.hitTimes.map(h=>Math.exp(-(((dt-h)/110)**2))));
 o.head+=D*(-.055*pre+.07*snap);o.tailRoot+=D*.072*pre;o.foreUpper=-D*.09*pre;o.foreShin=D*.12*pre;o.forePaw=D*.08*snap;o.hindUpper=D*.04*pre;o.scarfTip+=D*.12*pre;
 }return o;}
function paintedFrame(t,p,a){if(!a)return 0;let own=a.team===t,dt=sim-a.t;if(a.kind==='points'&&own)return p.f===7?7:0;if(a.kind==='shield'&&own){let u=dt/a.duration;return u>.18&&u<.67?6:0;}if(a.kind!=='attack')return 0;if(!own)return p.f===5?5:p.f===6?6:0;let first=a.hitTimes[0],end=a.hitTimes.at(-1),physical=['dash','claw','illusion','mirror','firetail'].includes(a.s.id);if(dt<first-170||(!physical&&t==="cat"&&dt<end+110))return 0;if(physical){let hit=a.hitTimes.reduce((v,h)=>Math.abs(dt-h)<Math.abs(dt-v)?h:v,first),rel=dt-hit;if(dt>end+240)return 0;if(rel<-80)return 2;if(rel<120)return 3;if(rel<230)return 4;return 0;}if(dt<end+120)return a.s.tier===2||a.s.id==='fire'||a.s.id==='ice'?4:6;if(dt<end+240)return 7;return 0;}
function pet(t,p,alpha=1){let a=action,rig=livingRig[t],D=dir(t),sc=p.w/rig.w;if(!rig.body.complete||!rig.body.naturalWidth||rig.parts.some(v=>!v.img.complete||!v.img.naturalWidth))return;g.save();g.globalAlpha=alpha;g.translate(p.x,p.y-p.lift*aspectFix());g.scale(sc,sc*aspectFix());g.rotate(p.rot*.7);let f=paintedFrame(t,p,a);if(a&&['voucher','gift'].includes(a.kind)){let im=assets[t+'TaDa'];g.drawImage(im,-rig.w/2,-rig.w*im.height/im.width,rig.w,rig.w*im.height/im.width);g.restore();return;}
 if(f&&actionArt[t][f]?.complete){let im=actionArt[t][f],ratio=1;g.drawImage(im,-im.width/2*ratio,-im.height*ratio,im.width*ratio,im.height*ratio);g.restore();return;}
 g.translate(-rig.w/2,-rig.h);let angles=bodyAngles(t,a,p);function transform(name){if(name==='body')return;let v=rig.lookup[name];if(!v)return;transform(v.parent);let [x,y]=v.pivot;g.translate(x,y);g.rotate(angles[name]||0);g.translate(-x,-y);}
 function drawPart(v){g.save();transform(v.name);
 if(t==='cat'&&v.name==='head'){
 g.translate(1,-3);g.scale(.65,.65);g.drawImage(layers.head,0,0)
 if(blinkPhase(t)&&!reduced()){
 for(let eye of ['M89 127 Q115 77 193 86 L153 148 L88 151Z','M21 120 Q54 114 69 145 L37 164Z']){
 g.fillStyle='#ffe4ab';g.fill(new Path2D(eye))}
 g.lineWidth=6;g.strokeStyle='#4c241c';g.stroke(new Path2D('M96 135 Q130 151 169 114 M32 142 Q47 157 62 147'))
 }
 }else if(t!=='cat'||!v.name.startsWith('ear'))g.drawImage(v.img,0,0);g.restore();}
 for(let v of rig.parts.filter(v=>v.z===0))drawPart(v);g.drawImage(rig.body,0,0);for(let v of rig.parts.filter(v=>v.z!==0))drawPart(v);
 if(t==="dog"&&!reduced()&&blinkPhase(t)&&rig.blink.complete){g.save();transform('head');g.drawImage(rig.blink,0,0);g.restore();}
 if(false&&alpha===1){g.strokeStyle='#26e8d1';g.fillStyle='#ffdb7d';g.lineWidth=1.6;for(let v of rig.parts){g.save();transform(v.parent);let pp=v.parent==='body'?rig.root:rig.lookup[v.parent].pivot;g.beginPath();g.moveTo(...pp);g.lineTo(...v.pivot);g.stroke();g.beginPath();g.arc(...v.pivot,2.5,0,TAU);g.fill();g.restore();}}
 g.restore();}
let aspectRatio=(390/420)/(844/435),groundY=435*.69,machineScale=1,arenaPetScale=1,wideArena=false;function aspectFix(){return aspectRatio}
function fxDraw(name,x,y,size,q,rot=0,flip=false){let im=fxArt[name];if(!im)return;let u=clamp(q),s=size*(.60+.40*out(u*3)),alpha=u>.72?1-ease((u-.72)/.28):Math.min(1,.25+u*9),w=s,h=s*im.height/im.width; if(h>s*1.35){w*=s*1.35/h;h=s*1.35}g.save();g.translate(x,y);g.scale(1,aspectFix());g.rotate(rot);if(flip)g.scale(-1,1);g.globalAlpha*=alpha;g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
function spriteFX(a,ps){if(!a)return;let dt=sim-a.t;if(a.kind==='points'){let q=(dt-180)/1050;if(q>=0&&q<1)fxDraw('points',ps[a.team].x,ps[a.team].y-68*aspectFix(),75,q);return}if(a.kind==='shield'){let q=dt/a.duration;fxDraw('shield',ps[a.team].x,ps[a.team].y-60*aspectFix(),128,q);return}if(['gift','voucher'].includes(a.kind)){fxDraw('reward',210,H*.55,190,(dt%1600)/1600);return}if(a.kind!=='attack')return;let src=ps[a.team],tar=ps[other(a.team)];if(a.s.steal&&a.blocked){if(a.impacts.length)fxDraw('shield',tar.x,tar.y-32,134,(sim-a.impacts[0])/520);return}if(a.s.steal){let v=bossVisuals[a.team].steal,y=tar.y-52*aspectFix(),first=a.hitTimes[0],q=clamp(dt/first);if(dt<first)fxDraw(v.portal,tar.x,y,95,q*.75,dt*.002);for(let h of a.impacts){let u=(sim-h)/530;if(u>=0&&u<1){fxDraw(v.portal,tar.x,y,100,u,dt*.002);for(let i=0;i<5;i++){let k=clamp((u-i*.068)/.72),xx=lerp(tar.x,src.x,ease(k)),yy=y-24*Math.sin(Math.PI*k)-i*3;fxDraw(v.orb,xx,yy,27,k*.85)}fxDraw(v.receive,src.x,src.y-57*aspectFix(),56,u)}}return}let k=a.s.id,ult=a.s.tier===2,flip=a.team==='cat',D=dir(a.team),y=tar.y-60*aspectFix(),map={frostwall:'frostwall',storm:'lightning',dash:'impact',ice:'ice',claw:flip?'flameslash':'ice',thunder:'lightning',iceult:'iceult',meteor:'fireball',mirror:'vortex',fire:'fireball',illusion:'vortex',firetail:'flameslash',fireult:'fireult'},name=map[k]||'impact';for(let hit of a.hitTimes){let q=(dt-hit+380)/380;if(q>=0&&q<1){let t=ease(q),x=lerp(src.x+D*28,tar.x-D*6,t),yy=y-16*Math.sin(q*Math.PI);if(['ice','fire','iceult','fireult','meteor'].includes(k)){for(let j=2;j>=0;j--){let r=clamp(q-j*.12),xx=lerp(src.x+D*22,tar.x,ease(r));g.save();g.globalAlpha=1-j*.28;fxDraw(flip?'fireball':'ice',xx,yy, (ult?115:86)*(1-j*.17),r*.67,Math.sin(q*Math.PI)*.10,flip);g.restore()}}else if(['claw','firetail','dash'].includes(k)&&q>.45)fxDraw(flip?'flameslash':'ice',x,yy,95,(q-.45)*1.35,D*(q-.6)*.9,flip);else if(['storm','thunder','frostwall','illusion','mirror'].includes(k)&&q<.75)fxDraw(flip?'vortex':'crystal',src.x,src.y-65*aspectFix(),60,q*.85,0,flip)}}for(let i=0;i<a.impacts.length;i++){let age=sim-a.impacts[i],q=age/(ult?730:440);if(q<0||q>=1)continue;let xx=tar.x,yy=['frostwall','lightning','iceult','fireult'].includes(name)?tar.y-65*aspectFix():y;fxDraw(a.blocked?'shield':name,xx,yy,ult?174:a.s.tier===1?132:98,q,(['claw','firetail'].includes(k)?D*(q-.3)*.6:0),flip);if(!a.blocked&&q<.43)fxDraw(a.crit?'critical':'impact',xx,y,a.crit?114:60,q/.43);if(!a.blocked&&ult&&q>.2&&q<.9){fxDraw(flip?'flameslash':'crystal',xx-D*32*out(q),yy+13,65*(1-q*.2),(q-.2)/.7,D*q,flip)}}}
let actionArt={dog:[],cat:[]},fxArt={},senArt=[];function speak(t,s){
 if(action?.kind!=='attack')return;
 if(action.s.tier!==2){playVoice(t,voiceClip(action));return}
 const intro='voice_'+t+'_chargecall',skill='voice_'+t+'_'+action.s.id;
 if(SRC.sounds[skill]){
  const nameMs=Math.round((soundBank[skill]?.duration||1.3)*1000),introMs=Math.round((soundBank[intro]?.duration||1.25)*1000),launch=action.hitTimes[0]-300;
  action.voiceAt=Math.max(650,launch-nameMs+290);
  if(SRC.sounds[intro]&&introMs<action.voiceAt-80)playVoice(t,'chargecall');
 }else playVoice(t,voiceClip(action));
}


let wallet={v5:0,v20:0,gift:0},batch=[],batchRewards=[],revealStart=0,crowdImgs=[],stageRails=null,machine=null,visualCrowd=[];
function rewardValue(a){return a.label||a.s?.name||a.kind}
function rankOf(a){return a.kind==='attack'?(a.crit?'critical':a.s.tier===2?'ultimate':a.s.tier===1?'strong':'normal'):a.kind}
function symbolOf(a){return a.kind==='voucher'?'▣':a.kind==='gift'?'✧':a.kind==='shield'?'◆':a.kind==='points'?'+':a.crit?'✹':a.s.tier===2?'✦':a.team==='dog'?'❄':'✷'}
function prepareBatch(events){batch=events;batchRewards=[];for(let i=0;i<events.length;i++){events[i].queueIndex=i;events[i].state='waiting'}updateQueue()}
function updateQueue(){const e=$('skillQueue');e.replaceChildren(...batch.map(a=>{let d=document.createElement('div');d.className='qcard';d.dataset.rank=rankOf(a);d.dataset.state=a.state;d.title=rewardValue(a);let b=new Image();b.alt='';b.src=SRC.fx[a.kind==='attack'?(a.s.steal?bossVisuals[a.team].steal.icon:a.crit?'critical':a.s.tier===2?(a.team==='dog'?'iceult':'fireult'):a.team==='dog'?'ice':'flameslash'):a.kind==='points'?'points':a.kind];d.append(b,document.createTextNode(a.kind==='attack'?(a.isCounter?'Phản đòn':a.crit?'Chí mạng':a.s.steal?'Hút điểm':a.s.tier===2?'Ultimate':a.s.tier===1?'Skill mạnh':'Tấn công'):rewardValue(a)));return d}));if(!batch.length){let s=document.createElement('span');s.className='quiet';s.textContent='Quay gacha để triệu hồi kỹ năng';e.append(s)}let done=batch.filter(a=>a.state==='done').length;$('progress').textContent=done+'/'+batch.length;$('queueFill').style.width=(batch.length?done/batch.length*100:0)+'%'}
function walletUI(){$('v5').textContent=wallet.v5;$('v20').textContent=wallet.v20;$('giftCount').textContent=wallet.gift}
function showPrize(a){const el=$('rewardShow');el.dataset.kind=a.kind;$('rewardMedal').replaceChildren(Object.assign(new Image(),{src:rewardIcon(a.kind),alt:'',style:'width:11cqw;height:11cqw;object-fit:contain'}));$('rewardRank').textContent='PHẦN THƯỞNG THẬT';$('rewardTitle').textContent=a.label;$('rewardText').textContent=a.reward?.status==='pending'?'Đã ghi vào kho quà · đang chờ nhận':'Đã xác nhận · xem trong kho quà';el.hidden=false}
function runGacha(events){if(!ready||action||queue.length||revealUntil)return;unlock();combo=total=0;prepareBatch(events);queue=events.slice();sync();revealStart=sim;revealUntil=sim+2570;$('gachaReveal').hidden=true;ribbon('GACHA NGUYÊN TỐ','Đang triệu hồi viên nang','Hai boss chờ kết quả!');buttons();sfx('roll');}
function revealCaps(){let e=$('gachaReveal');e.replaceChildren(...batch.filter(a=>!a.isCounter).map((a,i)=>{let d=document.createElement('div');d.className='cap';d.dataset.kind=a.kind;d.style.setProperty('--delay',i*60+'ms');let b=new Image();b.alt='';b.src=SRC.fx[a.kind==='attack'?(a.s.steal?bossVisuals[a.team].steal.icon:a.team==='dog'?'ice':'fireball'):a.kind==='points'?'points':a.kind];d.append(b,document.createTextNode(a.kind==='attack'?(a.crit?'Chí mạng':a.s.tier===2?'Ultimate':'Skill'):rewardValue(a)));return d}));e.hidden=false;}
const ballColors=['#6ccafb','#ed85b5','#dba7ff','#f9c765','#93e5bd'];let ballImages=[];
function initBalls(){ballImages=SRC.capsules.map(src=>Object.assign(new Image(),{src}))}






const $=id=>document.getElementById(id),c=$('arena'),g=c.getContext('2d',{alpha:false}),W=420,H=435,TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)},out=t=>1-(1-clamp(t))**3,other=t=>t==='dog'?'cat':'dog',nm=t=>t==='dog'?'Laiky':'Mơ',dir=t=>t==='dog'?1:-1,C={dog:'#6ee8ff',cat:'#ff79cc'},anchor={dog:95,cat:325};
const skills={dog:laikySkills,cat:moSkills};
let team='dog',n=5,pts={dog:0,cat:0},shield={dog:0,cat:0},assets={},queue=[],action=null,ready=false,combo=0,total=0,sim=0,last=0,lastPaint=0,frames=0,fpsStart=0,particles=[],floaters=[],audio=null,visible=true,serial=0,logLines=[],lastSkill={},freeze=0,revealUntil=0,cutin=null;
const reduced=()=> $('lite').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
function log(s){logLines.unshift(s);logLines=logLines.slice(0,24);$('log').replaceChildren(...logLines.map(t=>{let d=document.createElement('div');d.textContent=t;return d}))}
function sync(){teamUI();for(const t of ['dog','cat']){let tr=$(t+'trail');if(tr)tr.style.width=clamp(pts[t]/Math.max(1,pts.dog+pts.cat))*100+'%';$(t+'hp').textContent=live.scores?Number(pts[t]).toLocaleString('vi-VN'):'—';$(t+'bar').style.width=clamp(pts[t]/Math.max(1,pts.dog+pts.cat))*100+'%';$(t+'shield').textContent='Khiên '+shield[t]}$('combo').textContent=combo?'COMBO ×'+combo:'COMBO —';$('total').textContent='Sát thương '+total}
function buttons(){const b=!ready||liveBusy||action!==null||queue.length>0||!!revealUntil;for(const e of document.querySelectorAll('[data-n]'))e.disabled=b;$('spin').disabled=b||(live.logged&&!liveEnabled);$('spin').textContent=live.logged?'QUAY':'ĐĂNG NHẬP'}
function ribbon(t,s,call){$('view').dataset.ultimate=String(t.startsWith('ULTIMATE'));$('tier').textContent=t;$('skill').textContent=s;$('call').textContent=call}
function snd(f=200,d=.13,type='triangle',volume=.12){if(!$('sound').checked)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')return;let o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(35,f*.45),audio.currentTime+d);v.gain.setValueAtTime(volume,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function unlock(){if(!$('sound').checked&&!$('voice').checked)return;try{if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=new A();fxBus=audio.createGain();voiceBus=audio.createGain();limiter=audio.createDynamicsCompressor();limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.18;fxBus.connect(limiter);voiceBus.connect(limiter);limiter.connect(audio.destination)}fxBus.gain.value=$('sound').checked?1:0;voiceBus.gain.value=$('voice').checked?1:0;if(audio.state!=='running')audio.resume().catch(()=>{});initSound()}catch{}}
window.mp72Unlock=unlock;

const cutinCache={},assetDir={dog:'laiky',cat:'mo'};
const bossAsset=(t,file)=>new URL('bosses/'+assetDir[t]+'/'+file,root72).href;
const bossArt=Object.fromEntries(['dog','cat'].map(t=>[t,Object.fromEntries(['ultimate','critical','shield-raise','shield-hold','shield-impact','shield-fade'].map(k=>[k,imageFrom(bossAsset(t,k+'.webp'))]))]));

function cutinImage(key){if(!cutinCache[key]&&R7_IMAGES[key])cutinCache[key]=R7_IMAGES[key].toDataURL();return cutinCache[key]||''}
function showCutin(a){if(R84_READY){if(a.crit)sfx('critical',.15);return;}const box=$('ultimateCard');const t=a.team,v=bossVisuals[t].cutin,pose=a.crit?v.critical:v.normal;$('ultBackdrop').src=bossArt[t][a.crit?'critical':'ultimate'].src;
 box.dataset.team=t;box.dataset.crit=String(a.crit);box.dataset.out='false';$('ultTier').textContent=a.crit?'ULTIMATE · CHÍ MẠNG':'ULTIMATE';$('ultBoss').textContent=nm(t).toUpperCase();$('ultName').textContent=a.s.name;$('ultBonus').textContent=a.blocked?'KHIÊN ĐÃ CHẶN':a.crit?(a.fever?'GIỜ VÀNG ×2':a.comeback?'LẬT KÈO · CƯỜNG HÓA':'TUYỆT KỸ CHÍ MẠNG'):'TUYỆT KỸ NGUYÊN TỐ';$('ultPortrait').src=cutinImage(t+'/'+pose);$('ultEnergy').src=SRC.fx[v.energy];box.hidden=false;box.classList.toggle('reduced',reduced());a.cutinEnd=a.crit?1120:850;if(a.crit)sfx('critical',.45)
}
function hideCutin(){$('ultimateCard').hidden=true}
function next(){hideCutin();if(action){applyConfirmed(action);action.state='done';$('rewardShow').hidden=true;updateQueue()}if(!queue.length){action=null;send('batchDone',{id:liveBatchId});liveBatchId=null;if(guideSpinWait){guideSpinWait=false;guideNextStep()}$('recap').textContent='Tổng kết: '+total+' điểm phá'+(batchRewards.length?' · '+batchRewards.join(' · '):' · Không có quà trong lượt này');buttons();$('status').textContent=total?'Kết thúc · '+total+' điểm đã phá':'Lượt kết thúc';ribbon('ĐẤU TRƯỜNG NGUYÊN TỐ','Sẵn sàng đại chiến','Chờ kết quả tuần · Quay tiếp nào!');return}let a=queue.shift();a.id=++serial;a.t=sim;a.done=0;a.impacts=[];a.hitTimes=[];action=a;a.state='active';if(a.scores_before){pts={...a.scores_before};live.scores=pts;}if(a.shields_before)shield={...a.shields_before};sync();updateQueue();if(a.kind==='attack'){let h=a.blocked?1:a.s.hits;a.duration=a.s.tier===2?(a.team==='dog'?4700:4400)+(a.crit?120:0):a.s.tier===1?1850:1300;let voiced=$('voice').checked;const voiceKey='voice_'+a.team+'_'+voiceClip(a);const expectedVoiceMs=({voice_dog_taunt:1968,voice_dog_strike:2592,voice_cat_taunt:2232,voice_cat_strike:2016,voice_dog_iceult:1350,voice_cat_fireult:1250})[voiceKey]||1600;if(voiced&&a.s.tier===2)a.duration=Math.max(a.duration,expectedVoiceMs+280);let first=a.s.tier===2?(650+(a.team==='dog'?1800:1500)+300):450,last=a.duration-(a.s.tier===2?720:a.s.steal?650:370);if(a.blocked&&a.s.tier===2){a.duration=first+880;last=first;}for(let i=0;i<h;i++)a.hitTimes.push(h===1?first:lerp(first,last,i/(h-1)));a.amounts=Array.from({length:h},(_,i)=>Math.floor(a.damage/h)+(i<a.damage%h?1:0));ribbon(a.isCounter?'PHẢN ĐÒN TỪ KHIÊN':a.crit?'ULTIMATE · CHÍ MẠNG':a.s.tier===2?'ULTIMATE':a.s.tier===1?'SKILL MẠNH':'SKILL NGUYÊN TỐ',a.s.name,nm(a.team)+': “'+(voiced?(voiceClip(a)===a.s.id?a.s.name+'!':voiceLines[a.team][voiceClip(a)]||a.s.say):a.s.say)+'”');speak(a.team,a.s.say);if(a.s.tier===2){showCutin(a)}a.castSound=false;$('status').textContent=nm(a.team)+' đang tung chiêu'}else if(a.kind==='voucher'||a.kind==='gift'){a.duration=a.kind==='gift'?3100:2300;ribbon('GACHA TÀI LỘC','Chúc mừng sen!','Hai boss cùng ăn mừng');showPrize(a);speak(a.team,a.kind==='gift'?'Quà lớn về tay sen rồi!':'Có voucher rồi sen ơi!');sfx(a.kind==='gift'?'jackpot':'reward');$('status').textContent='Đang hiển thị quà đã xác nhận'}else{a.duration=a.kind==='points'?1300:1000;const pointSpoken=a.kind==='points'&&!a.extraSpin&&playVoice(a.team,'point');ribbon('KẾT QUẢ GACHA',a.kind==='shield'&&!a.value?'Khiên đã đầy':a.label,pointSpoken?nm(a.team)+': '+voiceLines[a.team].point:nm(a.team)+' nhận thưởng');$('status').textContent='Đang nhận kết quả'}buttons()}
function burst(t,x,y,col,kind){const k=reduced()?8:kind==='ult'?32:18;for(let i=0;i<k;i++){let a=TAU*i/k+Math.random()*.5,v=40+Math.random()*130;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-28,t:sim,life:300+Math.random()*380,col,sz:2+Math.random()*6,kind:i%3===0?'shard':'spark',rot:a})}if(particles.length>150)particles.splice(0,particles.length-150)}
function applyConfirmed(a){if(a.r84Confirmed)return;a.r84Confirmed=true;if(a.scores_after){pts={...a.scores_after};live.scores=pts}if(a.shields_after)shield={...a.shields_after};sync();send('resultShown',{id:liveBatchId,index:a.queueIndex})}
function impact(a,i){if(!reduced()&&i===a.hitTimes.length-1)freeze=Math.max(freeze,a.blocked?16:a.s.tier===2?32:16);const target=other(a.team),aim=R84_READY?r82TargetPoint(target,pose(target,a)):{x:anchor[target],y:H*.665},x=aim.x,y=aim.y;a.impacts.push(sim);(a.contactPoints??=[]).push(aim);if(a.blocked){combo=0;floaters.push({x,y,t:sim,txt:'CHẶN!',col:'#b4edff',size:25});burst(other(a.team),x,y,C[other(a.team)],'block');if(a.shields_after)shield={...a.shields_after};if(!cinemaPlay(a,'shield','block',skillVariant(a),.68,arenaPan(other(a.team)))){layeredCombat('shield','block',skillVariant(a),.47);sfx('block',.17)}}else{let d=a.amounts[i]||0;if(d>0){combo++;total+=d;if(a.scores_after&&i<a.hitTimes.length-1){pts={...pts,[other(a.team)]:Math.max(0,(Number(pts[other(a.team)])||0)-d)};if(a.s.steal)pts[a.team]=(Number(pts[a.team])||0)+d;}}floaters.push({x:x+(i%2?17:-10),y:y-8,t:sim,txt:'−'+d,col:'#fff2da',size:27});if(a.s.steal&&d>0)floaters.push({x:anchor[a.team],y:y-10,t:sim+180,txt:'+'+d,col:'#b0ffb3',size:26});burst(a.team,x,y,C[a.team],a.s.tier===2?'ult':'hit');combatContact(a,i);if(a.crit&&i===a.hitTimes.length-1)sfx('critical',.10)}if($('vibrate').checked&&navigator.vibrate)navigator.vibrate(a.crit?35:15);if(i===a.hitTimes.length-1)applyConfirmed(a);else sync()}
function update(){if(!action)return;let a=action,t=sim-a.t;if(a.kind==='attack'){if(a.cutinEnd&&t>=a.cutinEnd-170)$('ultimateCard').dataset.out='true';if(a.cutinEnd&&t>=a.cutinEnd)hideCutin();if(a.blocked&&!a.shieldRaise&&t>=a.hitTimes[0]-240){a.shieldRaise=true;sfx('r7:'+other(a.team)+':raise',.34)}if(a.blocked&&!a.shieldFade&&t>=a.hitTimes[0]+330){a.shieldFade=true;sfx('r7:'+other(a.team)+':fade',.27)}if(a.s.tier===2&&a.voiceAt!==undefined&&!a.skillVoicePlayed&&t>=a.voiceAt){a.skillVoicePlayed=true;playVoice(a.team,voiceClip(a))}if(a.s.tier!==2&&!a.windupSound&&t>=35){a.windupSound=true;cinemaWindup(a)}if(a.s.tier===2&&!a.chargeSound&&t>=650){a.chargeSound=true;combatCharge(a)}if(!a.castSound&&t>=a.hitTimes[0]-(a.s.tier===2?300:240)){a.castSound=true;combatCast(a)}while(a.done<a.hitTimes.length&&t>=a.hitTimes[a.done])impact(a,a.done++)}else if(a.kind==='shield'&&a.value>0&&!a.shieldRaise&&t>=30){a.shieldRaise=true;sfx('r7:'+a.team+':raise',.4)}if(a.kind!=='attack'&&!a.done&&t>300){a.done=1;if(['gift','voucher'].includes(a.kind)){burst(a.team,210,170,'#ffdb8a','ult')}else{floaters.push({x:anchor[a.team],y:H*.62,t:sim,txt:a.kind==='shield'&&!a.value?'Khiên đã đầy':a.label,col:a.kind==='shield'?C[a.team]:'#70ffac',size:23});if(a.kind==='shield'){if(a.shields_after)shield={...a.shields_after};sync()}else sfx('points')}applyConfirmed(a)}if(a.kind==='shield'&&a.value>0&&!a.shieldFade&&t>=a.duration-190){a.shieldFade=true;sfx('r7:'+a.team+':fade',.27)}if(t>=a.duration)next()}
function drawImageFit(im,x,y,w,h){let r=Math.max(w/im.width,h/im.height);g.drawImage(im,x+(w-im.width*r)/2,y+(h-im.height*r)/2,im.width*r,im.height*r)}
function shadow(x,y,w,alpha=.3){g.save();g.globalAlpha=alpha;g.fillStyle='#251831';g.beginPath();g.ellipse(x,y,w*.38,8,0,0,TAU);g.fill();g.restore()}
function pose(t,a){let x=anchor[t],y=groundY,w=t==='dog'?144:133,rot=0,sx=1,sy=1,f=0,lift=0;let D=dir(t),idle=sim/1000+(t==='dog'?0:1.6);if(!reduced()&&(!a||['voucher','gift'].includes(a.kind))){
 let prize=!!a,u=prize?(sim-a.t)/560:(sim+(t==='dog'?0:3900))%8200/850;
 let bob=prize?Math.abs(Math.sin(u*Math.PI)):Math.sin(Math.PI*clamp(u))**2;
 lift=bob*(prize?19:6);rot=D*bob*(prize?.095:-.04)
 }if(a?.kind==='points'&&a.team===t){let u=clamp((sim-a.t-160)/850),hop=Math.sin(Math.PI*u);lift=hop*19;rot=dir(t)*Math.sin(u*TAU)*.08;f=u>.08&&u<.85?7:0;return{x,y,w,rot,sx,sy,f,lift}}if(!a||a.kind!=='attack')return{x,y,w,rot,sx,sy,f,lift};let dt=sim-a.t,first=a.hitTimes[0],end=a.hitTimes.at(-1),own=a.team===t,physical=['dash','claw','illusion','mirror','firetail'].includes(a.s.id);if(own){if(dt<first-170){let q=ease(dt/(first-170));x-=D*12*q;rot=-D*.055*q;sy=1-.025*q;f=2;}else if(physical){let hit=a.hitTimes.reduce((p,h)=>Math.abs(dt-h)<Math.abs(dt-p)?h:p,first),rel=dt-hit;let advance=ease((rel+170)/170)*(1-ease((rel-30)/200));x+=D*35*advance;lift=21*advance;rot=D*.09*advance;f=rel< -110?2:rel<90?3:4;}else{let q=clamp((dt-first+140)/250);x-=D*7*Math.sin(q*Math.PI);lift=(a.s.tier===2?7:2)*Math.sin(q*Math.PI);f=dt<end+95?6:4;}if(dt>end+110){let q=ease((dt-end-110)/Math.max(1,a.duration-end-110));x=lerp(x,anchor[t],q);lift*=1-q;rot*=1-q;f=q>.75?0:4;}}else{let age=sim-(a.impacts.at(-1)??-99999);if(age>=0&&age<420){let q=age/420,k=Math.sin(Math.PI*Math.pow(q,.55))*(1-q*.35);x+=dir(a.team)*(a.blocked?5:17)*k;lift=a.blocked?0:9*k;rot=dir(a.team)*.12*k;f=a.blocked?6:5;}}return{x,y,w,rot,sx,sy,f,lift}}


function line(points,col,w,alpha=1){g.save();g.globalAlpha=alpha;g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(...points[0]);for(let p of points.slice(1))g.lineTo(...p);g.stroke();g.restore()}
function ellipse(x,y,rx,ry,col,a=1,w=2){g.save();g.globalAlpha=a;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);g.stroke();g.restore()}
const glows=new Map();function glow(x,y,r,col,a=.7){let im=glows.get(col);if(!im){im=document.createElement('canvas');im.width=im.height=128;let p=im.getContext('2d'),gr=p.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#fff');gr.addColorStop(.15,col);gr.addColorStop(1,'transparent');p.fillStyle=gr;p.fillRect(0,0,128,128);glows.set(col,im)}g.save();g.globalAlpha=a;g.drawImage(im,x-r,y-r,r*2,r*2);g.restore()}
function slash(x,y,r,ang,col,a=1){g.save();g.translate(x,y);g.rotate(ang);g.globalAlpha=a;let gr=g.createLinearGradient(-r,0,r,0);gr.addColorStop(0,'transparent');gr.addColorStop(.4,col);gr.addColorStop(.75,'#ffffff');gr.addColorStop(1,col);g.fillStyle=gr;g.beginPath();g.moveTo(-r,12);g.quadraticCurveTo(0,-r,r,-12);g.quadraticCurveTo(0,-r*.3,-r,12);g.fill();g.restore()}
function bolt(x,y,seed,col,alpha){let pts=[];for(let i=0;i<8;i++)pts.push([x+(i===7?0:Math.sin(seed+i*2.4)*22),y-140+i*20]);line(pts,col,11,alpha*.23);line(pts,col,5,alpha);line(pts,'#fff',1.5,alpha)}
function shard(x,y,s,rot,col,a){g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=a;g.fillStyle=col;g.strokeStyle='#eaffff';g.lineWidth=1.3;g.beginPath();g.moveTo(0,-s);g.lineTo(s*.38,-s*.15);g.lineTo(s*.24,s*.55);g.lineTo(-s*.35,s*.1);g.closePath();g.fill();g.stroke();g.restore()}





function label(t,x,y,size,col,a){g.save();g.globalAlpha=a;g.translate(x,y);g.scale(1,aspectFix());g.font=`1000 ${size}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#23152d';g.lineWidth=4;g.strokeText(t,0,0);g.fillStyle=col;g.fillText(t,0,0);g.restore()}
function resizeArena(){const game=$('game'),view=$('view');if(!game||!view||!view.clientWidth||!view.clientHeight)return;const w=view.clientWidth,h=view.clientHeight,d=Math.min(3,window.devicePixelRatio||1,Math.sqrt(2200000/(w*h)));aspectRatio=(w/W)/(h/H);wideArena=matchMedia('(min-aspect-ratio: 6/5)').matches;arenaPetScale=wideArena?Math.min(.91,.83/aspectRatio):.91;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const week=$('week');if(week){const rect=view.getBoundingClientRect(),y=wideArena?6:week.getBoundingClientRect().bottom-rect.top+4;game.style.setProperty('--ribbon-top',Math.round(y)+'px');const controls=game.querySelector('.controls'),ribbon=game.querySelector('.ribbon');if(controls)groundY=wideArena?H*.78:Math.min(H*.77,(controls.getBoundingClientRect().top-rect.top-12)/h*H);if(ribbon){const bottom=(ribbon.getBoundingClientRect().bottom-rect.top+8)/h*H;machineScale=wideArena?.78:clamp((groundY-49*aspectFix()-bottom)/(280*aspectFix()),.55,.9)}}}
if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(resizeArena);ro.observe($('game'));for(const el of document.querySelectorAll('#game .controls,#game .ribbon,#week'))ro.observe(el)}
window.addEventListener('resize',resizeArena);
function goldenAura(t,p,front=false){
 if(Date.now()>=goldUntil||reduced()||!R7_READY)return;
 const v=bossVisuals[t],dog=t==='dog',u=(sim+(dog?0:640))/1100,sc=arenaPetScale,hip=r7Joint(t,p,'hip'),chest=r7Joint(t,p,'chest');
 if(!front){g.save();g.translate(p.x,p.y-5);g.scale(1,aspectFix());g.globalAlpha=.30+.06*Math.sin(u);g.strokeStyle=dog?'#b9f6ff':'#ffd391';g.lineWidth=3;g.beginPath();g.ellipse(0,0,55*sc,14*sc,0,0,TAU);g.stroke();g.restore();
  glow(hip[0],hip[1],50*sc,dog?'#68c9ed':'#f6ad57',.18+.05*Math.sin(u));glow(chest[0],chest[1],50*sc,dog?'#5ebeff':'#ed82c8',.20);
 }else{for(let i=0;i<4;i++){const q=(u*.5+i*.23)%1,x=lerp(hip[0],chest[0],i/3)+Math.sin(u*2+i)*9*sc,y=lerp(hip[1],chest[1],i/3)-q*27*aspectFix()*sc;shard(x,y,(2+2*q)*sc,u+i,dog?'#c3f7ff':'#ffdda0',Math.sin(q*Math.PI)*.52)}}
}
function criticalArena(a,dt,ps,front=false){
 if(a?.kind!=='attack'||!a.crit||reduced())return;
 const t=a.team,dog=t==='dog',first=a.hitTimes[0],last=a.hitTimes.at(-1),p=ps[t],target=ps[other(t)],en=ease((dt-500)/500)*(1-ease((dt-a.duration+300)/300));
 if(en<=0)return;
 g.save();
 if(!front){
  g.globalAlpha=en*.31;g.fillStyle=dog?'#163a73':'#5d163d';g.fillRect(0,0,W,H);
  const im=bossArt[t].critical;if(im?.naturalWidth){g.globalAlpha=en*.22;drawImageFit(im,0,0,W,H)}
  r7Image('cinema:'+t+':ring',p.x,p.y-3,180,83,en*.83,(dt/1800)%TAU);
 }else{
  const q=clamp((dt-first)/Math.max(1,last-first+480)),hasHit=a.impacts.length>0;
  if(hasHit&&!a.blocked){const age=sim-a.impacts.at(-1),u=clamp(age/580);r7Image('cinema:'+t+':ring',target.x,target.y-4,160+180*u,100+45*u,en*(1-u)*.85);
   for(let i=0;i<10;i++){let ang=i*TAU/10,rad=45+122*u;shard(target.x+Math.cos(ang)*rad,target.y-20+Math.sin(ang)*rad*.45,4+8*(1-u),ang+u,dog?'#8cf4ff':'#ffb46f',en*(1-u)*.75)}}
  g.globalAlpha=en*.28;let edge=g.createLinearGradient(0,0,W,0);edge.addColorStop(0,dog?'#aef7ff':'#ffc585');edge.addColorStop(.17,'transparent');edge.addColorStop(.83,'transparent');edge.addColorStop(1,dog?'#aef7ff':'#ffc585');g.fillStyle=edge;g.fillRect(0,0,W,H);
 }
 g.restore()
}
function render(){g.setTransform(c.width/W,0,0,c.height/H,0,0);g.fillStyle='#302343';g.fillRect(0,0,W,H);if(!ready)return;let a=action,age=a?.impacts?.length?sim-a.impacts.at(-1):9999,shake=a?.kind==='attack'&&age<130&&!reduced()?Math.sin(age*.067)*(1-age/130)*(a.done===a.hitTimes.length?(a.crit?4:a.s.tier===2?3:1.5):.7):0;g.save();let dt=a?sim-a.t:0,ult=a?.kind==='attack'&&a.s.tier===2,z=ult&&!reduced()?1+.06*ease((dt-650)/600)*(1-ease((dt-(a.hitTimes[0]-300))/420)) : 1;const focus=ult&&z>1?lerp(W/2,anchor[a.team],.55):W/2;g.translate(focus+(R84_READY?shake*.50:0),H*.70+(R84_READY?shake*.18:0));g.scale(z,z);g.translate(-focus,-H*.70);festival(a);let ps={dog:pose('dog',a),cat:pose('cat',a)};const cine=R84_READY&&a?.kind==='attack'&&a.s.tier===2&&!reduced()?r83Phase(a):null;if(cine)r83Backdrop(a,ps,cine);else criticalArena(a,dt,ps);for(let t of ['dog','cat'])goldenAura(t,ps[t]);for(let t of ['dog','cat'])shadow(ps[t].x,ps[t].y+1,ps[t].w,.29);if(a?.kind==='attack'&&['illusion','mirror'].includes(a.s.id)&&!reduced()&&sim-a.t>a.hitTimes[0]-110&&sim-a.t<a.hitTimes.at(-1)+80){let p=ps[a.team];pet(a.team,{...p,x:p.x-dir(a.team)*30},.24);pet(a.team,{...p,x:p.x-dir(a.team)*53},.12)}for(const t of (R84_READY&&a?.kind==='attack'&&a.team==='dog'?['cat','dog']:['dog','cat']))pet(t,ps[t]);for(let t of ['dog','cat'])goldenAura(t,ps[t],true);if(cine){r83Foreground(a,ps,cine);r843WindStrike(a,ps,cine);}else{magicArc(a,ps);spriteFX(a,ps);criticalArena(a,dt,ps,true);}r843ImpactWind(a,ps);if(R7_READY)r7StoredShield(a,ps);if(R84_READY)for(const t of ['dog','cat'])r8Shield(t,ps[t],a);for(let t of ['dog','cat'])if(!R7_READY&&shield[t]>0&&a?.blocked&&t===other(a.team))ellipse(ps[t].x,H*.68,47,60,'#a7ecff',.7,2);particles=particles.filter(p=>sim-p.t<p.life);for(let p of (reduced()?[]:particles.slice(0,12))){let u=(sim-p.t)/p.life,sec=(sim-p.t)/1000,x=p.x+p.vx*sec,y=p.y+p.vy*sec+60*sec*sec;if(p.kind==='shard')shard(x,y,p.sz,p.rot+u*2,p.col,1-u);else line([[x,y],[x-p.vx*.04,y-p.vy*.04]],p.col,p.sz*.45,1-u)}floaters=floaters.filter(f=>sim-f.t<850);for(let f of floaters){if(sim<f.t)continue;let u=(sim-f.t)/850;label(f.txt,f.x,f.y-66*out(u),f.size*(1+.18*Math.exp(-u*12)),f.col,clamp((1-u)*3))}if(a?.kind==='attack'&&combo>1&&a.done>0)label(combo+' HIT',W/2,H*.43,29,a.crit?'#ffe08a':C[a.team],.95);g.restore()}
function loop(t){requestAnimationFrame(loop);if(goldUntil&&Date.now()>=goldUntil){goldUntil=0;$('goldTag').hidden=true;}if(document.hidden){last=t;return}if(!visible&&!action&&!revealUntil){last=t;return}let step=Math.min(50,t-(last||t));last=t;if(freeze>0){freeze-=step;}else sim+=step;if(revealUntil&&sim-revealStart>1830&&$('gachaReveal').hidden){revealCaps();sfx('open');ribbon('KẾT QUẢ GACHA','Viên nang đã mở','Chuẩn bị thi triển!')}if(revealUntil&&sim>=revealUntil){revealUntil=0;$('gachaReveal').hidden=true;next()}update();if(!visible)return;let interval=action||revealUntil?1000/60:1000/30;if(t-lastPaint<interval-2)return;lastPaint=t;render();frames++;if(t-fpsStart>1000){$('fps').textContent=Math.round(frames*1000/(t-fpsStart))+' FPS';fpsStart=t;frames=0}}
for(let b of document.querySelectorAll('[data-n]'))b.onclick=()=>{n=+b.dataset.n;for(let e of document.querySelectorAll('[data-n]'))e.setAttribute('aria-pressed',String(e===b));send('count',{count:n});unlock();if(guideActive&&GUIDE_STEPS[guideIndex]?.id==='count')guideNextStep()};
$('spin').onclick=()=>{unlock();if(!live.logged){const guided=guideActive&&GUIDE_STEPS[guideIndex]?.id==='spin';if(guided){guideWaiting=true;hideGuideUI()}send('panel',{page:'team',guide:guided?'team':null})}else if(liveEnabled&&!liveBusy){liveBusy=true;buttons();send('spin',{count:n})}};
for(const id of audioIds)$(id).onchange=()=>applyAudioPrefs(true);
document.addEventListener('pointerdown',()=>unlock(),{capture:true,passive:true});
document.addEventListener('click',e=>{unlock();if(e.target.closest?.('button')&&!e.target.closest('#spin'))sfx('click')},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&audio){for(const snd of activeSounds)try{snd.stop()}catch{};audio.suspend().catch(()=>{})}else if(audio&&($('sound').checked||$('voice').checked))audio.resume().catch(()=>{})});
window.addEventListener('pagehide',()=>{if(audio)audio.suspend().catch(()=>{})});

const bay=imageFrom(SRC.bay),sheet=imageFrom(SRC.sheet);
const fans=[],layers={}; 
function slice(im,x,y,w,h,mask){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 let ctx=cv.getContext('2d');if(mask){ctx.clip(new Path2D(mask))}
 ctx.drawImage(im,-x,-y);return cv
}
function assemble(){
 layers.town=slice(bay,0,0,1536,283);
 layers.seats=slice(bay,0,301,1536,398);
 layers.floor=slice(sheet,12,604,616,400);
 layers.lid=slice(sheet,1080,0,446,229);
 layers.glass=slice(sheet,1112,232,374,322);
 layers.pedestal=slice(sheet,639,450,424,352,'M0 66 L49 33 L65 24 L181 21 L212 0 L237 21 L357 24 L387 37 L424 67 V352 H0Z');
 layers.head=slice(sheet,1060,560,284,224,'M0 0 H280 V155 L284 212 L216 220 Q216 168 132 212 L111 221 L40 206 L0 181 Z');
 let bounds=[3,213,380,578,754,971,1141,1350,1534]
 for(let i=0;i<8;i++){
 let x=bounds[i],w=bounds[i+1]-x,pet=[1,3,5,7].includes(i),y=pet?785:727,h=1016-y;
 let base=slice(bay,x,y,w,h,i===3?'M0 0H180V250H0Z':null);
 let arms=[],ctx=base.getContext('2d');
 for(let side of [-1,1]){
 let ax=w*(.5+side*(pet?.235:.205)),ay=pet?123:134;
 let arm=slice(base,0,0,w,h),ac=arm.getContext('2d');
 const mask=new Path2D();mask.moveTo(ax,ay+10);mask.lineTo(ax+side*56,ay-18);mask.lineTo(ax+side*63,ay-58);mask.lineTo(ax+side*32,ay-52);mask.lineTo(ax-side*3,ay-10);mask.closePath();
 ac.globalCompositeOperation='destination-in';ac.fill(mask);
 ctx.save();ctx.clip(mask);ctx.clearRect(0,0,w,h);ctx.restore();
 arms.push({arm,ax,ay,side})
 }
 fans.push({base,w,h,arms,pet})
 }
}
function pin(x,y,r=2){return;g.fillStyle='#ffea54';g.strokeStyle='#174568';g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke()}
function fan(i,x,y,h,loud){
 let f=fans[i],s=h/f.h,t=sim*.004+i*5+x*.02,v=reduced()?0:Math.sin(t*(loud?2:1)),hop=Math.max(0,v)*(loud?7:1.8)
 g.save();g.translate(x,y-hop);g.rotate(.035*v);g.scale(s,s);g.translate(-f.w/2,-f.h);g.drawImage(f.base,0,0)
 for(let {arm,ax,ay,side} of f.arms){
 g.save();g.translate(ax,ay);g.rotate(side*(loud?.28:.13)*v);g.drawImage(arm,-ax,-ay);pin(0,0,9);g.restore()}
 pin(f.w/2,f.h-12,8);g.restore()
}
function festival(a){
 let hot=!!revealUntil||a?.impacts.length||['points','gift','voucher'].includes(a?.kind),lvl=7
 g.save();const sceneAspect=wideArena?Math.min(aspectFix(),.83):aspectFix();g.translate(0,groundY-608*sceneAspect);g.scale(1,sceneAspect);
 let sky=g.createLinearGradient(0,190,0,406);sky.addColorStop(0,'#47bbf3');sky.addColorStop(1,'#fffad2');g.fillStyle=sky;g.fillRect(-15,-600,450,1800)
 g.drawImage(layers.town,-44+Math.sin(sim/8600)*6,253,510,117);
 if(lvl>=2)g.drawImage(layers.seats,-30,303,480,143)
 if(lvl>=3)for(let side=0;side<2;side++)for(let j=0;j<4;j++){
 let i=side*4+j,x=16+side*271+j*39;
 fan((i+2)%8,x,397,30,hot);fan(i,x+1,444,j%2===side?52:43,hot)
 }
 if(lvl>=4){
 g.drawImage(layers.floor,-14,443,448,Math.max(291,(H-groundY)/sceneAspect+175));
 for(let [y,h,col] of [[440,14,'#985443'],[440,10,'#f9c464'],[440,4,'#fff4cd'],[451,3,'#bd7554']]){g.fillStyle=col;g.fillRect(-14,y,450,h)}
 for(let i=0;i<11;i++){g.save();g.translate(10+40*i,446);g.rotate(Math.PI/4);g.fillStyle='#905128';g.fillRect(-6,-6,12,12);g.fillStyle='#ffdb75';g.fillRect(-5,-5,10,10);g.fillStyle=i%2?'#28b4c7':'#f47658';g.fillRect(-3,-3,6,6);g.restore()}
 }
 if(lvl>=5){g.save();g.translate(210,559);g.scale(machineScale,machineScale);g.translate(-210,-559);machineDraw(lvl);g.restore()}g.restore()
}
const marbles=[],output=[];let clock=0,spinID=-1,clickTime=0;
function addBall(x,y){
 marbles.push({x,y,vx:0,vy:0,angle:x*.23,col:(marbles.length+1)%3})
}
for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(i*i+j*j<=5)addBall(20*i,20*j);
function physics(active){
 for(let b of marbles){
 let turn=active?.00068:0;
 if(active&&b.y>26&&Math.abs(b.x)<23&&b.vy>0){b.vy=-3.28;b.vx-=.75}
 b.vx=(b.vx-b.y*turn)*(active?.978:.943);b.vy=(b.vy+.063+b.x*turn)*(active?.978:.943);
 b.x+=b.vx;b.y+=b.vy;b.angle+=b.vx*.035
 }
 for(let pass=0;pass<3;pass++)for(let i=0;i<marbles.length;i++){
 let b=marbles[i];
 for(let j=0;j<i;j++){
 let p=marbles[j],dx=b.x-p.x,dy=b.y-p.y,dd=dx*dx+dy*dy;if(dd>=361)continue;
 let d=Math.sqrt(dd)||.01,nx=dx/d,ny=dy/d,sep=(19-d)*.5;
 b.x+=nx*sep;b.y+=ny*sep;p.x-=nx*sep;p.y-=ny*sep;
 let impulse=Math.min(0,(b.vx-p.vx)*nx+(b.vy-p.vy)*ny)*.76;
 b.vx-=impulse*nx;b.vy-=impulse*ny;p.vx+=impulse*nx;p.vy+=impulse*ny;
 if(active&&impulse<-.75&&sim-clickTime>74){clickTime=sim;capsuleClack(2)}
 }
 let d=Math.hypot(b.x,b.y);
 if(d>50){let nx=b.x/d,ny=b.y/d,k=Math.max(0,b.vx*nx+b.vy*ny)*1.62;b.x=50*nx;b.y=50*ny;b.vx-=k*nx;b.vy-=k*ny}
 }
}
function marble(b,x,y,r,split=0){
 g.save();g.translate(x,y);g.rotate(b.angle*(1-split));let im=ballImages[b.col];
 for(let s of [-1,1]){g.save();g.translate(0,s*split*19);g.beginPath();g.rect(-r,s<0?-r:0,2*r,r+.15);g.clip();g.drawImage(im,-r,-r,2*r,2*r);g.restore()}pin(0,0,1.3);g.restore()
}
function machineDraw(lvl){
 let rolling=!!revealUntil,dt=sim-revealStart,mix=rolling&&dt<1060&&!reduced();
 if(rolling&&spinID!==revealStart){output.length=0;spinID=revealStart;for(let b of marbles){b.vx=-b.y*.065;b.vy=b.x*.043-1}}
 clock=Math.max(clock,sim-55);while(clock<sim){physics(mix);clock+=1000/120}
 if(rolling&&output.length<batch.length&&dt>790+output.length*112){
 let b=marbles.reduce((p,b)=>b.y-.55*Math.abs(b.x)>p.y-.55*Math.abs(p.x)?b:p)
 marbles.splice(marbles.indexOf(b),1);output.push({...b,at:dt});sfx('drop',.42)
 }
 if(!rolling&&marbles.length<21)addBall((marbles.length%3-1)*15,-47)
 g.save();g.translate(210,368);
 g.save();g.beginPath();g.arc(0,0,61,0,TAU);g.clip();
 let glass=g.createRadialGradient(0,-8,12,0,0,62);glass.addColorStop(0,'#bbf4fc');glass.addColorStop(1,'#208aa8');g.fillStyle=glass;g.fillRect(-62,-62,124,124);
 g.save();g.rotate(rolling?ease(dt/1280)*TAU*3:0);g.fillStyle='#fff8daab';for(let i=0;i<4;i++){g.rotate(TAU/4);g.fillRect(-4,0,8,54)}g.restore()
 for(let b of marbles)marble(b,b.x,b.y,10.8);
 g.restore();
 if(lvl>=6){
 g.save();g.globalAlpha=.54;g.drawImage(layers.glass,-69,-65,138,134);g.restore();g.drawImage(layers.lid,-67,-89,134,69);
 g.drawImage(layers.pedestal,-75,26,150,125);
 g.save();g.translate(0,66);g.rotate(rolling?ease(dt/1390)*TAU*2:0);
 g.drawImage(layers.pedestal,160,60,104,105,-18.4,-18.6,36.8,37.2);pin(0,0);g.restore()
 }
 if(rolling)output.forEach((b,i)=>{
 let age=dt-b.at,q=ease((age-150)/340),split=ease((age-450)/205);
 if(age<150){if(age<60)marble(b,b.x*(1-age/60),b.y+age*.18,10);return}
 let x=(i-(batch.length-1)/2)*47*q,y=118+55*q-24*Math.sin(Math.PI*q);
 b.angle=age*.009;marble(b,x,y,11+9*q,split)
 if(split>.05){let a=batch[i],key=a.kind==='attack'?(a.s.steal?bossVisuals[a.team].steal.icon:a.team==='dog'?'ice':'fireball'):a.kind;g.drawImage(fxArt[key],x-19*split,y-19*split,38*split,38*split)}
 })
 g.restore()
}
function magicArc(a,ps){
 if(a?.kind!=='attack'||reduced())return;
 let src=ps[a.team],tar=ps[other(a.team)],dog=a.team==='dog',D=dir(a.team),tier=a.s.tier,age=sim-a.t;
 g.save();g.scale(1,aspectFix());g.globalCompositeOperation='lighter';
 let x=src.x+D*39,y=src.y/aspectFix()-src.lift-81,tx=tar.x-D*25,ty=tar.y/aspectFix()-64;
 for(let h of a.hitTimes){
 let u=(age-h+440)/440,drain=a.s.steal;
 if(drain){if(a.blocked)continue;u=(age-h)/520}
 if(u<0||u>1)continue;
 for(let k=0;k<=tier+1;k++){
 let trail=new Path2D(),prev,lead,angle;
 for(let j=0;j<=16;j++){
 let f=clamp(u-(16-j)*.019),p=drain?1-f:f;
 let px=lerp(x,tx,p),py=lerp(y,ty,p)-Math.sin(Math.PI*p)*(33+18*k+14*Math.sin(7*p+k*2+age*.01));
 if(!j)trail.moveTo(px,py);else trail.lineTo(px,py);
 if(prev)angle=Math.atan2(py-prev[1],px-prev[0]);prev=[px,py];lead=prev
 }
 g.globalAlpha=Math.sin(Math.PI*u)**.6;g.strokeStyle=drain?bossVisuals[a.team].steal.trail:dog?'#47bcff':'#ff5478';g.lineCap='round';g.lineWidth=6;g.stroke(trail);g.strokeStyle=drain?bossVisuals[a.team].steal.rim:'#fff6d6';g.lineWidth=1.6;g.stroke(trail);
 g.save();g.translate(...lead);g.rotate(angle);g.drawImage(fxArt[drain?bossVisuals[a.team].steal.orb:dog?'crystal':'fireball'],-16,-12,32,24);g.restore()
 }
 }
 g.restore()
}


const R7_PACK=await loadPack();loadProgress(44,'Đang tải đồ họa Laiky & Mơ…');
// MondoPlay R7 visual runtime: consumes the original R7.2 action clock.
// No changes to next(), impact(), update(), rewards, skill probabilities, or progression.
const R7_IMAGES={},R7_FX_IMAGES={};let R7_READY=false;
const R7_CLIPMAP=Object.fromEntries(R7_PACK.clips.map(c=>[c.id,c]));
const R7_ALIASES={blink:['expr_blink','ready'],dodge:['run_flight','pounce'],return:['step_b','step_a','ready'],run_contact:['land','step_a'],step_b:['step_a'],stomp:['land','angry'],sniff:['crouch'],look_sen:['wink','ready'],sulk:['expr_disappointed','sad'],cast:['howl','swipe'],rise:['land','crouch'],present:['cheer','ready']};
const r7Resolve=(t,p)=>[p,...(R7_ALIASES[p]||[]),'ready'].find(k=>R7_IMAGES[t+'/'+k]);
const r7Clip=(a)=>R7_CLIPMAP[a.team+'-'+a.s.id];
function r7Frame(c,a,dt){
 const hits=c.keys.filter(k=>k.event==='hit').map(k=>k.frame);
 if(!hits.length||!a.hitTimes?.length)return clamp(dt/a.duration)*c.totalFrames;
 // Map the visual beats piecewise to the actual gameplay hit clock, with no extra damage events.
 let m=[[0,0]];
 const target=a.hitTimes;
 if(target.length===1)m.push([target[0],hits[0]]);
 else for(let i=0;i<target.length;i++){
   let q=i*(hits.length-1)/(target.length-1),lo=Math.floor(q),hi=Math.ceil(q);
   m.push([target[i],lerp(hits[lo],hits[hi],q-lo)]);
 }
 m.push([a.duration,c.totalFrames-1]);
 for(let i=1;i<m.length;i++)if(dt<=m[i][0])return lerp(m[i-1][1],m[i][1],clamp((dt-m[i-1][0])/Math.max(1,m[i][0]-m[i-1][0])));
 return c.totalFrames-1;
}
function r7Sample(c,f){
 let i=0;for(let j=1;j<c.keys.length&&c.keys[j].frame<=f;j++)i=j;
 let a=c.keys[i],b=c.keys[i+1]||a,q=a===b?0:ease((f-a.frame)/Math.max(1,b.frame-a.frame));
 return {...a,rootH:[lerp(a.rootH[0],b.rootH[0],q),lerp(a.rootH[1],b.rootH[1],q)]};
}
function r7Visual(t,a){
 if(!a)return{pose:!reduced()&&blinkPhase(t)?'expr_blink':'ready',dx:0,lift:0};
 let dt=sim-a.t,own=a.team===t;
 if(a.kind==='points')return {pose:own&&dt>120&&dt<900?(t==='dog'?(dt<350?'expr_smug':'laugh'):'expr_smug'):'ready',dx:0,lift:own&&t==='dog'&&!reduced()?5*Math.sin(Math.PI*clamp((dt-120)/780)):0};
 if(a.kind==='voucher'||a.kind==='gift')return{pose:dt<260?'expr_surprise':dt<a.duration-450?'present':'expr_smug',dx:0,lift:0};
 if(a.kind==='shield')return{pose:own&&a.value>0&&dt>100&&dt<a.duration-130?(dt<440?'brace':'expr_smug'):'ready',dx:0,lift:0};
 if(a.kind!=='attack')return{pose:'ready',dx:0,lift:0};
 if(!own){
   let first=a.hitTimes[0],last=a.hitTimes.at(-1),age=sim-(a.impacts.at(-1)??-99999);
   if(a.blocked){let q=ease((dt-first+160)/160)*(1-ease((dt-first-180)/230));return{pose:q>.12?'brace':dt>first+240&&dt<first+580?'expr_smug':'ready',dx:-dir(t)*5*q,lift:0};}
   if(age>=0){
     let fin=a.done>=a.hitTimes.length,q=clamp(age/420),back=Math.sin(Math.PI*q)* (a.s.tier===2?17:10);
     let p=age<100?'expr_flinch':age<220?'recoil':age<330?'recoil2':'ready';
     if(a.s.tier===2&&fin)p=age<90?'recoil':age<180?'fall':age<270?'dizzy':age<340?'rise':'ready';
     if(a.s.steal&&fin&&age>190&&age<460)p='expr_disappointed';
     return {pose:p,dx:-dir(t)*back,lift:0};
   }
   return{pose:dt>first-100&&dt<first?'expr_surprise':'ready',dx:0,lift:0};
 }
 const c=r7Clip(a);if(!c)return{pose:'ready',dx:0,lift:0};
 const f=r7Frame(c,a,dt),k=r7Sample(c,f),physical=['dash','claw','thunder','mirror','illusion','firetail'].includes(a.s.id);
 // Maximum root movement is calibrated to the arena's real separation; no nonuniform body scaling.
 const maxTravel=Math.max(20,Math.abs(anchor.dog-anchor.cat)-116);
 let dx=dir(t)*clamp(k.rootH[0]*(physical?maxTravel:85),-12,maxTravel),lift=Math.min(36,Math.max(0,k.rootH[1]*80));
 let p=k.pose;
 if(p==='ready'&&dt>85&&dt<a.hitTimes[0]-250)p='expr_focus';
 if(p==='laugh'||p==='sulk')p='expr_smug';if(a.s.tier===2&&!a.blocked){if(dt>90&&dt<a.hitTimes[0]-440)p='expr_focus';else if(dt>=a.hitTimes[0]-440&&dt<a.hitTimes[0]+100)p='expr_release'}
 if(a.blocked&&dt>a.hitTimes[0]+40){let u=ease((dt-a.hitTimes[0]-40)/Math.max(1,a.duration-a.hitTimes[0]-40));dx*=1-u;lift*=1-u;p=u<.38?'land':u<.78?'expr_disappointed':'ready'}
 if(reduced()){dx*=.58;lift*=.45;}
 return{pose:p,dx,lift,frame:f};
}
const r7PreviousPose=pose,r7PreviousPet=pet;
pose=function(t,a){
 if(!R7_READY)return r7PreviousPose(t,a);
 const v=r7Visual(t,a);return{x:anchor[t]+v.dx,y:groundY,w:(t==='dog'?144:119.52)*arenaPetScale,rot:0,sx:1,sy:1,f:0,lift:v.lift,r7:v.pose};
};
pet=function(t,p,alpha=1){
 if(!R7_READY)return r7PreviousPet(t,p,alpha);
 const key=t+'/'+r7Resolve(t,p.r7||r7Visual(t,action).pose),im=R7_IMAGES[key],a=R7_PACK.frames[key];if(!im||!a)return;
 const sc=(t==='dog'?144:119.52)/508*a.scale*arenaPetScale;
 g.save();g.globalAlpha*=alpha;g.translate(p.x,p.y-p.lift*aspectFix());g.scale(sc,sc*aspectFix());
 g.drawImage(im,-a.anchor[0],-a.anchor[1]);g.restore();
};
function r7Joint(t,p,name){
 const key=t+'/'+r7Resolve(t,p.r7||'ready'),a=R7_PACK.frames[key],sc=(t==='dog'?144:119.52)/508*a.scale*arenaPetScale,j=a.joints?.[name]||[a.anchor[0]+dir(t)*a.width*.2,a.height*.44];
 return[p.x+(j[0]-a.anchor[0])*sc,p.y-(p.lift-(j[1]-a.anchor[1])*sc)*aspectFix()];
}
function r7Image(key,x,y,w,h,alpha=1,rot=0){
 const im=R7_FX_IMAGES[key];if(!im||alpha<.005)return;
 let ratio=Math.min(w/im.width,h/im.height);g.save();g.globalAlpha*=alpha;
 g.translate(x,y);g.scale(1,aspectFix());g.rotate(rot);g.drawImage(im,-im.width*ratio/2,-im.height*ratio/2,im.width*ratio,im.height*ratio);g.restore();
}
// Shield R7 revision: the original transparent artwork is preserved; layer it in
// a calibrated, high-contrast glass membrane in front of the defending boss.
const R7_SHIELD_STYLE={dog:bossVisuals.dog.shield,cat:bossVisuals.cat.shield};
function r7ShieldState(a){
 if(!a)return null;
 const grant=a.kind==='shield'&&a.value>0,blocked=a.kind==='attack'&&a.blocked;
 if(!grant&&!blocked)return null;
 const t=grant?a.team:other(a.team),dt=sim-a.t;
 // Use the existing combat clock. Shield count and actual block stay unchanged.
 const hit=grant?null:a.hitTimes[0],on=grant?30:Math.max(0,hit-240),full=grant?210:Math.max(on+1,hit-55);
 const fade=grant?a.duration-190:Math.min(a.duration-130,hit+330);
 const off=grant?a.duration:Math.min(a.duration,hit+520);
 if(dt<on||dt>=off)return null;
 let stage='hold',alpha=1,progress=1,impact=0;
 if(blocked&&dt>=hit&&dt<hit+215){stage='impact';impact=1-clamp((dt-hit)/215)}
 else if(dt<full){stage='raise';progress=ease((dt-on)/Math.max(1,full-on));alpha=.15+.85*progress;}
 else if(dt>=fade){stage='fade';progress=1-ease((dt-fade)/Math.max(1,off-fade));alpha=progress;}
 return {t,stage,alpha,progress,impact,age:blocked?Math.max(0,dt-hit):0};
}
function r7Shield(a,ps){
 const s=r7ShieldState(a);if(!s)return;
 const {t,stage,alpha,progress,impact}=s,p=ps[t],r=R7_SHIELD_STYLE[t],im=bossArt[t]['shield-'+stage];
 if(!im?.naturalWidth)return;
 const cx=p.x+dir(t)*r.offset*arenaPetScale,cy=p.y-(p.lift+r.ry*.96*arenaPetScale)*aspectFix();
 const size=(t==='dog'?178:166)*arenaPetScale;
 g.save();g.translate(cx,cy);g.scale(1,aspectFix());g.globalAlpha*=alpha;
 // R6.9.3 artwork uses the same 2x2 sheet pivot (313.5,313.5) for all stages.
 if(stage==='raise'){const z=.88+.12*progress;g.scale(z,z)}
 g.drawImage(im,-size/2,-size/2,size,size);g.restore();
}
// When a block is stored but not yet used, add a compact element-colored emblem
// beside the boss's floor marker. The count itself remains in the original HUD.
function r7StoredShield(a,ps){
 const now=r7ShieldState(a);
 for(const t of ['dog','cat']){
  if(shield[t]<=0||now?.t===t)continue;
  const p=ps[t],r=R7_SHIELD_STYLE[t],x=p.x-dir(t)*45,y=p.y+4;
  g.save();g.translate(x,y);g.scale(1,aspectFix());g.globalAlpha=.95;
  g.beginPath();g.moveTo(0,-13);g.lineTo(10,-8);g.lineTo(8,3);g.quadraticCurveTo(5,9,0,12);g.quadraticCurveTo(-5,9,-8,3);g.lineTo(-10,-8);g.closePath();
  g.fillStyle=r.dark;g.fill();g.strokeStyle=r.rim;g.lineWidth=2.4;g.stroke();
  g.beginPath();g.moveTo(-4,-1);g.lineTo(-1,3);g.lineTo(5,-4);g.strokeStyle=r.highlight;g.lineWidth=2;g.lineCap='round';g.stroke();g.restore();
 }
}
function r7Ult(a,ps){
 const t=a.team,dog=t==='dog',dt=sim-a.t,first=a.hitTimes[0],last=a.hitTimes.at(-1),src=ps[t],tar=ps[other(t)],m=r7Joint(t,src,'muzzle'),q=r7Joint(other(t),tar,'chest'),amp=a.crit?1.15:1;
 if(a.blocked){const defender=other(t),r=R7_SHIELD_STYLE[defender];q[0]=tar.x+dir(defender)*((r.offset+r.rx*.8)*arenaPetScale);q[1]=tar.y-(tar.lift+r.ry*.96*arenaPetScale)*aspectFix();}
 const charge=Math.max(150,first-440);
 const fx=(name,x,y,w,h,al,rot=0)=>r7Image('cinema:'+t+':'+name,x,y,w*amp,h*amp,al,rot);
 if(dt<charge){let u=ease(dt/charge);fx('core',m[0],m[1],34+38*u,34+38*u,.9*u);fx('ring',src.x,src.y-4,112,47,.54*u);return}
 if(dt<first){let u=ease((dt-charge)/(first-charge)),x=lerp(m[0],q[0],u),y=lerp(m[1],q[1],u)-Math.sin(Math.PI*u)*(dog?8:30),angle=Math.atan2((q[1]-m[1])/aspectFix(),q[0]-m[0])-(dog?0:Math.PI);
   if(!reduced())line([[m[0],m[1]],[x,y]],dog?'#79dcff':'#ffc276',6,.28*(1-u));
   fx('spirit',x-dir(t)*22,y,112+46*u,95,.93,angle);return}
 if(a.blocked)return;
 let hi=a.impacts.at(-1);if(hi==null)return;
 let age=sim-hi,fin=a.done>=a.hitTimes.length,u=clamp(age/(fin?480:180));
 if(u>=1)return;
 if(fin){fx('ring',tar.x,tar.y-4,104+65*u,54,.72*(1-u));fx('pillar',tar.x+dir(t)*18,tar.y-50*aspectFix(),137+20*u,150,.74*(1-u));
   if(!reduced())for(let i=0;i<5;i++){let a0=i*2.4,dist=15+u*46;r7Image(t+':debris',q[0]+Math.cos(a0)*dist,q[1]+Math.sin(a0)*dist*.5-12*u,23,23,(1-u)*.72,a0+u)}}
 else r7Image(dog?'old:lightning':'old:flameslash',q[0],q[1],80+20*u,82,(1-u)*.75);
}
const r7OldFX=spriteFX,r7OldArc=magicArc;
spriteFX=function(a,ps){
 if(!R7_READY||!a)return r7OldFX(a,ps);
 if(a.kind==='shield'){r7Shield(a,ps);return;}
 if(a.kind==='attack'&&a.s.tier===2){r7Ult(a,ps);if(a.blocked)r7Shield(a,ps);return;}
 if(a.kind==='attack'&&a.blocked){
  if(sim-a.t<a.hitTimes[0]){const defender=other(a.team),p=ps[defender],r=R7_SHIELD_STYLE[defender];r7OldFX(a,{...ps,[defender]:{...p,x:p.x+dir(defender)*((r.offset+r.rx*.8)*arenaPetScale)}});}
  r7Shield(a,ps);return;
 }
 r7OldFX(a,ps);
};
magicArc=function(a,ps){if(R7_READY&&a?.kind==='attack'&&(a.s.tier===2||a.blocked))return;r7OldArc(a,ps);};
// Shield sound is tied to the original block cue, not a second impact.
Object.assign(SRC.sounds,R7_PACK.audio);
const r7OldSfx=sfx;
sfx=function(kind,gain){
 if(kind==='block'&&action){let t=action.kind==='shield'?action.team:other(action.team),k='r7:'+t+':'+(action.kind==='shield'?'raise':'impact');if(soundBank[k])return r7OldSfx(k,gain??.35)}
 return r7OldSfx(kind,gain);
};


// R8.4 approved artwork layer: fail back to deployed R7.2 without changing server results.
const R8_IMAGES={};let R84_READY=false,R85_READY=false,R843_IDLE_READY=false;
const R8_BOUNDS={"dog/ready":[508,478,0,0,508,478],"dog/crouch":[604,436,0,0,604,436],"dog/pounce":[689,415,0,0,689,415],"dog/swipe":[645,473,0,0,645,473],"cat/ready":[495,470,0,0,495,470],"cat/crouch":[594,453,0,0,594,453],"cat/pounce":[674,451,0,0,674,451],"cat/swipe":[600,453,0,0,600,453],"dog/recoil":[603,528,0,0,603,528],"dog/brace":[641,486,0,0,641,486],"dog/fall":[626,419,0,0,626,419],"dog/dizzy":[723,365,0,0,723,365],"cat/recoil":[592,544,0,0,592,544],"cat/fall":[656,420,0,0,656,420],"cat/dizzy":[714,348,0,0,714,348],"dog/laugh":[508,478,0,0,508,478],"dog/wink":[508,478,0,0,508,478],"cat/laugh":[495,470,0,0,495,470],"cat/wink":[495,470,0,0,495,470],"dog/cheer":[469,478,0,0,469,468],"cat/cheer":[443,471,0,0,443,471],"dog/sad":[575,474,0,0,575,474],"cat/sad":[554,477,0,0,554,477],"cat/brace":[532,401,0,0,532,401],"cat/cast":[577,456,0,0,577,456],"cat/angry":[627,470,0,0,627,470],"dog/angry":[601,444,0,0,601,444],"dog/land":[608,523,1,1,606,521],"cat/land":[573,509,0,2,572,508],"dog/cast":[544,506,1,0,544,506],"dog/rise":[643,389,0,1,643,389],"cat/rise":[610,465,0,0,610,465],"dog/new/neutral":[561,552,4,4,557,548],"dog/new/focus":[562,549,4,4,558,545],"dog/new/release":[577,539,4,4,573,535],"dog/new/flinch":[577,521,4,4,573,517],"cat/new/neutral":[541,554,4,4,537,550],"cat/new/focus":[544,553,5,4,540,549],"cat/new/release":[571,553,4,4,567,549],"cat/new/flinch":[565,549,4,4,561,545],"dog/new/blink":[571,546,4,4,567,542],"dog/new/surprise":[571,561,4,4,567,557],"dog/new/smug":[571,545,4,4,567,541],"dog/new/disappointed":[570,512,4,4,566,508],"cat/new/blink":[578,565,4,4,574,561],"cat/new/surprise":[577,575,4,4,573,571],"cat/new/smug":[577,562,4,4,573,558],"cat/new/disappointed":[576,562,4,4,572,558]};
Object.assign(R8_BOUNDS,{"dog/new/ult-prepare":[563,491,0,0,563,491],"dog/new/ult-charge":[537,521,0,0,537,521],"dog/new/ult-release":[584,539,0,0,584,539],"dog/new/ult-recover":[555,548,0,0,555,548],"cat/new/ult-prepare":[569,490,0,0,569,490],"cat/new/ult-charge":[555,524,0,0,555,524],"cat/new/ult-release":[605,549,0,0,605,549],"cat/new/ult-recover":[536,546,0,0,536,546]});
Object.assign(R8_BOUNDS,{"dog/new/idle-0":[554,564,0,0,554,564],"dog/new/idle-1":[554,564,0,0,554,564],"dog/new/idle-2":[554,564,0,0,554,564],"dog/new/idle-3":[554,564,0,0,554,564],"cat/new/idle-0":[535,560,0,0,535,560],"cat/new/idle-1":[535,560,0,0,535,560],"cat/new/idle-2":[535,560,0,0,535,560],"cat/new/idle-3":[535,560,0,0,535,560]});
async function loadR84(){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),18000);
 try{
 let loadedParts=0,decoded=0;const packs=await Promise.all(Array.from({length:40},(_,i)=>fetch(new URL('r84/poses-'+String(i).padStart(2,'0')+'.json',root72),{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('R84 art');return r.json().then(p=>{loadProgress(44+Math.round(++loadedParts/40*28),'Đang tải đồ họa Laiky & Mơ…');return p})})));
 const loaded=await Promise.all(Object.entries(Object.assign({},...packs)).map(async ([key,url])=>{const im=new Image();im.src=url;await im.decode();loadProgress(72+Math.round(++decoded/56*17),'Đang dựng hình hai boss…');return [key,im]}));
 Object.assign(R8_IMAGES,Object.fromEntries(loaded));R84_READY=true;document.documentElement.dataset.bossArt='r84';
 const extraController=new AbortController(),extraTimer=setTimeout(()=>extraController.abort(),8000);
 async function loadOptional(keys){const packs=await Promise.all(keys.map(k=>fetch(new URL('r84/'+k+'.json',root72),{signal:extraController.signal}).then(r=>{if(!r.ok)throw Error('Optional art');return r.json()})));const frames=await Promise.all(Object.entries(Object.assign({},...packs)).map(async ([key,url])=>{const im=new Image();im.src=url;await im.decode();return [key,im]}));if(frames.length!==keys.length)throw Error('Incomplete art');Object.assign(R8_IMAGES,Object.fromEntries(frames));return true;}
 loadProgress(90,'Đang tải chuyển động và tuyệt chiêu…');
 try{
  const [ultimate,idle]=await Promise.allSettled([
   loadOptional(['dog','cat'].flatMap(t=>['prepare','charge','release','recover'].map(k=>'ult-'+t+'-'+k))),
   loadOptional(['dog','cat'].flatMap(t=>[0,1,2,3].map(k=>'idle-'+t+'-'+k)))
  ]);
  R85_READY=ultimate.status==='fulfilled';R843_IDLE_READY=idle.status==='fulfilled';
  document.documentElement.dataset.bossArt=R85_READY&&R843_IDLE_READY?'r843':R85_READY?'r842':'r84';
  loadProgress(94,'Đã dựng chuyển động hai boss');
 }finally{clearTimeout(extraTimer)}

 }catch(e){console.warn('R84 art fallback',e);document.documentElement.dataset.bossArt='r72'}finally{clearTimeout(timer)}
}
const R82_MELEE={
 'dog/dash':{strike:'pounce',wind:210,launch:145,hop:14,gap:7,retreat:220},
 'dog/claw':{strike:'swipe',wind:230,launch:180,hop:4,gap:8,retreat:245},
 'cat/claw':{strike:'swipe',wind:190,launch:140,hop:5,gap:8,retreat:220},
 'cat/mirror':{strike:'swipe',wind:185,launch:150,hop:7,gap:13,retreat:240},
 'cat/illusion':{strike:'swipe',wind:230,launch:155,hop:9,gap:12,retreat:250},
 'cat/firetail':{strike:'swipe',wind:220,launch:175,hop:2,gap:10,retreat:265}
};
// Ground pivot and striking extremity are measured against each original pose; no mesh deformation.
const R82_MARKS={
 dog:{'new/neutral':[.54,.99,.89,.39],'new/focus':[.54,.99,.90,.39],'new/release':[.53,.99,.90,.39],'new/flinch':[.54,.99,.90,.39],'new/blink':[.54,.99,.89,.39],'new/smug':[.54,.99,.89,.39],'new/surprise':[.54,.99,.89,.39],'new/disappointed':[.54,.99,.89,.39],crouch:[.51,.99,.88,.71],pounce:[.46,.99,.96,.64],swipe:[.40,.99,.96,.39],land:[.47,.99,.90,.72],recoil:[.49,.99,.89,.60],brace:[.49,.99,.88,.69],cast:[.53,.99,.92,.30],cheer:[.52,.99,.89,.40],ready:[.54,.99,.89,.39]},
 cat:{'new/neutral':[.52,.99,.12,.42],'new/focus':[.52,.99,.12,.42],'new/release':[.52,.99,.11,.42],'new/flinch':[.52,.99,.12,.42],'new/blink':[.52,.99,.12,.42],'new/smug':[.52,.99,.12,.42],'new/surprise':[.52,.99,.12,.42],'new/disappointed':[.52,.99,.12,.42],crouch:[.51,.99,.09,.73],pounce:[.54,.99,.04,.54],swipe:[.59,.99,.05,.40],land:[.49,.99,.12,.69],recoil:[.53,.99,.11,.58],brace:[.51,.99,.12,.72],cast:[.51,.99,.11,.69],cheer:[.52,.99,.12,.42],ready:[.52,.99,.12,.42]}
};
Object.assign(R82_MARKS.dog,{"new/ult-prepare":[0.53,0.99,0.87,0.61],"new/ult-charge":[0.52,0.99,0.89,0.23],"new/ult-release":[0.53,0.99,0.87,0.48],"new/ult-recover":[0.54,0.99,0.9,0.36]});
Object.assign(R82_MARKS.cat,{"new/ult-prepare":[0.52,0.99,0.14,0.68],"new/ult-charge":[0.53,0.99,0.13,0.43],"new/ult-release":[0.52,0.99,0.13,0.6],"new/ult-recover":[0.52,0.99,0.13,0.39]});
Object.assign(R82_MARKS.dog,{"new/idle-0":[0.54,0.982,0.918,0.314],"new/idle-1":[0.54,0.982,0.918,0.285],"new/idle-2":[0.54,0.982,0.918,0.315],"new/idle-3":[0.54,0.982,0.918,0.305]});
Object.assign(R82_MARKS.cat,{"new/idle-0":[0.52,0.985,0.14,0.343],"new/idle-1":[0.52,0.985,0.15,0.313],"new/idle-2":[0.52,0.985,0.14,0.351],"new/idle-3":[0.52,0.985,0.14,0.347]});
const R82_IDLE={dog:0,cat:1940};
function r82Idle(t,clock){
 if(R843_IDLE_READY){
   if(reduced())return 'new/idle-0';
   const cycle=(clock+R82_IDLE[t])%6300;
   // Breathing and a natural short blink: different rhythm for the two bosses.
   if(cycle<820)return 'new/idle-0';
   if(cycle<1640)return 'new/idle-1';
   if(cycle<2330)return 'new/idle-0';
   if(cycle<2520)return 'new/idle-2';
   if(cycle<3350)return 'new/idle-3';
   if(cycle<4050)return 'new/idle-0';
   if(cycle<4860)return 'new/idle-1';
   if(cycle<5670)return 'new/idle-3';
   return 'new/idle-0';
 }
 if(reduced())return 'new/neutral';
 const cycle=(clock+R82_IDLE[t])%7900;
 if((cycle>=2660&&cycle<2780)||(cycle>=6500&&cycle<6620))return 'new/blink';
 if(cycle>=6840&&cycle<7460)return t==='dog'?'wink':'new/smug';
 return 'new/neutral';
}
function r82Contact(t,profile,w){
 const strike=r81Metrics(t,profile.strike,{w});
 const foe=other(t),target=r81Metrics(foe,'new/neutral',{w:(foe==='dog'?144:119.52)*arenaPetScale});
 const K=dir(t),attackExtent=(strike.hitX-strike.pivotX)*strike.w*K;
 const targetExtent=(target.hitX-target.pivotX)*target.w*(-K);
 return Math.max(28,Math.min(110*arenaPetScale,Math.abs(anchor[foe]-anchor[t])-attackExtent-targetExtent-profile.gap));
}
function r84Pose(t,a){
 const K=dir(t),w=(t==='dog'?144:119.52)*arenaPetScale,y=groundY,home=anchor[t];
 const base={x:home,y,w,rot:0,sx:1,sy:1,f:0,lift:0,phase:0,key:r82Idle(t,sim),breath:R843_IDLE_READY&&!reduced()?(.004+.007*Math.sin((sim+R82_IDLE[t])*Math.PI*2/3200)):0};
 if(!a||revealUntil)return base;
 const dt=clamp(sim-a.t,0,a.duration),own=t===a.team,finish=a.duration;
 const p={...base,phase:clamp(dt/finish)};
 if(a.kind==='gift'||a.kind==='voucher'){
   const offset=own?0:105,q=dt-offset;
   p.key=q<0?'new/neutral':q<165?'new/surprise':dt>finish-180?'new/neutral':q<350?'crouch':q<620?'cheer':q<1050?'land':own?'laugh':'new/smug';
   if(!reduced()&&q>165&&q<620)p.lift=(own?6:3)*Math.sin(Math.PI*clamp((q-165)/455));
   return p;
 }
 if(a.kind==='shield'){
   if(own&&a.value>0)p.key=dt<110?'new/focus':dt<240?'crouch':dt<finish-150?'brace':'rise';
   return p;
 }
 if(a.kind==='points'){if(own&&dt>180&&dt<finish-130)p.key=dt<340?'cheer':dt<850?(t==='dog'?'laugh':'new/smug'):'wink';return p;}
 if(a.kind!=='attack')return p;
 const first=a.hitTimes[0],end=a.hitTimes.at(-1);
 let prev,nextHit;
 for(const h of a.hitTimes){if(dt>=h)prev=h;else{nextHit=h;break}}
 const multi=a.hitTimes.length>1,heavy=a.s.tier===2||a.crit;
 if(!own){
   if(a.blocked){if(dt>=first-180&&dt<end+350)p.key=R85_READY?'new/ult-prepare':'brace';return p;}
   if(prev===undefined){if(dt>=first-180)p.key='new/focus';return p;}
   const age=dt-prev,after=dt-end,tail=heavy?650:300;
   // Maintain the defensive posture throughout a combo. No repeated neutral/flinch/recoil
   // cuts between the hits; a weighted, continuous impulse carries through each hit.
   if(dt<first+100)p.key='new/flinch';
   else if(dt<end+160)p.key='recoil';
   else if(heavy&&after<340)p.key='land';
   else if(heavy&&after<510)p.key='new/disappointed';
   else if(after<tail)p.key='new/focus';
   else p.key='new/neutral';
   let impulse=0;
   for(const h of a.hitTimes){const age=dt-h;if(age>=0&&age<tail){const q=age/tail;impulse+=Math.sin(Math.PI*q)**1.15*(h===end&&heavy?15:heavy?9:6);}}
   p.x=home-K*Math.min(heavy?19:11,impulse);
   return p;
 }
 const m=R82_MELEE[t+'/'+a.s.id];
 // Different attack stages, never alternate mouth/eyes per individual damage tick.
 if(R85_READY&&(a.s.tier===2||!m)){
   const ult=a.s.tier===2,launch=first-(ult?300:180),holdEnd=Math.min(end+160,first+(ult?420:260));
   if(dt<(ult?180:75))p.key='new/focus';
   else if(dt<(ult?Math.min(1100,launch-650):launch-100))p.key='new/ult-prepare';
   else if(dt<launch)p.key='new/ult-charge';
   else if(dt<holdEnd)p.key='new/ult-release';
   else if(dt<end+150)p.key='new/ult-prepare';
   else if(dt<finish-100)p.key='new/ult-recover';
   else p.key='new/neutral';
   // Anticipation and release shift the weighted root smoothly, not the artwork.
   const wind=ult?6:3,thrust=ult?8:4;
   if(dt<launch)p.x=home-K*wind*ease((dt-(ult?200:90))/Math.max(1,launch-(ult?200:90)));
   else if(dt<first+200)p.x=home+K*lerp(-wind,thrust,ease((dt-launch)/(first+90-launch)));
   else p.x=home+K*thrust*(1-ease((dt-first-200)/Math.max(1,finish-first-200)));
   return p;
 }
 if(!m){
   if(dt<110)p.key='new/focus';
   else if(dt<first-130)p.key='cast';
   else if(dt<first+180)p.key='new/release';
   else if(dt<end+150)p.key='new/focus';
   else if(dt<finish-100)p.key='land';
   else p.key='new/neutral';
   return p;
 }
 const launch=first-m.launch,windStart=Math.max(80,launch-m.wind),returnStart=Math.min(finish-125,end+110),returnEnd=finish-70;
 const reach=r82Contact(t,m,w)*(a.blocked?.76:1),anticipation=5;
 if(dt<windStart){p.key=a.s.tier===2&&dt>=650?'crouch':'new/focus';return p;}
 if(dt<launch){
   p.key='crouch';p.x=home-K*anticipation*ease((dt-windStart)/(launch-windStart));return p;
 }
 if(dt<first){
   const q=clamp((dt-launch)/m.launch);
   p.key=q<.22?'crouch':'pounce';
   p.x=home+K*lerp(-anticipation,reach,ease(q));p.lift=reduced()?0:m.hop*Math.sin(Math.PI*q);
   return p;
 }
 if(dt<returnStart){
   const age=dt-(prev??first),until=nextHit===undefined?Infinity:nextHit-dt;
   p.key=dt<end+75?m.strike:'land';
   const pulse=nextHit!==undefined?Math.sin(Math.PI*clamp(age/(nextHit-(prev??first)))):0;
   p.x=home+K*(reach-3*pulse);p.lift=reduced()?0:m.hop*.22*pulse;
   return p;
 }
 if(dt<returnEnd){
   const q=clamp((dt-returnStart)/(returnEnd-returnStart));
   p.key=q<.62?'land':'new/focus';p.x=home+K*reach*(1-ease(q));
   return p;
 }
 p.key='new/neutral';return p;
}

function r8Pose(t,p){return p.key||'new/neutral'}
function r81Metrics(t,key,p){
 const b=R8_BOUNDS[t+'/'+key]||R8_BOUNDS[t+'/new/neutral'],base=R8_BOUNDS[t+'/ready'],neutral=R8_BOUNDS[t+'/new/neutral'];
 const oldScale=p.w/(base[4]-base[2]),scale=key.startsWith('new/')?oldScale*(base[5]-base[3])/(neutral[5]-neutral[3]):oldScale;
 const [pivotX,pivotY,hitX,hitY]=R82_MARKS[t][key]||R82_MARKS[t]['new/neutral'];
 return {b,w:(b[4]-b[2])*scale,h:(b[5]-b[3])*scale,pivotX,pivotY,hitX,hitY};
}
function r84Pet(t,p,alpha=1){
 const key=r8Pose(t,p),im=R8_IMAGES[t+'/'+key]||R8_IMAGES[t+'/new/neutral'];if(!im)return;
 const {b,w,h,pivotX,pivotY}=r81Metrics(t,key,p);
 g.save();g.globalAlpha=alpha;g.translate(p.x,p.y-p.lift);g.scale(1,aspectFix()*(key.startsWith('new/idle-')?1+(p.breath||0):1));g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 // Original hand-drawn key pose remains the texture. A bounded skeletal skin provides
 // breathing, head follow-through and delayed tail motion; low-FX mode draws the untouched pose.
 let rf=null;if(!reduced()&&typeof hybridFrame==='function'){try{rf=hybridFrame(t,key,im,b,sim,p.phase||0)}catch{}}
 if(rf){const px=rf.padX*w,py=rf.padY*h;g.drawImage(rf.canvas,-w*pivotX-px,-h*pivotY-py,w+2*px,h+2*py)}
 else g.drawImage(im,b[2],b[3],b[4]-b[2],b[5]-b[3],-w*pivotX,-h*pivotY,w,h);g.restore();
}
function r82HitPoint(t,p){
 const m=r81Metrics(t,r8Pose(t,p),p),fix=aspectFix();
 let hx=m.hitX,hy=m.hitY;if(!reduced()&&typeof skinnedPoint==='function'){[hx,hy]=skinnedPoint(t,hx,hy,boneState(t,r8Pose(t,p),sim,p.phase||0),r8Pose(t,p));}
 return{x:p.x+(hx-m.pivotX)*m.w,y:p.y-p.lift+(hy-m.pivotY)*m.h*fix};
}
function r82TargetPoint(t,p){const m=r81Metrics(t,r8Pose(t,p),p);return{x:p.x+dir(t)*m.w*.22,y:p.y-p.lift-m.h*.48*aspectFix()}}

function r83Phase(a,clock=sim){
 const dt=clamp(clock-a.t,0,a.duration),first=a.hitTimes[0],end=a.hitTimes.at(-1),launch=first-300;
 const name=dt<100?'intro':dt<650?'cutin':dt<launch?'charge':dt<first?'release':dt<=end+165?'impact':'recover';
 const envelope=ease(dt/240)*(1-ease((dt-end-155)/Math.max(1,a.duration-end-155)));
 return {dt,first,end,launch,name,envelope};
}
function r83Ring(x,y,rx,ry,col,a,width=1.5){
 if(a<=0)return;g.save();g.translate(x,y);g.scale(1,aspectFix());g.globalAlpha=clamp(a);g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.stroke();g.restore();
}
function r83Streak(x,y,len,angle,col,alpha,width=1.5){
 if(alpha<=0)return;g.save();g.translate(x,y);g.scale(1,aspectFix());g.rotate(angle);g.globalAlpha=clamp(alpha);const gr=g.createLinearGradient(-len,0,0,0);gr.addColorStop(0,'transparent');gr.addColorStop(.7,col);gr.addColorStop(1,'#fff9ea');g.strokeStyle=gr;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(-len,0);g.lineTo(0,0);g.stroke();g.restore();
}
function r83Crystal(x,y,size,angle,alpha){
 g.save();g.translate(x,y);g.scale(1,aspectFix());g.rotate(angle);g.globalAlpha=clamp(alpha);
 const gr=g.createLinearGradient(-size*.4,-size,size*.4,size);gr.addColorStop(0,'#f3ffff');gr.addColorStop(.38,'#8ce9ff');gr.addColorStop(1,'#347cdb');g.fillStyle=gr;g.strokeStyle='#e0faff';g.lineWidth=.8;
 g.beginPath();g.moveTo(0,-size);g.lineTo(size*.36,-size*.22);g.lineTo(size*.23,size*.55);g.lineTo(0,size*.85);g.lineTo(-size*.35,size*.05);g.closePath();g.fill();g.stroke();g.restore();
}
function r83Ember(x,y,size,angle,alpha){r83Streak(x,y,size*4,angle,'#ff8749',alpha,size*.85);glow(x,y,size*2,'#ffbb62',alpha*.36)}
function r83Backdrop(a,ps,ph){
 const dog=a.team==='dog',col=dog?'#4d93dc':'#e45858',dark=dog?'#142844':'#3d162b',src=ps[a.team],tar=ps[other(a.team)],env=ph.envelope;
 // Gradients fade softly instead of placing a flat color rectangle over the scene.
 g.save();g.globalAlpha=env*.74;let gr=g.createLinearGradient(0,H*.31,0,H*.88);gr.addColorStop(0,'transparent');gr.addColorStop(.22,dark);gr.addColorStop(.75,dark);gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(0,H*.31,W,H*.57);g.restore();
 g.save();g.globalAlpha=env*.46;let aura=g.createRadialGradient(src.x,src.y-25,6,src.x,src.y-25,160);aura.addColorStop(0,col);aura.addColorStop(.35,col+'99');aura.addColorStop(1,'transparent');g.fillStyle=aura;g.fillRect(0,H*.37,W,H*.55);g.restore();
 const charge=clamp((ph.dt-500)/Math.max(1,ph.launch-500)),fade=1-ease((ph.dt-ph.end)/Math.max(1,a.duration-ph.end)),q=ph.dt/1000;
 if(ph.dt>=500){
  // Elemental ground motes, always behind the two characters.
  for(let j=0;j<9;j++){const phase=(q*.25+j*.137)%1,ang=j*TAU/9+q*(dog?.34:-.48),rad=34+phase*78;const x=src.x+Math.cos(ang)*rad,y=src.y-2+Math.sin(ang)*rad*.18*aspectFix();
   if(dog)r83Crystal(x,y-14*phase,5+5*phase,ang,env*charge*fade*.64);
   else r83Ember(x,y-18*phase,3+phase*2,ang+Math.PI/2,env*charge*fade*.70);
  }
  for(let i=0;i<3;i++)r83Ring(src.x,src.y-2,35+13*i+26*charge,6+3*i,dog?'#9beaff':'#ff9a64',env*charge*fade*(.48-i*.14),1.5);
 }
 if(ph.dt>=ph.first&&!a.blocked){let k=ease((ph.dt-ph.first)/330),outAlpha=env*fade*k;for(let j=0;j<7;j++){let x=tar.x+(j-3)*20,y=tar.y+2+((j%2)*4);
  if(dog)r83Crystal(x,y-7,10+(j%3)*6,(j-3)*.13,outAlpha*.8);
  else r83Ring(x,y,15,5,'#ff8648',outAlpha*.4,2);
 }}
}
function r83Cutin(a,ph){
 if(ph.dt<100||ph.dt>650)return;
 const fade=ease((ph.dt-100)/145)*(1-ease((ph.dt-520)/130));if(fade<=0)return;
 const dog=a.team==='dog',key=a.team+'/new/focus',im=R8_IMAGES[key];if(!im)return;
 const x=22,y=H*.385,w=W-44,h=H*.194,D=dir(a.team);
 g.save();g.globalAlpha=fade;g.beginPath();g.moveTo(x+13,y);g.lineTo(x+w,y);g.lineTo(x+w-13,y+h);g.lineTo(x,y+h);g.closePath();g.clip();
 let gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,dog?'#142b4a':'#541a3c');gr.addColorStop(.52,dog?'#316fa0':'#ac383f');gr.addColorStop(1,dog?'#193957':'#6d2240');g.fillStyle=gr;g.fillRect(x,y,w,h);
 for(let j=0;j<12;j++){const sy=y+(j+.5)*h/12;line([[x,sy],[x+w,sy-11]],dog?'#b9f2ff':'#ffd49a',.6,fade*.27)}
 // Focus on face, crop the original full body pose; no stretched head or separate art.
 const bx=dog?im.width*.43:im.width*.02,by=dog?im.height*.01:im.height*.02,bw=im.width*.55,bh=im.height*.56;
 const dw=165,dh=dw*bh/bw*aspectFix(),px=dog?x+12:x+w-177,py=y+(h-dh)*.48;
 g.drawImage(im,bx,by,bw,bh,px,py,dw,dh);
 const tx=dog?x+w*.71:x+w*.29;
 label(nm(a.team).toUpperCase()+' · '+(a.crit?'CHÍ MẠNG':'TUYỆT CHIÊU'),tx,y+h*.30,13,a.crit?'#ffe8a3':dog?'#c2fbff':'#ffd9a8',fade);
 const title=a.s.name.toUpperCase(),words=title.split(' '),mid=Math.ceil(words.length/2);label(words.slice(0,mid).join(' '),tx,y+h*.56,Math.min(17,180/(Math.max(8,words.slice(0,mid).join(' ').length)*.55)),'#fff3df',fade);label(words.slice(mid).join(' '),tx,y+h*.81,Math.min(17,180/(Math.max(8,words.slice(mid).join(' ').length)*.55)),'#fff3df',fade);
 g.restore();g.save();g.globalAlpha=fade*.9;g.strokeStyle=a.crit?'#ffe7a4':dog?'#8ae4ff':'#f9a967';g.lineWidth=2;g.beginPath();g.moveTo(x+13,y);g.lineTo(x+w,y);g.lineTo(x+w-13,y+h);g.lineTo(x,y+h);g.closePath();g.stroke();g.restore();
}
function r83Bolt(x,y,seed,alpha,final){
 g.save();g.translate(x,y);g.scale(1,aspectFix());let pts=[];for(let i=0;i<=8;i++){let px=i===8?0:Math.sin(seed*1.7+i*2.53)*17;pts.push([px,-130+i*16.25])}
 line(pts,'#3b79ff',final?15:10,alpha*.34);line(pts,'#7ceaff',final?7:4,alpha*.75);line(pts,'#ecffff',final?3:1.8,alpha);g.restore();
}
// Tapered aerodynamic energy ribbons. Core, colored body, and transparent trailing edge.
function r843Ribbon(points,width,colors,alpha){
 if(alpha<=.01||points.length<2)return;
 g.save();g.globalAlpha=clamp(alpha);const p0=points[0],p1=points.at(-1),gr=g.createLinearGradient(p0[0],p0[1],p1[0],p1[1]);gr.addColorStop(0,'transparent');gr.addColorStop(.38,colors[0]);gr.addColorStop(.85,colors[1]);gr.addColorStop(1,colors[2]);
 const left=[],right=[];for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ww=width*Math.sin(Math.PI*(i/(points.length-1))*.96)**.85;left.push([p[0]-dy/l*ww,p[1]+dx/l*ww]);right.push([p[0]+dy/l*ww,p[1]-dx/l*ww]);}
 g.beginPath();g.moveTo(...left[0]);for(const p of left.slice(1))g.lineTo(...p);for(const p of right.reverse())g.lineTo(...p);g.closePath();g.fillStyle=gr;g.fill();g.restore();
}
function r843Vortex(x,y,rise,r,spin,team,alpha,wide=false){
 const dog=team==='dog',cols=dog?['#357ede','#8beaff','#f2ffff']:['#bc3066','#ff9344','#fff0a0'];
 for(let j=0;j<(wide?5:3);j++){const pts=[];for(let i=0;i<=22;i++){const q=i/22,ang=spin+j*1.55+q*(dog?5.2:-4.8),rad=r*(.42+.58*q);pts.push([x+Math.cos(ang)*rad,y-rise*q+Math.sin(ang)*rad*.14*aspectFix()]);}r843Ribbon(pts,wide?5.7:3.2,cols,alpha*(.78-j*.09))}
}
function r843WindStrike(a,ps,ph){
 const t=a.team,dog=t==='dog',from=r82HitPoint(t,ps[t]),to=r82TargetPoint(other(t),ps[other(t)]),d=dir(t),color=dog?['#2689d7','#9defff','#ffffff']:['#a92f68','#ff8d38','#fff1b3'];
 if(ph.name==='charge'){const q=clamp((ph.dt-650)/(ph.launch-650));r843Vortex(from.x,from.y+8,26+q*30,16+q*28,ph.dt*.006,t,ph.envelope*q*.86)}
 if(ph.name==='release'){
  const u=clamp((ph.dt-ph.launch)/300);
  for(let j=0;j<5;j++){let points=[];for(let i=0;i<=16;i++){const q=Math.max(0,u-(1-i/16)*(.38+j*.025)),wave=Math.sin(q*Math.PI*2+j*1.4)*(8+j*3);points.push([lerp(from.x,to.x,ease(q)),lerp(from.y,to.y,ease(q))+wave*aspectFix()]);}r843Ribbon(points,(dog?6:8)*(1-j*.12),color,ph.envelope*.92)}
 }
 // The blizzard builds an ice cyclone; fire curls around its victim in a different spiral.
 if(ph.dt>=ph.first&&!a.blocked&&ph.dt<ph.end+520){const q=clamp((ph.dt-ph.first)/240),fade=1-ease((ph.dt-ph.end)/520);
  r843Vortex(to.x,ps[other(t)].y-5,92*q,45+18*q,ph.dt*(dog?.009:-.009),t,q*fade*.92,true);
 }
}
function r843ImpactWind(a,ps){
 if(!a||a.kind!=='attack'||reduced())return;const t=a.team,dog=t==='dog',mat=typeof skillMaterial==='function'?skillMaterial(a.s.id):(dog?'ice':'fire'),d=dir(t),tar=ps[other(t)],aim=r82TargetPoint(other(t),tar);
 const colors=({ice:['#3f8cdd','#99e9ff','#ffffff'],electric:['#6755eb','#7ae6ff','#ffffff'],fire:['#b62d31','#ff974d','#fff4c3'],shadow:['#522a91','#c46bd5','#ffe3f8'],paw:dog?['#78a8d7','#bee8ff','#ffffff']:['#a85269','#ffbd91','#fff2db'],body:dog?['#78a8d7','#bee8ff','#ffffff']:['#a85269','#ffbd91','#fff2db']})[mat];
 for(let i=0;i<a.impacts.length;i++){const age=sim-a.impacts[i],final=i===a.hitTimes.length-1&&a.s.tier===2,q=age/(final?540:250);if(q<0||q>=1)continue;
  const p=a.contactPoints?.[i]||aim,x=p.x,y=p.y,fade=(1-q)**1.6;
  if(a.blocked){r83Ring(x,y,25+q*32,16+q*20,'#d7f7ff',fade*.8,2);continue}
  const count=final?6:3;for(let j=0;j<count;j++){const angle=(j-(count-1)/2)*.50+(d===1?0:Math.PI),pts=[];for(let k=0;k<=14;k++){const v=k/14,dist=(10+q*(final?105:48))*v;pts.push([x+Math.cos(angle+v*.38*(dog?1:-1))*dist,y+Math.sin(angle+v*.38*(dog?1:-1))*dist*aspectFix()]);}r843Ribbon(pts,(final?8:3.5)*(1-q*.55),colors,fade*.92);}
  if(final){r83Ring(tar.x,tar.y,22+q*118,5+q*20,colors[1],fade*.83,4);r83Ring(tar.x,tar.y,12+q*88,4+q*15,colors[2],fade*.58,1.8);if(dog){for(let j=0;j<8;j++){const angle=(j-3.5)*.19;const r=28+q*64;r83Crystal(x+Math.sin(angle)*r*1.4,tar.y-r*.47*aspectFix(),18*(1-q*.35),angle,fade*.96)}}else{for(let j=0;j<5;j++)fxDraw('firepillar',tar.x+(j-2)*18,tar.y-20*aspectFix(),105+30*Math.sin(j*.9),q,(j-2)*.10);}}
 }
}
function r83Foreground(a,ps,ph){
 const t=a.team,dog=t==='dog',src=ps[t],tar=ps[other(t)],origin=r82HitPoint(t,src),aim=r82TargetPoint(other(t),tar),col=dog?'#77dfff':'#ff8c52',env=ph.envelope;
 if(ph.name==='charge'||ph.name==='release'){
  const ch=clamp((ph.dt-650)/Math.max(1,ph.launch-650)),u=clamp((ph.dt-ph.launch)/300),r=dog?17+ch*24:20+ch*20;
  const x=ph.name==='release'?lerp(origin.x,aim.x,ease(u)):origin.x,y=ph.name==='release'?lerp(origin.y,aim.y,ease(u))-14*Math.sin(Math.PI*u)*aspectFix():origin.y;
  glow(x,y,r, col,env*.76);fxDraw(dog?'ice':'fireball',x,y,62+ch*25,ph.name==='release'?u:(ph.dt%550)/550,0,!dog);
  for(let i=0;i<6;i++){const angle=i*TAU/6+ph.dt*.005*(dog?1:-1),span=ph.name==='release'?12+u*18:32*(1-ch*.4);let px=x+Math.cos(angle)*span,py=y+Math.sin(angle)*span*aspectFix();
   if(dog)r83Crystal(px,py,5+ch*3,angle+Math.PI/2,env*.78);
   else r83Ember(px,py,3.5,angle+Math.PI/2,env*.83);
  }
  if(ph.name==='release')for(let i=0;i<4;i++){let q=clamp(u-.12*i);r83Streak(lerp(origin.x,aim.x,ease(q)),lerp(origin.y,aim.y,ease(q)),32,dir(t)>0?0:Math.PI,col,env*(1-i*.19),4-i*.5)}
 }
 // Each individual hit has its own brief local FX, synchronized to the actual impact and target coordinate.
 for(let i=0;i<a.impacts.length;i++){
   const age=sim-a.impacts[i],final=i===a.hitTimes.length-1,duration=final?520:290,q=age/duration,point=a.contactPoints?.[i]||aim;
   if(q<0||q>=1)continue;const fade=(1-q)**1.3,x=point.x,y=point.y;
   if(a.blocked){r83Ring(x,y,26+q*23,27+q*25,'#d4faff',fade*.75,2.8);continue;}
   glow(x,y,(final?54:30)+q*20,col,fade*.56);
   if(dog){
     if(age<125)r83Bolt(x,y,(Number(a.id)||1)*3+i,fade,final);
     fxDraw('iceult',x,y,final?158:104,q);
     for(let j=0;j<7;j++){let ang=j*TAU/7+i*.47,r=15+q*(final?67:43);r83Crystal(x+Math.cos(ang)*r,y+Math.sin(ang)*r*aspectFix(),(final?13:7)*(1-q*.4),ang,fade*.85)}
   } else {
     fxDraw('fireult',x,y,final?162:104,q);if(final){fxDraw('firepillar',tar.x-17,tar.y-32,136,q);fxDraw('firepillar',tar.x+20,tar.y-22,112,clamp(q*1.15));}else if(age<145){fxDraw('flameslash',x,y,90,q,-.36+i*.20,true);}
     for(let j=0;j<7;j++){let ang=j*TAU/7+i*.53,r=15+q*(final?72:44);r83Streak(x+Math.cos(ang)*r,y+Math.sin(ang)*r*aspectFix(),20+q*18,ang,'#ffb269',fade*.86,final?4:2);if(j%2===0)r83Ember(x+Math.cos(ang)*r,y+Math.sin(ang)*r*aspectFix(),3.2,ang,fade)}
   }
   if(final){r83Ring(tar.x,tar.y-2,13+q*92,4+q*22,a.crit?'#ffe29a':col,fade*.90,3);r83Ring(tar.x,tar.y-2,11+q*70,3+q*17,'#fff5da',fade*.65,1.3);if(a.crit)fxDraw('critical',x,y-12,155,q)}
 }
 // R84: keep the arena and named ribbon visible instead of covering the boss poses.
}

function r8Shield(t,p,a){const q=r7ShieldState(a);if(!q||q.t!==t)return;const im=R8_IMAGES[t+'/shield/'+q.stage];if(!im)return;const h=(t==='dog'?138:132)*arenaPetScale,w=h*im.width/im.height,aim=r82TargetPoint(t,p);g.save();g.globalAlpha*=q.alpha;g.translate(aim.x+dir(t)*8,aim.y);g.scale(1,aspectFix());if(t==='cat')g.scale(-1,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
const r84OldPose=pose,r84OldPet=pet,r84OldJoint=r7Joint,r84OldCutin=cutinImage,r84OldShield=r7Shield;
r7Shield=(a,ps)=>{if(!R84_READY)r84OldShield(a,ps)};
pose=(t,a)=>R84_READY?r84Pose(t,a):r84OldPose(t,a);
pet=(t,p,alpha=1)=>R84_READY?r84Pet(t,p,alpha):r84OldPet(t,p,alpha);
r7Joint=(t,p,name)=>{if(!R84_READY)return r84OldJoint(t,p,name);if(name==='muzzle'){const q=r82HitPoint(t,p);return [q.x,q.y]}let m=r81Metrics(t,r8Pose(t,p),p);return [p.x+(name==='hip'?-dir(t)*.20:dir(t)*.12)*m.w,p.y-p.lift-m.h*(name==='hip'?.42:.60)*aspectFix()]};
cutinImage=(key)=>{if(!R84_READY)return r84OldCutin(key);let [t,p]=key.split('/');let alt=p.startsWith('expr_')?'new/'+p.slice(5):p==='howl'?'cast':p;return (R8_IMAGES[t+'/'+alt]||R8_IMAGES[t+'/new/focus']).src};

const load=s=>new Promise((ok,fail)=>{let i=new Image;i.onload=()=>ok(i);i.onerror=fail;i.src=s});
initBalls();
Promise.all([loadR84(),atlasImages(R7_PACK),...Object.values(bossArt).flatMap(o=>Object.values(o).map(i=>i.decode().catch(()=>{}))),bay.decode(),sheet.decode(),...ballImages.map(i=>i.decode()),...Object.entries(SRC.fx).map(async ([k,v])=>{fxArt[k]=await load(v)})]).then(()=>{
loadProgress(95,'Đang dựng sân đấu…');assemble();for(const key of ['dog/crouch','dog/howl','cat/cast','cat/angry'])cutinImage(key);for(let t of ['dog','cat']){let tr=document.createElement('i');tr.id=t+'trail';tr.className='trail';$(t+'bar').before(tr)}ready=true;initUI();resizeArena();initVoice();buttons();sync();$('status').textContent='Sẵn sàng';send('ready');maybeGuide();requestAnimationFrame(loop)
}).catch(e=>{$('status').textContent='Không tải được ảnh nhân vật';send('error',{message:String(e)})});

// R9.2 production adapter: visual-only modules, no offline fixture controller.
let labSpeed=1,labPaused=false,labLast={}; 
const labAudio=true,labVoice=true;
const labFiles=new Proxy({}, {get:(_,key)=>typeof key==='string'&&key.startsWith('duo/')&&!key.includes('voice-')?new URL('r92-art/'+key.slice(4).replace(/\.png$/,'.webp'),root72).href:undefined});
// R8.5 Phase 1 visual layer. Executed inside the copied R8.4.4 module scope.
// No score, hit timing, probability or shield mutations in this file.
const labOriginalPose=pose,labOriginalPet=pet,labOriginalRender=render;
const labTargets=new Set(['dog/dash','cat/firetail','dog/iceult','cat/fireult']);
const labHas=a=>a?.kind==='attack'&&labTargets.has(a.team+'/'+a.s.id);
let labMode='new';
const labPulse=(dt,h,pre,post)=>dt<h?ease((dt-h+pre)/pre):1-ease((dt-h)/post);
const labImp=(a,dt,pre=80,post=160)=>Math.max(0,...a.hitTimes.map(h=>labPulse(dt,h,pre,post)));
const labMix=(a,b,q)=>lerp(a,b,ease(q));
const labPalette=t=>t==='dog'?{dark:'#183c78',mid:'#409fea',light:'#97efff',white:'#f0fdff'}:{dark:'#a92c50',mid:'#ff7137',light:'#ffbc68',white:'#fff6cc'};
function labPose(t,a){
 const p=labOriginalPose(t,a);if(!labHas(a)||reduced())return p;
 const dt=sim-a.t,f=a.hitTimes[0],end=a.hitTimes.at(-1),d=dir(t),home=anchor[t],own=a.team===t,amp=labImp(a,dt);
 p.labRot=0;p.tailFlex=0;
 if(!own){if(a.blocked)return p;const age=dt-end;
  if(dt>=f&&dt<end+350){p.labRot=-d*.085*amp;p.x+=-d*amp*3;if(a.s.tier===2&&age>=90&&age<245)p.key='land';}return p;
 }
 if(a.s.id==='dash'){
  const launch=f-205,ret=f+240,reach=r82Contact(t,R82_MELEE['dog/dash'],p.w)*(a.blocked?.76:1);
  if(dt<95){p.key='new/focus';}
  else if(dt<launch){p.key='crouch';p.x=home-d*12*ease((dt-95)/(launch-95));p.labRot=d*.055;}
  else if(dt<f){let q=ease((dt-launch)/(f-launch));p.key=q<.18?'crouch':'pounce';p.x=home+d*lerp(-12,reach,q);p.lift=10*Math.sin(Math.PI*q);p.labRot=d*.08*Math.sin(Math.PI*q);}
  else if(dt<ret){p.key=dt<f+95?'pounce':'land';p.x=home+d*(reach+4*Math.sin(Math.PI*clamp((dt-f)/240)));p.labRot=-d*.045*amp;}
  else {let q=ease((dt-ret)/(a.duration-ret-100));p.key=q<.52?'land':'new/focus';p.x=home+d*reach*(1-q);p.lift=5*Math.sin(q*Math.PI);}
  if(dt>=a.duration-100){p.x=home;p.key='new/neutral';p.labRot=0;}return p;
 }
 if(a.s.id==='firetail'){
  const launch=f-180,ret=end+130,reach=r82Contact(t,R82_MELEE['cat/firetail'],p.w)*(a.blocked?.76:1)*.72;
  let swing=0;
  for(const h of a.hitTimes){const q=dt-h;if(q>=-180&&q<210){swing+=q<0?-.35*Math.sin(Math.PI*clamp((q+180)/180)):.95*Math.sin(Math.PI*clamp((q+35)/245));}}
  if(dt<launch){p.key=dt<120?'new/smug':'crouch';p.x=home-d*8*ease((dt-100)/Math.max(1,launch-100));}
  else if(dt<f){p.key='new/ult-prepare';p.x=home+d*lerp(-8,reach,ease((dt-launch)/(f-launch)));}
  else if(dt<ret){p.key='new/neutral';p.x=home+d*(reach-4*(1-amp));p.labRot=d*.09*swing;}
  else{p.key=dt<a.duration-130?'new/smug':'new/neutral';p.x=home+d*reach*(1-ease((dt-ret)/Math.max(1,a.duration-ret-80)));}
  p.tailFlex=swing;return p;
 }
 const launch=f-300;
 p.key=dt<180?'new/focus':dt<launch-650?'new/ult-prepare':dt<launch?'new/ult-charge':dt<end+140?'new/ult-release':dt<a.duration-110?'new/ult-recover':'new/neutral';
 const charge=ease((dt-350)/Math.max(1,launch-350)),release=ease((dt-launch)/300);
 p.x=home+d*(dt<launch?-7*charge:dt<end+140?lerp(-7,9,release)+amp*3:9*(1-ease((dt-end-140)/Math.max(1,a.duration-end-140))));
 p.labRot=d*(dt<launch?-.035*charge:.05*amp);p.tailFlex=(t==='cat'?.45:.20)*amp;
 return p;
}
// Mesh tail warp with pinned core and feet; original alpha texture never redrawn.
// 8x8 cells with affine triangles. Only used for pronounced tail motion.
const labMeshCache=new Map();
function labTriangle(ctx,img,s,d){
 const [p,q,r]=s,[P,Q,R]=d,ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-7)return;
 const a=((Q[0]-P[0])*by-(R[0]-P[0])*ay)/det,b=((Q[1]-P[1])*by-(R[1]-P[1])*ay)/det,cc=((R[0]-P[0])*ax-(Q[0]-P[0])*bx)/det,e=((R[1]-P[1])*ax-(Q[1]-P[1])*bx)/det;
 const tx=P[0]-a*p[0]-cc*p[1],ty=P[1]-b*p[0]-e*p[1];
 const center=[(P[0]+Q[0]+R[0])/3,(P[1]+Q[1]+R[1])/3];
 const grow=v=>{const dx=v[0]-center[0],dy=v[1]-center[1],l=Math.hypot(dx,dy)||1;return[v[0]+.45*dx/l,v[1]+.45*dy/l]};
 const [x,y,z]=d.map(grow);ctx.save();ctx.beginPath();ctx.moveTo(...x);ctx.lineTo(...y);ctx.lineTo(...z);ctx.closePath();ctx.clip();ctx.transform(a,b,cc,e,tx,ty);ctx.drawImage(img,0,0);ctx.restore();
}
function labTailMesh(t,key,img,b,flex){
 const tick=Math.round(flex*12),cacheKey=t+'/'+key+'/'+tick;if(labMeshCache.has(cacheKey))return labMeshCache.get(cacheKey);
 const iw=b[4]-b[2],ih=b[5]-b[3],scale=280/Math.max(iw,ih),w=Math.round(iw*scale),h=Math.round(ih*scale),pad=52;
 const src=document.createElement('canvas');src.width=w;src.height=h;src.getContext('2d').drawImage(img,b[2],b[3],iw,ih,0,0,w,h);
 const dst=document.createElement('canvas');dst.width=w+pad*2;dst.height=h+pad*2;const ctx=dst.getContext('2d');
 const N=8,ang=tick/12*(t==='cat'?.70:-.40),cx=t==='cat'?.72:.28,cy=.59;
 const vertex=(i,j)=>{let x=i/N,y=j/N,side=t==='cat'?x:1-x;
  let weight=ease((side-.57)/.25)*(1-ease((y-.41)/.34));
  let X=(x-cx)*w,Y=(y-cy)*h;
  let rx=(Math.cos(ang)*X-Math.sin(ang)*Y-X)*weight,ry=(Math.sin(ang)*X+Math.cos(ang)*Y-Y)*weight;
  return{s:[x*w,y*h],d:[x*w+pad+rx,y*h+pad+ry]};
 };
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);for(const tri of [[a,b,c],[a,c,d]])labTriangle(ctx,src,tri.map(x=>x.s),tri.map(x=>x.d))}
 let result={canvas:dst,padX:pad/w,padY:pad/h};if(labMeshCache.size>=28)labMeshCache.delete(labMeshCache.keys().next().value);labMeshCache.set(cacheKey,result);return result;
}
function labPet(t,p,alpha=1){
 if(reduced()||(!p.labRot&&!p.tailFlex))return labOriginalPet(t,p,alpha);
 const key=r8Pose(t,p),im=R8_IMAGES[t+'/'+key]||R8_IMAGES[t+'/new/neutral'];if(!im)return;
 const {b,w,h,pivotX,pivotY}=r81Metrics(t,key,p);
 g.save();g.globalAlpha=alpha;g.translate(p.x,p.y-p.lift);g.scale(1,aspectFix());g.rotate(p.labRot||0);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const rf=p.tailFlex?labTailMesh(t,key,im,b,p.tailFlex):hybridFrame(t,key,im,b,sim,p.phase||0);
 if(rf){let px=rf.padX*w,py=rf.padY*h;g.drawImage(rf.canvas,-w*pivotX-px,-h*pivotY-py,w+2*px,h+2*py)}else g.drawImage(im,b[2],b[3],b[4]-b[2],b[5]-b[3],-w*pivotX,-h*pivotY,w,h);
 g.restore();
}
function labCurve(points,color,w,alpha){line(points,color,w,alpha)}
function labRibbon(points,col,width,alpha){if(alpha<=0)return;r843Ribbon(points,width,[col.dark,col.mid,col.white],alpha)}
function labGroundRing(x,y,r,col,alpha,w=2){r83Ring(x,y,r,r*.20,col,alpha,w)}
function labImpact(a,ps,dt){
 const t=a.team,dog=t==='dog',col=labPalette(t),target=ps[other(t)],final=a.hitTimes.length-1,ult=a.s.tier===2,melee=!ult;
 for(let i=0;i<a.impacts.length;i++){
  const age=sim-a.impacts[i],big=i===final,life=ult&&big?620:melee?310:380,q=age/life;
  if(q<0||q>1)continue;
  let aim=a.contactPoints?.[i]||r82TargetPoint(other(t),target),x=aim.x,y=aim.y,fade=(1-q)**1.8;
  if(a.blocked){labGroundRing(x,y,20+q*43,'#d9f8ff',fade,2.5);continue;}
  glow(x,y,(ult?34:23)+q*20,col.light,fade*.53);
  if(age<70){glow(x,y,25+age*.1,col.white,(1-age/70)*.9);}
  const n=ult?(big?16:8):8;
  for(let j=0;j<n;j++){
   const ang=j*2.399+i*.8,velocity=(ult&&big?90:45)*(0.65+(j%4)*.15),r=8+q*velocity,x1=x+Math.cos(ang)*r,y1=y+Math.sin(ang)*r*aspectFix()+q*q*16;
   if(dog&&ult)r83Crystal(x1,y1,(big?10:6)*(1-q*.5),ang+q*2,fade*.9);
   else if(dog){r83Streak(x1,y1,9+q*18,ang,col.white,fade*.85,2.5)}
   else {r83Ember(x1,y1,(big?4.2:2.8)*(1-q*.45),ang,fade*.9)}
  }
  if(big||melee){labGroundRing(target.x,target.y,15+q*(ult?100:56),col.light,fade*.88,ult?3:2);if(ult)labGroundRing(target.x,target.y,8+q*78,col.white,fade*.5,1.4);}
  if(ult&&dog){
   if(age<170){r83Bolt(x,y,i*3+1,fade,big)}
   for(let j=0;j<(big?7:3);j++){let a0=(j-(big?3:1))*.20,r=(big?62:32)*ease(q*4);r83Crystal(target.x+Math.sin(a0)*r*1.7,target.y-r*.48*aspectFix(),(big?20:11)*(1-q*.28),a0,fade*.8)}
  }else if(ult){for(let j=0;j<(big?3:1);j++)fxDraw('firepillar',target.x+(j-1)*23,target.y-24*aspectFix(),big?132:85,q,(j-1)*.10);}
 }
}
function labMeleeFX(a,ps,dt,behind){
 const t=a.team,d=dir(t),p=ps[t],tar=ps[other(t)],col=labPalette(t),first=a.hitTimes[0],end=a.hitTimes.at(-1);
 if(a.s.id==='dash'){
  if(dt>100&&dt<first+120&&behind){
   const u=clamp((dt-180)/270),en=Math.sin(Math.PI*u);
   for(let i=0;i<5;i++){let x=p.x-d*(22+i*8),y=p.y-3-(i%2)*8;r83Streak(x,y,20+i*5,d>0?0:Math.PI,'#fff7e3',en*.63,2.7)}
   for(let i=0;i<7;i++){let x=p.x-d*(16+i*6),y=p.y-2-Math.sin(i*2+u*5)*6;glow(x,y,8+i%3*4,'#e7c7a0',en*.18)}
  }
  if(!behind&&dt>first-100&&dt<first+120){const q=clamp((dt-first+100)/220);let origin=r82HitPoint(t,p);r83Streak(origin.x,origin.y,21,d>0?0:Math.PI,'#fff8df',Math.sin(q*Math.PI)*.7,3);}
 }else if(!behind){
  for(let i=0;i<a.hitTimes.length;i++){let h=a.hitTimes[i],q=(dt-h+180)/380;if(q<0||q>1)continue;
   let en=Math.sin(Math.PI*q)**.6,tip={x:p.x+27,y:p.y-53*aspectFix()},aim=r82TargetPoint(other(t),tar),u=ease(q*1.5),pts=[];if(a.blocked){aim={x:aim.x-d*17,y:aim.y};if(dt>=h+35)continue;}
   for(let j=0;j<=22;j++){let v=j/22,k=Math.max(0,u-(1-v)*.75);let xx=lerp(tip.x,aim.x,k),yy=lerp(tip.y,aim.y,k)-Math.sin(Math.PI*k)*(26+i*4)*aspectFix();pts.push([xx,yy]);}
   labRibbon(pts,col,9*en,en*.92);if(!a.blocked&&q>.3&&q<.83)fxDraw('flameslash',aim.x,aim.y,70,q,-.65+i*.65,true);
   for(let j=0;j<5;j++){let z=pts[Math.floor(j*4+1)];r83Ember(z[0],z[1],2.4,Math.PI,en*.72)}
  }
 }
}
function labUltimateFX(a,ps,dt,behind){
 const t=a.team,dog=t==='dog',d=dir(t),col=labPalette(t),p=ps[t],tar=ps[other(t)],origin=r82HitPoint(t,p),aim=r82TargetPoint(other(t),tar),first=a.hitTimes[0],end=a.hitTimes.at(-1),launch=first-300;
 let charge=ease((dt-250)/Math.max(1,launch-250)),recover=1-ease((dt-end-80)/Math.max(1,a.duration-end-80)),env=ease(dt/260)*recover;
 if(behind){
  g.save();let gr=g.createLinearGradient(0,H*.18,0,H*.88);gr.addColorStop(0,'transparent');gr.addColorStop(.5,col.dark);gr.addColorStop(1,'transparent');g.globalAlpha=env*.34;g.fillStyle=gr;g.fillRect(0,0,W,H);g.restore();
  glow(p.x,p.y-10,82,col.mid,env*.26*charge);
  if(dt<first){labGroundRing(p.x,p.y-2,23+charge*29,col.light,env*.66,2.5);labGroundRing(p.x,p.y-2,12+charge*22,col.white,env*.5,1.2);}
  if(dt>=first&&!a.blocked){let fade=ease((dt-first)/220)*recover;labGroundRing(tar.x,tar.y,48,col.light,fade*.64,1.5);
   for(let j=0;j<7;j++){let ang=j*TAU/7+dt*.002*(dog?1:-1),x=tar.x+Math.cos(ang)*44,y=tar.y+Math.sin(ang)*9*aspectFix();if(dog)r83Crystal(x,y-8,7+(j%3)*2,ang,fade*.7);else r83Ember(x,y-6,3,ang,fade*.8);}
  }return;
 }
 if(dt>=280&&dt<launch){
  let q=charge;glow(origin.x,origin.y,13+q*29,col.light,env*.56);
  for(let j=0;j<3;j++){const pts=[];for(let k=0;k<=22;k++){let v=k/22,ang=dt*.006*(dog?1:-1)+j*TAU/3+v*4.8,r=(18+q*24)*(.5+.5*v);pts.push([origin.x+Math.cos(ang)*r,origin.y+Math.sin(ang)*r*.55*aspectFix()-v*16*aspectFix()]);}labRibbon(pts,col,3.7,env*q*.7);}
  fxDraw(dog?'ice':'fireball',origin.x,origin.y,37+q*37,.2+q*.4);
 }
 if(dt>=launch&&dt<first){let q=ease((dt-launch)/300),x=lerp(origin.x,aim.x,q),y=lerp(origin.y,aim.y,q)-Math.sin(q*Math.PI)*13*aspectFix();
  for(let j=0;j<5;j++){let pts=[];for(let k=0;k<=18;k++){let f=Math.max(0,q-(1-k/18)*(.4+j*.04)),ang=f*8+j*1.1;pts.push([lerp(origin.x,aim.x,f),lerp(origin.y,aim.y,f)+Math.sin(ang)*(7+j*2)*aspectFix()])}labRibbon(pts,col,7-j*.9,.9);}
  glow(x,y,22,col.white,.85);fxDraw(dog?'ice':'fireball',x,y,92,.45);
 }
 if(dt>=first&&!a.blocked&&dt<end+420){const fade=ease((dt-first)/180)*(1-ease((dt-end)/420));let radius=29+12*ease((dt-first)/500);
  for(let j=0;j<3;j++){let pts=[];for(let k=0;k<=30;k++){let u=k/30,ang=dt*.008*(dog?1:-1)+j*TAU/3+u*5.9,r=radius*(.7+.3*u);pts.push([tar.x+Math.cos(ang)*r,tar.y-u*85*aspectFix()+Math.sin(ang)*r*.19*aspectFix()]);}labRibbon(pts,col,4.5-j*.5,fade*.68);}
 }
}
function labRender(){
 if(labMode==='old'||!labHas(action)||reduced())return labOriginalRender();
 g.setTransform(c.width/W,0,0,c.height/H,0,0);g.fillStyle='#302343';g.fillRect(0,0,W,H);if(!ready)return;
 const a=action,dt=sim-a.t,ult=a.s.tier===2,ps={dog:labPose('dog',a),cat:labPose('cat',a)},age=a.impacts.length?sim-a.impacts.at(-1):9999;
 const final=a.done===a.hitTimes.length,shake=age<145?Math.sin(age*.11)*(1-age/145)*(final?(ult?3.2:2.7):1.2):0;
 const z=ult?1+.10*ease((dt-650)/500)*(1-ease((dt-a.hitTimes[0]+330)/430)):1,focus=lerp(W/2,anchor[a.team],.4);
 g.save();g.translate(focus+shake*dir(a.team),groundY+shake*.22);g.scale(z,z);g.translate(-focus,-groundY);if(ult&&duoReady)duoCinematicBackdrop(a);else festival(a);
 if(ult)labUltimateFX(a,ps,dt,true);else labMeleeFX(a,ps,dt,true);
 for(let t of ['dog','cat'])shadow(ps[t].x,ps[t].y+1,ps[t].w,.29);
 if(a.s.id==='dash'&&dt>245&&dt<450){const p=ps.dog;for(let i=2;i>=1;i--)labPet('dog',{...p,x:p.x-12*i},.07*(3-i));}
 for(let t of [other(a.team),a.team])labPet(t,ps[t]);
 if(ult)labUltimateFX(a,ps,dt,false);else labMeleeFX(a,ps,dt,false);
 labImpact(a,ps,dt);
 if(R7_READY)r7StoredShield(a,ps);if(R84_READY)for(let t of ['dog','cat'])r8Shield(t,ps[t],a);
 // Keep the original damage floaters and combo count; no duplicate damage display.
 particles=particles.filter(p=>sim-p.t<p.life);
 floaters=floaters.filter(f=>sim-f.t<850);
 for(let f of floaters){if(sim<f.t||sim-f.t>520)continue;let u=(sim-f.t)/520;label(f.txt,f.x,f.y-48*out(u),Math.min(f.size,a.blocked?15:23)*(1+.12*Math.exp(-u*12)),f.col,clamp((1-u)*3))}
 if(combo>1&&a.done>0)label(combo+' HIT',W/2,H*.43,24,a.crit?'#ffe08a':C[a.team],.92);
 g.restore();
}
pose=(t,a)=>labMode==='new'?labPose(t,a):labOriginalPose(t,a);
render=labRender;

// Original art and mechanics retained. This layer changes visual presentation only.
// Counter fixtures are separately queued by the offline adapter; never call game APIs.
let duoReady=false,duoError='',duoTiles={},duoSaid=new Set(),duoLastCounter=false,duoFX={},duoBg=null,duoPreview='idle';
function duoLoad(name){
 return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Missing artwork '+name));im.src=labFiles['duo/'+name];});
}
function duoRect(im,r){const c=document.createElement('canvas');c.width=r[2];c.height=r[3];c.getContext('2d').drawImage(im,...r,0,0,c.width,c.height);return c;}
function duoCut(im,col,row,second=false){
 const split=second&&row===1?Math.round(im.width*.485):Math.round(im.width/2),x=col?split:0,y=row?Math.round(im.height/2):0,w=col?im.width-split:split,h=row?im.height-y:Math.round(im.height/2);
 const c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');ctx.drawImage(im,x,y,w,h,0,0,w,h);
 let p=ctx.getImageData(0,0,w,h).data,l=w,r=0,t=h,b=0;
 // Determine tight alpha bounds; transparent edge pixels are excluded from the trim.
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(p[(j*w+i)*4+3]>75){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j);}
 if(l>r)return c;
 const d=document.createElement('canvas');d.width=r-l+1;d.height=b-t+1;d.getContext('2d').drawImage(c,l,t,d.width,d.height,0,0,d.width,d.height);return d;
}
(async()=>{try{
 const sheets=await Promise.all(['expressions.png','acting.png','blocked.png','ice-vfx.png','fire-vfx.png','arena.webp','sheet.webp'].map(duoLoad));
 for(const [i,t] of ['dog','cat'].entries()){
  duoTiles[t+'/idle']=duoCut(sheets[0],0,i);duoTiles[t+'/focus']=duoCut(sheets[0],1,i);
  duoTiles[t+'/blink']=duoCut(sheets[1],0,i,true);duoTiles[t+'/attack']=duoCut(sheets[1],1,i,true);duoTiles[t+'/surprise']=duoCut(sheets[2],0,i);duoTiles[t+'/angry']=duoCut(sheets[2],1,i);
 }
 const ice=sheets[3],fire=sheets[4];duoFX.dog={spear:duoRect(ice,[0,0,956,450]),bloom:duoRect(ice,[960,0,814,439]),wave:duoRect(ice,[0,451,888,436]),cyclone:duoRect(ice,[896,433,878,454])};
 duoFX.cat={spear:duoRect(fire,[0,0,930,439]),bloom:duoRect(fire,[930,0,844,443]),wave:duoRect(fire,[0,443,895,444]),cyclone:duoRect(fire,[900,443,874,444])};
 duoBg=document.createElement('canvas');duoBg.width=960;duoBg.height=540;let bg=duoBg.getContext('2d');
 bg.fillStyle='#132747';bg.fillRect(0,0,960,540);bg.drawImage(sheets[5],0,0,1536,283,-70,0,1100,230);bg.drawImage(sheets[5],0,301,1536,398,-45,112,1050,273);bg.drawImage(sheets[6],12,604,616,400,-30,350,1020,250);
 let shade=bg.createLinearGradient(0,0,0,540);shade.addColorStop(0,'#10243c6b');shade.addColorStop(.6,'#10243c30');shade.addColorStop(1,'#10243c88');bg.fillStyle=shade;bg.fillRect(0,0,960,540);
 duoReady=true;
}catch(e){duoError=e.message;console.error(e);}})();
function duoStage(){
 let a=action;
 if(a?.isCounter)return 'counter';
 if(!a)return 'idle';
 let dt=sim-a.t,first=a.hitTimes[0],end=a.hitTimes.at(-1);
 if(a.blocked&&dt>=first&&dt<=first+780)return 'blocked';
 if(dt<first)return 'charge';
 if(dt<=end+150)return 'attack';
 return 'recover';
}
function duoStageLabel(){return {idle:'Idle · nhìn đối thủ',charge:'Tập trung / tích lực',blocked:'Bất ngờ → cọc · Chờ đó má!',counter:'Phản đòn · một lượt',attack:'Thi triển / chịu đòn',recover:'Hồi thế'}[duoStage()];}
function duoReset(){duoSaid.clear();duoLastCounter=false;duoPreview='idle';try{window.speechSynthesis?.cancel()}catch{}}
function duoSpeak(a){
 if(!a?.blocked||duoSaid.has(a.id))return;
 duoSaid.add(a.id);
 if(labMode!=='new'||!$('voice').checked||labSpeed!==1||labPaused)return;
 // Avoid sending any speech to a remote provider. Vietnamese local device voice only.
 try{let ss=window.speechSynthesis;if(!ss||typeof SpeechSynthesisUtterance==='undefined')return;
 let voices=ss.getVoices().filter(v=>v.localService&&/^vi([-_]|$)/i.test(v.lang));if(!voices.length)return;
 let u=new SpeechSynthesisUtterance(a.team==='dog'?'Chờ đó má!':'Chờ... đó má!');u.lang='vi-VN';u.voice=voices[a.team==='cat'&&voices.length>1?1:0];u.pitch=a.team==='dog'?1.38:.86;u.rate=a.team==='dog'?1.20:.87;u.volume=.90;ss.speak(u);
 }catch{}
}

const duoNext=next;
next=function(){duoNext();if(action?.isCounter){labLast=action;duoLastCounter=true;}};
function duoPose(p,t,a){
 if(labMode!=='new'||!duoReady||reduced())return p;
 if(!a)return p;
 const dt=sim-a.t,first=a.hitTimes[0];
 if(a.blocked&&dt>=first){
  let age=dt-first,own=a.team===t;
  if(own&&age<240){p.key='new/surprise';p.labRot=-dir(t)*.09*Math.sin(Math.PI*clamp(age/240));p.x-=dir(t)*8*Math.sin(Math.PI*clamp(age/240));p.lift+=6*Math.sin(Math.PI*clamp(age/240));}
  else if(own&&age<780){p.key='angry';p.labRot=dir(t)*.032*Math.sin(age*.024);p.lift+=2.5*Math.max(0,Math.sin((age-240)*.026));}
  else if(!own&&age>=300&&age<650){p.key='new/focus';}
 }
 return p;
}
const duoBasePose=labPose;
labPose=(t,a)=>duoPose(duoBasePose(t,a),t,a);
function duoTile(t,p){
 const key=p.key||'new/neutral',a=action,own=a?.team===t,dt=a?sim-a.t:0,first=a?.hitTimes[0]??Infinity;
 if(key==='new/surprise'&&a?.blocked&&own)return 'surprise';if(key==='angry'&&a?.blocked&&own)return 'angry';
 if(key==='new/blink')return 'blink';
 if(key==='new/focus')return 'focus';
 if(['new/ult-release','new/release'].includes(key))return 'attack';
 if(key==='new/neutral'||key.startsWith('new/idle-')){
  if(own&&a?.kind==='attack'&&dt<first)return 'focus';
  if(own&&a?.s.id==='firetail'&&dt<a.hitTimes.at(-1)+140&&dt>=first)return 'focus';
  const phase=((sim+(t==='cat'?1200:0))%4300+4300)%4300;
  return phase>=3020&&phase<3140?'blink':'idle';
 }
 return null;
}
function duoDraw(t,p,alpha){
 if(labMode!=='new'||!duoReady||reduced())return false;
 let type=duoTile(t,p);if(!type)return false;
 let im=duoTiles[t+'/'+type];if(!im)return false;
 // Match source vertical scale and foot pivot; use a common mesh name per distinct frame.
 let sourceKey=type==='attack'?'new/ult-release':'new/neutral',m=r81Metrics(t,sourceKey,p);
 let h=m.h,w=h*im.width/im.height,px=m.pivotX,py=m.pivotY,fix=aspectFix();
 let key='duo/'+type+(type==='idle'||type==='blink'?'/idle-0':type==='attack'?'/release':'/focus');
 const bounds=[im.width,im.height,0,0,im.width,im.height],rf=hybridFrame(t,key,im,bounds,sim,p.phase||0);
 g.save();g.globalAlpha=alpha;g.translate(p.x,p.y-p.lift);g.scale(1,fix);g.rotate(p.labRot||0);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(rf){let x=rf.padX*w,y=rf.padY*h;g.drawImage(rf.canvas,-w*px-x,-h*py-y,w+2*x,h+2*y);}
 else g.drawImage(im,-w*px,-h*py,w,h);
 g.restore();return true;
}
const duoBasePet=pet;pet=(t,p,alpha=1)=>{if(!duoDraw(t,p,alpha))duoBasePet(t,p,alpha);};
const duoBaseLabPet=labPet;labPet=(t,p,alpha=1)=>{if(!duoDraw(t,p,alpha))duoBaseLabPet(t,p,alpha);};
// Render painted ice/fire forms at contact positions; no new damage, hits or points.
function duoEffect(im,x,y,w,h,alpha=1,rot=0){if(!im||alpha<=0||w<=0||h<=0)return;g.save();g.globalAlpha=clamp(alpha);g.translate(x,y);g.scale(1,aspectFix());g.rotate(rot);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
function duoCinematicBackdrop(a){festival(a);if(a?.kind==='attack'){g.save();g.fillStyle='rgba(8,16,30,.40)';g.fillRect(-15,-15,W+30,H+30);g.restore();}}
const duoOldUltimate=labUltimateFX,duoOldImpact=labImpact;
labUltimateFX=(a,ps,dt,behind)=>{
 if(!duoReady||!duoFX[a.team])return duoOldUltimate(a,ps,dt,behind);
 let t=a.team,fx=duoFX[t],p=ps[t],tar=ps[other(t)],o=r82HitPoint(t,p),aim=r82TargetPoint(other(t),tar),first=a.hitTimes[0],last=a.hitTimes.at(-1),q=clamp((dt-300)/(first-600)),env=1-ease((dt-last-140)/Math.max(1,a.duration-last-140)),col=labPalette(t);
 if(behind){
  if(dt<first){duoEffect(fx.cyclone,p.x,p.y-12*aspectFix(),106+q*50,30+q*30,q*.48,-q*.18);labGroundRing(p.x,p.y-2,28+q*25,col.light,q*.6,2);glow(o.x,o.y,25+q*13,col.mid,q*.22);}
  else if(!a.blocked)duoEffect(fx.wave,tar.x,tar.y-8*aspectFix(),155,44,ease((dt-first)/130)*env*.42);
  return;
 }
 if(dt>=650&&dt<first-300)duoEffect(fx.cyclone,o.x,o.y,44+q*30,42+q*28,q*.8,Math.sin(dt*.007)*.12);
 if(dt>=first-300&&dt<first){let f=ease((dt-first+300)/300);duoEffect(fx.spear,lerp(o.x,aim.x,f),lerp(o.y,aim.y,f),120+f*100,70+f*35,.96);duoEffect(fx.wave,lerp(o.x,aim.x,f),p.y-15*aspectFix(),145+f*70,58,.6);}
 if(dt>=first&&!a.blocked&&dt<=last+250){let v=ease((dt-first)/140)*(1-ease((dt-last)/250));duoEffect(fx.cyclone,tar.x,tar.y-47*aspectFix(),112,100,v*.38,Math.sin(dt*.005)*.15);}
};
labImpact=(a,ps,dt)=>{
 if(!duoReady||a.s.tier!==2||a.blocked)return duoOldImpact(a,ps,dt);
 let fx=duoFX[a.team],tar=ps[other(a.team)],col=labPalette(a.team);
 for(let i=0;i<a.impacts.length;i++){let age=sim-a.impacts[i],final=i===a.hitTimes.length-1,life=final?620:260,u=age/life;if(u<0||u>1)continue;
  let fade=(1-ease((u-.46)/.54)),size=(final?236:100)*(.48+.52*out(Math.min(1,u*5))),x=tar.x+(i%2?4:-4),y=tar.y-42*aspectFix();
  duoEffect(fx.bloom,x,y,size,size*.78,fade*.95);
  if(final){duoEffect(fx.wave,x,tar.y-15*aspectFix(),250,67,fade*.68);duoEffect(fx.cyclone,x,y,210,150,fade*.65,u*.24);}
  labGroundRing(x,tar.y,15+u*(final?90:35),col.light,fade*.8,final?2.6:1.3);
  if(age<95)glow(x,y,final?48:27,col.white,(1-age/95)*.45);
 }
};
function duoIdlePreview(){
 g.setTransform(c.width/W,0,0,c.height/H,0,0);duoCinematicBackdrop(null);
 const types=['idle','focus','attack','surprise','angry'];
 const kind=types.includes(duoPreview)?duoPreview:'idle',floor=H*.79,fx=aspectFix();
 for(let t of ['dog','cat']){
  let phase=((sim+(t==='dog'?0:1260))%4300+4300)%4300,type=kind==='idle'&&phase>=3020&&phase<3140?'blink':kind;
  let im=duoTiles[t+'/'+type],breath=kind==='idle'?.006*Math.sin((sim+(t==='cat'?1000:0))*.003):0;
  let w=t==='dog'?180:169,h=w*im.height/im.width;
  let x=t==='dog'?W*.26:W*.74;
  shadow(x,floor+2,w*.80,.58);
  g.save();g.translate(x,floor);g.scale(1,fx*(1+breath));
  g.drawImage(im,-w/2,-h,w,h);
  g.restore();label(t==='dog'?'LAIKY':'MƠ',x,floor+28,13,t==='dog'?'#a4f1ff':'#ffb29b',1);
 }
}
const duoBaseRender=render;
render=function(){
 if(labMode==='new'&&ready&&duoReady&&!action&&!labLast){duoIdlePreview();return;}
 duoBaseRender();
 if(labMode!=='new'||!ready||!duoReady)return;
 const a=action;if(!a)return;
 let dt=sim-a.t,stage=duoStage();
 if(stage==='blocked'||stage==='counter'&&dt<520){
  g.save();g.setTransform(c.width/W,0,0,c.height/H,0,0);
  if(stage==='blocked'){let age=dt-a.hitTimes[0],msg=age<240?'?!':'CHỜ ĐÓ MÁ!';if(age>=240)duoSpeak(a);let p=pose(a.team,a),m=r81Metrics(a.team,'new/neutral',p);label(msg,p.x,p.y-p.lift-m.h*aspectFix()-18,age<240?19:14,'#fff1d2',1);}
  else {label('PHẢN ĐÒN!',W/2,H*.405,19,'#ffe6a8',Math.min(1,(520-dt)/150));}
  g.restore();
 }
};

// R8.7: animation-only choreography with measured contact markers. No score writes.
const skillCounter={'dog/frostwall':'cat/meteor','cat/meteor':'dog/frostwall','dog/storm':'cat/mirror','cat/mirror':'dog/storm','dog/steal':'cat/steal','cat/steal':'dog/steal','dog/dash':'cat/claw','cat/claw':'dog/dash','dog/ice':'cat/fire','cat/fire':'dog/ice','dog/claw':'cat/firetail','cat/firetail':'dog/claw','dog/thunder':'cat/illusion','cat/illusion':'dog/thunder','dog/iceult':'cat/fireult','cat/fireult':'dog/iceult'};
const skillInfo={
 'dog/frostwall':['LAIKY','Ba vách đóng băng','Ba mảng băng mọc quanh chân Mơ đúng ba hit; tường nứt rồi tan, không tự thêm trạng thái đóng băng.'],
 'dog/storm':['LAIKY','Sét ngang · 2 nhịp','Hai đường sét ngang nối từ Laiky tới Mơ, mỗi tia đúng mốc hit.'],
 'dog/steal':['LAIKY','Móc băng kéo điểm','Móc băng thật lao tới Mơ, giật hai lần rồi kéo điểm từ Mơ về Laiky; số đúng từng hit, không còn cục băng xoay.'],
 'dog/dash':['LAIKY','Húc bằng trán','Hạ đầu, dồn chân sau, lao ngang; trán chạm thân trước của Mơ, chân thu dưới thân, ghìm lại rồi lùi.'],
 'dog/ice':['LAIKY','Mõm thổi băng','Ba làn hơi băng ngắn phóng từ mõm, đóng tinh thể tại điểm chạm.'],
 'dog/claw':['LAIKY','Vả bằng chân · 3 hit','Lấy đà, nhấc chân, vả ba nhịp riêng, thu chân giữa nhịp; vệt vả chỉ xuất hiện ở điểm tiếp xúc.'],
 'dog/thunder':['LAIKY','Thiên lôi từ trời','Hai vòng cảnh báo dưới Mơ, tia sét lớn đổ thẳng từ trên xuống; không phóng ngang.'],
 'dog/iceult':['LAIKY','Bão tuyết · 5 hit','Tích băng từ mõm, dải bão áp sát, năm nhịp vỡ băng, tinh thể cuối lớn.'],
 'cat/meteor':['MƠ','Thiên thạch lửa · 3 hit','Ba thiên thạch giáng chéo từ trời xuống Mơ chỉ điểm; mỗi viên chạm đúng hit, không biến thành đạn ngang.'],
 'cat/steal':['MƠ','Mị ảnh kéo điểm','Mắt ảo mở ở đối thủ, dải ánh tím kéo các thẻ điểm về Mơ. Không dùng băng hoặc lửa.'],
 'cat/mirror':['MƠ','Mèo giả đánh lạc hướng','Hai bản sao xuất hiện làm mồi nhử; Mơ thật tiến sát thực hiện ba cú quào. Bản sao tự tan, không tạo hit thêm.'],
 'cat/claw':['MƠ','Vuốt mặt · 2 hit','Hai cú quào có chân vuốt tiến trước, móng và vệt chém theo cùng một hướng.'],
 'cat/fire':['MƠ','Phun hỏa · 2 hit','Mơ há mõm phun hai luồng lửa ngắn, cháy bùng tại điểm tiếp xúc.'],
 'cat/illusion':['MƠ','Ẩn hiện · 4 hit','Cổng mắt tím, bốn lần Mơ hiện hình luân phiên hai phía mục tiêu rồi quào. Hình mờ không tự gây sát thương.'],
 'cat/firetail':['MƠ','Quật đuôi · 3 hit','Mơ quay mông về Laiky, ngoái nhìn qua vai, ba lần quật đuôi dài về phía trái; chân trụ không biến thành vả chân.'],
 'cat/fireult':['MƠ','Miêu hỏa · 5 hit','Vòng lửa tụ dưới chân, năm đợt lửa bốc từ chân Laiky, vụ nổ cuối lớn. Tách khỏi luồng tuyết của Laiky.']
};
function skillCut(im,i,splits){
 const row=Math.floor(i/2),col=i%2,split=Math.round(im.width*splits[row]),y=Math.round(im.height*row/2),h=Math.round(im.height*(row+1)/2)-y,x=col?split:0,w=col?im.width-split:split;
 const source=duoRect(im,[x,y,w,h]);let data=source.getContext('2d').getImageData(0,0,w,h).data,l=w,r=0,t=h,b=0;
 for(let j=0;j<h;j++)for(let k=0;k<w;k++)if(data[(j*w+k)*4+3]>85){l=Math.min(l,k);r=Math.max(r,k);t=Math.min(t,j);b=Math.max(b,j);}
 return l>r?source:duoRect(source,[l,t,r-l+1,b-t+1]);
}
let skillReady=false,skillError='',skillAtlas={},skillForms={};
(async()=>{try{
 const [dog,cat,dogFx,catFx]=await Promise.all(['dog-combat.png','cat-combat.png','dog-effects.png','cat-effects.png'].map(duoLoad));
 for(const [i,name] of ['dash-wind','dash-hit','dash-skid','paw-hit'].entries())skillAtlas['dog/'+name]=skillCut(dog,i,[.486,.487]);
 for(const [i,name] of ['paw-wind','paw-hit','tail-wind','tail-hit'].entries())skillAtlas['cat/'+name]=skillCut(cat,i,[.465,.475]);
 for(const [i,name] of ['horizontal','vertical','wall','hook'].entries())skillForms[name]=skillCut(dogFx,i,[.52,.54]);
 for(const [i,name] of ['meteor','tailslash','portal','siphon'].entries())skillForms[name]=skillCut(catFx,i,[.46,.46]);
 skillReady=true;
}catch(e){skillError=e.message;console.error(e);}})();
const skillBasePose=labPose,skillBaseRender=render;
const skillKey=a=>a.team+'/'+a.s.id;
const skillMelee=new Set(['dog/dash','dog/claw','cat/claw','cat/mirror','cat/illusion','cat/firetail']);
const skillEase=u=>ease(clamp(u)),skillPulse=(x,a,b,c)=>x<a||x>c?0:x<b?skillEase((x-a)/(b-a)):1-skillEase((x-b)/(c-b));
function skillTiming(a,dt){const hs=a.hitTimes;let idx=hs.findIndex(h=>dt<=h+120);if(idx===-1)idx=hs.length-1;return {i:idx,h:hs[idx],age:dt-hs[idx],prev:idx?hs[idx-1]:0,first:hs[0],last:hs.at(-1)};}
function skillMeasure(t,s,p){
 let im=skillAtlas[t+'/'+s],m=r81Metrics(t,'new/neutral',p);if(!im)return null;
 // Vertically anchored game sprites: lower headbutt and horizontal paw poses keep feet planted.
 let scale=({'dash-wind':.79,'dash-hit':.71,'dash-skid':.78,'paw-wind':.98,'paw-hit':.94,'tail-wind':.96,'tail-hit':.96})[s]||1;
 let h=m.h*scale,w=h*im.width/im.height;
 // Contact point measured on the visible extremity: forehead, paw or tail, never centre of body.
 let marker= t==='dog'?({ 'dash-hit':[.955,.64],'dash-wind':[.91,.70],'dash-skid':[.94,.68],'paw-hit':[.96,.47] }[s]||[.90,.39]):({'paw-hit':[.045,.71],'paw-wind':[.13,.40],'tail-wind':[.05,.38],'tail-hit':[.035,.58]}[s]||[.10,.42]);
 return {im,w,h,px:.5,py:.99,mx:marker[0],my:marker[1]};
}
function skillPoint(t,p){
 if(p.skillSprite){let m=skillMeasure(t,p.skillSprite,p);if(m)return {x:p.x+(m.mx-m.px)*m.w*(p.skillFlip?-1:1),y:p.y-p.lift+(m.my-m.py)*m.h*aspectFix()};}
 return r82HitPoint(t,p);
}
function skillTarget(t,p){let m=r81Metrics(t,'new/neutral',p);return {x:p.x+dir(t)*m.w*.27,y:p.y-p.lift-m.h*.48*aspectFix()};}
function illusionStageShift(a,dt){return a?.team==='cat'&&a.s.id==='illusion'&&!a.blocked?55*skillEase(dt/280)*(1-skillEase((dt-a.hitTimes.at(-1)-100)/Math.max(1,a.duration-a.hitTimes.at(-1)-100))):0;}
function skillScaledPose(t,a){const p=skillBasePose(t,a);if(labMode==='new')p.w=r81Metrics(t,'new/neutral',p).w;return p;}
function skillPose(t,a){
 let p=skillScaledPose(t,a);
 if(!skillReady||!a||a.kind!=='attack'||labMode!=='new')return p;
 const dt=sim-a.t,own=t===a.team,d=dir(t),id=a.s.id,home=anchor[t],z=skillTiming(a,dt),key=skillKey(a);
 if(!own){p.x+=illusionStageShift(a,dt);return p;} // original defensive pose/impulse; reposition scene for flanking
 if(a.blocked&&dt>=z.first+(skillMelee.has(key)?55:0))return p; // preserve dedicated comic blocked reaction
 p.key='new/focus';p.x=home;p.lift=0;p.labRot=0;p.tailFlex=0;
 const end=a.duration,after=dt-z.last,recover=skillEase((dt-z.last-120)/Math.max(100,end-z.last-220));
 if(after>160){p.key=after>280?'new/neutral':'new/ult-recover';}
 if(skillMelee.has(key)){
  let strike=key==='dog/dash'?'dash-hit':id==='firetail'?'tail-hit':'paw-hit',wind=key==='dog/dash'?'dash-wind':id==='firetail'?'tail-wind':t==='cat'?'paw-wind':null;
  let m=skillMeasure(t,strike,p),opp=other(t),target=skillTarget(opp,skillScaledPose(opp,a));target.x+=illusionStageShift(a,dt);
  if(!m)return p;
  const lead=key==='dog/dash'?220:150,release=key==='dog/dash'?145:115;
  let flip=id==='illusion'&&z.i%2===1,sign=flip?-1:1;if(flip){let defender=skillScaledPose(opp,a),mm=r81Metrics(opp,'new/neutral',defender);target.x=defender.x+illusionStageShift(a,dt)-mm.w*.25;}let contact=target.x-(m.mx-m.px)*m.w*sign;
  if(a.blocked)contact-=d*8;
  let approach=skillEase((dt-z.first+lead)/lead);
  if(id==='illusion'){ // four alternating materialisations; do not create extra hits
   let k=skillEase((dt-z.h+170)/170);p.x=lerp(home,contact,k);p.skillFlip=flip;
  } else p.x=lerp(home,contact,approach);
  if(z.i>0&&key!=='dog/dash'&&id!=='illusion'){let recoil=1-skillPulse(dt,z.h-145,z.h,z.h+120);p.x-=d*6*recoil;}
  if(dt<z.first-lead){p.skillSprite=wind||undefined;p.key='crouch';p.x=home-d*9*skillEase(dt/200);}
  else if(z.age<-release*.68){p.skillSprite=wind||undefined;p.key='crouch';}
  else if(z.age<=95){p.skillSprite=strike;p.key='new/focus';}
  else {p.skillSprite=key==='dog/dash'?'dash-skid':wind||undefined;p.key='crouch';}
  if(key==='dog/dash'){
   // Raise the forehead into the target's chest while keeping all paws tucked beneath Laiky.
   p.lift=Math.max(0,p.y+(m.my-m.py)*m.h*aspectFix()-target.y)*skillPulse(dt,z.first-120,z.first,z.first+160);
   if(dt>=z.first&&dt<=z.first+100){p.x=contact+d*3*Math.sin((dt-z.first)/100*Math.PI);p.skillSprite='dash-hit';}
   if(after>100&&after<=280){p.skillSprite='dash-skid';p.x=lerp(contact,contact-d*12,skillEase((after-100)/180));}
   if(after>280){p.x=lerp(contact-d*12,home,skillEase((after-280)/(Math.max(1,end-z.last-320))));p.skillSprite=after<end-z.last-130?'dash-skid':undefined;p.key='new/neutral';}
  } else {
    // Bring Mơ's tail/paw to the taller Laiky while keeping a natural hop.
    if(t==='cat'&&p.skillSprite===strike)p.lift=Math.max(0,p.y+(m.my-m.py)*m.h*aspectFix()-target.y)*skillPulse(dt,z.h-90,z.h,z.h+110);
    if(after>110){p.x=lerp(contact,home,recover);p.skillSprite=after<260?wind||undefined:undefined;p.skillFlip=false;p.key=after>260?'new/neutral':'new/focus';}}
  return p;
 }
 if(a.s.tier===2){
  const launch=z.first-300;
  p.key=dt<180?'new/focus':dt<launch-650?'new/ult-prepare':dt<launch?'new/ult-charge':dt<z.last+150?'new/ult-release':dt<end-110?'new/ult-recover':'new/neutral';
  p.x=home-d*7*skillPulse(dt,150,launch-150,z.first)+d*7*skillPulse(dt,launch,z.first,z.last+220);
  return p;
 }
 if(after>160)return p;
 if(id==='ice'||id==='fire'){p.key=z.age>=-130&&z.age<=100?'new/ult-release':'new/ult-prepare';p.x=home+d*4*skillPulse(dt,z.h-130,z.h,z.h+100);}
 else if(id==='thunder'||id==='meteor'){p.key=dt<260?'new/ult-charge':z.age<70?'new/release':'new/focus';p.x=home-d*3;}
 else if(id==='steal'){p.key=z.age<0?'new/ult-prepare':'new/focus';p.x=home-d*3*skillPulse(dt,z.h,z.h+75,z.h+250);}
 else if(id==='frostwall'){p.key=z.age<0?'new/ult-charge':'new/release';}
 else if(id==='storm'){p.key=z.age>=-120&&z.age<100?'new/release':'new/ult-prepare';}
 return p;
}
labPose=skillPose; // original impact reads pose() dynamically; affects only aim for display
function skillPet(t,p,alpha=1){
 if(!p.skillSprite)return labPet(t,p,alpha);
 const m=skillMeasure(t,p.skillSprite,p);if(!m)return labPet(t,p,alpha);
 g.save();g.globalAlpha=alpha;g.translate(p.x,p.y-p.lift);g.scale(p.skillFlip?-1:1,aspectFix());g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(m.im,-m.w*m.px,-m.h*m.py,m.w,m.h);g.restore();
}
function skillImage(im,x,y,w,h,alpha=1,angle=0){const z=action?.kind==='attack'&&action.team==='dog'?1.05:1;duoEffect(im,x,y,w*z,h*z,alpha,angle);}
function skillStroke(points,col,w,alpha){if(alpha<=0)return;g.save();g.globalAlpha=alpha;g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.restore();}
function skillArc(x,y,d,col,u,scale=1){let a=1-u;if(a<=0)return;g.save();g.translate(x,y);g.scale(d,aspectFix());g.globalAlpha=a;let grad=g.createLinearGradient(-24,0,34,0);grad.addColorStop(0,'transparent');grad.addColorStop(.40,col);grad.addColorStop(.8,'#fff6d9');grad.addColorStop(1,col);g.strokeStyle=grad;g.lineWidth=4*scale*(1-u*.4);g.lineCap='round';for(let i=0;i<3;i++){g.beginPath();g.moveTo(-24*scale,(-20+i*9)*scale);g.quadraticCurveTo(10*scale,(-34+i*9)*scale,28*scale,(-2+i*8)*scale);g.stroke();}g.restore();}
function skillCoin(x,y,amount,alpha,c='#ffdf80'){
 if(amount<=0||alpha<=0)return;
 g.save();g.globalAlpha=alpha;g.translate(x,y);g.scale(1,aspectFix());let gr=g.createRadialGradient(-2,-2,2,0,0,14);gr.addColorStop(0,'#fff4bd');gr.addColorStop(1,'#c47c23');g.fillStyle=gr;g.strokeStyle='#ffeeb1';g.lineWidth=1.8;g.beginPath();g.arc(0,0,13,0,TAU);g.fill();g.stroke();g.fillStyle='#623411';g.font='900 10px "DejaVu Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(amount),0,0);g.restore();
}
function skillImpactRings(x,y,u,col,big=false){let alpha=1-u;if(alpha<=0)return;labGroundRing(x,y,8+u*(big?52:34),col,alpha*.8,2);if(u<.45)glow(x,y-11*aspectFix(),18+u*20,col,(1-u/.45)*.44);}
function skillFX(a,ps,dt,behind){
 const t=a.team,d=dir(t),id=a.s.id,key=skillKey(a),p=ps[t],tar=ps[other(t)],o=skillPoint(t,p),aim=skillTarget(other(t),tar),col=labPalette(t),fx=duoFX[t],f=aspectFix(),first=a.hitTimes[0],last=a.hitTimes.at(-1);
 const blocked=a.blocked;
 // Do not show damaging follow-through on blocked attacks. Original shield renders above effects.
 for(let i=0;i<a.hitTimes.length;i++){
  const h=a.hitTimes[i],age=dt-h,final=i===a.hitTimes.length-1,amount=a.amounts[i]||0,hit=age>=0;
  if(id==='frostwall'){
   if(behind&&age>=-170&&age<0){let q=skillEase((age+170)/170);labGroundRing(aim.x+(i-1)*12,tar.y,12+q*17,col.light,q*.8,1.5);}
   if(behind&&hit&&!blocked&&dt<last+430){let q=skillEase(age/100),fade=1-skillEase((dt-last-100)/330),x=tar.x+((i-1)*25);
    skillImage(skillForms.wall,x,tar.y-38*f*q,55+q*15,76*q,fade*.88);
   }
   if(!behind&&hit&&!blocked&&dt<first+110&&i!==1){let q=skillEase(age/100),fade=1-skillEase((dt-last-90)/290),x=tar.x+(i===0?-30:30);skillImage(skillForms.wall,x,tar.y-28*f*q,37,59*q,fade*.62);}
   if(!behind&&hit&&!blocked&&age<240){let u=age/240;skillImage(fx.bloom,aim.x+(i-1)*18,tar.y-14*f,55+u*28,45+u*22,(1-u)*.8);skillImpactRings(aim.x,tar.y,u,col.light);}
   if(behind&&final&&hit&&!blocked&&age>235&&age<460){let u=(age-180)/280;skillImage(fx.bloom,tar.x,tar.y-32*f,110+u*35,80,(1-u)*.68);}
  }
  else if(id==='storm'){
   if(!behind&&age>=-110&&age<130){let u=clamp((age+110)/110),alpha=age<0?u:1-age/130,dx=aim.x-o.x,dy=(aim.y-o.y)/f,dist=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
    skillImage(skillForms.horizontal,(o.x+aim.x)/2,(o.y+aim.y)/2,dist+10,38,alpha,angle);}
   if(!behind&&hit&&!blocked&&age<180)skillImpactRings(aim.x,tar.y,age/180,'#8ce7ff');
  }
  else if(id==='thunder'){
   if(behind&&age>=-230&&age<100){let u=clamp((age+230)/230);labGroundRing(aim.x,tar.y,12+u*30,'#b9fbff',.85,2);}
   if(!behind&&hit&&age<230){let u=age/230;skillImage(skillForms.vertical,aim.x,aim.y-78*f,final?104:80,182,(1-u)*.95);if(!blocked)skillImpactRings(aim.x,tar.y,u,'#bffbff',final);}
  }
  else if(id==='meteor'){
   const x=aim.x+(i-1)*10, y=aim.y;
   if(behind&&age>=-230&&age<0){let q=skillEase((age+230)/230);labGroundRing(x,tar.y,12+q*22,'#ffad69',q*.83,2);}
   if(!behind&&age>=-225&&age<0){let q=skillEase((age+225)/225);skillImage(skillForms.meteor,lerp(x+75,x,q),lerp(y-145*f,y,q),77,85,.98);}
   if(!behind&&hit&&!blocked&&age<260){let u=age/260;skillImage(fx.bloom,x,tar.y-26*f,78+u*48,95,(1-u)*.9);skillImpactRings(x,tar.y,u,col.light,final);}
  }
  else if(id==='steal'){
   // One outward link per hit, then exact amount moves from target back to caster.
   const lead=220,ret=350;
   if(!behind&&age>=-lead&&age<0){let q=skillEase((age+lead)/lead),x=lerp(o.x,aim.x,q),y=lerp(o.y,aim.y,q)-Math.sin(Math.PI*q)*20*f;
    if(t==='dog'){skillStroke([o,{x:(o.x+x)/2,y:y-16*f},{x,y}],'#a6eaff',1.8,.85);skillImage(skillForms.hook,x,y,32,46,1);}
    else {skillImage(skillForms.portal,aim.x,aim.y,62,57,q*.85);skillImage(skillForms.siphon,(o.x+x)/2,(o.y+y)/2,Math.max(15,Math.abs(x-o.x)),34,.65);}
   }
   if(!behind&&hit&&!blocked&&age<ret){let q=skillEase(age/ret),x=lerp(aim.x,o.x,q),y=lerp(aim.y,o.y,q)-Math.sin(Math.PI*q)*32*f;
    if(t==='dog'){skillStroke([o,{x:(o.x+x)/2,y:y-15*f},{x,y}],'#a6eaff',2.3,1-q*.3);skillImage(skillForms.hook,x,y,27,37,1-q*.25);}
    else {skillImage(skillForms.portal,aim.x,aim.y,60,54,(1-q)*.7);skillImage(skillForms.siphon,(o.x+x)/2,(o.y+y)/2,Math.max(16,Math.abs(x-o.x)),38,(1-q)*.85);}
    skillCoin(x,y-8*f,amount,1);
   }
  }
  else if(id==='ice'||id==='fire'){
   if(!behind&&age>=-155&&age<0){let q=skillEase((age+155)/155);skillImage(fx.spear,lerp(o.x,aim.x,q),lerp(o.y,aim.y,q),id==='ice'?75:85,42,.97);}
   if(!behind&&hit&&!blocked&&age<200){let u=age/200;skillImage(fx.bloom,aim.x,aim.y+10*f,65+u*30,61,(1-u)*.88);}
  }
  else if(id==='iceult'){
   if(i===0&&behind&&dt<first){let q=skillEase((dt-350)/(first-650));skillImage(fx.cyclone,p.x,p.y-15*f,125,55,q*.53);labGroundRing(p.x,p.y,25+q*25,col.light,q*.6,2);}
   if(i===0&&behind&&dt>first&&!blocked&&dt<last+360){skillImage(fx.wave,tar.x,tar.y-5*f,160,55,.35*(1-skillEase((dt-last)/360)));}
   if(i===0&&!behind&&dt>=first-300&&dt<first){let q=skillEase((dt-first+300)/300);skillImage(fx.spear,lerp(o.x,aim.x,q),lerp(o.y,aim.y,q),150+q*45,77,.95);}
   if((final?behind:!behind)&&hit&&!blocked&&age<(final?570:260)){let u=age/(final?570:260);skillImage(fx.bloom,aim.x,tar.y-42*f,(final?180:88)*(0.65+0.35*skillEase(u*6)),final?155:80,1-skillEase((u-.35)/.65));if(final)skillImage(fx.cyclone,tar.x,tar.y-36*f,175,93,(1-u)*.72);skillImpactRings(aim.x,tar.y,u,col.light,final);}
  }
  else if(id==='fireult'){
   if(i===0&&behind&&dt<first){let q=skillEase((dt-400)/(first-700));skillImage(fx.cyclone,p.x,p.y-12*f,125,58,q*.75);labGroundRing(tar.x,tar.y,24+q*20,'#ff9b4e',q*.6,2);}
   if(behind&&age>=-250&&age<0){let q=skillEase((age+250)/250);labGroundRing(aim.x,tar.y,14+q*22,'#ffc077',q*.93,2);}
   if((final?behind:!behind)&&hit&&!blocked&&age<(final?600:265)){let u=age/(final?600:265),feed=skillEase(u*5),alpha=1-skillEase((u-.48)/.52);skillImage(fx.bloom,aim.x,tar.y-(final?52:32)*f,final?205:92,(final?173:94)*feed,alpha);if(final)skillImage(fx.cyclone,aim.x,tar.y-26*f,187,90,alpha*.75,u*.12);skillImpactRings(aim.x,tar.y,u,col.light,final);}
  }
  else if(skillMelee.has(key)){
   if(!behind&&age>=0&&age<170&&!blocked){let u=age/170;
    if(key==='dog/dash'){skillImpactRings(aim.x,tar.y,u,'#fff2d2',true); // physical contact only
     skillStroke([{x:aim.x-24*(1-u),y:o.y-8*f},{x:aim.x+16*u,y:o.y-8*f}],'#fff4c0',3,1-u);}
    else if(id==='firetail'){skillImage(skillForms.tailslash,aim.x,aim.y,102+u*18,70,1-u,-.14+i*.19);skillImpactRings(aim.x,tar.y,u,'#ffb258');}
    else skillArc(aim.x,o.y,p.skillFlip?-d:d,t==='dog'?'#c7edff':'#ffd3be',u);
   }
   if(behind&&key==='dog/dash'&&age>=-160&&age<65){let u=skillPulse(dt,h-160,h-40,h+65);skillStroke([{x:p.x-64,y:p.y-13*f},{x:p.x-25,y:p.y-13*f}],'#e7f0ff',2,u*.7);skillStroke([{x:p.x-48,y:p.y-27*f},{x:p.x-22,y:p.y-27*f}],'#fff5d6',2,u*.5);}
   if(behind&&(id==='mirror'||id==='illusion')&&age>=-210&&age<85){let u=skillPulse(dt,h-210,h-80,h+85);if(id==='mirror'){skillImage(skillForms.portal,p.x+28,p.y-30*f,72,74,u*.45);}else {skillImage(skillForms.portal,p.x,p.y-36*f,76,83,u*.72);}}
  }
 }
}
function skillGhosts(a,ps,dt){
 if(a.team!=='cat'||!['mirror','illusion'].includes(a.s.id))return;
 const z=skillTiming(a,dt),u=skillPulse(dt,z.h-220,z.h-100,z.h+90);if(u<=0)return;
 let p=ps.cat,tar=ps.dog;
 if(a.s.id==='mirror'){for(let i=0;i<2;i++){let x=i===0?lerp(anchor.cat,tar.x+25,.6):anchor.cat+36;skillPet('cat',{...p,x,skillSprite:'paw-wind',skillFlip:false,key:'new/focus'},.32*u);}}
 else {skillPet('cat',{...p,x:tar.x+(z.i%2?45:-45),skillSprite:'paw-hit',skillFlip:!p.skillFlip},.26*u);}
}
function skillReadout(a){
 let p=skillPose(a.team,a),tar=skillPose(other(a.team),a);return {key:skillKey(a),sprite:p.skillSprite||p.key,source:skillPoint(a.team,p),target:skillTarget(other(a.team),tar),counter:skillCounter[skillKey(a)],style:skillInfo[skillKey(a)]?.[1]};
}
render=function(){
 if(labMode!=='new'||!ready||!duoReady||!skillReady||!action||action.kind!=='attack'||reduced())return skillBaseRender();
 const a=action,dt=sim-a.t,ps={dog:skillPose('dog',a),cat:skillPose('cat',a)},z=skillTiming(a,dt),ult=a.s.tier===2,age=a.impacts.length?sim-a.impacts.at(-1):9999;
 g.setTransform(c.width/W,0,0,c.height/H,0,0);duoCinematicBackdrop(a);
 let shaken=age>=0&&age<120?Math.sin(age*.12)*(1-age/120)*(ult&&a.done===a.hitTimes.length?3.0:1.45):0;
 g.save();g.translate(shaken,shaken*.18);skillFX(a,ps,dt,true);
 for(let t of ['dog','cat'])shadow(ps[t].x,ps[t].y+1,ps[t].w,.34);
 skillGhosts(a,ps,dt);
 for(let t of [other(a.team),a.team])skillPet(t,ps[t]);
 skillFX(a,ps,dt,false);
 if(R7_READY)r7StoredShield(a,ps);if(R84_READY)for(let t of ['dog','cat'])r8Shield(t,ps[t],a);
 particles=particles.filter(p=>sim-p.t<p.life);floaters=floaters.filter(f=>sim-f.t<850);
 // Only original hit labels. Steal's incoming plus label follows the travelling point token.
 for(let f of floaters){if(sim<f.t||sim-f.t>440)continue;let u=(sim-f.t)/440;label(f.txt,f.x,f.y-35*out(u),Math.min(f.size,14)*(1+.07*Math.exp(-u*12)),f.col,clamp((1-u)*3));}
 if(combo>1&&a.done>0)label(combo+' HIT',W/2,H*.23,17,a.crit?'#ffe4a8':C[a.team],.95);
 if(duoStage()==='blocked'){let age=dt-a.hitTimes[0],p=ps[a.team],m=r81Metrics(a.team,'new/neutral',p);if(age>=240)duoSpeak(a);label(age<240?'?!':'CHỜ ĐÓ MÁ!',p.x,p.y-p.lift-m.h*aspectFix()-16,age<240?18:13,'#fff1d2',1);}
 if(a.isCounter&&dt<600)label('PHẢN ĐÒN!',W/2,H*.18,18,'#ffe6a8',1-Math.max(0,(dt-450)/150));
 g.restore();
 label(a.s.name.toUpperCase(),W/2,H*.105,12,a.team==='dog'?'#c3efff':'#ffdbc1',.94);
};

let skillVoiceFiles={},skillVoicePlaying=null;const skillVoiceFallback=duoSpeak;
function skillStopVoice(){if(skillVoicePlaying){skillVoicePlaying.pause();skillVoicePlaying=null;}try{window.speechSynthesis?.cancel()}catch{}}
function skillSetVoice(t,file){if(skillVoiceFiles[t])URL.revokeObjectURL(skillVoiceFiles[t]);skillVoiceFiles[t]=file?URL.createObjectURL(file):null;}
duoSpeak=function(a){const url=skillVoiceFiles[a.team]||labFiles['duo/voice-'+a.team+'-block.mp3'];if(!url)return skillVoiceFallback(a);if(duoSaid.has(a.id))return;duoSaid.add(a.id);if(!$('voice').checked||labPaused||labSpeed!==1||labMode!=='new')return;try{skillStopVoice();skillVoicePlaying=new Audio(url);skillVoicePlaying.volume=.95;skillVoicePlaying.play().catch(()=>{});}catch{}};

// R8.8 presentation only. Logical poses, timings and ledger are unchanged.
const living={motion:true,fx:true,light:true,rig:false,hold:true,camera:true};
const livingSamples={},livingTextures=new Map(),livingScratch={};
const livingOldRender=render,livingOldImpact=impact;
const livingNames=['pelvis','chest','head','earNear','earFar','jaw','collar','tailBase','tailTip','foreleg','hindleg'];
const livingParents=[-1,0,1,2,2,2,1,0,7,1,0];
function livingFrame(t,p,type){
 const s=p.skillSprite;if(s){let m=skillMeasure(t,s,p);if(m)return {...m,key:s,b:[0,0,0,0,m.im.width,m.im.height]};}
 const tile=type||null; // source R8.4.4 identity for all ordinary states; special melee sprite packs retained.
 if(tile&&duoTiles[t+'/'+tile]){let im=duoTiles[t+'/'+tile],m=r81Metrics(t,tile==='attack'?'new/ult-release':'new/neutral',p);let h=p.previewHeight||m.h;return {im,key:tile,w:h*im.width/im.height,h,px:.5,py:.99,b:[0,0,0,0,im.width,im.height]};}
 const key=r8Pose(t,p),im=R8_IMAGES[t+'/'+key]||R8_IMAGES[t+'/new/neutral'],m=r81Metrics(t,key,p);
 return im?{im,key,w:m.w,h:m.h,px:m.pivotX,py:m.pivotY,b:m.b}:null;
}
function livingLandmarks(t,key){
 // Authored landmarks in normalized texture coordinates, in native sprite facing.
 // Tail attack reverses body orientation, but the cat's gaze remains toward the target.
 const dash=key.startsWith('dash'),tail=key.startsWith('tail'),paw=key.startsWith('paw');
 let q=t==='dog'?[[.39,.69],[.62,.60],[.74,.31],[.63,.14],[.86,.16],[.88,.46],[.69,.54],[.22,.65],[.11,.33],[.68,.88],[.30,.88]]:
 [[.61,.69],[.39,.60],[.30,.31],[.18,.11],[.42,.12],[.13,.46],[.36,.51],[.77,.67],[.89,.29],[.31,.87],[.64,.87]];
 if(dash)q=[[.35,.63],[.62,.63],[.79,.50],[.66,.28],[.83,.29],[.92,.67],[.67,.70],[.22,.58],[.07,.30],[.63,.88],[.28,.87]];
 if(tail)q=[[.48,.67],[.72,.61],[.75,.31],[.66,.11],[.88,.15],[.65,.43],[.71,.49],[.29,.60],[.08,key==='tail-hit'?.58:.27],[.76,.87],[.46,.86]];
 if(paw&&t==='cat')q[9]=[.15,key==='paw-hit'?.65:.75];if(paw&&t==='dog')q[9]=[.86,.49];
 return q;
}
function livingDynamics(t,p,a,clock=sim){
 const dt=a?clock-a.t:0, own=a?.team===t,d=dir(t),phase=clock*.0028+(t==='cat'?1.7:0),idle=!a,age=a?dt-(a.hitTimes.filter(h=>h<=dt).at(-1)??1e6):1e6,final=a&&dt>=a.hitTimes.at(-1),big=a?.s.tier===2&&final;
 const expo=age>=0&&age<600?Math.exp(-age/145):0,hit=expo*Math.sin(Math.max(0,age)*.026), anticipation=a&&own?Math.max(...a.hitTimes.map(h=>skillPulse(dt,h-210,h-75,h+75))):0;
 const recoil=a&&!own&&!a.blocked?expo:0,blocked=a?.blocked&&own?expo:0;
 const release=a&&own?Math.max(...a.hitTimes.map(h=>skillPulse(dt,h-65,h+12,h+175))):0;
 const settle=idle?1:clamp(1-(anticipation+release+recoil)*.55);
 const banter=idle&&duoPreview==='banter',turn=banter?(t==='dog'?skillPulse(clock%4800,250,850,1800):skillPulse(clock%4800,1850,2450,3400)):0;
 const breath=Math.sin(phase)*.009*settle,head=Math.sin(phase*.82+.3)*.008*settle,tail=Math.sin(phase*1.1-1)*.018*settle;
 return {breath,head,tail,turn,anticipation,release,recoil,blocked,hit,big,own,age,
  sx:1+clamp((recoil+blocked)*.025+anticipation*.018-release*.012,-.028,.028),
  sy:1+clamp(-(recoil+blocked)*(big?.04:.03)-anticipation*.02+release*.017,-.04,.03),
  shift:!own&&a&&!a.blocked?-d*hit*(big?7:4):0,
  angle:(p.labRot||0)+d*(anticipation*-.035+release*.02+recoil*(big?.043:.028)*Math.cos(age*.021)+blocked*-.05)+d*turn*.027};
}
function livingSkin(t,p,m,a,clock=sim){
 const q=livingLandmarks(t,m.key),v=livingDynamics(t,p,a,clock),d=t==='dog'?1:-1,tail=m.key.startsWith('tail'),dash=m.key.startsWith('dash'),signed=tail?-d:d;
 // Small, inherited offsets: parent motion propagates, distal controls have delayed follow-through.
 const local=[[0,0],[0,-v.breath+v.anticipation*.011+v.recoil*.011],[signed*(v.release*.01-v.recoil*.014+v.turn*.011),v.head-v.release*.006+v.anticipation*.01],[signed*(v.hit*.014+Math.sin(clock*.004-1)*.007),v.recoil*.008],[signed*(v.hit*.012-Math.sin(clock*.004-1.5)*.008),-v.breath*.5],[signed*v.release*.004,v.release*.010],[signed*(v.hit*.015-v.tail*.3),v.hit*.008],[signed*v.tail*.35,v.tail*.30],[signed*(v.tail+v.hit*.014+v.turn*.012),v.tail*.85+v.hit*.022],[0,0],[0,0]];
 if(p.rigid||!living.motion||reduced()){for(const v of local){v[0]=0;v[1]=0;} Object.assign(v,{sx:1,sy:1,shift:0,angle:p.labRot||0});}
 const joints=[];q.forEach((j,i)=>{const parent=livingParents[i],parentOffset=parent<0?[0,0]:[joints[parent][0]-q[parent][0],joints[parent][1]-q[parent][1]];joints.push([j[0]+local[i][0]+parentOffset[0]*.75,j[1]+local[i][1]+parentOffset[1]*.75]);});
 // Preserve the extremity that contacts the opposing boss. Feet keep their ground anchor.
 const contact=p.skillSprite&&v.own&&a&&a.hitTimes.some(h=>Math.abs(clock-a.t-h)<70);
 function warp(x,y){
  let ox=0,oy=0,ws=0;
  for(let i=0;i<q.length;i++){
   let xx=(x-q[i][0]),yy=y-q[i][1],radius=i>=7?.15:.19,weight=Math.exp(-(xx*xx+yy*yy)/(radius*radius));ws+=weight;ox+=(joints[i][0]-q[i][0])*weight;oy+=(joints[i][1]-q[i][1])*weight;
  }
  let pin=1-ease(clamp((y-.77)/.22));if(contact&&m.mx!==undefined)pin*=ease(clamp(Math.hypot(x-m.mx,y-m.my)/.24));
  return [x+ox/Math.max(.25,ws)*pin,y+oy/Math.max(.25,ws)*pin];
 }
 livingSamples[t]={sprite:m.key,joints:joints.map((j,i)=>({name:livingNames[i],parent:livingParents[i],x:+j[0].toFixed(4),y:+j[1].toFixed(4)})),squash:+v.sy.toFixed(3),recoil:+v.recoil.toFixed(3),reaction:p.reactionStage||null,status:p.status||null,rigid:!!p.rigid,scaleX:+v.sx.toFixed(3),scaleY:+v.sy.toFixed(3),light:0};
 return {warp,v,joints,contact};
}
function livingTexture(t,m){
 const key=t+'/'+m.key;if(livingTextures.has(key))return livingTextures.get(key);
 const b=m.b,iw=b[4]-b[2],ih=b[5]-b[3],scale=340/Math.max(iw,ih),s=document.createElement('canvas');s.width=Math.round(iw*scale);s.height=Math.round(ih*scale);
 s.getContext('2d').drawImage(m.im,b[2],b[3],iw,ih,0,0,s.width,s.height);
 if(livingTextures.size>=32)livingTextures.delete(livingTextures.keys().next().value);livingTextures.set(key,s);return s;
}
function livingEmission(a,dt){
 if(!a||!living.fx||!living.light)return 0;
 let charge=a.s.tier===2?.55*skillPulse(dt,360,a.hitTimes[0]-300,a.hitTimes[0]):.36*skillPulse(dt,a.hitTimes[0]-260,a.hitTimes[0]-75,a.hitTimes[0]);
 let hit=Math.max(...a.hitTimes.map((h,i)=>skillPulse(dt,h-70,h+18,h+(i===a.hitTimes.length-1&&a.s.tier===2?470:220))*(i===a.hitTimes.length-1&&a.s.tier===2?1.13:.91)));
 return Math.min(1.2,charge+hit);
}
function livingTriangle(ctx,img,s,d){
 const [p,q,r]=s,[P,Q,R]=d,ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],det=ax*by-ay*bx;if(Math.abs(det)<1e-7)return;
 const a=((Q[0]-P[0])*by-(R[0]-P[0])*ay)/det,b=((Q[1]-P[1])*by-(R[1]-P[1])*ay)/det,cc=((R[0]-P[0])*ax-(Q[0]-P[0])*bx)/det,e=((R[1]-P[1])*ax-(Q[1]-P[1])*bx)/det;
 const tx=P[0]-a*p[0]-cc*p[1],ty=P[1]-b*p[0]-e*p[1];
 const center=[(P[0]+Q[0]+R[0])/3,(P[1]+Q[1]+R[1])/3];
 const grow=v=>{const dx=v[0]-center[0],dy=v[1]-center[1],l=Math.hypot(dx,dy)||1;return[v[0]+1.35*dx/l,v[1]+1.35*dy/l]};
 const [x,y,z]=d.map(grow);ctx.save();ctx.beginPath();ctx.moveTo(...x);ctx.lineTo(...y);ctx.lineTo(...z);ctx.closePath();ctx.clip();ctx.transform(a,b,cc,e,tx,ty);ctx.drawImage(img,0,0);ctx.restore();
}

function livingPet(t,p,a,type=null){
 const m=livingFrame(t,p,type);if(!m)return skillPet(t,p);
 const {warp,v,joints,contact}=livingSkin(t,p,m,a),src=livingTexture(t,m),pad=22,w=src.width,h=src.height;
 let dst=livingScratch[t];if(!dst)dst=livingScratch[t]=document.createElement('canvas');if(dst.width!==w+2*pad||dst.height!==h+2*pad){dst.width=w+2*pad;dst.height=h+2*pad;}
 const ctx=dst.getContext('2d');ctx.clearRect(0,0,dst.width,dst.height);if(p.rigid||p.reactionStage||p.skillSprite||!living.motion||reduced()){ctx.drawImage(src,pad,pad);}else{const N=7,grid=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){let x=i/N,y=j/N,xy=warp(x,y);grid.push({s:[x*w,y*h],d:[xy[0]*w+pad,xy[1]*h+pad]});}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=grid[j*(N+1)+i],b=grid[j*(N+1)+i+1],c=grid[(j+1)*(N+1)+i+1],d=grid[(j+1)*(N+1)+i];for(const tri of [[a,b,c],[a,c,d]])livingTriangle(ctx,src,tri.map(j=>j.s),tri.map(j=>j.d));}
 }
 livingSamples[t].bodyWidth=+m.w.toFixed(3);livingSamples[t].bodyHeight=+m.h.toFixed(3);livingSamples[t].referenceHeight=+bodyHeight(t).toFixed(3);
 const baseE=livingEmission(a,a?sim-a.t:0),mom=a?impactMoment(a,sim-a.t):null,focus=a&&(mom.age<0||mom.age>280)?a.team:a?other(a.team):null,e=baseE*(focus===t?1:.62);
 if(e>.005){ctx.save();ctx.globalCompositeOperation='source-atop';let fromLeft=t==='cat',grad=ctx.createLinearGradient(fromLeft?0:dst.width,0,fromLeft?dst.width:0,dst.height*.25);let [rgb,white]=impactColor(a);grad.addColorStop(0,'rgba('+white+','+Math.min(.62,e*.62)+')');grad.addColorStop(.20,'rgba('+rgb+','+Math.min(.40,e*.42)+')');grad.addColorStop(.55,'rgba('+rgb+','+(e*.12)+')');grad.addColorStop(1,'rgba('+rgb+',0)');ctx.fillStyle=grad;ctx.fillRect(0,0,dst.width,dst.height);ctx.restore();}
 livingSamples[t].light=+e.toFixed(3);
 g.save();g.translate(p.x+(contact?0:v.shift),p.y-p.lift);g.scale(p.skillFlip?-1:1,aspectFix());g.rotate(contact?0:v.angle);g.scale(contact?1:v.sx,contact?1:v.sy);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const px=m.w*pad/w,py=m.h*pad/h;g.drawImage(dst,-m.w*m.px-px,-m.h*m.py-py,m.w+2*px,m.h+2*py);
 if(living.rig){let pos=j=>[(j[0]-m.px)*m.w,(j[1]-m.py)*m.h];g.lineWidth=1.0;g.strokeStyle='#d7fbff';g.fillStyle='#ffeb8a';for(let i=0;i<joints.length;i++){let [x,y]=pos(joints[i]);if(livingParents[i]>=0){g.beginPath();g.moveTo(...pos(joints[livingParents[i]]));g.lineTo(x,y);g.stroke();}g.beginPath();g.arc(x,y,2.1,0,TAU);g.fill();}}
 g.restore();
}
impact=function(a,i){livingOldImpact(a,i);if(labMode==='new'&&living.motion&&!reduced()){if(!living.hold){freeze=0;return;}let melee=skillMelee.has(skillKey(a)),last=i===a.hitTimes.length-1;freeze=Math.max(freeze,a.blocked?68: last&&a.s.tier===2?100:melee?(last?65:38):last?58:34);}};
function livingRenderIdle(){
 g.setTransform(c.width/W,0,0,c.height/H,0,0);duoCinematicBackdrop(null);
 const preview=!labLast,kind=duoPreview,phase=sim%4800;
 const idleKeys={idle:'new/neutral',focus:'new/focus',attack:'new/release',surprise:'new/surprise',angry:'angry'};
 for(const t of ['dog','cat']){
  let key=preview?(idleKeys[kind]||'new/neutral'):'new/neutral';if(key==='new/neutral')key=r82Idle(t,sim);
  // One short exchange; no arbitrary pose rolling, no victory pose during active combat.
  if(preview&&kind==='banter'){
   if(phase>=350&&phase<1250)key=t==='dog'?'new/smug':'new/focus';
   else if(phase>=1250&&phase<2050)key=t==='dog'?'new/neutral':'angry';
   else if(phase>=2050&&phase<3200)key=t==='cat'?'new/smug':'new/surprise';
  }
  let p={x:preview?(t==='dog'?W*.28:W*.74):anchor[t],y:preview?H*.79:groundY,w:t==='dog'?165.6*LAIKY_SIZE_MULTIPLIER:133,lift:0,key,canonical:true};
  shadow(p.x,p.y+2,p.w,.49);livingPet(t,p,null);if(preview)label(t==='dog'?'LAIKY':'MƠ',p.x,p.y+26,13,t==='dog'?'#a4f1ff':'#ffb29b',1);
 }
}

render=function(){
 if(labMode!=='new'||!ready||!duoReady||!skillReady||!bodyAtlasReady)return livingOldRender();
 if(!action)return labOriginalRender();
 const a=action;if(a.kind!=='attack')return livingOldRender();
 const dt=sim-a.t,ps={dog:skillPose('dog',a),cat:skillPose('cat',a)},rp={dog:impactReaction('dog',ps.dog,a),cat:impactReaction('cat',ps.cat,a)},age=a.impacts.length?sim-a.impacts.at(-1):9999,e=livingEmission(a,dt),ult=a.s.tier===2;
 g.setTransform(c.width/W,0,0,c.height/H,0,0);duoCinematicBackdrop(a);
 let shake=living.camera&&age>=0&&age<170?Math.sin(age*.084)*(1-age/170)*(ult&&a.done===a.hitTimes.length?3.7:2.1):0;
 g.save();g.translate(shake,shake*.21);
 // R9.3: darken the same arena only; no stage-wide color wash.
 if(living.fx){skillFX(a,ps,dt,true);impactExtra(a,ps,dt,true);statusFX(other(a.team),rp[other(a.team)],a,dt,true);}
 for(const t of ['dog','cat']){const p=rp[t];shadow(p.x,p.y+1,p.w*(1-Math.min(.22,p.lift*.01)),.39);}
 if(living.fx)skillGhosts(a,ps,dt);
 for(const t of [other(a.team),a.team])livingPet(t,rp[t],a);
 if(living.fx){skillFX(a,ps,dt,false);impactExtra(a,ps,dt,false);statusFX(other(a.team),rp[other(a.team)],a,dt,false);if(R7_READY)r7StoredShield(a,ps);if(R84_READY)for(const t of ['dog','cat'])r8Shield(t,ps[t],a);}
 particles=particles.filter(p=>sim-p.t<p.life);floaters=floaters.filter(f=>sim-f.t<850);
 if(living.fx){for(const f of floaters){if(sim<f.t||sim-f.t>440)continue;let u=(sim-f.t)/440;label(f.txt,f.x,f.y-35*out(u),Math.min(f.size,14)*(1+.07*Math.exp(-u*12)),f.col,clamp((1-u)*3));}if(combo>1&&a.done>0)label(combo+' HIT',W/2,H*.23,17,a.crit?'#ffe4a8':C[a.team],.95);}
 if(duoStage()==='blocked'){let k=dt-a.hitTimes[0],p=ps[a.team],m=r81Metrics(a.team,'new/neutral',p);if(k>=240)duoSpeak(a);label(k<240?'?!':'CHỜ ĐÓ MÁ!',p.x,p.y-p.lift-m.h*aspectFix()-16,k<240?18:13,'#fff1d2',1);}
 if(a.isCounter&&dt<600)label('PHẢN ĐÒN!',W/2,H*.18,18,'#ffe6a8',1-Math.max(0,(dt-450)/150));
 g.restore();label(a.s.name.toUpperCase(),W/2,H*.105,12,a.team==='dog'?'#c3efff':'#ffdbc1',.94);
};
function livingSet(opts={}){for(const k of Object.keys(living))if(typeof opts[k]==='boolean')living[k]=opts[k];render();}

// R8.9: presentation director, independent of combat ledger and original hit clock.
function impactKind(a){const id=a.s.id;if(['dash','claw','mirror'].includes(id))return 'body';if(['storm','thunder'].includes(id))return 'electric';if(id==='steal')return a.team==='dog'?'ice':'shadow';if(id==='illusion')return 'shadow';return a.team==='dog'?'ice':'fire';}
const impactColors={body:['255,213,143','255,249,220','#ffe0aa'],electric:['135,180,255','235,247,255','#9eebff'],ice:['43,199,255','227,255,255','#9df3ff'],fire:['255,91,30','255,246,185','#ffad45'],shadow:['179,77,255','251,220,255','#d3a0ff'],shield:['95,220,255','230,251,255','#c9f8ff']};
function impactColor(a){return impactColors[a.blocked?'shield':impactKind(a)];}
function impactMoment(a,dt){let i=-1;for(let j=0;j<a.hitTimes.length;j++)if(dt>=a.hitTimes[j])i=j;let h=i<0?a.hitTimes[0]:a.hitTimes[i],age=dt-h;return {i,h,age,final:i===a.hitTimes.length-1};}
// Visual statuses are derived only from the confirmed timeline; never write ledger, hit count or shield.
function impactReaction(t,p,a){
 if(!a||a.kind!=='attack'||a.blocked||t===a.team)return p;
 const dt=sim-a.t,{age,final}=impactMoment(a,dt),id=a.s.id,family=impactKind(a),d=dir(a.team),q={...p},last=a.hitTimes.at(-1),first=a.hitTimes[0];
 let stage='neutral',status='',s=0,hop=0,roll=0,rigid=false;
 if(age<0){
  if(a.team==='cat'&&['mirror','illusion'].includes(id)&&dt>=first-170){stage='new/surprise';status='confused';roll=.035*Math.sin(dt*.022);}
  else return p;
 }else if(id==='frostwall'){
  if(dt<last+235){stage='new/surprise';status='frozen';rigid=true;q.x=anchor[t];q.y=groundY;q.lift=0;q.labRot=0;}
  else if(dt<last+405){stage='new/flinch';status='thaw';s=3*Math.sin((dt-last-235)*.06)*Math.exp(-(dt-last-235)/90);}
  else if(dt<last+520){stage='new/focus';status='recovery';}
 }else if(final&&a.s.tier===2){
  if(age<80){stage='recoil';status=id==='iceult'?'blizzard':'burn';s=skillEase(age/80)*12;hop=skillEase(age/80)*8;roll=d*.10;}
  else if(age<225){stage='fall';status='knockdown';s=12+skillEase((age-80)/145)*13;hop=9*Math.sin(Math.PI*(age-80)/145);roll=d*.12;}
  else if(age<390){stage='dizzy';status='dizzy';s=25;}
  else if(age<535){stage='rise';status='recovery';s=25*(1-skillEase((age-390)/145));}
  else if(age<620){stage='new/disappointed';status='recovery';}
 }else if(['storm','thunder'].includes(id)){
  if(age<185){stage='recoil';status='shocked';rigid=true;s=4+3*Math.sin(age*.14);hop=2+3*Math.abs(Math.sin(age*.10));roll=d*.055*Math.sin(age*.105);}
  else if(age<300){stage=id==='thunder'?'brace':'new/flinch';status='stunned';s=5*(1-skillEase((age-185)/115));roll=d*.025*Math.sin(age*.055);}
  else if(age<405&&final){stage='new/focus';status='recovery';}
 }else if(id==='steal'){
  if(age<180){stage='new/surprise';status='drained';s=-5*skillPulse(age,0,60,190);hop=2*skillPulse(age,0,50,170);roll=-d*.045;}
  else if(age<340){stage='new/disappointed';status='drained';roll=-d*.018;}
  else if(age<410&&final){stage='new/focus';status='recovery';}
 }else if(a.team==='cat'&&['mirror','illusion'].includes(id)){
  if(age<110){stage='new/surprise';status='confused';s=6*skillEase(age/110);roll=(a.hitTimes.indexOf(dt-age)%2?-1:1)*.065;}
  else if(age<260){stage='new/flinch';status='confused';roll=Math.sin(age*.07)*.028;}
  else if(age<360&&final){stage='new/focus';status='recovery';}
 }else if(family==='fire'){
  if(age<100){stage='recoil';status=id==='firetail'?'whiplash':'burn';s=skillEase(age/85)*(id==='firetail'?12:7);hop=skillEase(age/85)*(id==='meteor'?3:6);roll=d*(id==='firetail'?.12:.07);}
  else if(age<225){stage=id==='firetail'?'land':'new/flinch';status=id==='firetail'?'whiplash':'burn';s=7*(1-skillEase((age-100)/125));hop=3*(1-skillEase((age-100)/125));roll=d*.04;}
  else if(age<330){stage='brace';status='recovery';}
 }else if(family==='ice'){
  if(age<95){stage='new/flinch';status=id==='iceult'?'blizzard':'chilled';s=skillEase(age/95)*5;roll=d*.035;}
  else if(age<285){stage='brace';status=id==='iceult'?'blizzard':'chilled';roll=.018*Math.sin(age*.065);}
  else if(age<390&&final){stage='new/focus';status='recovery';}
 }else{
  if(age<85){stage=id==='dash'?'recoil':'new/flinch';status=id==='dash'?'knockback':'swipe';s=skillEase(age/85)*(id==='dash'?14:8);hop=skillEase(age/85)*(id==='dash'?8:2);roll=d*(id==='dash'?.12:.055);}
  else if(age<200){stage=id==='dash'?'land':'brace';status=id==='dash'?'knockback':'swipe';s=8*(1-skillEase((age-85)/115));hop=3*(1-skillEase((age-85)/115));roll=d*.045;}
  else if(age<310){stage=id==='dash'?'rise':'new/focus';status='recovery';}
 }
 if(stage==='neutral')return p;
 q.key=stage;q.skillSprite=undefined;q.reactionStage=stage;q.status=status;q.rigid=rigid;q.canonical=true;
 const m=r81Metrics(t,stage,q),lo=m.w*m.pivotX+10,hi=W-m.w*(1-m.pivotX)-10;
 q.x=lo<hi?clamp(q.x+d*s,lo,hi):W/2; if(status!=='frozen'){q.lift=Math.max(0,p.lift+hop);q.labRot=roll;}
 return q;
}
const statusLabels={frozen:'ĐÓNG BĂNG',thaw:'BĂNG VỠ',shocked:'ĐIỆN GIẬT',stunned:'CHOÁNG',burn:'BỎNG RÁT',whiplash:'QUẬT VĂNG',confused:'HOANG MANG',drained:'MẤT ĐIỂM',chilled:'RÉT BUỐT',blizzard:'BÃO TUYẾT',knockdown:'NGÃ',dizzy:'CHOÁNG',knockback:'VĂNG LÙI',swipe:'TRÚNG VẢ',recovery:'HỒI THẾ'};
function statusFX(t,p,a,dt,behind){
 if(!living.fx||!p.status||a.blocked)return;
 const m=livingFrame(t,p,null);if(!m)return;
 const f=aspectFix(),x=p.x,y=p.y-p.lift,w=m.w,h=m.h,mid=y-h*f*.5,age=impactMoment(a,dt).age,last=a.hitTimes.at(-1);
 if(p.status==='frozen'||p.status==='thaw'){
  const thaw=p.status==='thaw',u=thaw?clamp((dt-last-235)/170):0,alpha=thaw?1-u:Math.min(1,.33+(dt-a.hitTimes[0])/90);
  const rw=w*.57,rh=h*1.03,top=-rh,bottom=2;
  g.save();g.translate(x,y);g.scale(1,f);g.globalAlpha=alpha;g.lineJoin='round';
  const shell=[[-rw*.82,bottom],[-rw,-rh*.24],[-rw*.93,-rh*.76],[-rw*.50,top],[rw*.48,top-3],[rw*.92,-rh*.73],[rw,-rh*.22],[rw*.68,bottom]];
  const path=()=>{g.beginPath();shell.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();};
  if(behind){let grad=g.createLinearGradient(-rw,top,rw,bottom);grad.addColorStop(0,'rgba(165,238,255,.63)');grad.addColorStop(.65,'rgba(38,149,214,.22)');grad.addColorStop(1,'rgba(182,246,255,.4)');path();g.fillStyle=grad;g.fill();g.strokeStyle='#8be8ff';g.lineWidth=2.1;g.stroke();}
  else if(!thaw){path();g.fillStyle='rgba(119,213,244,.11)';g.fill();g.strokeStyle='rgba(210,252,255,.72)';g.lineWidth=1.45;g.stroke();g.fillStyle='rgba(234,255,255,.20)';g.beginPath();g.moveTo(-rw*.9,-rh*.75);g.lineTo(-rw*.48,top);g.lineTo(-rw*.23,-rh*.41);g.lineTo(-rw*.77,bottom);g.closePath();g.fill();g.strokeStyle='rgba(203,248,255,.85)';g.lineWidth=1.25;g.beginPath();g.moveTo(rw*.48,top-3);g.lineTo(rw*.71,-rh*.43);g.lineTo(rw*.68,bottom);g.stroke();
   if(dt>=last+125){g.strokeStyle='#ecfbff';g.lineWidth=1.7;g.beginPath();g.moveTo(rw*.8,-rh*.66);g.lineTo(rw*.46,-rh*.53);g.lineTo(rw*.63,-rh*.37);g.lineTo(rw*.21,-rh*.19);g.moveTo(rw*.46,-rh*.53);g.lineTo(rw*.18,-rh*.64);g.stroke();}}
  g.restore();if(thaw&&!behind)for(let i=0;i<9;i++){let a1=i*2.4;shard(x+Math.cos(a1)*(w*.4+u*42),mid+Math.sin(a1)*(h*.45+u*20)*f,4+4*(1-u),a1+u,'#b6f0ff',1-u);}
  if(behind)labGroundRing(x,y,w*.58,'#9cefff',alpha*.8,2.4);return;
 }
 if(p.status==='shocked'){
  let strength=.8*(1-age/230);if(behind){impactPool(x,mid,Math.max(w,h)*.58,'92,177,255',strength*.55);return;}
  // Two short, bounded pulses, with body-scale arcs rather than full-screen strobe.
  for(let k=0;k<3;k++){let pts=[],phase=age*.026+k*2.1;for(let j=0;j<=7;j++){let a1=phase+j*.38,rr=1+(j%2?-.13:.12);pts.push([x+Math.cos(a1)*w*.48*rr,mid+Math.sin(a1)*h*.43*f*rr]);}line(pts,'#4198ef',4.2,strength*.5);line(pts,'#d9f9ff',1.6,strength);}
  return;
 }
 if(behind)return;
 if(p.status==='dizzy'||p.status==='confused'){
  for(let j=0;j<3;j++){let a1=j*TAU/3+dt*.005,xx=x+Math.cos(a1)*w*.25,yy=y-h*f*.96-8+Math.sin(a1)*5*f;impactSpark(xx,yy,6,a1,'#ffe7a3',.78);}
 }else if(p.status==='burn'||p.status==='whiplash'){
  for(let j=0;j<3;j++){let u=clamp(age/260),xx=x+(j-1)*w*.26+Math.sin(j*4+age*.02)*5,yy=y-(h*.38+u*24+j*5)*f;impactSpark(xx,yy,5,Math.PI*.5,'#ffc779',1-u);}
 }else if(p.status==='chilled'||p.status==='blizzard'){
  for(let j=0;j<3;j++){let q=clamp(age/300);shard(x+(j-1)*w*.28+q*10,y-(h*.43+j*7-q*20)*f,3.4,j+q,'#b5faff',1-q);}
 }
}
function impactPool(x,y,r,rgb,e,flat=false){
 g.save();g.translate(x,y);g.scale(1,flat?.28*aspectFix():aspectFix());let gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,'rgba('+rgb+','+Math.min(.9,e)+')');gr.addColorStop(.28,'rgba('+rgb+','+(e*.57)+')');gr.addColorStop(.72,'rgba('+rgb+','+(e*.13)+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
function impactLightStage(a,ps,dt,e){
 if(!living.light||!living.fx||e<=.002)return;
 let [rgb,white]=impactColor(a),m=impactMoment(a,dt),p=ps[a.team],tar=ps[other(a.team)],o=skillPoint(a.team,p),aim=skillTarget(other(a.team),tar),cast=m.age<0||m.age>280;
 // Contrast creates a focal point; local bloom lands at muzzle or hit, not in a blanket tint.
 g.save();g.fillStyle='rgba(3,10,28,'+Math.min(.36,e*.28)+')';g.fillRect(0,0,W,H);g.globalCompositeOperation='screen';
 let x=cast?o.x:aim.x,y=cast?o.y:aim.y;
 impactPool(x,y,cast?90:m.final&&a.s.tier===2?145:105,rgb,Math.min(.84,e*.76));
 impactPool(cast?p.x:tar.x,cast?p.y:tar.y,cast?90:120,rgb,Math.min(.9,e*.87),true);
 impactPool(x,y,cast?38:44,white,Math.min(.6,e*.38));
 g.restore();
}
function impactSpark(x,y,r,ang,col,alpha){g.save();g.translate(x,y);g.scale(1,aspectFix());g.rotate(ang);g.globalAlpha=alpha;g.fillStyle=col;g.beginPath();g.moveTo(-r,0);g.lineTo(-r*.12,-r*.18);g.lineTo(r,0);g.lineTo(-r*.12,r*.18);g.closePath();g.fill();g.restore();}
function impactArc(x,y,r,ang,rgb,white,a){
 g.save();g.translate(x,y);g.scale(1,aspectFix());g.rotate(ang);g.globalAlpha=a;
 let grad=g.createLinearGradient(-r,-r,r,r);grad.addColorStop(0,'rgba('+rgb+',0)');grad.addColorStop(.4,'rgba('+rgb+',.85)');grad.addColorStop(.76,'rgba('+white+',1)');grad.addColorStop(1,'rgba('+rgb+',0)');
 g.fillStyle=grad;g.beginPath();g.moveTo(-r*.8,r*.45);g.quadraticCurveTo(-r*.1,-r*1.2,r*.9,-r*.2);g.quadraticCurveTo(r*.01,-r*.64,-r*.8,r*.45);g.fill();g.restore();
}
function impactExtra(a,ps,dt,behind){
 if(!living.fx)return;
 const fam=impactKind(a),[rgb,white,col]=impactColor(a),p=ps[a.team],tar=ps[other(a.team)],o=skillPoint(a.team,p),target=skillTarget(other(a.team),tar),d=dir(a.team),f=aspectFix(),z=skillTiming(a,dt);
 const wind=skillPulse(dt,z.h-180,z.h-38,z.h);
 // Small ordinary skills need a visible origin cue, not only damage labels.
 if(!behind&&wind>0&&!['dash','claw','mirror','firetail','illusion'].includes(a.s.id)){
  impactPool(o.x,o.y,22+9*wind,rgb,wind*.65);
  g.save();g.translate(o.x,o.y);g.scale(1,f);g.strokeStyle='rgba('+white+','+wind*.95+')';g.lineWidth=1.6;g.beginPath();g.arc(0,0,8+6*wind,-1.2,4.5);g.stroke();g.restore();
 }
 for(let i=0;i<a.hitTimes.length;i++){
  const age=dt-a.hitTimes[i],ult=a.s.tier===2&&i===a.hitTimes.length-1;if(age<0||age>(ult?440:260))continue;
  const u=clamp(age/(ult?440:260)),fade=(1-u)**1.25,size=ult?1.5:1,x=target.x,y=target.y;
  if(behind){
   const radius=(14+u*(ult?104:61))*size;
   labGroundRing(tar.x,tar.y+2,radius,col,fade*.76,2.3);
   if(fam==='body'||fam==='fire'){g.save();g.globalAlpha=fade*.45;g.fillStyle=fam==='fire'?'#e37539':'#d6b99a';for(let k=0;k<4;k++){let r=7+10*u,dx=(k-1.5)*(13+27*u);g.beginPath();g.ellipse(tar.x+dx,tar.y-4-u*10*f,r,r*.38*f,0,0,TAU);g.fill();}g.restore();}
   continue;
  }
  if(age<100){let a1=(1-age/100)*.9;impactPool(x,y,25*size+age*.12,white,a1*.55);impactSpark(x,y,28*size,0,'rgba('+white+',1)',a1);impactSpark(x,y,19*size,Math.PI*.5,'rgba('+white+',1)',a1*.8);}
  if(a.blocked){impactArc(x,y,(28+u*20)*size,d*.4,rgb,white,fade*.83);continue;}
  if(fam==='body'||a.s.id==='firetail'||fam==='shadow'){impactArc(x,y,(28+u*25)*size,(d<0?Math.PI:0)+i*.45,rgb,white,fade*.92);if(a.s.id!=='dash')impactArc(x+d*7,y+9*f,(20+u*23)*size,d*.6+i*.5,rgb,white,fade*.55);}
  for(let k=0;k<(ult?8:5);k++){
   let ang=(k*TAU/(ult?8:5))+.27*i+.18,dist=(11+u*(ult?82:48))*size,xx=x+Math.cos(ang)*dist,yy=y+Math.sin(ang)*dist*f;
   if(fam==='ice')shard(xx,yy,(4+4*(1-u))*size,ang,col,fade*.84);
   else if(fam==='electric'){let ex=xx+Math.cos(ang)*12,ey=yy+Math.sin(ang)*12*f;line([[xx,yy],[xx+3,yy-7*f],[ex,ey]],col,2.5,fade*.9);}
   else impactSpark(xx,yy,(7+8*(1-u))*size,ang,col,fade*.8);
  }
 }
 // Recovering elemental effects follow the defender, never the static strike point.
 const moment=impactMoment(a,dt),age=moment.age;
 if(!behind&&!a.blocked&&age>80&&age<320&&fam==='ice'){
  let q=(age-80)/240;for(let j=0;j<3;j++)shard(tar.x+(j-1)*23+q*d*12,tar.y-(24+j*8-q*34)*f,4+q,age*.013+j,'#93e7ff',1-q);
 }
 if(!behind&&!a.blocked&&age>100&&age<330&&fam==='fire'){
  let q=(age-100)/230;for(let j=0;j<3;j++)impactSpark(tar.x+(j-1)*16,tar.y-(28+q*25+j*5)*f,6,Math.PI/2,'#ffbc63',(1-q)*.66);
 }
}
function impactVoiceBind(){
 for(const t of ['dog','cat'])$('voice-preview-'+t).onclick=()=>{
  skillStopVoice();let status=$('voice-preview-status'),file=skillVoiceFiles[t]||labFiles['duo/voice-'+t+'-block.mp3'];
  if(file){try{skillVoicePlaying=new Audio(file);skillVoicePlaying.play().then(()=>status.textContent='Đang phát file '+t).catch(()=>status.textContent='Không thể phát file.');}catch{}return;}
  try{const ss=window.speechSynthesis,vs=ss?.getVoices().filter(v=>v.localService&&/^vi([-_]|$)/i.test(v.lang))||[];if(!vs.length){status.textContent='Máy chưa có voice tiếng Việt cục bộ; hãy nhập MP3 riêng.';return;}
   const u=new SpeechSynthesisUtterance(t==='dog'?'Ủa? Ê ê! Chờ đó má!':'Non lắm cưng. Chờ... đó má!');u.lang='vi-VN';u.voice=vs[t==='cat'&&vs.length>1?1:0];u.pitch=t==='dog'?1.38:.86;u.rate=t==='dog'?1.2:.87;ss.speak(u);status.textContent='Giọng thử '+(t==='dog'?'Laiky · nhanh, sáng':'Mơ · chậm, sắc');
  }catch{status.textContent='Chưa có hỗ trợ voice trên thiết bị.';}
 };
}

// R9.2 — Fixed pixel density and painted impact atlas. Presentation only.
const body90Metrics=r81Metrics,body90SkillMeasure=skillMeasure,body90Dynamics=livingDynamics;
const bodyAtlas={},bodyAtlasNames=['ice','electric','fire','physical'];
let bodyAtlasReady=false,bodyAtlasError='';
Promise.all(bodyAtlasNames.map(n=>duoLoad('impact-'+n+'.png'))).then(ims=>{
 bodyAtlasNames.forEach((n,i)=>bodyAtlas[n]=ims[i]);bodyAtlasReady=true;
}).catch(e=>{bodyAtlasError=e.message;console.error(e)});
const LAIKY_SIZE_MULTIPLIER=1.18*1.05;
function bodyHeight(t){return (t==='dog'?150*1.05:118)*arenaPetScale;}
// Preserve Laiky as the visibly larger boss, but leave more room around both.
anchor.dog=103;
const r93PoseHeight={crouch:.84,pounce:.80,swipe:.91,brace:.86,fall:.76,dizzy:.67,land:.91,rise:.79,cheer:1.02,cast:.97,angry:.98,'new/ult-prepare':.89,'new/ult-charge':.95,'new/ult-release':.98,'new/ult-recover':1};
r81Metrics=function(t,key,p){
 if(labMode!=='new')return body90Metrics(t,key,p);
 const b=R8_BOUNDS[t+'/'+key]||R8_BOUNDS[t+'/new/neutral'];
 const h=bodyHeight(t)*(r93PoseHeight[key]??1);
 const [pivotX,pivotY,hitX,hitY]=R82_MARKS[t][key]||R82_MARKS[t]['new/neutral'];
 return {b,w:h*(b[4]-b[2])/(b[5]-b[3]),h,pivotX,pivotY,hitX,hitY};
};
// Each separately authored melee frame has a fixed source-density calibration,
// preserving the source aspect ratio. No dynamic fit, stretch or squash.
const bodyMeleeHeight={dog:{'dash-wind':.79,'dash-hit':.71,'dash-skid':.78,'paw-hit':.94},cat:{'paw-wind':.98,'paw-hit':.94,'tail-wind':.96,'tail-hit':.96}};
skillMeasure=function(t,s,p){
 let m=body90SkillMeasure(t,s,p);if(!m||labMode!=='new')return m;
 const h=bodyHeight(t)*(bodyMeleeHeight[t][s]||1);return {...m,h,w:h*m.im.width/m.im.height};
};
livingDynamics=function(t,p,a,clock=sim){
 const v=body90Dynamics(t,p,a,clock);if(labMode==='new'){v.sx=1;v.sy=1;if(!living.motion||reduced()){v.shift=0;v.angle=p.labRot||0;}}return v;
};
function bodyFrame(n,i,x,y,w,h,alpha=1,front=false){
 const im=bodyAtlas[n];if(!im||alpha<=0)return;const z=action?.kind==='attack'&&action.team==='dog'?1.05:1;w*=z;h*=z;
 const sw=im.width/2,sh=im.height/2,ix=i%2*sw,iy=Math.floor(i/2)*sh;
 g.save();g.globalAlpha=clamp(alpha);g.translate(x,y);g.scale(1,aspectFix());g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(front){g.beginPath();g.rect(-w/2,h*.20,w,h*.30);g.clip();}
 g.drawImage(im,ix,iy,sw,sh,-w/2,-h/2,w,h);g.restore();
}
const body90Status=statusFX;
statusFX=function(t,p,a,dt,behind){
 if(labMode!=='new')return body90Status(t,p,a,dt,behind);
 if(!living.fx||a.blocked||!bodyAtlasReady)return;
 const mom=impactMoment(a,dt),age=mom.age,last=a.hitTimes.at(-1),f=aspectFix(),id=a.s.id;
 if(age<0)return;
 const H=bodyHeight(t),m=livingFrame(t,p,null),x=p.x,y=p.y-p.lift;
 let family=impactKind(a);if(family==='body')family='physical';
 if(family==='shadow')return;
 let big=mom.final&&a.s.tier===2,limit=big?430:280,frame,alpha,w,h,cy;
 if(id==='frostwall'){
  if(dt>last+420)return;
  frame=dt<a.hitTimes[0]+85?0:dt<last+125?1:dt<last+235?2:3;
  alpha=frame===3?1-clamp((dt-last-235)/185):1;
  // Shell is behind the pet; paint only the lower rim in foreground.
  w=H*1.91;h=w*2/3;cy=y-H*.54*f;
  if(behind)bodyFrame('ice',frame,x,cy,w,h,alpha);
  else bodyFrame('ice',frame,x,cy,w,h,alpha*.95,true);return;
 }
 if(age>=limit)return;
 const u=age/limit;frame=Math.min(3,Math.floor(u*4));alpha=frame===3?clamp((1-u)*4):1;
 if(family==='ice'){
  // Breath and blizzard do not imply a solid freeze cage.
  frame=u<.54?0:3; w=H*(big?2.06:1.38);h=w*2/3;cy=y-H*.40*f;
  if(behind)bodyFrame('ice',frame,x,cy,w,h,alpha);
  else bodyFrame('ice',frame,x,cy,w,h,alpha*.8,true);
 }else if(family==='electric'){
  w=H*1.8;h=w*2/3;cy=y-(m?.h||H)*.50*f;
  if(!behind)bodyFrame('electric',frame,x,cy,w,h,alpha*.93);
 }else if(family==='fire'){
  w=H*(big?2.12:1.82);h=w*2/3;cy=y-H*.40*f;
  if(behind)bodyFrame('fire',frame,x,cy,w,h,alpha);
  else if(frame===0)bodyFrame('fire',frame,x,cy,w,h,alpha*.85);
  else bodyFrame('fire',frame,x,cy,w,h,alpha,true);
 }else if(!behind){
  let aim=skillTarget(t,p);w=H*(big?1.75:1.28);h=w*2/3;
  bodyFrame('physical',frame,aim.x,aim.y,w,h,alpha*.95);
 }
};
const body90Extra=impactExtra;
impactExtra=function(a,ps,dt,behind){if(labMode!=='new')body90Extra(a,ps,dt,behind);};
// Casts retain their authored projectile/portal textures; remove drawn impact lines.
const body90Arc=skillArc,body90Stroke=skillStroke,body90Rings=skillImpactRings;
skillArc=function(...v){if(labMode!=='new')body90Arc(...v)};
skillStroke=function(...v){if(labMode!=='new')body90Stroke(...v)};
skillImpactRings=function(...v){if(labMode!=='new')body90Rings(...v)};
const body90FX=skillFX;
skillFX=function(a,ps,dt,behind){
 if(labMode!=='new')return body90FX(a,ps,dt,behind);
 const t=a.team,id=a.s.id,p=ps[t],tar=ps[other(t)],o=skillPoint(t,p),aim=skillTarget(other(t),tar),fx=duoFX[t],f=aspectFix(),first=a.hitTimes[0],last=a.hitTimes.at(-1);
 for(let i=0;i<a.hitTimes.length;i++){
  let h=a.hitTimes[i],age=dt-h,q=0,final=i===a.hitTimes.length-1;
  if(id==='storm'&&!behind&&age>=-110&&age<130){
   const dx=aim.x-o.x,dy=(aim.y-o.y)/f;
   skillImage(skillForms.horizontal,(o.x+aim.x)/2,(o.y+aim.y)/2,Math.hypot(dx,dy)+10,38,age<0?clamp((age+110)/110):1-age/130,Math.atan2(dy,dx));
  }else if(id==='thunder'&&!behind&&age>=0&&age<220){
   skillImage(skillForms.vertical,aim.x,aim.y-78*f,final?104:80,182,(1-age/220)*.95);
  }else if(id==='meteor'&&!behind&&age>=-225&&age<0){
   q=skillEase((age+225)/225);skillImage(skillForms.meteor,lerp(aim.x+(i-1)*10+75,aim.x+(i-1)*10,q),lerp(aim.y-145*f,aim.y,q),77,85,.98);
  }else if(id==='steal'&&!behind&&age>=-220&&age<350){
   if(age>=0&&a.blocked)continue;
   q=age<0?skillEase((age+220)/220):1-skillEase(age/350);
   let x=lerp(o.x,aim.x,q),y=lerp(o.y,aim.y,q)-Math.sin(Math.PI*q)*24*f,dx=x-o.x,dy=(y-o.y)/f;
   if(t==='dog'){
    skillImage(skillForms.horizontal,(o.x+x)/2,(o.y+y)/2,Math.max(10,Math.hypot(dx,dy)),14,.48,Math.atan2(dy,dx));skillImage(skillForms.hook,x,y,32,46,.95);
   }else{skillImage(skillForms.portal,aim.x,aim.y,62,57,q*.85);skillImage(skillForms.siphon,(o.x+x)/2,(o.y+y)/2,Math.max(16,Math.abs(x-o.x)),38,.75);}
   if(age>=0)skillCoin(x,y-8*f,a.amounts[i]||0,1);
  }else if((id==='ice'||id==='fire')&&!behind&&age>=-155&&age<0){
   q=skillEase((age+155)/155);skillImage(fx.spear,lerp(o.x,aim.x,q),lerp(o.y,aim.y,q),id==='ice'?75:85,42,.97);
  }else if(id==='iceult'||id==='fireult'){
   if(i===0&&behind&&dt<first){q=skillEase((dt-350)/Math.max(1,first-650));skillImage(fx.cyclone,p.x,p.y-15*f,125,55,q*.65);}
   if(id==='iceult'&&i===0&&!behind&&dt>=first-300&&dt<first){q=skillEase((dt-first+300)/300);skillImage(fx.spear,lerp(o.x,aim.x,q),lerp(o.y,aim.y,q),150+q*45,77,.95);}
   if(id==='fireult'&&behind&&age>=-170&&age<0){q=skillEase((age+170)/170);skillImage(fx.cyclone,tar.x,tar.y-10*f,105,44,q*.65);}
  }else if(id==='firetail'&&!behind&&!a.blocked&&age>=0&&age<140){
   skillImage(skillForms.tailslash,aim.x,aim.y,102+age/10,70,1-age/140,-.14+i*.19);
  }else if((id==='mirror'||id==='illusion')&&behind&&age>=-210&&age<85){
   q=skillPulse(dt,h-210,h-80,h+85);skillImage(skillForms.portal,p.x+(id==='mirror'?28:0),p.y-36*f,76,83,q*.65);
  }
 }
};

// Keep the authored shield fitted to Laiky's enlarged body, without changing the ledger.
const body91Shield=r8Shield;
r8Shield=function(t,p,a){
 if(labMode!=='new'||t!=='dog')return body91Shield(t,p,a);
 const q=r7ShieldState(a);if(!q||q.t!==t)return;
 const im=R8_IMAGES[t+'/shield/'+q.stage];if(!im)return;
 const h=138*arenaPetScale*LAIKY_SIZE_MULTIPLIER,w=h*im.width/im.height,aim=r82TargetPoint(t,p);
 g.save();g.globalAlpha*=q.alpha;g.translate(aim.x+dir(t)*8,aim.y);g.scale(1,aspectFix());g.drawImage(im,-w/2,-h/2,w,h);g.restore();
};


// R9.6: original-resolution articulated poses. The direct mesh is drawn
// from the authored image straight into the final DPR canvas, not the old
// 340px intermediate texture. Feet and strike frames remain anchored.
function r96Triangle(im,src,dst,overlap){
 const [p,q,r]=src,[P,Q,R]=dst,ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],det=ax*by-ay*bx;
 if(Math.abs(det)<1e-8)return;
 const a=((Q[0]-P[0])*by-(R[0]-P[0])*ay)/det,b=((Q[1]-P[1])*by-(R[1]-P[1])*ay)/det,cx=((R[0]-P[0])*ax-(Q[0]-P[0])*bx)/det,d=((R[1]-P[1])*ax-(Q[1]-P[1])*bx)/det;
 const tx=P[0]-a*p[0]-cx*p[1],ty=P[1]-b*p[0]-d*p[1],mx=(P[0]+Q[0]+R[0])/3,my=(P[1]+Q[1]+R[1])/3;
 g.save();g.beginPath();
 for(let i=0;i<3;i++){const v=dst[i],dx=v[0]-mx,dy=v[1]-my,l=Math.hypot(dx,dy)||1,x=v[0]+overlap*dx/l,y=v[1]+overlap*dy/l;i?g.lineTo(x,y):g.moveTo(x,y);}
 g.closePath();g.clip();g.transform(a,b,cx,d,tx,ty);g.drawImage(im,0,0);g.restore();
}
function r96WarpNative(t,p,m,a){
 const {warp}=livingSkin(t,p,m,a),{im,b,w,h,px,py}=m;
 // 5x5 cells, with a shared vertex grid. Fine movement without hundreds of
 // tiny resamples, no global stretching and no second offscreen raster.
 const N=5,grid=[],sw=b[4]-b[2],sh=b[5]-b[3];
 const overlap=Math.min(.60,1.1/Math.max(1,Math.min(c.width/W,c.height/H*aspectFix())));
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const x=i/N,y=j/N,[u,v]=warp(x,y);
  grid.push({src:[b[2]+x*sw,b[3]+y*sh],dst:[(x+clamp((u-x)*1.35,-.024,.024)-px)*w,(y+clamp((v-y)*1.35,-.024,.024)-py)*h]});
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const A=grid[j*(N+1)+i],B=grid[j*(N+1)+i+1],C=grid[(j+1)*(N+1)+i+1],D=grid[(j+1)*(N+1)+i];
  for(const tri of [[A,B,C],[A,C,D]])r96Triangle(im,tri.map(x=>x.src),tri.map(x=>x.dst),overlap);
 }
}
const r96IdleSource=r82Idle;
r82Idle=function(t,clock){
 if(!R843_IDLE_READY||reduced())return r96IdleSource(t,clock);
 const cycle=(clock+R82_IDLE[t])%6300;
 // One consistent standing model; a short real eyelid frame rather than
 // jumping between independently drawn breathing poses.
 return cycle>=2330&&cycle<2460?'new/idle-2':'new/idle-0';
};
function r93DrawBoss(t,p,alpha=1){
 let frame=null;
 if(p.skillSprite){
  const m=skillMeasure(t,p.skillSprite,p);
  if(m)frame={im:m.im,key:p.skillSprite,b:[m.im.width,m.im.height,0,0,m.im.width,m.im.height],w:m.w,h:m.h,px:m.px,py:m.py};
 }
 if(!frame){
  const key=r8Pose(t,p),im=R8_IMAGES[t+'/'+key]||R8_IMAGES[t+'/new/neutral'];
  if(!im)return duoBasePet(t,p,alpha);
  const m=r81Metrics(t,key,p);frame={im,key,b:m.b,w:m.w,h:m.h,px:m.pivotX,py:m.pivotY};
 }
 frame.im=r97MatchPalette(t,frame.im);const {im,b,w,h,px,py}=frame,combat=action?.kind==='attack'?action:null;
 const rigid=p.skillSprite||p.rigid||p.reactionStage||!living.motion||reduced()||alpha<.99;
 g.save();g.globalAlpha=alpha;g.translate(p.x,p.y-p.lift);g.scale(p.skillFlip?-1:1,aspectFix());
 if(p.labRot&&!reduced())g.rotate(p.labRot);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(!rigid)r96WarpNative(t,p,frame,combat);
 else g.drawImage(im,b[2],b[3],b[4]-b[2],b[5]-b[3],-w*px,-h*py,w,h);
 g.restore();
}
pet=r93DrawBoss;
labPet=r93DrawBoss;
livingPet=(t,p,a)=>r93DrawBoss(t,p);
r82HitPoint=function(t,p){
 const m=r81Metrics(t,r8Pose(t,p),p);return {x:p.x+(m.hitX-m.pivotX)*m.w,y:p.y-p.lift+(m.hitY-m.pivotY)*m.h*aspectFix()};
};
// R9.7: additive art. Samples are matched to the approved standing sprite
// in luminance bands, preserving native resolution, alpha and drawn shade.
const r97ColorCache=new Map(),r97RefStats={};
function r97ColorClass(t,r,g,b,l){
 if(l<48)return -1;
 if(t==='dog'&&b-r>15&&b-g>8)return 1; // navy bandana
 if(t==='cat'&&r-g>45&&b-g>7)return 3; // raspberry bow
 if(t==='cat'&&r-g>19&&g-b>13&&r>110)return 2; // orange tabby
 if(l>118&&r>=g-5&&g>=b-7&&r-g<42&&g-b<33)return 0; // ivory fur
 return -1; // eyes, line art, mouth & all other hues are unchanged
}
function r97Stats(t,d){
 const out=Array.from({length:4},()=>Array.from({length:6},()=>[0,0,0]));
 for(let i=0;i<d.length;i+=8){if(d[i+3]<240)continue;const r=d[i],g=d[i+1],b=d[i+2],l=.2126*r+.7152*g+.0722*b,k=r97ColorClass(t,r,g,b,l);if(k<0)continue;
  const v=out[k][Math.min(5,Math.floor(l/43))];v[0]++;v[1]+=r-g;v[2]+=g-b;
 }
 return out;
}
function r97NativePixels(im){
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);return {c,ctx,p:ctx.getImageData(0,0,c.width,c.height)};
}
function r97MatchPalette(t,im){
 if(!im||!im.width||!im.height)return im;
 const reference=R8_IMAGES[t+'/new/idle-0']||R8_IMAGES[t+'/new/neutral'];if(!reference||im===reference)return im;
 let result=im;
 try{
  if(r97RefStats[t]?.src!==reference){const ref=r97NativePixels(reference);r97RefStats[t]={src:reference,stats:r97Stats(t,ref.p.data)};r97ColorCache.clear();}
  if(r97ColorCache.has(im)){const v=r97ColorCache.get(im);r97ColorCache.delete(im);r97ColorCache.set(im,v);return v;}
  const ref=r97RefStats[t].stats,{c,ctx,p}=r97NativePixels(im),d=p.data,own=r97Stats(t,d);
  const changes=own.map((bins,k)=>bins.map((v,j)=>{const q=ref[k][j];if(v[0]<25||q[0]<25)return [0,0];
   return [clamp((q[1]/q[0]-v[1]/v[0])*.72,-10,10),clamp((q[2]/q[0]-v[2]/v[0])*.72,-10,10)];}));
  if(changes.some(x=>x.some(v=>Math.abs(v[0])>.6||Math.abs(v[1])>.6))){
   for(let i=0;i<d.length;i+=4){if(d[i+3]<=12)continue;const r=d[i],gg=d[i+1],b=d[i+2],l=.2126*r+.7152*gg+.0722*b,k=r97ColorClass(t,r,gg,b,l);if(k<0)continue;
    const f=clamp(l/43-.5,0,5),lo=Math.floor(f),hi=Math.min(5,lo+1),q=f-lo;
    const x=lerp(changes[k][lo][0],changes[k][hi][0],q),y=lerp(changes[k][lo][1],changes[k][hi][1],q);
    // Constant perceived luminance. No global tint, blur or change in alpha.
    const dg=-.2126*x+.0722*y;d[i]=r+dg+x;d[i+1]=gg+dg;d[i+2]=b+dg-y;
   }ctx.putImageData(p,0,0);result=c;
  }
 }catch(e){return im;}
 if(r97ColorCache.size>=28)r97ColorCache.delete(r97ColorCache.keys().next().value);r97ColorCache.set(im,result);return result;
}
// Prioritize commonly displayed poses without delaying initial page entry.
if(typeof requestIdleCallback==='function'&&!reduced()){
 let r97WarmIndex=0;const r97WarmKeys=['new/idle-0','new/idle-2','new/neutral','new/focus','new/ult-prepare','new/ult-charge','new/ult-release','new/ult-recover','new/flinch','crouch','land','recoil'];
 const r97Warm=()=>{if(!R84_READY){requestIdleCallback(r97Warm,{timeout:2500});return;}const t=r97WarmIndex%2?'cat':'dog',key=r97WarmKeys[Math.floor(r97WarmIndex/2)];if(key&&R8_IMAGES[t+'/'+key])r97MatchPalette(t,R8_IMAGES[t+'/'+key]);if(++r97WarmIndex<r97WarmKeys.length*2)requestIdleCallback(r97Warm,{timeout:1800});};
 requestIdleCallback(r97Warm,{timeout:2500});
}
// Two new 2x2 atlases. Failure to load either never removes old effects.
const r97Portraits={},r97Depth={},r97Special={},r97PortraitURL={};
let r97PortraitReady=false,r97DepthReady=false,r97SpecialReady=false;
duoLoad('r97-cutin.png').then(im=>{for(const [row,t] of ['dog','cat'].entries()){r97Portraits[t]=[duoCut(im,0,row),duoCut(im,1,row)];}r97PortraitReady=true;}).catch(()=>{});
duoLoad('r97-depth.png').then(im=>{for(const [row,t] of ['dog','cat'].entries()){const w=Math.floor(im.width/2),h=Math.floor(im.height/2);r97Depth[t]={ring:duoRect(im,[0,row*h,w,h]),sweep:duoRect(im,[w,row*h,im.width-w,h])};}r97DepthReady=true;}).catch(()=>{});
duoLoad('r97-special.png').then(im=>{const w=Math.floor(im.width/2),h=Math.floor(im.height/2);r97Special.claw=duoRect(im,[0,0,w,h]);r97Special.dash=duoRect(im,[w,0,im.width-w,h]);r97Special.mirror=duoRect(im,[0,h,w,im.height-h]);r97Special.steal=duoRect(im,[w,h,im.width-w,im.height-h]);r97SpecialReady=true;}).catch(()=>{});
function r97Portrait(t,i){
 const k=t+'/'+i;if(r97PortraitURL[k])return r97PortraitURL[k];
 if(r97PortraitReady&&r97Portraits[t]?.[i]){const im=r97MatchPalette(t,r97Portraits[t][i]);r97PortraitURL[k]=im.toDataURL('image/png');return r97PortraitURL[k];}
 const key=t+(i?'/new/ult-release':'/new/focus');return R8_IMAGES[key]?.src||R8_IMAGES[t+'/new/neutral']?.src||'';
}
const r97OldCutin=showCutin;
showCutin=function(a){
 if(!R84_READY)return r97OldCutin(a);
 const box=$('ultimateCard'),t=a.team,first=r97Portrait(t,0),roar=r97Portrait(t,1);
 if(!first||!roar)return r97OldCutin(a);
 box.classList.add('r97-cut');box.dataset.team=t;box.dataset.crit=String(a.crit);box.dataset.out='false';box.dataset.phase='prepare';
 $('ultTier').textContent=a.crit?'TUYỆT KỸ · CHÍ MẠNG':'TUYỆT KỸ';
 $('ultBoss').textContent=nm(t).toUpperCase();$('ultName').textContent=a.s.name;
 $('ultBonus').textContent=a.isCounter?'PHẢN ĐÒN TỪ KHIÊN':a.blocked?'ĐỐI THỦ ĐANG PHÒNG THỦ':'';
 $('ultPortrait').src=reduced()?roar:first;
 box.hidden=false;box.classList.toggle('reduced',reduced());a.cutinEnd=a.crit?1250:1080;a.r97SwapAt=260;a.r97Roar=roar;
 if(a.crit)sfx('critical',.25);
};
const r97OldUpdate=update;
update=function(){
 const a=action;if(a?.r97Roar&&!a.r97Swapped&&sim-a.t>=a.r97SwapAt){a.r97Swapped=true;$('ultimateCard').dataset.phase='roar';$('ultPortrait').src=a.r97Roar;}
 r97OldUpdate();
};
// Add behind-body formation, a shallow floor reflection and directional
// foreground sweep. Original skillFX, impact atlas and damage remain intact.
const r97OldSkillFX=skillFX;
skillFX=function(a,ps,dt,behind){
 const t=a.team,p=ps[t],tar=ps[other(t)],first=a.hitTimes[0],last=a.hitTimes.at(-1),id=a.s.id,art=r97Depth[t],tier=a.s.tier,f=aspectFix(),ultimate=tier===2;
 if(r97DepthReady&&art&&living.fx&&!reduced()){
  const elemental=['storm','thunder','ice','frostwall','iceult','fire','meteor','fireult','firetail'].includes(id),charge=skillPulse(dt,Math.max(0,first-(ultimate?1300:360)),first-(ultimate?300:125),first+90);
  if(behind&&charge>0){const w=(ultimate?218:tier===1?144:110)*(elemental?1:.82);
   g.save();g.globalCompositeOperation='screen';skillImage(art.ring,p.x,p.y-6*f,w,w*.45,charge*(ultimate?.82:.46));g.restore();
  }
  if(!behind&&['ice','fire','storm','iceult','fireult'].includes(id)){
   // A second, smaller directional stream follows the existing projectile.
   const nextHit=a.hitTimes.find(h=>h>=dt),lead=ultimate?300:150;
   if(nextHit!==undefined&&dt>=nextHit-lead){const u=skillEase((dt-nextHit+lead)/lead),o=skillPoint(t,p),aim=skillTarget(other(t),tar);
    const x=lerp(o.x,aim.x,u),y=lerp(o.y,aim.y,u)-Math.sin(Math.PI*u)*17*f,w=ultimate?122:72;
    g.save();g.globalCompositeOperation='source-over';skillImage(art.sweep,x,y,w,w*.54,Math.sin(Math.PI*u)*.59);g.restore();
   }
  }
  if(!a.blocked&&elemental){
   const mom=impactMoment(a,dt),age=mom.age;
   if(behind&&age>=0&&age<(ultimate?560:280)){
    const life=ultimate?560:280,u=age/life,w=(ultimate?190:115)*(1+u*.22);
    g.save();g.globalCompositeOperation='screen';skillImage(art.ring,tar.x,tar.y-3*f,w,w*.44,(1-u)*(ultimate?.70:.38));g.restore();
   }
   if(!behind&&age>=-1&&age<(ultimate?360:165)){
    const life=ultimate?360:165,u=clamp(age/life),w=(ultimate?230:tier===1?146:116)*(1+u*.18);
    const x=tar.x-dir(t)*(1-u)*25,y=tar.y-(ultimate?58:35)*f;
    g.save();g.globalCompositeOperation='source-over';skillImage(art.sweep,x,y,w,w*.54,Math.sin(Math.PI*clamp((u+.12)/1.14))*(ultimate?.98:.66));g.restore();
   }
  }
 }
 if(r97SpecialReady&&living.fx&&!reduced()){
  const D=dir(t),mom=impactMoment(a,dt),age=mom.age,aim=skillTarget(other(t),tar),o=skillPoint(t,p),next=a.hitTimes.find(h=>h>=dt),wind=next===undefined?0:skillPulse(dt,next-280,next-90,next+20);
  if(id==='dash'&&behind){
   const motion=wind||(age>=0&&age<210?1-age/210:0),w=105;
   if(motion>0){g.save();g.translate(p.x-D*24,p.y-5*f);g.scale(D,1);skillImage(r97Special.dash,0,0,w,w*.52,motion*.68);g.restore();}
  }else if(id==='claw'){
   if(!behind&&!a.blocked&&age>=0&&age<190){const u=age/190,w=118;g.save();g.translate(aim.x,aim.y);g.scale(D,1);skillImage(r97Special.claw,0,0,w,w*.72,(1-u)*.86,-.12+u*.16);g.restore();}
  }else if(id==='mirror'||id==='illusion'){
   if(behind&&wind>0)skillImage(r97Special.mirror,p.x,p.y-44*f,105,114,wind*.72,-D*.1);
   if(behind&&!a.blocked&&age>=0&&age<260){const u=age/260;skillImage(r97Special.mirror,tar.x+D*24,tar.y-45*f,88,98,(1-u)*.60,D*.16);}
  }else if(id==='steal'){
   if(behind&&wind>0)skillImage(r97Special.mirror,aim.x,aim.y,62,76,wind*.35,0);
   if(!behind&&!a.blocked&&age>=0&&age<340){
    const u=skillEase(age/340),x=lerp(aim.x,o.x,u),y=lerp(aim.y,o.y,u)-Math.sin(Math.PI*u)*18*f;
    const dx=o.x-aim.x,dy=(o.y-aim.y)/f,w=82+Math.min(35,Math.abs(dx)*.16);
    g.save();g.globalCompositeOperation='screen';skillImage(r97Special.steal,x,y,w,w*.40,(1-u)*.84,Math.atan2(dy,dx));g.restore();
   }
  }
 }
 r97OldSkillFX(a,ps,dt,behind);
};

function fromResult(r,i,t){if(r.actor_team==='dog'||r.actor_team==='cat')t=r.actor_team;const kind=r.type==='steal'||r.type==='attack'?'attack':r.type==='extra_spin'?'points':r.type;let s=null,crit=false;if(kind==='attack'){const pool=skills[t].filter(x=>r.type==='steal'?x.steal:!x.steal),id=Number(r.reward_id)||i;const rank=['critical','ultimate','strong'].includes(r.combat_rank)?r.combat_rank:null;crit=r.id==='a50'&&(rank?rank==='critical':!r.blocked&&Number(r.amount)>Number(r.base_amount||50)&&!!(r.fever||r.comeback));const ultimate=r.id==='a50'&&(rank?rank!=='strong':crit||id%2===0);const tier=r.id==='a50'?1:0;const choices=pool.filter(x=>x.tier===tier);s=r.type==='steal'?pool[0]:ultimate?pool.find(x=>x.tier===2):choices[id%choices.length];if(typeof r.skill_key==='string'&&r.skill_key.startsWith(t+'/'))s=pool.find(x=>t+'/'+x.id===r.skill_key)||s}return {kind,team:t,s,crit,isCounter:!!r.is_counter,extraSpin:r.type==='extra_spin',fever:!!r.fever,comeback:!!r.comeback,damage:Math.max(0,Number(r.amount)||0),value:r.amount,blocked:!!r.blocked,label:r.label||r.id,reward:r.reward,scores_before:r.scores_before,shields_before:r.shields_before,scores_after:r.scores_after,shields_after:r.shields_after}}
let skillSerial=0;
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||!e.data?.mpR72)return;const d=e.data;
 if(d.type==='state'){guideStateReceived=true;live=d.state||{};goldUntil=Date.now()+Math.max(0,Number(d.feverMs)||0);guideKey=String(d.guideKey||'');liveEnabled=!!d.enabled;liveBusy=!!d.busy;team=live.team==='cat'?'cat':'dog';if(!action&&!queue.length&&!revealUntil){if(live.scores)pts={...live.scores};if(live.shields)shield={...live.shields};sync()}$('liveBalance').textContent=live.logged?(live.balance_verified===false?'Lượt chưa xác minh':Number.isFinite(Number(live.balance))?Number(live.balance).toLocaleString('vi-VN')+' lượt':'Lượt —')+' · Lửa '+(live.streak??'—'):'Chưa đăng nhập';$('goldTag').hidden=Date.now()>=goldUntil;$('weekDate').textContent=live.week?'Tuần '+live.week:'Tuần đại chiến';$('liveNotice').textContent=d.hint||'';buttons();maybeGuide();}
 if(d.type==='guideAdvance'&&guideActive&&guideWaiting){guideWaiting=false;guideNextStep()}
 if(d.type==='batch'&&ready&&!action&&!queue.length&&!revealUntil){if(guideActive&&GUIDE_STEPS[guideIndex]?.id==='spin'){guideSpinWait=true;hideGuideUI()}liveBatchId=d.id;liveBusy=true;let t=d.team==='cat'?'cat':'dog';if(d.results[0]?.scores_before)pts={...d.results[0].scores_before};if(d.results[0]?.shields_before)shield={...d.results[0].shields_before};const events=d.results.map(r=>fromResult(r,skillSerial++,t));runGacha(events);}
 if(d.type==='unlock'){liveBusy=false;buttons()}
 if(d.type==='uiSound'){sfx('click')}
 if(d.type==='audioUnlock'){unlock()}
});



