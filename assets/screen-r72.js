(()=>{'use strict';
const cfg=window.MP2_SCREEN;if(!cfg)return;
const $=s=>document.querySelector(s),make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e},fmt=n=>Number(n||0).toLocaleString('vi-VN');
let state=cfg.state||{},feed=[],ranks=[],me=null,expanded=false,panel='',busy=false,refreshing=false,motion=false,lastFeed=0;
const dlg=$('#mp2-panel'),body=$('#mp2-panel-body'),feedback=$('#mp2-feedback'),sound=$('#mp2-sound');
function node(tag,cls,txt){return make(tag,cls,txt)}
function button(txt,fn,disabled=false){const b=node('button','',txt);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b}
async function post(action,extra={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const res=await fetch(cfg.ajax,{method:'POST',credentials:'same-origin',body:new URLSearchParams({action,...extra}),cache:'no-store',signal:controller.signal});const j=await res.json();if(!j.success){const err=Error(j.data?.message||'Chưa xử lý được.');err.notCommitted=j.data?.not_committed===true;throw err}return j.data}finally{clearTimeout(timer)}}
function badge(){return window.MPFL?.make?window.MPFL.make({streak:state.streak||0,team:state.team,flame_preview:false}):rankImage(cfg.rankAssets.flame,'mp2-flame-fallback')}
function renderShields(s){
 if(!s)return;
 for(const team of ['dog','cat']){
  if(s[team]===null||s[team]===undefined||!Number.isFinite(Number(s[team])))continue;
  const el=$('[data-shields="'+team+'"]');if(!el)continue;
  const n=Math.max(0,Math.trunc(Number(s[team])));el.textContent=fmt(n);el.parentElement.classList.toggle('has-shield',n>0);
  if(Number.isInteger(Number(s.cap))&&Number(s.cap)>0)el.parentElement.querySelector('small').textContent='/'+fmt(s.cap);
 }
}
let hudPrevious=null;
function scores(s){
 if(!s)return;state.scores=s;
 const valid=['dog','cat'].every(team=>s[team]!==null&&s[team]!==undefined&&Number.isFinite(Number(s[team])));
 if(!valid){renderEvents();return}
 const totals={dog:Number(s.dog),cat:Number(s.cat)},hud=$('.mp2-floating-score .mp2-score');
 if(hud)hud.dataset.leading=totals.dog===totals.cat?'tie':totals.dog>totals.cat?'dog':'cat';
 for(const team of ['dog','cat']){
  const el=$('[data-score="'+team+'"]');if(!el)continue;
  el.textContent=fmt(totals[team]);
  const delta=hudPrevious===null?0:totals[team]-hudPrevious[team],side=el.closest('[data-side]'),tag=side?.querySelector('.mp2-score-delta');
  if(delta&&side&&tag){tag.textContent=(delta>0?'+':'−')+fmt(Math.abs(delta));tag.classList.toggle('loss',delta<0);tag.classList.remove('pop');side.classList.remove('mp2-score-pulse');void side.offsetWidth;tag.classList.add('pop');side.classList.add('mp2-score-pulse')}
 }
 hudPrevious=totals;
 const a=Math.max(0,totals.dog),b=Math.max(0,totals.cat),bar=$('.mp2-scorebar i');if(bar){bar.style.width=(a+b?100*a/(a+b):50)+'%';bar.parentElement.setAttribute('aria-label','Laiky '+fmt(a)+' điểm, Mơ '+fmt(b)+' điểm')}renderEvents();
}
function renderIdentity(){const team=state.logged&&['dog','cat'].includes(state.team)?state.team:'none',el=$('#mp2-my-team'),icon=$('#mp2-team-icon'),name=$('#mp2-team-name');if(el)el.dataset.team=team;if(name)name.textContent=team==='dog'?'Team Chó · Laiky':team==='cat'?'Team Mèo · Mơ':state.logged?'Chọn team':'Chưa đăng nhập';if(icon){icon.hidden=team==='none';if(team!=='none')icon.src=cfg.rankAssets[team+'Icon'];}document.body.dataset.myTeam=team;const status=$('#mp2-check-state');if(status){const done=!!state.daily?.tasks?.find(t=>t.id===1)?.claimed;status.textContent=done?'✓':'›';status.closest('button').classList.toggle('is-checked',done);}}
function renderState(){const fullStats=$('#mp2-full-stats');if(fullStats)fullStats.textContent=state.logged?(state.balance_verified===false?'Lượt chưa đồng bộ':fmt(state.balance)+' lượt')+' · Lửa '+fmt(state.streak):'Chưa đăng nhập';renderIdentity();renderShields(state.shields);if(!state.logged){renderEvents();r72State();return}$('#mp2-days').textContent=fmt(state.streak);$('#mp2-balance').textContent=fmt(state.balance);$('#mp2-flame').replaceChildren(badge());scores(state.scores);renderTasks('daily',$('#mp2-daily'));renderTasks('weekly',$('#mp2-weekly'));renderHistory($('#mp2-history'));updateLiveSpin();if(dlg.open&&['check','daily','weekly','history','care'].includes(panel)&&!busy&&document.activeElement?.id!=='mp2-giftcode-input')renderPanel()}
// Battle news, server-synchronised clock and three care task cards.
let clockData=cfg.eventClock||null,clockAt=performance.now(),battleQueue=[],battleSeen=new Set(),battlePaused=false,battleIndex=0,battleTimer=0;
const battleAtmosphere=['Đại chiến Laiky và Mơ · Chờ chiến tích mới','Điểm danh mỗi ngày để nhận lượt thật','Giờ vàng 20:00–21:00 · X2 điểm'];
function battleNext(){if(battlePaused||document.hidden)return;const el=$('#mp2-battle-text');if(!el)return;el.textContent=battleQueue.shift()||battleAtmosphere[battleIndex++%battleAtmosphere.length];el.classList.remove('mp2-battle-scroll');const viewport=el.parentElement;const shift=Math.min(0,(viewport?.clientWidth||0)-el.scrollWidth);el.style.setProperty('--mp2-ticker-shift',shift+'px');void el.offsetWidth;el.classList.add('mp2-battle-scroll')}
function battlePush(txt){battleQueue.unshift(txt);if(battleQueue.length>18)battleQueue.pop();if(!battlePaused){battleNext();clearInterval(battleTimer);battleTimer=setInterval(battleNext,6500)}}
function battleResult(r,team){if(!['a20','a50','s20','v5','v20','gift'].includes(r.id))return;if(r.reward_id){if(battleSeen.has('own-'+r.reward_id))return;battleSeen.add('own-'+r.reward_id);if(battleSeen.size>200)battleSeen.delete(battleSeen.values().next().value)}const own=team==='dog'?'Laiky':'Mơ',other=team==='dog'?'Mơ':'Laiky',prefix='Bạn · ';let msg='';
 if(r.type==='attack'||r.type==='steal'){if(r.blocked)msg='Đòn của Team '+own+' bị khiên Team '+other+' chặn!';else if(Number(r.amount)>0)msg=r.type==='attack'?'Tấn công −'+fmt(r.amount)+' điểm vào Team '+other+'!':'Trộm '+fmt(r.amount)+' điểm từ Team '+other+'!';else msg='Team '+other+' không còn điểm để lấy.';}
 else if(r.type==='voucher'&&r.reward?.status!=='issued')msg='Team '+own+' có voucher đang chờ cấp.';
 else msg='Team '+own+' trúng '+(r.label||labels[r.id])+'!';battlePush(prefix+msg)}
function updateEventClock(data){if(data&&Number.isFinite(Number(data.now))&&Number.isFinite(Number(data.until))){clockData=data;clockAt=performance.now()}renderEvents()}
function renderEvents(){const el=$('#mp2-fever'),count=$('#mp2-fever-count'),title=$('#mp2-fever-label');if(el&&clockData){const now=Number(clockData.now)+(performance.now()-clockAt)/1000,left=Math.max(0,Math.ceil(Number(clockData.until)-now));const active=!!clockData.fever&&left>0;el.classList.toggle('active',active);title.textContent=active?'GIỜ VÀNG X2 ĐIỂM':'Giờ vàng · 20:00–21:00 VN';count.textContent=left?[(left/3600)|0,((left%3600)/60)|0,left%60].map(x=>String(x).padStart(2,'0')).join(':'):'Đang đồng bộ';}
 const buff=$('#mp2-comeback'),team=state.team,s=state.scores||{},other=team==='dog'?'cat':'dog',yes=state.logged&&['dog','cat'].includes(team)&&Number.isFinite(Number(s[team]))&&Number.isFinite(Number(s[other]))&&Number(s[other])-Number(s[team])>=300;
 if(buff){buff.hidden=!yes;buff.dataset.team=team||'';const mount=$('#mp2-gacha-stage .mp2-3d-host');if(mount&&buff.parentNode!==mount)mount.append(buff)}}
function careTask(id){return state.daily?.tasks?.find(t=>Number(t.id)===id)}
function careLocked(){return busy||motion||batchLocked||!state.daily?.remaining||!state.enabled||!state.daily?.verified||!['dog','cat'].includes(state.team)}
async function careCopy(){if(careLocked()||careTask(4)?.claimed)return;const link=state.daily?.referral;if(!link){message('Chưa có link mời.');return}try{await navigator.clipboard.writeText(link)}catch(e){const i=node('input','mp2-care-link');i.value=link;i.readOnly=true;body.append(i);i.select();feedback.textContent='Không sao chép tự động được. Hãy cho phép clipboard rồi thử lại.';return}await claim('daily',4)}
let giftcodeDraft='';
function renderGiftcode(){
 const form=node('form','mp2-giftcode-form'),title=node('strong','','Nhập Giftcode'),hint=node('small','','Đổi mã nhận lượt quay thật từ MondoPet.');
 const row=node('div','mp2-giftcode-row'),input=node('input','mp2-giftcode-input'),submit=node('button','mp2-giftcode-submit','Nhận lượt');
 input.id='mp2-giftcode-input';input.type='text';input.placeholder='Nhập mã của bạn';input.setAttribute('aria-label','Mã Giftcode');input.autocomplete='off';input.autocapitalize='characters';input.spellcheck=false;input.maxLength=32;input.required=true;input.value=giftcodeDraft;
 submit.type='submit';input.disabled=submit.disabled=busy||motion||batchLocked||!state.daily?.verified;
 input.addEventListener('input',()=>{giftcodeDraft=input.value});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||motion||batchLocked||!state.logged||!state.daily?.verified)return;
  const code=input.value.trim().toUpperCase();if(!/^[A-Z0-9_-]{3,32}$/.test(code)){feedback.textContent='Mã cần 3–32 ký tự chữ, số, gạch ngang hoặc gạch dưới.';return}
  busy=true;input.disabled=submit.disabled=true;submit.textContent='Đang đổi…';feedback.textContent='Đang xác nhận Giftcode…';updateLiveSpin();
  try{const r=await post('mp2_giftcode',{nonce:cfg.nonce,code});giftcodeDraft='';input.value='';if(r.state){state=r.state;renderState()}feedback.textContent=r.result?.message||'Đã đổi Giftcode.';play('energy')}
  catch(err){feedback.textContent=err.message||'Chưa đổi được mã.'}
  finally{busy=false;updateLiveSpin();await refresh();if(dlg.open&&panel==='care')renderPanel()}
 });
 row.append(input,submit);form.append(title,hint,row);body.append(form);
}
function renderCare(){if(!state.logged){login(body);return}renderGiftcode();body.append(node('p','mp2-care-intro','Chăm Boss · tối đa 30 lượt/ngày khi hoàn thành tất cả nhiệm vụ.'));const cards=[{id:1,type:'extra_spin',name:'Cho '+(state.team==='cat'?'Mơ':state.team==='dog'?'Laiky':'Laiky/Mơ')+' ăn sáng',desc:'Điểm danh hôm nay',value:2,action:()=>claim('daily',1),cta:'Cho ăn'},{id:2,type:'points',name:'Dạo quanh cửa hàng',desc:'Xem trang sản phẩm đủ 10 giây',value:2,cta:'Xem sản phẩm'},{id:4,type:'gift',name:'Gọi đồng minh chi viện',desc:'Sao chép link mời của bạn',value:3,action:careCopy,cta:'Copy link'}];
 for(const item of cards){const task=careTask(item.id),done=!!task?.claimed,locked=careLocked()||!task||Number(task.value)<1;const row=node('div','mp2-care-card'),icon=node('i','mp2-gacha-item'),copy=node('div','mp2-care-copy');icon.dataset.type=item.type;icon.setAttribute('aria-hidden','true');copy.append(node('strong','',item.name),node('small','',item.desc),node('b','mp2-care-credit','+'+fmt(task?.value??item.value)+' lượt'));row.append(icon,copy);
 if(item.id===2&&!done&&!locked&&state.care_product){const a=node('a','mp2-care-action',item.cta);a.href=state.care_product;a.target='_blank';a.rel='noopener';row.append(a)}else{const b=button(done?'✓ Đã nhận':item.id===2&&!state.care_product?'Chưa có SP':item.cta,item.action||(()=>{}),done||locked||item.id===2);b.className='mp2-care-action';row.append(b)}body.append(row)}
 if(!state.daily?.verified||!state.team)body.append(node('p','','Xác minh tài khoản và chọn team để nhận lượt.'));body.append(button('Tất cả nhiệm vụ ngày · tối đa 30 lượt ›',()=>open('daily')),button('Nhiệm vụ tuần · tối đa 50 lượt ›',()=>open('weekly')))}
