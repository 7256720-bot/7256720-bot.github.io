/*
 * Interference — moving study after the two positions in the Keynote animation.
 * Model-space unit = brass scale radius. The timing, light path and proportions
 * illustrate the artwork and do not represent measured torsion or spectra.
 */
(() => {
'use strict';
const {cos, sin, acos, sqrt, abs, min, max, exp, PI, round, hypot} = Math;
const TAU = 2 * PI, deg = PI/180, clip=(x,a,b)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const BRASS=0, STEEL=1, LAPIS=2, NICKEL=3, MIRROR=4, BLACK=5, OPTIC=6, LIGHT=7, WHITE=8, GLASS=9;
const MAT_COUNT=10, RES=256;
const incident=-27*deg, angle0=-5*deg, angle1=28*deg;
const swing=t=>angle0+(angle1-angle0)*t;
const reflected=angle=>2*angle-PI-incident;
const order=['fixed','arm','incident','return','glazing'];
const layers=order.map(()=>({verts:[],idx:[]}));
let part=layers[0];
function point(x,y,z,nx,ny,nz,mat,ao=1){
  const n=part.verts.length/8;
  if (mat!==GLASS && mat!==LIGHT && mat!==WHITE && mat!==MIRROR) {
    if (nz>.9999 && (mat!==NICKEL || z>3)) ao*=.88 - x*.16 - y*.06;
    if (part===layers[0] && mat===BRASS && abs(z)<.08) {
      const dist=min(hypot(x-.369,y-.689),hypot(x+.369,y+.689));
      ao*=1-.46*exp(-dist*dist*13);
      if (nz>.99) ao+=.4*exp(-((x+.58)**2)*20);
    }
    if (part===layers[0] && mat===STEEL && z>.78 && z<3) ao*=.75+.28*min(1,abs(z-.71)*3,abs(z-3.1)*2);
    if (part===layers[0] && mat===NICKEL && z<.22) {
      const fromScale=max(0,1-hypot(x,y));
      ao*=1-.58*exp(-fromScale*fromScale*118);
    }
  }
  part.verts.push(x,y,z,nx,ny,nz,mat,ao);return n;
}
function face(a,b,c,d){part.idx.push(a,b,c,a,c,d)}
function lathe(x,y,profile,mat,n=72){
  // (r,z,nr,nz,occlusion), smooth normals supplied across chamfers
  let prev;
  for(const [r,z,nr,nz,ao] of profile){
    let row=[];
    for(let i=0;i<n;i++){
      const a=i*TAU/n, c=cos(a),s=sin(a);
      row.push(point(x+c*r,y+s*r,z,c*nr,s*nr,nz,mat,ao))
    }
    if(prev)for(let i=0;i<n;i++){const j=(i+1)%n;face(prev[i],prev[j],row[j],row[i])}
    prev=row;
  }
}
function shell(x,y,r,R,h,H,b,mat,n=72,ao=1) {
  b=min(b,(R-r)*.45,(H-h)*.43);
  const p=[[r+b,h,0,-1,ao*.75],[R-b,h,0,-1,ao],[R-.3*b,h+.3*b,.71,-.71,ao],[R,h+b,1,0,ao],
    [R,H-b,1,0],[R-.3*b,H-.3*b,.71,.71],[R-b,H,0,1],[r+b,H,0,1],
    [r+.3*b,H-.3*b,-.71,.71],[r,H-b,-1,0],[r,h+b,-1,0,.78],[r+.3*b,h+.3*b,-.71,-.71,.78],[r+b,h,0,-1,ao*.75]];
  if(!r){p[0][0]=p[7][0]=0;p.length=8}
  lathe(x,y,p,mat,n);
}
function ball(x,y,z,r,mat){
  let p=[];const m=r>.12?40:26;
  for(let i=0;i<=m;i++){let a=PI*i/m-PI/2;p.push([cos(a)*r,z+r*sin(a),cos(a),sin(a),1-.14*max(-sin(a),0)])}
  lathe(x,y,p,mat,m*2)
}
function rail(x0,x1,r,mat,y=0,z=0,n=24){
  let start=part.verts.length/8;
  if(x0>x1)[x0,x1]=[x1,x0];
  for(let i=0;i<n;i++){
    const a=i*TAU/n, c=cos(a),s=sin(a);
    for(const x of [x0,x1])point(x,y+r*c,z+r*s,0,c,s,mat);
  }
  for(let i=0;i<n;i++){const a=start+2*i,b=start+2*((i+1)%n);face(a,b,b+1,a+1)}
  for(const [x,sign] of [[x0,-1],[x1,1]]){
    let m=point(x,y,z,sign,0,0,mat),edge=[];
    for(let i=0;i<n;i++)edge.push(point(x,y+r*cos(i*TAU/n),z+r*sin(i*TAU/n),sign,0,0,mat));
    for(let i=0;i<n;i++)part.idx.push(m,edge[i],edge[(i+sign+n)%n]);
  }
}
function block(x,y,z,w,d,h,mat,theta=0){
  const c=cos(theta),s=sin(theta);
  const o=[x,y,z],b=[w/2,d/2,h/2];
  for(let j=0;j<3;j++)for(let sign of [-1,1]){
    let N=[0,0,0];N[j]=sign;
    let f=[];
    for(let k=0;k<4;k++){
      let v=[...o];v[j]+=sign*b[j];v[(j+1)%3]+=(k==1||k==2?1:-1)*b[(j+1)%3];v[(j+2)%3]+=(k<2?-1:1)*b[(j+2)%3];
      f.push(point(c*v[0]-s*v[1],s*v[0]+c*v[1],v[2],c*N[0]-s*N[1],s*N[0]+c*N[1],N[2],mat));
    }
    if(sign===1)face(...f);else face(...f.reverse());
  }
}
function construct(){
  // Suspension and fine torsion wire
  shell(0,0,0,.351,3.046,3.284,.016,STEEL,96);
  shell(0,0,0,.322,3.28,3.3,.005,NICKEL,96);
  shell(0,0,0,.352,3.068,3.080,.002,BRASS,96);
  shell(0,0,0,.252,3.020,3.050,.006,BLACK);
  shell(0,0,0,.208,2.966,3.026,.006,BRASS);
  shell(0,0,0,.167,.753,2.986,.006,STEEL,96,.7);
  shell(0,0,0,.17,2.938,2.952,.003,NICKEL);
  shell(0,0,0,.169,.814,.827,.002,BLACK);
  shell(0,0,0,.184,.739,.806,.007,STEEL);
  shell(0,0,0,.19,.726,.756,.004,BRASS);
  shell(0,0,0,.104,.686,.736,.006,BLACK);
  shell(0,0,0,.055,.655,.690,.004,BRASS);
  shell(0,0,0,.005,.09,.663,.0008,NICKEL,12);
  for(let i=0;i<6;i++){
    let a=TAU*i/6;
    shell(.282*cos(a),.282*sin(a),0,.0165,3.299,3.305,.002,BLACK,16);
    shell(.282*cos(a),.282*sin(a),0,.0125,3.304,3.309,.0015,STEEL,16)
  }
  // Graduated brass scale: radial engravings on both faces of the ring.
  shell(0,0,.978,1.013,-.070,.070,.0048,BRASS,216);
  for(let h of [-.068,.066])shell(0,0,.976,1.016,h,h+.005,.0017,BRASS,176);
  for(let i=0;i<120;i++){
    const a=i*TAU/120,H=i%10===0?.105:i%5===0?.078:.046;
    block(.9955,0,.059-H/2,.0368,i%5===0?.009:.0055,H,BLACK,a);
  }
  shell(0,0,.986,1.011,.733,.754,.005,BRASS,192);
  shell(0,0,.982,1.012,-.762,-.727,.006,STEEL,192);
  shell(0,0,.973,.99,-.758,-.742,.003,BLACK,192);
  shell(0,0,.989,1.013,-.757,-.749,.002,BRASS,192);
  // Opposed large masses and offset adjuster, taken from the source drawing
  const x=.369,y=.689;
  for(const f of [-1,1])ball(f*x,f*y,0,.198,NICKEL);
  shell(-x,-y,0,.079,.176,.221,.006,BLACK,48);
  shell(-x,-y,0,.061,.196,.735,.004,STEEL,56,.65);
  shell(-x,-y,0,.076,.215,.233,.003,BRASS,48);
  shell(-x,-y,0,.105,.686,.724,.004,BLACK,48);
  shell(-x,-y,0,.157,.714,.813,.007,STEEL);
  shell(-x,-y,0,.160,.802,.825,.003,BRASS);
  shell(-x,-y,0,.123,.82,.839,.004,BLACK);
  ball(-x,-y,.894,.117,NICKEL);
  // Moving cross arm. The mirror turns with the small blue weights.
  part=layers[1];
  rail(-.80,-.317,.0125,STEEL);rail(.317,.80,.0125,STEEL);
  for(const f of [-1,1]){
    const s=f*.80;
    rail(f*.672,f*.745,.026,BRASS);
    rail(f*.681,f*.695,.027,BLACK);
    ball(s,0,0,.081,LAPIS);
  }
  block(0,.031,0,.642,.068,.156,BLACK);
  for(const side of [-1,1]){
    block(0,.031+side*.035,0,.610,.005,.129,MIRROR);
    // A very slightly bowed specular response across the optical face
    for(let n=part.verts.length-8*24;n<part.verts.length;n+=8){
      part.verts[n+3]=part.verts[n]*.73;part.verts[n+5]=part.verts[n+2]*2;
    }
    block(side*.316,.031,0,.015,.072,.158,BRASS);
    block(0,.031,side*.076,.647,.074,.012,BRASS);
  }
  ball(0,-.008,0,.019,WHITE);
  shell(0,0,0,.045,.076,.094,.003,STEEL,40);
  shell(0,0,0,.024,.09,.117,.0035,BRASS,32);
  // Mirror center to scale in each direction. The moving ray rotates twice
  // as far as the mirror, so it sweeps across the dial rather than orbiting.
  for(let i=2;i<=3;i++){
    part=layers[i];
    rail(.002,1.018,.0055,LIGHT,0,0,12);
    ball(1.016,0,0,.014,WHITE);
  }
  part=layers[4];
  lathe(0,0,[[.996,-.742,1,0],[.996,.746,1,0]],GLASS,144);
  lathe(0,0,[[.176,.744,0,1],[.99,.744,0,1]],GLASS,144);
  lathe(0,0,[[0,-.746,0,1],[.99,-.746,0,1]],GLASS,144);
  for(const p of layers){
    p.verts=new Float32Array(p.verts);p.idx=new Uint16Array(p.idx);
    if(p.verts.length>8*65535)throw Error('Too many vertices');
  }
}
// A procedural material capture, built once. Broad diffusers, a narrow rim
// source and an amber floor bounce give polished metals a readable contour.
function atlas(){
  const a=new Uint8Array(RES*RES*4*MAT_COUNT);
  const write=(idx,m,r,g,b,op=255)=>{
    let i=(idx+m*RES*RES)*4;
    a[i]=clip(r,0,255);a[i+1]=clip(g,0,255);a[i+2]=clip(b,0,255);a[i+3]=clip(op,0,255);
  };
  const bell=(x,w)=>exp(-x*x/(w*w));
  const edge=(x,w)=>1/(1+exp(x/w));
  for(let j=0;j<RES;j++)for(let i=0;i<RES;i++){
    const idx=j*RES+i;
    let x=i/(RES-1)*2-1,y=j/(RES-1)*2-1;
    const f=max(1,hypot(x,y));x/=f;y/=f;
    const z=sqrt(max(0,1-x*x-y*y)), r=(1-z)**3;
    const u=2*z*x,v=2*z*y,w=2*z*z-1;
    let l=clip(-.41*x+.81*y+.28*z,0,1),b=clip(.74*x+.46*y,.0,1);
    const left=edge(abs(x+.44+y*.15)-.105,.02)*edge(abs(y-.16)-.43,.052);
    const soft=bell(x+.36, .42)*bell(y-.22,.49);
    const right=bell(x-.646+y*.1,.053)*edge(abs(y-.02)-.51,.046);
    const high=bell(y-.79,.13)*bell(x+.21,.56);
    const rim=bell(z-.24,.096);
    const low=bell(y+.51,.11)*bell(x+.15,.56);
    const kick=bell(x+.87,.036)*bell(y-.15,.53);
    const dark=bell(y+.28,.074)*bell(x-.15,.47);
    const field=22+17*z+47*l+39*b+117*left+127*right+96*high+86*soft+97*rim+55*low+94*kick-22*dark+20*bell(x-.1,.23)+36*bell(x+.63,.021)*bell(y,.41)+29*bell(x-.465,.079)*bell(y,.53);
    const cool=29*right+22*b+19*rim+21*bell(x-.53,.21);
    const warm=15*soft+27*low+6*left;
    const contrast=max(0,field-118)*.44;
    write(idx,BRASS,field*1.16+17,field*.875+8+contrast*.31,field*.505+4+contrast*.97);
    write(idx,STEEL,field+warm*.38,field+2+cool*.2,field+6+cool*.56);
    const enamel=6+21*l+12*b+16*soft+60*left+82*right+78*rim+110*kick;
    const glint=bell(x+.31,.105)*bell(y-.377,.069)*186;
    write(idx,LAPIS,enamel*.67+glint,enamel*1.15+13+glint,46+enamel*1.97+75*l+glint);
    let p=field*.76+70*l+16*b+24*high+14;
    write(idx,NICKEL,p+warm,p+warm*.33+cool*.4,p+cool-warm*.4);
    const mirror=98+38*v+61*abs(u)+84*edge(u+.38*v+.12,.05)+30*w+23*bell(u,.11);
    write(idx,MIRROR,mirror*.93,mirror*1.04+4,mirror*1.08+15);
    write(idx,BLACK,4+field*.18,6+field*.18,7+field*.185);
    write(idx,OPTIC,255,162,47);
    write(idx,LIGHT,255,181+z*61,69+z*125);
    write(idx,WHITE,255,245,206);
    write(idx,GLASS,185+42*left,200+33*left,224+10*left,4+8*soft+14*left+6*high+12*right+38*r+26*rim+29*bell(x+.84,.014)*bell(y,.36));
  }
  return a;
}
function camera(yaw,pitch,focus,w,h,detail) {
  const C=cos(yaw),S=sin(yaw),c=cos(pitch),s=sin(pitch);
  const high=3.31*c+.35*s, low=-.762*c-1.01*s;
  const scale=detail? min(w*.439,h/(1.03 + 1.25*s)): min(w*.432,h*.89/(high-low));
  const mid=detail?focus:(high+low)*.5;
  return {C,S,c,s,scale,mid,w,h};
}
function pose(cam,r) {
  const a=cos(r),b=sin(r),C=cam.C*a-cam.S*b,S=cam.S*a+cam.C*b;
  return {C,S,c:cam.c,s:cam.s}
}
function graphics(canvas,atlasPixels) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
  if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<RES*MAT_COUNT)return null;
  const vs=`
    attribute vec3 point, normal;
    attribute float material, occlusion;
    uniform vec4 frame;
    uniform vec2 scale;
    uniform float center;
    varying vec3 surf;
    varying float m, ao;
    vec3 eye(vec3 p) {
      vec2 q=vec2(frame.x*p.x-frame.y*p.y, frame.y*p.x+frame.x*p.y);
      return vec3(q.x, frame.w*q.y+frame.z*p.z, -frame.z*q.y+frame.w*p.z);
    }
    void main(){
      vec3 q=eye(point);
      gl_Position=vec4(scale*vec2(q.x,q.y-center),-.17*q.z,1.);
      surf=eye(normal);m=material;ao=occlusion;
    }
  `;
  const fs=`
    precision highp float;
    varying vec3 surf;
    varying float m,ao;
    uniform sampler2D env;
    uniform float tall;
    void main(){
      vec3 n=normalize(surf);
      if(n.z<0.)n=-n;
      vec2 st=(.5+.5*n.xy)*(255./256.)+.5/256.;
      vec4 sampleColor=texture2D(env,vec2(st.x,(st.y+floor(m+.5))/tall));
      vec3 seed=fract(gl_FragCoord.xyx*vec3(.1031,.1030,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      float grain=fract((seed.x+seed.y)*seed.z)-.5;
      vec3 col=sampleColor.rgb*ao+grain*.025;
      gl_FragColor=vec4(col*sampleColor.a,sampleColor.a);
    }
  `;
  const p=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  const loc=n=>gl.getUniformLocation(p,n);
  const frame=loc('frame'),scale=loc('scale'),center=loc('center');
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,RES,RES*MAT_COUNT,0,gl.RGBA,gl.UNSIGNED_BYTE,atlasPixels);
  gl.uniform1i(loc('env'),0);gl.uniform1f(loc('tall'),MAT_COUNT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const buffers=layers.map(part=>{
    const vb=gl.createBuffer(),ib=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,part.verts,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,part.idx,gl.STATIC_DRAW);
    return {vb,ib,count:part.idx.length}
  });
  const attrs=['point','normal','material','occlusion'].map(n=>gl.getAttribLocation(p,n));
  for(const a of attrs)gl.enableVertexAttribArray(a);
  return (cam,angles,left)=>{
    gl.scissor(left,0,cam.w,cam.h);gl.viewport(left,0,cam.w,cam.h);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(scale,cam.scale*2/cam.w,cam.scale*2/cam.h);gl.uniform1f(center,cam.mid);
    for(let i=0;i<buffers.length;i++){
      const {vb,ib,count}=buffers[i],{C,S,c,s}=pose(cam,angles[i]);
      gl.uniform4f(frame,C,S,c,s);
      gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
      gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,32,0);
      gl.vertexAttribPointer(attrs[1],3,gl.FLOAT,false,32,12);
      gl.vertexAttribPointer(attrs[2],1,gl.FLOAT,false,32,24);
      gl.vertexAttribPointer(attrs[3],1,gl.FLOAT,false,32,28);
      if(i===4)gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      gl.depthMask(true);
    }
  }
}
// The same meshes, depth test, materials and rotations can be drawn via
// Canvas when WebGL is unavailable, including local previews on locked GPUs.
function software(canvas,colors){
  const ctx=canvas.getContext('2d'),cache={};
  const maxv=Math.max(...layers.map(l=>l.verts.length)),V=new Float32Array(maxv);
  function draw(layer,cam,r,frame,depth){
    const {verts:v,idx:I}=layer,{C,S,c,s}=pose(cam,r),{scale:k,w,h,mid}=cam;
    for(let j=0;j<v.length;j+=8){
      const x=v[j],y=v[j+1],z=v[j+2],u=x*S+y*C;
      V[j]=w*.5+k*(C*x-S*y);V[j+1]=h*.5-k*(u*s+z*c-mid);V[j+2]=z*s-u*c;
      const a=v[j+3],b=v[j+4],d=v[j+5],q=a*S+b*C,sign=d*s-q*c<0?-1:1;
      V[j+3]=(sign*(C*a-S*b)+1)*127.5+.5;V[j+4]=(sign*(q*s+d*c)+1)*127.5+.5;V[j+5]=v[j+7]
    }
    for(let j=0;j<I.length;j+=3){
      let a=I[j]*8,b=I[j+1]*8,d=I[j+2]*8;
      let x0=V[a],x1=V[b],x2=V[d],y0=V[a+1],y1=V[b+1],y2=V[d+1];
      const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
      const mat=v[a+6],glass=mat===GLASS;
      if(abs(det)<1e-6||(!glass&&det>0))continue;
      const L=max(0,Math.ceil(min(x0,x1,x2))),R=min(w-1,max(x0,x1,x2))|0;
      const T=max(0,Math.ceil(min(y0,y1,y2))),B=min(h-1,max(y0,y1,y2))|0;
      if(T>B||L>R)continue;
      const du=(y2-y0)/det,dv=(y0-y1)/det;
      for(let y=T;y<=B;y++){
        let u=(L-x0)*du+(y-y0)*(x0-x2)/det,t=(L-x0)*dv+(y-y0)*(x1-x0)/det;
        for(let x=L;x<=R;x++,u+=du,t+=dv){
          const f=1-u-t;if(u<0||t<0||f<0)continue;
          const q=y*w+x,z=V[a+2]*f+V[b+2]*u+V[d+2]*t;
          if(z<=depth[q])continue;
          const gx=(V[a+3]*f+V[b+3]*u+V[d+3]*t)|0,gy=(V[a+4]*f+V[b+4]*u+V[d+4]*t)|0,
           i=4*((mat*RES+gy)*RES+gx),o=q*4;
          if(glass){
            const alpha=colors[i+3]/255,old=frame[o+3]/255,fin=alpha+old*(1-alpha);
            const weight=alpha/fin;
            frame[o]+=weight*(colors[i]-frame[o]);frame[o+1]+=weight*(colors[i+1]-frame[o+1]);frame[o+2]+=weight*(colors[i+2]-frame[o+2]);
            frame[o+3]=fin*255;
          } else {
            depth[q]=z;
            const l=V[a+5]*f+V[b+5]*u+V[d+5]*t;
            frame[o]=colors[i]*l;frame[o+1]=colors[i+1]*l;frame[o+2]=colors[i+2]*l;frame[o+3]=255;
          }
        }
      }
    }
  }
  return (cam,angles,left)=>{
    const {w,h}=cam,tag=[w,h,cam.C,cam.S,cam.s,cam.scale,cam.mid].join('/');
    let st=cache[left===0?0:1];
    if(!st||st.tag!==tag){
      if(!st||st.w!==w||st.h!==h){
        st=cache[left===0?0:1]={w,h,back:ctx.createImageData(w,h),front:ctx.createImageData(w,h),
          bg:new Float32Array(w*h),z:new Float32Array(w*h)}
      }
      st.bg.fill(-10);st.back.data.fill(0);
      draw(layers[0],cam,0,st.back.data,st.bg);st.tag=tag;
    }
    st.z.set(st.bg);st.front.data.set(st.back.data);
    for(let i=1;i<layers.length;i++)draw(layers[i],cam,angles[i],st.front.data,st.z);
    ctx.putImageData(st.front,left,0)
  }
}
// Viewer interaction
const $=id=>document.getElementById(id);
const stage=$('stage'),toggle=$('switch'),play=$('pause'),arc=$('arc'),reset=$('reset');
let canvas=stage.querySelector('canvas');
const light=document.createElement('canvas');
light.setAttribute('aria-hidden','true');
light.style.cssText='position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen';
stage.insertBefore(light,canvas.nextSibling);
const bloom=light.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
construct();
const matcaps=atlas();
let draw,soft=false;
function cpu(){
  soft=true;
  const c=canvas.cloneNode(false);canvas.replaceWith(c);canvas=c;
  draw=software(canvas,matcaps);
}
try{draw=graphics(canvas,matcaps)}catch(_){}
if(!draw)cpu();
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();cpu();adjust();
});
let yaw=0,pitch=29*deg,detail=true,compact=false,position=0,phase=0,
  running=!motion.matches,visible=true,drag=null,handle=0,time=0,lastFrame=-Infinity,dirty=true;
