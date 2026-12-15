/* Lucian UX/UI Prompt #442 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#442 */
(function(){
 const cart=()=>document.querySelector('a.u442-cart');
 const live=document.querySelector('.u442-live');if(!cart()||!live)return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 function hit(){const c=cart();if(!c)return;c.classList.remove('is-hit');void c.offsetWidth;c.classList.add('is-hit');live.textContent='';requestAnimationFrame(()=>{live.textContent='Đã thêm vào giỏ hàng. '+(cart()?.getAttribute('aria-label')||'')});}
 function fly(source,url){const c=cart();if(!c)return;
  if(rm.matches||!Element.prototype.animate||!url){hit();return;}
  const b=c.getBoundingClientRect(),a=source?.getBoundingClientRect();
  const visible=a&&a.width&&a.height&&a.bottom>0&&a.top<innerHeight;
  const sx=visible?a.left+(a.width-56)/2:Math.max(0,innerWidth/2-28),sy=visible?Math.max(0,Math.min(innerHeight-56,a.top+(a.height-56)/2)):Math.max(0,innerHeight*.55-28);
  const ex=b.left+b.width/2-28,ey=b.top+b.height/2-28,cx=(sx+ex)/2-20,cy=Math.min(sy,ey)-90,frames=[];
  const img=document.createElement('img');img.className='u442-fly';img.alt='';img.setAttribute('aria-hidden','true');img.src=url;document.body.append(img);
  for(let i=0;i<=12;i++){const t=i/12,u=1-t,x=u*u*sx+2*u*t*cx+t*t*ex,y=u*u*sy+2*u*t*cy+t*t*ey;frames.push({transform:`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(1-t*.66).toFixed(3)}) rotate(${(t*24).toFixed(1)}deg)`,opacity:t>.92?0:1,offset:t});}
  const an=img.animate(frames,{duration:720,easing:'cubic-bezier(.45,0,.55,1)',fill:'forwards'});an.onfinish=()=>{img.remove();hit()};an.oncancel=()=>img.remove();
 }
 // Standard WooCommerce AJAX success event; no optimistic count increment.
 if(window.jQuery)jQuery(document.body).on('added_to_cart.mp442',function(e,fragments,hash,button){const el=button?.[0];if(!el?.classList.contains('u442-add'))return;const img=el.closest('.card')?.querySelector('img');fly(img,img?.currentSrc||img?.src);});
 // For variable/simple single-product native POST, the server emits a one-time success marker.
 const marker=document.querySelector('.u442-flash');if(marker){const id=marker.dataset.product;const image=document.querySelector('.single-product .woocommerce-product-gallery img')||document.querySelector('.u442-add[data-product_id="'+id+'"]')?.closest('.card')?.querySelector('img');fly(image,marker.dataset.image);marker.remove();}
})();
