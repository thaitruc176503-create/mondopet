/* R7.3 visual assets from the approved combat demo. No reward or persistence logic. */
const root=new URL('./r73/',import.meta.url),clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},bell=x=>Math.sin(Math.PI*clamp(x));
const dir=t=>t==='dog'?1:-1,opp=t=>t==='dog'?'cat':'dog';
export async function loadR73(){
 const data=await fetch(new URL('pack.json',root)).then(r=>{if(!r.ok)throw Error('R73 pack');return r.json()});
 const sheets=new Map(),all=[...Object.values(data.frames),...Object.values(data.fx)];
 await Promise.all([...new Set(all.map(x=>x.sheet))].map(async key=>{const img=new Image();img.decoding='async';await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=new URL(key,root)});sheets.set(key,img)}));
 const clips=Object.fromEntries(data.clips.map(c=>[c.id,c]));
 const pools={dog:['dash','claw','ice','frostwall','storm','thunder','iceult'],cat:['claw','mirror','fire','firetail','meteor','illusion','fireult']};
 const index={dog:0,cat:0},aliases={blink:'expr_blink',dodge:'run_flight',return:'step_a',run_contact:'land',step_b:'step_a',stomp:'land',sniff:'crouch',look_sen:'wink',sulk:'expr_disappointed',run_extend:'run_flight'};
 const audio=new Map();let aura=0,last=0;
 function choose(t,kind){const id=kind==='steal'?'steal':kind==='combo'?(t==='dog'?'iceult':'fireult'):pools[t][index[t]++%pools[t].length];return [id,clips[t+'-'+id].title]}
 function sample(t,id,p,attack){const c=clips[t+'-'+id]||clips[t+'-idle'];let f=clamp(p)*(c.totalFrames-1);
   if(attack){const hit=c.keys.find(k=>k.event==='hit');if(hit)f=p<.36?hit.frame*p/.36:hit.frame+(c.totalFrames-1-hit.frame)*(p-.36)/.64}
   let i=0;while(i+1<c.keys.length&&c.keys[i+1].frame<=f)i++;const a=c.keys[i],b=c.keys[i+1]||a,q=ease((f-a.frame)/Math.max(1,b.frame-a.frame));return {pose:a.pose,dx:a.rootH[0]+(b.rootH[0]-a.rootH[0])*q,lift:a.rootH[1]+(b.rootH[1]-a.rootH[1])*q}}
 function pose(t,a,p,time,reduced){const own=t===a.team,attack=['attack','steal','combo'].includes(a.kind);let id='idle',u=(time%2)/2,active=false;
   if(attack){if(own){id=(a.attackSkill||a.skill)?.[0]||'claw';u=p;active=true}else{id=a.blocked?'guard':a.kind==='steal'?'loss':a.kind==='combo'?'heavy':'light';u=clamp((p-.29)/.71)}}
   else if(a.kind==='shield'&&own){id='guard';u=p}else if(['gift','points','energy'].includes(a.kind)&&own){id='reward';u=p}else if(a.kind==='tease'){id=own?'taunt':'angry';u=p}
   const s=sample(t,id,u,active);const base=t==='dog'?105:315,w=t==='dog'?152:126;
   return {x:base+dir(t)*Math.max(-35,Math.min(82,s.dx*(active?95:65)))*(reduced?.4:1),y:394-Math.min(38,Math.max(0,s.lift*83))*(reduced?.4:1),w,name:s.pose,frame:0,alpha:1,tilt:0,scale:1}}
 function sprite(g,t,p){const key=t+'/'+p.name,m=data.frames[key]||data.frames[t+'/'+aliases[p.name]]||data.frames[t+'/ready'];const scale=p.w/508*m.scale;g.drawImage(sheets.get(m.sheet),...m.rect,p.x-m.anchor[0]*scale,p.y-m.anchor[1]*scale,m.width*scale,m.height*scale)}
 function art(g,key,x,y,w,h,alpha=1,rot=0){const m=data.fx[key];if(!m||alpha<=0)return;const [sx,sy,sw,sh]=m.rect,r=Math.min(w/sw,h/sh);g.save();g.globalAlpha*=clamp(alpha);g.translate(x,y);g.rotate(rot);g.drawImage(sheets.get(m.sheet),sx,sy,sw,sh,-sw*r/2,-sh*r/2,sw*r,sh*r);g.restore()}
 function tick(now){const dt=Math.min(50,now-(last||now));last=now;const on=document.querySelector('#mp2-fever')?.classList.contains('active');aura+=((on?1:0)-aura)*(1-Math.exp(-dt/320))}
 function auraDraw(g,t,p,front,time,reduced){if(aura<.005)return;const w=p.w,colors=t==='dog'?['#226ab9','#53caff','#e1fbff']:['#642887','#ff9b37','#ffe4a0'];time=reduced?0:time;g.save();g.translate(p.x,p.y);g.globalAlpha=aura;if(!front){const gr=g.createRadialGradient(0,-w*.45,8,0,-w*.45,w*.78);gr.addColorStop(0,colors[0]+'00');gr.addColorStop(.65,colors[0]+'55');gr.addColorStop(1,colors[0]+'00');g.fillStyle=gr;g.fillRect(-w,-w*1.5,w*2,w*1.6)}
 for(let k=front?4:0;k<(front?6:4);k++){let side=k%2?1:-1,x=side*w*(.27+.06*(k%3)),y=-4,angle=side*.25,pts=[[x,y]];for(let j=1;j<=8;j++){angle+=Math.sin(time*1.8+k*1.7+j*.55)*.12+side*.015;x+=Math.sin(angle)*w*.105;y-=Math.cos(angle)*w*.105;pts.push([x,y])}for(let layer=0;layer<3;layer++){g.save();g.strokeStyle=colors[layer];g.globalAlpha*=[.17,.36,.52][layer]*(front?.48:1);g.lineCap='round';for(let j=1;j<pts.length;j++){g.lineWidth=(1-j/10)*[13,5,1.6][layer];g.beginPath();g.moveTo(...pts[j-1]);g.lineTo(...pts[j]);g.stroke()}g.restore()}}g.restore()}
 function vfx(g,a,p,own,target,reduced){if(a.kind==='idle'||a.kind==='tease')return;const t=a.team,id=(a.attackSkill||a.skill)?.[0],d=dir(t),u=ease((p-.12)/.24),x=own.x+(target.x-own.x)*u;
 if(['attack','steal','combo'].includes(a.kind)){const ultimate=id==='iceult'||id==='fireult',kind=({dash:'slash',claw:'slash',ice:'ice',frostwall:'frostwall',storm:'lightning',thunder:'lightning',iceult:'iceult',mirror:'mirror',fire:'fireball',firetail:'flameslash',meteor:'firepillar',illusion:'vortex',fireult:'fireult',steal:'crystal'})[id]||'impact';
  if(ultimate){art(g,'cinema:'+t+':ring',own.x,own.y-5,165,90,bell(p));art(g,'cinema:'+t+':spirit',own.x,own.y-115,190,200,bell(p/.5));art(g,'cinema:'+t+':core',x,315,135,130,bell(p));art(g,'cinema:'+t+':pillar',target.x,300,180,210,bell((p-.25)/.7))}
  else{art(g,'skill:'+kind,x,330,125,125,bell(p/.65),reduced?0:d*.13);if(id==='storm'||id==='thunder')art(g,'old:lightning',target.x,310,125,160,bell((p-.26)/.5));if(id==='firetail')art(g,'old:flameslash',x,340,125,125,bell(p/.65))}
  if(p>.34&&!a.blocked){art(g,t+':debris',target.x,350,125,100,bell((p-.34)/.5));art(g,'skill:impact',target.x,336,100,105,bell((p-.34)/.4))}}
 if(a.blocked||a.kind==='shield'){const side=a.blocked?opp(t):t,z=a.blocked?target:own,q=p<.2?'raise':p<.34?'hold':p<.62?'impact':'fade';art(g,side+':shield:'+q,z.x+dir(side)*43,z.y-78,142,170,bell(p)*.95)}
 if(['gift','points','energy'].includes(a.kind))art(g,'skill:'+(a.kind==='gift'?'gift':a.kind==='energy'?'crystal':'points'),own.x,own.y-115,85,90,bell(p))}
 function sound(key){if(document.querySelector('#mp2-sound')?.getAttribute('aria-pressed')!=='true'||!data.audio[key])return;try{let a=audio.get(key);if(!a){a=new Audio(new URL(data.audio[key],root));audio.set(key,a)}a.volume=.38;a.currentTime=0;a.play().catch(()=>{})}catch{}}
 return {choose,pose,sprite,vfx,tick,auraDraw,sound};
}
