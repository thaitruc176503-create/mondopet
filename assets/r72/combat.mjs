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
function updateQueue(){const e=$('skillQueue');e.replaceChildren(...batch.map(a=>{let d=document.createElement('div');d.className='qcard';d.dataset.rank=rankOf(a);d.dataset.state=a.state;d.title=rewardValue(a);let b=new Image();b.alt='';b.src=SRC.fx[a.kind==='attack'?(a.s.steal?bossVisuals[a.team].steal.icon:a.crit?'critical':a.s.tier===2?(a.team==='dog'?'iceult':'fireult'):a.team==='dog'?'ice':'flameslash'):a.kind==='points'?'points':a.kind];d.append(b,document.createTextNode(a.kind==='attack'?(a.crit?'Chí mạng':a.s.steal?'Hút điểm':a.s.tier===2?'Ultimate':a.s.tier===1?'Skill mạnh':'Tấn công'):rewardValue(a)));return d}));if(!batch.length){let s=document.createElement('span');s.className='quiet';s.textContent='Quay gacha để triệu hồi kỹ năng';e.append(s)}let done=batch.filter(a=>a.state==='done').length;$('progress').textContent=done+'/'+batch.length;$('queueFill').style.width=(batch.length?done/batch.length*100:0)+'%'}
function walletUI(){$('v5').textContent=wallet.v5;$('v20').textContent=wallet.v20;$('giftCount').textContent=wallet.gift}
function showPrize(a){const el=$('rewardShow');el.dataset.kind=a.kind;$('rewardMedal').replaceChildren(Object.assign(new Image(),{src:rewardIcon(a.kind),alt:'',style:'width:11cqw;height:11cqw;object-fit:contain'}));$('rewardRank').textContent='PHẦN THƯỞNG THẬT';$('rewardTitle').textContent=a.label;$('rewardText').textContent=a.reward?.status==='pending'?'Đã ghi vào kho quà · đang chờ nhận':'Đã xác nhận · xem trong kho quà';el.hidden=false}
function runGacha(events){if(!ready||action||queue.length||revealUntil)return;unlock();combo=total=0;prepareBatch(events);queue=events.slice();sync();revealStart=sim;revealUntil=sim+2570;$('gachaReveal').hidden=true;ribbon('GACHA NGUYÊN TỐ','Đang triệu hồi viên nang','Hai boss chờ kết quả!');buttons();sfx('roll');}
function revealCaps(){let e=$('gachaReveal');e.replaceChildren(...batch.map((a,i)=>{let d=document.createElement('div');d.className='cap';d.dataset.kind=a.kind;d.style.setProperty('--delay',i*60+'ms');let b=new Image();b.alt='';b.src=SRC.fx[a.kind==='attack'?(a.s.steal?bossVisuals[a.team].steal.icon:a.team==='dog'?'ice':'fireball'):a.kind==='points'?'points':a.kind];d.append(b,document.createTextNode(a.kind==='attack'?(a.crit?'Chí mạng':a.s.tier===2?'Ultimate':'Skill'):rewardValue(a)));return d}));e.hidden=false;}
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
function next(){hideCutin();if(action){applyConfirmed(action);action.state='done';$('rewardShow').hidden=true;updateQueue()}if(!queue.length){action=null;send('batchDone',{id:liveBatchId});liveBatchId=null;if(guideSpinWait){guideSpinWait=false;guideNextStep()}$('recap').textContent='Tổng kết: '+total+' điểm phá'+(batchRewards.length?' · '+batchRewards.join(' · '):' · Không có quà trong lượt này');buttons();$('status').textContent=total?'Kết thúc · '+total+' điểm đã phá':'Lượt kết thúc';ribbon('ĐẤU TRƯỜNG NGUYÊN TỐ','Sẵn sàng đại chiến','Chờ kết quả tuần · Quay tiếp nào!');return}let a=queue.shift();a.id=++serial;a.t=sim;a.done=0;a.impacts=[];a.hitTimes=[];action=a;a.state='active';updateQueue();if(a.kind==='attack'){let h=a.blocked?1:a.s.hits;a.duration=a.s.tier===2?(a.team==='dog'?4700:4400)+(a.crit?120:0):a.s.tier===1?1850:1300;let voiced=$('voice').checked;const voiceKey='voice_'+a.team+'_'+voiceClip(a);const expectedVoiceMs=({voice_dog_taunt:1968,voice_dog_strike:2592,voice_cat_taunt:2232,voice_cat_strike:2016,voice_dog_iceult:1350,voice_cat_fireult:1250})[voiceKey]||1600;if(voiced&&a.s.tier===2)a.duration=Math.max(a.duration,expectedVoiceMs+280);let first=a.s.tier===2?(650+(a.team==='dog'?1800:1500)+300):450,last=a.duration-(a.s.tier===2?720:a.s.steal?650:370);if(a.blocked&&a.s.tier===2){a.duration=first+880;last=first;}for(let i=0;i<h;i++)a.hitTimes.push(h===1?first:lerp(first,last,i/(h-1)));a.amounts=Array.from({length:h},(_,i)=>Math.floor(a.damage/h)+(i<a.damage%h?1:0));ribbon(a.crit?'ULTIMATE · CHÍ MẠNG':a.s.tier===2?'ULTIMATE':a.s.tier===1?'SKILL MẠNH':'SKILL NGUYÊN TỐ',a.s.name,nm(a.team)+': “'+(voiced?(voiceClip(a)===a.s.id?a.s.name+'!':voiceLines[a.team][voiceClip(a)]||a.s.say):a.s.say)+'”');speak(a.team,a.s.say);if(a.s.tier===2){showCutin(a)}a.castSound=false;$('status').textContent=nm(a.team)+' đang tung chiêu'}else if(a.kind==='voucher'||a.kind==='gift'){a.duration=a.kind==='gift'?3100:2300;ribbon('GACHA TÀI LỘC','Chúc mừng sen!','Hai boss cùng ăn mừng');showPrize(a);speak(a.team,a.kind==='gift'?'Quà lớn về tay sen rồi!':'Có voucher rồi sen ơi!');sfx(a.kind==='gift'?'jackpot':'reward');$('status').textContent='Đang hiển thị quà đã xác nhận'}else{a.duration=a.kind==='points'?1300:1000;const pointSpoken=a.kind==='points'&&!a.extraSpin&&playVoice(a.team,'point');ribbon('KẾT QUẢ GACHA',a.kind==='shield'&&!a.value?'Khiên đã đầy':a.label,pointSpoken?nm(a.team)+': '+voiceLines[a.team].point:nm(a.team)+' nhận thưởng');$('status').textContent='Đang nhận kết quả'}buttons()}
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
function resizeArena(){const game=$('game'),view=$('view');if(!game||!view||!view.clientWidth||!view.clientHeight)return;const w=view.clientWidth,h=view.clientHeight,d=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1300000/(w*h)));aspectRatio=(w/W)/(h/H);wideArena=matchMedia('(min-aspect-ratio: 6/5)').matches;arenaPetScale=wideArena?Math.min(.91,.83/aspectRatio):.91;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const week=$('week');if(week){const rect=view.getBoundingClientRect(),y=wideArena?6:week.getBoundingClientRect().bottom-rect.top+4;game.style.setProperty('--ribbon-top',Math.round(y)+'px');const controls=game.querySelector('.controls'),ribbon=game.querySelector('.ribbon');if(controls)groundY=wideArena?H*.78:Math.min(H*.77,(controls.getBoundingClientRect().top-rect.top-12)/h*H);if(ribbon){const bottom=(ribbon.getBoundingClientRect().bottom-rect.top+8)/h*H;machineScale=wideArena?.78:clamp((groundY-49*aspectFix()-bottom)/(280*aspectFix()),.55,.9)}}}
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
function fromResult(r,i,t){const kind=r.type==='steal'||r.type==='attack'?'attack':r.type==='extra_spin'?'points':r.type;let s=null,crit=false;if(kind==='attack'){const pool=skills[t].filter(x=>r.type==='steal'?x.steal:!x.steal),id=Number(r.reward_id)||i;const rank=['critical','ultimate','strong'].includes(r.combat_rank)?r.combat_rank:null;crit=r.id==='a50'&&(rank?rank==='critical':!r.blocked&&Number(r.amount)>Number(r.base_amount||50)&&!!(r.fever||r.comeback));const ultimate=r.id==='a50'&&(rank?rank!=='strong':crit||id%2===0);const tier=r.id==='a50'?1:0;const choices=pool.filter(x=>x.tier===tier);s=r.type==='steal'?pool[0]:ultimate?pool.find(x=>x.tier===2):choices[id%choices.length]}return {kind,team:t,s,crit,extraSpin:r.type==='extra_spin',fever:!!r.fever,comeback:!!r.comeback,damage:Math.max(0,Number(r.amount)||0),value:r.amount,blocked:!!r.blocked,label:r.label||r.id,reward:r.reward,scores_after:r.scores_after,shields_after:r.shields_after}}
let skillSerial=0;
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||!e.data?.mpR72)return;const d=e.data;
 if(d.type==='state'){guideStateReceived=true;live=d.state||{};goldUntil=Date.now()+Math.max(0,Number(d.feverMs)||0);guideKey=String(d.guideKey||'');liveEnabled=!!d.enabled;liveBusy=!!d.busy;team=live.team==='cat'?'cat':'dog';if(!action&&!queue.length&&!revealUntil){if(live.scores)pts={...live.scores};if(live.shields)shield={...live.shields};sync()}$('liveBalance').textContent=live.logged?(live.balance_verified===false?'Lượt chưa xác minh':Number.isFinite(Number(live.balance))?Number(live.balance).toLocaleString('vi-VN')+' lượt':'Lượt —')+' · Lửa '+(live.streak??'—'):'Chưa đăng nhập';$('goldTag').hidden=Date.now()>=goldUntil;$('weekDate').textContent=live.week?'Tuần '+live.week:'Tuần đại chiến';$('liveNotice').textContent=d.hint||'';buttons();maybeGuide();}
 if(d.type==='guideAdvance'&&guideActive&&guideWaiting){guideWaiting=false;guideNextStep()}
 if(d.type==='batch'&&ready&&!action&&!queue.length&&!revealUntil){if(guideActive&&GUIDE_STEPS[guideIndex]?.id==='spin'){guideSpinWait=true;hideGuideUI()}liveBatchId=d.id;liveBusy=true;let t=d.team==='cat'?'cat':'dog';if(d.results[0]?.scores_before)pts={...d.results[0].scores_before};const events=d.results.map(r=>fromResult(r,skillSerial++,t));runGacha(events);}
 if(d.type==='unlock'){liveBusy=false;buttons()}
 if(d.type==='uiSound'){sfx('click')}
 if(d.type==='audioUnlock'){unlock()}
});


