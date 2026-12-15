(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const header=$('.site-header');
  const headerHeight=()=>Math.ceil(header?.getBoundingClientRect().height||0);
  const players=all('.screen').map(screen=>({screen,film:screen.closest('.film')}));
  function layout(){
    const h=headerHeight();
    document.documentElement.style.setProperty('--actual-header',h+'px');
    for (const p of players){
      const copy=Math.ceil(p.film.querySelector('.film-copy').getBoundingClientRect().height);
      const solo=window.innerHeight-h-copy<Math.min(250,window.innerWidth*9/16);
      p.film.classList.toggle('solo',solo);
      p.film.style.setProperty('--copy-h',(solo?0:copy)+'px');
    }
    const toolbar=$('.toolbar');
    if(toolbar) document.documentElement.style.setProperty('--tools',Math.ceil(toolbar.getBoundingClientRect().height)+'px');

  }
  window.addEventListener('resize',layout,{passive:true});
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(layout);
    for(const element of all('.film-copy,.site-header,.toolbar')) observer.observe(element);
  }
  layout();
  const dlg = $('#viewer'), area = $('.viewarea'), photo = $('.viewarea img');
  const images = all('.enlarge');
  let idx = 0, prev;
  function zoom(on){
    area.classList.toggle('big',on);
    $('#zoom').textContent = on ? 'Zoom out' : 'Zoom in';
    if(on) requestAnimationFrame(()=>{
      area.scrollLeft=(area.scrollWidth-area.clientWidth)*.5;
      area.scrollTop=(area.scrollHeight-area.clientHeight)*.5;
    });
    else area.scrollTo(0,0);
  }
  function show(n){
    idx = (n+images.length) % images.length;
    photo.src=images[idx].href;
    photo.alt=images[idx].querySelector('img').alt;
    $('.viewcap').textContent=photo.alt;
    $('.index').textContent=(idx+1)+' / '+images.length;
    zoom(false);
  }
  if(dlg && dlg.showModal){
    if (images.length<=1) ['#prev','#next','.index'].forEach(sel=>$(sel).hidden=true);
    images.forEach((a,i)=>a.addEventListener('click',e=>{
      if(e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();

      prev=a; show(i);dlg.showModal();$('#close').focus();
    }));
    $('#prev').onclick=()=>show(idx-1);
    $('#next').onclick=()=>show(idx+1);
    $('#close').onclick=()=>dlg.close();
    dlg.addEventListener('close',()=>prev?.focus({preventScroll:true}));
    dlg.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft' && images.length>1) show(idx-1);
      if(e.key==='ArrowRight' && images.length>1) show(idx+1);
    });
    $('#zoom').onclick=area.onclick=()=>zoom(!area.classList.contains('big'));
    let startX,startY;
    area.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY},{passive:true});
    area.addEventListener('touchend',e=>{
      if(area.classList.contains('big') || images.length<=1) return;
      const dx=e.changedTouches[0].clientX-startX;
      const dy=e.changedTouches[0].clientY-startY;
      if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.4) show(idx+(dx<0?1:-1));
    },{passive:true});
  }
  if (!$('#reader')) return;
  const pages=45, controls=all('.toc a'), sheet=$('#sheet'), number=$('#number');
  const book=$('.book'), paper=$('.paper-frame'), z=$('#reader-zoom');
  const base=sheet.getAttribute('src').replace(/01\.webp$/,'');
  let current=1;
  function magnify(on){
    paper.classList.toggle('zoomed',on);
    z.setAttribute('aria-pressed',String(on));
    z.textContent=on?'Zoom out':'Zoom in';
    paper.scrollLeft=0;paper.scrollTop=0;
    requestAnimationFrame(()=>book.scrollIntoView({block:'start',behavior:'instant'}));
  }
  z.onclick=paper.onclick=()=>magnify(!paper.classList.contains('zoomed'));
  function openPage(n,scroll=true,record=true){
    n=Math.max(1,Math.min(pages,Math.trunc(n)||1));
    current=n;
    sheet.src=base+String(n).padStart(2,'0')+'.webp';
    sheet.alt='Dissertation page '+n+' of '+pages;
    number.value=n;
    $('#status').textContent=sheet.alt;
    $('#back-page').disabled=n===1;$('#forward-page').disabled=n===pages;
    const active = controls.filter(a=>Number(a.dataset.page)<=n).pop();
    controls.forEach(a=>{if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    paper.scrollLeft=paper.scrollTop=0;
    if(record && location.hash!=='#page-'+n) {
      try{history.replaceState(null,'','#page-'+n)}catch(_){}
    }
    if(scroll)book.scrollIntoView({block:'start',behavior:'instant'});
  }
  function followHash(){
    const m=location.hash.match(/^#page-(\d+)$/);
    if(m) openPage(Number(m[1]),true,false);
  }
  $('#forward-page').onclick=()=>openPage(current+1);
  $('#back-page').onclick=()=>openPage(current-1);
  $('#jump').onsubmit=e=>{e.preventDefault();openPage(+number.value);number.blur()};
  number.addEventListener('change',()=>{if(number.value && number.checkValidity()) openPage(+number.value);else number.value=current;});
  all('a[href^="#page-"]').forEach(a=>a.addEventListener('click',e=>{
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
    e.preventDefault();openPage(Number(a.hash.slice(6)));
  }));
  window.addEventListener('hashchange',followHash);
  document.addEventListener('keydown',e=>{
    if(dlg.open || e.target===number || e.metaKey || e.ctrlKey || e.altKey)return;
    const pos=book.getBoundingClientRect();
    if(pos.top>innerHeight*.5 || pos.bottom<innerHeight*.25)return;
    if(e.key==='ArrowLeft' && current>1)openPage(current-1);
    if(e.key==='ArrowRight' && current<pages)openPage(current+1);
  });
  if(/^#page-\d+$/.test(location.hash)) followHash();
  else openPage(1,false,false);
})();
