(function(){
  'use strict';
  if (window.__mondopetSiteEffectsV2) return;
  window.__mondopetSiteEffectsV2 = true;

  var PETS = [
    'https://mondopet.shopping/wp-content/uploads/2026/12/mondopet-samoyed-peek-transparent.png',
    'https://mondopet.shopping/wp-content/uploads/2026/12/mondopet-meo-tabby-peek-transparent.png'
  ];
  var petIndex = 0;

  function ready(fn){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, {once:true});
    else fn();
  }
  function snow(){
    if (document.getElementById('mpfx-snow-layer')) return;
    var layer = document.createElement('div');
    layer.id = 'mpfx-snow-layer';
    layer.setAttribute('aria-hidden','true');
    var mobile = window.matchMedia && window.matchMedia('(max-width:600px)').matches;
    var count = mobile ? 58 : 96;
    for (var i=0; i<count; i++){
      var flake = document.createElement('i');
      flake.className = 'mpfx-flake';
      flake.textContent = Math.random() > .55 ? '❄' : '✧';
      flake.style.left = (Math.random()*100) + '%';
      flake.style.fontSize = (7 + Math.random()*7) + 'px';
      flake.style.setProperty('--mpfx-duration', (12 + Math.random()*13) + 's');
      flake.style.setProperty('--mpfx-delay', (-Math.random()*25) + 's');
      flake.style.setProperty('--mpfx-drift', ((Math.random()*90)-45) + 'px');
      layer.appendChild(flake);
    }
    (document.body || document.documentElement).appendChild(layer);
  }

  var petInterval = 0;
  function showPet(){
    if (!window.MPFX_HOME || document.hidden) return;
    var isDog = (petIndex++ % 2) === 0;
    var side = isDog ? 'left' : 'right';
    var src = PETS[isDog ? 0 : 1];
    var pet = document.createElement('img');
    pet.className = 'mpfx-pet mpfx-pet-' + (isDog ? 'dog' : 'cat');
    pet.alt = '';
    pet.setAttribute('aria-hidden','true');
    pet.style[side] = '0';
    pet.style.top = '56vh';
    pet.style.setProperty('--mpfx-from', side === 'left' ? '-105%' : '105%');
    pet.style.setProperty('--mpfx-tilt', '0deg');
    pet.decoding = 'async';
    pet.onload = function(){
      (document.body || document.documentElement).appendChild(pet);
      window.setTimeout(function(){ if (pet.isConnected) pet.remove(); }, 4850);
    };
    pet.onerror = function(){ if (pet.isConnected) pet.remove(); };
    pet.src = src;
  }
  function pets(){
    // Decorative pets belong only on the homepage and appear one at a time.
    if (!window.MPFX_HOME) return;
    window.setTimeout(showPet, 1400);
    petInterval = window.setInterval(showPet, 12200);
    document.addEventListener('visibilitychange', function(){
      if (document.hidden){ if (petInterval) window.clearInterval(petInterval); petInterval=0; }
      else if (!petInterval) petInterval=window.setInterval(showPet, 12200);
    });
  }
  function reveal(){
    if (!('IntersectionObserver' in window)) return;
    var root = document.querySelector('main') || document.querySelector('.wp-site-blocks') || document.body;
    var selector = 'h1,h2,h3,figure,.wp-block-image,.wp-block-cover,.wp-block-media-text,.wp-block-columns,.mh-section,.mh-products,.mh-categories,.woocommerce ul.products li.product,.wc-block-grid__product';
    var nodes = root.querySelectorAll(selector);
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (entry.isIntersecting){ entry.target.classList.add('mpfx-visible'); io.unobserve(entry.target); }
      });
    }, {threshold:.07, rootMargin:'0px 0px -5% 0px'});
    nodes.forEach(function(el){
      if (el.closest('header,footer,.mp-mobile-dock,.mp-header-v2')) return;
      if (el.classList.contains('mpfx-reveal')) return;
      el.classList.add('mpfx-reveal'); io.observe(el);
    });
  }
  ready(function(){
    if (!document.body) return;
    snow(); pets(); reveal();
  });
})();
