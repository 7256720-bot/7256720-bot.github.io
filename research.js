(() => {
 'use strict';
 // Lightweight disclosure interaction. Every statement is transcribed/condensed from the attached research source.
 const dataNode = document.querySelector('#rv-stage-data');
 if(dataNode){
   let data=[];
   try{ data=JSON.parse(dataNode.textContent); }catch(e){ data=[]; }
   const buttons=[...document.querySelectorAll('.rv-step')];
   const label=document.querySelector('.rv-stage-title');
   const desc=document.querySelector('.rv-stage-description');
   const count=document.querySelector('.rv-stage-counter');
   const symbol=document.querySelector('.rv-step-symbol>span');
   const choose=(n, focus=false) => {
     if(!data[n]) return;
     buttons.forEach((b,i)=>{const active=i===n;b.classList.toggle('rv-step-active',active);b.setAttribute('aria-pressed',String(active));});
     label.textContent=data[n].label;
     desc.textContent=data[n].description;
     count.textContent=data[n].number;
     symbol.textContent=data[n].number;
     if(focus)buttons[n].focus();
   };
   buttons.forEach((b,i)=>{
     b.addEventListener('click',()=>choose(i));
     b.addEventListener('keydown',e=>{
       if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
       e.preventDefault();
       const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
       choose(n,true);
     });
   });
   const stepsEl=document.querySelector('.rv-steps');
   if(stepsEl)stepsEl.style.setProperty('--rv-nsteps',Math.min(5,buttons.length));
 }
 // Source figure viewer: open larger without changing figure content; Esc closes natively.
 const imgs=[...document.querySelectorAll('.rv-image-button img')];
 if(imgs.length&&'HTMLDialogElement' in window){
  const modal=document.createElement('dialog');modal.className='rv-lightbox';modal.setAttribute('aria-label','Research figure detail');
  modal.innerHTML='<div class="rv-lightbox-content"><div class="rv-lb-top"><span>RESEARCH FIGURE</span><button class="rv-lb-close" type="button">Close ×</button></div><img class="rv-lb-img" alt=""><div class="rv-lb-caption"></div></div>';
  document.body.append(modal);
  const photo=modal.querySelector('.rv-lb-img'),caption=modal.querySelector('.rv-lb-caption');
  let prevFocus;
  document.querySelectorAll('.rv-image-button').forEach(btn=>btn.addEventListener('click',()=>{
   const img=btn.querySelector('img');prevFocus=btn;photo.src=img.getAttribute('src');photo.alt=img.alt;
   caption.textContent=btn.closest('figure')?.querySelector('figcaption')?.textContent||img.alt;
   modal.showModal();modal.querySelector('button').focus();
  }));
  modal.querySelector('button').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
  modal.addEventListener('close',()=>prevFocus?.focus());
 }
})();
