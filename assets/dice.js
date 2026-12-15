(()=>{'use strict';
const table=document.querySelector('.mp2-dice-table'),btn=document.querySelector('.mp2-motion-test');
if(!table||!btn)return;
const dice=[...table.querySelectorAll('.mp2-die')],shadows=[...table.querySelectorAll('.mp2-die-shadow')],result=table.querySelector('.mp2-dice-result');
const dots={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const rotations={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
for(const die of dice)for(let n=1;n<=6;n++){const f=document.createElement('div');f.className='mp2-face';f.dataset.face=n;for(const p of dots[n]){const dot=document.createElement('i');dot.style.gridRow=1+Math.floor(p/3);dot.style.gridColumn=1+p%3;f.append(dot)}die.append(f)}
const scenarios=[{faces:[2,4,6],effect:'points',label:'Cộng điểm'},{faces:[3,3,3],effect:'attack',label:'Tấn công'},{faces:[2,2,2],effect:'shield',label:'Khiên bảo vệ'},{faces:[4,4,4],effect:'steal',label:'Trộm điểm'},{faces:[5,5,5],effect:'voucher',label:'Voucher'},{faces:[6,6,6],effect:'gift',label:'Quà đặc biệt'}];
let next=0;
function animate(die,shadow,face,index,reduced){const [x,y]=rotations[face];const final='translate3d(0,0,0) rotateX('+x+'deg) rotateY('+y+'deg)';if(reduced||!die.animate){die.style.transform=final;return Promise.resolve()}
const k=index%2?-1:1,dx=14*k,ms=850+index*220;
const frames=[{transform:'translate3d('+(-dx)+'px,-75px,24px) rotateX(-100deg) rotateY(25deg)',offset:0},{transform:'translate3d('+dx+'px,8px,0) rotateX(180deg) rotateY('+220*k+'deg)',offset:.32},{transform:'translate3d('+(-dx/2)+'px,-31px,8px) rotateX(405deg) rotateY('+450*k+'deg)',offset:.5},{transform:'translate3d(4px,5px,0) rotateX(590deg) rotateY('+620*k+'deg)',offset:.72},{transform:'translate3d(0,-8px,0) rotateX('+(720+x+12)+'deg) rotateY('+(720*k+y-9)+'deg)',offset:.88},{transform:'translate3d(0,0,0) rotateX('+(720+x)+'deg) rotateY('+(720*k+y)+'deg)',offset:1}];
shadow.animate([{opacity:.25,transform:'scale(.7)'},{opacity:1,transform:'scale(1.12)',offset:.32},{opacity:.45,transform:'scale(.85)',offset:.5},{opacity:1,transform:'scale(1)'}],{duration:ms,delay:index*75});
const a=die.animate(frames,{duration:ms,delay:index*75,easing:'linear',fill:'forwards'});return a.finished.then(()=>{die.style.transform=final;a.cancel()});}
btn.addEventListener('click',async()=>{if(btn.disabled)return;btn.disabled=true;const s=scenarios[next++%scenarios.length];table.dataset.effect='';result.textContent='Đang thử chuyển động…';try{await Promise.all(dice.map((d,i)=>animate(d,shadows[i],s.faces[i],i,matchMedia('(prefers-reduced-motion: reduce)').matches)));table.dataset.effect=s.effect;result.textContent='Hiệu ứng thử: '+s.label+' — không phát thưởng';if(table.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&s.effect==='attack')table.animate([{transform:'translateX(0)'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],{duration:180});}finally{btn.disabled=false}});
})();