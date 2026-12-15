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
 // Original layered 2D game art. No cropped photos or procedural 3D machine.
 // Three.js composites the illustrated machine with the existing mascot sprites and arena.
 const machine=group(scene,0,1.66,-1.25);machine.scale.setScalar(.84);
 const W=3.52,H=4.30,AW=520,AH=640,scale=1.5;
 function layer(){const cn=document.createElement('canvas');cn.width=AW*scale;cn.height=AH*scale;const g=cn.getContext('2d');g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';return {cn,g}}
 const back=layer(),front=layer(),artLayer=layer(),g=artLayer.g;
 const outline='#393e63',goldEdge='#9b674d',sageEdge='#365d70';
 function path(g,d,fill,stroke=outline,width=4){const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke&&width){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}return p}
 function linear(g,x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([x,v])=>gr.addColorStop(x,v));return gr}
 function radial(g,x,y,r,stops){const gr=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([x,v])=>gr.addColorStop(x,v));return gr}
 function oval(g,x,y,rx,ry,fill,stroke=null,w=3){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
 function rr(g,x,y,w,h,r,fill,stroke=null,lw=4){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
 function paw2(g,x,y,s,color){g.save();g.translate(x,y);g.scale(s,s);path(g,'M-17 7 Q-17 -1 -8 -8 Q0 -17 8 -8 Q17 -1 17 7 Q16 17 7 14 Q0 11 -7 14 Q-16 17 -17 7Z',color,null);for(const [a,b,rx,ry] of [[-18,-9,5,7],[-7,-17,5,8],[7,-17,5,8],[18,-9,5,7]])oval(g,a,b,rx,ry,color);g.restore()}
 const globeD='M260 140 C151 140 90 185 81 265 C70 330 109 385 155 407 Q260 437 365 407 C411 385 450 330 439 265 C430 185 369 140 260 140Z';
 function gold(g,y0,y1){return linear(g,0,y0,0,y1,[[0,'#fff6d7'],[.35,'#f9d99a'],[.72,'#dba66b'],[1,'#b97761']])}
 function paintBack(g){
 oval(g,260,607,211,21,'#263b4729');
 // Sculpted arcade cabinet: a rich teal outer shell and ivory center panel.
 path(g,'M149 382 Q125 397 113 439 L72 562 Q60 604 107 608 H413 Q460 604 448 562 L407 439 Q395 397 371 382Z',linear(g,75,400,448,600,[[0,'#d4eee4'],[.30,'#83c4bd'],[.62,'#579baf'],[1,'#465c87']]),sageEdge,5);
 path(g,'M159 394 Q140 420 126 475 L105 555 Q100 576 124 578 H396 Q420 576 415 555 L394 475 Q380 420 361 394Z',linear(g,132,405,402,584,[[0,'#fffaf0'],[.54,'#f4e5dc'],[1,'#d8b8c3']]),'#8c6a55',3);
 path(g,'M105 561 Q260 581 415 561 L421 586 Q420 596 402 598 H118 Q100 596 99 586Z','#668caa',sageEdge,3);
 path(g,'M76 573 Q90 587 124 588 H396 Q430 587 444 573 L448 594 Q450 613 425 616 H95 Q70 613 72 594Z',gold(g,573,618),goldEdge,4);
 path(g,'M86 592 Q260 607 434 592',null,'#ffecae',3);
 // The globe is an intentionally empty painted chamber. Every ball is animated.
 path(g,globeD,radial(g,206,188,277,[[0,'#effdff'],[.36,'#d7e9f9'],[.70,'#a3b6d9'],[1,'#777eaf']]),'#456d89',5);
 oval(g,260,376,141,29,'#3c698b30');
 path(g,'M103 291 C104 226 151 185 218 171',null,'#e7faff',5);
 // Hinged decorative top: left floppy dog ear, right cat ear.
 path(g,'M137 141 Q99 105 109 62 Q119 29 165 47 L211 100Z',linear(g,100,45,208,147,[[0,'#f8e4d1'],[.55,'#d7ac99'],[1,'#ab8291']]),'#764c42',5);
 path(g,'M308 102 Q340 46 394 28 Q417 23 418 51 Q420 95 396 144Z',linear(g,325,38,412,148,[[0,'#fff5e8'],[1,'#d6b9c1']]),outline,5);
 path(g,'M337 98 Q362 61 395 47 Q406 70 389 116Z','#eaa9a8','#bd777b',3);
 path(g,'M135 143 Q140 97 184 78 Q260 48 336 78 Q380 97 385 143 Q260 160 135 143Z',linear(g,142,70,382,152,[[0,'#fff9e9'],[.5,'#f8dcd7'],[1,'#d8a6b4']]),outline,5);
 path(g,'M153 127 Q260 141 367 127',null,'#fff9e9',4);
 // Top medallion is small and clean, leaving the MONDO title legible.
 oval(g,260,64,31,29,gold(g,35,95),goldEdge,4);paw2(g,260,65,.82,'#95592b');
 g.save();g.fillStyle='#414267';g.textAlign='center';g.textBaseline='middle';g.font='900 42px system-ui,sans-serif';g.fillText('MONDO',260,111);g.restore();
 path(g,'M125 142 Q260 160 395 142 L399 157 Q260 178 121 157Z',gold(g,140,177),goldEdge,4);
 path(g,'M137 147 Q260 164 383 147',null,'#fff2b1',3);
 for(let i=0;i<7;i++){const x=140+i*40;path(g,'M'+(x-18)+' 153 L'+(x+18)+' 153 Q'+(x+19)+' 177 '+x+' 179 Q'+(x-19)+' 177 '+(x-18)+' 153Z',i%2?'#e9d7f5':'#8bc8bd','#8b7698',2)}
 for(const s of [-1,1]){g.save();g.translate(260+s*123,145);g.scale(s,1);path(g,'M0 0 Q51 -44 72 -10 Q81 12 29 16 L57 51 L26 37 L8 49Z','#d88dac','#805b87',3);path(g,'M11 3 Q42 -24 53 -12',null,'#ffe2eb',3);g.restore()}
 oval(g,260,64,21,20,'#d284ac','#8b658a',3);paw2(g,260,65,.65,'#fff1bd');
 // Reward opening with real hollow, dark well and a raised catch tray.
 path(g,'M182 579 V537 Q182 474 260 474 Q338 474 338 537 V579Z',gold(g,470,590),goldEdge,4);
 path(g,'M197 576 V539 Q197 489 260 489 Q323 489 323 539 V576Z',radial(g,260,568,100,[[0,'#a16a40'],[.55,'#63433e'],[1,'#382e3d']]),outline,3);
 oval(g,260,569,52,12,'#e5aa5655');
 // Small pet-themed embossed decorations.
 paw2(g,145,491,.70,'#ab839e');paw2(g,375,491,.70,'#ab839e');
 // Hand-painted sakura motifs and small festival enamel badges.
 for(const [x,y,s] of [[130,451,.75],[388,453,.75],[119,554,.48],[400,554,.48]]){g.save();g.translate(x,y);g.scale(s,s);for(let j=0;j<5;j++){g.save();g.rotate(j*Math.PI*2/5);oval(g,0,-9,6,10,'#eeb2c5','#c784a4',1.7);g.restore()}oval(g,0,0,3.5,3.5,'#fff1bc');g.restore();}
 path(g,'M115 552 Q133 529 159 537 M405 552 Q387 529 361 537',null,'#8daeb2',2.6);
 for(const x of [131,389]){oval(g,x,531,6,6,'#ffe7ab','#ac7746',2);path(g,'M'+x+' 515 l-9 16 9 16 9-16Z','#b0a1e2','#806c9b',2);}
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
 const paletteColors=[['#fff0ae','#f2bd62','#b48254'],['#c8edff','#78b9e1','#4c77b2'],['#d0f6d9','#79c4ad','#427e83'],['#ffe1e8','#e992b3','#b36b9c'],['#eee1ff','#b6a1e8','#7966ae'],['#ffe3c8','#eca182','#b77768']];
 function capHalf(g,x,y,r,color,upper,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(1,.92);const [light,mid,dark]=color;
 const d=upper?'M '+(-r)+' 0 A '+r+' '+r+' 0 0 1 '+r+' 0 Z':'M '+(-r)+' 0 A '+r+' '+r+' 0 0 0 '+r+' 0 Z';
 if(upper){
 // A folded surprise insert is visible through the clear shell, not the actual server reward.
 g.save();g.clip(new Path2D(d));
 g.save();g.translate(r*.08,-r*.27);g.rotate(-.23);path(g,'M0 '+(-r*.48)+' L'+r*.11+' '+(-r*.18)+' L'+r*.43+' '+(-r*.16)+' L'+r*.18+' '+r*.03+' L'+r*.27+' '+r*.31+' L0 '+r*.15+' L'+(-r*.27)+' '+r*.31+' L'+(-r*.18)+' '+r*.03+' L'+(-r*.43)+' '+(-r*.16)+' L'+(-r*.11)+' '+(-r*.18)+' Z','#fff1bdc9','#d4aa728a',Math.max(1,r*.04));g.restore();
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
 const homes=[[155,335,38],[229,351,40],[306,348,40],[374,322,34],[187,267,37],[265,276,40],[345,254,38],[252,209,32]];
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
 for(let team=0;team<2;team++){const stand=document.createElement('div');stand.className='mp2-anime-stand '+(team?'cat':'dog');for(let i=0;i<4;i++){const person=document.createElement('i');person.className='mp2-anime-sen';person.style.setProperty('--col',i*100/3+'%');person.style.setProperty('--row',team?'100%':'0%');person.style.setProperty('--delay',-(i*.19+team*.13)+'s');person.style.setProperty('--lean',(i%2?1:-1)*5+'deg');person.style.setProperty('--index',String(i));stand.append(person)}fans.append(stand)}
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
  renderer.setSize(w,h,false);const ratio=w/h,view=Math.max(7.4,6.05/ratio);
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
  const shake=!reduced&&['attack','combo'].includes(kind)&&ap>.3&&ap<.65?Math.sin(t*42)*.060:0;camera.position.set(shake,4.0,14);camera.lookAt(0,2.65,.15);machine.quaternion.copy(camera.quaternion);renderer.render(scene,camera);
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
