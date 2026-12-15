'use strict'
const gases={
 O:['O₂','Oxygen',466.8],Na:['Na','Sodium',506.4],H:['H₂','Hydrogen',825],He:['He','Helium',488.4],K:['K','Potassium',311.7],Ar:['Ar','Argon',97.2],C:['CO₂','Carbon dioxide',416.4],W:['H₂O','Water',109.7],N:['N₂','Nitrogen',699],Kr:['Kr','Krypton',237],Ne:['Ne','Neon',15.3],S:['SO₂','Sulfur dioxide',345.3],CO:['CO','Carbon monoxide',642],M:['CH₄','Methane',875.1],NO:['NO','Nitric oxide',565],A:['NH₃','Ammonia',1001],E:['C₂H₆','Ethane',886.2]}
const data={
 Mercury:'O:42 Na:29 H:22 He K Ar C W N::69.9 Kr Ne',
 Venus:'C:96 N:3 S Ar W::1097 CO He::642.9 Ne',
 Earth:'N:78 O:21 Ar:1 C W Ne He M Kr H',
 Mars:'C:95 N:3 Ar:1.5 O CO W NO Ne Kr',
 Jupiter:'H:90 He:10 M A E W',Saturn:'H:96 He:3 M E W',
 Uranus:'H:83 He:15 M:2.5',Neptune:'H:80 He:19 M:1'}
