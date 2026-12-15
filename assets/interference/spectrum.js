// This is a sketch of the proposed projection, with no measured spectral input.
(()=>{
 const canvas=document.getElementById('spectra'),ctx=canvas?.getContext('2d');if(!ctx)return;
 const slider=document.getElementById('layers'),btn=document.getElementById('hold');
 let running=!matchMedia('(prefers-reduced-motion:reduce)').matches,inView=false,t=.199,raf,last=0;
 const w=()=>canvas.width,h=()=>canvas.height;
 function draw() {
   const W=w(),H=h(),u=+slider.value/100;
   ctx.globalCompositeOperation='source-over';ctx.fillStyle='#03050a';ctx.fillRect(0,0,W,H);
   ctx.globalCompositeOperation='lighter';
   const path=(layer,i,count)=>{
     const f=(i/(count-1)-.5),v=layer?u:0,step=2*Math.PI*(t+(layer?.09:0));
     ctx.beginPath();
     for(let j=0;j<=370;j++){
       let x=j/370,a=x*6.28,fold=0.06*Math.cos(11*a+step)+0.027*Math.sin(23*a-step);
       let envelope=.7+.3*Math.sin(a*1.8+step);
       let y=.48+.095*Math.cos(1.43*a+step)+.064*Math.sin(a*3.5+1.4*step)+.09*Math.pow(2*x-1,2);
       y+=f*(.13+.105*Math.cos(a*2.25-step+f))+.028*Math.sin(6*a+f*3);
       y+=v*envelope*(.16*Math.sin(a*(6.2+f*.7)+f*3+step)+.14*Math.cos(a*4-2*step)+fold+f*.18);
       if(j===0)ctx.moveTo(0,H*y);else ctx.lineTo(W*x,H*y);
     }
   };
   const stroke=(base,amount,glow)=>{
      ctx.strokeStyle='rgba('+base+','+amount*.09+')';ctx.lineWidth=glow*H/85;ctx.stroke();
      ctx.strokeStyle='rgba('+base+','+amount+')';ctx.lineWidth=Math.max(.8,H/640);ctx.stroke();
   };
   for(let j=0;j<19;j++){path(0,j,19);stroke('68,155,255',(.35+.53*Math.pow(Math.sin(j*3.23),2))*(1-.88*u),1.5)}
   const n=6+Math.round(49*u);
   for(let j=0;j<n;j++){path(1,j,n);stroke('248,146,53',(.2+.38*Math.pow(Math.cos(j*.46),2))*Math.min(1,4*u),1)}
   const fade=ctx.createLinearGradient(0,0,W,0);
   fade.addColorStop(0,'#03050a');fade.addColorStop(.11,'#03050a00');fade.addColorStop(.89,'#03050a00');fade.addColorStop(1,'#03050a');
   ctx.globalCompositeOperation='source-over';ctx.fillStyle=fade;ctx.fillRect(0,0,W,H);
 }
 function tick(now){if(!inView||!running)return;raf=requestAnimationFrame(tick);if(now-last<42)return;t+=Math.min(80,now-last)/22000;last=now;slider.value=Math.round(50-49*Math.cos(t*6.283));draw()}
 function update(){cancelAnimationFrame(raf);btn.innerText=running?'Pause':'Play';if(running&&inView){last=performance.now();raf=requestAnimationFrame(tick)}}
 slider.addEventListener('input',()=>{running=false;t=Math.acos(Math.max(-1,Math.min(1,(50-slider.value)/49)))/6.283;update();draw()});btn.onclick=()=>{running=!running;update()};
 new ResizeObserver(()=>{const s=Math.min(1.6,devicePixelRatio);canvas.width=Math.round(canvas.clientWidth*s);canvas.height=Math.round(canvas.clientHeight*s);draw()}).observe(canvas);
 new IntersectionObserver(es=>{inView=es[0].isIntersecting;update()}).observe(canvas);update();
})();
