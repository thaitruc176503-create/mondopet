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
 const [bg,cab,pets,sen,caps]=await Promise.all([load('mondoplay-anime-festival-arena-1024x1024.png'),load('mondoplay-royal-gacha-empty-768x1024.png'),load('mondoplay-balanced-boss-atlas.png'),load('mondoplay-sen-fullbody.png').catch(()=>null),load('mondoplay-royal-capsules.png')]);
 const mount=document.createElement('div'),cv=document.createElement('canvas'),g=cv.getContext('2d',{alpha:false});if(!g)throw Error('Canvas unavailable');mount.className='mp2-3d-host';cv.setAttribute('role','img');cv.setAttribute('aria-label','Laiky và Mơ đối diện nhau trong sân Gacha');mount.append(cv);host.prepend(mount);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let action={kind:'idle',team:'dog',start:0,ms:1},phase={kind:'idle',start:0,ms:1,type:'points'},raf=0,alive=true,lastFrame=0,nextTease=performance.now()+17000,teaseTeam='cat';
 const colors={dog:'#59b9f1',cat:'#ed80b9'};
 // Six original jewel illustrations, eighteen persistent decorative balls. Color is not a prize probability.
 const balls=[[185,112,10],[210,105,11],[234,113,10],[171,131,11],[195,128,13],[220,128,13],[246,132,11],[159,150,11],[184,151,13],[210,151,14],[236,151,13],[258,150,10],[174,165,13],[198,168,14],[225,168,14],[248,165,12],[205,119,10],[235,142,10]];
 const capsuleCell=caps.width/6;
 const frames={dog:{from:0,to:0,at:0},cat:{from:0,to:0,at:0}};
 function oval(x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill()}
 function shade(x,y,rx,ry){g.save();g.translate(x,y);g.scale(1,ry/rx);const p=g.createRadialGradient(0,0,2,0,0,rx);p.addColorStop(0,'#47303b60');p.addColorStop(.6,'#47303b32');p.addColorStop(1,'#47303b00');oval(0,0,rx,rx,p);g.restore()}
 function round(x,y,w,h,r,fill,edge){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1.4;g.stroke()}}
 function label(text,x,y,color='#303956',size=13){g.font='800 '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y)}
 function cover(img){const s=Math.max(W/img.width,H/img.height),w=img.width*s,h=img.height*s;g.drawImage(img,(W-w)/2,(H-h)/2,w,h)}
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
  shade(210,291,91,8);g.drawImage(cab,107,20,206,275);
  const moving=kind==='mix'&&!reduced,blend=moving?Math.sin(Math.PI*p):0;
  const positions=balls.map(([x,y,r],i)=>{
   const theta=i*2.399963+p*TAU*1.65,rx=32+(i%4)*6,ry=21+(i%3)*6;
   const sway=reduced?0:Math.sin(t*1.5+i*1.9)*.65;
   return {i,x:x+(210+Math.cos(theta)*rx-x)*blend,y:y+(138+Math.sin(theta)*ry-y)*blend+sway,r:r*1.12*(1+.06*blend*Math.sin(theta)),rot:.13*Math.sin(i*3.7)+blend*theta};
  }).sort((a,b)=>a.y-b.y);
  g.save();glass();g.clip();
  for(const q of positions){cap(q.x,q.y,q.r,q.i,q.rot);}
  // Keep glass reflections above the same capsule art in idle and motion.
  g.save();g.globalAlpha=.30;g.strokeStyle='#fff9f5';g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(153,117);g.quadraticCurveTo(158,101,169,98);g.stroke();g.beginPath();g.moveTo(273,119);g.quadraticCurveTo(278,136,271,150);g.stroke();g.restore();
  g.restore();
  // Decorative capsule color only. Reward comes from the existing server ledger.
  const color=({points:3,extra_spin:1,shield:4,voucher:0,steal:2,attack:5,gift:3})[type]??0;
  if(kind==='drop'){const q=clamp((p-.22)/.78);if(p>=.22)cap(207,233-12*Math.sin(Math.PI*q),13,color,reduced?0:q*TAU);}
  if(kind==='open'){const q=reduced?1:ease(p);cap(207-14*q,236-26*q,13,color,-q*.45,'top');cap(207+13*q,236+4*q,13,color,q*.30,'bottom');}
 }
 // Twelve individual full-body supporters, using the existing verified 1536x1024 atlas.
 // Keep source proportions, align on foot anchors, mirror the right stand toward combat.
 const senRects=[[20,0,253,511],[255,32,271,479],[530,0,247,511],[20,520,258,500],[280,520,194,500],[475,514,270,506],[778,0,280,511],[1061,35,219,476],[1300,0,228,511],[745,520,278,500],[1024,522,233,498],[1258,514,262,506]];
 const fanSeats=[
 {x:22,y:170,h:60},{x:57,y:170,h:59},{x:91,y:170,h:57},
 {x:20,y:236,h:68},{x:56,y:236,h:69},{x:91,y:236,h:67}];
 function audience(t,mode,winner){
  if(!sen)return;
  const sx=sen.width/1536,sy=sen.height/1024,anticipate=mode==='anticipate',reveal=mode==='reveal',active=['attack','steal','combo','shield','gift','points','energy'].includes(mode);
  for(let row=0;row<2;row++){
   const team=row?'cat':'dog',dir=row?-1:1,cheering=active&&winner===team;
   const teamColor=row?'#f0a3d1':'#7ad3ed';
   // Two narrow timber standing tiers, kept clear of the central machine and boss arena.
   for(const [base,depth] of [[170,6],[236,9]]){
    const left=row?309:0,w=111;
    g.save();g.globalAlpha=.95;
    round(left,base-3,w,depth+3,3,'#7d5749','#edc998');
    round(left,base-4,w,4,2,'#ebc591','#b28565');
    g.restore();
   }
   for(let i=0;i<6;i++){
    const [ax,ay,aw,ah]=senRects[row*6+i],seat=fanSeats[i],x=row?W-seat.x:seat.x,h=seat.h,w=h*aw/ah;
    // Different cheer rhythms: swaying flag-bearers, springing supporters, and energetic chants.
    const beat=t*(cheering?11:reveal?9:anticipate?7:2.3)+i*1.79+row*.72;
    const energy=cheering?1:reveal?.8:anticipate?.5:active?.18:.12;
    const lift=reduced?0:Math.pow(Math.max(0,Math.sin(beat)),1.5)*(1.2+energy*(i%3===1?10:7));
    const tilt=reduced?0:Math.sin(beat*.72)*(.025+energy*.065);
    shade(x,seat.y+1,w*.38,2.6);
    g.save();g.translate(x,seat.y-lift);g.rotate(tilt*dir);g.scale(dir,1);
    g.drawImage(sen,ax*sx,ay*sy,aw*sx,ah*sy,-w/2,-h,w,h);g.restore();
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
 function actor(team,pose,now){const state=frames[team];if(state.to!==pose.frame){state.from=state.to;state.to=pose.frame;state.at=now}const sz=174,row=team==='dog'?0:1;
  shade(pose.x,400,58,8);g.save();g.translate(pose.x,pose.y);g.rotate(pose.tilt);g.scale(pose.scale,pose.scale);
  function sprite(index,alpha){g.globalAlpha=alpha*pose.alpha;g.drawImage(pets,index*pets.width/8,row*pets.height/2,pets.width/8,pets.height/2,-sz/2,-sz*310/320,sz,sz)}
  // Never blend two overlapping character silhouettes; movement remains interpolated by choreo.
  sprite(state.to,1);g.restore()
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
