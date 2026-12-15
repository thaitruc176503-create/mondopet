/* Lucian UX/UI Prompt #419 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#419 */
/* Lucian UX/UI Prompt #247 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#247 */
/* Lucian UX/UI Prompt #216 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#216 */
/* Lucian UX/UI Prompt #211 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#211 */
/* Lucian UX/UI Prompt #252 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#252 */
/* Lucian UX/UI Prompt #233 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#233 */
/* Lucian UX/UI Prompt #226 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#226 */
/* Lucian UX/UI Prompt #256 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#256 */
/* Lucian UX/UI Prompt #231 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#231 */
;(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const hero=document.querySelector('.studio-hero');
if(hero){
 const form=hero.querySelector('form'),input=form.elements.q,scope=form.elements.tab;
 const reset=()=>input.placeholder=scope.value==='orders'?'Mã đơn hoặc email':'Tên hoặc SKU';
 let tick=0,tip=0;
 function prompt(){
  clearTimeout(tick);
  if(!reduced.matches&&!document.hidden&&!input.value&&document.activeElement!==input){
   const hints=scope.value==='orders'?['Mã đơn','Email đặt hàng']:['Tên sản phẩm','Mã SKU'];
   input.placeholder=hints[tip++%2];
  }else reset();
  tick=setTimeout(prompt,2600);
 }
 scope.addEventListener('change',()=>{tip=0;reset();input.focus()});
 input.addEventListener('focus',reset);prompt();
 hero.addEventListener('pointermove',e=>{if(reduced.matches)return;const r=hero.getBoundingClientRect();hero.style.setProperty('--st-x',e.clientX-r.left+'px');hero.style.setProperty('--st-y',e.clientY-r.top+'px')});
}
const plot=document.querySelector('.studio .plot');
if(plot){
 const cols=Array.from(plot.querySelectorAll('.column')),out=plot.querySelector('output');
 function select(b){for(const c of cols)c.setAttribute('aria-pressed',String(b===c));out.textContent=b.dataset.range+' · '+b.dataset.value}
 cols.forEach((b,i)=>{b.addEventListener('click',()=>select(b));b.addEventListener('focus',()=>select(b));b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();cols[(i+(e.key==='ArrowRight'?1:-1)+cols.length)%cols.length].focus()}})});
}
const news=document.querySelector('.shop-news');
if(news){
 const label=news.querySelector('summary span'),list=[label.textContent,'Thanh toán khi nhận hàng','Theo dõi đơn hàng SPX'];let i=0;
 setInterval(()=>{if(news.open||document.hidden||reduced.matches||news.matches(':focus-within,:hover'))return;
 label.textContent=list[++i%list.length];label.animate?.([{transform:'translateY(60%)',opacity:0},{transform:'none',opacity:1}],{duration:500,easing:'cubic-bezier(.3,1.2,.5,1)'})},4000);
}
for(const el of document.querySelectorAll('.checklist,.shop-news')){
 document.addEventListener('click',e=>{if(!el.contains(e.target))el.open=false});
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){el.open=false;el.querySelector('summary').focus()}});
}
})();