function rankImage(src,cls,alt=''){const img=node('img',cls);img.alt=alt;img.loading='lazy';img.decoding='async';img.src=src;return img}
function rankRow(r,personal=false){
 const n=Number(r.rank)||0,team=['dog','cat'].includes(r.team)?r.team:'none',row=node('div','mp2-rank-row medal-'+(n>=1&&n<=3?n:0)+(r.self||personal?' self':''));
 const medal=node('b','mp2-rank-num',n?String(n):'—');medal.setAttribute('aria-label',n?'Hạng '+n:'Chưa có hạng');
 const avatar=node('div','mp2-rank-avatar'),fallback=cfg.rankAssets[team==='cat'?'cat':'dog'];const img=rankImage(r.avatar||fallback,'mp2-rank-photo');img.addEventListener('error',()=>{if(img.src!==fallback)img.src=fallback;else img.hidden=true},{once:true});avatar.append(img);
 if(['dog','cat','xmas'].includes(r.frame))avatar.append(rankImage(cfg.rankAssets.frames[r.frame],'mp2-rank-frame'));
 const identity=node('div','mp2-rank-identity'),name=node('strong','mp2-rank-name',r.name||'Sen');name.title=r.name||'Sen';const tags=node('div','mp2-rank-tags'),tag=node('span','mp2-rank-team team-'+team);
 if(team!=='none')tag.append(rankImage(cfg.rankAssets[team+'Icon'],'mp2-rank-team-icon'));tag.append(document.createTextNode(team==='dog'?'Laiky':team==='cat'?'Mơ':'Chưa chọn'));
 const flame=node('span','mp2-rank-flame');if(window.MPFL?.make)flame.append(window.MPFL.make({streak:r.streak||0,team,flame_preview:false}));else flame.append(rankImage(cfg.rankAssets.flame,'mp2-rank-fire'));flame.append(node('span','',fmt(r.streak)+' ngày'));tags.append(tag,flame);identity.append(name,tags);
 const score=node('div','mp2-rank-score');score.append(node('b','',fmt(r.points)),node('small','','điểm'));
 row.append(medal,avatar,identity,score);return row
}
function renderRanks(){
 const parent=$('#mp2-ranks');parent.replaceChildren();const visible=expanded?ranks:ranks.slice(0,5);
 if(!visible.length)parent.append(node('p','mp2-rank-empty','Chưa có thứ hạng tuần này.'));
 for(const r of visible)parent.append(rankRow(r));
 const self=$('#mp2-self');self.replaceChildren();self.hidden=!me;if(me){self.append(node('span','mp2-rank-self-label','Hạng của bạn'),rankRow(me,true))}
 const more=$('#mp2-more');more.hidden=ranks.length<=5;more.textContent=expanded?'Thu gọn BXH ↑':'Xem thêm BXH ↓';more.setAttribute('aria-expanded',String(expanded))
}
$('#mp2-more').addEventListener('click',()=>{expanded=!expanded;renderRanks()});
function feedIcon(r){const i=node('i','mp2-gacha-item');i.dataset.type=r&&(/^Voucher\b/i.test(r.label||''))?'voucher':r?'gift':'notice';i.setAttribute('aria-hidden','true');return i}
function renderWorld(target){target.replaceChildren();if(!feed.length){target.append(node('p','','Chưa có quà Gacha được ghi nhận hôm nay.'));return}for(const r of feed){const row=node('div','mp2-gift-row mp2-feed-row'+(r.big?' big':'')),copy=node('div','mp2-feed-copy');copy.append(node('strong','',r.name+' · '+r.label),node('small','',r.time+(r.pending?' · Trúng quà, chờ nhận':' · Đã cấp thưởng')));row.append(feedIcon(r),copy);target.append(row)}}
function renderTicker(){const latest=feed[0],el=$('#mp2-ticker');el.replaceChildren(feedIcon(latest),node('span','',latest?(latest.big?'Quà nổi bật · ':'')+latest.name+' · '+latest.label:'Thông báo thế giới · Chưa có quà hôm nay'));if(dlg.open&&panel==='world')renderWorld(body)}
async function refresh(){if(refreshing||document.hidden||busy)return;refreshing=true;const epoch=batchEpoch;try{const r=await post('mp2_screen_read',{private:state.logged?'1':'0',nonce:cfg.nonce});if(epoch!==batchEpoch||batchLocked)return;bootDataReady=true;bootStatus();if(r.event_clock)updateEventClock(r.event_clock);if(typeof r.live_ready==='boolean')cfg.liveReady=r.live_ready;if(r.state){state={...r.state,scores:r.scores??r.state.scores};renderState();r72State()}else scores(r.scores);if(r.shields){state.shields=r.shields;renderShields(r.shields)}if(r.rank){ranks=r.rank.rows||[];me=r.rank.self||null;renderRanks();$('#mp2-ranks').removeAttribute('data-stale')}else{$('#mp2-ranks').dataset.stale='1';if(!ranks.length)$('#mp2-ranks').textContent='Chưa tải được xếp hạng.'}if(Array.isArray(r.feed)){feed=r.feed;renderTicker();for(const r of feed.slice(0,3)){const key='feed-'+r.id;if(!battleSeen.has(key)){battleSeen.add(key);if(!battleSeen.has('own-'+r.id))battleQueue.push(r.name+' · '+(r.pending?'Quà chờ nhận: ':'Đã nhận ')+r.label);}}if(battleQueue.length>18)battleQueue=battleQueue.slice(-18)}else if(!feed.length)$('#mp2-ticker').textContent='Thông báo thế giới · Chưa kết nối'}catch(e){$('#mp2-ranks').dataset.stale='1';if(!ranks.length)$('#mp2-ranks').textContent='Chưa tải được xếp hạng. Đang thử lại.';if(!feed.length)$('#mp2-ticker').textContent='Thông báo thế giới · Chưa kết nối'}finally{refreshing=false}}
function login(target){target.append(node('p','','Đăng nhập để xem dữ liệu và tham gia.'));const a=node('a','','Đăng nhập');a.href=cfg.login;target.append(a)}
function renderTasks(which,target){target.replaceChildren();if(!state.logged){login(target);return}const d=state[which]||{},tasks=Array.isArray(d.tasks)?d.tasks:[];const count=$('#mp2-'+which+'-count');if(count)count.textContent=fmt(d.earned)+'/'+fmt(d.cap||(which==='daily'?30:50))+' lượt';if(!tasks.length){target.append(node('p','','Chưa có nhiệm vụ.'));return}target.append(node('p','mp2-mission-cap','Đã nhận '+fmt(d.earned)+' / '+fmt(d.cap||(which==='daily'?30:50))+' lượt · Còn '+fmt(d.remaining)+' lượt có thể nhận trong kỳ.'));for(const t of tasks){const row=node('div','mp2-task'),copy=node('div');copy.append(node('strong','',t.label),node('small','',which==='daily'?'+'+fmt(t.value)+' lượt quay':t.repeatable?'Tối đa 5 lượt/tuần · '+fmt(t.available)+' lượt có thể nhận':fmt(t.progress)+'/'+fmt(t.target)+' · +'+fmt(t.value)+' lượt quay'));const done=!!t.claimed;let disabled=done||!d.verified||!state.enabled||busy||Number(t.value)<1||Number(d.remaining)<1;if(t.repeatable)disabled=disabled||!t.available;if(which==='daily'&&t.id===5)disabled=disabled||d.done<4;if(which==='weekly')disabled=disabled||Number(t.progress)<Number(t.target);if(which==='daily'&&![1,2,4].includes(Number(t.id)))disabled=disabled||!tasks.some(x=>x.id===1&&x.claimed);if(which==='daily'&&Number(t.id)===2){const a=node('a','mp2-care-action',done?'✓ Đã nhận':'Xem sản phẩm');if(!disabled&&state.care_product){a.href=state.care_product;a.target='_blank';a.rel='noopener'}else a.setAttribute('aria-disabled','true');row.append(copy,a);target.append(row);continue}const b=button(done?'Đã nhận':which==='daily'&&t.id===3?'Trả lời':which==='daily'&&t.id===4?'Lấy link':'Nhận',async()=>{if(which==='daily'&&t.id===3){openQuiz(d);return}if(which==='daily'&&t.id===4){if(!d.referral){message('Chưa có link mời.');return}try{await navigator.clipboard.writeText(d.referral)}catch(e){open('daily');const i=node('input');i.value=d.referral;i.readOnly=true;body.prepend(i);i.select();message('Sao chép link rồi bấm nhận nhiệm vụ.');return}}await claim(which,t.id)},disabled);row.append(copy,b);target.append(row)}}
let giftInventory=null,giftLoading=false,giftError='';
async function loadGiftInventory(more=false){
 if(giftLoading||!state.logged)return;
 giftLoading=true;giftError='';updateGiftViews();
 try{
  const previous=more?giftInventory:null;
  const data=await post('mp2_reward_inventory',{nonce:cfg.nonce,before:String(previous?.next||0)});
  if(!Array.isArray(data.rows))throw Error('Chưa tải được kho quà.');
  const rows=previous?[...previous.rows,...data.rows]:data.rows;
  giftInventory={rows:Array.from(new Map(rows.map(r=>[r.id,r])).values()),next:Number(data.next)||0};
 }catch(e){giftError=e.message||'Chưa tải được kho quà.'}
 finally{giftLoading=false;updateGiftViews()}
}
function updateGiftViews(){
 const inline=$('#mp2-history');if(inline)renderHistory(inline);
 if(dlg.open&&panel==='history'){renderHistory(body);hostGuidePaint()}
}
function renderHistory(target){
 target.replaceChildren();if(!state.logged){login(target);return}
 const title=node('p','','Voucher và quà thật trong tài khoản');target.append(title);
 if(giftInventory){
  if(!giftInventory.rows.length)target.append(node('p','','Chưa có voucher hoặc quà.'));
  for(const r of giftInventory.rows){
   const row=node('div','mp2-task'),copy=node('div');
   copy.append(node('strong','',r.label||'Quà'),node('small','',r.state_label||r.status||''));
   if(r.expiry)copy.append(node('small','','Hạn: '+r.expiry));
   if(r.code&&r.state_label==='Có thể sử dụng'){
    copy.append(node('small','',r.code));
    row.append(copy,button('Sao chép',async()=>{try{await navigator.clipboard.writeText(r.code);feedback.textContent='Đã sao chép mã.'}catch(e){message('Chọn mã để sao chép.')}}));
   }else row.append(copy);
   target.append(row);
  }
  if(giftInventory.next)target.append(button('Xem thêm quà',()=>loadGiftInventory(true),giftLoading));
 }
 if(giftError)target.append(node('p','',giftError));
 target.append(button(giftLoading?'Đang tải…':giftInventory?'Cập nhật kho quà':'Xem kho quà',()=>loadGiftInventory(false),giftLoading));
}
function message(t){if(!dlg.open){open('menu')}feedback.textContent=t}
function openQuiz(d){open('quiz');body.replaceChildren(node('p','',d.quiz?.question||'Câu đố'));(d.quiz?.choices||[]).forEach((q,i)=>body.append(button(q,()=>claim('daily',3,String(i)))));}
async function claim(which,id,answer=''){if(busy)return;busy=true;feedback.textContent='Đang xác nhận…';try{const d=state[which]||{};const r=await post('mp2_mission_claim',{nonce:cfg.nonce,which,mission:String(id),period:which==='daily'?d.date:d.week,answer});if(r.state){state=r.state;renderState();}feedback.textContent=r.result?.message||'Đã xác nhận.';play(which==='daily'&&id===1?'check':'energy');if(which==='daily'&&id===3)panel='daily'}catch(e){message(e.message)}finally{busy=false;await refresh();if(dlg.open&&panel!=='quiz')renderPanel()}}
async function choose(team){if(busy)return;busy=true;try{await post('mpts_action',{nonce:state.nonce,op:'choose',team});feedback.textContent='Đã chọn đội.'}catch(e){message(e.message)}finally{busy=false;await refresh()}}
function renderCheck(){if(!state.logged){login(body);return}if(state.customer===false){body.append(node('p','','Tài khoản quản trị không thuộc chương trình thưởng khách hàng.'))}else if(!state.verified){const a=node('a','mp2-care-action','Mở hồ sơ xác minh email');a.href=cfg.account;body.append(node('p','','Tài khoản chưa được hệ thống xác minh email. Lượt và quà không bị xóa.'),a)}const f=node('div','mp2-check-flame');const art=node('div','mp2-flame-medallion');art.append(badge());const copy=node('div','mp2-check-heading');copy.append(node('small','','HÀNH TRÌNH LỬA'),node('strong','',fmt(state.streak)+' ngày giữ lửa'),node('span','',state.team==='dog'?'Team Chó · Laiky':state.team==='cat'?'Team Mèo · Mơ':'Chưa chọn team'));f.append(art,copy);body.append(f);if(state.can_choose||!state.team){const x=node('div','mp2-team-choices');x.append(button('🐶 Team Laiky',()=>choose('dog'),busy),button('🐱 Team Mơ',()=>choose('cat'),busy));body.append(x)}const grid=node('div','mp2-daygrid'),start=new Date(state.week+'T00:00:00Z');for(let i=0;i<7;i++){const date=new Date(start.getTime()+i*86400000);const iso=Number.isFinite(date.getTime())?date.toISOString().slice(0,10):'';const marked=(state.days||[]).includes(iso);const day=node('span',marked?'done':'',marked?'✓ '+['T2','T3','T4','T5','T6','T7','CN'][i]:['T2','T3','T4','T5','T6','T7','CN'][i]);grid.append(day)}body.append(grid);const task=state.daily?.tasks?.find(t=>t.id===1);const claimBtn=button(task?.claimed?'✓ Đã điểm danh':state.checked?'Nhận +'+fmt(task?.value??2)+' lượt':'Điểm danh +'+fmt(task?.value??2)+' lượt',()=>claim('daily',1),!!task?.claimed||Number(task?.value)<1||!state.daily?.remaining||!state.daily?.verified||!state.team||!state.enabled||busy);claimBtn.className='mp2-check-claim';body.append(claimBtn);if(!state.daily?.verified)body.append(node('p','','Cần xác minh tài khoản trước khi nhận thưởng.'));if(window.MPFL?.galleryButton){const b=window.MPFL.galleryButton(state,'Hành trình lửa ›');b.addEventListener('click',()=>{if(dlg.open)dlg.close()},{capture:true});body.append(b)}}
function renderPanel(){body.replaceChildren();const title=$('#mp2-panel-title');dlg.dataset.panel=panel;title.textContent=({menu:'MondoPlay',check:'Điểm danh giữ lửa',world:'Thông báo thế giới',daily:'Nhiệm vụ ngày',care:'Nhận thêm lượt',weekly:'Nhiệm vụ tuần',history:'Kho quà & voucher',quiz:'Câu đố thú cưng',ranks:'Bảng xếp hạng',prizes:'14 phần thưởng'})[panel]||'MondoPlay';if(panel==='menu'){body.append($('#mp2-menu-template').content.cloneNode(true));$('#mp2-menu-sound')?.addEventListener('click',()=>{sound.click();$('#mp2-menu-sound').textContent=muted?'Bật âm thanh':'Tắt âm thanh'})}if(panel==='ranks'||panel==='prizes'){const src=$(panel==='ranks'?'.mp2-ranking':'#mp2-prize-list');if(src){const copy=src.cloneNode(true);copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));copy.querySelectorAll('button').forEach(el=>el.remove());body.append(copy)}}if(panel==='check')renderCheck();if(panel==='care')renderCare();if(panel==='world')renderWorld(body);if(panel==='daily'||panel==='weekly')renderTasks(panel,body);if(panel==='history')renderHistory(body);hostGuidePaint()}
let hostGuide=null;
const THAI_GUIDE_PORTRAIT="data:image/png;base64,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";
const HOST_GUIDE={
 team:{title:'Chọn đội và điểm danh',text:'Chọn một đội nếu chưa có đội, sau đó nhấn Điểm danh để giữ lửa và nhận lượt nếu đủ điều kiện. Nếu chưa đăng nhập, hãy nhấn Đăng nhập.',targets:'.mp2-team-choices,.mp2-check-claim,a[href]'},
 missions:{title:'Nhận lượt chơi',text:'Đọc điều kiện từng nhiệm vụ rồi nhấn Nhận khi hoàn thành. Nhiệm vụ ngày tối đa 30 lượt, tuần 50 lượt; mã quà được quản lý riêng.',targets:'.mp2-task button,.mp2-care-action,.mp2-mission-cap,input'},
 wallet:{title:'Kho quà thật',text:'Đây là danh sách quà và voucher trong tài khoản. Khi có mã sử dụng được, chạm Sao chép. Nếu chưa có quà, quay lại đấu trường.',targets:'.mp2-task,.mp2-panel-body button,#mp2-panel-body button'},
 rank:{title:'Bảng xếp hạng',text:'Xem hạng và điểm đóng góp của mỗi sen. BXH dùng số điểm đã xác nhận trên máy chủ.',targets:'.mp2-rank-row,.mp2-ranking,.mp2-rank-score'},
 weekly:{title:'Nhiệm vụ tuần',text:'Theo dõi tiến độ nhiệm vụ tuần và nhận lượt khi đạt điều kiện. Tổng lượt nhiệm vụ tuần giới hạn 50.',targets:'.mp2-task button,.mp2-mission-cap'}
};
function hostGuidePaint(){if(!hostGuide)return;const data=HOST_GUIDE[hostGuide];if(!data)return;let c=$('#mp2-thai-guide');if(!c){c=node('section','mp2-thai-guide');c.id='mp2-thai-guide';const im=new Image();im.src=THAI_GUIDE_PORTRAIT;im.alt='Thái';const text=node('div');text.append(node('strong','','Thái · '+data.title),node('p','',data.text));c.append(im,text,button('Tiếp tục',()=>dlg.close()));body.before(c)}for(const el of body.querySelectorAll('.mp2-guide-highlight'))el.classList.remove('mp2-guide-highlight');for(const el of body.querySelectorAll(data.targets))if(!el.disabled)el.classList.add('mp2-guide-highlight');if(!state.logged){for(const a of body.querySelectorAll('a[href]'))a.classList.add('mp2-guide-highlight')}}
dlg.addEventListener('close',()=>{if(!hostGuide)return;hostGuide=null;$('#mp2-thai-guide')?.remove();for(const el of body.querySelectorAll('.mp2-guide-highlight'))el.classList.remove('mp2-guide-highlight');r72Send('guideAdvance')});
function open(which){panel=which;feedback.textContent='';renderPanel();if(!dlg.open)dlg.showModal();if(which==='history'&&!giftInventory&&!giftLoading)loadGiftInventory(false)}
document.addEventListener('click',e=>{const jump=e.target.closest('[data-arena-jump]');if(jump){const target=jump.dataset.arenaJump==='prizes'?document.querySelector('.mp2-gacha-prizes'):document.querySelector('.mp2-ranking');if(target){if(target.tagName==='DETAILS')target.open=true;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}return}const b=e.target.closest('[data-dialog]');if(b){open(b.dataset.dialog);return}if(e.target.closest('[data-close]'))dlg.close()});
$('#mp2-menu').addEventListener('click',()=>open('menu'));dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
// Music is the original shop track, in one parent player. All combat/voice SFX are in the renderer.
let audioPreferences={sound:true,music:true};try{Object.assign(audioPreferences,JSON.parse(localStorage.getItem('mp72-audio-v2')||'{}'))}catch{}
let muted=false;
function play(kind){if(['tap','menu','close','check','energy'].includes(kind)&&r72Ready)r72Send('uiSound')}
function unlockAudio(){try{Object.assign(audioPreferences,JSON.parse(localStorage.getItem('mp72-audio-v2')||'{}'))}catch{};window.MP2Audio?.set(!!audioPreferences.music);window.MP2Audio?.unlock();try{r72Frame.contentWindow?.mp72Unlock?.()}catch{}}
document.addEventListener('click',e=>{unlockAudio();const control=e.target.closest('button,a[href],summary,label,[role=button],select');if(control&&!control.disabled)play('tap')},true);
dlg.addEventListener('close',()=>play('close'));

