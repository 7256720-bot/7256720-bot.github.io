(() => {
  const panel = document.querySelector('.crystal-live');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const control = name => panel.querySelector('[name="' + name + '"]');
  const buttons = [...panel.querySelectorAll('[data-scene]')];
  const pause = control('pause');
  let scene = 'installation', rotation = -.38, tilt = -.13, elapsed = 0;
  let point, previous = 0, request = 0, visible = false;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wallClock = new Date();
  function face(x, y, radius, seconds, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, 2 * Math.PI); ctx.stroke();
    const hand = (angle, length, weight) => {
      ctx.lineWidth = weight;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(angle)*length, y - Math.cos(angle)*length); ctx.stroke();
    };
    hand(seconds / 43200 * 2 * Math.PI, radius*.50, 2);
    hand(seconds / 3600 * 2 * Math.PI, radius*.78, 1.5);
    hand(seconds / 60 * 2 * Math.PI, radius*.88, 1);
  }
  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
      canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const bg = ctx.createRadialGradient(width*.52,height*.44,0,width*.5,height*.48,width*.66);
    bg.addColorStop(0,'#123337'); bg.addColorStop(1,'#03090c');
    ctx.fillStyle=bg; ctx.fillRect(0,0,width,height);
    const seconds = wallClock.getHours()*3600 + wallClock.getMinutes()*60 + wallClock.getSeconds() + elapsed;
    if (scene === 'clocks') {
      const cell = Math.min(width/6,height/5.8);
      for (let row=0; row<5; row++) for (let col=0; col<5; col++) {
        const x=width/2+(col-2)*cell, y=height/2+(row-2)*cell;
        const offset = control('mode').value==='linear' ? 0 : 7000*Math.sin(elapsed*.24 + (row+col)*.95);
        face(x,y,cell*.33,seconds+offset,offset===0?'#c8dad8':'#70eddb');
      }
      return;
    }
    const n=Number(control('size').value), scale=Math.min(width*.53,height*.63)/n;
    const cos=Math.cos(rotation), sin=Math.sin(rotation);
    function project(x,y,z) {
      const depth=x*sin+z*cos, vertical=y*Math.cos(tilt)-depth*Math.sin(tilt);
      return [width/2+(x*cos-z*sin)*scale,height*.55+vertical*scale,depth*Math.cos(tilt)+y*Math.sin(tilt)];
    }
    const plates=[];
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) for(let k=0;k<n;k++){
      const x=i-(n-1)/2,y=j-(n-1)/2,z=k-(n-1)/2;
      const phase=control('wave').value==='ripple'?Math.hypot(x,z)*2+j*.5:i*.8+j*.3+k*.7;
      const swing=.65*Math.sin(elapsed*.48+phase);
      plates.push({x,y,z,swing,depth:project(x,y,z)[2]});
    }
    plates.sort((a,b)=>a.depth-b.depth);
    for(const {x,y,z,swing} of plates){
      const [cx,cy]=project(x,y,z), tip=project(x,-n*.75,z);
      ctx.lineWidth=.65;ctx.strokeStyle='rgba(103,199,188,.17)';
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(tip[0],tip[1]);ctx.stroke();
      ctx.beginPath();
      [[-.41,-.34],[.41,-.34],[.41,.34],[-.41,.34]].forEach(([dx,dy],index)=>{
        const a=project(x+dx*Math.cos(swing),y+dy,z+dx*Math.sin(swing));
        if(index===0) ctx.moveTo(a[0],a[1]); else ctx.lineTo(a[0],a[1]);
      });
      ctx.closePath();ctx.fillStyle='rgba(45,166,153,.15)';ctx.fill();
      ctx.strokeStyle='rgba(131,232,216,.5)';ctx.stroke();
      if(control('clock').value==='analog') face(cx,cy,scale*.15,seconds,'#b5efe5');
      else {
        const clock=new Date(wallClock.getTime()+elapsed*1000);
        const label=[clock.getHours(),clock.getMinutes(),clock.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':');
        ctx.fillStyle='#c6f8ef';ctx.font=Math.max(7,scale*.105)+'px monospace';
        ctx.textAlign='center';ctx.fillText(label,cx,cy+2);
      }
    }
  }
  function loop(now) {
    request=0;
    if(!playing || !visible || document.hidden) {previous=0;return;}
    if(previous) elapsed+=Math.min(now-previous,100)/1000*(scene==='installation'?Number(control('speed').value):1);
    previous=now;draw();request=requestAnimationFrame(loop);
  }
  function update(){
    cancelAnimationFrame(request);previous=0;draw();
    pause.textContent=playing?'Pause motion':'Resume motion';
    if(visible && playing && !document.hidden) request=requestAnimationFrame(loop);
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{
    scene=button.dataset.scene;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    panel.querySelectorAll('[data-settings]').forEach(e=>e.hidden=e.dataset.settings!==scene);
    update();
  }));
  pause.addEventListener('click',()=>{playing=!playing;update();});
  panel.addEventListener('input',()=>{panel.querySelector('output').value=control('speed').value+'×';draw();});
  canvas.addEventListener('pointerdown',e=>{if(scene==='installation'){point=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(point){rotation+=(e.clientX-point[0])*.012;tilt=Math.max(-.75,Math.min(.75,tilt+(e.clientY-point[1])*.009));point=[e.clientX,e.clientY];draw();}});
  canvas.addEventListener('lostpointercapture',()=>{point=null;});
  canvas.addEventListener('keydown',e=>{if(scene==='installation' && ['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rotation+=e.key==='ArrowLeft'?-.12:.12;draw();}});
  new ResizeObserver(draw).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(canvas);
  document.addEventListener('visibilitychange',update);
  update();
})();
