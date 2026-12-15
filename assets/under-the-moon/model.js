/* Under the Moon · Rong Shi. Local, progressively enhanced STL study. */
(() => {
  'use strict';
  const host = document.querySelector('.moon-model');
  if (!host || host.dataset.moonReady) return;
  host.dataset.moonReady = 'true';
  const base = new URL('.',document.currentScript.src);
  const asset = file => new URL(file,base).href;
  const styles = document.createElement('style');
  styles.textContent = `
  .moon-model{position:relative;isolation:isolate;overflow:hidden;width:100%;height:var(--model-height,clamp(310px,68vh,805px));height:var(--model-height,clamp(310px,68svh,805px));color:#eee;background:#0c0c0e;font:400 14px/1.2 Arial,Helvetica,sans-serif;letter-spacing:0;container-type:inline-size}
  .moon-model .mm-stage{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
  .moon-model .mm-stage>canvas,.moon-model .mm-stage>img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;max-height:none;object-fit:contain;border:0;border-radius:0}
  .moon-model .mm-stage>img{pointer-events:none;mask-image:linear-gradient(to right,transparent,#000 5%,#000 95%,transparent)}
  .moon-model .mm-stage>canvas{cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;outline-offset:-3px}
  .moon-model .mm-stage>canvas:active{cursor:grabbing}
  .moon-model .mm-stage>canvas:focus-visible,.moon-model button:focus-visible{outline:2px solid #fff}
  .moon-model button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:44px;width:auto;height:auto;border:none;outline-offset:1px;background:none;border-radius:0;box-shadow:none;color:#c7c7c7;font:inherit;letter-spacing:inherit;padding:0;cursor:pointer;text-transform:none;touch-action:manipulation}
  .moon-model button:hover,.moon-model button[aria-pressed="true"]{color:#fff}
  .moon-model .mm-tabs,.moon-model .mm-tools,.moon-model .mm-help{position:absolute;z-index:1;display:flex;align-items:center;gap:18px;left:clamp(15px,2.5vw,36px);margin:0}
  .moon-model .mm-tabs{top:12px;padding:0 8px;background:rgba(12,12,14,.74);border-radius:2px}
  .moon-model .mm-tabs button{position:relative;color:#acacac}
  .moon-model .mm-tabs button[aria-pressed="true"],.moon-model .mm-tabs button:hover{color:white}
  .moon-model .mm-tabs button[aria-pressed="true"]:after{content:"";position:absolute;bottom:5px;inset-inline:0;height:1px;background:currentColor}
  .moon-model .mm-help{bottom:14px;height:44px;font:inherit;color:#dadada;pointer-events:none;padding:0 8px;text-shadow:0 1px 5px #000}
  .moon-model .mm-tools{bottom:14px;left:auto;right:clamp(15px,2.5vw,36px);gap:0;background:#161617dc;border:1px solid #ffffff33;border-radius:30px;padding:0 3px}
  .moon-model .mm-tools button{width:44px;border-radius:50%;color:#eee}
  .moon-model .mm-tools button:disabled{opacity:.45;cursor:default}
  .moon-model .mm-tools button:hover:not(:disabled){background:#ffffff16}
  .moon-model .mm-tools svg{display:block;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
  .moon-model .mm-stage>[hidden],.moon-model [hidden]{display:none!important}
  @media(max-width:700px){.moon-model{height:var(--model-height,min(62svh,max(320px,111vw)))}}
  @media(max-height:480px){.moon-model{height:min(75svh,350px)}}
  @container (max-width:650px){
    .moon-model .mm-tabs{top:4px}
    .moon-model .mm-help,.moon-model .mm-tools{bottom:9px}
    .moon-model .mm-stage{top:40px;height:calc(100% - 92px);mask-image:linear-gradient(to bottom,transparent,#000 4%,#000 98%,transparent)}
  }
  @container (max-width:420px){
    .moon-model .mm-tabs{left:50%;transform:translateX(-50%);gap:14px;white-space:nowrap;font-size:12px}
    .moon-model .mm-help{font-size:12px;left:4px}
    .moon-model .mm-tools{right:8px}
  }
  @container (max-width:308px){.moon-model .mm-help{display:none}.moon-model .mm-tabs{gap:11px;padding:0}}
  @container (max-width:232px){.moon-model .mm-tabs{font-size:11px;gap:7px}}
  
  `;
  document.head.append(styles);
  host.innerHTML = `
    <div class="mm-stage">
      <img alt="Eight hexagonal screens around a glowing lunar sphere, seen from the gallery entrance." src="${asset('gallery-front.webp')}" loading="lazy">
      <canvas tabindex="0" hidden aria-label="Explore the installation in 3D. Drag or use arrow keys to rotate, plus and minus to zoom, Home to reset."></canvas>
    </div>
    <div class="mm-tabs" role="group" aria-label="Model view">
      <button type="button" aria-pressed="true">Gallery</button>
      <button type="button" aria-pressed="false">At scale</button>
      <button type="button" aria-pressed="false">Core detail</button>
    </div>
    <div class="mm-help" hidden>Drag to rotate</div>
    <div class="mm-tools" role="group" aria-label="Model controls" hidden>
      <button type="button" aria-label="Zoom out" title="Zoom out"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14"/></svg></button>
      <button type="button" aria-label="Zoom in" title="Zoom in"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14M10 3v14"/></svg></button>
      <button type="button" aria-label="Reset view" title="Reset view"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.1 3v5h5M3.2 8A7.1 7.1 0 1 1 4 14"/></svg></button>
    </div>`;
  let canvas = host.querySelector('canvas');
  const poster = host.querySelector('img');
  const tools = host.querySelector('.mm-tools'), help = host.querySelector('.mm-help');
  const [outButton,inButton,resetButton] = tools.querySelectorAll('button');
  const tabs = Array.from(host.querySelectorAll('.mm-tabs button')).reverse();
  let resize, view=2, room=true, angle, tilt, zoom, draw, frame=0, panX=0, panY=0;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  const stills=[
    ['sphere-open.webp','A cutaway of the rocky sphere with glowing glass tubes and a central light.'],
    ['sphere-scale.webp','The lunar installation and visitor at human scale.'],
    ['gallery-front.webp','Eight hexagonal screens around a glowing lunar sphere, seen from the gallery entrance.']
  ];
  function queue(){
    if(draw&&!frame)frame=requestAnimationFrame(()=>{frame=0;if(draw)draw()});
  }
  function reset(){
    angle=room ? .098 : view===0 ? .309 : .008;
    tilt=room ? .158 : view===0 ? .173 : .157;
    zoom=1;panX=panY=0;
    outButton.disabled=inButton.disabled=false;
    queue();
  }
  function mode(value){
    view=value;room=view===2;
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===view)));
    if(!poster.hidden){
      poster.src=asset(stills[view][0]);
      poster.alt=stills[view][1];
    }
    reset();
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>mode(i));
  reset();

  // GPU-free inspection keeps the high-resolution stills, keyboard,
  // drag, zoom and reset controls. No simulated turntable or stale images.
  function fallback(){
    if(host.dataset.moonRender==='stills')return;
    host.dataset.moonRender='stills';
    const next=canvas.cloneNode(false);
    canvas.replaceWith(next);canvas=next;
    canvas.style.background='transparent';
    poster.hidden=false;

    help.textContent='Drag to browse';
    canvas.setAttribute('aria-label','Use left and right arrows to switch views, plus and minus to zoom, drag to pan, Home to reset.');
    draw=()=>{
      const dx=canvas.clientWidth*(zoom-1)*.5,dy=canvas.clientHeight*(zoom-1)*.5;
      panX=clamp(panX,-dx,dx);panY=clamp(panY,-dy,dy);
      poster.style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';
      outButton.disabled=zoom<=1;inButton.disabled=zoom>=3;
      canvas.style.touchAction=zoom>1 ? 'none' : 'pan-y';
      help.textContent=zoom>1?'Drag to pan':'Drag to browse';
    };
    mode(view);
    controls(null);
  }
  // The original study supplies the shell, light, plinth and spectator.
  // The following small sweeps add the interior tubing and turned fittings.
  function fittings(vertices,indices,groups){
    const points=[], faces=[[],[],[],[]];
    const origin=[.31693,-.1181,1.19923], tau=Math.PI*2;
    const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
    const sub=(a,b)=>add(a,b,-1);
    const unit=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    function vertex(p,n,a=1,b=1){
      const idx=(vertices.length+points.length)/8;
      points.push(...p,...n,a,b);
      return idx;
    }
    function quad(dst,a,b,c,d){dst.push(a,b,c,c,d,a)}
    function sweep(path,profile,sides,kind){
      const start=(vertices.length+points.length)/8;
      let basis;
      for(let i=0;i<path.length;i++){
        const left=Math.max(0,i-1),right=Math.min(path.length-1,i+1);
        const diff=sub(path[right],path[left]),axis=unit(diff);
        const slope=-(profile[right]-profile[left])/(Math.hypot(...diff)||1);
        if(!basis)basis=Math.abs(axis[2])>.92?[1,0,0]:[0,0,1];
        const tangent=unit(cross(axis,basis));
        basis=unit(cross(tangent,axis));
        for(let j=0;j<sides;j++){
          const t=j*tau/sides;
          const n=add(add([0,0,0],basis,Math.cos(t)),tangent,Math.sin(t));
          const idx=vertex(add(path[i],n,profile[i]),unit(add(n,axis,slope)));
          if(i>0){
            const next=start+i*sides+(j+1)%sides;
            quad(faces[kind],idx-sides,next-sides,next,idx);
          }
        }
      }
    }
    const ferrule=[[-1,.59],[-.96,.96],[-.8,1],[-.68,.93],[-.59,.78],[-.48,.87],[.48,.87],[.59,.78],[.68,.93],[.8,1],[.96,.96],[1,.59]];
    function lathe(p,axis,length,radius,profile=ferrule,sides=16){
      sweep(profile.map(row=>add(p,axis,row[0]*length)),profile.map(row=>row[1]*radius),sides,1);
    }
    const yaw=.39;
    const face=(x,z,depth)=>add(origin,[Math.cos(yaw)*x+Math.sin(yaw)*depth,Math.sin(yaw)*x-Math.cos(yaw)*depth,z]);
    // Bent glass channels follow the spherical inner wall. Subdivide the
    // bends twice so the fillets stay smooth in the close inspection view.
    function tube(control,depth,radius,clamps){
      let path=control.map(([x,z])=>face(x,z,Math.sqrt(Math.max(.004,depth*depth-x*x-z*z))));
      for(let pass=0;pass<2;pass++){
        const smooth=[path[0]];
        for(let i=1;i<path.length;i++){
          const p=path[i-1],q=path[i];smooth.push(add(p,sub(q,p),.25),add(p,sub(q,p),.75));
        }
        path=smooth.concat([path[path.length-1]]);
      }
      sweep(path,path.map(()=>radius),20,0);
      for(const fraction of clamps){
        const idx=clamp(Math.round(fraction*(path.length-1)),1,path.length-2);
        const axis=unit(sub(path[idx+1],path[idx-1]));
        lathe(path[idx],axis,.009,radius*1.33);
      }
    }
    tube([[-.464,.006],[-.32,.006],[-.22,.006],[-.18,.039],[-.147,.127],[-.064,.192],[.038,.207],[.141,.16],[.198,.09],[.243,.018],[.295,.006],[.46,.006]],.412,.0145,[.21,.69,.87]);
    tube([[-.46,-.041],[-.29,-.041],[-.215,-.041],[-.187,-.135],[-.12,-.193],[-.025,-.218],[.074,-.208],[.18,-.155],[.211,-.052],[.254,-.041],[.46,-.041]],.412,.0145,[.24,.63,.82]);
    tube([[-.405,.064],[-.309,.064],[-.267,.096],[-.238,.196],[-.164,.259],[-.058,.278],[.005,.326],[.014,.453]],.431,.016,[.25,.76]);
    tube([[.46,.064],[.311,.064],[.267,.09],[.215,.207],[.163,.254],[.076,.267],[.032,.325],[.036,.453]],.431,.016,[.23,.75]);
    tube([[-.334,-.26],[-.302,-.164],[-.27,-.102],[-.237,-.104],[-.21,-.219],[-.12,-.267],[-.067,-.333],[-.06,-.461]],.42,.014,[.33,.81]);
    tube([[.408,-.063],[.336,-.068],[.285,-.091],[.233,-.187],[.167,-.228],[.064,-.262],[.011,-.305],[.002,-.44]],.423,.014,[.28,.71]);
    tube([[-.45,.001],[-.264,.001],[-.186,.001],[-.102,.003],[-.062,.022],[-.033,.089],[.009,.115],[.139,.115],[.17,.073],[.191,.026],[.235,.001],[.46,.001]],.307,.012,[.23,.72]);
    tube([[-.44,-.038],[-.158,-.038],[-.076,-.039],[-.031,-.065],[-.012,-.114],[.033,-.142],[.078,-.149],[.086,-.249],[.108,-.369]],.3,.012,[.27,.77]);
    tube([[-.443,.09],[-.364,.159],[-.306,.261],[-.157,.361],[.003,.39],[.146,.358],[.253,.308],[.316,.225],[.341,.13],[.326,.066],[.28,.064]],.453,.014,[.34,.59,.89]);
    tube([[.44,-.056],[.338,-.061],[.319,-.156],[.264,-.236],[.145,-.313],[.029,-.36],[-.115,-.353],[-.192,-.329],[-.33,-.165],[-.368,-.119],[-.435,-.116]],.45,.014,[.27,.47,.74]);
    const up=[0,0,1],base=[.327,-.122,0];
    const radial=a=>[Math.cos(a),Math.sin(a),0];
    // Machine the three equatorial rails as continuous chamfered arcs.
    // A small gap at the front leaves sightlines into the glass core.
    const arcStart=-.43,arcEnd=3.91;
    const section=[[-.009,-.008],[-.008,-.011],[.008,-.011],[.011,-.008],[.011,.008],[.008,.011],[-.008,.011],[-.009,.008]];
    for(const level of [1.157,1.20,1.243]){
      const first=(vertices.length+points.length)/8;
      const intervals=144;
      for(let i=0;i<=intervals;i++){
        const angle=arcStart+(arcEnd-arcStart)*i/intervals;
        const direction=radial(angle);
        const start=first+i*section.length;
        section.forEach(([x,z],j)=>{
          const center=add(add(base,direction,.584+x),up,level+z);
          const idx=vertex(center,unit(add(add([0,0,0],direction,x),up,z*.47)));
          if(i>0){
            const next=start+(j+1)%section.length;
            quad(faces[3],idx-section.length,next-section.length,next,idx);
          }
        });
      }
      for(const a of [arcStart,arcEnd]){
        const direction=radial(a);
        const clamp=add(add(base,direction,.584),up,level);
        lathe(clamp,up,.015,.018);
        lathe(clamp,direction,.029,.008);
        lathe(add(clamp,direction,-.061),direction,.059,.006,[[-1,.7],[-.89,1],[.87,1],[1,.7]]);
      }
    }
    for(const a of [arcStart,arcEnd]){
      lathe(add(add(base,radial(a),.584),up,1.2),up,.071,.007,[[-1,.7],[-.93,1],[.93,1],[1,.7]]);
    }
    // The rod pitch follows the original suspension. Collars, foot plates,
    // turned end caps and fasteners are separate meshes, visible in profile.
    for(const a of [-.21,.6,1.49,2.31,3.03,3.86]){
      const post=add(base,radial(a),.644);
      lathe(add(post,up,1.01),up,.986,.0057,[[-1,.83],[-.996,1],[.996,1],[1,.83]]);
      for(const h of [.048,.55,.922,1.45,1.973])lathe(add(post,up,h),up,.029,.015);
      lathe(add(post,up,.021),up,.015,.038,[[-1,.99],[-.75,1],[-.58,.98],[-.38,.91],[.37,.87],[.7,.7],[1,.33]],24);
      for(const z of [1.157,1.20,1.243]){
        lathe(add(post,up,z),up,.017,.012);
        lathe(add(add(post,up,z),radial(a),-.029),radial(a),.042,.006);
      }
    }
    // A rolled lip catches the narrow strip lights.
    lathe(base,up,.029,.735,[[.15,.995],[.21,1],[.36,1],[.45,.999],[.54,.993],[.55,.979],[.42,.977],[.2,.977]],144);
    // Reuse the display vertices and their spare shade channels for UVs.
    // The black bevel runs round all six edges and has a solid rear panel.
    const read=(index,offset=0)=>Array.from(vertices.subarray(index*8+offset,index*8+offset+3));
    // The original room model intersected the floor. Keep its individual
    // screen shapes and the eight film tiles, refitting them to a curved,
    // staggered suspension with a narrow seam around each panel.
    const layout=[[0,1],[1,2],[0,3],[-1,2],[-1,0],[1,0],[-2,1],[2,1]];
    for(let i=0;i<8;i++){
      const index=indices[groups[8].start/4+i*12], sourceN=unit(read(index,3));
      const sourceU=unit(cross(up,sourceN)),sourceV=cross(sourceN,sourceU);
      const sourceCenter=add(read(index),sub(read(index+3),read(index)),.5);
      const [column,row]=layout[i];
      const a=column*.401;
      const n=[-Math.sin(a),-Math.cos(a),0.],u=unit(cross(up,n)),v=cross(n,u);
      const radius=.935, halfH=Math.sqrt(3)/2*radius;
      const middle=[.317+3.69*Math.sin(a),-1.545+3.69*Math.cos(a),.97+row*.85];
      const points=Array.from({length:6},(_,j)=>{
        const d=sub(read(index+j),sourceCenter);
        const x=d.reduce((sum,val,k)=>sum+val*sourceU[k],0);
        const y=d.reduce((sum,val,k)=>sum+val*sourceV[k],0);
        const vertex=add(add(middle,u,Math.round(x*2/1.19)*radius/2),v,Math.round(y/1.02)*halfH);
        vertices.set(vertex,(index+j)*8);
        vertices.set(n,(index+j)*8+3);
        return vertex;
      });
      const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      const outer=[],back=[],rear=vertex(add(middle,n,-.064),n.map(k=>-k));
      for(let j=0;j<6;j++){
        const delta=sub(points[j],middle);
        const x=clamp(.5+dot(delta,u)/(radius*2.03),.018,.982);
        const y=clamp(.5-dot(delta,v)/(radius*2.03),.018,.982);
        vertices[(index+j)*8+6]=(i%4+x)/4;
        vertices[(index+j)*8+7]=(Math.floor(i/4)+y)/2;
        const edge=add(add(points[j],delta,.019),n,.009);
        outer.push(vertex(edge,unit(add(n,delta,.55))));
        back.push(vertex(add(edge,n,-.073),unit(add(delta,n,-1))));
      }
      // Two fine suspension wires per column terminate at the overhead rig.
      if(i===2||i===1||i===3||i>5){
        for(const j of [0,5]){
          const p=add(points[j],n,-.034);
          sweep([p,add(p,up,4.4)],[.003,.003],6,2);
          sweep([p,add(p,up,.011),add(p,up,.048),add(p,up,.053)],[.011,.014,.014,.007],10,2);
        }
      }
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        quad(faces[2],index+j,outer[j],outer[k],index+k);
        quad(faces[2],outer[j],back[j],back[k],outer[k]);
        faces[2].push(rear,back[k],back[j]);
      }
    }
    const all=new Float32Array(vertices.length+points.length);
    all.set(vertices);all.set(points,vertices.length);
    const tris=new Uint32Array(indices.length+faces.reduce((sum,f)=>sum+f.length,0));
    tris.set(indices);
    let offset=indices.length;
    for(const group of faces){
      groups.push({n:group.length,start:offset*4});tris.set(group,offset);offset+=group.length;
    }
    return [all,tris];
  }
  function init(gl,base64,atlas){
    const source = atob(base64);
    const raw = new Uint8Array(source.length);
    for(let i=0;i<source.length;i++)raw[i]=source.charCodeAt(i);
    const bytes = new DataView(raw.buffer);
    const count=bytes.getUint32(0,true);
    const groups=[];
    let length=0;
    for(let i=0;i<9;i++){
      const n=bytes.getUint32(4+i*4,true);
      groups.push({n,start:length*4});
      length+=n;
    }
    const attributes = new Float32Array(count*8), indices = new Uint32Array(length);
    let at=40;
    for(let i=0,j=0;i<count;i++){
      for(let k=0;k<3;k++){attributes[j++]=bytes.getInt16(at,true)/3900;at+=2}
      for(let k=0;k<3;k++)attributes[j++]=bytes.getInt8(at++)/127;
      attributes[j++]=raw[at++]/255;attributes[j++]=raw[at++]/255;
    }
    for(let i=0,value=0;i<length;i++){
      let code=0,step=0,b;
      do{ b=raw[at++];code|=(b&127)<<step;step+=7; }while(b&128);
      value+=(code>>>1)^-(code&1);
      indices[i]=value;
    }
    const program=gl.createProgram();
    function compile(type,src){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,`precision highp float;
attribute vec3 position, normal;
attribute vec2 shadow;
uniform vec3 center, rightward, upward, eye;
uniform vec2 screen, offset;
uniform highp int material;
uniform float distanceToEye;
varying vec3 pos, norm;
varying vec2 ambient;
void main(){
  vec3 p = position - center;
  if(material==13) p.z-=position.z*2.;
  float z = dot(eye,p);
  float w = 1.0-z/distanceToEye;
  gl_Position=vec4(dot(rightward,p)*screen.x,dot(upward,p)*screen.y,-z/15.0,w);
  gl_Position.xy+=offset*w;
  if(material==14)gl_Position=vec4(position.xy/8.27,.9999,1.);
  pos=position;
  norm=normal;
  ambient=shadow;
}
`);
    compile(gl.FRAGMENT_SHADER,`precision highp float;
varying vec3 pos, norm;
varying vec2 ambient;
uniform vec3 eye, center;
uniform float distanceToEye;
uniform highp int material;
uniform float exhibit;
uniform vec2 viewportSize;
uniform sampler2D rock,art;
const vec3 core=vec3(.31693,-.1181,1.19923);
const vec3 key=vec3(-.505,-.349,.789);
const vec3 amber=vec3(1.,.579,.24);
const vec3 moonlight=vec3(.84,.904,1.);
const vec3 dark=vec3(.049,.049,.056);
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float glow(vec2 p,float w){return exp(-dot(p,p)/(w*w));}
float sparkle(vec3 r,vec3 d,float g){return pow(sat(dot(r,normalize(d))),g);}
float strip(float d,float width){return 1.-smoothstep(.0,width,abs(d));}
// Environment lighting: reflected softboxes, pin lights and floor bounce.
vec3 studio(vec3 r){
  float top=sparkle(r,vec3(-.42,-.38,.79),15.)+.65*sparkle(r,vec3(.62,.21,.78),21.);
  float side=strip(r.x+.62,.061)+strip(r.x-.84,.035)+.37*strip(r.x-.71,.12);
  float bands=strip(r.z-.34,.095)+.6*strip(r.z+.16,.055)+.55*strip(r.z-.61,.038);
  float spots=sparkle(r,vec3(.63,-.31,.47),128.)+sparkle(r,vec3(-.85,.11,.31),98.);
  return vec3(.047)+vec3(.88,.84,.77)*(.93*top+.48*side+.83*bands+1.5*spots)
    +moonlight*(.28*sparkle(r,vec3(.0,.62,.18),6.)+.092*sat(-r.z));
}
vec3 limitLight(vec3 c){
  return min(c,vec3(.79))+.21*(1.-exp(-max(c-.79,vec3(.0))*4.76));
}
vec3 studioWall(){
  vec2 uv=2.*gl_FragCoord.xy/viewportSize-1.;
  float pool=glow((uv-vec2(-.15,-.08))*vec2(.87,1.28),.72);
  float bounce=glow((uv-vec2(.18,.03))*vec2(1.,.85),.64);
  return dark+vec3(.100,.101,.115)*pool+vec3(.064,.036,.017)*bounce;
}
void main(){
  if(material==14){
    gl_FragColor=vec4(studioWall(),1.);
    return;
  }
  vec3 v=normalize(eye*distanceToEye+center-pos);
  vec3 n=normalize(norm);
  if(!gl_FrontFacing)n=-n;
  vec3 r=reflect(-v,n);
  vec3 d=pos-core;
  vec3 rad=normalize(d);
  vec3 projected=d-dot(d,v)*v;
  float shaft=exp(-dot(projected,projected)*14.);
  float rim=1.-sat(dot(v,n));
  float lit=sat(dot(n,key)),ao=ambient.x,shine=ambient.y;
  float sky=.5+.5*n.z;
  float inside=sat(-dot(rad,n));
  float alpha=1.;
  vec3 c=dark;
  if(material==0||material==1){
    vec2 f=pos.xy-vec2(1.32,-.945);
    float shade=1.-.52*glow(d.xy-vec2(.48,.26),.69)-.62*glow(f-vec2(.17,.12),.28);
    float feet=.91*glow((f-vec2(-.061,-.071))*vec2(1.,1.3),.095)+.93*glow((f-vec2(.051,.099))*vec2(1.,1.3),.093);
    float radius=length(d.xy-vec2(.01,-.004));
    float brush=texture2D(rock,d.xy*vec2(.034,2.1)).a-.5;
    if(material==0){
      float pool=glow(d.xy,3.08);
      vec2 mirror=d.xy+v.xy*(.94/max(.21,v.z));
      float contact=smoothstep(.70,.82,radius)*(1.-.15*glow(d.xy,.91));
      float edge=smoothstep(.64,1.0,radius);
      vec2 towards=normalize(vec2(v.x+.0001,v.y+.0001));
      vec2 polished=vec2(dot(d.xy,vec2(-towards.y,towards.x)),dot(d.xy,towards));
      float ellipse=glow(polished*vec2(1.,.46)-vec2(0.,.37),.55);
      float screens=exhibit*glow((d.xy-vec2(.0,1.7))*vec2(.48,1.9),1.59);
      float visitor=glow((f-vec2(.28,.24))*vec2(.9,2.),.50);
      c+=vec3(.165,.158,.153)*pool*max(.01,shade)*(1.-.92*feet)*contact;
      c+=vec3(.092,.103,.127)*screens;
      c+=vec3(.026,.027,.034)*glow(d.xy-vec2(-1.,1.),2.9);
      c+=amber*.092*ellipse*edge;
      c*=1.-.55*visitor;
      c*=1.-.24*glow(f,.16);
      c+=vec3(.7,.71,.78)*brush*.024*pool;
      float spec=glow(mirror*vec2(1.,.26),.53);
      float line=glow(vec2(dot(d.xy,vec2(v.y,-v.x)),radius-.78),.38);
      c+=amber*(.104*line+.13*spec)*contact*(1.+.5*brush);
      c+=vec3(.024*brush*pool*contact);
      c+=vec3(.042,.039,.043)*glow(d.xy-vec2(0.,2.32),4.7);
      c=mix(c,studioWall(),smoothstep(2.95,6.75,radius));
    }else{
      vec3 target=d+max(.0,(1.2-pos.z)/max(.05,r.z))*r;
      float reflectOrb=exp(-dot(target,target)*2.5);
      float circular=texture2D(rock,vec2(radius*1.97,.6)).a-.5;
      c=vec3(.83,.649,.432)*(.155+.18*sky+.11*lit+.11*brush+.083*circular+studio(r)*.13)*(.55+.45*shade)*(1.-reflectOrb*.46);
      float satin=glow((d.xy-vec2(.03,-.29))*vec2(2.,.78),.47);
      c+=vec3(.202,.169,.12)*satin;
      c+=amber*(.14*glow(d.xy,.53)+.27*glow(d.xy-vec2(.0,-.48),.29));
      c+=vec3(.97,.87,.75)*(.14*rim*rim+.13*strip(radius-.705,.005));
      c*=.52+.36*ao;
    }
  }else if(material==8){
    vec3 image=texture2D(art,ambient).rgb;
    float falloff=1.-.17*rim;
    float source=glow(d.xz,.83);
    float spot=glow(d.xz,.31);
    float gleam=strip(r.x-.639,.236);
    c=vec3(.025,.028,.036)+vec3(.953,.973,1.)*pow(image,vec3(1.05))*1.10*falloff;
    c+=amber*(.097*source+.36*spot);
    c+=moonlight*(.037*gleam+.093*rim*rim);
    c*=.77+.23*smoothstep(.0,.53,pos.z);
  }else if(material==13){
    // Draw the screen faces below the plane as a low-contrast, softly
    // filtered reflection. The blur increases with distance from the floor.
    float lift=pos.z;
    vec3 image=texture2D(art,ambient,2.35+lift*.8).rgb;
    float sheen=.62+.38*texture2D(rock,pos.xz*vec2(.32,7.)).a;
    c=vec3(.118,.134,.16)+moonlight*image;
    vec2 uv=abs(fract(ambient*vec2(4.,2.))-.5)*2.03;
    float hex=max(uv.y,.8660254*uv.x+.5*uv.y);
    float penumbra=1.-smoothstep(.59-lift*.15,.88,hex);
    alpha=sheen*.47*exp(-lift*1.23)*penumbra;
  }else if(material==11){
    c=vec3(.013,.015,.019)+.11*studio(r)+.029*rim;
  }else if(material==2||material==10||material==12){
    float glint=strip(r.y-.32,.045)+strip(r.z-.14,.041);
    float seam=strip(fract(pos.z*27.8+.02)-.5,.045);
    vec3 metal=material==12?vec3(.48,.442,.399):vec3(.946,.727,.492);
    vec3 reflected=studio(r)*.89+.39*glint;
    float bounce=sparkle(r,-rad,7.);
    c=metal*(.057+.078*lit+.107*sky+.19*rim*rim+reflected)*(.32+.68*ao);
    c+=amber*(.37*bounce+.24*inside+.032*rim);
    if(material==12)c+=vec3(.082,.069,.06)*seam;
    if(material==10)c+=amber*.108*sat(1.4-length(d));
  }else if(material==4){
    // Triplanar tangent slopes follow the STL, including its cut face.
    // The source study baked in a wide belt shadow. Rebuild the contact
    // shadow at the much finer pitch of the three replacement rails.
    float latitude=abs(d.z);
    float exterior=smoothstep(.06,.42,dot(rad,n));
    float relief=exterior*(1.-smoothstep(.09,.203,latitude));
    ao=mix(ao,.91-.082*strip(latitude,.069),relief);
    shine=mix(shine,.91-.24*strip(latitude,.096),relief);
    vec3 weight=pow(abs(n),vec3(4.));
    weight/=max(.001,dot(weight,vec3(1.)));
    vec3 p=d*2.82;
    vec4 a=texture2D(rock,p.yz),b=texture2D(rock,p.xz+.35),e=texture2D(rock,p.xy+.62);
    vec4 dust=texture2D(rock,vec2(d.x+.61*d.z,d.y-.68*d.z)*4.3);
    vec4 grit=texture2D(rock,vec2(d.z+.79*d.y,d.x-.43*d.y)*10.63);
    vec3 slope=weight.x*vec3(0.,a.rg-.5)+weight.y*vec3(b.r-.5,0.,b.g-.5)+weight.z*vec3(e.rg-.5,0.);
    float cavity=dot(weight,vec3(a.b,b.b,e.b));
    cavity=mix(cavity,.82,inside*.91);
    float grain=dot(weight,vec3(a.a,b.a,e.a))-.5;
    vec3 stone=normalize(n+1.57*slope+1.06*vec3(dust.rg-.5,grit.a-.5));
    float bounced=sat(-dot(rad,stone));
    float cover=sat((.52-length(d))*25.);
    float keyLight=sat(dot(key,stone));
    float light=.154+.116*sky+.435*keyLight*(.31+.69*shine)+.098*rim*rim;
    float mineral=.61+.42*cavity+.29*(dust.b-.76)+.39*grain+.23*(grit.a-.5);
    c=vec3(.82,.752,.69)*light*min(1.,.27+.9*ao);
    c+=moonlight*(.27*sparkle(stone,vec3(.78,.55,.49),3.)+.065*rim*rim)*ao;
    c*=mineral*(.71+.35*cavity);
    c+=amber*(.061*cover+.51*bounced)*(.21+.79*mineral)*(.35+.65*shaft);
    c+=vec3(.91,.491,.26)*inside*.43*shaft;
  }else if(material==5){
    vec2 q=vec2(d.x+.56*d.z,d.z-.63*d.y);
    vec4 cell=texture2D(rock,q*1.35);
    vec4 spark=texture2D(rock,q*4.3+.023*cell.rg);
    float filament=.74*abs(cell.r-.5)+1.43*abs(cell.g-.5)+.88*abs(spark.r-.5)+.43*(spark.a-.5);
    c=vec3(1.27,.889,.563)+vec3(.7,.67,.77)*filament-vec3(.0,.123,.15)*rim*rim;
    c+=vec3(.29,.12,.11)*strip(dot(v,n),.09);
  }else if(material==6){
    float halo=sq(rim);
    float slacks=smoothstep(.61,.67,pos.z);
    float textureGrain=texture2D(rock,(pos.xz+.51*pos.y)*4.).a;
    c=mix(vec3(.48,.464,.412),vec3(.281,.296,.316),slacks)*(.18+.21*sky+.36*lit*shine+.115*halo)*(.23+.77*ao);
    c+=moonlight*(.081*sparkle(n,vec3(.71,.68,.41),3.)+.054*halo);
    c+=amber*(.124*inside+.215*sparkle(n,-rad,5.)*rim)*ao;
    c*=.9+.18*textureGrain;
    c+=vec3(.082,.077,.072)*(1.-smoothstep(.045,.076,pos.z));
  }else if(material==7){
    // Front skin only, preserving the hollow space around the pipes.
    vec3 reflectors=studio(r);
    float fresnel=pow(rim,3.);
    c=amber*(.38+.96*shaft)+vec3(.048,.054,.061)+moonlight*fresnel+.4*reflectors;
    float arc=strip(r.z+.24,.024)+strip(r.z-.68,.038)+strip(r.x-.49,.061);
    c+=vec3(.98,.901,.75)*arc*(.3+.7*rim);
    alpha=.110+.096*shaft+.39*fresnel+.204*reflectors.g+.26*arc;
  }else if(material==9){
    float fresnel=sq(rim);
    vec3 reflection=studio(r);
    float light=strip(rim-.42,.144)+strip(rim-.69,.086)+.35*strip(rim-.088,.09);
    c=vec3(.269,.167,.106)+amber*(.348*shaft+.72*light)+.77*reflection+vec3(.92,.806,.644)*fresnel;
    alpha=.41+.34*fresnel+.25*reflection.g+.45*light;
  }
  gl_FragColor=vec4(limitLight(c),sat(alpha));
}
`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    function upload(type,data){
      gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,data,gl.STATIC_DRAW);
    }
    const [mesh,triangles]=fittings(attributes,indices,groups);
    // Frame the physical extent of the work, excluding the infinite floor
    // and overhead suspension. This keeps all eight screens visible while
    // the camera orbits, even in a narrow portrait viewport.
    const anchors=[];
    for(let i=0;i<8;i++){
      const first=triangles[groups[8].start/4+i*12];
      for(let j=0;j<6;j++)anchors.push(mesh.subarray((first+j)*8,(first+j)*8+3));
    }
    for(let i=0;i<16;i++){
      const theta=i*Math.PI/8;
      for(const z of [0,2]){
        const r=z ? .655 : .743;
        anchors.push([.327+Math.cos(theta)*r,-.122+Math.sin(theta)*r,z]);
      }
    }
    for(const x of [1.23,1.44])for(const y of [-1.11,-.83])for(const z of [0.,1.47])anchors.push([x,y,z]);
    upload(gl.ARRAY_BUFFER,mesh);
    upload(gl.ELEMENT_ARRAY_BUFFER,triangles);
    for(const [name,n,offset] of [['position',3,0],['normal',3,12],['shadow',2,24]]){
      const i=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,offset);
    }
    const u={};
    for(const name of ['eye','center','rightward','upward','screen','distanceToEye','material','exhibit','offset','viewportSize']){
      u[name]=gl.getUniformLocation(program,name);
    }
    // Tileable impact field. RG encodes slopes, B occlusion and A grain.
    // Bake once on the CPU so fragment cost stays bounded on mobile.
    function surfaceMap(size){
      let seed=246723;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const relief=new Float32Array(size*size), map=new Uint8Array(size*size*4);
      const cell=(x,y)=>((x+size)%size)+size*((y+size)%size);
      for(let i=0;i<relief.length;i++)relief[i]=random()*.47;
      for(let i=0;i<1750;i++){
        const radius=i<14?6+random()*11:i<157?1.8+random()*4:.46+random()*1.6;
        const x=random()*size,y=random()*size,depth=.43+random()*.64;
        const range=1.38*radius;
        for(let b=Math.floor(y-range);b<=y+range;b++)for(let a=Math.floor(x-range);a<=x+range;a++){
          const u=(a-x)/radius,v=(b-y)/radius,t=u*u+v*v;
          if(t<1.9){
            const height=.15*Math.max(0,1-Math.abs(t-.91)*2)-Math.max(0,.84-t);
            relief[cell(a,b)]+=depth*Math.min(radius,8)*height*.54;
          }
        }
      }
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const i=cell(x,y),a=4*i;
        map[a]=clamp(128+169*(relief[cell(x-1,y)]-relief[cell(x+1,y)]),0,255);
        map[a+1]=clamp(128+169*(relief[cell(x,y-1)]-relief[cell(x,y+1)]),0,255);
        map[a+2]=clamp(196+relief[i]*97,0,255);
        map[a+3]=random()*255;
      }
      return map;
    }
    function texture(slot,name,source){
      gl.activeTexture(gl.TEXTURE0+slot);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.uniform1i(gl.getUniformLocation(program,name),slot);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,source?256:1,source?256:1,0,gl.RGBA,gl.UNSIGNED_BYTE,source||new Uint8Array([68,74,80,255]));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    texture(0,'rock',surfaceMap(256));
    texture(1,'art',null);
    function loadScreens(){
      if(!atlas)return;
      const image=new Image();
      image.onload=()=>{
        if(host.dataset.moonRender==='stills')return;
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.generateMipmap(gl.TEXTURE_2D);
        if(room)queue();
      };
      image.src=atlas;
      atlas=null;
    }
    gl.clearColor(.049,.049,.056,1);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    function paint(i,material=i){
      gl.uniform1i(u.material,material);
      gl.drawElements(gl.TRIANGLES,groups[i].n,gl.UNSIGNED_INT,groups[i].start);
    }
    draw=()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const density=Math.min(window.devicePixelRatio||1,2,Math.sqrt((w<640?1050000:2450000)/(w*h)));
      const width=Math.max(1,Math.round(w*density)),height=Math.max(1,Math.round(h*density));
      if(canvas.width!==width||canvas.height!==height){
        canvas.width=width;canvas.height=height;
      }
      gl.viewport(0,0,width,height);
      gl.uniform2f(u.viewportSize,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const cos=Math.cos(angle),sin=Math.sin(angle),ce=Math.cos(tilt),se=Math.sin(tilt);
      gl.uniform3f(u.eye,sin*ce,-cos*ce,se);
      gl.uniform3f(u.rightward,cos,sin,0);
      gl.uniform3f(u.upward,-sin*se,cos*se,ce);
      const z=clamp((zoom-1)*.68,0,1);
      let spread,shiftX=0,shiftY=0;
      if(room){
        const project=([x,y,h])=>{
          x-=.317;y-=.56;h-=1.96;
          const denom=1.-(x*sin*ce-y*cos*ce+h*se)/15.;
          return [(x*cos+y*sin)/denom,(-x*sin*se+y*cos*se+h*ce)/denom];
        };
        let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
        for(const p of anchors){
          const [x,y]=project(p);
          l=Math.min(x,l);r=Math.max(x,r);b=Math.min(y,b);t=Math.max(y,t);
        }
        const [cx,cy]=project([.31693,-.1181,1.19923]);
        spread=Math.max((t-b)*1.17,(r-l)*h/w*1.08);
        shiftX=-((l+r)*.5*(1-z)+cx*z);
        shiftY=-((b+t)*.5*(1-z)+cy*z);
        gl.uniform3f(u.center,.317,.56,1.96);
      }else if(view===0){
        spread=Math.max(1.29,1.69*h/w);
        gl.uniform3f(u.center,.31693,-.1181,1.19923);
      }else{
        spread=Math.max(2.79+Math.max(0,se-.2)*.6,2.77*h/w);
        gl.uniform3f(u.center,.612-.295*z,-.284+.166*z,.915+.285*z);
      }
      const sx=2*h/w*zoom/spread,sy=2*zoom/spread;
      gl.uniform2f(u.offset,shiftX*sx,shiftY*sy);
      gl.uniform2f(u.screen,sx,sy);
      gl.uniform1f(u.distanceToEye,room?15:8.5);
      gl.uniform1f(u.exhibit,room?1:0);
      paint(0,14);
      if(view!==0||se>-.13)paint(0);
      if(room){
        loadScreens();
        gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
        paint(8,13);
        gl.disable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);
        paint(11);paint(8);
      }
      paint(1);paint(4);paint(5);paint(12);
      if(view!==0)paint(6);
      paint(10);
      gl.depthMask(false);
      gl.enable(gl.BLEND);gl.enable(gl.CULL_FACE);
      paint(9);paint(7);
      gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
      gl.depthMask(true);
    };
    controls(gl);
  }
  function controls(gl){
    let travel=0;
    const step=delta=>mode((view-delta+tabs.length)%tabs.length);
    function scale(ratio){
      zoom=clamp(zoom*ratio,gl ? .7 : 1,gl ? (room ? 6 : 3.2) : 3);
      outButton.disabled=zoom<=.7;
      inButton.disabled=zoom>=(room?6:3.2);
      queue();
    }
    function rotate(dx,dy){
      angle+=dx;tilt=clamp(tilt+dy,view===0 ? -.68 : .025,1.46);queue();
    }
    outButton.onclick=()=>scale(1/1.24);
    inButton.onclick=()=>scale(1.24);
    resetButton.onclick=reset;
    const contacts=new Map();
    function gap(){
      const [a,b]=contacts.values();
      return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      travel=0;
      canvas.setPointerCapture(e.pointerId);contacts.set(e.pointerId,e);
    };
    canvas.onpointermove=e=>{
      const old=contacts.get(e.pointerId);
      if(!old)return;
      const dist=contacts.size===2?gap():0;
      contacts.set(e.pointerId,e);
      if(dist){scale(gap()/dist);return}
      if(!gl){
        if(zoom>1){
          panX+=e.clientX-old.clientX;panY+=e.clientY-old.clientY;queue();
        }else{
          travel+=e.clientX-old.clientX;
          if(Math.abs(travel)>65){step(travel<0?1:-1);travel=0}
        }
        return;
      }
      const unit=Math.PI/Math.max(230,canvas.clientHeight);
      rotate((old.clientX-e.clientX)*unit,(e.clientY-old.clientY)*unit);
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{contacts.delete(e.pointerId)};
    canvas.ondblclick=()=>zoom>1?reset():scale(1.65);
    canvas.onkeydown=e=>{
      switch(e.key){
        case 'ArrowLeft':gl?rotate(-.12,0):step(-1);break;
        case 'ArrowRight':gl?rotate(.12,0):step(1);break;
        case 'ArrowUp':gl?rotate(0,.08):scale(1.2);break;
        case 'ArrowDown':gl?rotate(0,-.08):scale(1/1.2);break;
        case '=':case '+':scale(1.2);break;
        case '-':scale(1/1.2);break;
        case '0':case 'Home':reset();break;
        default:return;
      }
      e.preventDefault();
    };
    canvas.addEventListener('wheel',e=>{
      if(document.activeElement!==canvas||e.ctrlKey||e.metaKey||!e.shiftKey)return;
      e.preventDefault();
      scale(Math.exp(-clamp(e.deltaY||e.deltaX,-130,130)*.002));
    },{passive:false});
    canvas.hidden=tools.hidden=help.hidden=false;
    if(gl)help.textContent='Drag to rotate';
    draw();
    if(gl){
      if(gl.getError()!==gl.NO_ERROR)throw new Error('WebGL unavailable');
      host.dataset.moonRender='webgl';poster.hidden=true;
    }
    if('ResizeObserver' in window){
      if(resize)resize.disconnect();
      resize=new ResizeObserver(queue);resize.observe(canvas);
    }
    else window.addEventListener('resize',queue);
  }
  function start(){
    let gl;
    try{gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'})}catch{}
    if(!gl||!gl.getExtension('OES_element_index_uint')){fallback();return}
    canvas.addEventListener('webglcontextlost',fallback,{once:true});
    const data=document.createElement('script');
    data.src=asset('model-data.js?edition=4');
    data.onload=()=>{
      try{if(host.dataset.moonRender!=='stills')init(gl,data.moonGeometry,data.moonAtlas)}
      catch{fallback()}
      data.moonGeometry=data.moonAtlas=null;data.remove();
    };
    data.onerror=()=>{data.remove();fallback()};
    document.head.append(data);
  }
  const section=host.closest('details');
  if(section&&!section.open){
    const reveal=()=>{
      if(!section.open)return;
      section.removeEventListener('toggle',reveal);
      start();
    };
    section.addEventListener('toggle',reveal);
  }else if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(item=>item.isIntersecting)){observer.disconnect();start()}
    },{rootMargin:'480px 0px'});
    observer.observe(host);
  }else start();
})();