const wait=ms=>new Promise(r=>setTimeout(r,ms));
function sceneEvent(detail){document.dispatchEvent(new CustomEvent('mp2:3d',{detail}))}
function reset(){sceneEvent({kind:'idle'})}
function reaction(kind,team,blocked=false,rewardId='',detail={}){reset();sceneEvent({kind,team:team==='cat'?'cat':'dog',blocked,rewardId,amount:detail.amount,attackAmount:detail.attackAmount,stealAmount:detail.stealAmount,ms:reactionTime(kind)});play(blocked?'shield':kind)}
const prizeRows=[...document.querySelectorAll('#mp2-prize-list [data-id]')],slots=prizeRows.map(n=>n.dataset.id);
const labels=Object.fromEntries(prizeRows.map(n=>[n.dataset.id,n.dataset.label]));
const types=Object.fromEntries(prizeRows.map(n=>[n.dataset.id,n.dataset.type]));
const stage=$('#mp2-gacha-stage'),reveal=$('.mp2-gacha-reveal');
const r72Frame=document.createElement('iframe');r72Frame.id='mp2-r72-frame';r72Frame.title='Boss Đại Chiến R8.4';r72Frame.src=cfg.r72Url;r72Frame.allow='autoplay';stage.prepend(r72Frame);
let r72Ready=false,r72Batch=null,r72Serial=0;
let bootDataReady=false,bootArtPct=0,bootStage='Đang tải tài nguyên…',bootFailed=false,bootOpened=false,bootSlow=false;
function bootStatus(){
 const pct=Math.min(100,Math.round(bootArtPct*.85+(bootDataReady?15:0))),bar=$('#mp2-load-progress'),label=$('#mp2-load-status'),retry=$('#mp2-load-retry');
 if(!bar||bootOpened)return;
 bar.value=pct;$('#mp2-load-pct').textContent=pct+'%';
 if(bootFailed){label.textContent='Không tải được game. Vui lòng thử lại.';retry.hidden=false;return;}
 label.textContent=bootArtPct===100&&!bootDataReady?'Đang đồng bộ dữ liệu…':bootSlow?'Đang tải chậm, vui lòng chờ…':bootStage;
 retry.hidden=!bootSlow;
 if(r72Ready&&bootDataReady){bootOpened=true;bar.value=100;$('#mp2-load-pct').textContent='100%';label.textContent='Sẵn sàng!';retry.hidden=true;requestAnimationFrame(()=>{const gate=$('#mp2-entry-gate');gate.hidden=true;$('main').inert=false;updateLiveSpin()})}
}

