
'use strict';
const boot=window.MPSTORY_BOOT;
let sceneId='',sceneLine=0,sceneResult='',sceneReply='',typeTimer=0,typedText='',reactionKey='',sceneAudio=true,sceneMotion=true;
try{sceneAudio=localStorage.getItem('mpstory-scene-audio')!=='off';sceneMotion=localStorage.getItem('mpstory-scene-motion')!=='off';}catch(e){}
let titleOpen=true,replayOpening=false,confirmReset=false;
let s=boot.state,bag=[0,0,0],busy=false,pending=null,panel='',error='',talk='',muted=false,audio,dialogueIndex=0,guestKey='',guestMotion=0;
const el=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('vi-VN'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let selectedGuest=null,eventSeen=boot.state.live?.event_id||0,clockPerf=performance.now(),lastTick=0,tickInFlight=false,queuedIntent=null;
const P=boot.products, names=['Gà sấy','Tim sấy','Mix'];
const W=320,H=240;
let pixelScale=1;
const entityPositions=new Map();
// Scale in physical device pixels, not CSS pixels: a Retina phone may fit 3x even at 1x CSS.
function pixelFit(w,h,nw,nh,dpr=1){
 dpr=Math.max(1,Number(dpr)||1);
 const limit=Math.min(Math.max(0,w)*dpr/nw,Math.max(0,h)*dpr/nh);
 const k=Math.floor(limit+1e-8);
 return {scale:k>=1?k/dpr:limit/dpr,integer:k>=1,physical:k};
}
function alignPixel(n,dpr){return Math.round(n*dpr)/dpr;}
function fitPortrait(){
 // Intrinsic aspect ratio, fixed grid track, no resize observer feedback loop.
 const img=el('scenePortrait');img.style.width='';img.style.height='';
}
function fitIcons(root=document){
 const dpr=window.devicePixelRatio||1;
 root.querySelectorAll('.item-icon,.hud-icon').forEach(img=>{
  if(!img.naturalWidth||!img.naturalHeight)return;
  const target=img.classList.contains('hud-icon')?16:img.closest('.order-bubble')?24:window.innerHeight<=650?26:32;
  const f=pixelFit(target,target,img.naturalWidth,img.naturalHeight,dpr);
  if(f.scale>0){img.style.width=img.naturalWidth*f.scale+'px';img.style.height=img.naturalHeight*f.scale+'px';}
 });
}
// Positions are percentages of the locked 4:3 stage. top is ground contact.
const WAYS={door:[50,85],counter:[45,60],waiting:[76,78]};
const seatPositions=[[29,88],[71,88],[50,88],[12,75],[88,75],[29,73],[71,73],[50,73],[12,96],[88,96],[12,60],[88,60]];
const manifest=[
 {id:'shelf',file:'ke_hang.png',x:14,y:43,w:64,h:64,name:'Kệ hàng',panel:'market'},
 {id:'oven',file:'mach_say.png',x:86,y:43,w:64,h:64,name:'Máy sấy',panel:'make'},
 {id:'thai',file:'char_thai.png',x:35,y:49,w:32,h:64,name:'Thái',talk:'thai'},
 {id:'truc',file:'char_truc.png',x:65,y:49,w:32,h:64,name:'Trúc',talk:'truc'},
 {id:'counter',file:'quay_tinh_tien.png',x:50,y:60,w:96,h:64,name:'Thu ngân',panel:'book'},
 {id:'mo',file:'char_mo.png',x:73,y:60,w:32,h:32,name:'Mơ',talk:'mo'},
 {id:'laiky',file:'char_laiky.png',x:24,y:60,w:48,h:48,name:'Laiky',talk:'laiky'},
 ...seatPositions.map((pos,i)=>({id:'seat'+i,file:'seat_wait.png',x:pos[0],y:pos[1],w:24,h:32,name:'Ghế chờ'})),
 ...seatPositions.map((pos,i)=>({id:'guest'+i,file:'char_hanh.png',x:pos[0],y:pos[1]+1,w:24,h:48,name:'Khách'}))
];
const assetURL=file=>boot.art?.[file]||boot.assets+file;
const guestArt={'Tú 1':'char_tu1.png','Tú 2':'char_tu2.png','Ly':'char_ly.png','Nga':'char_nga.png','Trang':'char_trang.png','Thảo':'char_thao.png','Phi':'char_phi.png'};
const missing=new Set(), sprites=new Map();
let guestReady=false,guestVisible=false,guestWait=0,guestWaitAt=0,guestMoving=false,serverAt=Number(boot.state.server_now||Date.now()/1000),serverPerf=performance.now();
const serverNow=()=>serverAt+(performance.now()-serverPerf)/1000;
const ovenRemaining=()=>Math.max(0,Math.ceil((s.oven?.ready_at||0)-serverNow()));
function imageState(img,file){
 img.addEventListener('error',()=>{missing.add(file);img.hidden=true;el('assetNotice').hidden=false;});
 img.addEventListener('load',()=>{missing.delete(file);img.hidden=false;el('assetNotice').hidden=missing.size===0;});
}
function posPercent(value,extent){const dpr=window.devicePixelRatio||1;return (alignPixel(value*extent*pixelScale/100,dpr)/(extent*pixelScale)*100)+'%';}
function placeEntity(e,x=e.x,y=e.y){
 const node=sprites.get(e.id);if(!node)return;
 entityPositions.set(e.id,[x,y]);
 const left=posPercent(x-e.w/W*50,W),top=posPercent(y-e.h/H*100,H);
 node.actor.style.left=left;node.actor.style.top=top;node.actor.style.width=(100*e.w/W)+'%';node.actor.style.height=(100*e.h/H)+'%';
 node.actor.style.zIndex=String(Math.round(y*100)*16+manifest.indexOf(e)+1);
 node.label.style.left=left;node.label.style.top=top;node.label.style.width=(100*e.w/W)+'%';node.label.style.height=(100*e.h/H)+'%';
 node.emote.style.left=posPercent(Math.min(94,x+e.w/W*46),W);node.emote.style.top=posPercent(Math.max(5,y-e.h/H*100),H);
 if(e.id==='guest'){const bubble=el('orderBubble');bubble.style.left=posPercent(Math.max(19,Math.min(81,x)),W);bubble.style.top=posPercent(Math.max(20,y-e.h/H*100-1.5),H);}
 if(e.id==='oven'){const bar=el('ovenMeter');bar.style.left=posPercent(x,W);bar.style.top=posPercent(y+2,H);el('ovenSmoke').style.left=posPercent(x,W);el('ovenSmoke').style.top=posPercent(y-e.h/H*100+2,H);}
}
function setAnimation(node,mode,facing=node.facing||1){
 if(!node)return;const base=node.file.replace(/\.png$/,'');const url=boot.motion?.[base+'_'+mode+'.png']||'';
 node.face.style.transform='scaleX('+facing+')';node.facing=facing;
 if(node.mode===mode&&node.sheetURL===url)return;
 node.mode=mode;node.sheetURL=url;node.actor.dataset.motion=mode;node.actor.dataset.sheet=url?'yes':'no';
 if(url){node.sheet.src=url;node.sheet.hidden=false;node.sprite.hidden=true;}else{node.sheet.hidden=true;node.sprite.hidden=false;}
}
function setGuestSprite(node,order){if(!node||!order)return;const file=guestArt[order.name];const chosen=file&&boot.art?.[file]?file:'char_hanh.png';if(node.file!==chosen){node.file=chosen;node.sprite.src=assetURL(chosen);node.mode='';}setAnimation(node,'idle');}
function emote(id,kind){const n=sprites.get(id);if(!n)return;n.emote.dataset.kind=kind||'';n.emote.hidden=!kind;const url=boot.motion?.['emote_'+kind+'.png'];n.emoteImg.hidden=!url;if(url)n.emoteImg.src=url;n.emoteText.hidden=!!url;n.emoteText.textContent=({think:'…',exclaim:'!',sweat:'!',heart:'+',coin:'+'})[kind]||'';n.emote.setAttribute('aria-label',({think:'Đang chọn món',exclaim:'Đang sốt ruột',sweat:'Đợi lâu',heart:'Hài lòng',coin:'Thanh toán'})[kind]||'');}
function setVisible(n,on){n.actor.hidden=!on;n.label.hidden=!on;if(!on)n.emote.hidden=true;}
function initStage(){
 const bg=el('shopBackground');imageState(bg,'bg_shop.png');bg.src=assetURL('bg_shop.png');
 for(const e of manifest){
  const actor=document.createElement('div');actor.className='sprite-actor';actor.dataset.character=e.talk||e.id.startsWith('guest')?'yes':'no';
  const face=document.createElement('div');face.className='sprite-facing';const visual=document.createElement('div');visual.className='sprite-visual';
  const sprite=document.createElement('img');sprite.className='sprite-static';sprite.alt='';sprite.draggable=false;sprite.width=e.w;sprite.height=e.h;
  imageState(sprite,e.file);sprite.src=assetURL(e.file);
  const sheet=document.createElement('img');sheet.className='sprite-strip';sheet.alt='';sheet.draggable=false;sheet.hidden=true;
  sheet.addEventListener('error',()=>{sheet.hidden=true;sprite.hidden=false;actor.dataset.sheet='no';});
  visual.appendChild(sprite);visual.appendChild(sheet);face.appendChild(visual);actor.appendChild(face);el('entityLayer').appendChild(actor);
  const label=document.createElement(e.panel||e.talk?'button':'div');label.className='entity-label'+(e.panel||e.talk?' entity-hotspot':' entity-hidden');label.setAttribute('aria-label',e.name);label.title=e.name;
  if(e.panel)label.dataset.panel=e.panel;if(e.talk)label.dataset.talk=e.talk;
  const mark=document.createElement('div');mark.className='actor-emote';mark.hidden=true;const mi=document.createElement('img');mi.alt='';mi.hidden=true;const mt=document.createElement('span');mark.appendChild(mi);mark.appendChild(mt);el('uiLayer').appendChild(mark);
  el('uiLayer').appendChild(label);const node={actor,face,visual,sprite,sheet,label,emote:mark,emoteImg:mi,emoteText:mt,file:e.file,facing:1};sprites.set(e.id,node);placeEntity(e);setAnimation(node,'idle');
  if(e.id.startsWith('guest')||e.id.startsWith('seat'))setVisible(node,false);
 }
 const smoke=el('ovenSmoke'),url=boot.motion?.['emote_smoke.png'];if(url)smoke.src=url;else smoke.hidden=true;
}
function renderOven(){
 const job=s.oven,bar=el('ovenMeter'),smoke=el('ovenSmoke'),node=sprites.get('oven'),thai=sprites.get('thai');const remaining=ovenRemaining(),working=!!job&&remaining>0;
 bar.hidden=!job;node.actor.dataset.running=working?'yes':'no';smoke.hidden=!working||!boot.motion?.['emote_smoke.png'];setAnimation(thai,working?'work':'idle');
 if(job){const duration=Math.max(1,job.ready_at-job.started_at);el('ovenFill').style.width=Math.min(100,Math.max(0,100*(1-remaining/duration)))+'%';el('ovenTime').textContent=remaining?remaining+'s':'Xong';}
 document.querySelectorAll('[data-oven-time]').forEach(n=>n.textContent=remaining?remaining+'s':'Xong — thu hàng');
 document.querySelectorAll('[data-op="collect_oven"]').forEach(n=>n.disabled=!!remaining||busy||!!pending);
}
function activeMs(){return (s.live?.ms||0)+((s.phase==='open'&&!s.live?.paused&&!s.scene&&!sceneResult&&!document.hidden&&!error)?Math.min(1800,Math.max(0,performance.now()-clockPerf)):0);}
function selectGuest(id){if(selectedGuest===id)return;selectedGuest=id;bag=[0,0,0];}
function queueOrder(){return (s.live?.queue||[]).find(o=>o.id===selectedGuest)||null;}
function moveSeat(e,node,to,generation,exit=false){
 const from=exit?(entityPositions.get(e.id)||[e.x,e.y]):WAYS.door,start=performance.now();placeEntity(e,...from);setAnimation(node,'walk',to[0]<from[0]?-1:1);
 const end=()=>{if(node.generation!==generation)return;if(exit){setVisible(node,false);node.exiting=false;}else setAnimation(node,'idle');};
 if(reducedMotion()){placeEntity(e,...to);end();return;}
 const step=t=>{if(node.generation!==generation)return;const f=Math.min(1,(t-start)/800);placeEntity(e,from[0]+(to[0]-from[0])*f,from[1]+(to[1]-from[1])*f);if(f<1)requestAnimationFrame(step);else end();};requestAnimationFrame(step);
}
function queueBubble(node,e,o,packing){let bubble=node.bubble;if(!bubble){bubble=document.createElement('button');bubble.className='queue-bubble';node.bubble=bubble;el('uiLayer').appendChild(bubble);}
 bubble.hidden=false;bubble.dataset.guest=String(o.id);bubble.disabled=packing;bubble.dataset.active=String(selectedGuest===o.id);bubble.setAttribute('aria-label',o.name+' · '+(packing?'Đang đóng gói':'Chọn khách'));
 const key=String(o.id)+':'+packing+':'+(selectedGuest===o.id?bag.join(','):'');
 if(bubble.dataset.key!==key){bubble.dataset.key=key;bubble.innerHTML='<div class="queue-items">'+o.qty.map((n,i)=>n?'<span>'+itemIcon(i)+' '+(selectedGuest===o.id&&!packing?bag[i]+'/':'')+n+'</span>':'').join('')+'</div><div class="patience-track"><i></i></div>'; }
 const pos=entityPositions.get(e.id)||[e.x,e.y];bubble.style.left=posPercent(Math.max(11,Math.min(89,pos[0])),W);bubble.style.top=posPercent(Math.max(22,pos[1]-e.h/H*100+2),H);
 const remaining=packing?(o.end-activeMs())/(o.end-o.start):(o.deadline-activeMs())/o.patience;const fill=bubble.querySelector('i');if(fill){fill.style.width=Math.max(0,Math.min(100,remaining*100))+'%';fill.style.background=packing?'#6f9bc2':remaining>.5?'#59965d':remaining>.25?'#dba63f':'#c44e40';}
 if(!packing)emote(e.id,remaining<.25?'sweat':remaining<.5?'exclaim':'');else emote(e.id,'think');
}
function queueFeedback(){for(const ev of s.live?.events||[]){if(ev.seq<=eventSeen)continue;eventSeen=ev.seq;if(ev.kind==='paid'){const pos=seatPositions[ev.seat]||WAYS.counter;const x=document.createElement('div');x.className='cashpop';x.textContent='+'+fmt(ev.amount);x.style.left=pos[0]+'%';x.style.top=(pos[1]-25)+'%';el('uiLayer').appendChild(x);setTimeout(()=>x.remove(),900);}}}
function motionTick(){
 if(titleOpen||replayOpening)return;
 refreshQueue();renderOven();
 if(s.oven&&!ovenRemaining()&&!busy&&!pending&&!s.scene&&!sceneResult&&!document.hidden&&!error&&!s.live?.paused){submitIntent({op:'collect_oven'});return;}
 if(s.phase==='open'&&!s.scene&&!sceneResult&&!s.live?.paused&&!document.hidden&&!busy&&!pending&&performance.now()-lastTick>=1000){lastTick=performance.now();submitIntent({op:'tick'});}
}
function submitIntent(a){if(tickInFlight&&a.op!=='tick'){queuedIntent=a;return;}if(busy||pending)return;pending={...a,rev:s.rev,id:id()};request(pending);}
function maybePack(){if(s.order&&!s.live?.packing&&!s.live?.paused&&bag.every((n,k)=>n===s.order.qty[k]))submitIntent({op:'serve',guest:selectedGuest,bag:bag.slice()});}
function hudIcon(file){return boot.art?.[file]?'<img class="hud-icon" src="'+esc(assetURL(file))+'" width="16" height="16" alt="">':'';}
function itemIcon(i){return '<img class="item-icon" src="'+esc(assetURL(P[i].asset))+'" width="32" height="32" alt="" draggable="false">';}
function refreshQueue(){
 const live=s.live||{},queue=live.queue||[],packing=live.packing;for(let i=0;i<seatPositions.length;i++){
  const n=sprites.get('guest'+i),seat=sprites.get('seat'+i),e=manifest.find(a=>a.id==='guest'+i);setVisible(seat,i<(s.capacity||2));const compact=(s.capacity||2)>=8;if(e.w!==(compact?20:24)){e.w=compact?20:24;e.h=compact?40:48;const pos=entityPositions.get(e.id)||[e.x,e.y];placeEntity(e,...pos);}
  const o=queue.find(a=>a.seat===i)||(packing?.seat===i?packing:null);if(!o){if(n.bubble)n.bubble.hidden=true;if(n.current!==undefined){const id=n.current;n.generation=(n.generation||0)+1;delete n.current;n.exiting=true;const ev=(live.events||[]).find(a=>a.id===id);emote(e.id,ev?.kind==='paid'?'heart':'');moveSeat(e,n,WAYS.door,n.generation,true);}else if(!n.exiting)setVisible(n,false);continue;}
  const isPacking=packing?.id===o.id;if(n.current!==o.id){n.current=o.id;n.exiting=false;n.generation=(n.generation||0)+1;setGuestSprite(n,o);setVisible(n,true);moveSeat(e,n,[e.x,e.y],n.generation);}queueBubble(n,e,o,isPacking);
 }
 setAnimation(sprites.get('truc'),packing?'work':'idle');
}
function syncStage(){
 const q=s.live?.queue||[];if(!q.some(o=>o.id===selectedGuest)){selectedGuest=q[0]?.id??null;bag=[0,0,0];}
 s.order=queueOrder();guestReady=!!s.order&&!s.live?.paused;
 el('orderBubble').hidden=true;refreshQueue();queueFeedback();renderOven();
}
let lastSaleFeedback=false;
function fitStage(){
 const box=el('world'),stage=el('stage'),dpr=window.devicePixelRatio||1;
 const f=pixelFit(box.clientWidth,box.clientHeight,W,H,dpr);
 if(f.scale<=0)return;
 pixelScale=f.scale;
 const width=W*pixelScale,height=H*pixelScale;
 const rect=box.getBoundingClientRect(),ox=rect.left+box.clientLeft,oy=rect.top+box.clientTop;
 stage.style.width=width+'px';stage.style.height=height+'px';
 stage.style.left=(alignPixel(ox+(box.clientWidth-width)/2,dpr)-ox)+'px';
 stage.style.top=(alignPixel(oy+(box.clientHeight-height)/2,dpr)-oy)+'px';
 stage.dataset.pixelMode=f.integer?'integer-device':'small-screen-fallback';
 stage.dataset.pixelScale=String(f.physical);
 for(const e of manifest){const pos=entityPositions.get(e.id)||[e.x,e.y];placeEntity(e,...pos);}
 fitPortrait();fitIcons();
}
const chapters=['Trúc: Mở tiệm thôi, đứa nào báo thì tự kiểm điểm.','Mơ: Khách là thượng đế, chứ không phải chủ nợ.','Trúc: Laiky, mày nhìn kho bằng ánh mắt gì đấy?','Mơ: Tiệm Mun sale rồi. Đừng hoảng, xem lại giá.','Laiky: Idol khu phố xin nhận đơn!','Thái: Tối nay mình cố thêm chút nhé em.','Trúc: Bà Bảy tới rồi, Mơ mở sổ cho chị.'];
const lines={thai:['Thái: Anh sửa máy được, sửa tính con Mơ thì chịu.','Thái: Trúc ơi, anh đóng hàng xong rồi.'],truc:['Trúc: Laiky, mày tránh cái kho ra hộ chị.','Trúc: Anh yêu, khách đang cầm tiền kìa.'],mo:['Mơ: Ông Thái, con chó kia lại nhìn kho.','Mơ: Vào đây ngắm tao hay bán hàng?','Mơ: Đừng có manifest nữa, đi làm.'],laiky:['Laiky: Em không ăn vụng, em ăn công khai.','Laiky: Mẹ Trúc ơi, em xin vía giàu!','Laiky: Em đang kiểm định chất lượng bằng niềm tin.']};
function sound(ok){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(ok?660:220,t);o.frequency.setValueAtTime(ok?880:150,t+.07);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);}catch(e){}}
function btn(op,label,i=0,n=0,disabled=false){return '<button data-op="'+op+'" data-i="'+i+'" data-n="'+n+'" '+(disabled?'disabled':'')+'>'+label+'</button>'}
function renderTitle(){
 const root=el('titleScreen');root.hidden=!titleOpen;if(!titleOpen)return;
 const bg=el('titleBackdrop'),url=boot.art?.['title_art.png']||boot.art?.['bg_shop_expanded.png']||boot.art?.['bg_shop.png'];if(url&&bg.getAttribute('src')!==url)bg.src=url;
 const status=el('titleStatus');status.textContent=s.has_save?'Ngày '+s.day+' · '+fmt(s.cash)+' xu · Nợ '+fmt(s.debt)+' xu':'Một cửa tiệm nhỏ. Bốn thành viên. Một triệu xu nợ.';
 const controls=el('titleActions');const disabled=busy||pending?'disabled':'';
 if(confirmReset){controls.innerHTML='<div class="reset-warning"><b>Bắt đầu lại từ đầu?</b><p>Toàn bộ tiền, nợ, hàng hóa, nâng cấp và tiến độ truyện của cửa tiệm cũ sẽ bị xóa. Không thể hoàn tác. Tài khoản MondoPet, đơn hàng thật, voucher và Boss Đại Chiến không thay đổi.</p></div><button data-title="cancel" '+disabled+'>Giữ cửa tiệm cũ</button><button class="title-danger" data-title="reset" '+disabled+'>Xóa tiến độ và chơi mới</button>';}
 else controls.innerHTML=(s.has_save?'<button class="primary" data-title="continue" '+disabled+'>Chơi tiếp · Ngày '+s.day+'</button>':'')+'<button '+(!s.has_save?'class="primary"':'')+' data-title="new" '+disabled+'>Chơi mới</button>'+(s.has_save?'<button data-title="replay" '+disabled+'>Xem lại chương mở đầu</button>':'')+'<a href="/?mondoplay=1">Về MondoPlay</a>';
 if(error)controls.innerHTML+='<p class="err">'+esc(error)+'</p>';if(pending&&!busy)controls.innerHTML+='<button data-title="retry">Kiểm tra lại giao dịch</button>';
}
const draft={market:[3,3,3],make:[3,3,3]};
function capacityUsed(){return s.raw.reduce((a,b)=>a+b,0)+s.stock.reduce((a,b)=>a+b,0)+(s.oven?.n||0);}
function guide(){if(s.phase==='closed')return ['Tổng kết ngày '+s.day,'Xem lợi nhuận, trả nợ hoặc nâng cấp trước ngày mới.','book'];
 if(s.phase==='open')return s.live?.paused?['Đang tạm dừng','Tiếp tục khi đã sẵn sàng.','']:s.live?.packing?['Trúc đang đóng gói','Bạn có thể chuẩn bị đơn khách khác.','']:s.order?['Chạm món khách gọi','Chọn bong bóng của khách rồi chạm đúng số lượng.','']:['Đợi khách mới','Kiểm tra hàng trên kệ hoặc chuẩn bị mẻ tiếp theo.',''];
 if(s.oven)return ['Máy sấy đang chạy','Thành phẩm tự lên kệ khi mẻ hoàn tất.','make'];
 if(!s.stock.some(Boolean)&&!s.raw.some(Boolean))return ['1 · Đi chợ','Mua nguyên liệu trước khi mở cửa.','market'];
 if(!s.stock.some(Boolean))return ['2 · Chế biến','Chọn số lượng mẻ và xem thời gian sấy.','make'];
 return ['3 · Chuẩn bị mở cửa','Kiểm tra tồn kho, giá bán và vốn còn lại.','price'];
}
function render(){
 renderTitle();el('app').dataset.phase=s.phase;
 el('hud').innerHTML='<div><small>NGÀY '+s.day+'</small><b>'+({prep:'Chuẩn bị',open:'Đang bán',closed:'Tổng kết'}[s.phase])+'</b></div><div><small>TIỀN MẶT</small><b>'+fmt(s.cash)+'</b></div><div><small>NỢ CÒN LẠI</small><b>'+fmt(s.debt)+'</b></div>';
 syncStage();const qty=capacityUsed(),g=guide();el('chapterBtn').textContent=s.chapter?'Chương '+s.day:'Truyện';
 const msg=talk||'';el('stageSpeech').hidden=true;
 el('say').innerHTML='<div><b>'+esc(g[0])+'</b><span>'+esc(msg||g[1])+'</span></div>'+(g[2]?'<button data-panel="'+g[2]+'">'+({market:'Đi chợ',make:'Vào xưởng',price:'Định giá',book:'Xem sổ'}[g[2]])+'</button>':'');
 const active=!!s.order&&guestReady,ready=active&&!s.live?.packing&&bag.every((n,i)=>n===s.order.qty[i]);
 let h='<div class="order"><div><b>'+(s.phase==='open'?(active?'Đơn đang chọn':s.live?.packing?'Đang đóng gói':'Đón khách'):'Hàng hóa của tiệm')+'</b><small>'+(active?s.order.qty.map((n,i)=>n?esc(names[i])+' ×'+n:'').filter(Boolean).join(' · '):'Kho '+qty+'/30 · Uy tín '+s.rep)+'</small></div><small>'+s.idx+'/'+s.limit+' khách<br>Combo '+s.combo+'</small></div>';
 if(s.phase!=='closed'){
 h+='<div class="rack">';
 P.forEach((p,i)=>{const n=active?s.order.qty[i]:0,matched=n>0&&bag[i]===n,disabled=!active||bag[i]>=Math.min(s.stock[i],n)||s.live?.paused;
 h+='<div class="item '+(matched?'matched':'')+'"><button class="pick" data-local="plus" data-i="'+i+'" '+(disabled?'disabled':'')+'>'+itemIcon(i)+'<strong>'+esc(names[i])+'</strong><small>Kho '+s.stock[i]+' · '+fmt(s.prices[i])+'</small>'+(active&&n?'<b class="count">'+bag[i]+'/'+n+'</b>':'')+'</button>';
 if(active&&bag[i])h+='<button class="undo-item" data-local="minus" data-i="'+i+'">− Bớt 1</button>';
 else if(active&&n>s.stock[i]&&!s.oven)h+='<button class="undo-item" data-panel="make">Làm thêm</button>';
 h+='</div>';});h+='</div>';
 }
 if(s.oven)h+='<div class="oven-status"><span>Đang sấy · '+names[s.oven.i]+' ×'+s.oven.n+'</span><b data-oven-time></b><button data-op="collect_oven" '+(ovenRemaining()?'disabled':'')+'>Thu hàng</button></div>';
 if(s.phase==='open')h+='<div class="queue-summary"><span>Chỗ chờ '+((s.live?.queue?.length||0)+(s.live?.packing?1:0))+'/'+(s.capacity||2)+' · Mất '+((s.live?.lost||0)+(s.live?.missed||0))+'</span><button data-op="'+(s.live?.paused?'resume':'pause')+'">'+(s.live?.paused?'Tiếp tục':'Tạm dừng')+'</button></div>';
 h+='<div class="actions">';
 if(s.phase==='prep')h+=!s.stock.some(Boolean)?'<button class="primary" data-panel="'+(s.raw.some(Boolean)||s.oven?'make':'market')+'">'+(s.raw.some(Boolean)||s.oven?'Chuẩn bị mẻ đầu':'Đi chợ chuẩn bị hàng')+'</button>':'<button data-panel="price">Định giá</button><button class="primary" data-op="open">Mở cửa</button>';
 else if(s.phase==='open'&&active)h+='<button data-op="skip">Bỏ đơn</button><button class="primary" data-op="serve" '+(!ready?'disabled':'')+'>'+(s.live?.packing?'Đang đóng gói':ready?'Đóng gói · '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0)):'Chạm đủ món')+'</button>';
 else if(s.phase==='open')h+=s.live?.next>=s.limit&&!s.live?.packing?'<button class="primary" data-op="close" '+(s.oven||s.live?.paused?'disabled':'')+'>Đóng cửa · Tổng kết</button>':'<button disabled>'+ (s.live?.packing?'Trúc đang đóng gói…':'Đang đón khách…')+'</button>';
 else h+='<button data-panel="book">Tổng kết</button><button data-panel="upgrade">Nâng cấp</button><button class="primary" data-op="next">Ngày tiếp →</button>';
 h+='</div><div class="nav"><button data-panel="market">Chợ</button><button data-panel="make">Xưởng</button><button data-panel="price">Giá bán</button><button data-panel="book">Sổ sách</button><button data-panel="upgrade">Đầu tư</button></div><div class="err" role="alert">'+esc(error)+'</div>';
 if(pending&&!tickInFlight)h+='<button id="retry">Kiểm tra lại giao dịch</button>';
 el('game').innerHTML=h;
 if((busy||pending)&&!tickInFlight)el('game').querySelectorAll('[data-op],[data-local]').forEach(x=>x.disabled=true);
 if(s.live?.paused)el('game').querySelectorAll('[data-op]:not([data-op="resume"]),[data-local]').forEach(x=>x.disabled=true);
 if(panel)renderPanel();renderScene();renderOven();
}
const portraits={'Thái':'char_thai.png','Trúc':'char_truc.png','Mơ':'char_mo.png','Laiky':'char_laiky.png','Chị Hạnh':'char_hanh.png'};
const portraitNames={'Thái':'thai','Trúc':'truc','Mơ':'mo','Laiky':'laiky','Tú 1':'tu1','Tú 2':'tu2','Ly':'ly','Nga':'nga','Trang':'trang','Thảo':'thao','Phi':'phi'};
const emotionMaps={thai:{soft:'soft',surprise:'surprise',shock:'surprise',punch:'surprise'},truc:{happy:'happy',angry:'angry',shock:'angry',punch:'angry',surprise:'surprise',soft:'neutral'},laiky:{happy:'happy',surprise:'surprise',shock:'surprise',punch:'surprise'},mo:{angry:'angry',shock:'angry',punch:'angry',dry:'neutral',happy:'happy',surprise:'neutral'}};
const voices={thai:350,truc:510,mo:640,laiky:820};
function sceneVoice(name,cue){
 if(muted||!sceneAudio)return;
 try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),base=voices[portraitNames[name]]||420;o.type=cue==='shock'?'triangle':'sine';o.frequency.setValueAtTime(base,t);o.frequency.setValueAtTime(base*(cue==='shock'||cue==='punch'?1.32:.91),t+.07);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.15);}catch(e){}
}
function reducedMotion(){return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}
function updateSceneSettings(){el('sceneSound').textContent=sceneAudio?'Âm thanh: Bật':'Âm thanh: Tắt';el('sceneShake').textContent=sceneMotion?'Rung: Bật':'Rung: Tắt';el('sceneSound').setAttribute('aria-pressed',String(sceneAudio));el('sceneShake').setAttribute('aria-pressed',String(sceneMotion));}
function applyPortrait(name,cue='neutral'){
 const root=el('cutscene'),portrait=el('scenePortrait'),id=portraitNames[name],emotion=emotionMaps[id]?.[cue]||'neutral';
 const url=boot.portrait_v3?.[id]||boot.portraits?.[id+'-'+emotion]||boot.portraits?.[id+'-neutral']||(portraits[name]?assetURL(portraits[name]):'');
 root.dataset.side=(name==='Trúc'||name==='Mơ')?'right':'left';root.dataset.portrait=url?'yes':'no';
 portrait.hidden=!url;portrait.alt=url?name:'';
 if(url){if(portrait.getAttribute('src')!==url)portrait.src=url;fitPortrait();}
}
function sceneReaction(name,cue,key){
 if(reactionKey===key)return;reactionKey=key;
 const root=el('cutscene');root.dataset.cue=cue;sceneVoice(name,cue);
 if(!sceneMotion||reducedMotion()||!['shock','punch','surprise'].includes(cue))return;
 // Animate only the dialogue frame: portrait and text remain readable; one hit per line.
 const frame=el('sceneFrame'),power=cue==='shock'?6:cue==='punch'?4:2;
 if(frame.animate)frame.animate([{transform:'translateX(0)'},{transform:'translateX('+power+'px)'},{transform:'translateX('+(-power)+'px)'},{transform:'translateX('+Math.round(power/2)+'px)'},{transform:'translateX(0)'}],{duration:cue==='shock'?300:200,easing:'ease-out'});
 if(cue==='shock'&&typeof navigator!=='undefined'&&navigator.vibrate){try{navigator.vibrate(35);}catch(e){}}
}
function stopTyping(){if(typeTimer){clearInterval(typeTimer);typeTimer=0;}}
function renderScene(){
 const sc=replayOpening?boot.prologue:s.scene,root=el('cutscene');if(titleOpen){root.hidden=true;stopTyping();return;}if(!sc&&!sceneResult){root.hidden=true;stopTyping();sceneId='';reactionKey='';return;}
 if(panel){panel='';el('overlay').hidden=true;}
 root.hidden=false;root.dataset.opening=String(sc?.stage==='prologue');updateSceneSettings();
 if(sc&&sceneId!==sc.id){sceneId=sc.id;sceneLine=0;typedText='';stopTyping();}
 const done=!!sceneResult||sceneLine>=(sc?.lines.length||0);
 el('sceneTitle').textContent=sceneResult?'Kết quả lựa chọn':(sc.stage==='prologue'?'CHƯƠNG 0 · '+sc.title:'Ngày '+s.day+' · '+sc.label+' · '+sc.title);
 el('sceneCounter').textContent=sceneResult?'':Math.min(sceneLine+1,sc.lines.length)+'/'+sc.lines.length;
 const portrait=el('scenePortrait'),who=el('sceneWho'),speech=el('sceneText'),controls=el('sceneControls');
 if(sceneResult){stopTyping();root.dataset.cue='soft';applyPortrait(sceneResult.split(':')[0],'soft');who.textContent=sceneResult.split(':')[0];speech.textContent=sceneResult.includes(':')?sceneResult.slice(sceneResult.indexOf(':')+1).trim():sceneResult;controls.innerHTML='<button class="primary wide" data-scene="resume">Tiếp tục chơi</button>';return;}
 if(done){stopTyping();root.dataset.cue='neutral';applyPortrait('');who.textContent=sc.choices.length?'Sen quyết định':sc.stage==='prologue'?'Ngày mai bắt đầu':'Hết cảnh';speech.textContent=sc.choices.length?'Chọn cách xử lý của bạn.':sc.stage==='prologue'?'Tiệm nhỏ, nợ to! Hành trình của bốn đứa chính thức bắt đầu.':'Tiếp tục câu chuyện.';controls.innerHTML=sc.choices.length?sc.choices.map((c,i)=>'<button class="story-choice wide" data-scene-choice="'+i+'" '+(busy||pending||s.cash<c.cost?'disabled':'')+'>'+esc(c.label)+'<small>'+fmt(c.cost)+' xu · Uy tín '+(c.rep>=0?'+':'')+c.rep+'</small></button>').join(''):'<button class="primary wide" data-scene-choice="0" '+(busy||pending?'disabled':'')+'>'+(sc.stage==='prologue'?(replayOpening?'Về màn hình chính':'Bắt đầu ngày 1'):'Tiếp tục')+'</button>';
 }else{
 const [name,line,cue='neutral',setting='']=sc.lines[sceneLine];root.dataset.setting=setting;who.textContent=name;applyPortrait(name,cue);
 const key=sc.id+':'+sceneLine;
 if(typedText!==key){typedText=key;sceneReaction(name,cue,key);stopTyping();speech.textContent='';const chars=Array.from(line);let n=0;
 if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)speech.textContent=line;
 else typeTimer=setInterval(()=>{speech.textContent=chars.slice(0,++n).join('');if(n>=chars.length)stopTyping();},cue==='soft'?37:cue==='shock'?16:22);
 }
 controls.innerHTML='<button data-scene="skip">Bỏ qua thoại</button><button class="primary" data-scene="advance">Tiếp lời</button>';
 }
 if(error)controls.innerHTML+='<p class="err">'+esc(error)+'</p>';if(pending)controls.innerHTML+='<button class="wide" data-scene="retry">Kiểm tra lại giao dịch</button>';
}
function renderPanel(){
 el('overlay').dataset.scene=(panel==='market'&&boot.art?.['bg_market.png'])?'market':(panel==='make'&&boot.art?.['bg_workshop.png'])?'workshop':'';
 const titles={upgrade:'Đầu tư cửa tiệm',story:'Chương '+s.day+' · '+(s.chapter?.title||'Ngày mới'),market:'Chợ đầu mối',make:'Máy sấy của Thái',price:'Bảng giá của Trúc',book:'Sổ sách của Mơ'};el('mtitle').textContent=titles[panel];let h='';
 if(panel==='upgrade'){for(const [k,def] of Object.entries(s.upgrade_defs||{})){const lv=s.upgrades[k],fee=def.prices[lv];h+='<div class="goods"><div><b>'+esc(def.name)+' · C'+(lv+1)+'</b><small>'+esc(def.effects[lv])+'</small>'+(fee!==undefined?'<small>Tiếp: '+esc(def.effects[lv+1])+' · '+fmt(fee)+' xu</small>':'<small>Đã tối đa</small>')+'</div>'+(fee!==undefined?'<button data-op="upgrade" data-kind="'+k+'" '+(s.phase==='open'||s.cash-fee<80000?'disabled':'')+'>Mua</button>':'')+'</div>';}h+='<p>Chỉ nâng cấp trước hoặc sau ca. Giữ 80.000 xu vốn.</p>';
 }else if(panel==='story'){
 const ch=s.chapter;if(!ch){h='<p>Đã hoàn thành tuần đầu. Tiếp tục kinh doanh.</p>';}else{
 h=ch.lines.map(line=>'<p class="dialogue-line"><b>'+esc(line[0])+'</b><span>'+esc(line[1])+'</span></p>').join('');
 if(s.story_choice!==null&&s.story_choice!==undefined){h+='<p class="story-result">'+esc(ch.choices[s.story_choice].reply)+'</p>';}
 else if(s.phase==='prep')h+=ch.choices.map((v,i)=>'<button class="wide story-choice" data-op="story" data-i="'+i+'">'+esc(v.label)+'<small>'+ (v.cost?fmt(v.cost)+' xu · ':'')+'Uy tín '+(v.rep>=0?'+':'')+v.rep+'</small></button>').join('');
 else h+='<p>Đã mở ca; có thể đọc lại chương, lựa chọn chỉ thực hiện trước ca.</p>';
 }
  }else if(panel==='market'||panel==='make'||panel==='price'){
 const sceneFile=panel==='market'?'bg_market.png':panel==='make'?'bg_workshop.png':null;
 if(sceneFile&&boot.art?.[sceneFile])h+='<img class="location-scene" src="'+esc(assetURL(sceneFile))+'" alt="'+(panel==='market'?'Chợ nguyên liệu':'Xưởng sấy đông khô')+'" draggable="false">';
 h+='<div class="scene-wallet"><b>'+fmt(s.cash)+' xu</b><span>Kho '+capacityUsed()+'/30</span></div>';
 if(panel==='make'&&s.oven)h+='<div class="oven-status">Đang sấy '+names[s.oven.i]+' ×'+s.oven.n+' · <b data-oven-time></b> <button data-op="collect_oven" '+(ovenRemaining()?'disabled':'')+'>Thu hàng</button></div>';
 if(s.phase==='closed')h+='<p>Đã đóng cửa. Sang ngày mới để tiếp tục.</p>';
 else P.forEach((p,i)=>{
 const isMarket=panel==='market',isMake=panel==='make',nmax=isMarket?10:s.batch_cap||3;
 const n=panel==='price'?0:Math.max(1,Math.min(nmax,draft[panel][i]||1));
 const rawUnit=p.raw+(s.phase==='open'?1000:0),missing=Math.max(0,n-s.raw[i]),cost=isMarket?n*rawUnit:n*p.make+missing*rawUnit;
 const dry=Math.ceil(([4,5,6][i]+[2,2,3][i]*n)*(1-.1*(s.upgrades?.oven||0)));
 const blocked=s.cash<cost||capacityUsed()+(isMarket?n:missing)>30||(isMake&&!!s.oven)||s.live?.paused;
 h+='<article class="recipe"><div class="recipe-head">'+itemIcon(i)+'<div><b>'+esc(p.name)+'</b><small>Nguyên liệu '+s.raw[i]+' · Thành phẩm '+s.stock[i]+'</small></div></div>';
 if(panel==='price'){
 const unit=s.stock[i]?Math.ceil(s.stockcost[i]/s.stock[i]):p.raw+p.make;
 h+='<div class="recipe-detail"><span>Giá vốn ~'+fmt(unit)+'</span><span>Giá bán '+fmt(s.prices[i])+'</span></div>';
 h+=s.phase==='prep'?'<div class="buttons"><input type="number" min="5000" max="50000" id="price'+i+'" value="'+s.prices[i]+'">'+btn('price','Lưu giá',i)+'</div>':'<small>Chỉnh giá trước ca bán.</small>';
 }else{
 h+='<div class="recipe-step"><button data-draft="-1" data-i="'+i+'" '+(n<=1?'disabled':'')+'>−</button><b>'+n+' phần</b><button data-draft="1" data-i="'+i+'" '+(n>=nmax?'disabled':'')+'>+</button></div>';
 h+='<div class="recipe-detail"><span>'+(isMarket?'Giá nhập '+fmt(rawUnit)+'/phần':'Thiếu '+missing+' nguyên liệu · '+dry+' giây')+'</span><b>'+fmt(cost)+' xu</b></div>';
 h+='<button class="wide primary" data-op="'+(isMarket?'buy':'batch')+'" data-i="'+i+'" data-n="'+n+'" '+(blocked?'disabled':'')+'>'+(isMarket?'Mua '+n+' phần':'Sấy '+n+' phần')+'</button>';
 }
 h+='</article>';});
 }else{
 const r=s.history[s.history.length-1];h+=[['Tiền mặt',s.cash],['Nợ',s.debt],['Giá vốn tồn kho',s.stockcost.reduce((a,b)=>a+b,0)+s.rawcost.reduce((a,b)=>a+b,0)+(s.oven?.cost||0)+(s.live?.packing?.cost||0)],['Doanh thu ca',s.revenue],['Lợi nhuận ca',s.revenue-s.cogs-s.expense]].map(x=>'<div class="stat"><span>'+x[0]+'</span><b>'+fmt(x[1])+' xu</b></div>').join('');
 if(r&&s.phase==='closed')h+='<p>Ngày '+r.day+' · '+r.sales+' đơn thành công.</p>';
 if(s.phase==='closed'&&s.day>=7&&s.debt>0)h+='<button class="wide primary" data-op="pay">Trả nợ · giữ 80.000 vốn</button>';
 h+='<p>Tiền ảo, không ảnh hưởng kho thật hay Boss Đại Chiến.</p><button class="wide" id="read">Đọc lại tiến độ</button>';
 }
 if(error)h+='<p class="err">'+esc(error)+'</p>';if(pending)h+='<button class="wide" id="retryModal">↻ Kiểm tra lại giao dịch</button>';
 el('mbody').innerHTML=h;el('overlay').hidden=false;renderOven();
 if((busy||pending)&&!tickInFlight)el('mbody').querySelectorAll('[data-op],input').forEach(x=>x.disabled=true);
}
function pop(v){const x=document.createElement('div');x.className='cashpop';x.textContent='+'+fmt(v);const pos=entityPositions.get('guest')||WAYS.counter;x.style.left=pos[0]+'%';x.style.top=Math.max(10,pos[1]-30)+'%';el('uiLayer').appendChild(x);setTimeout(()=>x.remove(),900);}
async function request(a){if(busy)return;const tick=a?.op==='tick';tickInFlight=tick;busy=true;error='';if(!tick)render();let structural=true;
 try{const form=new URLSearchParams({action:'mpstory_action',nonce:boot.nonce,mode:a?'write':'read',payload:a?JSON.stringify(a):''}),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);let j;
 try{const r=await fetch(boot.url,{method:'POST',credentials:'same-origin',body:form,signal:ctrl.signal});j=await r.json();}finally{clearTimeout(timer);}
 if(j.success){if(a?.op==='start_story'||a?.op==='reset_story'){titleOpen=false;confirmReset=false;replayOpening=false;sceneId='';sceneLine=0;typedText='';eventSeen=0;selectedGuest=null;bag=[0,0,0];sceneResult='';}const old=s;const oldShape=JSON.stringify([old.live?.queue,old.live?.packing,old.live?.paused,old.scene,old.cash,old.idx,old.oven]);s=j.data;clockPerf=performance.now();if(s.day!==old.day){eventSeen=0;selectedGuest=null;}if(tick)structural=oldShape!==JSON.stringify([s.live?.queue,s.live?.packing,s.live?.paused,s.scene,s.cash,s.idx,s.oven]);s.order=queueOrder();serverAt=Number(s.server_now||Date.now()/1000);serverPerf=performance.now();pending=null;talk='';if(!a||a.op==='serve'||a.op==='skip')bag=[0,0,0];else bag=bag.map((n,i)=>Math.min(n,s.stock[i]));if(a?.op==='serve'&&s.cash>old.cash){lastSaleFeedback=true;pop(s.cash-old.cash);}if(a?.op==='make'||a?.op==='batch'){panel='';el('overlay').hidden=true;}if(a?.op==='story'||a?.op==='story_scene'){if(old.scene?.choices?.length){sceneResult=s.last;sceneId='';}panel='';el('overlay').hidden=true;}if(!tick)sound(true);}
 else{if(j.data?.state){s=j.data.state;serverAt=Number(s.server_now||Date.now()/1000);serverPerf=performance.now();bag=[0,0,0];pending=null;}else if(j.data?.message&&!j.data.message.startsWith('Chưa xác nhận'))pending=null;error=j.data?.message||'Chưa xác nhận được giao dịch.';sound(false);}
 }catch(e){error='Mất kết nối. Kiểm tra lại giao dịch trước khi chơi tiếp.';}finally{busy=false;tickInFlight=false;if(structural||error||!tick)render();else{refreshQueue();renderOven();}const next=queuedIntent;queuedIntent=null;if(next&&!pending&&!error&&!s.scene&&!sceneResult)submitIntent(next);}
}
function id(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
el('app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.title){const act=b.dataset.title;if(busy)return;
 if(act==='retry'){request(pending||null);return;}if(pending)return;
 if(act==='continue'){titleOpen=false;confirmReset=false;sceneId='';clockPerf=performance.now();render();return;}
 if(act==='replay'){titleOpen=false;replayOpening=true;sceneId='';sceneLine=0;typedText='';render();return;}
 if(act==='new'){if(s.has_save){confirmReset=true;renderTitle();}else submitIntent({op:'start_story'});return;}
 if(act==='cancel'){confirmReset=false;renderTitle();return;}
 if(act==='reset'&&confirmReset){submitIntent({op:'reset_story',confirm:'RESET_SHOP'});return;}
 }
 if(titleOpen)return;
 if(b.dataset.scene||b.dataset.sceneChoice!==undefined){
 const act=b.dataset.scene;
 if(act==='sound'||act==='shake'){if(act==='sound')sceneAudio=!sceneAudio;else sceneMotion=!sceneMotion;try{localStorage.setItem('mpstory-scene-audio',sceneAudio?'on':'off');localStorage.setItem('mpstory-scene-motion',sceneMotion?'on':'off');}catch(e){}updateSceneSettings();return;}
 if(act==='retry'){request(pending||null);return;}
 if(busy||pending)return;
 if(act==='resume'){sceneResult='';renderScene();return;}
 const sc=replayOpening?boot.prologue:s.scene;if(!sc)return;
 if(act==='skip'){stopTyping();sceneLine=sc.lines.length;renderScene();return;}
 if(act==='advance'){if(typeTimer){stopTyping();el('sceneText').textContent=sc.lines[sceneLine][1];}else{sceneLine++;typedText='';renderScene();}return;}
 if(replayOpening){replayOpening=false;titleOpen=true;sceneId='';render();return;}
 const a={op:sc.stage==='intro'?'story':'story_scene',scene:sc.id,i:Number(b.dataset.sceneChoice),rev:s.rev,id:id()};pending=a;request(a);return;
 }
 if(s.scene||sceneResult||replayOpening)return;
 if(b.id==='mainMenu'){if(busy||pending)return;titleOpen=true;confirmReset=false;panel='';el('overlay').hidden=true;render();return;}
 if(b.dataset.guest!==undefined){if((busy&&!tickInFlight)||s.live?.paused)return;selectGuest(Number(b.dataset.guest));render();return;}
 if(b.id==='mute'){muted=!muted;b.textContent=muted?'♪ ×':'♫';return;}
 if(b.id==='mclose'){panel='';el('overlay').hidden=true;return;}
 if(b.id==='retry'||b.id==='retryModal'||b.id==='read'){request(pending||null);return;}
 if(b.dataset.panel){panel=b.dataset.panel;renderPanel();return;}
 if(b.dataset.draft!==undefined&&draft[panel]){const i=Number(b.dataset.i),max=panel==='market'?10:s.batch_cap||3;draft[panel][i]=Math.max(1,Math.min(max,(draft[panel][i]||1)+Number(b.dataset.draft)));renderPanel();return;}
 if(b.dataset.talk){const a=lines[b.dataset.talk];talk=a[dialogueIndex++%a.length];render();return;}
 if((busy||pending)&&!tickInFlight)return;const i=Number(b.dataset.i||0);
 if(b.dataset.local){if(!guestReady||!s.order)return;bag[i]=Math.max(0,Math.min(s.stock[i],s.order.qty[i],bag[i]+(b.dataset.local==='plus'?1:-1)));sound(true);render();maybePack();return;}
 const op=b.dataset.op;if(!op||((op==='serve'||op==='skip')&&!guestReady))return;const a={op,i};if(Number(b.dataset.n)>0)a.n=Number(b.dataset.n);if(op==='price')a.value=Number(el('price'+i).value);if(op==='serve'||op==='skip')a.guest=selectedGuest;if(op==='serve')a.bag=bag.slice();if(op==='upgrade')a.kind=b.dataset.kind;submitIntent(a);
});
function fit(){const v=window.visualViewport,h=v&&v.scale===1?v.height:window.innerHeight;if(h>0)document.documentElement.style.setProperty('--vh',Math.floor(h)+'px')}
initStage();fit();fitStage();window.addEventListener('resize',()=>{fit();fitStage()},{passive:true});window.visualViewport?.addEventListener('resize',()=>{fit();fitStage()},{passive:true});if(window.ResizeObserver)new ResizeObserver(fitStage).observe(el('world'));
el('app').addEventListener('error',e=>{if(e.target.classList?.contains('item-icon'))e.target.hidden=true;},true);
el('app').addEventListener('load',e=>{if(e.target.id==='scenePortrait')fitPortrait();else if(e.target.classList?.contains('item-icon')||e.target.classList?.contains('hud-icon'))fitIcons(e.target.parentElement);},true);
// Portrait geometry is pure CSS; no observer writes dimensions.

render();
 
setInterval(motionTick,250);
