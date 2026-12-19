// Original, deterministic layered combat sound design. No external samples.
// A wind/noise bed, material-specific resonators and attack transients share a precise timeline.
export function combatWave(material,stage,variant=0,duration=0,sr=24000){
 const charge=stage==='charge',cast=stage==='cast',final=stage==='final',block=stage==='block';
 const len=duration|| (cast?.34:final?.67:block?.37:.25),n=Math.round(sr*len),out=new Float32Array(n);
 const profile={
 ice:{f:[490,851,1280,2150],body:105,air:.42,bright:.45,ring:.46},
 fire:{f:[73,116,185,263],body:52,air:.68,bright:.19,ring:.09},
 electric:{f:[230,487,980,1780],body:84,air:.38,bright:.77,ring:.18},
 shadow:{f:[91,153,249,407],body:43,air:.36,bright:.22,ring:.35},
 paw:{f:[145,258,460,790],body:104,air:.39,bright:.37,ring:.03},
 body:{f:[65,106,172,290],body:65,air:.28,bright:.18,ring:.04},
 shield:{f:[359,638,1019,1567],body:115,air:.26,bright:.43,ring:.48}
 }[material]||{f:[80,160,240,360],body:80,air:.4,bright:.3,ring:.1};
 let seed=(41327+material.split('').reduce((s,c)=>s*31+c.charCodeAt(0),0)+variant*8911+stage.length*141)>>>0;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let low=0,mid=0,prev=0,bodyPhase=0,ph=[0,0,0,0],peak=0;
 // Staggered grains with independent frequency, onset and decay; ice sounds crystalline,
 // fire sounds crackly and heavy, lightning has intermittent snaps, shadow is airy/resonant.
 const grainCount=charge?Math.round(len*22):final?21:cast?9:6;
 const grains=Array.from({length:grainCount},(_,j)=>({at:charge?len*(.08+.86*j/grainCount)+rnd()*.025:len*(.025+.70*rnd()),f:profile.f[j%4]*(.8+.45*rnd()),d:(material==='ice'||material==='shield'?.045:.012)+rnd()*(material==='ice'?.11:.045),amp:.35+.65*rnd()}));
 const rate=1+(variant%5-2)*.035;
 for(let i=0;i<n;i++){
  const t=i/sr,q=t/len,white=2*rnd()-1;
  low+=.017*(white-low);mid+=.12*(white-mid);const hiss=white-mid,air=mid-low;prev=white;
  const fade=Math.min(1,t/.009)*Math.min(1,(len-t)/.026);
  const env=charge?Math.pow(Math.sin(Math.PI*q),.67)*(.35+.65*q):cast?Math.pow(Math.sin(Math.PI*q),.55):Math.exp(-q*(final?4.2:5.8));
  const pitch=charge?.65+q*.75:cast?1.08-.45*q:1-.29*q;
  bodyPhase+=2*Math.PI*profile.body*rate*pitch/sr;
  let resonance=0;
  for(let j=0;j<4;j++){ph[j]+=2*Math.PI*profile.f[j]*rate*(charge?.72+.52*q:cast?1.1-.35*q:1-.07*q)/sr;resonance+=Math.sin(ph[j]+.25*Math.sin(bodyPhase*(j+1)*.4))/(j+1);}
  let grain=0;for(const g of grains){const a=t-g.at;if(a>=0&&a<g.d*5)grain+=g.amp*Math.exp(-a/g.d)*Math.min(1,a/.0015)*(material==='fire'||material==='electric'?hiss*.75+Math.sin(2*Math.PI*g.f*a)*.18:Math.sin(2*Math.PI*g.f*a)*.64+hiss*.16);}
  const trem=material==='electric'?.68+.32*Math.sin(2*Math.PI*(26+q*48)*t):material==='fire'?.78+.22*Math.sin(2*Math.PI*13*t):1;
  const pulse=charge?0:Math.exp(-t/(final?.09:.028))*Math.min(1,t/.002);
  const bass=(Math.sin(bodyPhase)+.22*Math.sin(bodyPhase*1.96))*(charge?.10:cast?.18:final?.52:.33);
  const grit=profile.air*(air*1.25+low*2)+profile.bright*hiss*.28;
  let x=env*(bass+grit*trem+profile.ring*resonance*.32)+grain*(charge?.075:final?.12:.10)*Math.min(1,(len-t)/.03);
  x+=pulse*(low*1.25+air*.25+Math.sin(bodyPhase)*.26)*(material==='paw'||material==='body'?1.1:.62);
  if(block)x+=Math.exp(-t/.08)*Math.sin(2*Math.PI*744*t)*.12;
  x=Math.tanh(x*1.3)*fade;out[i]=x;peak=Math.max(peak,Math.abs(x));
 }
 const gain=.72/Math.max(.30,peak);for(let i=0;i<n;i++)out[i]*=gain;
 return out;
}
