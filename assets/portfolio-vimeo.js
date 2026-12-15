/* Muted, viewport-controlled playback. Keep each film's direct link usable without JS. */
(() => {
  'use strict';
  const origin = 'https://player.vimeo.com';
  const header = document.querySelector('.site-header');
  const modal = document.querySelector('dialog,#lightbox');
  const modalShown = () => modal?.open || modal?.classList.contains('on');
  const posters = Array.from(document.querySelectorAll('[data-film-cover]'));
  let current = null, scheduled = false;
  function choose() {
    scheduled = false;
    if (document.fullscreenElement || document.pictureInPictureElement) return;
    const top = Math.max(0,header?.getBoundingClientRect().bottom || 0);
    const bottom = window.innerHeight;
    let best = null, high = 0;
    if (!document.hidden && !modalShown()) {
      for (const p of players) {
        const r = p.holder.getBoundingClientRect();
        const y = Math.max(0, Math.min(bottom, r.bottom) - Math.max(top, r.top));
        const x = Math.max(0, Math.min(innerWidth,r.right) - Math.max(0,r.left));
        const fraction = (x / Math.max(r.width,1)) * (y / Math.max(Math.min(r.height,bottom-top),1));
        if (fraction < (players.length === 1 ? .18 : p === current ? .50 : .57)) continue;
        const score = fraction - Math.abs(r.top+r.bottom-top-bottom) / Math.max(1, bottom) * .16;
        if (score > high) { best = p; high = score; }
      }
    }
    select(best);
  }
  function schedule() {
    if (!scheduled) {scheduled = true; requestAnimationFrame(choose);}
  }
  function select(next, explicit = false) {
    if (next === current && !explicit) return;
    if (current && current !== next) current.stop();
    current = next;
    current?.start(explicit);
  }
  function player(cover) {
    const holder = cover.parentElement;
    const id = cover.dataset.filmCover;
    const film = holder.closest('.film');
    const source = origin+'/video/'+id+'?autoplay=1&muted=1&loop=1&playsinline=1&controls=1&title=0&portrait=0&byline=0&dnt=1';
    let frame, ready = false, timer;
    function send(method,value) {
      frame?.contentWindow?.postMessage(JSON.stringify({method,value}),origin);
    }
    function restore() {
      clearTimeout(timer);
      cover.hidden = false;
      cover.classList.add('film-delayed');
    }
    function show() {
      clearTimeout(timer);
      cover.hidden = true;
      cover.classList.remove('film-delayed');
    }
    function mount() {
      frame = document.createElement('iframe');
      frame.title = cover.dataset.filmTitle;
      frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      frame.allowFullscreen = true;
      frame.className = cover.dataset.frameClass || '';
      if (cover.dataset.frameId) frame.id = cover.dataset.frameId;
      frame.src = source;
      frame.addEventListener('load',()=>send('ping'));
      frame.addEventListener('error',restore);
      cover.before(frame);
      timer = setTimeout(restore, 10500);
    }
    const p = {
      holder,
      start(explicit) {
        if (!frame) mount();
        if (ready) {send('setMuted',true);send('play');}
        if (explicit) frame.focus({preventScroll:true});
      },
      stop() {
        if (ready) { send('pause'); send('setMuted',true); }
      }
    };
    window.addEventListener('message',e=>{
      if (!frame || e.origin!==origin || e.source!==frame.contentWindow) return;
      let msg = e.data;
      if (typeof msg==='string') {try{msg=JSON.parse(msg)}catch{return}}
      if (!msg) return;
      if (!ready && (msg.event==='ready' || msg.method==='ping')) {
        ready = true;
        show();
        send('addEventListener','error');
        send('addEventListener','play');
        if (current===p && !document.hidden) {send('setMuted',true);send('play');}
        else p.stop();
      }
      if (msg.event==='play') {
        show();
        if (document.hidden || modalShown()) p.stop();
        else if (current!==p) {
          const r=holder.getBoundingClientRect();
          if (r.top < innerHeight && r.bottom > 0 && !current) current=p;
          else p.stop();
        }
      }
      if (msg.event==='error' && /^(PrivacyError|PasswordError|NotFoundError)$/.test(msg.data?.name || '')) restore();
    });
    if (film?.id) {
      const link = document.querySelector('[data-start="'+film.id+'"]');
      link?.addEventListener('click',e=>{
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
        e.preventDefault();
        (film.classList.contains('solo')?holder:film).scrollIntoView({block:'start',behavior:'instant'});
        select(p,true);
      });
    }
    return p;
  }
  const players = posters.map(player);
  document.addEventListener('scroll',schedule,{passive:true,capture:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('pageshow',schedule);
  window.addEventListener('pagehide',()=>select(null));
  document.addEventListener('visibilitychange',()=>document.hidden?select(null):schedule());
  document.addEventListener('fullscreenchange',schedule);
  if (modal) new MutationObserver(()=>modalShown()?select(null):schedule()).observe(modal,{attributes:true,attributeFilter:['open','class']});
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(schedule,{threshold:[0,.18,.5,.57,1]});
    players.forEach(p=>observer.observe(p.holder));
  }
  if ('ResizeObserver' in window) {
    const observer=new ResizeObserver(schedule);
    players.forEach(p=>observer.observe(p.holder));
  }
  schedule();
})();
