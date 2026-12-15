/* MondoPlay 3D arena — procedural meshes, no reward authority.
   Pinned renderer; UI remains available on unsupported devices. */
const host=document.querySelector('#mp2-gacha-stage');
if(host)boot().catch(()=>{document.documentElement.classList.remove('mp2-webgl');host.querySelector('.mp2-3d-host')?.remove()});
async function boot(){
 const T=await import('./vendor/three-r170.min.js');
 const scene=new T.Scene();scene.background=null;
 const camera=new T.OrthographicCamera(-4,4,4,-4,.1,60);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power',alpha:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Sân chơi Gacha Three.js với Laiky và Mơ 2D');canvas.setAttribute('role','img');
 const mount=document.createElement('div');mount.className='mp2-3d-host';mount.append(canvas);host.prepend(mount);
 const hemi=new T.HemisphereLight(0xeaf7ff,0xcfa78d,1.65);scene.add(hemi);
 const key=new T.DirectionalLight(0xfff0d6,2.65);key.position.set(-4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:20});key.shadow.bias=-.0003;key.shadow.normalBias=.025;key.shadow.radius=3;scene.add(key);
 const fill=new T.DirectionalLight(0xc6e6ff,1.7);fill.position.set(5,4,-5);scene.add(fill);
 // Painted studio sky and broad softbox reflections, generated locally.
 const sky=document.createElement('canvas');sky.width=512;sky.height=512;
 const skyCtx=sky.getContext('2d'),gradient=skyCtx.createLinearGradient(0,0,0,512);gradient.addColorStop(0,'#3d92d6');gradient.addColorStop(.48,'#8cdbf5');gradient.addColorStop(1,'#e2f4df');skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,512,512);
 const skyTexture=new T.CanvasTexture(sky);skyTexture.colorSpace=T.SRGBColorSpace;scene.background=null;renderer.setClearColor(0x000000,0);
 const envScene=new T.Scene();envScene.background=new T.Color(0x93b7cb);
 for(const [x,y,z,w,h,clr] of [[-4,5,3,5,4,0xfff2d9],[4,2,1,3,5,0xc1e8ff],[0,6,-3,6,3,0xffffff],[0,-3,2,5,4,0xe2c293]]){
 const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:clr,side:T.DoubleSide}));panel.position.set(x,y,z);panel.lookAt(0,0,0);envScene.add(panel)}
 const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromScene(envScene,.07);scene.environment=env.texture;scene.environmentIntensity=.65;pmrem.dispose();
 const mat=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
 const C={cream:mat(0xfff0d4),gold:mat(0xf7b83d,.31,.28),mint:mat(0x70c8ac,.45),blue:mat(0x50a6dc,.42),white:mat(0xfffcf4,.95),furShadow:mat(0xe8e5dc,.92),cat:mat(0xcfa067,.9),catLight:mat(0xf6d8a6,.9),stripe:mat(0x875534,.9),black:mat(0x302735,.35),eye:mat(0x473328,.3),pink:mat(0xe5928d,.67),green:mat(0x51a765,.85),navy:mat(0x315b87),brown:mat(0xb37d4c,.88),red:mat(0xe87655),cloud:mat(0xfffcf4),glass:mat(0xb9ecff,.12,0,{transparent:true,opacity:.16,depthWrite:false}),shine:new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,depthWrite:false}),shade:new T.MeshBasicMaterial({color:0x37614c,transparent:true,opacity:.15,depthWrite:false})};
 const sp=new T.SphereGeometry(1,28,20),small=new T.SphereGeometry(1,16,12),cyl=new T.CylinderGeometry(1,1,1,40),tor=new T.TorusGeometry(1,.10,12,48),box=new T.BoxGeometry(1,1,1);
 const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
 function mesh(parent,geom,m,x=0,y=0,z=0,sx=1,sy=1,sz=1){const o=new T.Mesh(geom,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);if(!m.transparent){o.castShadow=true;o.receiveShadow=true}parent.add(o);return o}
 const ell=(p,m,x,y,z,sx,sy,sz)=>mesh(p,sp,m,x,y,z,sx,sy,sz);
 const ball=(p,m,x,y,z,s)=>mesh(p,small,m,x,y,z,s,s,s);
 const tube=(p,m,x,y,z,r,h)=>mesh(p,cyl,m,x,y,z,r,h,r);
 const ring=(p,m,x,y,z,r)=>mesh(p,tor,m,x,y,z,r,r,r);
 function rounded(p,m,x,y,z,w,h,d,r=.2){
  const s=new T.Shape(),a=w/2,b=h/2,q=Math.min(r,a,b);
  s.moveTo(-a+q,-b);s.lineTo(a-q,-b);s.quadraticCurveTo(a,-b,a,-b+q);s.lineTo(a,b-q);s.quadraticCurveTo(a,b,a-q,b);s.lineTo(-a+q,b);s.quadraticCurveTo(-a,b,-a,b-q);s.lineTo(-a,-b+q);s.quadraticCurveTo(-a,-b,-a+q,-b);
  const geo=new T.ExtrudeGeometry(s,{depth:Math.max(.02,d-.12),bevelEnabled:true,bevelThickness:.06,bevelSize:.055,bevelSegments:3,steps:1,curveSegments:8});geo.translate(0,0,-(d-.12)/2);return mesh(p,geo,m,x,y,z);
 }
 function line(p,m,points,r=.035){const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));return mesh(p,new T.TubeGeometry(curve,16,r,8,false),m)}
 function paw(p,m,x,y,z,s){
  const g=group(p,x,y,z);g.scale.setScalar(s);ell(g,m,0,-.12,0,.29,.23,.10);
  for(let i=0;i<4;i++){const a=(i-1.5)*.23;ell(g,m,a,.15+(.05*(1-Math.abs(i-1.5)/1.5)),.015,.10,.14,.08)}return g;
 }
 function shadow(p,x,y,z,sx,sz){const s=ell(p,C.shade,x,y,z,sx,.015,sz);return s}
 // Anime background is a separate CSS-painted stage; no plastic procedural scenery.
 const petals=[];
 const petalCanvas=document.createElement('canvas');petalCanvas.width=64;petalCanvas.height=64;
 const pc=petalCanvas.getContext('2d');pc.fillStyle='#ffd2e3';pc.strokeStyle='#cb7898';pc.lineWidth=2;
 pc.beginPath();pc.moveTo(32,58);pc.bezierCurveTo(4,35,7,10,28,15);pc.lineTo(33,23);pc.lineTo(40,13);pc.bezierCurveTo(65,13,58,43,32,58);pc.fill();pc.stroke();
 const petalTex=new T.CanvasTexture(petalCanvas);petalTex.colorSpace=T.SRGBColorSpace;
 for(let i=0;i<9;i++){const m=new T.SpriteMaterial({map:petalTex,transparent:true,depthWrite:false,toneMapped:false,opacity:.68});const s=new T.Sprite(m);s.scale.setScalar(.12+(i%3)*.045);s.renderOrder=8;scene.add(s);petals.push(s);}
 // Anime illustration, cut along the actual silhouette and placed on the rear steps.
 const illustration=await new T.TextureLoader().loadAsync('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-anime-reference-art.png');
 const source=illustration.image;
 function cutArt(x,y,w,h,polygon){
 const cn=document.createElement('canvas');cn.width=w*2;cn.height=h*2;const g=cn.getContext('2d');g.scale(2,2);g.translate(-x,-y);
 g.beginPath();polygon.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));g.closePath();g.clip();g.drawImage(source,0,0,928,1648);return cn;
 }
 const machineArt=cutArt(321,327,288,405,[[359,414],[355,383],[359,353],[370,345],[393,351],[429,374],[433,365],[422,350],[432,339],[445,342],[461,327],[473,339],[491,338],[503,350],[492,372],[498,377],[530,353],[552,347],[563,349],[569,367],[568,401],[583,430],[595,464],[596,509],[588,535],[574,551],[597,548],[586,567],[591,580],[574,596],[578,610],[568,620],[574,637],[586,649],[586,676],[607,687],[603,700],[565,706],[554,713],[542,726],[388,731],[380,710],[328,701],[324,688],[343,680],[341,656],[349,637],[354,622],[339,604],[340,590],[326,575],[325,552],[340,558],[332,535],[329,499],[333,462],[345,435]]);
 const machine=group(scene,0,.98,-1.25);
 const W=2.65,H=W*405/288,artTex=new T.CanvasTexture(machineArt);artTex.colorSpace=T.SRGBColorSpace;artTex.minFilter=T.LinearFilter;artTex.magFilter=T.LinearFilter;
 const plate=mesh(machine,new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:artTex,transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false}),0,H/2,0);plate.castShadow=false;plate.receiveShadow=false;plate.renderOrder=1;
 // Overlay only the glass chamber during the mix. No replacement of cabinet artwork.
 const mixLayer=document.createElement('canvas');mixLayer.width=576;mixLayer.height=810;const g=mixLayer.getContext('2d');g.scale(2,2);
 const mixTex=new T.CanvasTexture(mixLayer);mixTex.colorSpace=T.SRGBColorSpace;mixTex.generateMipmaps=false;mixTex.minFilter=T.LinearFilter;
 const moving=mesh(machine,new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:mixTex,transparent:true,depthWrite:false,toneMapped:false}),0,H/2,.015);moving.renderOrder=2;moving.castShadow=false;moving.visible=false;
 const colors=['#f5a8d6','#8cd8ff','#f6cc71','#bca5ed','#9edbb6','#ffbd9f'];
 function orb(x,y,r,color,angle=0,half='both'){
 g.save();g.translate(x,y);g.rotate(angle);
 if(half!=='top'){const grad=g.createLinearGradient(-r,0,r,r);grad.addColorStop(0,'#fff4d9');grad.addColorStop(.22,color);grad.addColorStop(1,'#7865ad');g.beginPath();g.arc(0,0,r,0,Math.PI);g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle='#fff0cf';g.lineWidth=1.6;g.stroke();}
 if(half!=='bottom'){const grad=g.createRadialGradient(-r*.35,-r*.65,0,0,0,r);grad.addColorStop(0,'#ffffffed');grad.addColorStop(.45,'#dbeeff42');grad.addColorStop(1,'#a4c9f0ba');g.beginPath();g.arc(0,0,r,Math.PI,Math.PI*2);g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle='#fff1e9';g.lineWidth=1.6;g.stroke();g.beginPath();g.ellipse(-r*.35,-r*.48,r*.24,r*.10,-.5,0,Math.PI*2);g.fillStyle='#fff';g.fill();}
 g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.strokeStyle='#ffe7a8';g.lineWidth=2;g.stroke();g.restore();
 }
 function drawMachine(mix,drop,opening,p,type,reduced){
 moving.visible=mix||drop||opening;if(!moving.visible)return;g.clearRect(0,0,288,405);
 if(mix){g.save();g.beginPath();g.ellipse(143,161,120,83,0,0,Math.PI*2);g.clip();
 const glow=g.createRadialGradient(128,110,7,143,161,130);glow.addColorStop(0,'#cedaff');glow.addColorStop(.42,'#7b80b8');glow.addColorStop(1,'#423a78');g.fillStyle=glow;g.fillRect(15,73,257,183);
 for(let i=0;i<8;i++){const a=i*2.39996+p*Math.PI*2*(reduced?0:1.3),rx=65+(i%3)*11,ry=36+(i%2)*12;orb(143+Math.cos(a)*rx,166+Math.sin(a)*ry,18+(i%3)*2,colors[i%6],a);}
 g.beginPath();g.ellipse(143,161,120,83,0,0,Math.PI*2);g.strokeStyle='#fff3d4';g.lineWidth=2;g.stroke();g.restore();}
 const color=colors[({points:2,extra_spin:1,shield:4,voucher:0,steal:3,attack:5,gift:2})[type]??0];
 if(drop)orb(143,333-Math.sin(p*Math.PI)*17,17,color,p*Math.PI*2);
 if(opening){orb(143-p*24,332-p*36,17,color,-p*.8,'top');orb(143+p*22,332+p*8,17,color,p*.7,'bottom');}
 mixTex.needsUpdate=true;
 }
 // The foreground fans are full-body figures from the reference, facing the fight.
 const senArt=[
 cutArt(0,955,205,374,[[0,1030],[31,1006],[47,986],[77,980],[90,972],[119,984],[132,1005],[143,999],[150,970],[158,959],[168,963],[168,975],[150,1022],[168,1039],[187,1019],[192,990],[200,989],[204,1000],[195,1034],[184,1058],[168,1068],[158,1099],[173,1134],[189,1168],[197,1185],[192,1203],[176,1226],[169,1248],[181,1260],[195,1274],[198,1294],[183,1309],[145,1311],[117,1303],[115,1287],[132,1255],[141,1226],[153,1194],[137,1184],[113,1197],[91,1226],[67,1256],[57,1277],[66,1294],[67,1309],[40,1323],[14,1321],[3,1314],[9,1297],[26,1273],[35,1241],[54,1205],[58,1189],[40,1182],[18,1175],[0,1156],[7,1128],[0,1106],[8,1089],[0,1071]]),
 cutArt(680,985,248,353,[[728,1029],[735,1007],[744,1003],[750,1010],[745,1029],[742,1048],[758,1048],[769,1027],[784,1013],[809,1003],[829,1008],[841,997],[854,1012],[867,1011],[875,1026],[888,1031],[902,1037],[920,1018],[928,1015],[928,1115],[919,1135],[901,1148],[898,1170],[882,1180],[861,1176],[857,1194],[837,1208],[839,1228],[861,1250],[878,1259],[896,1278],[908,1296],[901,1316],[883,1330],[867,1327],[858,1314],[850,1297],[835,1286],[805,1260],[786,1239],[784,1213],[777,1220],[758,1244],[751,1277],[749,1300],[759,1320],[748,1335],[706,1335],[686,1327],[686,1313],[699,1294],[712,1260],[723,1225],[737,1193],[727,1178],[746,1154],[736,1138],[746,1109],[727,1096],[718,1081],[720,1061]])
 ].map(cn=>cn.toDataURL('image/png'));
 // Real Three.js scene with illustrated, independent mascot animation frames.
 const atlas=await new T.TextureLoader().loadAsync('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-boss-facing-anime.png');
 atlas.colorSpace=T.SRGBColorSpace;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter;atlas.magFilter=T.LinearFilter;
 // Eight independent illustrated poses per boss; second sheet faces right, mirror cat only.
 function makeFrames(image,row,mirror=false){
 return Array.from({length:4},(_,col)=>{
 const cn=document.createElement('canvas');cn.width=cn.height=384;const g=cn.getContext('2d');
 const sw=image.width/4,sh=image.height/2,ratio=Math.min(368/sw,368/sh),dw=sw*ratio,dh=sh*ratio;
 if(mirror){g.translate(384,0);g.scale(-1,1)}
 g.drawImage(image,col*sw,row*sh,sw,sh,(384-dw)/2,384-dh,dw,dh);
 const t=new T.CanvasTexture(cn);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;return t;
 });
 }
 const frames=[makeFrames(atlas.image,0),makeFrames(atlas.image,1)];
 try{const extra=await new T.TextureLoader().loadAsync('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-boss-skill-poses-1024x512.png');for(let row=0;row<2;row++)frames[row].push(...makeFrames(extra.image,row,row===1));extra.dispose();}catch(e){for(const row of frames)row.push(row[2],row[1],row[2],row[1]);}
 // Skill variants are presentation-only. A shuffle bag avoids consecutive repeats.
 const skillBook={
 dog:{attack:[['dash','Phong Nha'],['wave','Gâu Chấn'],['slam','Cước Dấu Chân'],['orbit','Xương Lốc']],shield:[['guard','Khiên Xương'],['dome','Phong Hộ'],['parry','Phản Phong']],steal:[['sneak','Lén Tha Túi'],['hook','Xương Hút'],['blink','Chớp Vồ']],combo:[['dash','Bão Xương'],['slam','Liên Hoàn Cước'],['orbit','Lốc Samoyed']]},
 cat:{attack:[['dash','Miêu Trảo'],['wave','Chuông Chấn'],['slam','Miêu Vồ'],['orbit','Nguyệt Ngư']],shield:[['guard','Nguyệt Khiên'],['dome','Màn Hoa'],['parry','Miêu Phản']],steal:[['sneak','Trộm Cá'],['hook','Đuôi Móc'],['blink','Miêu Ảnh']],combo:[['dash','Liên Trảo'],['slam','Vũ Điệu Mèo'],['orbit','Bão Trăng']]}}
 const bags=new Map(),lastSkills=new Map();
 function pickSkill(team,kind){const list=skillBook[team]?.[kind];if(!list)return null;const key=team+':'+kind;let bag=bags.get(key);if(!bag?.length){bag=list.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag.length>1&&bag[bag.length-1][0]===lastSkills.get(key)){[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];}bags.set(key,bag);}const next=bag.pop();lastSkills.set(key,next[0]);return next;}
 function pet(team,x,z){
 const dog=team==='dog',root=group(scene,x,.12,z),material=new T.SpriteMaterial({map:frames[dog?0:1][0],transparent:true,depthWrite:false,alphaTest:.02,toneMapped:false}),sprite=new T.Sprite(material);
 sprite.center.set(.5,0);sprite.scale.set(3.10,3.10,1);sprite.renderOrder=6;root.add(sprite);shadow(scene,x,.03,z,.70,.49);
 return {root,sprite,material,frames:frames[dog?0:1],baseX:x,z,dog};
 }
 const dog=pet('dog',-1.79,1.95),cat=pet('cat',1.79,1.95),pets={dog,cat};
 // Independent human fan sprites. A simulated audience, never a fake live-user count.
 const fans=document.createElement('div');fans.className='mp2-anime-fans';fans.setAttribute('aria-hidden','true');
 for(let team=0;team<2;team++){const stand=document.createElement('div');stand.className='mp2-anime-stand '+(team?'cat':'dog');for(let i=0;i<3;i++){const person=document.createElement('i');person.className='mp2-anime-sen fullbody';person.style.backgroundImage='url("'+senArt[team]+'")';person.style.setProperty('--delay',-(i*.19+team*.13)+'s');person.style.setProperty('--lean',(i%2?1:-1)*3+'deg');stand.append(person)}fans.append(stand)}
 host.prepend(fans);
 // Manga symbol layer uses vector typography rather than modifying the approved pet art.
 const skill=document.createElement('div');skill.className='mp2-team-skill';skill.setAttribute('aria-hidden','true');skill.innerHTML='<i></i><i></i><i></i><b></b>';host.append(skill);
 const manga=document.createElement('div');manga.className='mp2-manga-fx';manga.setAttribute('aria-hidden','true');host.append(manga);
 let lastVisual='',nextTease=performance.now()+14000,teaseSide='dog',teaseStart=0;
 const teaseBubble=document.createElement('div');teaseBubble.className='mp2-idle-banter';teaseBubble.setAttribute('aria-hidden','true');host.append(teaseBubble);
 function petTap(e){if(reduced||document.querySelector('#mp2-panel[open]')||host.classList.contains('is-mixing')||host.classList.contains('is-dispensing')||host.classList.contains('is-opening')||performance.now()<action.start+action.duration&&action.kind!=='idle')return;
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
 if(y<.48||y>.94||x>.36&&x<.64)return;
 teaseSide=x<.5?'dog':'cat';teaseStart=performance.now();nextTease=teaseStart+16000;window.MP2Audio?.play?.(teaseSide==='dog'?'dog':'cat');
 }
 canvas.addEventListener('click',petTap);


 function nameplate(name,color,x){const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(5,5,374,118,40);ctx.fill();ctx.lineWidth=6;ctx.strokeStyle='#fff2d4';ctx.stroke();ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 65px sans-serif';ctx.fillText(name,192,67);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,transparent:true}));sprite.position.set(x,.10,2.95);sprite.scale.set(1.2,.4,1);sprite.renderOrder=10;scene.add(sprite)}
 nameplate('Laiky','#318a76',-1.79);nameplate('Mơ','#a25587',1.79);
 // Physical shield, star/coin particles and playful impact cloud.
 const shield=group(scene);shield.visible=false;const shieldMat=mat(0x67d7ff,.15,.12,{transparent:true,opacity:.34,depthWrite:false});ell(shield,shieldMat,0,0,0,.88,1.13,.57);const edge=ring(shield,C.gold,0,0,.44,.81);edge.scale.y=1.28;paw(shield,C.gold,0,0,.61,.9);
 const impact=group(scene);impact.visible=false;for(let i=0;i<9;i++){const a=i*2.4;ell(impact,C.cloud,Math.sin(a)*.35,Math.cos(a)*.35,Math.sin(a*2)*.20,.31,.30,.29)}
 const sparkles=[];for(let i=0;i<18;i++){const s=mesh(scene,new T.OctahedronGeometry(.12),i%3===0?C.gold:i%3===1?C.cream:C.blue);s.visible=false;sparkles.push(s)}
 const coins=[];for(let i=0;i<5;i++){const coin=group(scene);const disk=mesh(coin,cyl,C.gold,0,0,0,.18,.055,.18);disk.rotation.x=Math.PI/2;paw(coin,C.cream,0,0,.04,.28);coin.visible=false;coins.push(coin)}
 // The renderer is a presentation observer only. No API requests, writes or random prize generation.
 let action={kind:'idle',start:performance.now(),duration:1,team:'dog',blocked:false,rewardId:''},phase={kind:'idle',start:0,duration:1,type:'points'},alive=true,raf=0,last=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 
 function event(e){const d=e.detail||{};teaseStart=0;nextTease=performance.now()+14000;if(d.phase){phase={kind:d.phase,start:performance.now(),duration:Math.max(1,Number(d.ms)||500),type:d.type||'points'};return}
 const team=d.team==='cat'?'cat':'dog',kind=d.kind||'idle',blocked=!!d.blocked,defender=team==='dog'?'cat':'dog';
 action={kind,start:performance.now(),duration:Math.max(1,Number(d.ms)||1100),team,blocked,rewardId:String(d.rewardId||''),skill:pickSkill(blocked?defender:team,blocked?'shield':kind),attackSkill:blocked?pickSkill(team,kind):null};}
 document.addEventListener('mp2:3d',event);
 function resize(){
  const w=mount.clientWidth||host.clientWidth||320,h=mount.clientHeight||450;
  renderer.setSize(w,h,false);const ratio=w/h,view=Math.max(5.9,6.05/ratio);
  camera.left=-view*ratio/2;camera.right=view*ratio/2;camera.top=view/2;camera.bottom=-view/2;camera.updateProjectionMatrix();
 }
 function pose(p,t,progress,kind,actor,target,blocked){
 const wave=reduced?0:Math.sin(t*3.2+(p.dog?0:1.7)),beat=reduced?0:Math.sin(Math.PI*progress),dir=p.dog?1:-1;
 const move=reduced?0:1,peak=progress<.22?0:Math.sin(Math.PI*Math.min(1,(progress-.22)/.78));
 p.root.position.set(p.baseX,.12+wave*.018,p.z);p.sprite.scale.set(3.10*(1+wave*.007),3.10*(1+wave*.014),1);p.material.rotation=0;
 let frame=0;
 if(kind==='tease'){if(p===actor){frame=progress<.35?6:progress<.7?1:7;p.root.position.x+=dir*beat*.25;}else{frame=progress>.45?4:0;p.material.rotation=dir*beat*.05;}}
 else if(['attack','steal','combo'].includes(kind)){
 const v=(blocked?action.attackSkill:action.skill)?.[0]||'dash';
 if(p===actor){
 if(blocked&&progress>.46){frame=3;p.root.position.x-=dir*beat*.60;p.root.position.y+=beat*.17;p.material.rotation=dir*beat*.13;}
 else if(kind==='steal'){frame=progress<.26?4:progress<.66?6:7;
 if(v==='sneak'){p.root.position.x+=dir*peak*.95*move;p.root.position.y-=beat*.065;}
 else if(v==='hook'){p.root.position.x+=dir*peak*.22*move;p.material.rotation=-dir*beat*.07;}
 else {p.root.position.x+=dir*peak*1.16*move;p.root.position.y+=beat*.32;}}
 else {frame=progress<.22?4:progress<.76?2:1;
 if(v==='dash'){p.root.position.x+=dir*peak*1.07*move;p.root.position.y+=beat*.20;p.material.rotation=-dir*beat*.10;}
 else if(v==='wave'){p.root.position.x+=dir*peak*.16*move;p.root.position.y+=Math.abs(Math.sin(progress*3*Math.PI))*.09*move;}
 else if(v==='slam'){p.root.position.x+=dir*peak*.50*move;p.root.position.y+=Math.max(0,Math.sin(Math.PI*Math.min(1,progress/.58)))*.66*move;}
 else {p.root.position.x+=dir*peak*.61*move;p.root.position.y+=Math.abs(Math.sin(progress*4*Math.PI))*.15*move;p.material.rotation=Math.sin(progress*4*Math.PI)*.12*move;}}
 }else if(p===target){frame=blocked?(progress<.78?5:7):(progress<.34?0:progress<.82?3:4);p.root.position.x-=dir*(blocked?.10:.34)*beat;p.material.rotation=blocked?0:dir*Math.sin(progress*20)*beat*.13;}
 }else if(kind==='shield'){if(p===actor){frame=progress<.80?5:7;const v=action.skill?.[0];if(v==='dome')p.root.position.y+=beat*.16;else if(v==='parry')p.material.rotation=dir*beat*.13;else p.root.position.x-=dir*beat*.12;}else frame=progress>.45?4:0;}
 else if(['gift','energy','points'].includes(kind)){if(p===actor){frame=progress<.45?1:7;p.root.position.y+=beat*(kind==='gift'?.30:.20);p.material.rotation=dir*beat*.035;}else if(kind==='gift'){frame=progress>.35?7:0;p.root.position.y+=beat*.10;}}
 else if(kind==='anticipate'){frame=0;p.root.position.y+=reduced?0:Math.abs(Math.sin(t*12+(p.dog?0:1.4)))*.055;p.material.rotation=dir*.025;}
 const texture=p.frames[frame]||p.frames[0];if(p.material.map!==texture){p.material.map=texture;p.material.needsUpdate=true;}
 }
 function render(now){
  const t=now/1000,ap=Math.min(1,Math.max(0,(now-action.start)/action.duration)),pp=Math.min(1,Math.max(0,(now-phase.start)/phase.duration)),kind=ap>=1?'idle':action.kind;
  const mix=phase.kind==='mix'&&pp<1,drop=phase.kind==='drop'&&pp<1,opening=phase.kind==='open'&&pp<1;
  const occupied=mix||drop||opening||kind!=='idle'||!!document.querySelector('#mp2-panel[open]');
  if(occupied){teaseStart=0;nextTease=now+14000}
  else if(!reduced&&now>=nextTease){teaseStart=now;teaseSide=teaseSide==='dog'?'cat':'dog';nextTease=now+16000;window.MP2Audio?.play?.(teaseSide==='dog'?'dog':'cat')}
  const teasing=!!teaseStart&&now-teaseStart<1900&&!occupied;
  const activeTeam=teasing?teaseSide:action.team,actor=pets[activeTeam],target=pets[activeTeam==='dog'?'cat':'dog'];
  const petKind=teasing?'tease':mix||drop?'anticipate':kind,petProgress=teasing?(now-teaseStart)/1900:ap;
  pose(dog,t,petProgress,petKind,actor,target,action.blocked);pose(cat,t,petProgress,petKind,actor,target,action.blocked);
  teaseBubble.hidden=!teasing;if(teasing){teaseBubble.classList.toggle('cat',teaseSide==='cat');const line=teaseSide==='dog'?'Mơ ơi, nhìn nè!':'Laiky, coi chừng đó!';if(teaseBubble.textContent!==line)teaseBubble.textContent=line;}
  const fanMode=mix||drop?'anticipate':opening?'reveal':teasing?'tease':kind;
  const winning=action.blocked?(action.team==='dog'?'cat':'dog'):action.team;
  fans.dataset.mode=fanMode;fans.dataset.winner=winning;
  const mark=fanMode+'-'+winning+'-'+String(action.blocked)+'-'+action.rewardId+'-'+(action.skill?.[0]||'');
  if(mark!==lastVisual){lastVisual=mark;skill.dataset.team=winning;skill.dataset.kind=action.blocked&&['attack','steal','combo'].includes(fanMode)?'shield':fanMode;skill.dataset.variant=action.skill?.[0]||'';skill.querySelector('b').textContent=['attack','combo','shield','steal'].includes(fanMode)?(action.skill?.[1]||''):'';manga.dataset.mode=fanMode;manga.dataset.team=winning;manga.textContent=fanMode==='combo'?'COMBO!':fanMode==='attack'?(action.blocked?'CHẶN!':'BỐP!'):fanMode==='steal'?(action.blocked?'CHẶN!':'VỤT!'):fanMode==='shield'?'KHIÊN!':fanMode==='gift'?'YAY!':fanMode==='energy'?'NẠP!':fanMode==='points'&&/^p\d+$/.test(action.rewardId)?'+'+action.rewardId.slice(1):fanMode==='points'?'✦':fanMode==='reveal'?'✧':'';if(['gift','combo','points','shield','attack','steal','energy'].includes(fanMode))window.MP2Audio?.cheer?.(fanMode==='gift'||fanMode==='combo'||['p100','e5','a50'].includes(action.rewardId));}

  drawMachine(mix,drop,opening,pp,phase.type,reduced);
  shield.visible=(kind==='shield'||action.blocked&&['attack','steal','combo'].includes(kind))&&ap<1;if(shield.visible){const q=action.blocked?target:actor;shield.position.set(q.root.position.x,1.15,q.z+.42);shield.scale.setScalar(.85+.12*Math.sin(t*8))}
  impact.visible=['attack','combo'].includes(kind)&&!action.blocked&&ap>.28&&ap<.85;if(impact.visible){impact.position.set(kind==='combo'?0:target.root.position.x-.2*Math.sign(target.baseX),.91,1.65);impact.rotation.y=t*3;impact.scale.setScalar(.6+Math.sin(ap*Math.PI)*.72)}
  const celebrate=kind==='gift'||kind==='energy'||kind==='points'||kind==='combo'||kind==='shield';
  for(let i=0;i<sparkles.length;i++){const s=sparkles[i],a=i*2.4;s.visible=(celebrate||opening)&&ap<1||opening;if(s.visible){const q=opening?0:actor.root.position.x;s.position.set(q+Math.cos(a)*(opening?.65:1.1)*Math.sin((opening?pp:ap)*Math.PI),.6+(opening?pp:ap)*2.6+Math.sin(a)*.45,1.8+Math.sin(a)*.4);s.rotation.set(t*3,t*4+a,t*2);s.scale.setScalar(.7+Math.sin(t*7+a)*.3)}}
  for(let i=0;i<coins.length;i++){const c=coins[i],p=Math.max(0,Math.min(1,ap*1.4-i*.08));c.visible=kind==='steal'&&!action.blocked&&ap<.95;c.position.set(T.MathUtils.lerp(target.baseX,actor.baseX,p),1.1+Math.sin(p*Math.PI)*1.4+i*.07,2.0+i*.045);c.rotation.y=t*6+i}
  for(let i=0;i<petals.length;i++){const s=petals[i],u=(t*.075+i*.137)%1;s.visible=!reduced;s.position.set(-3.4+i*.81+Math.sin(t*.65+i)*.30,5.4-u*5.9,2.6);s.material.rotation=t*.8+i;s.material.opacity=.45+.25*Math.sin(u*Math.PI);}
  const visual=opening?'reveal':mix?'mix':teasing?'tease':kind;if(host.dataset.animeAction!==visual)host.dataset.animeAction=visual;
  const shake=!reduced&&['attack','combo'].includes(kind)&&ap>.3&&ap<.65?Math.sin(t*42)*.060:0;camera.position.set(shake,4.0,14);camera.lookAt(0,2.25,.15);machine.quaternion.copy(camera.quaternion);renderer.render(scene,camera);
 }
 function loop(now){if(!alive)return;raf=requestAnimationFrame(loop);if(document.hidden||now-last<(reduced?85:32))return;last=now;try{render(now)}catch(e){fallback()}}
 const ro=new ResizeObserver(resize);ro.observe(mount);
 function fallback(){if(!alive)return;alive=false;cancelAnimationFrame(raf);ro.disconnect();document.removeEventListener('mp2:3d',event);document.documentElement.classList.remove('mp2-webgl');canvas.removeEventListener('click',petTap);mount.remove();fans.remove();skill.remove();manga.remove();teaseBubble.remove();delete host.dataset.renderer;delete host.dataset.animeAction;try{env.dispose();renderer.dispose()}catch(e){}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
 window.addEventListener('pagehide',e=>{if(!e.persisted)fallback()},{once:true});
 // Reveal only after successful first render; failed imports and WebGL keep the prior playable UI.
 document.documentElement.classList.add('mp2-webgl');resize();try{render(performance.now())}catch(e){fallback();return}
 host.dataset.renderer='anime-three-sprite';raf=requestAnimationFrame(loop);
}
