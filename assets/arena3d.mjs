/* MondoPlay 2.5D arena. Presentation only; server reward ledger remains authoritative. */
const host=document.querySelector('#mp2-gacha-stage');
const ROOT='https://mondopet.shopping/wp-content/uploads/2026/12/';
const W=420,H=480,TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),ease=p=>p*p*(3-2*p),bell=p=>Math.sin(Math.PI*clamp(p));
const book={
 dog:{attack:[['dash','Phong Nha'],['wave','Gâu Chấn'],['slam','Cước Dấu Chân'],['orbit','Xương Lốc']],shield:[['guard','Khiên Xương'],['dome','Phong Hộ'],['parry','Phản Phong']],steal:[['sneak','Lén Tha Túi'],['hook','Xương Hút'],['blink','Chớp Vồ']],combo:[['dash','Bão Xương'],['slam','Liên Hoàn Cước'],['orbit','Lốc Samoyed']]},
 cat:{attack:[['dash','Miêu Trảo'],['wave','Chuông Chấn'],['slam','Miêu Vồ'],['orbit','Nguyệt Ngư']],shield:[['guard','Nguyệt Khiên'],['dome','Màn Hoa'],['parry','Miêu Phản']],steal:[['sneak','Trộm Cá'],['hook','Đuôi Móc'],['blink','Miêu Ảnh']],combo:[['dash','Liên Trảo'],['slam','Vũ Điệu Mèo'],['orbit','Bão Trăng']]}};