function r72Send(type,data={}){r72Frame.contentWindow?.postMessage({mpR72:true,type,...data},location.origin)}
function r72State(){if(!r72Ready)return;r72Send('state',{guideKey:String(cfg.player||''),feverMs:clockData?.fever?Math.max(0,(Number(clockData.until)-Number(clockData.now))*1000-(performance.now()-clockAt)):0,state:{...state,nonce:undefined,rewardNonce:undefined,history:undefined},enabled:!!spinButton&&!spinButton.disabled,busy:batchLocked||spinning||motion||busy,hint:$('#mp2-arena-hint')?.textContent||''})}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==r72Frame.contentWindow||!e.data?.mpR72)return;let d=e.data;
 if(d.type==='music'){audioPreferences.music=!!d.enabled;window.MP2Audio?.set(audioPreferences.music)}
 else if(d.type==='duck'){window.MP2Audio?.duck(d.ms)}
 else if(d.type==='loadProgress'){if(!bootOpened&&!bootFailed){bootArtPct=Math.max(bootArtPct,Math.min(99,Number(d.progress)||0));bootStage=String(d.label||'Đang tải tài nguyên…');bootStatus()}}
 else if(d.type==='ready'){r72Ready=true;bootArtPct=100;bootStage='Đã tải sân đấu';stage.dataset.renderer='canvas2d-balanced';$('#mp2-render-status').hidden=true;updateLiveSpin();bootStatus();}
 else if(d.type==='error'){r72Ready=false;bootFailed=true;bootStatus();delete stage.dataset.renderer;$('#mp2-render-status').hidden=false;$('#mp2-render-retry').hidden=false;updateLiveSpin()}
 else if(d.type==='count'&&[1,3,5].includes(d.count)&&!batchLocked&&!busy){for(const n of counts)n.checked=Number(n.value)===d.count;changeSpinSelection()}
 else if(d.type==='spin'){if(!batchLocked&&!busy&&[1,3,5].includes(d.count)){for(const n of counts)n.checked=Number(n.value)===d.count;changeSpinSelection();if(spinButton&&!spinButton.disabled)runSpin(!!pending);else r72State()}else r72State()}
 else if(d.type==='exit')$('#mp2-fullscreen-back').click();
 else if(d.type==='panel'){const map={team:'check',missions:'care',weekly:'weekly',wallet:'history',rank:'ranks',history:'history'};if(map[d.page]){hostGuide=d.guide&&HOST_GUIDE[d.guide]?d.guide:null;open(map[d.page])}}
 else if(d.type==='resultShown'&&r72Batch&&d.id===r72Batch.id&&Number.isInteger(d.index)&&d.index>=0&&d.index<r72Batch.results.length&&!r72Batch.shown.has(d.index)){r72Batch.shown.add(d.index);showResult(r72Batch.results[d.index],r72Batch.team,r72Batch.scoreWeek);setBatch(r72Batch.shown.size,r72Batch.results.length,'Đã xác nhận')}
 else if(d.type==='batchDone'&&r72Batch&&d.id===r72Batch.id){r72Batch.resolve()}
});

