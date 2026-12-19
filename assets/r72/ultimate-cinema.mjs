// Original MondoPlay cinematic. Only approved R8.4 artwork; no external video assets.
export function drawUltimate(ctx,w,h,a,dt,images,bounds,attacker,defender){
 const dog=a.team==='dog',accent=dog?'#75dfff':'#ff853a',hot=dog?'#e6fdff':'#fff1b2',dark=dog?'#07172c':'#2c071e',first=a.hitTimes[0],last=a.hitTimes.at(-1),launch=first-700,chargeStart=1000,chargeEnd=launch-250;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(x,y,q)=>x+(y-x)*q,unit=Math.min(w,h),q=clamp((dt-chargeStart)/(chargeEnd-chargeStart)),impactAge=a.impacts.length?dt-(a.hitTimes[Math.min(a.impacts.length-1,a.hitTimes.length-1)]):9999;
 const fill=(color)=>{ctx.fillStyle=color;ctx.fillRect(0,0,w,h)},glow=(x,y,r,col,opacity=1)=>{ctx.save();ctx.globalAlpha=opacity;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.38,accent);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()};
 function text(str,x,y,size,color=hot){ctx.save();ctx.font='900 '+Math.round(size)+'px "Noto Sans", Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.strokeStyle='#071020';ctx.lineWidth=Math.max(2,size*.12);ctx.lineJoin='round';ctx.strokeText(str,x,y,w*.94);ctx.fillText(str,x,y,w*.94);ctx.restore()}
 function pet(t,key,x,y,hh,opacity=1){let im=images[t+'/'+key]||images[t+'/new/neutral'],b=bounds[t+'/'+key]||bounds[t+'/new/neutral'];if(!im||!b)return;let iw=b[4]-b[2],ih=b[5]-b[3],ww=hh*iw/ih;ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(im,b[2],b[3],iw,ih,x-ww/2,y-hh,ww,hh);ctx.restore()}
 function ray(x,y,angle,length,width,col,alpha){ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-length*.7,0);ctx.lineTo(length*.3,-width);ctx.lineTo(length*.42,0);ctx.lineTo(length*.3,width);ctx.closePath();ctx.fill();ctx.restore()}
 let bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,dark);bg.addColorStop(.54,dog?'#134c76':'#732331');bg.addColorStop(1,'#070713');fill(bg);const center=w*.5,cy=h*.51,tt=dt/1000;
 // The entire arena becomes an elemental realm with parallax shards/embers.
 for(let i=0;i<34;i++){let seed=(i*37.419)%1,p=(i*.081+tt*(.065+seed*.09))%1,angle=i*2.399+tt*.14*(dog?1:-1),r=(.16+p*.72)*Math.max(w,h),x=center+Math.cos(angle)*r,y=cy+Math.sin(angle)*r*.66;ray(x,y,angle,unit*(.04+seed*.10),unit*.009,dog?'#d4f5ff':'#ffba6f',.1+.48*p)}
 glow(center,cy,unit*.8,accent,.38);
 const title=a.s.name.toUpperCase();
 if(dt<chargeStart){ // close-up, title card; whole sprite moves as a single image, not warped
   pet(a.team,'new/focus',center+mix(-unit*.1,0,ease(dt/800)),h*1.14,unit*1.10);
   ctx.fillStyle='#071020bd';ctx.fillRect(0,h*.72,w,h*.28);text((dog?'LAIKY':'MƠ')+'  •  '+(a.crit?'CHÍ MẠNG':'TUYỆT CHIÊU'),center,h*.77,unit*.045,accent);text(title,center,h*.88,unit*.078);
 }else if(dt<launch){
   let y=h*.82;pet(a.team,q<.52?'crouch':q<.86?'cast':'new/release',center,y,unit*.60);
   let ex=center+(dog?1:-1)*unit*.22,ey=h*.51;
   for(let i=0;i<5;i++){let angle=tt*2+i*Math.PI*.4;ctx.save();ctx.translate(ex,ey);ctx.rotate(angle);ctx.strokeStyle=i%2?accent:hot;ctx.globalAlpha=.35+q*.35;ctx.lineWidth=unit*.009;ctx.beginPath();ctx.ellipse(0,0,unit*(.085+.10*q),unit*(.045+.063*q),0,0,Math.PI*2);ctx.stroke();ctx.restore()}
   glow(ex,ey,unit*(.045+.16*q),hot,.75);text(title,center,h*.12,unit*.06); 
 }else if(dt<first){
   let u=ease((dt-launch)/(first-launch)),x=mix(w*(dog?.16:.84),w*(dog?.83:.17),u),y=mix(h*.62,h*.49,u)-Math.sin(Math.PI*u)*h*.10;
   for(let i=0;i<14;i++)ray(mix(x,center,i/18),y+(i-7)*unit*.021,dog?0:Math.PI,unit*(.35+i*.02),unit*.008,i%2?accent:hot,.8-i*.035);
   glow(x,y,unit*.28,hot,.95);pet(a.team,'new/release',w*(dog?.15:.85),h*.91,unit*.34,1-u*.65);pet(defender.team,'new/surprise',w*(dog?.83:.17),h*.9,unit*.37);
 }else{
   let tx=w*(dog?.70:.30),ty=h*.64;pet(a.team,'land',w*(dog?.20:.80),h*.89,unit*.36);
   pet(defender.team,a.blocked?'brace':defender.key,tx,h*.88,unit*.54);
   if(impactAge<400){let p=clamp(impactAge/400),r=unit*(.12+p*.48),alpha=(1-p)**1.1;glow(tx,ty,r,a.blocked?'#d9faff':hot,alpha*.85);
    if(!a.blocked){for(let i=0;i<12;i++)ray(tx+Math.cos(i*.523)*r*.23,ty+Math.sin(i*.523)*r*.23,i*.523,r*.85,unit*.016, i%3?accent:hot,alpha);for(let i=0;i<4;i++){let xx=tx+(i-1.5)*unit*.07;ray(xx,ty,-Math.PI/2+(i-1.5)*.14,unit*.7,unit*.016,hot,alpha*.85)}}
    ctx.strokeStyle=a.blocked?'#d9faff':accent;ctx.lineWidth=unit*.006;ctx.globalAlpha=alpha;ctx.beginPath();ctx.ellipse(tx,h*.86,r,unit*.05+p*unit*.10,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
   }
   const hit=Math.min(a.done,a.amounts.length),total=a.blocked?0:a.amounts.slice(0,hit).reduce((x,y)=>x+y,0);
   if(a.blocked)text('CHẶN ĐÒN',tx,h*.40,unit*.10);else{if(hit&&impactAge<330)text('−'+a.amounts[hit-1],tx,h*.32-unit*.07*clamp(impactAge/330),unit*.105);text(hit+' / '+a.hitTimes.length+' HIT',center,h*.11,unit*.045,accent)}
   text('TỔNG SÁT THƯƠNG  '+total,center,h*.96,unit*.055,hot);
 }
 // Fade back to the actual arena, where the authoritative score remains visible.
}
