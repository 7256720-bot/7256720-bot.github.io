const stage = document.querySelector('#stage');
const menu = document.querySelector('#menu');
const menuButton = document.querySelector('#menuBtn');
const groups = [
  ['Voice',1,4,'How would you describe your speaking voice?'],
  ['Whistle',5,6,'How long does your whistle last?'],
  ['Nasal',7,9,'How does your voice sound when it resonates in your nose?'],
  ['Cry',10,13,'How do you sound when you cry?'],
  ['Heartbeat',14,15,'How does your heartbeat feel right now?']
];
const key = 'grave-of-symphony.collection.v1';
const offline = location.protocol === 'file:' || document.documentElement.hasAttribute('data-offline');
const $ = selector => stage.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
const dateOf = piece => new Date(piece.created).toLocaleDateString('en-US',{dateStyle:'medium'});
let piece, step, page, visit=0, scope=offline?'local':'site';
let voices=[], frame, curtainTimer, transportId=0, elapsed=0, playing=false, volume=.65;
const selected = () => piece.ids.map(i=>tracks[i-1]);
const longest = ids => Math.max(...ids.map(i=>tracks[i-1].duration));
const makePiece = () => ({id:crypto.randomUUID(),ids:[],title:'',artist:'',album:'',created:new Date().toISOString(),mine:true,applause:0});
const performanceDuration = p => p.score ? Chamber.seconds(p.score) : longest(p.ids);
function localPieces() {
  return JSON.parse(localStorage.getItem(key)||'[]').map(p=>({...p,source:'local',mine:true,applause:p.applause||0}));
}
function writeLocal(records){localStorage.setItem(key,JSON.stringify(records));}
async function siteApi(action,payload={}) {
  const options=action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,action})}:{cache:'no-store'};
  const r=await fetch('/api/graves',options);
  const data=await r.json().catch(()=>({error:'The site graveyard is unavailable.'}));
  if(!r.ok || data.error) throw Error(data.error || 'The site graveyard is unavailable.');
  return data;
}
function stop(){
  ChamberAudio.stop();
  clearTimeout(curtainTimer);cancelAnimationFrame(frame);transportId++;playing=false;voices.forEach(a=>a.pause());
}
function closeMenu(){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');}
menuButton.onclick=()=>{menu.hidden=!menu.hidden;menuButton.setAttribute('aria-expanded',String(!menu.hidden));};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();menuButton.focus();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)navigate(b.dataset.go);else if(!e.target.closest('header'))closeMenu();});
function navigate(to){
  stop();gainNodes.forEach(node=>node.disconnect());gainNodes=[];voices=[];closeMenu();page=to;visit++;stage.dataset.page=to;
  menu.querySelectorAll('[data-go]').forEach(button => {
    if(button.dataset.go===to)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  if(to==='home')stage.innerHTML= `<section class="cover">
    <div class="cover-art"><img src="assets/grave-cover.jpg" alt="" fetchpriority="high"></div>
    <div class="cover-copy"><h1>The Grave<br><em>of</em> Symphony</h1><p>When a person dies, what happens to the fragments they leave behind?</p>
    <div class="home-actions"><button class="btn primary" data-go="choose">Make your symphony</button><button class="link" data-go="archive">Visit the graveyard</button></div></div>
    <figure class="cover-score">${orchestraMap()}<figcaption>The orchestra<br><em>Unoccupied</em></figcaption></figure>
    </section>`;
  if(to==='about')stage.innerHTML=`<article class="essay"><p class="kicker">Artist’s statement · Rong Shi</p><h2>The Grave of Symphony</h2><p>In 2018, I came across the Weibo posts of a young woman who had died. She had written about ordinary moments at university, much like the ones I shared online. I could still encounter those moments after her death. I began to wonder whether the traces we leave behind should have an ending of their own.</p><h3>An incomplete orchestra</h3><p>I chose five sounds I felt I could recognise in myself: a speaking voice, a whistle, a nasal tone, a cry and a heartbeat. Visitors describe each from memory. I pair their choices with instruments through my own associations with timbre. A clear voice takes the violin’s seat. The many seats left empty stand for everything these fragments cannot tell us about a person.</p><h3>The last sound</h3><p>In the original performance, five recorded excerpts began together and ended at different times. In this edition, a small generative model learns patterns of melodic movement from those recordings. Each ensemble plays a new score around a shared theme. The five parts answer, rest and fall silent at different times. Each instrument falls silent in its own time. For a while, one may play alone. I wanted the listener to experience that loss before deciding what should happen to the arrangement.</p><p>A listener can leave applause at a memorial. The person who made the work can return to listen, or choose to end it.</p><div class="actions"><button class="btn primary" data-go="choose">Make Your Symphony</button></div></article>`;
  if(to==='choose'){piece=makePiece();step=0;choices();}
  if(to==='player')player();
  if(to==='decision')decision();
  if(to==='archive')archive();
  if(to==='ashes'){piece=null;stage.innerHTML=`<section><img class="ambient flame" src="assets/burn.png" alt=""><h2>Your symphony has fallen silent.</h2><div class="actions"><button class="btn primary" data-go="choose">Make another symphony</button><button class="link" data-go="archive">Visit the graveyard</button></div></section>`;}
  if (!document.querySelector('#experience')) {
    stage.focus({preventScroll:true});
    window.scrollTo(0,0);
  } else if (visit > 1 && (document.activeElement === document.body || document.activeElement.closest('#experience, .cover'))) {
    stage.focus({preventScroll:true});
  }
}
function choices(){
  stop();
  const [,first,last,question]=groups[step];
  const revealed=tracks[piece.ids[step]-1];
  const steps=groups.map(([label],i)=>`<button data-step="${i}" class="${step===i?'active':''}" ${i>piece.ids.length?'disabled':''} ${i===step?'aria-current="step"':''}><span>${label}</span><small>${tracks[piece.ids[i]-1]?.word||''}</small></button>`).join('');
  const options=tracks.slice(first-1,last).map(t=>`<button data-id="${t.id}" aria-pressed="${t.id===revealed?.id}">${t.word}</button>`).join('');
  stage.innerHTML=`<section class="composer"><div class="section-title"><h2>Choose your sound</h2></div><div class="tabs">${steps}</div><div class="workbench"><figure>${orchestraMap(piece.ids)}<figcaption><span>Your orchestra</span><b>${piece.ids.length} of 15 seats</b></figcaption></figure><div class="selection"><p class="kicker">Sound ${step+1} of 5</p><h3>${question}</h3><div class="opts">${options}</div><div class="reveal" aria-live="polite">${revealed?`<p><em>${revealed.word}</em> takes the ${revealed.instrument.toLowerCase()} seat.</p><small class="part-role">${esc(revealed.title)}</small><div class="phrase-lane">${waveform(revealed)}</div><div class="audition-actions"><button class="btn" id="audition" aria-pressed="false">Preview recording</button><button class="btn primary" id="next">${step===4?'Hear your symphony':'Continue'}</button></div>`:''}</div></div></div></section>`;
  stage.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{step=+b.dataset.step;choices();$('.opts button').focus({preventScroll:true});});
  stage.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{piece.ids[step]=+b.dataset.id;choices();$('#audition').focus({preventScroll:true});});
  if(revealed)$('#audition').onclick=()=>previewRecording(revealed);
  if(revealed)$('#next').onclick=()=>{if(step===4){piece.balance=true;navigate('player');play();}else{step++;choices();$('.opts button').focus({preventScroll:true});}};
}
function noteStrip(notes,start,span,tick){
  const pitches=notes.map(note=>note[2]);
  const low=Math.min(...pitches)-1,range=Math.max(6,Math.max(...pitches)-low+1);
  const bars=notes.filter(([t,d])=>t<start+span && t+d>start).map(([t,d,p])=>{
    const x=Math.max(0,t-start)/span*320;
    const width=(Math.min(t+d,start+span)-Math.max(t,start))/span*320;
    const y=28-22*(p-low)/range;
    return `<rect class="ink" data-on="${t}" data-off="${t+d}" x="${x}" y="${y}" width="${Math.max(.6,width-.5)}" height="3.5" rx="1"/>`;
  }).join('');
  const grid=Array.from({length:Math.ceil(span/4)},(_,i)=>`<path d="M${i*4/span*320} 4v30"/>`).join('');
  return `<svg class="notes" viewBox="0 0 320 38" preserveAspectRatio="none" aria-hidden="true"><g class="beats">${grid}</g>${bars}<line class="needle" x1="0" x2="0" y1="1" y2="37" transform="translate(${(tick-start)/span*320} 0)"/></svg>`;
}
function animateStrip(parent,tick,start,span,audible){
  parent.querySelector('.needle').setAttribute('transform','translate('+Math.min(320,Math.max(0,(tick-start)/span*320))+' 0)');
  parent.querySelectorAll('.ink').forEach(n=>n.classList.toggle('now',audible && +n.dataset.on<=tick && tick<+n.dataset.off));
}
function drawGenerated(score){
  const tick=elapsed*score.bpm/15;
  const span=32,start=Math.floor(tick/span)*span;
  let remaining=0,last=-1;
  score.parts.forEach((notes,i)=>{
    const row=$('[data-voice="'+piece.ids[i]+'"]'),lane=row.querySelector('.note-lane');
    if(lane.dataset.start!==String(start)){lane.innerHTML=noteStrip(notes,start,span,tick);lane.dataset.start=start;}
    animateStrip(lane,tick,start,span,playing);
    const state=Chamber.stateAt(notes,tick);
    const label=state==='departed'?'Departed':!playing?(elapsed?'Paused':'Ready'):state==='resting'?'Rest':'Playing';
    const indicator=row.querySelector('.voice-state');
    if(indicator.textContent!==label)indicator.textContent=label;
    row.dataset.state=state;
    const seat=$('[data-seat="'+piece.ids[i]+'"]');
    seat.classList.toggle('occupied',state!=='departed');
    seat.classList.toggle('rest',state==='resting' && playing);
    if(state!=='departed'){remaining++;last=i;}
  });
  const ensemble=remaining===0?'Silence':remaining===1?selected()[last].instrument+' alone':remaining+' voices remain';
  if($('#ensemble').textContent!==ensemble)$('#ensemble').textContent=ensemble;
}
function waveform(track) {
  const bars=mixProfiles[track.id-1].wave.map((value,i)=>{
    const height=Math.max(1,value*.32);
    return `M${i*3+1} ${18-height/2}v${height}`;
  });
  return `<svg class="wave" viewBox="0 0 288 36" preserveAspectRatio="none" aria-hidden="true"><path d="${bars.join(' ')}"/></svg>`;
}