const log=node('div','mp2-result-log');log.hidden=true;log.setAttribute('aria-live','polite');$('.mp2-gacha-panel').append(log);
function actualLabel(x){if(x.substituted)return '+'+fmt(x.amount)+' điểm · Quà hết hạn mức';if(x.type==='shield'&&Number(x.amount)===0)return 'Khiên đã đầy · Tối đa 5 khiên/đội';if(x.type==='points'&&Number.isFinite(Number(x.amount)))return '+'+fmt(x.amount)+' điểm'+(x.fever?' · X2':'');return (x.label||labels[x.id])+(x.blocked?' · Bị chặn':(['attack','steal','shield'].includes(x.type)&&Number(x.amount)===0?' · Không còn hiệu lực':(['attack','steal'].includes(x.type)?' · Thực tế '+fmt(x.amount)+' điểm'+(x.comeback?' · Lật kèo':'')+(x.fever?' · X2':''):'')))}
function showResult(x,team=state.team,scoreWeek=null){if(!labels[x.id])return;if(scoreWeek&&x.score_week===scoreWeek&&x.scores_after)scores(x.scores_after);battleResult(x,team);const t=node('span','',actualLabel(x));log.append(t)}
let revealTimer=0,logTimer=0;
function hideReveal(){clearTimeout(revealTimer);revealTimer=0;reveal.hidden=true}
function showReveal(){hideReveal();reveal.hidden=false;revealTimer=setTimeout(hideReveal,3000)}
function clearCapsule(){sceneEvent({phase:'idle',ms:1});stage.classList.remove('is-mixing','is-dispensing','is-opening','is-rare');hideReveal()}
async function spinTo(id,ms,turns,result=null){
 if(!slots.includes(id))return;
 clearCapsule();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const type=types[id],rare=type==='gift'||type==='voucher'||id==='p100';
 const mix=reduced?30:500,drop=reduced?30:Math.max(350,Math.round(ms*.29)),opening=reduced?30:Math.max(240,ms-mix-drop);
 stage.classList.toggle('is-rare',rare);stage.classList.add('is-mixing');stage.style.setProperty('--mix-time',mix+'ms');sceneEvent({phase:'mix',ms:mix,type});play('mix');await wait(mix);
 stage.classList.remove('is-mixing');stage.classList.add('is-dispensing');stage.style.setProperty('--drop-time',drop+'ms');sceneEvent({phase:'drop',ms:drop,type});play('drop');await wait(drop);
 stage.classList.remove('is-dispensing');stage.classList.add('is-opening');stage.style.setProperty('--open-time',opening+'ms');
 reveal.querySelector('i').dataset.type=type;reveal.querySelector('strong').textContent=result?actualLabel(result):labels[id];reveal.querySelector('small').textContent='Phần thưởng đã xác nhận';reveal.dataset.type=type;reveal.hidden=true;sceneEvent({phase:'open',ms:opening,type});play('open');await wait(opening);stage.classList.remove('is-opening');showReveal();await wait(reduced?80:260);
}
// One complete batch owns the spin controls until all capsules and reactions finish.
let batchLocked=false,batchDone=0,batchTotal=0,batchPhase='',batchEpoch=0;
function setBatch(done,total,phase){batchDone=done;batchTotal=total;batchPhase=phase;updateLiveSpin()}
function lockBatch(total){if(batchLocked||motion)return false;batchLocked=true;batchEpoch++;setBatch(0,total,'Đang chuẩn bị');return true}
function unlockBatch(){batchLocked=false;batchDone=0;batchTotal=0;batchPhase='';updateLiveSpin()}
function reactionTime(type){return matchMedia('(prefers-reduced-motion: reduce)').matches?500:type==='combo'?3800:['attack','steal'].includes(type)?2500:type==='gift'?1800:1500}
async function sequence(results,team,scoreWeek=null){
 if(!batchLocked||motion||!Array.isArray(results)||![1,3,5].includes(results.length)||results.some(x=>!slots.includes(x.id)))throw Error('Chuỗi quay không hợp lệ.');
 motion=true;clearCapsule();clearTimeout(logTimer);log.hidden=false;log.replaceChildren();setBatch(0,results.length,'Đang mở Gacha');
 try{if(r72Ready){await new Promise(resolve=>{const id=++r72Serial;const timer=setTimeout(resolve,Math.min(45000,7000+results.length*6500));r72Batch={id,results,team,scoreWeek,shown:new Set(),resolve:()=>{clearTimeout(timer);resolve()}};r72Send('batch',{id,team,results:results.map(x=>({...x,scores_after:scoreWeek?x.scores_after:null,scores_before:scoreWeek?x.scores_before:null,label:actualLabel(x)}))})});for(let i=0;i<results.length;i++)if(!r72Batch?.shown.has(i))showResult(results[i],team,scoreWeek)}
 else for(const x of results)showResult(x,team,scoreWeek);
 }finally{r72Batch=null;motion=false;}
}

