
'use strict';
const boot=window.MPSTORY_BOOT;
let sceneId='',sceneLine=0,sceneResult='',sceneReply='',typeTimer=0,typedText='',reactionKey='',sceneAudio=true,sceneMotion=true;
try{sceneAudio=localStorage.getItem('mpstory-scene-audio')!=='off';sceneMotion=localStorage.getItem('mpstory-scene-motion')!=='off';}catch(e){}
let s=boot.state,bag=[0,0,0],busy=false,pending=null,panel='',error='',talk='',muted=false,audio,dialogueIndex=0,guestKey='',guestMotion=0;
const el=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('vi-VN'),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
 const img=el('scenePortrait'),box=img.parentElement;
 if(img.hidden||!box||!img.naturalWidth||!img.naturalHeight)return;
 const dpr=window.devicePixelRatio||1;
 const f=pixelFit(box.clientWidth,box.clientHeight,img.naturalWidth,img.naturalHeight,dpr);
 if(f.scale>0){img.style.width=img.naturalWidth*f.scale+'px';img.style.height=img.naturalHeight*f.scale+'px';}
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
// All positions use world pixels; x/y are the bottom-center ground contact.
const manifest=[
 {id:'shelf',file:'ke_hang.png',x:44,y:132,w:64,h:64,name:'Kệ hàng',panel:'market'},
 {id:'oven',file:'mach_say.png',x:276,y:135,w:64,h:64,name:'Máy sấy',panel:'make'},
 {id:'thai',file:'char_thai.png',x:116,y:149,w:32,h:64,name:'Thái',talk:'thai'},
 {id:'truc',file:'char_truc.png',x:202,y:149,w:32,h:64,name:'Trúc',talk:'truc'},
 {id:'counter',file:'quay_tinh_tien.png',x:160,y:178,w:96,h:64,name:'Thu ngân',panel:'book'},
 {id:'mo',file:'char_mo.png',x:227,y:193,w:32,h:32,name:'Mơ',talk:'mo'},
 {id:'laiky',file:'char_laiky.png',x:69,y:220,w:48,h:48,name:'Laiky',talk:'laiky'},
 {id:'guest',file:'char_hanh.png',x:148,y:224,w:32,h:64,name:'Chị Hạnh'},
 {id:'waiting',file:'char_hanh.png',x:266,y:233,w:32,h:64,name:'Khách chờ'}
];
const assetURL=file=>boot.art?.[file]||boot.assets+file;
const guestArt={'Tú 1':'char_tu1.png','Tú 2':'char_tu2.png','Ly':'char_ly.png','Nga':'char_nga.png','Trang':'char_trang.png','Thảo':'char_thao.png','Phi':'char_phi.png'};
function setGuestSprite(node,order){if(!node||!order)return;const file=guestArt[order.name];const url=assetURL(file&&boot.art?.[file]?file:'char_hanh.png');if(node.sprite.getAttribute('src')!==url)node.sprite.src=url;}
function positionOrderBubble(x,y,h){const bubble=el('orderBubble');bubble.style.left=(Math.max(56,Math.min(W-56,x))*pixelScale)+'px';bubble.style.top=(Math.max(56,y-h-4)*pixelScale)+'px';}
const missing=new Set(), sprites=new Map();
function imageState(img,file){
 img.addEventListener('error',()=>{missing.add(file);img.hidden=true;el('assetNotice').hidden=false;});
 img.addEventListener('load',()=>{missing.delete(file);img.hidden=false;el('assetNotice').hidden=missing.size===0;});
}
function placeEntity(e,x=e.x,y=e.y){
 const node=sprites.get(e.id);if(!node)return;
 const px=Math.round(x),py=Math.round(y);entityPositions.set(e.id,[px,py]);
 node.sprite.style.left=(px-Math.round(e.w/2))*pixelScale+'px';
 node.sprite.style.top=(py-e.h)*pixelScale+'px';
 node.sprite.style.width=e.w*pixelScale+'px';node.sprite.style.height=e.h*pixelScale+'px';
 node.sprite.style.zIndex=String(py*16+manifest.indexOf(e)+1);
 node.label.style.left=(px*pixelScale)+'px';node.label.style.top=((py-e.h-3)*pixelScale)+'px';node.label.style.width=e.w*pixelScale+'px';node.label.style.height=e.h*pixelScale+'px';if(e.id==='guest')positionOrderBubble(px,py,e.h);
}
function initStage(){
 const bg=el('shopBackground');imageState(bg,'bg_shop.png');bg.src=assetURL('bg_shop.png');
 for(const e of manifest){
  const sprite=document.createElement('img');sprite.className='sprite';sprite.alt='';sprite.draggable=false;
  sprite.width=e.w;sprite.height=e.h;
  imageState(sprite,e.file);sprite.src=assetURL(e.file);el('entityLayer').appendChild(sprite);
  const label=document.createElement(e.panel||e.talk?'button':'div');label.className='entity-label'+(e.panel||e.talk?' entity-hotspot':' entity-hidden');label.setAttribute('aria-label',e.name);label.title=e.name;label.textContent='';
  if(e.panel)label.dataset.panel=e.panel;if(e.talk)label.dataset.talk=e.talk;
  el('uiLayer').appendChild(label);sprites.set(e.id,{sprite,label});placeEntity(e);
 }
}
function hudIcon(file){return boot.art?.[file]?'<img class="hud-icon" src="'+esc(assetURL(file))+'" width="16" height="16" alt="">':'';}
function itemIcon(i){return '<img class="item-icon" src="'+esc(assetURL(P[i].asset))+'" width="32" height="32" alt="" draggable="false">';}
function syncStage(){
 const e=manifest.find(e=>e.id==='guest'),node=sprites.get('guest');if(!node)return;
 node.sprite.style.display=s.order?'':'none';node.label.style.display=s.order?'':'none';
 setGuestSprite(node,s.order);
 const waiting=sprites.get('waiting');if(waiting){waiting.sprite.style.display=s.waiting?'':'none';waiting.label.style.display=s.waiting?'':'none';setGuestSprite(waiting,s.waiting);}
 const orderBubble=el('orderBubble');orderBubble.hidden=!s.order;
 if(s.order)orderBubble.innerHTML='<div>'+s.order.qty.map((n,i)=>n?'<span>'+itemIcon(i)+' '+bag[i]+'/'+n+'</span>':'').join('')+'</div>';
 const key=s.order?s.day+':'+s.idx:'';
 if(key!==guestKey){guestKey=key;const generation=++guestMotion;if(key&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){const start=performance.now();const move=t=>{if(generation!==guestMotion)return;const p=Math.min(1,(t-start)/650);placeEntity(e,290+(e.x-290)*p,238+(e.y-238)*p);if(p<1)requestAnimationFrame(move);};requestAnimationFrame(move);}else placeEntity(e);} 
}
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
function render(){
 el('hud').innerHTML='<div><small>NGÀY '+s.day+'</small><b>'+({prep:'Chuẩn bị',open:'Mở cửa',closed:'Đóng cửa'}[s.phase])+'</b></div><div><small>◉ TIỀN MẶT</small><b>'+fmt(s.cash)+'</b></div><div><small>NỢ CÒN LẠI</small><b>'+fmt(s.debt)+'</b></div>';
 const text=talk||s.last||chapters[Math.min(s.day-1,6)],colon=text.indexOf(':');
 const speaker=text.slice(0,colon);const entity=manifest.find(e=>e.name===speaker&&e.talk);const speech=el('stageSpeech');
 speech.hidden=!talk||!entity;
 if(talk&&entity){speech.textContent=text.slice(colon+1).trim();speech.style.left=(100*Math.max(66,Math.min(W-66,entity.x))/W)+'%';speech.style.top=(100*Math.max(48,entity.y-entity.h-25)/H)+'%';}el('say').innerHTML=colon>=0?'<b>'+esc(text.slice(0,colon))+'</b><span>'+esc(text.slice(colon+1))+'</span>':esc(text);
 syncStage();
 const qty=s.raw.reduce((a,b)=>a+b,0)+s.stock.reduce((a,b)=>a+b,0);
 el('chapterBtn').textContent=s.chapter?'Chương '+s.day+(s.story_choice==null?' •':''):'Truyện';
 const fresh=s.day===1&&s.phase==='prep'&&qty===0;
 const ready=!!s.order&&bag.every((n,i)=>n===s.order.qty[i]);
 let h='<div class="order"><div><b>'+(s.order?esc(s.order.name)+' · '+s.order.qty.map((n,i)=>n?names[i]+' ×'+n:'').filter(Boolean).join(' · '):s.phase==='prep'?(fresh?'Ngày đầu · Khai trương tiệm nhỏ':'Chuẩn bị hàng để mở cửa'):s.phase==='closed'?'Đã tổng kết ca bán':'Hết khách trong ca')+'</b><small>'+ (s.order?'Ngân sách '+fmt(s.order.budget)+' · Giỏ '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0)):'Kho '+qty+'/30 · '+hudIcon('icon_heart.png')+'Uy tín '+s.rep)+'</small></div><small>'+s.idx+'/'+s.limit+' khách<br>Combo '+s.combo+'</small></div>';
 if(s.phase!=='closed'){
 h+='<div class="rack">';
 P.forEach((p,i)=>{const n=s.order?s.order.qty[i]:0;const shortage=Math.max(0,n-s.stock[i]);const matched=!!s.order&&n>0&&bag[i]===n;
 h+='<div class="item '+(matched?'matched':'')+'"><button class="pick" data-local="plus" data-i="'+i+'" '+(!s.order||bag[i]>=s.stock[i]?'disabled':'')+'>'+itemIcon(i)+'<strong>'+names[i]+'</strong><small>Kho '+s.stock[i]+' · '+fmt(s.prices[i])+'</small>'+(s.order?'<b class="count">'+bag[i]+'/'+n+'</b>':'')+'</button>';
 if(s.order){h+='<div class="step"><button data-local="minus" data-i="'+i+'" '+(!bag[i]?'disabled':'')+' aria-label="Bớt '+names[i]+'">−</button><b>'+bag[i]+'</b><button data-local="plus" data-i="'+i+'" '+(bag[i]>=s.stock[i]?'disabled':'')+' aria-label="Thêm '+names[i]+'">+</button></div>'+(shortage?'<button class="restock" data-op="batch" data-i="'+i+'" data-n="'+Math.min(5,Math.max(2,shortage))+'">Làm thêm '+Math.min(5,Math.max(2,shortage))+'</button>':'');}
 else if(!fresh)h+='<button data-op="batch" data-i="'+i+'" data-n="5">Làm mẻ 5</button>';
 h+='</div>';});h+='</div>';
 }
 h+='<div class="actions">';
 if(s.phase==='prep')h+=fresh?'<button class="primary" data-op="starter">Chuẩn bị 12 gói & mở tiệm · 129.000 xu</button>':'<button class="primary" data-op="open" '+(!s.stock.some(n=>n)?'disabled':'')+'>Mở cửa đón khách</button>';
 else if(s.order)h+='<button data-op="skip">Bỏ qua</button><button class="primary" data-op="serve" '+(!ready?'disabled':'')+'>'+(ready?'Giao hàng · '+fmt(bag.reduce((a,n,i)=>a+n*s.prices[i],0)):'Chọn đủ món khách gọi')+'</button>';
 else if(s.phase==='open')h+='<button class="primary" data-op="close">Đóng cửa · Tổng kết</button>';
 else h+='<button data-panel="book">Tổng kết</button><button class="primary" data-op="next">Ngày tiếp theo →</button>';
 h+='</div><div class="nav"><button data-panel="market">Nhập hàng</button><button data-panel="make">Chế biến</button><button data-panel="price">Định giá</button><button data-panel="book">Sổ sách</button></div><div class="err" role="alert">'+esc(error)+'</div>';
 if(pending)h+='<button id="retry">↻ Kiểm tra lại giao dịch</button>';
 el('game').innerHTML=h;
 if(busy||pending)el('game').querySelectorAll('[data-op],[data-local]').forEach(x=>x.disabled=true);
 if(panel)renderPanel();
 renderScene();
}
const portraits={'Thái':'char_thai.png','Trúc':'char_truc.png','Mơ':'char_mo.png','Laiky':'char_laiky.png','Chị Hạnh':'char_hanh.png'};
const portraitNames={'Thái':'thai','Trúc':'truc','Mơ':'mo','Laiky':'laiky'};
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
 const url=boot.portraits?.[id+'-'+emotion]||boot.portraits?.[id+'-neutral']||(portraits[name]?assetURL(portraits[name]):'');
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
 const sc=s.scene,root=el('cutscene');if(!sc&&!sceneResult){root.hidden=true;stopTyping();sceneId='';reactionKey='';return;}
 if(panel){panel='';el('overlay').hidden=true;}
 root.hidden=false;updateSceneSettings();
 if(sc&&sceneId!==sc.id){sceneId=sc.id;sceneLine=0;typedText='';stopTyping();}
 const done=!!sceneResult||sceneLine>=(sc?.lines.length||0);
 el('sceneTitle').textContent=sceneResult?'Kết quả lựa chọn':('Ngày '+s.day+' · '+sc.label+' · '+sc.title);
 el('sceneCounter').textContent=sceneResult?'':Math.min(sceneLine+1,sc.lines.length)+'/'+sc.lines.length;
 const portrait=el('scenePortrait'),who=el('sceneWho'),speech=el('sceneText'),controls=el('sceneControls');
 if(sceneResult){stopTyping();root.dataset.cue='soft';applyPortrait(sceneResult.split(':')[0],'soft');who.textContent=sceneResult.split(':')[0];speech.textContent=sceneResult.includes(':')?sceneResult.slice(sceneResult.indexOf(':')+1).trim():sceneResult;controls.innerHTML='<button class="primary wide" data-scene="resume">Tiếp tục chơi</button>';return;}
 if(done){stopTyping();root.dataset.cue='neutral';applyPortrait('');who.textContent=sc.choices.length?'Sen quyết định':'Hết cảnh';speech.textContent=sc.choices.length?'Chọn cách xử lý của bạn.':'Tiếp tục câu chuyện.';controls.innerHTML=sc.choices.length?sc.choices.map((c,i)=>'<button class="story-choice wide" data-scene-choice="'+i+'" '+(busy||pending||s.cash<c.cost?'disabled':'')+'>'+esc(c.label)+'<small>'+fmt(c.cost)+' xu · Uy tín '+(c.rep>=0?'+':'')+c.rep+'</small></button>').join(''):'<button class="primary wide" data-scene-choice="0" '+(busy||pending?'disabled':'')+'>Tiếp tục</button>';
 }else{
 const [name,line,cue='neutral']=sc.lines[sceneLine];who.textContent=name;applyPortrait(name,cue);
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
 const titles={story:'Chương '+s.day+' · '+(s.chapter?.title||'Ngày mới'),market:'Chợ đầu mối',make:'Máy sấy của Thái',price:'Bảng giá của Trúc',book:'Sổ sách của Mơ'};el('mtitle').textContent=titles[panel];let h='';
 if(panel==='story'){
 const ch=s.chapter;if(!ch){h='<p>Đã hoàn thành tuần đầu. Tiếp tục kinh doanh.</p>';}else{
 h=ch.lines.map(line=>'<p class="dialogue-line"><b>'+esc(line[0])+'</b><span>'+esc(line[1])+'</span></p>').join('');
 if(s.story_choice!==null&&s.story_choice!==undefined){h+='<p class="story-result">'+esc(ch.choices[s.story_choice].reply)+'</p>';}
 else if(s.phase==='prep')h+=ch.choices.map((v,i)=>'<button class="wide story-choice" data-op="story" data-i="'+i+'">'+esc(v.label)+'<small>'+ (v.cost?fmt(v.cost)+' xu · ':'')+'Uy tín '+(v.rep>=0?'+':'')+v.rep+'</small></button>').join('');
 else h+='<p>Đã mở ca; có thể đọc lại chương, lựa chọn chỉ thực hiện trước ca.</p>';
 }
  }else if(panel==='market'||panel==='make'||panel==='price'){
 const sceneFile=panel==='market'?'bg_market.png':panel==='make'?'bg_workshop.png':null;
 if(sceneFile&&boot.art?.[sceneFile])h+='<img class="location-scene" src="'+esc(assetURL(sceneFile))+'" alt="'+(panel==='market'?'Chợ nguyên liệu':'Xưởng sấy đông khô')+'" draggable="false">';
 if(s.phase==='closed')h='<p>Đã đóng cửa. Sang ngày mới để tiếp tục.</p>';
 else P.forEach((p,i)=>{const q=panel==='market'?s.raw[i]:s.stock[i],cost=panel==='market'?p.raw+(s.phase==='open'?1000:0):p.make;h+='<div class="goods"><div><b>'+itemIcon(i)+' '+esc(p.name)+'</b><small>'+(panel==='price'?'Giá hiện tại '+fmt(s.prices[i]):panel==='market'?'Nguyên liệu '+q+' · '+fmt(cost)+'/phần':'Nguyên liệu '+s.raw[i]+' · Thành phẩm '+q+' · '+fmt(cost)+'/phần')+'</small></div><div class="buttons">';
 if(panel==='price')h+=s.phase==='prep'?'<input type="number" min="5000" max="50000" id="price'+i+'" value="'+s.prices[i]+'">'+btn('price','Lưu',i):'<small>Chỉnh trước ca</small>';
 else h+=btn(panel==='market'?'buy':'make','+1',i,1,panel==='make'&&!s.raw[i])+btn(panel==='market'?'buy':'make','+5',i,panel==='make'?Math.min(5,s.raw[i]):5,panel==='make'&&!s.raw[i]);h+='</div></div>';});
 }else{
 const r=s.history[s.history.length-1];h+=[['Tiền mặt',s.cash],['Nợ',s.debt],['Giá vốn tồn kho',s.stockcost.reduce((a,b)=>a+b,0)+s.rawcost.reduce((a,b)=>a+b,0)],['Doanh thu ca',s.revenue],['Lợi nhuận ca',s.revenue-s.cogs-s.expense]].map(x=>'<div class="stat"><span>'+x[0]+'</span><b>'+fmt(x[1])+' xu</b></div>').join('');
 if(r&&s.phase==='closed')h+='<p>Ngày '+r.day+' · '+r.sales+' đơn thành công.</p>';
 if(s.phase==='closed'&&s.day>=7&&s.debt>0)h+='<button class="wide primary" data-op="pay">Trả nợ · giữ 80.000 vốn</button>';
 h+='<p>Tiền ảo, không ảnh hưởng kho thật hay Boss Đại Chiến.</p><button class="wide" id="read">Đọc lại tiến độ</button>';
 }
 if(error)h+='<p class="err">'+esc(error)+'</p>';if(pending)h+='<button class="wide" id="retryModal">↻ Kiểm tra lại giao dịch</button>';
 el('mbody').innerHTML=h;el('overlay').hidden=false;
 if(busy||pending)el('mbody').querySelectorAll('[data-op],input').forEach(x=>x.disabled=true);
}
function pop(v){const x=document.createElement('div');x.className='cashpop';x.textContent='+'+fmt(v);el('uiLayer').appendChild(x);setTimeout(()=>x.remove(),900);}
async function request(a){if(busy)return;busy=true;error='';render();
 try{const form=new URLSearchParams({action:'mpstory_action',nonce:boot.nonce,mode:a?'write':'read',payload:a?JSON.stringify(a):''}),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);let j;
 try{const r=await fetch(boot.url,{method:'POST',credentials:'same-origin',body:form,signal:ctrl.signal});j=await r.json();}finally{clearTimeout(timer);}
 if(j.success){const old=s;s=j.data;pending=null;talk='';if(!a||a.op==='serve'||a.op==='skip'||s.idx!==old.idx)bag=[0,0,0];else bag=bag.map((n,i)=>Math.min(n,s.stock[i]));if(a?.op==='serve'&&s.cash>old.cash){pop(s.cash-old.cash);}if(a?.op==='story'||a?.op==='story_scene'){if(old.scene?.choices?.length){sceneResult=s.last;sceneId='';}panel='';el('overlay').hidden=true;}sound(true);}
 else{if(j.data?.state){s=j.data.state;bag=[0,0,0];pending=null;}else if(j.data?.message&&!j.data.message.startsWith('Chưa xác nhận'))pending=null;error=j.data?.message||'Chưa xác nhận được giao dịch.';sound(false);}
 }catch(e){error='Mất kết nối. Kiểm tra lại giao dịch trước khi chơi tiếp.';}finally{busy=false;render();}
}
function id(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
el('app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.scene||b.dataset.sceneChoice!==undefined){
 const act=b.dataset.scene;
 if(act==='sound'||act==='shake'){if(act==='sound')sceneAudio=!sceneAudio;else sceneMotion=!sceneMotion;try{localStorage.setItem('mpstory-scene-audio',sceneAudio?'on':'off');localStorage.setItem('mpstory-scene-motion',sceneMotion?'on':'off');}catch(e){}updateSceneSettings();return;}
 if(act==='retry'){request(pending||null);return;}
 if(busy||pending)return;
 if(act==='resume'){sceneResult='';renderScene();return;}
 if(!s.scene)return;
 if(act==='skip'){stopTyping();sceneLine=s.scene.lines.length;renderScene();return;}
 if(act==='advance'){if(typeTimer){stopTyping();el('sceneText').textContent=s.scene.lines[sceneLine][1];}else{sceneLine++;typedText='';renderScene();}return;}
 const sc=s.scene;const a={op:sc.stage==='intro'?'story':'story_scene',scene:sc.id,i:Number(b.dataset.sceneChoice),rev:s.rev,id:id()};pending=a;request(a);return;
 }
 if(s.scene||sceneResult)return;
 if(b.id==='mute'){muted=!muted;b.textContent=muted?'♪ ×':'♫';return;}
 if(b.id==='mclose'){panel='';el('overlay').hidden=true;return;}
 if(b.id==='retry'||b.id==='retryModal'||b.id==='read'){request(pending||null);return;}
 if(b.dataset.panel){panel=b.dataset.panel;renderPanel();return;}
 if(b.dataset.talk){const a=lines[b.dataset.talk];talk=a[dialogueIndex++%a.length];render();return;}
 if(busy||pending)return;const i=Number(b.dataset.i||0);
 if(b.dataset.local){bag[i]=Math.max(0,Math.min(s.stock[i],bag[i]+(b.dataset.local==='plus'?1:-1)));sound(true);render();return;}
 const op=b.dataset.op;if(!op)return;const a={op,i,rev:s.rev,id:id()};if(Number(b.dataset.n)>0)a.n=Number(b.dataset.n);if(op==='price')a.value=Number(el('price'+i).value);if(op==='serve')a.bag=bag.slice();pending=a;request(a);
});
function fit(){const v=window.visualViewport,h=v&&v.scale===1?v.height:window.innerHeight;if(h>0)document.documentElement.style.setProperty('--vh',Math.floor(h)+'px')}
initStage();fit();fitStage();window.addEventListener('resize',()=>{fit();fitStage()},{passive:true});window.visualViewport?.addEventListener('resize',()=>{fit();fitStage()},{passive:true});if(window.ResizeObserver)new ResizeObserver(fitStage).observe(el('world'));
el('app').addEventListener('error',e=>{if(e.target.classList?.contains('item-icon'))e.target.hidden=true;},true);
el('app').addEventListener('load',e=>{if(e.target.id==='scenePortrait')fitPortrait();else if(e.target.classList?.contains('item-icon')||e.target.classList?.contains('hud-icon'))fitIcons(e.target.parentElement);},true);
if(window.ResizeObserver){new ResizeObserver(fitPortrait).observe(el('scenePortrait').parentElement);}

render();
 