/* MondoPlay 3D arena — procedural meshes, no reward authority.
   Pinned renderer; UI remains available on unsupported devices. */
const host=document.querySelector('#mp2-gacha-stage');
if(host)boot().catch(()=>{document.documentElement.classList.remove('mp2-webgl');host.querySelector('.mp2-3d-host')?.remove()});
async function boot(){
 const T=await import('./vendor/three-r170.min.js');
 const scene=new T.Scene();scene.background=new T.Color(0x95dafa);scene.fog=new T.Fog(0x95dafa,15,32);
 const camera=new T.OrthographicCamera(-4,4,4,-4,.1,60);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power',alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Sân chơi Gacha 3D Laiky và Mơ');canvas.setAttribute('role','img');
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
 // The Gacha has solid geometry, a transparent globe, independently moving capsules, handle and opening.
 const machine=group(scene,0,.28,-.78);machine.scale.setScalar(1.08);
 tube(machine,C.blue,0,.18,0,1.32,.35);tube(machine,C.cream,0,.37,0,1.22,.15);
 rounded(machine,C.mint,0,1.0,0,2.36,1.36,1.65,.40);rounded(machine,C.cream,0,.98,.77,2.21,1.25,.15,.32);rounded(machine,C.mint,0,.98,.88,2.02,1.08,.11,.28);for(const d of [-1,1]){ell(machine,C.blue,d*1.18,1.06,0,.19,.46,.51);paw(machine,C.gold,d*1.05,1.09,.88,.31)}
 rounded(machine,C.blue,0,.51,.73,1.35,.63,.34,.23);
 rounded(machine,C.gold,0,.50,.95,1.08,.57,.18,.18);
 rounded(machine,C.black,0,.50,1.07,.90,.43,.07,.14);
 tube(machine,C.cream,0,1.61,0,1.14,.22);
 const capsuleMats=[mat(0xfbc95d,.37),mat(0x6ec8f6,.37),mat(0x78cfb0,.37),mat(0xf29eb9,.37),mat(0xbca2eb,.37),mat(0xf49371,.37)];
 const capTop=mat(0xe6f8ff,.14,0,{transparent:true,opacity:.47,depthWrite:false});
 const topGeo=new T.SphereGeometry(1,22,14,0,Math.PI*2,0,Math.PI/2),bottomGeo=new T.SphereGeometry(1,22,14,0,Math.PI*2,Math.PI/2,Math.PI/2);
 function capsule(p,r,color){const g=group(p);mesh(g,topGeo,capTop,0,0,0,r,r,r);const bottom=mesh(g,bottomGeo,color,0,0,0,r,r,r);const seam=ring(g,C.cream,0,0,0,r*.94);seam.rotation.x=Math.PI/2;return {g,bottom,seam}}
 const balls=[];
 for(let i=0;i<13;i++){
  const angle=i*2.39996,rad=i<7?.71:.45,y=i<7?2.06:2.62;const cap=capsule(machine,.24,capsuleMats[i%capsuleMats.length]);const home=new T.Vector3(Math.cos(angle)*rad,y,Math.sin(angle)*rad);cap.g.position.copy(home);cap.g.rotation.set(i*.21,i*.43,i*.29);balls.push({...cap,home,phase:angle});
 }
 const globe=ell(machine,new T.MeshPhysicalMaterial({color:0xbfeaff,roughness:.10,metalness:.08,clearcoat:1,transparent:true,opacity:.20,depthWrite:false}),0,2.52,0,1.21,1.12,1.08);globe.renderOrder=4;const lip=ring(machine,C.gold,0,1.72,0,1.11);lip.rotation.x=Math.PI/2;lip.scale.z=.65;
 const rim=tube(machine,C.gold,0,1.63,0,1.15,.10);tube(machine,C.cream,0,3.46,0,.69,.18);
 ell(machine,C.mint,0,3.58,0,.81,.19,.71);
 ell(machine,C.cream,-.56,3.76,-.04,.26,.37,.22).rotation.z=.38;
 ell(machine,C.cream,.56,3.76,-.04,.26,.37,.22).rotation.z=-.38;
 paw(machine,C.gold,0,3.66,.70,.75);ell(machine,C.cream,0,3.49,.63,.48,.18,.14);for(const d of [-1,1]){ell(machine,C.black,d*.17,3.53,.76,.044,.05,.025);ell(machine,C.pink,d*.29,3.47,.75,.055,.029,.015)}ell(machine,C.black,0,3.45,.77,.075,.035,.023);
 const glint=ell(machine,C.shine,-.71,2.82,.81,.075,.35,.025);glint.rotation.z=-.45;glint.renderOrder=5;const glint2=ell(machine,C.shine,-.50,3.12,.78,.045,.105,.02);glint2.rotation.z=-.65;glint2.renderOrder=5;
 const handle=group(machine,0,1.19,.91);const dial=mesh(handle,cyl,C.gold,0,0,0,.34,.14,.34);dial.rotation.x=Math.PI/2;
 rounded(handle,C.cream,0,0,.11,.55,.15,.12,.06).rotation.z=.45;paw(handle,C.gold,0,0,.21,.34);
 for(const x of [-.92,.92])paw(machine,C.gold,x,.98,.86,.40);
 const out=capsule(scene,.36,capsuleMats[0]);out.g.visible=false;
 const openedTop=mesh(out.g,topGeo,capTop,0,0,0,.36,.36,.36); // replace fixed shell with independent moving lid
 out.g.children[0].visible=false;
 // Articulated character groups: dog fluffy cheeks, upright ears and plume tail; cat golden shaded fur, round face.
 const scarfBlue=mat(0x3768a9,.82),bowPink=mat(0xbf5376,.78),furCream=mat(0xfff8eb,.93),furWarm=mat(0xeae1d3,.95);
 const tuftGeo=new T.SphereGeometry(1,7,5);const tuftPos=tuftGeo.attributes.position;
 for(let i=0;i<tuftPos.count;i++){const y=tuftPos.getY(i);const taper=.85-.3*y;tuftPos.setXYZ(i,tuftPos.getX(i)*taper,y,tuftPos.getZ(i)*taper)}tuftGeo.computeVertexNormals();
 function coat(parent,center,radii,count,material,seed,exclude){
  const matrices=[],dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
  for(let i=0;i<count;i++){
   const ny=1-2*(i+.5)/count,rad=Math.sqrt(1-ny*ny),a=i*2.399963+seed,n=new T.Vector3(Math.cos(a)*rad,ny,Math.sin(a)*rad);
   if(exclude&&exclude(n))continue;
   const normal=new T.Vector3(n.x/radii[0],n.y/radii[1],n.z/radii[2]).normalize();
   const size=.78+.25*Math.sin(i*17.31+seed);dummy.position.set(center[0]+n.x*radii[0]*.99,center[1]+n.y*radii[1]*.99,center[2]+n.z*radii[2]*.99);
   dummy.quaternion.setFromUnitVectors(up,normal.clone().add(new T.Vector3(0,-.43,-.08)).normalize());
   dummy.scale.set(.055*size,.116*size,.040*size);dummy.updateMatrix();matrices.push(dummy.matrix.clone());
  }
  const fur=new T.InstancedMesh(tuftGeo,material,matrices.length);matrices.forEach((m,i)=>fur.setMatrixAt(i,m));fur.instanceMatrix.needsUpdate=true;fur.castShadow=false;fur.receiveShadow=true;parent.add(fur);
 }
 function shadedEll(parent,base,x,y,z,sx,sy,sz){
  const geo=sp.clone(),pos=geo.attributes.position,colors=[],a=new T.Color(0xc58c50),b=new T.Color(0x79512f),l=new T.Color(0xf9e6c8);
  for(let i=0;i<pos.count;i++){const yy=pos.getY(i),zz=pos.getZ(i),xx=pos.getX(i);const shade=Math.max(0,(yy+.15)*.55)*Math.max(.35,1-zz*.55);const col=a.clone().lerp(b,Math.min(.70,shade));col.lerp(l,Math.max(0,Math.min(1,(-yy+.17)*.85+zz*.22)));const stripe=Math.max(0,Math.cos(xx*17+yy*3+zz*2)-.82)*.8;col.lerp(b,stripe*Math.max(0,yy+.3));colors.push(col.r,col.g,col.b)}
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return mesh(parent,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),x,y,z,sx,sy,sz)
 }
 function pet(team,x,z){
  const dog=team==='dog',root=group(scene,x,.12,z),body=group(root),fur=dog?C.white:C.cat,light=dog?C.white:C.catLight;
  const baseX=x;shadow(scene,x,.03,z,.70,.49);
  if(dog){ell(body,fur,0,.62,0,.63,.60,.57);coat(body,[0,.62,0],[.63,.60,.57],470,furCream,2,n=>n.z>.64&&n.y>.1)}else shadedEll(body,fur,0,.58,0,.70,.58,.65);ell(body,light,0,.54,.40,.43,.38,.24);
  const tail=group(body,dog?-.43:.43,.55,-.25);
  if(dog){for(let i=0;i<6;i++){const x=-.15*i,y=.17*i;ell(tail,C.white,x,y,.03,.24-i*.014,.28,.23);coat(tail,[x,y,.03],[.23-i*.014,.27,.22],50,furCream,i,n=>n.x>.7)}tail.rotation.z=-.23}
  else{line(tail,C.cat,[[0,0,0],[.45,.10,0],[.69,.48,-.03],[.60,.97,0]],.165);for(let i=0;i<5;i++){const u=i/5;ell(tail,i%2?C.cat:C.stripe,.55+.11*Math.sin(u*3),.22+u*.73,0,.167,.11,.168)}ball(tail,C.stripe,.60,.97,0,.166)}
  const feet=[];for(const d of [-1,1]){const foot=group(body,d*.33,.18,.30);ell(foot,fur,0,0,0,.28,.19,.32);ell(foot,light,0,-.02,.21,.24,.12,.13);feet.push(foot)}
  const arms=[];for(const d of [-1,1]){const arm=group(body,d*.48,.84,.10);ell(arm,fur,d*.13,-.20,0,.21,.34,.22);ell(arm,light,d*.17,-.39,.07,.22,.21,.22);paw(arm,C.pink,d*.17,-.36,.235,.35);arms.push(arm)}
  const head=group(body,0,1.12,.20);if(dog){ell(head,fur,0,.29,0,.69,.56,.60);coat(head,[0,.29,0],[.69,.56,.60],540,furCream,7,n=>n.z>.50&&n.y<.72&&Math.abs(n.x)<.77)}else shadedEll(head,fur,0,.24,0,.77,.54,.61);
  if(dog){for(const d of [-1,1]){ell(head,C.white,d*.48,.24,.11,.29,.32,.35);ell(head,C.white,d*.59,.03,.02,.22,.35,.27);for(let i=0;i<3;i++){ell(head,C.white,d*(.34+.07*i),-.09-i*.05,.18,.20,.21,.23)}}ell(head,C.white,0,-.13,.1,.51,.31,.40)}
  for(const d of [-1,1]){
   const ear=group(head,d*.43,.64,-.04);
   const earShape=new T.Shape();earShape.moveTo(-.23,0);earShape.quadraticCurveTo(-.18,.25,-.06,.45);earShape.quadraticCurveTo(0,.57,.075,.45);earShape.quadraticCurveTo(.23,.20,.24,0);earShape.quadraticCurveTo(0,-.07,-.23,0);
   const eg=new T.ExtrudeGeometry(earShape,{depth:.13,bevelEnabled:true,bevelSize:.045,bevelThickness:.055,bevelSegments:3,steps:1,curveSegments:10});mesh(ear,eg,fur,0,0,-.07);
   const inside=mesh(ear,eg,dog?C.furShadow:C.pink,0,.035,.045,.65,.66,.32);ear.rotation.z=-d*(dog?.23:.38);
  }
  if(!dog){for(const d of [-1,0,1]){const st=ell(head,C.stripe,d*.20,.70,.30,.055,.12,.08);st.rotation.z=-d*.28}for(const d of [-1,1]){ell(head,C.catLight,d*.35,.05,.43,.28,.24,.16);for(let i=0;i<3;i++)line(head,C.stripe,[[d*.35,.10-i*.06,.57],[d*.55,.12-i*.08,.53],[d*.70,.13-i*.1,.42]],.012)}}
  const eyes=[],brows=[];for(const d of [-1,1]){
   const eye=group(head,d*.28,.32,.53);ell(eye,C.black,0,0,0,.132,dog?.108:.104,.070);ell(eye,C.white,0,.005,.046,.108,.083,.030);ell(eye,dog?C.eye:mat(0xb48b2b,.29),0,-.012,.076,.082,.083,.023);ell(eye,C.black,0,-.014,.094,.049,.068,.017);ball(eye,C.white,-.028,.036,.11,.025);eyes.push(eye);
   ell(head,C.pink,d*.46,.12,.49,.084,.035,.014);const brow=group(head,d*.28,.47,.55);line(brow,dog?C.furShadow:C.stripe,[[-.095,0,0],[0,.033,.012],[.095,0,0]],dog?.027:.033);brows.push(brow);
  }
  ell(head,light,-.14,.05,.54,.25,.17,.19);ell(head,light,.14,.05,.54,.25,.17,.19);ell(head,dog?C.black:mat(0x9a5550,.53),0,.125,.724,.105,.065,.065);if(!dog){for(const d of [-1,1])for(let i=0;i<3;i++)line(head,furCream,[[d*.21,.04-i*.055,.70],[d*.49,.02-i*.07,.67],[d*.77,.06-i*.09,.52]],.008)}
  const mouth=group(head,0,-.075,.63);ell(mouth,C.black,0,0,0,dog?.19:.115,dog?.115:.045,.066);ell(mouth,C.pink,0,-.05,.055,.11,.075,.035);mouth.children[1].visible=dog;
  const neck=ring(body,dog?scarfBlue:bowPink,0,.94,0,.43);neck.rotation.x=Math.PI/2;
  if(dog){const shape=new T.Shape();shape.moveTo(-.40,.20);shape.quadraticCurveTo(0,.07,.40,.20);shape.lineTo(.04,-.32);shape.quadraticCurveTo(0,-.36,-.04,-.32);shape.closePath();mesh(body,new T.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2}),scarfBlue,0,.78,.50);paw(body,C.cream,0,.70,.56,.33);ell(body,scarfBlue,-.47,.94,.04,.24,.08,.16).rotation.z=.32}
  else{for(const d of [-1,1]){const bow=ell(body,bowPink,d*.22,.85,.57,.25,.14,.12);bow.rotation.z=d*.28}ell(body,bowPink,0,.85,.69,.10,.11,.09);ell(body,C.gold,0,.64,.61,.115,.13,.075);line(body,C.black,[[-.055,.60,.674],[.055,.60,.674]],.01)}
  root.scale.setScalar(1.10);return {root,head,body,arms,eyes,brows,tail,mouth,feet,baseX,z,dog};
 }
 const dog=pet('dog',-2.0,1.43),cat=pet('cat',2.0,1.43),pets={dog,cat};
 // Imported art is optional until both approved production assets exist.
 const models=window.MP2_SCREEN?.models||{};
 const imported={};
 if(models.dog&&models.cat){
  import('./mascot-models.mjs').then(async ({loadMascot})=>{
   const loaded=await Promise.allSettled(['dog','cat'].map(team=>loadMascot(T,models[team],pets[team])));
   if(loaded.every(r=>r.status==='fulfilled')){imported.dog=loaded[0].value;imported.cat=loaded[1].value;for(const team of ['dog','cat']){imported[team].wrapper.visible=true;pets[team].body.visible=false}host.dataset.mascots='glb'}
   else{loaded.forEach((r,i)=>{if(r.status==='fulfilled'){r.value.wrapper.removeFromParent();pets[i===0?'dog':'cat'].body.visible=true}})}
  }).catch(()=>{});
 }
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
  const wave=reduced?0:Math.sin(t*3.2+(p.dog?0:1.7));const beat=Math.sin(Math.PI*progress);
  p.root.position.set(p.baseX,.12+wave*.025,p.z);p.root.rotation.set(0,p.dog?.10:-.10,0);p.body.scale.set(1,1+wave*.014,1);p.head.rotation.set(wave*.025,wave*.07,wave*.025);p.tail.rotation.y=wave*.18;p.arms[0].rotation.set(0,0,-.09);p.arms[1].rotation.set(0,0,.09);p.mouth.scale.setScalar(1+wave*.07);
  const blink=(t+(p.dog?0:1.8))%4.4;for(const eye of p.eyes)eye.scale.y=blink<.11?.12:p.dog?.92:.70;p.brows.forEach((b,i)=>b.rotation.z=p.dog?0:(i===0?-.20:.20));p.mouth.children[1].visible=p.dog;
  if(kind==='attack'||kind==='steal'||kind==='combo'){
   const anticipation=Math.sin(Math.PI*Math.min(1,progress/.23));
   if(actor===p){p.root.position.x+=Math.sign(p.baseX)*anticipation*.19;p.body.scale.y-=anticipation*.075;p.brows.forEach((b,i)=>b.rotation.z=i===0?-.36:.36);for(const eye of p.eyes)eye.scale.y=.65}
   if(target===p&&!blocked&&progress>.35){const wobble=Math.sin((progress-.35)*Math.PI*12)*(1-progress);p.head.rotation.z+=wobble*.25;p.root.rotation.z+=wobble*.22;p.mouth.scale.set(1.3,2.7,1);for(const eye of p.eyes)eye.scale.y=1.4;p.brows.forEach((b,i)=>b.rotation.z=i===0?.40:-.40)}
   if(blocked&&actor===p&&progress>.30){p.root.position.x+=Math.sign(p.baseX)*Math.sin((progress-.30)/.70*Math.PI)*1.05;p.root.rotation.z=Math.sign(p.baseX)*Math.sin(progress*10)*.32;for(const eye of p.eyes)eye.scale.y=1.45}
   if(blocked&&target===p){p.arms[p.dog?1:0].rotation.x=-.9*beat;for(const eye of p.eyes)eye.scale.y=.15;p.mouth.scale.set(1.35,1.5,1);p.mouth.children[1].visible=true}

   if(actor===p){p.root.position.x+=-Math.sign(p.baseX)*beat*(kind==='combo'?1.36:.98);p.root.position.y+=beat*(kind==='attack'?.32:.12);p.root.rotation.y=-Math.sign(p.baseX)*beat*.8;p.arms[p.dog?1:0].rotation.x=-beat*1.8;p.head.rotation.z=beat*-.15*Math.sign(p.baseX)}
   if(target===p){p.root.position.x+=Math.sign(p.baseX)*beat*(blocked?.04:.35);p.root.rotation.z=beat*.13*Math.sign(p.baseX);p.head.rotation.y=Math.sin(progress*25)*beat*.25;p.mouth.scale.y=1.5}
  }
  if(kind==='shield'||kind==='gift'||kind==='energy'||kind==='points'){if(actor===p){p.root.position.y+=beat*.27;p.arms[0].rotation.z=-beat*1.25;p.arms[1].rotation.z=beat*1.25;p.mouth.scale.setScalar(1.2);for(const eye of p.eyes)eye.scale.y=.19;p.mouth.children[1].visible=true}else if(kind==='shield'){p.brows.forEach((b,i)=>b.rotation.z=i===0?-.52:.52);p.head.rotation.z=beat*.15*Math.sign(p.baseX);p.arms[0].rotation.x=-.4*beat;p.arms[1].rotation.x=-.4*beat}}
 }
 let lastModelFrame=0;
 function render(now){
  const t=now/1000,ap=Math.min(1,Math.max(0,(now-action.start)/action.duration)),pp=Math.min(1,Math.max(0,(now-phase.start)/phase.duration)),kind=ap>=1?'idle':action.kind;
  const actor=pets[action.team],target=pets[action.team==='dog'?'cat':'dog'];
  pose(dog,t,ap,kind,actor,target,action.blocked);pose(cat,t,ap,kind,actor,target,action.blocked);
  const modelDt=Math.min(.1,Math.max(0,(now-(lastModelFrame||now))/1000));lastModelFrame=now;
  for(const team of ['dog','cat'])if(imported[team]){const pet=pets[team];const k=kind==='idle'?'idle':pet===actor?(action.blocked?'blocked':kind):action.blocked?'shield':['attack','steal','combo'].includes(kind)?'hit':'idle';imported[team].play(k);imported[team].mixer.update(modelDt)}
  const mix=phase.kind==='mix'&&pp<1,drop=phase.kind==='drop'&&pp<1,opening=phase.kind==='open'&&pp<1;
  machine.rotation.z=mix?Math.sin(t*32)*.018:Math.sin(t*1.4)*.003;handle.rotation.z=mix?-pp*Math.PI*2:0;
  for(const b of balls){b.g.position.copy(b.home);if(mix){b.g.position.x=b.home.x*Math.cos(pp*8)-b.home.z*Math.sin(pp*8);b.g.position.z=b.home.x*Math.sin(pp*8)+b.home.z*Math.cos(pp*8);b.g.position.y+=Math.abs(Math.sin(t*13+b.phase))*.34;b.g.rotation.z=t*3+b.phase}else b.g.position.y+=Math.sin(t*1.6+b.phase)*.016}
  out.g.visible=drop||opening;out.g.position.set(0,drop?.79-.48*pp+Math.sin(pp*Math.PI)*.20:.31,drop?.23+1.86*pp:2.09);out.g.rotation.z=drop?pp*5:0;
  openedTop.position.set(opening?-pp*.7:0,opening?pp*.72:0,0);openedTop.rotation.z=opening?-pp*1.2:0;out.bottom.position.x=opening?pp*.45:0;out.bottom.rotation.z=opening?pp*.6:0;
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
 host.dataset.renderer='webgl';raf=requestAnimationFrame(loop);
}
