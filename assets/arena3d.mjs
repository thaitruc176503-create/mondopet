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
 // Original layered 2D game art. No cropped photos or procedural 3D machine.
 // Three.js composites the illustrated machine with the existing mascot sprites and arena.
 const machine=group(scene,0,.25,-.60);
 const W=3.45,H=4.23,AW=520,AH=640,scale=1.5;
 function layer(){const cn=document.createElement('canvas');cn.width=AW*scale;cn.height=AH*scale;const g=cn.getContext('2d');g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';return {cn,g}}
 const back=layer(),front=layer(),artLayer=layer(),g=artLayer.g;
 const outline='#493a47',goldEdge='#925429',sageEdge='#26594e';
 function path(g,d,fill,stroke=outline,width=4){const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke&&width){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}return p}
 function linear(g,x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([x,v])=>gr.addColorStop(x,v));return gr}
 function radial(g,x,y,r,stops){const gr=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([x,v])=>gr.addColorStop(x,v));return gr}
 function oval(g,x,y,rx,ry,fill,stroke=null,w=3){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
 function rr(g,x,y,w,h,r,fill,stroke=null,lw=4){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
 function paw2(g,x,y,s,color){g.save();g.translate(x,y);g.scale(s,s);path(g,'M-17 7 Q-17 -1 -8 -8 Q0 -17 8 -8 Q17 -1 17 7 Q16 17 7 14 Q0 11 -7 14 Q-16 17 -17 7Z',color,null);for(const [a,b,rx,ry] of [[-18,-9,5,7],[-7,-17,5,8],[7,-17,5,8],[18,-9,5,7]])oval(g,a,b,rx,ry,color);g.restore()}
 const globeD='M260 140 C151 140 90 185 81 265 C70 330 109 385 155 407 Q260 437 365 407 C411 385 450 330 439 265 C430 185 369 140 260 140Z';
 function gold(g,y0,y1){return linear(g,0,y0,0,y1,[[0,'#fff5c7'],[.27,'#ffd676'],[.54,'#eda342'],[.8,'#bf7432'],[1,'#f2b34f']])}
 function paintBack(g){
 oval(g,260,607,211,21,'#263b4729');
 // Sculpted arcade cabinet: a rich teal outer shell and ivory center panel.
 path(g,'M149 382 Q125 397 113 439 L72 562 Q60 604 107 608 H413 Q460 604 448 562 L407 439 Q395 397 371 382Z',linear(g,75,400,448,600,[[0,'#a3dfc1'],[.32,'#6bb99d'],[.62,'#438c7b'],[1,'#28645e']]),sageEdge,5);
 path(g,'M159 394 Q140 420 126 475 L105 555 Q100 576 124 578 H396 Q420 576 415 555 L394 475 Q380 420 361 394Z',linear(g,132,405,402,584,[[0,'#fff1cd'],[.48,'#f8dbab'],[1,'#d5a36e']]),'#8c6a55',3);
 path(g,'M105 561 Q260 581 415 561 L421 586 Q420 596 402 598 H118 Q100 596 99 586Z','#4c9c83',sageEdge,3);
 path(g,'M76 573 Q90 587 124 588 H396 Q430 587 444 573 L448 594 Q450 613 425 616 H95 Q70 613 72 594Z',gold(g,573,618),goldEdge,4);
 path(g,'M86 592 Q260 607 434 592',null,'#ffecae',3);
 // The globe is an intentionally empty painted chamber. Every ball is animated.
 path(g,globeD,radial(g,206,188,277,[[0,'#e8fcff'],[.36,'#b4e4f4'],[.70,'#86b6d2'],[1,'#527b9d']]),'#456d89',5);
 oval(g,260,376,141,29,'#3c698b30');
 path(g,'M103 291 C104 226 151 185 218 171',null,'#e7faff',5);
 // Hinged decorative top: left floppy dog ear, right cat ear.
 path(g,'M137 141 Q99 105 109 62 Q119 29 165 47 L211 100Z',linear(g,100,45,208,147,[[0,'#f2c18c'],[.55,'#ce8955'],[1,'#a66446']]),'#764c42',5);
 path(g,'M308 102 Q340 46 394 28 Q417 23 418 51 Q420 95 396 144Z',linear(g,325,38,412,148,[[0,'#fff2d4'],[1,'#d5aa7c']]),outline,5);
 path(g,'M337 98 Q362 61 395 47 Q406 70 389 116Z','#eaa9a8','#bd777b',3);
 path(g,'M135 143 Q140 97 184 78 Q260 48 336 78 Q380 97 385 143 Q260 160 135 143Z',linear(g,142,70,382,152,[[0,'#fff4d7'],[.5,'#f2d4a4'],[1,'#d9a372']]),outline,5);
 path(g,'M153 127 Q260 141 367 127',null,'#fff9e9',4);
 // Top medallion is small and clean, leaving the MONDO title legible.
 oval(g,260,64,31,29,gold(g,35,95),goldEdge,4);paw2(g,260,65,.82,'#95592b');
 g.save();g.fillStyle='#4c3936';g.textAlign='center';g.textBaseline='middle';g.font='900 46px system-ui,sans-serif';g.fillText('MONDO',260,111);g.restore();
 path(g,'M125 142 Q260 160 395 142 L399 157 Q260 178 121 157Z',gold(g,140,177),goldEdge,4);
 path(g,'M137 147 Q260 164 383 147',null,'#fff2b1',3);
 // Reward opening with real hollow, dark well and a raised catch tray.
 path(g,'M182 579 V537 Q182 474 260 474 Q338 474 338 537 V579Z',gold(g,470,590),goldEdge,4);
 path(g,'M197 576 V539 Q197 489 260 489 Q323 489 323 539 V576Z',radial(g,260,568,100,[[0,'#a16a40'],[.55,'#63433e'],[1,'#382e3d']]),outline,3);
 oval(g,260,569,52,12,'#e5aa5655');
 // Small pet-themed embossed decorations.
 paw2(g,145,491,.78,'#ad835f');paw2(g,375,491,.78,'#ad835f');
 for(const x of [131,389]){oval(g,x,531,6,6,'#ffe7ab','#ac7746',2);}
 }
 paintBack(back.g);
 function paintFront(g){
 // Transparent highlights deliberately sit above the moving capsule sprites.
 g.save();g.clip(new Path2D(globeD));path(g,'M105 263 C114 221 145 194 175 181 L197 193 C158 211 134 240 125 277 Q114 289 105 263Z','#ffffff96',null);path(g,'M144 304 Q132 331 149 350',null,'#ffffff70',7);path(g,'M385 198 Q430 233 430 278',null,'#eefbff76',4);g.restore();
 path(g,globeD,null,'#477a95',4);
 path(g,'M128 389 Q260 419 392 389 L391 410 Q260 443 129 410Z',gold(g,389,438),goldEdge,4);
 path(g,'M142 398 Q260 425 378 398',null,'#fff0b0',3);
 // Mount for the rotating crank, painted independently of the handle.
 oval(g,260,444,39,38,'#a96134',goldEdge,4);oval(g,260,441,34,34,gold(g,406,476),goldEdge,3);
 // Tray front lip remains in front of the exiting capsule.
 path(g,'M177 577 Q260 590 343 577 L340 598 Q260 612 180 598Z',gold(g,577,605),goldEdge,4);
 path(g,'M188 583 Q260 593 332 583',null,'#fff4bc',3);
 paw2(g,260,592,.40,'#98632f');
 }
 paintFront(front.g);
 // Transparent toy capsules: clear polycarbonate lid, tinted molded base and snap-fit rim.
 const paletteColors=[['#ffe6a4','#f4b849','#b77a2b'],['#c3edff','#5ab5e6','#326b9d'],['#c8f3d8','#65be9d','#347d70'],['#ffd9e4','#e987ad','#a64d75'],['#e9deff','#ab98e2','#705ca9'],['#ffe0bd','#ed9f70','#b06a45']];
 function capHalf(g,x,y,r,color,upper,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(1,.92);const [light,mid,dark]=color;
 const d=upper?'M '+(-r)+' 0 A '+r+' '+r+' 0 0 1 '+r+' 0 Z':'M '+(-r)+' 0 A '+r+' '+r+' 0 0 0 '+r+' 0 Z';
 if(upper){
 // A folded surprise insert is visible through the clear shell, not the actual server reward.
 g.save();g.clip(new Path2D(d));
 g.save();g.translate(r*.08,-r*.27);g.rotate(-.23);rr(g,-r*.35,-r*.38,r*.70,r*.75,r*.10,'#fff3d9c9','#a6896c80',Math.max(1,r*.04));path(g,'M'+(-r*.23)+' '+(-r*.12)+' L'+r*.23+' '+(-r*.12),null,'#c9ad8380',Math.max(1,r*.035));g.restore();
 const glass=linear(g,-r,-r,r,0,[[0,'#ffffffb8'],[.30,'#e4f8ff32'],[.64,'#c4e7f52a'],[1,'#8bb8d77a']]);
 path(g,d,glass,null);g.restore();
 path(g,d,null,'#537c9d',Math.max(1.5,r*.055));
 path(g,'M '+(-r*.81)+' '+(-r*.25)+' Q '+(-r*.65)+' '+(-r*.78)+' '+(-r*.19)+' '+(-r*.84),null,'#ffffffe8',Math.max(2,r*.10));
 oval(g,r*.04,-r*.81,r*.10,r*.045,'#fffdf8db');
 path(g,'M '+r*.70+' '+(-r*.48)+' Q '+r*.88+' '+(-r*.26)+' '+r*.84+' '+(-r*.08),null,'#c9efff9e',Math.max(1,r*.04));
 }else{
 const gr=linear(g,-r,-r*.05,r*.8,r,[[0,light],[.20,mid],[.63,mid],[1,dark]]);
 path(g,d,gr,dark,Math.max(1.5,r*.06));
 path(g,'M '+(-r*.73)+' '+r*.39+' Q '+(-r*.38)+' '+r*.83+' '+r*.22+' '+r*.81,null,light,Math.max(1.4,r*.05));
 paw2(g,0,r*.47,r*.017,'#fff6dcde');
 }
 // Both halves have their own rim, so they still look finished when separated.
 rr(g,-r,-r*.055,r*2,r*.15,r*.065,upper?'#eaf9ffb8':light,upper?'#759ab4':dark,Math.max(1,r*.035));
 path(g,'M '+(-r*.84)+' '+(-r*.015)+' L '+r*.84+' '+(-r*.015),null,'#ffffffc9',Math.max(1,r*.035));
 g.restore();}
 function capsule2(g,x,y,r,color,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);oval(g,r*.04,r*.11,r*.99,r*.95,'#21496220');g.restore();
 capHalf(g,x,y,r,color,true,angle);capHalf(g,x,y,r,color,false,angle);}
 const homes=[[157,333,37],[226,349,39],[298,347,40],[369,325,35],[191,266,37],[269,276,41],[344,256,37],[254,210,32]];
 const artTex=new T.CanvasTexture(artLayer.cn);artTex.colorSpace=T.SRGBColorSpace;artTex.minFilter=T.LinearFilter;artTex.magFilter=T.LinearFilter;artTex.generateMipmaps=false;
 const plate=mesh(machine,new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:artTex,transparent:true,alphaTest:.02,depthWrite:true,toneMapped:false}),0,H/2,0);plate.castShadow=false;plate.receiveShadow=false;plate.renderOrder=1;
 let paintedKey='';
 function drawMachine(mix,drop,opening,p,type,reduced){
 const key=mix||drop||opening?'moving':'idle';if(key==='idle'&&paintedKey==='idle')return;paintedKey=key;
 g.clearRect(0,0,AW,AH);g.drawImage(back.cn,0,0,AW,AH);
 g.save();g.clip(new Path2D(globeD));
 for(let i=0;i<homes.length;i++){const [hx,hy,r]=homes[i],a=i*2.39996+p*Math.PI*2.15,blend=mix&&!reduced?Math.sin(Math.PI*p):0,x=hx*(1-blend)+(260+Math.cos(a)*126)*blend,y=hy*(1-blend)+(282+Math.sin(a)*77)*blend;capsule2(g,x,y,r,paletteColors[i%6],(i%2?.28:-.22)+blend*a);}
 g.restore();
 // Handle rotates around its own center; the machine's art never changes shape.
 g.save();g.translate(260,441);g.rotate(mix&&!reduced?-p*Math.PI*2:0);rr(g,-10,-10,79,20,9,gold(g,-10,10),goldEdge,3);oval(g,68,0,15,15,radial(g,63,-6,22,[[0,'#d5f2bd'],[.5,'#71b79a'],[1,'#397d68']]),sageEdge,3);g.restore();
 // Collect and open a single capsule in the tray. Keep the tray lip above it.
 const color=paletteColors[({points:0,extra_spin:1,shield:2,voucher:3,steal:4,attack:5,gift:0})[type]??0];
 if(drop){const bounce=Math.sin(Math.PI*p)*26;capsule2(g,260,548-bounce,34,color,p*Math.PI*2);}
 if(opening){const a=reduced?1:p;capHalf(g,260-44*a,548-74*a,34,color,true,-a*.9);capHalf(g,260+37*a,548+15*a,34,color,false,a*.7);}
 g.drawImage(front.cn,0,0,AW,AH);oval(g,260,441,25,25,gold(g,417,466),goldEdge,3);paw2(g,260,441,.70,'#a3632c');artTex.needsUpdate=true;
 }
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
 
 function event(e){const d=e.detail||{};if(d.phase){phase={kind:d.phase,start:performance.now(),duration:Math.max(1,Number(d.ms)||500),type:d.type||'points'};return}action={kind:d.kind||'idle',start:performance.now(),duration:Math.max(1,Number(d.ms)||1100),team:d.team==='cat'?'cat':'dog',blocked:!!d.blocked}}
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
  drawMachine(mix,drop,opening,pp,phase.type,reduced);
  shield.visible=(kind==='shield'||action.blocked&&['attack','steal','combo'].includes(kind))&&ap<1;if(shield.visible){const q=action.blocked?target:actor;shield.position.set(q.root.position.x,1.15,q.z+.42);shield.scale.setScalar(.85+.12*Math.sin(t*8))}
  impact.visible=['attack','combo'].includes(kind)&&!action.blocked&&ap>.28&&ap<.85;if(impact.visible){impact.position.set(kind==='combo'?0:target.root.position.x-.2*Math.sign(target.baseX),.91,1.65);impact.rotation.y=t*3;impact.scale.setScalar(.6+Math.sin(ap*Math.PI)*.72)}
  const celebrate=kind==='gift'||kind==='energy'||kind==='points'||kind==='combo'||kind==='shield';
  for(let i=0;i<sparkles.length;i++){const s=sparkles[i],a=i*2.4;s.visible=(celebrate||opening)&&ap<1||opening;if(s.visible){const q=opening?0:actor.root.position.x;s.position.set(q+Math.cos(a)*(opening?.65:1.1)*Math.sin((opening?pp:ap)*Math.PI),.6+(opening?pp:ap)*2.6+Math.sin(a)*.45,1.8+Math.sin(a)*.4);s.rotation.set(t*3,t*4+a,t*2);s.scale.setScalar(.7+Math.sin(t*7+a)*.3)}}
  for(let i=0;i<coins.length;i++){const c=coins[i],p=Math.max(0,Math.min(1,ap*1.4-i*.08));c.visible=kind==='steal'&&!action.blocked&&ap<.95;c.position.set(T.MathUtils.lerp(target.baseX,actor.baseX,p),1.1+Math.sin(p*Math.PI)*1.4+i*.07,2.0+i*.045);c.rotation.y=t*6+i}
  for(const c of crowd)c.arm.rotation.z=-c.side*(.4+Math.sin(t*(kind==='idle'?3:7)+c.phase)*.32);for(let i=0;i<flags.length;i++)flags[i].rotation.y=reduced?0:Math.sin(t*2+i)*.15;
  const shake=!reduced&&['attack','combo'].includes(kind)&&ap>.3&&ap<.65?Math.sin(t*42)*.060:0;camera.position.set(shake,4.25,13);camera.lookAt(0,1.94,.15);machine.quaternion.copy(camera.quaternion);renderer.render(scene,camera);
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