async function previewRecording(track) {
  const button=$('#audition');
  const lane=$('.phrase-lane');
  const reset=()=>{
    button.setAttribute('aria-pressed','false');
    button.textContent='Preview recording';
    lane.style.setProperty('--progress','0%');
  };
  stop();
  if(button.getAttribute('aria-pressed')==='true'){reset();return;}
  const token=transportId;
  const audio=new Audio('assets/sound-'+track.id+'.mp3');
  voices=[audio];
  audio.volume=volume;
  button.setAttribute('aria-pressed','true');
  button.textContent='Stop preview';
  audio.ontimeupdate=()=>{
    if(token===transportId)lane.style.setProperty('--progress',100*audio.currentTime/track.duration+'%');
  };
  audio.onended=()=>{if(token===transportId)reset();};
  try{await audio.play();}
  catch{
    if(token===transportId){reset();button.textContent='Retry preview';}
  }
}

// Estimate masking from the six spectral components learned from the recordings.
// Smooth the level changes and only attenuate. No edits to pitch, rate, or timing.
function balancePlan(items) {
  const series=items.map(t=>mixProfiles[t.id-1].frames);
  const levels=series.map(frames=>frames.map(v=>Math.hypot(...v)));
  return series.map((frames,i)=>{
    const gains=frames.map((vector,k)=>{
      const level=levels[i][k];
      if(!level)return 1;
      let masking=0;
      series.forEach((other,j)=>{
        const otherLevel=levels[j][k];
        if(j===i||!otherLevel)return;
        const dot=vector.reduce((sum,v,n)=>sum+v*other[k][n],0);
        const similarity=dot/(level*otherLevel);
        masking+=similarity*similarity*level/(level+otherLevel);
      });
      return Math.max(.35,1/(1+.7*masking));
    });
    return gains.map((_,k)=>{
      const window=gains.slice(Math.max(0,k-2),k+3);
      return window.reduce((sum,gain)=>sum+gain,0)/window.length;
    });
  });
}