const bag=new Map(),last=new Map();
function pick(team,kind){const list=book[team]?.[kind];if(!list)return null;const k=team+kind;let b=bag.get(k);if(!b?.length){b=list.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}if(b.at(-1)[0]===last.get(k))[b[0],b[b.length-1]]=[b[b.length-1],b[0]];bag.set(k,b)}const v=b.pop();last.set(k,v[0]);return v}
function load(file){return new Promise((resolve,reject)=>{const i=new Image();i.decoding='async';i.onload=()=>resolve(i);i.onerror=reject;i.src=ROOT+file})}
function choreo(team,a,p,phase,t,reduced=false){
 const own=team===a.team,dir=team==='dog'?1:-1,base=team==='dog'?105:315;
 let x=base,y=394,frame=0,tilt=0,scale=1,alpha=1;
 const strength=reduced?0:1,b=bell(p)*strength,m=bell(clamp((p-.16)/.84))*strength;
 if(a.kind==='idle'){y-=Math.sin(t*2.6+(team==='cat'?1.4:0))*1.25*strength;scale+=Math.sin(t*2.6)*.007*strength;if(phase==='mix'||phase==='drop')y-=Math.abs(Math.sin(t*9))*2.8*strength}
 else if(a.kind==='tease'){if(own){frame=p<.25?0:p<.65?1:7;x+=dir*b*13;y-=b*7}else frame=p>.44?4:0}
 else if(['attack','steal','combo'].includes(a.kind)){
  const v=(a.blocked?a.attackSkill:a.skill)?.[0]||'dash';
  if(own){
   if(a.blocked&&p>.52){frame=3;x-=dir*bell((p-.52)/.48)*23*strength;y-=b*11;tilt=dir*b*.11}
   else if(a.kind==='steal'){frame=p<.20?4:p<.72?6:7;if(v==='sneak'){x+=dir*m*68;y+=b*3}else if(v==='hook'){x+=dir*m*10;tilt=-dir*b*.055}else{x+=dir*m*79;y-=b*16;alpha=1-.32*b}}
   else {frame=p<.19?4:p<.78?2:7;if(v==='dash'){x+=dir*m*73;y-=b*12;tilt=-dir*b*.07}else if(v==='wave'){x+=dir*m*8;y-=b*4}else if(v==='slam'){x+=dir*m*42;y-=bell(clamp(p/.62))*49*strength}else{x+=dir*m*35;y-=Math.abs(Math.sin(p*TAU*2))*13*strength;tilt=Math.sin(p*TAU*2)*.07*strength}}
  }else{frame=a.blocked?(p>.27&&p<.82?5:0):(p>.36&&p<.81?3:0);if(!a.blocked&&p>.36){x-=dir*bell((p-.36)/.64)*17*strength;tilt=dir*Math.sin(p*23)*b*.06}}
 }else if(a.kind==='shield'){if(own){frame=p<.18?0:p<.83?5:7;y-=a.skill?.[0]==='dome'?b*7:0;tilt=a.skill?.[0]==='parry'?dir*b*.05:0}}
 else if(['points','energy','gift'].includes(a.kind)){if(own){frame=p<.5?1:7;y-=b*(a.kind==='gift'?22:13)}else if(a.kind==='gift'&&p>.5)frame=1}
 return {x,y,frame,tilt,scale,alpha};
}
if(host)boot().catch(()=>{host.querySelector('.mp2-3d-host')?.remove();host.classList.remove('mp2-rebuilt');document.documentElement.classList.remove('mp2-webgl')});
async function boot(){
 const [bg,cab,pets,sen]=await Promise.all([load('mondoplay-anime-festival-arena-1024x1024.png'),load('mondoplay-fantasy-gacha-cabinet-768x1024.png'),load('mondoplay-balanced-boss-atlas.png'),load('mondoplay-anime-sen-1024x512.png').catch(()=>null)]);
 const mount=document.createElement('div'),cv=document.createElement('canvas'),g=cv.getContext('2d',{alpha:false});if(!g)throw Error('Canvas unavailable');mount.className='mp2-3d-host';cv.setAttribute('role','img');cv.setAttribute('aria-label','Laiky và Mơ đối diện nhau trong sân Gacha');mount.append(cv);host.prepend(mount);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let action={kind:'idle',team:'dog',start:0,ms:1},phase={kind:'idle',start:0,ms:1,type:'points'},raf=0,alive=true,lastFrame=0,nextTease=performance.now()+17000,teaseTeam='cat';
 const colors={dog:'#59b9f1',cat:'#ed80b9'},pal=[['#fff0bf','#efb34c','#b56e36'],['#c9ecff','#64b2e2','#5268ad'],['#ffd4e8','#e887bc','#a858a0'],['#dfd0ff','#a78be6','#6c62af'],['#cff5e1','#74c4a8','#3b9185']];
 const balls=[[174,151,15],[204,161,16],[237,151,15],[186,127,15],[220,129,15],[206,102,13]];
 const frames={dog:{from:0,to:0,at:0},cat:{from:0,to:0,at:0}};
 function oval(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill()}
 function shade(x,y,rx,ry){g.save();g.translate(x,y);g.scale(1,ry/rx);const p=g.createRadialGradient(0,0,2,0,0,rx);p.addColorStop(0,'#47303b60');p.addColorStop(.6,'#47303b32');p.addColorStop(1,'#47303b00');oval(0,0,rx,rx,p);g.restore()}
 function round(x,y,w,h,r,fill,edge){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1.4;g.stroke()}}
 function label(text,x,y,color='#303956',size=13){g.font='800 '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y)}
 function cover(img){const s=Math.max(W/img.width,H/img.height),w=img.width*s,h=img.height*s;g.drawImage(img,(W-w)/2,(H-h)/2,w,h)}
 function cap(x,y,r,col,rot=0,part='both'){
  g.save();g.translate(x,y);g.rotate(rot);const [light,mid,dark]=col;
  if(part!=='top'){const b=g.createLinearGradient(-r,0,r,r);b.addColorStop(0,light);b.addColorStop(.4,mid);b.addColorStop(1,dark);g.beginPath();g.arc(0,0,r,0,Math.PI);g.closePath();g.fillStyle=b;g.fill();g.strokeStyle=light;g.lineWidth=1.1;g.stroke()}
  if(part!=='bottom'){const b=g.createRadialGradient(-r*.36,-r*.64,0,0,0,r);b.addColorStop(0,'#ffffffec');b.addColorStop(.37,'#d5eaff45');b.addColorStop(1,'#96b5e5c4');g.beginPath();g.arc(0,0,r,Math.PI,TAU);g.closePath();g.fillStyle=b;g.fill();g.strokeStyle='#e8f4ff';g.lineWidth=1.2;g.stroke();g.save();g.rotate(-.6);oval(0,-r*.62,r*.21,r*.075,'#fff');g.restore()}
  g.strokeStyle='#ffe3a4';g.lineWidth=1.4;g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.stroke();g.restore()
 }
 function machine(t,p,kind,type){
  shade(210,269,77,8);g.drawImage(cab,123,44,174,232);
  g.save();g.beginPath();g.ellipse(208,139,49,39,0,0,TAU);g.clip();
  for(let i=0;i<balls.length;i++){const [x,y,r]=balls[i],ang=i*2.4+p*TAU,blend=kind==='mix'&&!reduced?bell(p):0;cap(x+(208+Math.cos(ang)*31-x)*blend,y+(138+Math.sin(ang)*22-y)*blend,r*.80,pal[i%pal.length],i*.17+blend*ang)}g.restore();
  g.save();g.translate(176,113);g.rotate(.32);oval(0,0,3,12,'#ffffffa0');g.restore();
  const col=pal[({points:0,extra_spin:1,shield:4,voucher:2,steal:3,attack:2,gift:0})[type]??0];
  if(kind==='drop')cap(208,233-bell(p)*13,10,col,p*TAU);
  if(kind==='open'){cap(208-15*p,233-22*p,10,col,-p,'top');cap(208+13*p,233+3*p,10,col,p*.7,'bottom')}
 }
 function audience(t,mode,winner){
  if(!sen)return;
  for(let row=0;row<2;row++){const team=row?'cat':'dog',strong=mode!=='idle'&&(winner===team||mode==='anticipate'||mode==='reveal');
   for(let i=0;i<4;i++){const sz=i<2?52:61,x=row?(i%2?308:352):(i%2?60:10),y=(i<2?151:191)-(reduced?0:Math.abs(Math.sin(t*(strong?12:3)+i*1.7+row))*(strong?7:1.8));g.save();g.translate(x+sz/2,y+sz/2);g.rotate(reduced?0:Math.sin(t*(strong?8:2)+i)*.026);if(row)g.scale(-1,1);g.drawImage(sen,i*sen.width/4,row*sen.height/2,sen.width/4,sen.height/2,-sz/2,-sz/2,sz,sz);g.restore()}
  }
 }
 function actor(team,pose,now){const state=frames[team];if(state.to!==pose.frame){state.from=state.to;state.to=pose.frame;state.at=now}const mix=reduced?1:clamp((now-state.at)/75),sz=174,row=team==='dog'?0:1;
  shade(pose.x,400,58,8);g.save();g.translate(pose.x,pose.y);g.rotate(pose.tilt);g.scale(pose.scale,pose.scale);
  function sprite(index,alpha){g.globalAlpha=alpha*pose.alpha;g.drawImage(pets,index*pets.width/8,row*pets.height/2,pets.width/8,pets.height/2,-sz/2,-sz*310/320,sz,sz)}
  if(mix<1&&state.from!==state.to)sprite(state.from,1-mix);sprite(state.to,mix);g.restore()
 }
 function fx(a,p,t){if(a.kind==='idle'||a.kind==='tease')return;const team=a.blocked?(a.team==='dog'?'cat':'dog'):a.team,dir=team==='dog'?1:-1,x=team==='dog'?105:315,color=colors[team],v=a.skill?.[0],amp=bell(p);if(reduced||amp<.04)return;
  g.save();g.globalAlpha=amp*.85;g.strokeStyle=color;g.lineWidth=2.7;g.shadowColor=color;g.shadowBlur=7;
  if(a.kind==='shield'||a.blocked){for(let i=0;i<2;i++){g.beginPath();g.ellipse(x,398,53+i*10,8+i*4,0,0,TAU);g.stroke()}}
  else if(['attack','combo','steal'].includes(a.kind)){
   for(let i=0;i<3;i++){g.beginPath();if(v==='slam'){g.ellipse(210,395,16+p*71+i*9,4+p*12,0,0,TAU)}else if(v==='orbit'){g.ellipse(x+dir*35*p,388,40+i*9,9+i*4,-.14,0,TAU)}else {const bx=x+dir*(30+105*ease(p));g.moveTo(bx-dir*(24+i*9),389-i*7);g.quadraticCurveTo(bx,375-i*6,bx+dir*15,384-i*3)}g.stroke()}
  }else{for(let i=0;i<7;i++){const q=i*2.4;oval(x+Math.cos(q)*amp*55,385-p*38+Math.sin(q)*13,2,2,i%2?'#fff4bc':color)}}
  g.restore();
 }
 function name(team,x){const c=team==='dog'?'#28658c':'#94446e';round(x-43,409,86,26,12,c,'#f7d89d');label(team==='dog'?'Laiky':'Mơ',x,422,'#fff7e8',14)}
 function banner(txt){if(!txt)return;g.font='800 13px system-ui,sans-serif';const width=Math.min(260,g.measureText(txt).width+32);round(210-width/2,9,width,25,12,'#252a50d9','#efd29c');label(txt,210,22,'#fff4d9',13)}
 function render(now){
  const t=now/1000,p=clamp((now-action.start)/action.ms),q=clamp((now-phase.start)/phase.ms),kind=p>=1?'idle':action.kind,phaseKind=q>=1?'idle':phase.kind;
  if(kind==='idle'&&phaseKind==='idle'&&!reduced&&now>nextTease&&!document.querySelector('#mp2-panel[open]')){teaseTeam=teaseTeam==='dog'?'cat':'dog';action={kind:'tease',team:teaseTeam,start:now,ms:1800};nextTease=now+18000}
  const a=p>=1&&action.kind!=='tease'?{...action,kind:'idle'}:{...action,kind:p>=1?'idle':action.kind};const winner=a.blocked?(a.team==='dog'?'cat':'dog'):a.team;
  g.setTransform(cv.width/W,0,0,cv.height/H,0,0);g.clearRect(0,0,W,H);cover(bg);audience(t,phaseKind==='mix'||phaseKind==='drop'?'anticipate':phaseKind==='open'?'reveal':a.kind,winner);machine(t,q,phaseKind,phase.type);
  const dp=choreo('dog',a,p,phaseKind,t,reduced),cp=choreo('cat',a,p,phaseKind,t,reduced);actor('dog',dp,now);actor('cat',cp,now);fx(a,p,t);
  name('dog',105);name('cat',315);label('VS',210,422,'#a05d48',17);
  banner(a.kind==='tease'?(a.team==='dog'?'Mơ ơi, nhìn nè!':'Laiky, coi chừng đó!'):a.kind==='idle'?'':a.skill?.[1]||(a.kind==='gift'?'Quà đặc biệt!':a.kind==='points'?'Điểm đội':a.kind==='energy'?'Thêm lượt':''));
 }
 function resize(){const ratio=Math.min(devicePixelRatio||1,2);cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio);render(performance.now())}
 function event(e){const d=e.detail||{},now=performance.now();nextTease=now+17000;if(d.phase){phase={kind:d.phase,start:now,ms:Math.max(1,Number(d.ms)||500),type:d.type||'points'};return}const team=d.team==='cat'?'cat':'dog',kind=d.kind||'idle',blocked=!!d.blocked;action={kind,team,blocked,start:now,ms:Math.max(1,Number(d.ms)||1000),skill:pick(blocked?(team==='dog'?'cat':'dog'):team,blocked?'shield':kind),attackSkill:blocked?pick(team,kind):null};if(['attack','steal','combo','shield','gift','points','energy'].includes(kind))window.MP2Audio?.cheer?.(kind==='gift'||kind==='combo')}
 function tap(e){if(reduced||performance.now()<action.start+action.ms||performance.now()<phase.start+phase.ms||document.querySelector('#mp2-panel[open]'))return;const rect=cv.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*W,y=(e.clientY-rect.top)/rect.height*H;if(y<252||y>405||x>176&&x<244)return;const team=x<210?'dog':'cat';action={kind:'tease',team,start:performance.now(),ms:1800};nextTease=performance.now()+18000;window.MP2Audio?.play?.(team)}
 function stop(){if(!alive)return;alive=false;cancelAnimationFrame(raf);document.removeEventListener('mp2:3d',event);cv.removeEventListener('click',tap);mount.remove();host.classList.remove('mp2-rebuilt');document.documentElement.classList.remove('mp2-webgl');delete host.dataset.renderer}
 function loop(now){if(!alive)return;raf=requestAnimationFrame(loop);if(document.hidden||now-lastFrame<(reduced?100:32))return;lastFrame=now;try{render(now)}catch(e){stop()}}
 document.addEventListener('mp2:3d',event);cv.addEventListener('click',tap);window.addEventListener('pagehide',e=>{if(!e.persisted)stop()},{once:true});host.classList.add('mp2-rebuilt');document.documentElement.classList.add('mp2-webgl');resize();host.dataset.renderer='canvas2d-balanced';raf=requestAnimationFrame(loop)
}
