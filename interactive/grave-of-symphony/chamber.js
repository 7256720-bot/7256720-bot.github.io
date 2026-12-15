// Time is stored in sixteenth notes so a saved score can be performed without regenerating it.
const Chamber = (() => {
  const registers=[70,62,53,41,86,77,72,65,53,58,67,55,43,43,67];
  const roles=['Theme','Answer','Countermelody','Long tones','Pulse'];
  const descriptions=['Introduces the four-note theme.','Echoes the end of the theme.','Moves around the theme in contrary motion.','Holds a harmony beneath the phrase.','Carries the pulse through the rests.'];
  function randomFor(text){
    let seed=2166136261;
    for(const ch of text)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  }
  function motion(model,state,random){
    const weights=model[state].map((n,i)=>Math.sqrt(n)*(i===2?.32:1));
    let draw=random()*weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<weights.length;i++){draw-=weights[i];if(draw<=0)return i;}
    return 4;
  }
  function compose(key,ids){
    const random=randomFor(key+'-'+ids[0]);
    const root=[0,2,3,5,7,9][Math.floor(random()*6)];
    const scale=random()>.5?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
    const voiceModel=contourModels[ids[0]-1];
    const bpm=ids[4]===15?64:84;
    const theme=[0];
    let state=2;
    for(let i=1;i<4;i++){
      state=motion(voiceModel,state,random);
      theme.push(theme[i-1]+state-2);
    }
    if(theme.every(n=>n===0))theme[2]=2;
    const harmony=random()>.5?[0,3,5,4,0,5,3,4]:[0,5,3,4,2,3,4,0];
    const bars=[8,9,10,11,14];
    const order=[...ids].sort((a,b)=>tracks[a-1].duration-tracks[b-1].duration);
    const parts=ids.map((id,k)=>{
      const rng=randomFor(key+'-'+id+'-'+k);
      const model=contourModels[id-1];
      const center=registers[id-1];
      const tonic=root+12*Math.round((center-root)/12);
      const notes=[];
      function add(at,len,degree,velocity){
        const oct=Math.floor(degree/7),pitch=tonic+12*oct+scale[(degree%7+7)%7];
        notes.push([at,len,pitch,Math.round(velocity+rng()*6)]);
      }
      const phrases=bars[order.indexOf(id)];
      let variation=2;
      for(let bar=0;bar<phrases;bar++){
        const start=bar*16;
        const chord=bar===phrases-1?0:harmony[bar%harmony.length];
        const degree=chord>3?chord-7:chord;
        variation=motion(model,variation,rng);
        const motive=theme.map((n,j)=>n+degree+(j===2 && bar%2?variation-2:0));
        if(k===0){
          const offsets=id===2?[0,5,8,12]:id===4?[0,4,10,12]:[0,4,8,12];
          offsets.forEach((t,j)=>add(start+t,(offsets[j+1]??16)-t-(j===3?2:1),motive[j],j===0?80:66));
        }else if(k===1){
          const offset=id===5?9:7;
          add(start+offset,id===5?2:4,motive[2],63);
          add(start+offset+5,id===5?1:3,motive[3],58);
        }else if(k===2){
          add(start+2,4,degree+4-theme[1],60);
          add(start+8,id===7?3:6,degree+2-theme[2]+(bar%2?Math.sign(variation-2):0),58);
        }else if(k===3){
          add(start+(id===12?0:1),id===10?11:13,degree+(bar%2?2:0),id===12?72:54);
        }else{
          const beats=id===14?[0,4,8,12]:[0,8];
          beats.forEach((t,j)=>add(start+t,id===14?2:5,degree+(j===2?4:0),j===0?67:50));
        }
      }
      return notes;
    });
    return {version:1,bpm,parts};
  }
  const endTick=notes=>notes.at(-1)[0]+notes.at(-1)[1];
  const seconds=score=>Math.max(...score.parts.map(endTick))*15/score.bpm;
  const stateAt=(notes,tick)=>tick>=endTick(notes)?'departed':notes.some(([t,d])=>t<=tick && tick<t+d)?'sounding':'resting';
  return {compose,endTick,seconds,stateAt,roles,descriptions};
})();

// Render pitched instrument samples against a single Web Audio clock.
const ChamberAudio=(()=>{
  let ctx,bus,compressor,generation=0,origin=0;
  const buffers=new Map(),active=new Set();
  function stop(){
    generation++;
    for(const source of active){try{source.stop();}catch{}}
    active.clear();
  }
  function setVolume(value){if(bus)bus.gain.setTargetAtTime(value*.48,ctx.currentTime,.025);}
  function sample(id){
    if(!buffers.has(id)){
      const raw=Uint8Array.from(atob(orchestralTimbres[id-1][1]),c=>c.charCodeAt(0));
      buffers.set(id,ctx.decodeAudioData(raw.buffer).catch(err=>{buffers.delete(id);throw err;}));
    }
    return buffers.get(id);
  }
  async function start(score,ids,offset,volume,part=null,limit=Infinity){
    stop();const token=generation;
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      bus=ctx.createGain();compressor=ctx.createDynamicsCompressor();
      bus.connect(compressor);compressor.connect(ctx.destination);
    }
    await ctx.resume();
    const slots=ids.map((id,k)=>k).filter(k=>part===null||part===k);
    await Promise.all(slots.map(k=>sample(ids[k])));
    if(token!==generation)return false;
    setVolume(volume);
    const unit=15/score.bpm;
    origin=ctx.currentTime+.055-offset;
    for(const k of slots){
      const id=ids[k],buffer=await sample(id);
      if(token!==generation)return false;
      for(const [tick,length,pitch,velocity] of score.parts[k]){
        const at=tick*unit,end=Math.min((tick+length)*unit,limit);
        if(end<=offset || at>=limit || end<=at)continue;
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        const rate=2**((pitch-orchestralTimbres[id-1][0])/12);
        source.buffer=buffer;source.playbackRate.value=rate;
        const from=Math.max(offset,at),startTime=origin+from,stopTime=origin+end;
        const attack=Math.min(.026,(end-from)*.25),release=Math.min(.12,(end-from)*.45);
        const level=(velocity/100)**1.6;
        gain.gain.setValueAtTime(.0001,startTime);
        gain.gain.linearRampToValueAtTime(level,startTime+attack);
        gain.gain.setValueAtTime(level,Math.max(startTime+attack,stopTime-release));
        gain.gain.exponentialRampToValueAtTime(.0001,stopTime);
        if(id<14){source.loop=true;source.loopStart=.7;source.loopEnd=1.65;}
        const skip=(from-at)*rate;
        const startOffset=source.loop && skip>=1.65?.7+(skip-.7)%.95:Math.min(skip,buffer.duration-.01);
        source.connect(gain);gain.connect(bus);active.add(source);
        source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();};
        source.start(startTime,startOffset);source.stop(stopTime+.008);
      }
    }
    return true;
  }
  return {start,stop,setVolume,position:()=>ctx?Math.max(0,ctx.currentTime-origin):0};
})();