const shares=[7/8,1/6,0,.5/6,0,1/3,0,0],names=Object.keys(data)
const $=q=>document.querySelector(q),play=$('#play'),rec=$('#rec'),vol=$('#volume'),rows=$('#rows'),statusEl=$('#status'),canvas=$('canvas'),g=canvas.getContext('2d')
const study=$('#study'),hint=$('#hint')
function resetScreen(){study.pause();study.hidden=true;canvas.hidden=false;hint.textContent='Drag to rotate'}
let index=0,voices=[],ctx,master,analyser,bank=[],mode='',solo=-1,token=0,recording,phase=0,source
const wave=new Float32Array(2048)
function init(){
 if(!ctx){
 ctx=new AudioContext()
 master=ctx.createGain();analyser=ctx.createAnalyser();analyser.fftSize=2048
 master.connect(analyser);analyser.connect(ctx.destination)
 master.gain.value=vol.value/200
 }
 return ctx.resume()
}
function tune(){
 const scale=Math.max(100,voices.reduce((s,v)=>s+v.level,0))
 bank.forEach(({o,a},i)=>{
  o.frequency.setTargetAtTime(voices[i].hz,ctx.currentTime,.012)
  const v=solo<0?voices[i].level/scale:solo===i?1:0
  a.gain.setTargetAtTime(v,ctx.currentTime,.018)
 })
}
function stop(msg='Ready'){
 token++;resetScreen()
 if(recording){recording.onended=null;recording.pause();source.disconnect();recording=null}
 bank.forEach(({o,a})=>{a.gain.setTargetAtTime(0,ctx.currentTime,.012);o.stop(ctx.currentTime+.09);o.onended=()=>{a.disconnect();o.disconnect()}})
 bank=[];mode='';statusEl.textContent=msg
 play.textContent='▶ Live mix';rec.textContent='▶ Original recording'
 rec.setAttribute('aria-pressed','false');play.setAttribute('aria-pressed','false')
}
async function start(next){
 stop();const id=token;parent.postMessage('cosmos-playing','*')
 try{
 mode=next;statusEl.textContent='Loading…'
 const resumed=init()
 if(next==='record'){
 recording=new Audio('audio/'+names[index].toLowerCase()+'.mp3')
 study.src='motion-'+names[index].toLowerCase()+'.mp4'
 study.hidden=false;canvas.hidden=true;study.muted=true;study.loop=true;hint.textContent='Pure Data × TouchDesigner'
 study.play().catch(()=>{if(token===id)resetScreen()})
 source=ctx.createMediaElementSource(recording);source.connect(master)
 recording.onended=()=>stop('Finished')
 await Promise.all([resumed,recording.play()])
 if(id!==token)return
 rec.textContent='■ Stop recording';rec.setAttribute('aria-pressed','true');statusEl.textContent='Original recording'
 }else{
 await resumed;if(id!==token)return
 bank=voices.map(v=>{const o=ctx.createOscillator(),a=ctx.createGain();o.type='sine';o.frequency.value=v.hz;a.gain.value=0;o.connect(a);a.connect(master);o.start();return {o,a}})
 tune();play.textContent='■ Stop mix';play.setAttribute('aria-pressed','true');statusEl.textContent='Live synthesis'
 }
 }catch(e){if(id===token)stop('Playback unavailable. Try again.')}
}
function choose(n){
 const restart=mode;stop();index=n;solo=-1
 const name=names[n];$('#download').href='audio/'+name.toLowerCase()+'.mp3';$('h1').textContent=name
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
 voices=data[name].split(' ').map(spec=>{
 const [k,w,f]=spec.split(':'),[symbol,gas,hz]=gases[k]
 return {symbol,gas,hz:+f||hz,level:w?+w:shares[n]}
 })
 $('#tag').textContent='0'+(n+1)+' / 08   ·   '+voices.length+' voices'
 rows.replaceChildren()
 voices.forEach((v,i)=>{
 const r=document.createElement('div');r.className='row'
 r.innerHTML='<div>'+v.symbol+'<small>'+v.gas+'</small></div>'
 for(const key of ['hz','level']){
 const freq=key==='hz',l=document.createElement('label'),o=document.createElement('span'),input=document.createElement('input')
 input.type='range';input.min=freq?10:0;input.max=freq?1200:100;input.step=freq?0.1:0.001;input.value=v[key]
 input.setAttribute('aria-label',v.gas+(freq?' frequency in Hz':' mix level in percent'))
 function display(){o.textContent=(freq?v.hz.toFixed(1)+' Hz':Number(v.level.toFixed(3))+'%')}
 display();l.append(o,input);r.append(l)
 input.oninput=()=>{v[key]=+input.value;display();if(key==='level'&&solo!==-1){solo=-1;syncSolo()}if(mode!=='live')start('live');else tune()}
 }
 const b=document.createElement('button');b.textContent='S';b.title='Solo '+v.gas;b.setAttribute('aria-label',b.title)
 b.onclick=()=>{solo=solo===i?-1:i;syncSolo();if(mode!=='live')start('live');else tune()}
 r.append(b);rows.append(r)
 })
 syncSolo();if(restart)start(restart)
}
function syncSolo(){rows.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(solo===i)))}
names.forEach((name,n)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>choose(n);$('nav').append(b)})
vol.oninput=()=>{if(master)master.gain.setTargetAtTime(vol.value/200,ctx.currentTime,.02)}
play.onclick=()=>mode==='live'?stop():start('live')
rec.onclick=()=>mode==='record'?stop():start('record')
$('#reset').onclick=()=>choose(index)
window.addEventListener('pagehide',()=>stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
const seed=names.findIndex(x=>x.toLowerCase()===location.hash.slice(1).toLowerCase())
choose(Math.max(0,seed))

window.addEventListener('message',e=>{if(e.source===parent&&e.data==='stop-mix')stop()})
if(window!==parent){
 function size(){parent.postMessage({cosmosHeight:Math.ceil($('main').getBoundingClientRect().height)+4},'*')}
 new ResizeObserver(size).observe($('main'));size()
}
const hues=[[.83,.89,1],[1,.49,.09],[.09,.6,1],[.94,.57,.38],[.94,.68,.38],[1,.81,.52],[.27,.87,.8],[.08,.29,1]]
let stars,which=-1,prev=0,turn=0,energy=0,visible=true,drag=null,tilt=.18
const W=canvas.width,H=canvas.height,frame=g.createImageData(W,H),pixels=frame.data,light=new Float32Array(W*H)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
function seedSphere(n){
 let seed=78311+n*3271
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const rand=()=>rng()+rng()+rng()-1.5
 const count=innerWidth<680?32000:57000
 stars=new Float32Array(count*5)
 for(let j=0;j<count;){
  let y=rng()*2-1,t=rng()*6.283,d=Math.sqrt(1-y*y),x=Math.cos(t)*d,z=Math.sin(t)*d
  const radius=.94+.038*Math.sin(7*x+n+Math.sin(9*y))*Math.cos(8*z)+.025*rand()+.025*Math.sin(15*y+5*z)
  const span=1+Math.floor(62*rng()**3),width=.009+.055*rng()**2
  const intensity=(.28+rng()**2*1.78)*(.75+.35*Math.sin(7*y+5*x+n))
  for(let i=0;i<span&&j<count;i++,j++){
   const l=rand()*width,disperse=rng()<.042?.19:.016
   let a=x+l,b=y+width*rand(),c=z+width*rand()
   a+=.039*Math.sin(13*b+Math.sin(c*16)+n)+.012*Math.cos(47*c+19*b)
   b+=.044*Math.cos(11*c+Math.sin(13*a))+.013*Math.sin(a*45)
   c+=.042*Math.sin(14*a+9*b)+.012*Math.sin(47*b)
   const r=(radius+rand()*disperse)/Math.hypot(a,b,c),k=j*5
   stars[k]=a*r;stars[k+1]=b*r;stars[k+2]=c*r;stars[k+3]=intensity*(.1+2*rng()**4);stars[k+4]=rng()*6.28
  }
 }
 which=n
}
function paint(t){
 if(which!==index)seedSphere(index)
 const h=hues[index],cs=Math.cos(turn),sn=Math.sin(turn),ct=Math.cos(tilt),st=Math.sin(tilt)
 light.fill(0)
 let rms=0
 if(analyser&&mode){analyser.getFloatTimeDomainData(wave);for(let k=0;k<wave.length;k++)rms+=wave[k]*wave[k]}else wave.fill(0)
 energy+=.28*(Math.min(.9,Math.sqrt(rms/wave.length)*5)-energy)
 const time=reduce.matches?0:t*.00046
 const levels=voices.map((v,i)=>solo>=0?+(i===solo):v.level/100)
 const bend=voices.map(v=>Math.log2(v.hz)*1.7)
 const R=H*.418
 for(let j=0,k=0;j<stars.length;j+=5,k++){
  let x=stars[j],y=stars[j+1],z=stars[j+2],p=stars[j+4],i=k%voices.length
  const a=x*cs-z*sn,b=x*sn+z*cs,u=y*ct-b*st,v=b*ct+y*st
  const noise=Math.sin(9*x+4*y+7*z+time+Math.sin(12*y-time*1.6))
  const drift=Math.sin(y*16+bend[i]+p*.22+time*2.4)
  const radius=R*(1+.032*noise+.021*drift+.076*energy*(.4+levels[i])*(drift+noise))
  const X=W*.5+a*radius+noise*6,Y=H*.5+u*radius+drift*4
  if(X<3||X>W-4||Y<3||Y>H-4)continue
  const m=X|0,n=Y|0,ox=X-m,oy=Y-n,q=m+n*W
  let L=stars[j+3]*(.76+.31*v)*(.73+.27*noise)*(.6+levels[i]*1.4+energy*.48)
  if(solo>=0&&i!==solo)L*=.22
  light[q]+=L*(1-ox)*(1-oy);light[q+1]+=L*ox*(1-oy);light[q+W]+=L*(1-ox)*oy;light[q+W+1]+=L*ox*oy
  if(L>.7){const f=L*.12;light[q-1]+=f;light[q+1]+=f;light[q-W]+=f;light[q+W]+=f}
 }
 for(let i=0,j=0;i<light.length;i++,j+=4){
  const d=light[i]*580,white=Math.max(0,d-235)*.31
  pixels[j]=d*h[0]+white;pixels[j+1]=d*h[1]+white;pixels[j+2]=d*h[2]+white;pixels[j+3]=255
 }
 g.putImageData(frame,0,0)
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.66;g.filter='blur(3px)';g.drawImage(canvas,0,0);g.globalAlpha=.52;g.filter='blur(12px)';g.drawImage(canvas,0,0);g.restore()
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;turn+=(e.clientX-drag[0])*.009;tilt+=(e.clientY-drag[1])*.009;drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>drag=null
canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){turn+=e.key==='ArrowLeft'?-.18:.18;e.preventDefault()}}
if('IntersectionObserver'in window)new IntersectionObserver(a=>visible=a[0].isIntersecting).observe(canvas)
function draw(t){
 requestAnimationFrame(draw)
 if(!visible||document.hidden||mode==='record'||t-prev<40)return
 if(!drag&&!reduce.matches)turn+=Math.min(t-prev,80)*.000115
 prev=t;paint(t)
}
requestAnimationFrame(draw)
