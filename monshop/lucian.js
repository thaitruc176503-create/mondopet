/* Lucian UX/UI Prompt #419 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#419 */
/* Lucian UX/UI Prompt #247 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#247 */
/* Lucian UX/UI Prompt #216 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#216 */
/* Lucian UX/UI Prompt #211 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#211 */
/* Lucian UX/UI Prompt #252 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#252 */
/* Lucian UX/UI Prompt #233 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#233 */
/* Lucian UX/UI Prompt #226 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#226 */
/* Lucian UX/UI Prompt #256 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#256 */
/* Lucian UX/UI Prompt #231 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#231 */

(function () {
  var root = document.querySelector('.mp-lucian .u226');if(!root)return;
  var cv = root.querySelector('.u226-cv'), cx = cv.getContext('2d');
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = root.clientWidth, H = root.clientHeight, C = 34, dpr = Math.min(2, window.devicePixelRatio || 1), B = [], acc = 0;
  cv.width = W * dpr; cv.height = H * dpr; cx.scale(dpr, dpr);
  var COL = ['30,146,204', '45,212,191', '55,180,141'];
  function spawn() {
    var v = Math.random() < 0.5, line = (1 + Math.floor(Math.random() * ((v ? W : H) / C - 1))) * C - 1, dir = Math.random() < 0.5 ? 1 : -1;
    B.push({ v: v, l: line, p: dir > 0 ? -60 : (v ? H : W) + 60, d: dir, sp: 110 + Math.random() * 90, len: 50 + Math.random() * 40, c: COL[Math.floor(Math.random() * 3)] });
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    B.forEach(function (b) {
      var x0 = b.v ? b.l : b.p - b.d * b.len, y0 = b.v ? b.p - b.d * b.len : b.l, x1 = b.v ? b.l : b.p, y1 = b.v ? b.p : b.l;
      var g = cx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(' + b.c + ',0)'); g.addColorStop(1, 'rgba(' + b.c + ',.95)');
      cx.strokeStyle = g; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(x0 + 0.5, y0 + 0.5); cx.lineTo(x1 + 0.5, y1 + 0.5); cx.stroke();
      cx.fillStyle = 'rgba(' + b.c + ',1)'; cx.shadowColor = 'rgba(' + b.c + ',1)'; cx.shadowBlur = 8; cx.beginPath(); cx.arc(x1 + 0.5, y1 + 0.5, 1.8, 0, 6.2832); cx.fill(); cx.shadowBlur = 0;
    });
  }
  var raf = 0, last = 0, vis = true;
  function frame(now) {
    raf = 0;
    if (!root.isConnected || !vis) return;
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    acc += dt; if (acc > 0.42 && B.length < 9) { acc = 0; spawn(); }
    B.forEach(function (b) { b.p += b.d * b.sp * dt; });
    B = B.filter(function (b) { var lim = (b.v ? H : W) + 70; return b.d > 0 ? b.p < lim : b.p > -70; });
    draw();
    raf = requestAnimationFrame(frame);
  }
  function run() { if (!raf && vis && !rm) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; run(); }).observe(root);
  root.addEventListener('pointermove', function (e) { var r = root.getBoundingClientRect(), k = W / r.width; root.style.setProperty('--mx', ((e.clientX - r.left) * k).toFixed(0) + 'px'); root.style.setProperty('--my', ((e.clientY - r.top) * k).toFixed(0) + 'px'); });
  root.addEventListener('pointerleave', function () { root.style.setProperty('--mx', '-200px'); root.style.setProperty('--my', '-200px'); });
  for (var i = 0; i < 4; i++) { spawn(); B[i].p = (B[i].v ? H : W) * (0.2 + i * 0.18); }
  if(!rm){draw();run();}
  if(window.ResizeObserver)new ResizeObserver(function(){W=root.clientWidth;H=root.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.scale(dpr,dpr);}).observe(root);
  var pref=matchMedia('(prefers-reduced-motion: reduce)');pref.addEventListener('change',function(){rm=pref.matches;if(rm){cancelAnimationFrame(raf);raf=0;cx.clearRect(0,0,W,H);}else run();});
})();
;(()=>{
const root=document.querySelector('.mp-lucian');
if(!root)return;
const $=s=>root.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const launch=$('.launch'),panel=$('.u252');
if(launch){
 launch.addEventListener('pointermove',e=>{launch.style.setProperty('--mx',e.pageX+'px');launch.style.setProperty('--my',e.pageY+'px')});
 const roll=$('.roll'),messages=['Sắp ra mắt','Miễn phí giao toàn quốc','Thanh toán khi nhận hàng'];
 let n=0;
 function rotate(){
 if(!reduce.matches&&!panel.open&&!document.hidden&&!panel.matches(':hover,:focus-within')){
 panel.classList.add('shine');n=(n+1)%messages.length;
 const old=roll.firstElementChild,next=document.createElement('span');next.textContent=messages[n];roll.append(next);
 requestAnimationFrame(()=>{old.style.transform=next.style.transform='translateY(-100%)'});
 setTimeout(()=>{old.remove();next.style.transition='none';next.style.transform='none';next.offsetWidth;next.style.transition=''},560);
 setTimeout(()=>panel.classList.remove('shine'),950);
 }
 setTimeout(rotate,4000);
 }
 setTimeout(rotate,1600);
 document.addEventListener('click',e=>{if(!panel.contains(e.target))panel.open=false});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.open=false;panel.querySelector('summary').focus()}});
}
const form=$('form.u233');
if(form){
 const tx=form.elements.q,box=$('.suggest'),words=Array.from(box.querySelectorAll('a'),el=>el.textContent);
 let n=0,pos=0,dir=1;
 function type(){
 if(reduce.matches||document.hidden||tx.value||form.matches(':focus-within')){tx.placeholder='Tìm sản phẩm cho bé…';setTimeout(type,900);return}
 const str=words[n];pos+=dir;tx.placeholder='Tìm '+str.slice(0,pos);
 let wait=55;if(dir>0&&pos>=str.length){dir=-1;wait=1500}else if(dir<0&&pos<=0){dir=1;n=(n+1)%words.length;wait=350}else if(dir<0)wait=22;
 setTimeout(type,wait);
 }
 type();
 tx.addEventListener('focus',()=>{box.hidden=false;tx.placeholder='Tìm sản phẩm cho bé…'});
 form.addEventListener('focusout',()=>setTimeout(()=>{if(!form.contains(document.activeElement))box.hidden=true},160));
 form.addEventListener('keydown',e=>{if(e.key==='Escape'){tx.focus();box.hidden=true;}else if(e.key==='ArrowDown'&&document.activeElement===tx){e.preventDefault();box.hidden=false;box.querySelector('a').focus()}});
 tx.addEventListener('input',()=>box.hidden=!!tx.value);
}
// Keep the team banners and introduction video in normal document flow.
// No scroll-driven transforms, loading curtain, or scroll animation listener.
const film=$('.u247'),video=film&&film.querySelector('video');
if(video&&'IntersectionObserver' in window){
 new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)video.pause();}).observe(video);
}
})();
