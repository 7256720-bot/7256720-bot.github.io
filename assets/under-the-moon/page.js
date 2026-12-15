(() => {
  'use strict';
  const $ = (s,root=document)=>root.querySelector(s);
  const all = (s,root=document)=>Array.from(root.querySelectorAll(s));
  const dlg=$('#lightbox');
  if(!dlg || !dlg.showModal)return;
  const area=$('.viewerimage'), photo=$('img',area), label=$('#vlabel'), zoomButton=$('#vzoom');
  let items=[], current=0,origin;
  function zoom(on) {
    area.classList.toggle('big',on);
    zoomButton.innerText=on?'Zoom out':'Zoom in';
    zoomButton.setAttribute('aria-pressed',String(on));
    const board=items[current]?.dataset.document==='true';
    area.scrollLeft=on&&!board?(area.scrollWidth-area.clientWidth)/2:0;
    area.scrollTop=on&&!board?(area.scrollHeight-area.clientHeight)/2:0;
  }
  function show(i){
    current=(i+items.length)%items.length;
    const link=items[current], next=$('img',link);
    photo.src=link.href; photo.alt=next.alt;
    label.textContent=next.alt;
    $('#count').textContent=(current+1)+' / '+items.length;
    zoom(false);
  }
  all('.enlarge').forEach(link=>link.addEventListener('click',event=>{
    if(event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return;
    event.preventDefault();
    origin=link;
    items=all('.enlarge').filter(a=>!a.closest('[hidden]'));
    dlg.showModal();show(items.indexOf(link));
    $('#vclose').focus({preventScroll:true});
  }));
  $('#vclose').onclick=()=>dlg.close();
  $('#vnext').onclick=()=>show(current+1);
  $('#vprev').onclick=()=>show(current-1);
  zoomButton.onclick=area.onclick=()=>zoom(!area.classList.contains('big'));
  dlg.addEventListener('close',()=>{origin?.focus({preventScroll:true});photo.removeAttribute('src');});
  dlg.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();show(current+(e.key==='ArrowLeft'?-1:1));
    }
  });
  let startX=null,startY=null;
  area.addEventListener('touchstart',e=>{
    if(e.touches.length===1){startX=e.touches[0].clientX;startY=e.touches[0].clientY;}
    else startX=null;
  },{passive:true});
  area.addEventListener('touchend',e=>{
    if(startX===null || area.classList.contains('big'))return;
    const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;
    if(Math.abs(dx)>50 && Math.abs(dx)>1.35*Math.abs(dy))show(current+(dx>0?-1:1));
    startX=null;
  },{passive:true});
})();