const spinButton=$('#mp2-live-spin'),weekSelect=$('#mp2-live-week'),spinStatus=$('#mp2-spin-status');
const counts=[...document.querySelectorAll('input[name=count]')];let spinning=false,pending=null,spinNotice='',autoReconcile=false;
const pendingKey='mp2-pending-14-'+String(cfg.player||0);
try{const p=JSON.parse(localStorage.getItem(pendingKey)||'null');if(p&&/^[a-zA-Z0-9_-]{16,64}$/.test(p.request)&&/^\d{4}-\d{2}-\d{2}$/.test(p.week)&&[1,3,5].includes(p.count))pending=p}catch(e){}
function clearPending(){try{localStorage.removeItem(pendingKey)}catch(e){}pending=null}
function selectedCount(){return Number(counts.find(n=>n.checked)?.value)||1}
function updateLiveSpin(){
 const locked=!document.documentElement.classList.contains('mp2-focus-mode')||batchLocked||motion||spinning||busy||(!pending&&stage.dataset.renderer!=='canvas2d-balanced');
 stage.classList.toggle('mp2-batch-running',batchLocked);stage.setAttribute('aria-busy',String(batchLocked));
 counts.forEach(n=>n.disabled=locked||!!pending);if(weekSelect)weekSelect.disabled=locked||!!pending;
 const progress=$('#mp2-batch-progress');if(progress){progress.hidden=!batchLocked;progress.max=batchTotal||1;progress.value=batchDone;}
 const readout=batchLocked?batchPhase+' · '+batchDone+'/'+batchTotal+' hoàn tất':'';
 const hint=$('#mp2-arena-hint');
 if(!spinButton){if(hint)hint.textContent=batchLocked?readout:stage.dataset.renderer!=='canvas2d-balanced'?'Đợi tải sân đấu để chơi.':'Đăng nhập để quay và nhận quà thật.';r72State();return;}
 const prior=weekSelect.value,weeks=Array.isArray(state.weeks)?state.weeks:[];
 weekSelect.replaceChildren();
 for(const w of weeks){const opt=node('option','',w.week+' · '+fmt(w.remaining)+' lượt');opt.value=w.week;weekSelect.append(opt)}
 if(pending){if(!weeks.some(w=>w.week===pending.week)){const opt=node('option','',pending.week+' · lượt quay cần kiểm tra');opt.value=pending.week;weekSelect.append(opt)}weekSelect.value=pending.week;for(const n of counts)n.checked=Number(n.value)===pending.count}
 else if(weeks.some(w=>w.week===prior&&Number(w.remaining)>=selectedCount()))weekSelect.value=prior;else if(weeks.some(w=>w.week===state.week&&Number(w.remaining)>=selectedCount()))weekSelect.value=state.week;else if(weeks.some(w=>Number(w.remaining)>=selectedCount()))weekSelect.value=weeks.find(w=>Number(w.remaining)>=selectedCount()).week;else if(weeks.some(w=>w.week===prior))weekSelect.value=prior;else if(weeks.some(w=>w.remaining>0))weekSelect.value=weeks.find(w=>w.remaining>0).week;
 const e=weeks.find(w=>w.week===weekSelect.value);
 spinButton.disabled=locked||!state.logged||(!pending&&(!cfg.liveReady||!state.enabled||!state.verified||state.balance_verified===false||!['dog','cat'].includes(state.team)||!e||Number(e.remaining)<selectedCount()));
 weekSelect.disabled=locked||!!pending;counts.forEach(n=>n.disabled=locked||!!pending);
 spinButton.textContent=batchLocked?(batchDone+'/'+batchTotal+' HOÀN TẤT'):spinning?'ĐANG XÁC NHẬN…':pending?'KIỂM TRA LẠI LƯỢT QUAY':'MỞ GACHA';
 if(hint)hint.textContent=batchLocked?readout:stage.dataset.renderer!=='canvas2d-balanced'?'Đợi tải sân đấu để chơi.':spinning?'Đang xác nhận phần thưởng…':pending?'Đang giữ an toàn lượt trước · có thể kiểm tra lại.':spinNotice?spinNotice:busy?'Đang xử lý…':!state.logged?'Đăng nhập để nhận thưởng thật.':!cfg.liveReady||!state.enabled?'Tạm dừng nhận thưởng thật · lượt vẫn được giữ.':state.customer===false?'Tài khoản quản trị không nhận quà khách hàng.':!state.verified?'Xác minh email trong hồ sơ để sử dụng lượt đã có.':state.balance_verified===false?'Chưa đọc được sổ lượt · đang thử lại.':!['dog','cat'].includes(state.team)?'Chọn team trước khi chơi.':!e||Number(e.remaining)<selectedCount()?'Chưa đủ lượt · làm nhiệm vụ để nhận thêm lượt.':'Dùng '+selectedCount()+' lượt · tuần này còn '+fmt(e.remaining)+'.';r72State();
}
function changeSpinSelection(){spinNotice='';updateLiveSpin()}
weekSelect?.addEventListener('change',changeSpinSelection);counts.forEach(n=>n.addEventListener('change',changeSpinSelection));
async function runSpin(reconcile=false){

 if(!spinButton||batchLocked||motion||spinning||busy||(!reconcile&&spinButton.disabled))return;
 if(reconcile&&!pending)return;
 spinNotice='';const recovering=!!pending;
 if(!pending){
  if(!globalThis.crypto?.getRandomValues){spinStatus.textContent='Trình duyệt chưa hỗ trợ giao dịch an toàn.';return}
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  pending={request:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),week:weekSelect.value,count:selectedCount()};
  try{localStorage.setItem(pendingKey,JSON.stringify(pending))}catch(e){pending=null;spinStatus.textContent='Cần bật lưu trữ trình duyệt để bảo vệ lượt quay.';return}
 }
 spinning=true;busy=true;if(!lockBatch(pending.count)){spinning=false;busy=false;return;}updateLiveSpin();spinStatus.textContent='Đang xác nhận giao dịch…';clearCapsule();stage.classList.add('is-mixing');sceneEvent({phase:'mix',ms:600});play('mix');
 try{
  const requestData={nonce:cfg.liveNonce,week:pending.week,count:String(pending.count),request:pending.request};
  let res;
  try{res=await post('mp2_live14_spin',{...requestData,reconcile:recovering?'1':'0'})}
  catch(first){if(first.notCommitted)throw first;
   if(recovering)throw first;
   spinStatus.textContent='Đang tự kiểm tra lượt vừa quay…';setBatch(0,pending.count,'Kiểm tra giao dịch');
   try{res=await post('mp2_live14_spin',{...requestData,reconcile:'1'})}
   catch(second){if(second.notCommitted&&first.message&&first.name!=='AbortError')second.message=first.message;throw second}
  }
  if(!Array.isArray(res.results)||res.results.length!==pending.count||res.results.some(r=>!slots.includes(r.id)||!r.reward))throw Error('Chưa xác nhận được kết quả.');
  const next=res.state;
  if(next){state={...state,weeks:next.weeks||state.weeks,history:next.history||state.history,balance:next.balance_verified===false?state.balance:(next.balance??(next.weeks||state.weeks||[]).reduce((n,w)=>n+Math.max(0,Number(w.remaining)||0),0)),balance_verified:next.balance_verified??state.balance_verified}}
  const scoreWeek=!recovering&&res.score_week&&res.results.every(r=>r.score_week===res.score_week&&r.scores_after)?res.score_week:null;
  if(scoreWeek&&res.results[0].scores_before)scores(res.results[0].scores_before);
  if(res.shields){state.shields={...state.shields,...res.shields};renderShields(state.shields)}$('#mp2-balance').textContent=fmt(state.balance);giftInventory=null;
  clearPending();
  try{if(stage.dataset.renderer==='canvas2d-balanced')await sequence(res.results,state.team,scoreWeek);else{log.hidden=false;log.replaceChildren();for(const r of res.results)showResult(r,state.team,scoreWeek)}}finally{scores(res.scores??next?.scores)}
  for(const r of res.results){if(r.reward.prize==='voucher'&&r.reward.status==='issued'&&r.reward.code){log.append(node('small','',r.reward.code),button('Sao chép mã',async()=>{try{await navigator.clipboard.writeText(r.reward.code);spinStatus.textContent='Đã sao chép mã.'}catch(e){spinStatus.textContent='Chọn mã để sao chép.'}}))}if(r.reward.status==='pending')log.append(node('small','','Quà đã ghi vào kho; kiểm tra trạng thái nhận.'))}
  spinStatus.textContent='Đã xác nhận '+res.results.length+' phần thưởng. Voucher và quà lưu trong Kho quà.';renderState();clearTimeout(logTimer);logTimer=setTimeout(()=>{log.hidden=true},6000);
 }catch(e){
  if(e.notCommitted){clearPending();spinNotice=(e.message||'Lượt chưa sử dụng.')+' Không trừ lượt.'}
  else if(pending)spinNotice='Chưa xác nhận được lượt trước. Kiểm tra lại khi có kết nối.';
  else spinNotice='Lượt đã xác nhận. Xem lại trong Kho quà.';
  spinStatus.textContent=spinNotice;
 }
 finally{try{reset();sceneEvent({phase:'idle',ms:1});stage.classList.remove('is-mixing','is-dispensing','is-opening');}finally{busy=false;spinning=false;unlockBatch();}await refresh();updateLiveSpin()}
}
spinButton?.addEventListener('click',()=>runSpin(!!pending));
function recoverPending(){if(pending&&!autoReconcile&&spinButton&&!busy){autoReconcile=true;runSpin(true)}}
window.addEventListener('online',()=>{if(pending&&!busy)runSpin(true)});

