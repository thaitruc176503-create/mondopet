// 2D hybrid sprite/rig: original pose textures + weighted root, spine, head, tail bones.
// Feet are pinned. Motion is limited to a few degrees; no disassembled joints or giant squash.
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const cache=new Map(),baseCache=new Map(),PAD=6,SIZE=210,GRID=4;
export function boneState(team,key,clock,phase=0){
 const isIdle=key.includes('idle-')||key==='new/neutral',charge=key.includes('charge')||key.includes('prepare'),release=key.includes('release')||key==='swipe'||key==='pounce';
 const period=isIdle?2800:charge?1080:release?730:1400,steps=isIdle?20:14;
 const tick=Math.floor(((clock+(team==='cat'?740:0))%period+period)%period/period*steps);
 const u=tick/steps*Math.PI*2,breath=Math.sin(u),delay=Math.sin(u-.85),tail=Math.sin(u-1.2);
 return {tick,period,head:(isIdle?.028:charge?.038:release?.025:.025)*breath,tail:(isIdle?.060:charge?.075:.045)*tail,chest:(isIdle?.009:charge?.012:.006)*delay,lean:(release?.010:charge?.006:.004)*Math.sin(u+.4)};
}
function rotate(x,y,cx,cy,a){const X=x-cx,Y=y-cy,c=Math.cos(a),s=Math.sin(a);return[cx+X*c-Y*s,cy+X*s+Y*c]}
export function skinnedPoint(team,x,y,bones,key='new/neutral'){
 const f=team==='dog'?x:1-x,dir=team==='dog'?1:-1;
 // The head and tail weights taper where the neck and rump meet the central spine.
 const footLock=1-smooth((y-.68)/.30),front=smooth((f-.43)/.30),rear=1-smooth((f-.16)/.38);
 const headW=front*(1-smooth((y-.44)/.24))*footLock,tailW=rear*(1-smooth((y-.39)/.35))*footLock;
 const headPivot=team==='dog'?.72:.28,tailPivot=team==='dog'?.25:.75;
 const h=rotate(x,y,headPivot,key.includes('prepare')?.65:.44,bones.head*dir),t=rotate(x,y,tailPivot,.55,bones.tail*dir);
 const bodyW=(1-Math.max(headW,tailW))*footLock;
 return [x+(h[0]-x)*headW+(t[0]-x)*tailW+dir*bones.lean*bodyW,
 y+(h[1]-y)*headW+(t[1]-y)*tailW-bones.chest*footLock];
}
function factory(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function tri(g,img,s,d){
 const [p,q,r]=s,[P,Q,R]=d,ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],det=ax*by-ay*bx;if(Math.abs(det)<.00001)return;
 const a=((Q[0]-P[0])*by-(R[0]-P[0])*ay)/det,c=((R[0]-P[0])*ax-(Q[0]-P[0])*bx)/det;
 const b=((Q[1]-P[1])*by-(R[1]-P[1])*ay)/det,e=((R[1]-P[1])*ax-(Q[1]-P[1])*bx)/det;
 const tx=P[0]-a*p[0]-c*p[1],ty=P[1]-b*p[0]-e*p[1];
 const mx=(P[0]+Q[0]+R[0])/3,my=(P[1]+Q[1]+R[1])/3;
 const grow=([x,y])=>{const dx=x-mx,dy=y-my,len=Math.hypot(dx,dy)||1;return[x+.55*dx/len,y+.55*dy/len]};
 const [A,B,C]=[P,Q,R].map(grow);
 g.save();g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.closePath();g.clip();g.transform(a,b,c,e,tx,ty);g.drawImage(img,0,0);g.restore();
}
export function hybridFrame(team,key,img,b,clock,phase=0,make=factory){
 const bones=boneState(team,key,clock,phase),name=team+'/'+key,ck=name+'/'+bones.tick;if(cache.has(ck))return cache.get(ck);
 const bw=b[4]-b[2],bh=b[5]-b[3],scale=SIZE/Math.max(bw,bh),w=Math.max(1,Math.round(bw*scale)),h=Math.max(1,Math.round(bh*scale));
 let src=baseCache.get(name);if(!src){src=make(w,h);src.getContext('2d').drawImage(img,b[2],b[3],bw,bh,0,0,w,h);if(baseCache.size>=24)baseCache.delete(baseCache.keys().next().value);baseCache.set(name,src);}
 const out=make(w+2*PAD,h+2*PAD),g=out.getContext('2d');
 const vertex=(i,j)=>{let x=i/GRID,y=j/GRID;const [dx,dy]=skinnedPoint(team,x,y,bones,key);return {s:[x*w,y*h],d:[dx*w+PAD,dy*h+PAD]}};
 for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++){let a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);for(const t of [[a,b,c],[a,c,d]])tri(g,src,t.map(x=>x.s),t.map(x=>x.d))}
 const result={canvas:out,padX:PAD/w,padY:PAD/h};
 if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(ck,result);return result;
}
