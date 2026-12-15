/* MondoPlay 3D arena — procedural meshes, no reward authority.
   Pinned renderer; UI remains available on unsupported devices. */
const host=document.querySelector('#mp2-gacha-stage');
if(host)boot().catch(()=>{document.documentElement.classList.remove('mp2-webgl');host.querySelector('.mp2-3d-host')?.remove()});
async function boot(){
 const T=await import('./vendor/three-r170.min.js');
 const scene=new T.Scene();scene.background=new T.Color(0xb2e2f5);scene.fog=new T.Fog(0x95dafa,15,32);
 const camera=new T.OrthographicCamera(-4,4,4,-4,.1,60);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power',alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Sân chơi Gacha Three.js với Laiky và Mơ 2D');canvas.setAttribute('role','img');
 const mount=document.createElement('div');mount.className='mp2-3d-host';mount.append(canvas);host.prepend(mount);
 const hemi=new T.HemisphereLight(0xeaf7ff,0xcfa78d,1.65);scene.add(hemi);
 const key=new T.DirectionalLight(0xfff0d6,2.65);key.position.set(-4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:20});key.shadow.bias=-.0003;key.shadow.normalBias=.025;key.shadow.radius=3;scene.add(key);
 const fill=new T.DirectionalLight(0xc6e6ff,1.7);fill.position.set(5,4,-5);scene.add(fill);
 // Painted studio sky and broad softbox reflections, generated locally.
 const sky=document.createElement('canvas');sky.width=512;sky.height=512;
 const skyCtx=sky.getContext('2d'),gradient=skyCtx.createLinearGradient(0,0,0,512);gradient.addColorStop(0,'#3d92d6');gradient.addColorStop(.48,'#8cdbf5');gradient.addColorStop(1,'#e2f4df');skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,512,512);
 const skyTexture=new T.CanvasTexture(sky);skyTexture.colorSpace=T.SRGBColorSpace;scene.background=skyTexture;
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
 // Floating garden with arena rail, clouds and miniature cheering crowd.
 const ground=group(scene,0,-.45,0);tube(ground,mat(0xd0a175),0,-.42,0,5.2,.65);tube(ground,mat(0x88ce86),0,-.06,0,5.12,.23);
 tube(ground,mat(0xb9e6ac),0,.07,0,4.85,.10);
 const stage=group(scene,0,-.13,-.3);tube(stage,C.brown,0,.06,0,3.18,.29);tube(stage,C.cream,0,.22,0,3.22,.13);tube(stage,C.mint,0,.30,0,3.08,.08);
 const trim=ring(stage,C.gold,0,.27,0,3.09);trim.rotation.x=Math.PI/2;trim.scale.z=.48;
 for(let i=0;i<18;i++){const a=i*Math.PI/9;ball(stage,C.cream,3.04*Math.cos(a),.21,3.04*Math.sin(a),.077)}
 // Toy-like stepping stones, flower beds, and festival pennants around the stage.
 const leaf=mat(0x58a978,.86),petal=[mat(0xffa2b4),mat(0xffe29a),mat(0xd4bdf7)];
 for(let i=0;i<13;i++){const a=Math.PI*.08+i*.20,x=Math.cos(a)*4.1,z=Math.sin(a)*4.1;ell(ground,C.cream,x,.21,z,.25,.065,.17)}
 for(let i=0;i<10;i++){const side=i%2?-1:1,x=side*(3.45+.32*Math.sin(i*2)),z=-2+i*.49;const shrub=group(scene,x,.03,z);ell(shrub,leaf,0,.23,0,.33,.29,.34);ell(shrub,C.green,.16,.39,0,.24,.25,.23);const fl=group(shrub,-.07,.51,.21);for(let k=0;k<5;k++){const a=k*2*Math.PI/5;ell(fl,petal[i%3],Math.cos(a)*.085,Math.sin(a)*.085,0,.075,.075,.05)}ball(fl,C.gold,0,0,.03,.048)}
 function flag(x,z,color){const g=group(scene,x,0,z);tube(g,C.brown,0,1.65,0,.065,3.3);ball(g,C.gold,0,3.34,0,.105);const cloth=group(g,0,2.82,0);rounded(cloth,color,Math.sign(x)*-.38,0,0,.72,.55,.05,.08);paw(cloth,C.cream,Math.sign(x)*-.38,0,.06,.45);return cloth}
 const flags=[flag(-3.12,-1.8,C.mint),flag(3.12,-1.8,C.blue)];
 const cloudPositions=[[-4.8,4.2,-5],[4.3,5,-6],[.0,6.2,-8],[-6.0,1.9,-1],[6.0,2,-1]];
 for(const [x,y,z] of cloudPositions){const g=group(scene,x,y,z);ell(g,C.cloud,0,0,0,1.2,.4,.42);ell(g,C.cloud,-.48,.23,0,.51,.47,.46);ell(g,C.cloud,.27,.3,0,.61,.55,.50);ell(g,C.cloud,.8,.06,0,.45,.34,.37)}
 const rail=group(scene,0,0,-2.6);for(let i=-4;i<=4;i++){rounded(rail,C.brown,i*.89,.65,0,.23,1.42,.22,.11);ball(rail,C.gold,i*.89,1.4,0,.16)}
 rounded(rail,C.cream,0,1.06,0,7.5,.17,.22,.07);rounded(rail,C.brown,0,.4,0,7.5,.14,.20,.06);
 const crowd=[];const outfits=[C.mint,C.blue,C.red,C.gold,C.navy];
 for(let i=0;i<10;i++){
  const x=(i-4.5)*.82,g=group(scene,x,.2,-3.0-.24*Math.abs(x));const shirt=outfits[i%5],skin=mat([0xf0c49d,0xd4a47c,0x9d6848][i%3]),hair=mat([0x49352e,0x714a36,0xd49a53][i%3]);
  ell(g,shirt,0,.72,0,.28,.39,.22);ell(g,skin,0,1.22,.02,.27,.29,.25);ell(g,hair,0,1.37,-.06,.28,.18,.25);
  for(const d of [-1,1]){ball(g,C.black,d*.09,1.24,.25,.026);const arm=group(g,d*.25,.93,0);ell(arm,shirt,d*.09,.1,0,.085,.19,.08);ball(arm,skin,d*.12,.28,0,.075);arm.rotation.z=-d*.4;crowd.push({arm,side:d,phase:i*.61})}
 }
 // Signature MONDO machine: kraft-inspired ivory, sage enamel, brass and playful pet emblems.
 const machine=group(scene,0,.28,-.78);machine.scale.setScalar(1.08);
 const brass=mat(0xe6ac49,.25,.76),brassLight=mat(0xffdf95,.23,.57),kraft=mat(0xe5c39a,.72),ivory=mat(0xffe9c8,.44),sage=mat(0x83b6a4,.39),sageDark=mat(0x4e827b,.48),ink=mat(0x493b30,.8),rose=mat(0xe6a4a0,.55);
 const baseShape=new T.Shape();
 baseShape.moveTo(-1.05,-.63);baseShape.quadraticCurveTo(-1.32,-.63,-1.28,-.38);baseShape.lineTo(-.99,.52);baseShape.quadraticCurveTo(-.96,.67,-.72,.67);baseShape.lineTo(.72,.67);baseShape.quadraticCurveTo(.96,.67,.99,.52);baseShape.lineTo(1.28,-.38);baseShape.quadraticCurveTo(1.32,-.63,1.05,-.63);baseShape.closePath();
 const baseGeo=new T.ExtrudeGeometry(baseShape,{depth:1.18,bevelEnabled:true,bevelSegments:4,bevelSize:.10,bevelThickness:.10,steps:1,curveSegments:16});baseGeo.translate(0,0,-.59);
 mesh(machine,baseGeo,sage,0,.91,0);
 const front=mesh(machine,baseGeo,ivory,0,.91,.66,.79,.92,.055);
 rounded(machine,sageDark,0,.26,.02,2.52,.22,1.64,.17);
 rounded(machine,brass,0,.34,.05,2.56,.065,1.67,.13);
 for(const x of [-.91,.91])for(const z of [-.48,.48])ell(machine,brass,x,.14,z,.18,.14,.17);
 function plaque(p,txt,x,y,z,w,h){
 const cn=document.createElement('canvas');cn.width=768;cn.height=256;const g=cn.getContext('2d');
 const grad=g.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#fff0d2');grad.addColorStop(1,'#dfbb85');g.fillStyle=grad;g.beginPath();g.roundRect(9,9,750,238,42);g.fill();g.strokeStyle='#a77539';g.lineWidth=11;g.stroke();g.strokeStyle='#fff1c6';g.lineWidth=5;g.beginPath();g.roundRect(21,21,726,214,34);g.stroke();
 g.fillStyle='#50392b';g.textAlign='center';g.font='900 112px system-ui,sans-serif';g.fillText(txt,384,165);g.strokeStyle='#8a6445';g.lineWidth=6;g.beginPath();g.moveTo(210,196);g.lineTo(558,196);g.stroke();
 const tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false});const pl=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);pl.renderOrder=3;return pl;
 }
 plaque(machine,'MONDO',0,1.37,.79,1.40,.44);
 // Deep arched collection bay, raised brass frame and actual tray.
 function arch(w,h){const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(-w/2,0);s.quadraticCurveTo(-w/2,h/2,0,h/2);s.quadraticCurveTo(w/2,h/2,w/2,0);s.lineTo(w/2,-h/2);s.closePath();return s}
 function archPart(m,w,h,z){const g=new T.ExtrudeGeometry(arch(w,h),{depth:.075,bevelEnabled:true,bevelSegments:3,bevelSize:.045,bevelThickness:.045,steps:1,curveSegments:12});return mesh(machine,g,m,0,.55,z)}
 archPart(brass,1.14,.60,.79);archPart(ink,.96,.46,.89);
 rounded(machine,brass,0,.30,1.04,1.20,.13,.52,.09);rounded(machine,kraft,0,.37,1.05,1.04,.045,.36,.06);
 rounded(machine,brassLight,0,.38,1.31,1.17,.13,.12,.06);paw(machine,ink,0,.39,1.39,.18);
 // Brass lever with spinning paw medallion and rounded grip.
 const handle=group(machine,0,.99,.84);const dial=mesh(handle,cyl,brass,0,0,0,.28,.14,.28);dial.rotation.x=Math.PI/2;
 const disk=mesh(handle,cyl,brassLight,0,0,.10,.20,.08,.20);disk.rotation.x=Math.PI/2;
 const lever=group(handle,0,0,.15);lever.rotation.z=.38;rounded(lever,brass,.27,0,0,.55,.095,.10,.045);ball(lever,brassLight,.56,0,0,.115);paw(handle,ink,0,0,.17,.40);
 // Little decorative treat jar and charm recall the real MONDO kraft pouch.
 const jar=group(machine,-1.02,.79,.67);jar.rotation.z=-.10;
 tube(jar,brass,0,-.24,0,.21,.10);tube(jar,brassLight,0,.24,0,.22,.10);tube(jar,mat(0xcbe5db,.12,.06,{transparent:true,opacity:.23,depthWrite:false}),0,0,0,.19,.48);
 const treats=[mat(0xb08755,.8),mat(0x8fa177,.8),mat(0xd4b87e,.8)];
 for(let i=0;i<9;i++){const a=i*2.4;const p=rounded(jar,treats[i%3],Math.cos(a)*.09,-.16+(i%4)*.10,Math.sin(a)*.09,.105,.075,.10,.04);p.rotation.z=a;}
 const charm=group(machine,1.05,1.16,.76);const hoop=ring(charm,brassLight,0,0,0,.105);hoop.scale.z=.65;ell(charm,kraft,0,-.27,0,.20,.22,.13);rounded(charm,kraft,0,-.09,0,.24,.10,.15,.05);paw(charm,ink,0,-.26,.14,.38);
 // The clear globe and its moving capsules are actual Three.js geometry.
 tube(machine,brass,0,1.64,0,1.19,.16);tube(machine,brassLight,0,1.72,0,1.16,.055);
 const capsuleMats=[mat(0xf3c76c,.24,.10),mat(0x80b9da,.24,.10),mat(0x84c3a5,.24,.10),mat(0xeaa7ae,.24,.10),mat(0xc5b0df,.24,.10),mat(0xe7c8a0,.24,.10)];
 const capTop=new T.MeshPhysicalMaterial({color:0xe8f7ff,roughness:.09,clearcoat:1,transparent:true,opacity:.34,depthWrite:false});
 const topGeo=new T.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI/2),bottomGeo=new T.SphereGeometry(1,24,16,0,Math.PI*2,Math.PI/2,Math.PI/2);
 function capsule(p,r,color){const g=group(p);const lid=mesh(g,topGeo,capTop,0,0,0,r,r,r);lid.renderOrder=2;const bottom=mesh(g,bottomGeo,color,0,0,0,r,r,r);const seam=ring(g,brassLight,0,0,0,r*.94);seam.rotation.x=Math.PI/2;seam.scale.z=.42;const badge=paw(g,ink,0,-r*.38,r*.88,r*.53);badge.scale.z*=.55;return {g,bottom,seam,badge}}
 const balls=[];
 for(let i=0;i<11;i++){
 const angle=i*2.39996,rad=i<6?.72:.46,y=i<6?2.03:i<10?2.53:2.99;const cap=capsule(machine,.25,capsuleMats[i%capsuleMats.length]);const home=new T.Vector3(Math.cos(angle)*rad,y,Math.sin(angle)*rad);cap.g.position.copy(home);cap.g.rotation.set(i*.12,i*.43,i*.24);balls.push({...cap,home,phase:angle});
 }
 const globe=ell(machine,new T.MeshPhysicalMaterial({color:0xd9f1ef,roughness:.08,metalness:.03,clearcoat:1,transparent:true,opacity:.17,depthWrite:false}),0,2.54,0,1.25,1.12,1.11);globe.renderOrder=4;
 const lip=ring(machine,brass,0,1.76,0,1.14);lip.rotation.x=Math.PI/2;lip.scale.z=.55;
 // A dog ear and a cat ear make the machine itself a recognizable MONDO character.
 tube(machine,brass,0,3.46,0,.88,.14);ell(machine,ivory,0,3.56,0,.91,.24,.75);
 const dogEar=ell(machine,kraft,-.71,3.65,.06,.28,.49,.17);dogEar.rotation.z=-.60;paw(machine,ivory,-.84,3.60,.22,.36);
 const earShape=new T.Shape();earShape.moveTo(-.27,-.17);earShape.quadraticCurveTo(-.21,.24,.07,.40);earShape.quadraticCurveTo(.22,.46,.25,.22);earShape.lineTo(.30,-.17);earShape.closePath();
 const earGeo=new T.ExtrudeGeometry(earShape,{depth:.13,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,steps:1,curveSegments:12});
 const ear=group(machine,.61,3.63,-.02);ear.rotation.z=-.17;mesh(ear,earGeo,ivory,0,0,0);mesh(ear,earGeo,rose,.015,.015,.12,.65,.65,.24);
 plaque(machine,'MondoPlay',0,3.56,.71,1.40,.35);paw(machine,brassLight,0,3.94,.30,.65);
 const bow=group(machine,.76,3.42,.70);for(const d of [-1,1]){ell(bow,sage,d*.17,0,0,.22,.10,.085).rotation.z=d*.35;rounded(bow,sage,d*.12,-.16,0,.11,.26,.06,.04).rotation.z=d*.35;}ball(bow,brassLight,0,0,.07,.09);
 const glint=ell(machine,C.shine,-.75,2.82,.85,.065,.35,.025);glint.rotation.z=-.45;glint.renderOrder=5;const glint2=ell(machine,C.shine,-.53,3.13,.80,.047,.10,.025);glint2.rotation.z=-.65;glint2.renderOrder=5;
 const out=capsule(scene,.30,capsuleMats[0]);out.g.visible=false;
 const openedTop=mesh(out.g,topGeo,capTop,0,0,0,.30,.30,.30);out.g.children[0].visible=false;
 // Real Three.js scene with illustrated, independent mascot animation frames.
 const atlas=await new T.TextureLoader().loadAsync('https://mondopet.shopping/wp-content/uploads/2026/12/mondoplay-mascots-2d-1024x512.png');
 atlas.colorSpace=T.SRGBColorSpace;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter;atlas.magFilter=T.LinearFilter;
 const frames=Array.from({length:2},(_,row)=>Array.from({length:4},(_,col)=>{const t=atlas.clone();t.repeat.set(.25-.002,.5-.004);t.offset.set(col*.25+.001,(1-row)*.5+.002);t.needsUpdate=true;return t}));
 function pet(team,x,z){
 const dog=team==='dog',root=group(scene,x,.12,z),material=new T.SpriteMaterial({map:frames[dog?0:1][0],transparent:true,depthWrite:false,alphaTest:.02,toneMapped:false}),sprite=new T.Sprite(material);
 sprite.center.set(.5,0);sprite.scale.set(2.02,2.02,1);sprite.renderOrder=6;root.add(sprite);shadow(scene,x,.03,z,.70,.49);
 return {root,sprite,material,frames:frames[dog?0:1],baseX:x,z,dog};
 }
 const dog=pet('dog',-2.05,1.43),cat=pet('cat',2.05,1.43),pets={dog,cat};
 function nameplate(name,color,x){const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(5,5,374,118,40);ctx.fill();ctx.lineWidth=6;ctx.strokeStyle='#fff2d4';ctx.stroke();ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 65px sans-serif';ctx.fillText(name,192,67);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,transparent:true}));sprite.position.set(x,.29,2.1);sprite.scale.set(1.2,.4,1);sprite.renderOrder=10;scene.add(sprite)}
 nameplate('Laiky','#31935f',-2.0);nameplate('Mơ','#397fc5',2.0);
 // Physical shield, star/coin particles and playful impact cloud.
 const shield=group(scene);shield.visible=false;const shieldMat=mat(0x67d7ff,.15,.12,{transparent:true,opacity:.34,depthWrite:false});ell(shield,shieldMat,0,0,0,.88,1.13,.57);const edge=ring(shield,C.gold,0,0,.44,.81);edge.scale.y=1.28;paw(shield,C.gold,0,0,.61,.9);
 const impact=group(scene);impact.visible=false;for(let i=0;i<9;i++){const a=i*2.4;ell(impact,C.cloud,Math.sin(a)*.35,Math.cos(a)*.35,Math.sin(a*2)*.20,.31,.30,.29)}
 const sparkles=[];for(let i=0;i<18;i++){const s=mesh(scene,new T.OctahedronGeometry(.12),i%3===0?C.gold:i%3===1?C.cream:C.blue);s.visible=false;sparkles.push(s)}
 const coins=[];for(let i=0;i<5;i++){const coin=group(scene);const disk=mesh(coin,cyl,C.gold,0,0,0,.18,.055,.18);disk.rotation.x=Math.PI/2;paw(coin,C.cream,0,0,.04,.28);coin.visible=false;coins.push(coin)}
 // The renderer is a presentation observer only. No API requests, writes or random prize generation.
 let action={kind:'idle',start:performance.now(),duration:1,team:'dog',blocked:false},phase={kind:'idle',start:0,duration:1,type:'points'},alive=true,raf=0,last=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const palette={points:0,extra_spin:1,shield:2,voucher:3,steal:4,attack:5,gift:0};
 function event(e){const d=e.detail||{};if(d.phase){phase={kind:d.phase,start:performance.now(),duration:Math.max(1,Number(d.ms)||500),type:d.type||'points'};out.bottom.material=capsuleMats[palette[phase.type]??0];return}action={kind:d.kind||'idle',start:performance.now(),duration:Math.max(1,Number(d.ms)||1100),team:d.team==='cat'?'cat':'dog',blocked:!!d.blocked}}
 document.addEventListener('mp2:3d',event);
 function resize(){
  const w=mount.clientWidth||host.clientWidth||320,h=mount.clientHeight||450;
  renderer.setSize(w,h,false);const ratio=w/h,view=Math.max(5.5,6.65/ratio);
  camera.left=-view*ratio/2;camera.right=view*ratio/2;camera.top=view/2;camera.bottom=-view/2;camera.updateProjectionMatrix();
 }
 function pose(p,t,progress,kind,actor,target,blocked){
 const wave=reduced?0:Math.sin(t*3.2+(p.dog?0:1.7)),beat=reduced?0:Math.sin(Math.PI*progress),dir=p.dog?1:-1;
 p.root.position.set(p.baseX,.12+wave*.018,p.z);p.sprite.scale.set(2.02*(1+wave*.007),2.02*(1+wave*.014),1);p.material.rotation=0;
 let frame=0;
 if(['attack','steal','combo'].includes(kind)){
 if(p===actor){frame=blocked&&progress>.35?3:2;p.root.position.x+=dir*beat*(blocked&&progress>.35?-.65:.84);p.root.position.y+=beat*.18;p.material.rotation=-dir*beat*.10;}
 if(p===target){frame=blocked?1:(progress>.25?3:0);p.root.position.x-=dir*beat*.24;p.material.rotation=blocked?0:dir*Math.sin(progress*20)*beat*.14;}
 }else if(['shield','gift','energy','points'].includes(kind)&&p===actor){frame=1;p.root.position.y+=beat*.24;p.material.rotation=dir*beat*.035;}
 if(p.material.map!==p.frames[frame]){p.material.map=p.frames[frame];p.material.needsUpdate=true;}
 }
 function render(now){
  const t=now/1000,ap=Math.min(1,Math.max(0,(now-action.start)/action.duration)),pp=Math.min(1,Math.max(0,(now-phase.start)/phase.duration)),kind=ap>=1?'idle':action.kind;
  const actor=pets[action.team],target=pets[action.team==='dog'?'cat':'dog'];
  pose(dog,t,ap,kind,actor,target,action.blocked);pose(cat,t,ap,kind,actor,target,action.blocked);
  const mix=phase.kind==='mix'&&pp<1,drop=phase.kind==='drop'&&pp<1,opening=phase.kind==='open'&&pp<1;
  machine.rotation.z=mix?Math.sin(t*32)*.018:Math.sin(t*1.4)*.003;handle.rotation.z=mix?-pp*Math.PI*2:0;
  for(const b of balls){b.g.position.copy(b.home);if(mix){b.g.position.x=b.home.x*Math.cos(pp*8)-b.home.z*Math.sin(pp*8);b.g.position.z=b.home.x*Math.sin(pp*8)+b.home.z*Math.cos(pp*8);b.g.position.y+=Math.abs(Math.sin(t*13+b.phase))*.22;b.g.rotation.z=t*3+b.phase}else b.g.position.y+=Math.sin(t*1.6+b.phase)*.016}
  out.g.visible=drop||opening;out.g.position.set(0,drop?1.00-.32*pp+Math.sin(pp*Math.PI)*.18:.68,drop?.40+.62*pp:1.02);out.g.rotation.z=drop?pp*2*Math.PI:0;
  openedTop.position.set(opening?-pp*.7:0,opening?pp*.72:0,0);openedTop.rotation.z=opening?-pp*1.2:0;out.bottom.position.x=opening?pp*.45:0;out.bottom.rotation.z=opening?pp*.6:0;out.badge.position.x=opening?pp*.45:0;out.badge.rotation.z=opening?pp*.6:0;out.seam.position.x=opening?pp*.45:0;
  shield.visible=(kind==='shield'||action.blocked&&['attack','steal','combo'].includes(kind))&&ap<1;if(shield.visible){const q=action.blocked?target:actor;shield.position.set(q.root.position.x,1.15,q.z+.42);shield.scale.setScalar(.85+.12*Math.sin(t*8))}
  impact.visible=['attack','combo'].includes(kind)&&!action.blocked&&ap>.28&&ap<.85;if(impact.visible){impact.position.set(kind==='combo'?0:target.root.position.x-.2*Math.sign(target.baseX),.91,1.65);impact.rotation.y=t*3;impact.scale.setScalar(.6+Math.sin(ap*Math.PI)*.72)}
  const celebrate=kind==='gift'||kind==='energy'||kind==='points'||kind==='combo'||kind==='shield';
  for(let i=0;i<sparkles.length;i++){const s=sparkles[i],a=i*2.4;s.visible=(celebrate||opening)&&ap<1||opening;if(s.visible){const q=opening?0:actor.root.position.x;s.position.set(q+Math.cos(a)*(opening?.65:1.1)*Math.sin((opening?pp:ap)*Math.PI),.6+(opening?pp:ap)*2.6+Math.sin(a)*.45,1.8+Math.sin(a)*.4);s.rotation.set(t*3,t*4+a,t*2);s.scale.setScalar(.7+Math.sin(t*7+a)*.3)}}
  for(let i=0;i<coins.length;i++){const c=coins[i],p=Math.max(0,Math.min(1,ap*1.4-i*.08));c.visible=kind==='steal'&&!action.blocked&&ap<.95;c.position.set(T.MathUtils.lerp(target.baseX,actor.baseX,p),1.1+Math.sin(p*Math.PI)*1.4+i*.07,2.0+i*.045);c.rotation.y=t*6+i}
  for(const c of crowd)c.arm.rotation.z=-c.side*(.4+Math.sin(t*(kind==='idle'?3:7)+c.phase)*.32);for(let i=0;i<flags.length;i++)flags[i].rotation.y=reduced?0:Math.sin(t*2+i)*.15;
  const shake=!reduced&&['attack','combo'].includes(kind)&&ap>.3&&ap<.65?Math.sin(t*42)*.060:0;camera.position.set(shake,4.25,13);camera.lookAt(0,1.94,.15);renderer.render(scene,camera);
 }
 function loop(now){if(!alive)return;raf=requestAnimationFrame(loop);if(document.hidden||now-last<(reduced?85:32))return;last=now;try{render(now)}catch(e){fallback()}}
 const ro=new ResizeObserver(resize);ro.observe(mount);
 function fallback(){if(!alive)return;alive=false;cancelAnimationFrame(raf);ro.disconnect();document.removeEventListener('mp2:3d',event);document.documentElement.classList.remove('mp2-webgl');mount.remove();delete host.dataset.renderer;try{env.dispose();renderer.dispose()}catch(e){}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
 window.addEventListener('pagehide',e=>{if(!e.persisted)fallback()},{once:true});
 // Reveal only after successful first render; failed imports and WebGL keep the prior playable UI.
 document.documentElement.classList.add('mp2-webgl');resize();try{render(performance.now())}catch(e){fallback();return}
 host.dataset.renderer='three-sprite';raf=requestAnimationFrame(loop);
}
