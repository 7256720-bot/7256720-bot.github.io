(()=>{
 const dialog=document.querySelector('#enlarge40');
 if(!dialog?.showModal)return;
 const stage=dialog.querySelector('.art40'),image=stage.querySelector('img'),cap=dialog.querySelector('#cap40'),zz=dialog.querySelector('[data-do=zoom]');
 const pictures=Array.from(document.querySelectorAll('main figure img')).filter(p=>!p.closest('.moon-model'));
 let i=0,stack=[],last;
 function scale(z){stage.classList.toggle('large',z);zz.innerText=z?'Zoom out':'Zoom in';zz.setAttribute('aria-pressed',String(z));stage.scrollTo(0,0)}
 function show(index){
  i=(index+stack.length)%stack.length;const p=stack[i];image.src=p.src;image.alt=p.alt;
  cap.textContent=p.alt+'  ·  '+(i+1)+' / '+stack.length;scale(false)
 }
 pictures.forEach(p=>{
  p.tabIndex=0;p.setAttribute('role','button');p.setAttribute('aria-haspopup','dialog');
  p.addEventListener('click',()=>{stack=pictures.filter(z=>!z.hidden);last=p;show(stack.indexOf(p));dialog.showModal()});
  p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();p.click()}}
 });
 dialog.querySelector('[data-do=close]').onclick=()=>dialog.close();
 dialog.onclose=()=>last?.focus({preventScroll:true});
 image.onclick=zz.onclick=()=>scale(!stage.classList.contains('large'));
 dialog.querySelector('[data-do=prev]').onclick=()=>show(i-1);
 dialog.querySelector('[data-do=next]').onclick=()=>show(i+1);
 dialog.onkeydown=e=>{if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)};
 stage.onclick=e=>{if(e.target===stage)dialog.close()};
 let startX,startY;
 stage.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY},{passive:true});
 stage.addEventListener('touchend',e=>{if(stage.classList.contains('large'))return;let x=e.changedTouches[0].clientX-startX; if(Math.abs(x)>Math.max(55,Math.abs(e.changedTouches[0].clientY-startY)*1.35))show(i+(x>0?-1:1))},{passive:true});
 document.querySelector('.pj-start[href="#play"]')?.addEventListener('click',()=>document.querySelector('#play').focus({preventScroll:true}));
})();
