import {loadR73} from './r73-render.mjs?v=73';
/* MondoPlay 2.5D arena. Presentation only; server reward ledger remains authoritative. */
const host=document.querySelector('#mp2-gacha-stage');
const ROOT=new URL('./r73/',import.meta.url).href;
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
function rendererStatus(ready){
 if(!host)return;
 const status=document.querySelector('#mp2-render-status'),retry=document.querySelector('#mp2-render-retry');
 if(ready){host.dataset.renderer='canvas2d-balanced';if(status)status.hidden=true}
 else{delete host.dataset.renderer;if(status){status.hidden=false;status.querySelector('span').textContent='Sân đấu chưa tải được. Lượt và quà của bạn vẫn được giữ.'}if(retry)retry.hidden=false}
 document.dispatchEvent(new CustomEvent('mp2:renderer',{detail:{ready}}));
}
if(host)boot().catch(()=>{host.querySelector('.mp2-3d-host')?.remove();host.classList.remove('mp2-rebuilt');document.documentElement.classList.remove('mp2-webgl');rendererStatus(false)});
async function boot(){
 const [bg,cab,pets,sen,caps,r73]=await Promise.all([load('arena.webp'),load('cabinet.webp'),Promise.resolve(null),load('bay.webp'),load('capsules.webp'),loadR73()]);
 const mount=document.createElement('div'),cv=document.createElement('canvas'),g=cv.getContext('2d',{alpha:false});if(!g)throw Error('Canvas unavailable');mount.className='mp2-3d-host';cv.setAttribute('role','img');cv.setAttribute('aria-label','Laiky và Mơ đối diện nhau trong sân Gacha');mount.append(cv);host.prepend(mount);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const overlay=document.createElement('canvas');overlay.className='mp2-vfx-overlay';overlay.setAttribute('aria-hidden','true');mount.append(overlay);const vg=overlay.getContext('2d');if(!vg)throw Error('VFX canvas unavailable');
 const background=document.createElement('canvas');background.width=W*1.5;background.height=H*1.5;const bc=background.getContext('2d'),bs=Math.max(background.width/bg.width,background.height/bg.height);bc.drawImage(bg,(background.width-bg.width*bs)/2,(background.height-bg.height*bs)/2,bg.width*bs,bg.height*bs);
 const shadow=document.createElement('canvas');shadow.width=64;shadow.height=64;const sc=shadow.getContext('2d'),sg=sc.createRadialGradient(32,32,1,32,32,32);sg.addColorStop(0,'#47303b60');sg.addColorStop(.6,'#47303b32');sg.addColorStop(1,'#47303b00');sc.fillStyle=sg;sc.fillRect(0,0,64,64);
 let cheerUntil=0,cheerTeam='dog',action={kind:'idle',team:'dog',start:0,ms:1},phase={kind:'idle',start:0,ms:1,type:'points'},raf=0,alive=true,lastFrame=0,nextTease=performance.now()+17000,teaseTeam='cat';
 const colors={dog:'#59b9f1',cat:'#ed80b9'};
 // Six original jewel illustrations, eighteen persistent decorative balls. Color is not a prize probability.
 const balls=[[185,112,10],[210,105,11],[234,113,10],[171,131,11],[195,128,13],[220,128,13],[246,132,11],[159,150,11],[184,151,13],[210,151,14],[236,151,13],[258,150,10],[174,165,13],[198,168,14],[225,168,14],[248,165,12],[205,119,10],[235,142,10]];
 const capsuleCell=caps.width/6;
 const byIndex=balls.map(([x,y,r],i)=>({i,x,y,r,rot:0})),positions=byIndex.slice();
 const frames={dog:{from:0,to:0,at:0},cat:{from:0,to:0,at:0}};
 function oval(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill()}
 function shade(x,y,rx,ry){g.drawImage(shadow,x-rx,y-ry,rx*2,ry*2)}
 function round(x,y,w,h,r,fill,edge){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1.4;g.stroke()}}
 function label(text,x,y,color='#303956',size=13){g.font='800 '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y)}
 let viewScale=1,viewX=0,viewY=0,focusView=false;
 function cover(){if(!focusView){g.drawImage(background,0,0,W,H);return}const left=-viewX/viewScale,top=-viewY/viewScale,vw=cv.width/viewScale,vh=cv.height/viewScale,scale=Math.max(vw/bg.width,vh/bg.height,W/bg.width,H/bg.height),bw=bg.width*scale,bh=bg.height*scale;g.drawImage(bg,left+(vw-bw)/2,top+(vh-bh)/2,bw,bh)}
 function cap(x,y,r,index,rot=0,part='both'){
  g.save();g.translate(x,y);g.rotate(rot);const sourceX=(index%6)*capsuleCell,sh=caps.height,split=sh*.56,size=r*2;
  if(part==='both'){g.drawImage(caps,sourceX,0,capsuleCell,sh,-r,-r,size,size);}
  else if(part==='top'){g.drawImage(caps,sourceX,0,capsuleCell,split,-r,-r,size,size*.56);}
  else{g.drawImage(caps,sourceX,split,capsuleCell,sh-split,-r,-r+size*.56,size,size*.44);}
  g.restore();
 }
 function glass(){
  g.beginPath();g.moveTo(168,91);g.quadraticCurveTo(210,80,251,91);g.bezierCurveTo(279,104,291,140,270,166);g.quadraticCurveTo(253,175,210,174);g.quadraticCurveTo(167,175,150,166);g.bezierCurveTo(129,140,140,104,168,91);g.closePath();
 }
 function machine(t,p,kind,type){
  shade(210,291,91,8);g.save();if(kind==='mix'&&!reduced){const j=bell(p);g.translate(Math.sin(p*TAU*5)*1.7*j,Math.cos(p*TAU*4)*.9*j)}g.drawImage(cab,107,20,206,275);
  const moving=kind==='mix'&&!reduced,blend=moving?Math.sin(Math.PI*p):0;
  for(let i=0;i<balls.length;i++){const [x,y,r]=balls[i];
   const theta=i*2.399963+p*TAU*1.65,rx=32+(i%4)*6,ry=21+(i%3)*6;
   const sway=reduced?0:Math.sin(t*1.5+i*1.9)*.65;
   const pos=byIndex[i];pos.x=x+(210+Math.cos(theta)*rx-x)*blend;pos.y=y+(138+Math.sin(theta)*ry-y)*blend+sway;pos.r=r*1.12*(1+.06*blend*Math.sin(theta));pos.rot=.13*Math.sin(i*3.7)+blend*theta;
  }positions.sort((a,b)=>a.y-b.y);
  g.save();glass();g.clip();
  for(const q of positions){cap(q.x,q.y,q.r,q.i,q.rot);}
  // Keep glass reflections above the same capsule art in idle and motion.
  g.save();g.globalAlpha=.30;g.strokeStyle='#fff9f5';g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(153,117);g.quadraticCurveTo(158,101,169,98);g.stroke();g.beginPath();g.moveTo(273,119);g.quadraticCurveTo(278,136,271,150);g.stroke();g.restore();
  g.restore();
  // Art-aligned ornamental crank, rotates independently at the center of the cabinet.
  if(kind==='mix'){g.save();g.translate(210,197);g.rotate(reduced?0:bell(p)*1.05);g.lineCap='round';g.strokeStyle='#80572c';g.lineWidth=7;g.beginPath();g.moveTo(0,0);g.lineTo(19,0);g.stroke();g.strokeStyle='#f8d58a';g.lineWidth=4;g.stroke();oval(19,0,5,5,'#d89650');oval(18,-1,2.5,2.5,'#ffedb4');g.restore();}g.restore();
  // Decorative capsule color only. Reward comes from the existing server ledger.
  const color=({points:3,extra_spin:1,shield:4,voucher:0,steal:2,attack:5,gift:3})[type]??0;
  if(kind==='drop'){const q=ease(p);cap(207+12*bell(q),233+56*q-20*bell(q),13+5*q,color,reduced?0:q*TAU);}
  if(kind==='open'){const q=reduced?1:ease(p);cap(207-24*q,289-30*q,18,color,-q*.65,'top');cap(207+23*q,289+9*q,18,color,q*.5,'bottom');}
 }
 // Twelve individual full-body supporters, using the existing verified 1536x1024 atlas.
 // Keep source proportions, align on foot anchors, mirror the right stand toward combat.
 const senRects=[[3,727,210,289],[213,785,167,231],[380,727,198,289],[578,785,176,231],[754,727,217,289],[971,785,170,231],[1141,727,209,289],[1350,785,184,231]];
 const fanSeats=[{x:30,y:168,h:61},{x:79,y:168,h:58},{x:30,y:232,h:68},{x:79,y:232,h:68}];
 function audience(t,mode,winner){
  if(!sen)return;
  const sx=sen.width/1536,sy=sen.height/1024,anticipate=mode==='anticipate',reveal=mode==='reveal',active=['attack','steal','combo','shield','gift','points','energy'].includes(mode);
  for(let row=0;row<2;row++){
   const team=row?'cat':'dog',dir=row?-1:1,cheering=(active&&winner===team)||(performance.now()<cheerUntil&&cheerTeam===team);
   const teamColor=row?'#f0a3d1':'#7ad3ed';
   // Two narrow timber standing tiers, kept clear of the central machine and boss arena.
   for(const [base,depth] of [[153,6],[223,9]]){
    const left=row?309:0,w=111;
    g.save();g.globalAlpha=.95;
    round(left,base-3,w,depth+3,3,'#7d5749','#edc998');
    round(left,base-4,w,4,2,'#ebc591','#b28565');
    g.restore();
   }
   for(let i=0;i<4;i++){
    const [ax,ay,aw,ah]=senRects[row*4+i],seat=fanSeats[i],x=row?W-seat.x:seat.x,h=seat.h,w=h*aw/ah;
    // Different cheer rhythms: swaying flag-bearers, springing supporters, and energetic chants.
    const beat=t*(cheering?11:reveal?9:anticipate?7:2.3)+i*1.79+row*.72;
    const energy=cheering?1:reveal?.8:anticipate?.5:active?.18:.12;
    const lift=reduced?0:Math.pow(Math.max(0,Math.sin(beat)),1.5)*(1.2+energy*(i%3===1?10:7));
    const tilt=reduced?0:Math.sin(beat*.72)*(.025+energy*.065);
    shade(x,seat.y+1,w*.38,2.6);
    g.save();g.translate(x,seat.y-lift);g.rotate(tilt*dir);g.scale(dir,1);
    g.drawImage(sen,ax*sx,ay*sy,aw*sx,ah*sy,-w/2,-h,w,h);
    if(i%3===0){g.save();g.translate(w*.25,-h*.70);g.rotate(reduced?0:Math.sin(beat)*(.12+energy*.33));g.strokeStyle='#6b4e40';g.lineWidth=1.6;g.beginPath();g.moveTo(0,4);g.lineTo(0,-20);g.stroke();g.fillStyle=teamColor;g.beginPath();g.moveTo(0,-20);g.quadraticCurveTo(8,-23,17,-17);g.lineTo(17,-7);g.quadraticCurveTo(8,-12,0,-10);g.closePath();g.fill();g.strokeStyle='#fff2d4';g.lineWidth=.7;g.stroke();g.restore();}if(i%3===1){g.save();g.translate(w*.25,-h*.67);g.rotate(reduced?0:Math.sin(beat)*(.16+energy*.44));g.lineCap='round';g.strokeStyle='#4c456a';g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(4,-12);g.stroke();g.strokeStyle=teamColor;g.lineWidth=2.5;g.stroke();g.restore();}g.restore();
    if(!reduced&&(cheering||reveal)&&i%2===0){
     const a=Math.max(0,Math.sin(beat+1.2));g.save();g.globalAlpha=a*.8;g.strokeStyle=teamColor;g.lineWidth=1.6;g.lineCap='round';g.beginPath();
     const xx=x+dir*w*.4,yy=seat.y-h-lift+7;g.moveTo(xx,yy-3);g.lineTo(xx+dir*4,yy-8);g.moveTo(xx+dir*5,yy+1);g.lineTo(xx+dir*9,yy-1);g.stroke();g.restore();
    }
   }
  }
  // A brief team chant follows the confirmed game event, not fabricated online counts.
  if(active||reveal){
   const teams=reveal?['dog','cat']:[winner];for(const team of teams){const x=team==='dog'?55:365;round(x-39,87,78,18,8,team==='dog'?'#275b83e8':'#93476ee8','#f4d59b');label(team==='dog'?'LAIKY!':'MƠ!',x,96,'#fff5db',10);}
  }
 }
 function actor(team,pose,now){shade(pose.x,400,58,8);r73.auraDraw(g,team,pose,false,now/1000,reduced);r73.sprite(g,team,pose);r73.auraDraw(g,team,pose,true,now/1000,reduced)}
 // Pooled visual effects, never mutate gameplay or rewards. Same rAF as the arena.
 const pool=Array.from({length:60},()=>({life:0,x:0,y:0,vx:0,vy:0,ttl:0,size:0,color:'',kind:0}));
 let cursor=0,clock=0,fxHit=false,fxWin=false,fxCrack=false,shakeUntil=0,quality=1,slowFrames=0;
 const petals=Array.from({length:14},(_,i)=>({x:(i*83)%W,y:(i*53)%H,s:1.8+i%3,phase:i*1.7}));
 const confetti=['#ffe4a0','#ffbdde','#83e4c6','#91caff','#cdb0f4'];
 function emit(x,y,n,color,kind=0){if(reduced)return;for(let i=0;i<Math.ceil(n*quality);i++){const a=Math.random()*TAU,s=kind===1?35+Math.random()*95:65+Math.random()*145,z=pool[cursor++%pool.length];z.x=x;z.y=y;z.vx=Math.cos(a)*s;z.vy=Math.sin(a)*s-(kind===1?80:12);z.ttl=z.life=kind===1?1.2+Math.random()*.35:.30+Math.random()*.45;z.size=kind===1?2+Math.random()*3:1+Math.random()*2;z.color=color==='multi'?confetti[i%5]:color;z.kind=kind}}
 function line(x,y,xx,yy,color,w=2){vg.strokeStyle=color;vg.lineWidth=w;vg.beginPath();vg.moveTo(x,y);vg.lineTo(xx,yy);vg.stroke()}
 function ring(x,y,rx,ry,color,w=2){vg.beginPath();vg.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);vg.strokeStyle=color;vg.lineWidth=w;vg.stroke()}
 function dot(x,y,r,color){vg.beginPath();vg.arc(x,y,r,0,TAU);vg.fillStyle=color;vg.fill()}
 function textFx(txt,x,y,color,alpha=1,size=24){vg.save();vg.globalAlpha=clamp(alpha);vg.font='950 '+size+'px system-ui,sans-serif';vg.textAlign='center';vg.textBaseline='middle';vg.lineJoin='round';vg.lineWidth=4;vg.strokeStyle='#fff7e6';vg.strokeText(txt,x,y);vg.fillStyle=color;vg.fillText(txt,x,y);vg.restore()}
 function coins(from,to,p,amount){if(!(amount>0))return;for(let i=0;i<Math.ceil(8*quality);i++){const u=clamp((p-.10-i*.026)/.62);if(u<=0||u>=1)continue;const x=from+(to-from)*u,y=38+300*u-105*bell(u);dot(x,y,4.5,'#ffcf61');ring(x,y,4.5,4.5,'#fff5bd',1.4);line(x,y-2,x,y+2,'#a56926',1)}}
 function fx(a,p,t,phaseKind,q,now,dp,cp){
  vg.setTransform(1,0,0,1,0,0);vg.clearRect(0,0,overlay.width,overlay.height);const vx=overlay.width/cv.width,vy=overlay.height/cv.height;vg.setTransform(viewScale*vx,0,0,viewScale*vy,viewX*vx,viewY*vy);
  const dt=Math.min(.05,Math.max(0,(now-(clock||now))/1000));clock=now;
  if(!reduced){
   for(let i=0;i<Math.ceil(petals.length*quality);i++){const z=petals[i],y=(z.y+t*(7+i%4))%H,x=(z.x+Math.sin(t*.38+z.phase)*23+W)%W;vg.save();vg.globalAlpha=.30+.19*Math.sin(t+z.phase);vg.translate(x,y);vg.rotate(t*.55+z.phase);vg.fillStyle=i%4===0?'#fff0ae':'#ffb9d7';vg.beginPath();vg.ellipse(0,0,z.s,z.s*.52,0,0,TAU);vg.fill();vg.restore()}
  }
  if(phaseKind==='mix'&&!reduced){vg.save();vg.globalAlpha=.72*bell(q);for(let i=0;i<8;i++){const angle=i*TAU/8+q*TAU,rr=58*(1-q)+16;line(210+Math.cos(angle)*rr,137+Math.sin(angle)*rr*.65,210+Math.cos(angle)*(rr+13),137+Math.sin(angle)*(rr+13)*.65,'#fff2b5',1.8)}vg.restore()}
  if(phaseKind==='drop'&&!reduced){const u=ease(q),x=207+12*bell(u),y=233+56*u-20*bell(u);vg.save();vg.globalAlpha=.65;ring(x,y,16+5*u,16+5*u,'#fff1a5',2.4);vg.restore()}
  if(phaseKind==='open'&&!reduced){if(!fxCrack&&q>=.20){fxCrack=true;emit(207,289,18,'#fff1ae');}vg.save();vg.globalAlpha=.55*Math.max(0,1-Math.abs(q-.25)*3);for(let i=0;i<9;i++){const z=i*TAU/9;line(207+Math.cos(z)*5,289+Math.sin(z)*5,207+Math.cos(z)*(24+q*35),289+Math.sin(z)*(24+q*35),'#fff8d8',2)}dot(207,289,8*(1-q),'#fffceb');vg.restore()}
  const own=a.team==='cat'?cp:dp,other=a.team==='cat'?dp:cp,dir=a.team==='cat'?-1:1,color=colors[a.team]||colors.dog;
  const strike=a.kind==='attack'||a.kind==='combo',steal=a.kind==='steal'||a.kind==='combo',guard=a.kind==='shield'||a.blocked;
  const damage=Math.max(0,Number(a.kind==='combo'?a.attackAmount:a.amount)||0),stolen=Math.max(0,Number(a.kind==='combo'?a.stealAmount:a.amount)||0);
  const big=a.kind==='gift'||a.rewardId==='p100';
  if(a.kind!=='idle'&&a.kind!=='tease'){
   if(strike&&!a.blocked&&damage>0){
    if(!reduced&&p>.12&&p<.48){const u=ease(clamp((p-.12)/.36)),x=own.x+(other.x-own.x)*u,y=344-27*bell(u),v=a.skill?.[0];vg.save();vg.globalAlpha=bell(u);for(let i=0;i<3;i++){vg.beginPath();vg.moveTo(x-dir*(27+i*9),y+i*8);vg.quadraticCurveTo(x-dir*8,y-20-i*4,x+dir*17,y+4);vg.strokeStyle=i===1?'#fff8e8':color;vg.lineWidth=i===1?3:2;vg.stroke()}if(v==='slam')ring(other.x,397,15+u*36,5+u*7,color,2);if(v==='orbit')ring(x,y,25,15,color,2);vg.restore()}
    if(!fxHit&&p>=.36){fxHit=true;emit(other.x-dir*20,350,damage>=50?20:12,color);shakeUntil=now+140;}
    if(p>=.36){const u=clamp((p-.36)/.55);textFx('-'+damage,other.x,283-36*u,'#d74050',1-u*.9,damage>=50?27:23);if(!reduced&&u<.45){vg.save();vg.globalAlpha=(1-u/.45)*.85;ring(other.x-dir*15,355,8+u*66,8+u*38,'#fff0bc',2);vg.restore()}}
   }
   if(guard){const target=a.blocked?other:own,x=target.x;if(!reduced){vg.save();vg.globalAlpha=.65*bell(p);vg.fillStyle='#65d9f31c';vg.beginPath();vg.ellipse(x,396,70,153,0,Math.PI,TAU);vg.closePath();vg.fill();vg.strokeStyle='#75e8ff';vg.lineWidth=3;vg.stroke();vg.globalAlpha=.55*bell(p);ring(x,397,65+15*p,12+8*p,'#bbfff4',2);vg.restore();if(a.blocked&&!fxHit&&p>=.36){fxHit=true;emit(x-dir*42,346,12,'#a5f2ff')}}if(a.blocked&&p>.34)textFx('CHẶN!',x,265,'#238baa',1-clamp((p-.34)/.65)*.8,18)}
   if(steal&&!a.blocked&&stolen>0){if(!reduced)coins(other.x,own.x,p,stolen);if(p>.62)textFx('+'+stolen,own.x,284-25*clamp((p-.62)/.38),'#ad701d',1-clamp((p-.62)/.38)*.8,22)}
   if(big){if(!fxWin&&p>.12){fxWin=true;emit(210,218,40,'multi',1);}if(!reduced){vg.save();vg.globalAlpha=.36*bell(p);for(let i=0;i<10;i++){const z=i*TAU/10+t*.2;line(210+Math.cos(z)*29,218+Math.sin(z)*29,210+Math.cos(z)*150,218+Math.sin(z)*150,'#ffe3a1',3)}vg.restore()}}
  }
  if(!reduced){for(const z of pool){if(z.life<=0)continue;z.life-=dt;if(z.life<=0)continue;z.x+=z.vx*dt;z.y+=z.vy*dt;z.vy+=dt*(z.kind===1?95:135);vg.save();vg.globalAlpha=clamp(z.life/z.ttl);vg.translate(z.x,z.y);vg.rotate(z.life*7);vg.fillStyle=z.color;vg.fillRect(-z.size/2,-z.size/2,z.size,z.kind===1?z.size*1.8:z.size);vg.restore()}}
  if(!reduced&&now<shakeUntil){const n=(shakeUntil-now)/140;mount.style.transform='translate3d('+Math.sin(now*.12)*2.5*n+'px,'+Math.cos(now*.1)*1.3*n+'px,0)'}else if(mount.style.transform)mount.style.transform='';
 }
 function name(team,x){const c=team==='dog'?'#28658c':'#94446e';round(x-43,409,86,26,12,c,'#f7d89d');label(team==='dog'?'Laiky':'Mơ',x,422,'#fff7e8',14)}
 function banner(txt){if(!txt)return;g.font='800 13px system-ui,sans-serif';const width=Math.min(260,g.measureText(txt).width+32);round(210-width/2,9,width,25,12,'#252a50d9','#efd29c');label(txt,210,22,'#fff4d9',13)}
 function render(now){
  const t=now/1000,p=clamp((now-action.start)/action.ms),q=clamp((now-phase.start)/phase.ms),kind=p>=1?'idle':action.kind,phaseKind=q>=1?'idle':phase.kind;
  if(kind==='idle'&&phaseKind==='idle'&&!reduced&&now>nextTease&&!document.querySelector('#mp2-panel[open]')){teaseTeam=teaseTeam==='dog'?'cat':'dog';action={kind:'tease',team:teaseTeam,start:now,ms:1800};nextTease=now+18000}
  if(p<1&&action.kind!=='idle'&&action.kind!=='tease'){
  if(!action.r73Hit&&p>=.36){action.r73Hit=true;
   if(action.blocked||action.kind==='shield')r73.sound('r7:'+(action.blocked?(action.team==='dog'?'cat':'dog'):action.team)+':impact');
   else if(action.kind==='steal')r73.sound('steal');else if(['attack','combo'].includes(action.kind))r73.sound(action.team==='dog'?'icehit':'firehit');
  }
  if(!action.r73Fade&&p>=.72&&(action.blocked||action.kind==='shield')){action.r73Fade=true;r73.sound('r7:'+(action.blocked?(action.team==='dog'?'cat':'dog'):action.team)+':fade')}
  }
  const a=p>=1&&action.kind!=='tease'?{...action,kind:'idle'}:{...action,kind:p>=1?'idle':action.kind};const winner=a.blocked?(a.team==='dog'?'cat':'dog'):a.team;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(viewScale,0,0,viewScale,viewX,viewY);cover(bg);audience(t,phaseKind==='mix'||phaseKind==='drop'?'anticipate':phaseKind==='open'?'reveal':a.kind,winner);machine(t,q,phaseKind,phase.type);
  r73.tick(now);const dp=r73.pose('dog',a,p,t,reduced),cp=r73.pose('cat',a,p,t,reduced);if(!reduced&&(a.kind==='gift'||a.rewardId==='p100')&&a.kind!=='idle'){const z=a.team==='cat'?cp:dp;z.y-=8*bell(p);z.scale+=.035*bell(p)}actor('dog',dp,now);actor('cat',cp,now);fx(a,p,t,phaseKind,q,now,dp,cp);r73.vfx(vg,a,p,a.team==='dog'?dp:cp,a.team==='dog'?cp:dp,reduced);
  name('dog',105);name('cat',315);label('VS',210,422,'#a05d48',17);
  banner(a.kind==='tease'?(a.team==='dog'?'Mơ ơi, nhìn nè!':'Laiky, coi chừng đó!'):a.kind==='idle'?'':a.skill?.[1]||(a.kind==='gift'?'Quà đặc biệt!':a.kind==='points'?'Điểm đội':a.kind==='energy'?'Thêm lượt':''));
 }
 function resize(){
 focusView=document.documentElement.classList.contains('mp2-focus-mode');const ratio=Math.min(devicePixelRatio||1,1.5);
 const w=focusView?Math.max(1,mount.clientWidth):W,h=focusView?Math.max(1,mount.clientHeight):H;
 if(focusView&&(w<2||h<2))return;
 cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio);overlay.width=Math.round(w);overlay.height=Math.round(h);
 // Crop only decorative floor below the nameplates; all actors retain their aspect ratio.
 const logicalHeight=focusView?440:H;viewScale=Math.min(cv.width/W,cv.height/logicalHeight);viewX=(cv.width-W*viewScale)/2;viewY=(cv.height-logicalHeight*viewScale)/2;render(performance.now());
 }
 function event(e){const d=e.detail||{},now=performance.now();nextTease=now+17000;if(d.phase){fxCrack=false;phase={kind:d.phase,start:now,ms:Math.max(1,Number(d.ms)||500),type:d.type||'points'};return}const team=d.team==='cat'?'cat':'dog',kind=d.kind||'idle',blocked=!!d.blocked;fxHit=false;fxWin=false;if(kind!=='idle'&&kind!=='tease'){cheerTeam=blocked?(team==='dog'?'cat':'dog'):team;cheerUntil=now+1500;}action={kind,team,blocked,rewardId:d.rewardId||'',amount:d.amount,attackAmount:d.attackAmount,stealAmount:d.stealAmount,start:now,ms:Math.max(1,Number(d.ms)||1000),skill:['attack','steal','combo'].includes(kind)?r73.choose(team,kind):pick(team,kind),attackSkill:null};if(blocked||kind==='shield')r73.sound('r7:'+(blocked?(team==='dog'?'cat':'dog'):team)+':raise');else if(['attack','steal','combo'].includes(kind)){r73.sound(team+'_strike');const id=action.skill?.[0];r73.sound(['storm','thunder'].includes(id)?'lightning':id==='steal'?'steal':team==='dog'?'ice':'fire')}if(['attack','steal','combo','shield','gift','points','energy'].includes(kind))window.MP2Audio?.cheer?.(kind==='gift'||kind==='combo')}
 function tap(e){if(reduced||performance.now()<action.start+action.ms||performance.now()<phase.start+phase.ms||document.querySelector('#mp2-panel[open]'))return;const rect=cv.getBoundingClientRect(),x=((e.clientX-rect.left)/rect.width*cv.width-viewX)/viewScale,y=((e.clientY-rect.top)/rect.height*cv.height-viewY)/viewScale;if(y<252||y>405||x>176&&x<244)return;const team=x<210?'dog':'cat';action={kind:'tease',team,start:performance.now(),ms:1800};nextTease=performance.now()+18000;r73.sound(team+'_taunt');window.MP2Audio?.play?.(team)}
 function stop(){if(!alive)return;alive=false;visibilityObserver?.disconnect();sizeObserver?.disconnect();cancelAnimationFrame(raf);document.removeEventListener('mp2:3d',event);cv.removeEventListener('click',tap);mount.remove();host.classList.remove('mp2-rebuilt');document.documentElement.classList.remove('mp2-webgl');rendererStatus(false)}
 let onScreen=true;const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{onScreen=entries.some(e=>e.isIntersecting)},{rootMargin:'80px'}):null;visibilityObserver?.observe(mount);
 function loop(now){if(!alive)return;raf=requestAnimationFrame(loop);if(document.hidden||!onScreen)return;const gap=now-lastFrame;if(gap<(reduced?100:quality<.8?30:14))return;if(lastFrame&&gap>25&&gap<120)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);if(slowFrames>35)quality=.65;lastFrame=now;try{render(now)}catch(e){stop()}}
 const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(alive)resize()}):null;sizeObserver?.observe(mount);document.addEventListener('mp2:3d',event);cv.addEventListener('click',tap);window.addEventListener('pagehide',e=>{if(!e.persisted)stop()},{once:true});host.classList.add('mp2-rebuilt');document.documentElement.classList.add('mp2-webgl');resize();rendererStatus(true);raf=requestAnimationFrame(loop)
}