// Fullscreen keeps the same DOM, reward transaction and animation sequence.
function initFullscreen(){
 const btn=$('#mp2-fullscreen'),back=$('#mp2-fullscreen-back'),root=document.documentElement,stage=$('#mp2-gacha-stage'),gate=$('#mp2-entry-gate'),main=$('main');if(!btn||!back||!stage)return;
 let active=false,changing=false,nativeEntered=false,savedY=0,previousFocus=null;main.inert=true;
 const nativeElement=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
 const standalone=()=>window.matchMedia('(display-mode: fullscreen)').matches||window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
 function fit(){if(!active)return;const v=window.visualViewport,h=v?.height||window.innerHeight||root.clientHeight,w=v?.width||window.innerWidth||root.clientWidth;root.style.setProperty('--mp2-focus-height',Math.round(h)+'px');root.style.setProperty('--mp2-focus-width',Math.round(w)+'px');root.style.setProperty('--mp2-focus-top',Math.round(v?.offsetTop||0)+'px');root.style.setProperty('--mp2-focus-left',Math.round(v?.offsetLeft||0)+'px')}
 function mode(on){
  if(active===on){if(on)fit();return}active=on;root.classList.toggle('mp2-focus-mode',on);main.inert=!bootOpened;updateLiveSpin();btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',on?'Thoát toàn màn hình':'Mở toàn màn hình');btn.title=on?'Thoát toàn màn hình':'Toàn màn hình';
  if(on){fit();}else{for(const k of ['height','width','top','left'])root.style.removeProperty('--mp2-focus-'+k);window.scrollTo(0,savedY);if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true})}
 }
 async function enter(){
  if(active||changing)return;changing=true;savedY=window.scrollY||0;previousFocus=document.activeElement;
  try{const request=root.requestFullscreen||root.webkitRequestFullscreen;
   if(!standalone()&&request){try{const result=request.call(root);if(result&&typeof result.then==='function')await result;nativeEntered=!!nativeElement()}catch(e){nativeEntered=false}}
   mode(true);
  }finally{changing=false}
 }
 async function leave(){
  if(!active||changing)return;if(batchLocked||motion||spinning||busy){$('#mp2-arena-hint').textContent='Chờ xác nhận lượt hiện tại trước khi thoát.';return}changing=true;
  try{if(nativeElement()){const exit=document.exitFullscreen||document.webkitExitFullscreen;try{if(exit)await exit.call(document)}catch(e){if(nativeElement())return}}nativeEntered=false;mode(false);location.assign(gate.dataset.exit);
  }finally{changing=false}
 }
 function changed(){if(nativeElement()){nativeEntered=true;mode(true)}else if(nativeEntered){nativeEntered=false;if(!changing){if(batchLocked||motion||spinning||busy){mode(true)}else{mode(false);location.assign(gate.dataset.exit)}}}}
 btn.addEventListener('click',()=>active?leave():enter());back.addEventListener('click',leave);$('#mp2-load-retry').addEventListener('click',()=>location.reload());
 document.addEventListener('fullscreenchange',changed);document.addEventListener('webkitfullscreenchange',changed);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active&&!nativeElement()&&!dlg?.open){e.preventDefault();leave()}});
 window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);
 mode(true);bootStatus();setTimeout(()=>{if(!bootOpened){bootSlow=true;bootStatus()}},15000);
}
initFullscreen();
if(pending&&spinButton)setTimeout(recoverPending,300);
$('#mp2-render-retry')?.addEventListener('click',()=>{if(!batchLocked&&!busy)location.reload();else $('#mp2-spin-status').textContent='Đợi lượt hiện tại hoàn tất rồi tải lại.'});document.addEventListener('mp2:renderer',updateLiveSpin);setTimeout(()=>{if(stage.dataset.renderer!=='canvas2d-balanced'){const retry=$('#mp2-render-retry'),status=$('#mp2-render-status');if(retry)retry.hidden=false;if(status&&!status.hidden)status.querySelector('span').textContent='Sân đấu đang tải chậm. Bạn có thể tải lại game.'}},15000);
$('#mp2-history')?.closest('details')?.addEventListener('toggle',e=>{if(e.currentTarget.open&&!giftInventory&&!giftLoading)loadGiftInventory(false)});
$('#mp2-battle-pause')?.addEventListener('click',()=>{battlePaused=!battlePaused;const b=$('#mp2-battle-pause');b.setAttribute('aria-pressed',String(battlePaused));b.textContent=battlePaused?'▶':'Ⅱ';$('#mp2-battle-text').style.animationPlayState=battlePaused?'paused':'running';if(!battlePaused)battleNext()});battleTimer=setInterval(battleNext,6500);setInterval(renderEvents,1000);window.addEventListener('storage',e=>{if(e.key==='mp2-care-done')refresh()});window.addEventListener('focus',refresh);const arenaHud=$('.mp2-arena-hud'),arenaStage=$('#mp2-gacha-stage');function syncHudSize(){if(arenaHud&&arenaStage)arenaStage.style.setProperty('--mp2-hud-height',arenaHud.offsetHeight+'px')}syncHudSize();if(arenaHud&&typeof ResizeObserver==='function'){const hudObserver=new ResizeObserver(syncHudSize);hudObserver.observe(arenaHud)}else window.addEventListener('resize',syncHudSize);renderEvents();renderState();updateLiveSpin();if(!state.logged){renderTasks('daily',$('#mp2-daily'));renderTasks('weekly',$('#mp2-weekly'));renderHistory($('#mp2-history'))}refresh();setInterval(refresh,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();