let mixPlan=[];
let mixContext;
let gainNodes=[];
function connectMixer(){
  if(location.protocol==='file:' || !window.AudioContext)return;
  mixContext??=new AudioContext();
  if(!gainNodes.length){
    gainNodes=voices.map(audio=>{
      audio.volume=1;
      const gain=mixContext.createGain();
      gain.gain.value=0;
      mixContext.createMediaElementSource(audio).connect(gain).connect(mixContext.destination);
      return gain;
    });
  }
  return mixContext.resume();
}

function setMix(){
  const frameIndex=Math.floor(elapsed*2);
  const fraction=elapsed*2-frameIndex;
  voices.forEach((audio,i)=>{
    const curve=mixPlan[i];
    const left=curve[frameIndex]??1;
    const right=curve[frameIndex+1]??left;
    const level=piece.balance?left+(right-left)*fraction:1;
    const value=volume*level/Math.sqrt(voices.length);
    const node=gainNodes[i];
    if(node)node.gain.setTargetAtTime(value,mixContext.currentTime,.035);
    else audio.volume=value;
  });
}

function player(){
  elapsed=0;
  const items=selected(), end=performanceDuration(piece);
  voices=piece.score?[]:items.map(t=>{const a=new Audio('assets/sound-'+t.id+'.mp3');a.preload='auto';a.volume=volume;return a;});
  gainNodes=[];
  mixPlan=piece.score?[]:balancePlan(items);
  const fields=['title','artist','album'].map((k,i)=>`<label>${['Song name','Artist','Album'][i]}<input maxlength="100" data-field="${k}" placeholder="${['Untitled symphony','Anonymous','Untitled album'][i]}" value="${esc(piece[k])}"></label>`).join('');
  const rows=piece.score?items.map((t,i)=>`<li class="score-row" data-voice="${t.id}"><div class="part-name"><strong>${t.instrument}</strong><small>${t.word} · ${Chamber.roles[i]}</small></div><div class="note-lane"></div><span class="voice-state">Ready</span></li>`).join(''):items.map(t=>`
    <li class="voice-row" data-voice="${t.id}">
      <div class="voice-detail"><strong>${t.instrument}</strong><small title="${esc(t.title)}">${esc(t.title)}</small></div>
      <div class="recording-lane">${waveform(t)}</div>
      <span class="voice-time">${clock(t.duration)}</span>
    </li>`).join('');
  const mixControls=`<div class="mix-controls">
    <button role="switch" id="balance" aria-checked="${!!piece.balance}">AI balance</button>
    <span id="mix-label" aria-live="polite"></span>
  </div>`;
  stage.innerHTML=`<section class="recital"><div class="recital-head"><div><h2>${esc(piece.title||'My Own Symphony')}</h2>${piece.source?`<p class="subtle">${esc(piece.artist||'Anonymous')} · ${dateOf(piece)}</p>`:`<details><summary>Name this performance</summary><div class="meta">${fields}</div></details>`}</div></div>
    <div class="recital-body"><figure class="stage-monitor">${orchestraMap(piece.ids)}<figcaption id="ensemble" role="status"></figcaption></figure>
    <div class="player">${piece.score?'<p class="score-key">Follow the vertical line. Gaps are rests.</p>':mixControls}<ul class="tracks">${rows}</ul><div class="time"><output id="stamp">0:00</output><input id="seek" aria-label="Playback position" type="range" min="0" max="${end}" step=".01" value="0"><span>${clock(end)}</span></div>
    <div class="transport"><button id="back" aria-label="Back ten seconds">−10 s</button><button class="btn primary" id="play">Play</button><button id="forward" aria-label="Forward ten seconds">+10 s</button><label class="volume">Volume <input id="volume" type="range" min="0" max="1" step=".01" value="${volume}"></label></div>
    <p role="status" id="status"></p><div class="actions"><button class="link" id="finish">Finish listening</button></div></div></div></section>`;
  stage.querySelectorAll('[data-field]').forEach(f=>f.oninput=()=>piece[f.dataset.field]=f.value);
  $('#play').onclick=()=>{if(playing){stop();$('#play').textContent='Play';sync();}else play();};
  $('#seek').oninput=e=>seek(+e.target.value);
  $('#back').onclick=()=>seek(elapsed-10);$('#forward').onclick=()=>seek(elapsed+10);
  $('#volume').oninput=e=>{volume=+e.target.value;ChamberAudio.setVolume(volume);if(!piece.score)setMix();};
  if(!piece.score){
    const toggle=$('#balance');
    const update=()=>{
      toggle.setAttribute('aria-checked',String(!!piece.balance));
      $('#mix-label').textContent=piece.balance?'Adaptive levels':'Original mix';
      setMix();
    };
    toggle.onclick=()=>{piece.balance=!piece.balance;update();};
    update();
  }
  $('#finish').onclick=finish;
  sync();
}
function sync(){
  $('#stamp').value=clock(elapsed);$('#seek').value=elapsed;
  if(piece.score){drawGenerated(piece.score);return;}
  setMix();
  const live=[];
  selected().forEach((t,i)=>{
    const done=elapsed>=t.duration || (playing && voices[i].ended);
    const row=$('[data-voice="'+t.id+'"]');
    row.classList.toggle('retired',done);
    row.querySelector('.recording-lane').style.setProperty('--progress',Math.min(100,elapsed/t.duration*100)+'%');
    $('[data-seat="'+t.id+'"]').classList.toggle('occupied',!done);
    if(!done)live.push(t);
  });
  const label=live.length===0?'Silence':live.length===1?live[0].instrument+' alone':live.length+' voices';
  if($('#ensemble').textContent!==label)$('#ensemble').textContent=label;
}
function finish(){
  stop();elapsed=performanceDuration(piece);sync();
  ['#play','#back','#forward','#seek','#finish'].forEach(s=>$(s).disabled=true);
  curtainTimer=setTimeout(()=>navigate('decision'),2000);
}
function seek(position){
  const resume=playing;stop();elapsed=Math.max(0,Math.min(performanceDuration(piece),position));
  if(elapsed>=performanceDuration(piece)){finish();return;}
  sync();if(resume)play();
}
async function play(){
  const token=++transportId;
  const items=selected();
  if(piece.score){
    playing=true;$('#play').textContent='Pause';$('#status').textContent='';
    try{
      const ok=await ChamberAudio.start(piece.score,piece.ids,elapsed,volume);
      if(!ok||token!==transportId)return;
      const end=performanceDuration(piece);
      function tick(){
        if(token!==transportId)return;
        elapsed=Math.min(end,ChamberAudio.position());
        if(elapsed>=end){finish();return;}
        sync();frame=requestAnimationFrame(tick);
      }
      tick();
    }catch{if(token===transportId){stop();$('#play').textContent='Play';$('#status').textContent='Press Play to retry audio.';}}
    return;
  }
  const indexes=items.map((t,i)=>i).filter(i=>items[i].duration>elapsed);
  if(!indexes.length){finish();return;}
  const lead=indexes.reduce((a,b)=>items[a].duration>=items[b].duration?a:b);
  playing=true;$('#play').textContent='Pause';$('#status').textContent='';
  try{
    const ready=connectMixer();
    setMix();
    await Promise.all([ready,...indexes.map(i=>{
      voices[i].currentTime=elapsed;
      return voices[i].play();
    })]);
    if(token!==transportId)return;
    function tick(){
      if(token!==transportId)return;
      if(indexes.every(i=>voices[i].ended)){finish();return;}
      elapsed=voices[lead].currentTime;sync();frame=requestAnimationFrame(tick);
    }
    tick();
  }catch{if(token===transportId){stop();$('#play').textContent='Play';$('#status').textContent='Audio could not start. Press Play to try again.';}}
}
function decision(){
  const saved=Boolean(piece.source);
  const keepLabel=offline?'Keep in my graveyard':'Keep in the site graveyard';
  const caption=saved?'Leave a round of applause for this performance.':offline?'Keep this mix in this browser, or let it go.':'Kept performances can be heard by people with access to this site.';
  stage.innerHTML=`<section class="farewell"><div class="monument">${orchestraMap(piece.ids)}</div><h2>${saved?esc(piece.title||'Untitled symphony'):'After the last sound'}</h2><p class="hint">${caption}</p><div class="actions">${saved?'<button class="btn primary" id="clap">Applaud</button><button class="link" data-go="archive">Return to the graveyard</button>':`<button class="btn primary" id="keep">${keepLabel}</button><button class="btn" id="burn">Burn this performance</button>`}</div>${saved&&piece.mine?'<details class="author"><summary>Author controls</summary><button class="link" id="burn">Burn this performance</button></details>':''}<p class="subtle hint" role="status" id="notice">${saved?piece.applause+' rounds of applause':''}</p></section>`;
  if($('#keep'))$('#keep').onclick=e=>act(e.currentTarget,async()=>{
    if(offline){writeLocal([piece,...localPieces().filter(p=>p.id!==piece.id)]);scope='local';}
    else{await siteApi('keep',piece);scope='site';}
    return ()=>navigate('archive');
  });
  if($('#clap'))$('#clap').onclick=e=>act(e.currentTarget,async()=>{
    let applause;
    if(piece.source==='site')({applause}=await siteApi('clap',{id:piece.id}));
    else{
      const records=localPieces(),record=records.find(p=>p.id===piece.id);
      if(!record)throw Error('This performance has left the graveyard.');
      applause=++record.applause;writeLocal(records);
    }
    return ()=>{piece.applause=applause;$('#notice').textContent=applause+(applause===1?' round':' rounds')+' of applause';};
  });
  if($('#burn'))$('#burn').onclick=confirmBurn;
}
async function act(button,operation){
  const generation=visit;
  const buttons=Array.from(stage.querySelectorAll('button'));
  buttons.forEach(b=>b.disabled=true);
  try{const complete=await operation();if(generation===visit)complete();}
  catch(error){if(generation===visit)$('#notice').textContent=error.message||'The change could not be saved. Please try again.';}
  finally{if(generation===visit)buttons.forEach(b=>b.disabled=false);}
}
function confirmBurn(){
  stage.innerHTML=`<section><img class="ambient" src="assets/mark.svg" alt=""><h2>Let this performance go?</h2><p class="hint">${esc(piece.title||'Untitled symphony')} and its seat pattern will leave ${piece.source==='site'?'the site graveyard':piece.source==='local'?'this browser’s graveyard':'this session'}.</p><div class="actions"><button class="btn" id="cancel">Go back</button><button class="btn primary" id="confirm">Burn permanently</button></div><p id="notice" role="status"></p></section>`;
  $('#cancel').onclick=decision;
  $('#confirm').onclick=e=>act(e.currentTarget,async()=>{
    if(piece.source==='site')await siteApi('burn',{id:piece.id});
    if(piece.source==='local')writeLocal(localPieces().filter(p=>p.id!==piece.id));
    return ()=>navigate('ashes');
  });
  $('#cancel').focus();
}
function emptyPlot() {
  return '<div class="burial-plot vacant" aria-hidden="true"><span class="plot-ground"></span></div>';
}
function headstone(p) {
  const title=esc(p.title||'Untitled symphony');
  return `<div class="burial-plot occupied"><span class="plot-ground" aria-hidden="true"></span>
    <button class="headstone" data-open="${esc(p.id)}" aria-label="Listen to ${title}, by ${esc(p.artist||'Anonymous')}">
      <span class="slab"><span class="engraving">${orchestraMap(p.ids)}</span>
      <span class="inscribed-title">${title}</span><span class="inscribed-artist">${esc(p.artist||'Anonymous')}</span>
      <span class="inscribed-date">${dateOf(p)} · ${clock(performanceDuration(p))}</span></span>
      <span class="plinth"></span></button>
    <div class="grave-foot"><span>${p.applause||0} applause</span>${p.mine?`<button class="manage-grave" data-manage="${esc(p.id)}">Manage</button>`:''}</div></div>`;
}
function gardenView(records) {
  let pageIndex=0, filter='';
  const portfolio = document.body.classList.contains('project-edition');
  const compact = matchMedia('(max-width: 620px), (max-height: 600px)');
  let perPage;
  function pageSize() {
    if (!portfolio) return 8;
    return compact.matches ? 2 : 4;
  }
  const ordered=[...records].sort((a,b)=>String(a.created).localeCompare(String(b.created))||String(a.id).localeCompare(String(b.id)));
  const box=$('.records');
  box.innerHTML=`${ordered.length?'<input class="search" aria-label="Search memorials" placeholder="Find a title, artist or instrument">':''}
    <div class="burial-garden" aria-label="Symphony burial ground"><img class="garden-gate" src="assets/cemetery-gate.svg" alt="">
    <div class="garden-ground"><span class="central-aisle" aria-hidden="true"></span><div class="burial-rows"></div></div></div>
    <div class="garden-caption"><p role="status" id="garden-status"></p><div class="garden-pager"></div></div>`;
  function draw(){
    perPage=pageSize();
    const found=ordered.filter(p=>[p.title||'Untitled symphony',p.artist||'Anonymous',...p.ids.map(i=>tracks[i-1].instrument)].join(' ').toLowerCase().includes(filter));
    const pages=Math.max(1,Math.ceil(found.length/perPage));
    pageIndex=Math.min(pageIndex,pages-1);
    const plots=found.slice(pageIndex*perPage,(pageIndex+1)*perPage);
    const bedsPerSide=perPage===2 ? 1 : 2;
    const columns=Array.from({length:bedsPerSide},(_,i)=>i);
    const rows=perPage===8 ? [0,1] : [0];
    $('.burial-rows').innerHTML=rows.map(row=>{
      const bed=side=>columns.map(col=>{
        const p=plots[row*4+side*bedsPerSide+col];
        return p?headstone(p):emptyPlot();
      }).join('');
      return `<div class="burial-row"><div class="burial-bed">${bed(0)}</div><div class="burial-bed">${bed(1)}</div></div>`;
    }).join('');
    $('#garden-status').textContent=!ordered.length?'The grounds are empty. Keep a performance to place its stone here.':!found.length?'No memorials match your search.':`${found.length} ${found.length===1?'memorial':'memorials'}. Select a stone to listen.`;
    const pager=$('.garden-pager');
    pager.innerHTML=pages>1?`<button id="prior-ground" ${pageIndex===0?'disabled':''}>Previous</button><span>Ground ${pageIndex+1} of ${pages}</span><button id="next-ground" ${pageIndex===pages-1?'disabled':''}>Next</button>`:'';
    if(pages>1){$('#prior-ground').onclick=()=>{pageIndex--;draw();};$('#next-ground').onclick=()=>{pageIndex++;draw();};}
    stage.querySelectorAll('[data-open],[data-manage]').forEach(b=>b.onclick=()=>{
      piece=found.find(p=>p.id===(b.dataset.open||b.dataset.manage));
      if(b.dataset.open){navigate('player');play();}
      else{navigate('decision');if($('.author'))$('.author').open=true;}
    });
  }
  if($('.search'))$('.search').oninput=e=>{filter=e.target.value.toLowerCase().trim();pageIndex=0;draw();};
  if(portfolio) {
    const changeSize=()=>{if(box.isConnected)draw();};
    compact.addEventListener('change',changeSize);
    const cleanup=new MutationObserver(()=>{
      if(!box.isConnected){compact.removeEventListener('change',changeSize);cleanup.disconnect();}
    });
    cleanup.observe(stage,{childList:true});
  }
  draw();
}

async function archive(){
  const generation=visit;
  stage.innerHTML=`<section class="archive"><h2>The Symphony Graveyard</h2><p class="hint">${scope==='site'?'Performances kept by visitors to this site.':'Your personal graveyard, saved in this browser.'}</p>${offline?'':`<div class="scopes"><button data-scope="site" aria-pressed="${scope==='site'}">Site graveyard</button><button data-scope="local" aria-pressed="${scope==='local'}">On this device</button></div>`}<div class="records"><p role="status">Opening the graveyard…</p></div><div class="actions"><button class="btn" data-go="choose">Make Your Symphony</button></div></section>`;
  stage.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;navigate('archive');});
  try{
    const records=scope==='site'?await siteApi():localPieces();
    if(generation!==visit)return;
    gardenView(records);
  }catch(error){
    if(generation===visit){$('.records').innerHTML=`<p role="status">${esc(error.message)}</p><button class="link" data-go="archive">Try again</button>`;}
  }
}
navigate(document.querySelector('#experience') ? 'choose' : 'home');
