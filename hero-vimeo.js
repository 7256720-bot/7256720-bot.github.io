(() => {
  const origin = 'https://player.vimeo.com';
  const box = document.querySelector('.vimeo-hero');
  if (!box) return;
  const frame = box.querySelector('iframe');
  const toggle = document.getElementById('film-toggle');
  const link = box.querySelector('.vimeo-open');
  const reduced = toggle && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = false, ready = false, failed = false;
  function send(method, value) {
    frame.contentWindow.postMessage(JSON.stringify({method, value}), origin);
  }
  function update(active) {
    playing = active;
    if (!toggle) return;
    toggle.textContent = active ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label',toggle.textContent + ' visual walkthrough');
  }
  function fallback() {
    failed = true;
    if (link) link.hidden = false;
    box.classList.remove('show-player');
    update(false);
  }
  function reveal() {
    failed = false;
    if (link) link.hidden = true;
    box.classList.add('show-player');
  }
  function connect() {
    if (ready) return;
    ready = true;
    for (const name of ['play','playing','pause','error','ended']) send('addEventListener',name);
    send('getPaused');
    if (box.classList.contains('mercury-preview')) reveal();
  }
  window.addEventListener('message', e => {
    if (e.origin !== origin || e.source !== frame.contentWindow) return;
    let m = e.data;
    if (typeof m === 'string') { try { m=JSON.parse(m); } catch { return; } }
    if (!m) return;
    if (m.event === 'ready' || m.method === 'ping') connect();
    if (m.event === 'play' || m.event === 'playing' || (m.method === 'getPaused' && m.value === false)) {
      reveal(); update(true);
    }
    if (m.event === 'pause' || m.event === 'ended') update(false);
    if (m.event === 'error' && m.data?.method !== 'play') fallback();
  });
  if (box.classList.contains('hero-video')) {
    const cover = () => {
      const w = Math.max(box.clientWidth,box.clientHeight*16/9);
      frame.style.width = w+'px';
      frame.style.height = w*9/16+'px';
      frame.style.left = (box.clientWidth-w)/2+'px';
    };
    new ResizeObserver(cover).observe(box);
    cover();
  }
  frame.addEventListener('load',()=>send('ping'));
  if (toggle) {
    update(false);
    frame.src = reduced ? frame.dataset.src.replace('autoplay=1','autoplay=0').replace('background=1','background=0') : frame.dataset.src;
    toggle.addEventListener('click',()=> {
      if (failed && link) {link.click();return;}
      send(playing ? 'pause' : 'play');
    });
  }
  send('ping');
  setTimeout(()=>{if (!ready) fallback();},15000);
})();