function shine(cam,angles,left){
  const {w,h,s,C,S,scale:k,mid}=cam;
  const x=left+w*.5,y=h*.5+mid*k;
  bloom.save();bloom.beginPath();bloom.rect(left,0,w,h);bloom.clip();
  bloom.globalCompositeOperation='lighter';
  function glow(x,y,r,opacity){
    const gradient=bloom.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,'rgba(255,225,147,'+opacity+')');
    gradient.addColorStop(.16,'rgba(255,172,65,'+opacity*.63+')');
    gradient.addColorStop(.53,'rgba(255,136,46,'+opacity*.17+')');
    gradient.addColorStop(1,'rgba(255,103,25,0)');
    bloom.fillStyle=gradient;bloom.fillRect(x-r,y-r,2*r,2*r)
  }
  for(let i of [2,3]){
    const a=angles[i],ca=cos(a),sa=sin(a);
    const u=ca*C-sa*S, v=sa*C+ca*S;
    const endX=x+1.016*k*u,endY=y-1.016*k*s*v;
    // A small glint where the ray reaches the calibrated band
    glow(endX,endY,.129*k,v<0?.94:.47);
    if(v<0){
      bloom.beginPath();bloom.moveTo(x,y);bloom.lineTo(endX,endY);
      bloom.lineWidth=.022*k;bloom.strokeStyle='rgba(255,149,41,.076)';
      bloom.shadowColor='#ff9b36';bloom.shadowBlur=k*.028;bloom.stroke();bloom.shadowBlur=0;
    }
  }
  const camFacing=cos(yaw+angles[1]);
  if(camFacing>0)glow(x,y,k*.16,.86*camFacing);
  bloom.restore()
}
function render(){
  const w=canvas.width,h=canvas.height;
  const split=compact?0:round(w*.36);
  const a=swing(position),angles=[0,a,incident,reflected(a),0];
  bloom.clearRect(0,0,w,h);
  function view(x,width,zoomed){
    const p=compact?pitch:(zoomed?pitch:pitch+4*deg);
    const cam=camera(yaw,p,.017,width,h,zoomed);
    draw(cam,angles,x);shine(cam,angles,x);
  }
  if(split)view(0,split,false);
  view(split,w-split,compact?detail:true);
  arc.value=round(position*1000);
  arc.setAttribute('aria-valuetext',round(position*100)+' percent of the sweep');
}
function schedule(force=true){
  if(force)dirty=true;
  if(!handle&&visible&&!document.hidden)handle=requestAnimationFrame(step);
}
// The original alternates between two poses at 2 s intervals. Ease through
// the intermediate angle so that the displacement remains legible on screen.
function step(now){
  handle=0;
  if(!visible||document.hidden)return;
  if(running){
    phase=(phase+(time?min(.14,(now-time)*.001):0))%4;
    time=now;
    const half=phase%2;
    const t=clip((half-.43)/1.14,0,1);
    const p=t*t*(3-2*t);
    const next=phase<2?p:1-p;
    if(abs(next-position)>.00009){position=next;dirty=true}
  }
  if(dirty&&(!running||drag||now-lastFrame>(soft?32:1000/48))){
    render();dirty=false;lastFrame=now
  }
  if(running||dirty)schedule(false);
}
function adjust(){
  const w=max(1,stage.clientWidth),h=max(1,stage.clientHeight);
  compact=w<670||w/h<1.13;
  stage.classList.toggle('compact',compact);
  const dpr=min(soft?1.85:2.5,soft?max(1.25,window.devicePixelRatio):max(1.5,window.devicePixelRatio),
                sqrt((soft?1180000:3700000)/(w*h)),4096/w,4096/h);
  const width=max(2,round(dpr*w)),height=max(2,round(dpr*h));
  if(canvas.width!==width||canvas.height!==height||light.width!==width||light.height!==height){
    canvas.width=light.width=width;canvas.height=light.height=height;
  }
  schedule();
}
function updateControls(){
  play.classList.toggle('paused',!running);
  play.querySelector('span').textContent=running?'Pause':'Play';
  toggle.querySelector('span').textContent=detail?'Full view':'Detail';
}
function changePlaying(value) {
  running=value;time=0;updateControls();schedule()
}
function resetView() {
  yaw=0;pitch=29*deg;detail=true;phase=0;position=0;time=0;
  updateControls();schedule()
}
function rotate(dx,dy){
  yaw=(yaw+dx)%TAU;pitch=clip(pitch+dy,4*deg,74*deg);
  schedule();
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);
  canvas.focus({preventScroll:true});
});
stage.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const k=PI/max(230,stage.clientHeight);
  rotate((e.clientX-drag.x)*k,(e.clientY-drag.y)*k*.55);
  drag.x=e.clientX;drag.y=e.clientY;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{
  if(drag&&e.pointerId===drag.id)drag=null;
});
stage.addEventListener('keydown',e=>{
  switch(e.key){
    case 'ArrowLeft':rotate(-8*deg,0);break;
    case 'ArrowRight':rotate(8*deg,0);break;
    case 'ArrowUp':rotate(0,5*deg);break;
    case 'ArrowDown':rotate(0,-5*deg);break;
    case ' ':changePlaying(!running);break;
    case 'Home':resetView();break;
    default:return;
  }
  e.preventDefault();
});
play.addEventListener('click',()=>changePlaying(!running));
reset.addEventListener('click',resetView);
arc.addEventListener('input',()=>{
  position=arc.valueAsNumber/1000;
  // Inverse of smoothstep keeps the preview continuous on resuming.
  phase=.43+1.14*(.5-sin(Math.asin(1-2*position)/3));
  changePlaying(false)
});
toggle.addEventListener('click',()=>{detail=!detail;updateControls();schedule()});
if('ResizeObserver' in window)new ResizeObserver(adjust).observe(stage);
window.addEventListener('resize',adjust);
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  visible=entries[0].isIntersecting;time=0;if(visible)schedule()
}).observe(stage);
document.addEventListener('visibilitychange',()=>{time=0;if(!document.hidden)schedule()});
if(motion.addEventListener)motion.addEventListener('change',e=>{if(e.matches)changePlaying(false)});
updateControls();adjust();
})();
