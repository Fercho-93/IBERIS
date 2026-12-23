// Una sola escena por cuidado. El estado de la partida lo confirma el anfitrión.
IB.careScene = function (box, companion, mode, confirm, exit) {
  const species=companion.especie, name=companion.nombre;
  const labels={ pet:'Acariciar', jugar:'Jugar', comer:'Comer', lavar:'Lavar', curar:'Curar', dormir:'Dormir' };
  const spots={ head:'Coronilla', cheek:'Mejilla', body:'Pecho' };
  const flowers=[[.2,.82],[.50,.88],[.8,.82]];
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const relax=()=>media.matches;
  const clamp=v=>Math.max(0, Math.min(1, v));
  const dist=(a,b)=>Math.hypot(a[0]-b[0], a[1]-b[1]);
  const mix=(a,b,u)=>[a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u];
  const owl=()=>mode==='jugar' && species==='buho';
  const soundFx=(kind='tap',freq=550)=>IB.audio.play(kind,{species,freq,ms:170});
  const pref=IB.carePreferences(companion);
  const brush=mode==='lavar' && pref.brush;
  const debris=companion.ultimaAventura ? {lince:'briznas',buho:'polen',toro:'barro'}[species] : 'barro';
  const waking=companion.durmiendo;
  const title={
    pet:'¿Dónde le gusta?', jugar:{lince:'La hoja fugitiva',buho:'El eco de las flores',toro:'Un pase de corcho'}[species],
    comer:'Pan de estrella', lavar:brush?'Un buen cepillado':'Después del paseo',
    curar:'La hoja de luz', dormir:waking?'De vuelta al sol':'La última luciérnaga'
  }[mode];
  const action=waking?'Despertar':brush?'Cepillar':labels[mode];
  box.innerHTML=`<section class="care" aria-labelledby="care-title">
    <div class="care-scene" style="background-image:url(${IB.scene(species)})">
      <div id="care-dusk"></div>
      <div id="care-field" aria-hidden="true">
        <canvas id="care-animal" width="512" height="512"></canvas>
        <div id="care-marks"></div>
        <div id="care-aim" hidden></div>
        <div id="care-item" hidden></div>
        <div id="care-sparkles"></div>
      </div>
      <span class="care-label">${IB.icon(mode==='pet'?'salud':mode)}${action} · ${IB.esc(name)}</span>
    </div>
    <div class="care-guide">
      <h2 id="care-title">${title}</h2>
      <div role="status" aria-atomic="true">
        <p id="care-hint"></p>
        <p id="care-result"></p>
      </div>
      <div id="care-options"></div>
      <div class="care-controls">
        <button id="care-simple" aria-pressed="false">Por toques</button>
        <button id="care-exit">Volver</button>
      </div>
    </div>
  </section>`;
  const $=id=>box.querySelector('#care-'+id);
  const field=$('field'), item=$('item'), aim=$('aim'), marks=$('marks');
  const animal=$('animal'), dusk=$('dusk');
  const dialog=box.closest('[role=dialog]');
  dialog?.setAttribute('aria-labelledby','care-title');
  dialog?.setAttribute('aria-describedby','care-hint');
  const hint=message=>{ $('hint').textContent=message; };
  const listener=new AbortController();
  const events={signal:listener.signal};
  let simple=!!IB.careByTap, t=0, last, visible=true, redraw=true, raf, observer, fps=30;
  let anchors, start, hand, reaction, zone, glow, timer, healed, finished, rewarded;
  let asleep=waking, dark=Number(asleep), half=false, notes=[], dirt=brush?[1,1]:[0,0];

  function position(el,at) {
    el.style.left=100*at[0]+'%';
    el.style.top=100*at[1]+'%';
  }
  function mark(kind,at,cls='') {
    const node=document.createElement('span');
    node.className='mark '+cls;
    node.innerHTML=careArt(kind);
    position(node,at);
    marks.append(node);
    return node;
  }
  function sparkle(at) {
    const box=$('sparkles');
    box.replaceChildren();
    for(let i=0;i<6;i++) {
      const spark=document.createElement('i');
      spark.className='spark';
      spark.textContent='✦';
      const a=i*Math.PI/3;
      position(spark,[at[0]+.15*Math.sin(a),at[1]+.14*Math.cos(a)]);
      box.append(spark);
      if(!relax()) spark.animate([
        {opacity:0,translate:'0 8px',scale:.4},
        {opacity:1,translate:'0 0',scale:1},
        {opacity:0,translate:'0 -19px',scale:.6}
      ],{duration:680,delay:i*40,fill:'both'});
    }
    clearTimeout(timer);
    timer=setTimeout(()=>box.replaceChildren(),960);
  }
  function option(label,fn) {
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{ if(!reaction && !finished && !hand && !IB.paused) fn(); };
    $('options').append(button);
  }
  function target() {
    if(mode==='comer') return anchors.mouth;
    if(mode==='dormir') return [.21,asleep?.26:.84];
    if(mode==='jugar') return species==='toro'?anchors.mouth:[.5,.79];
    if(mode==='pet') return anchors[pref.zone];
    return anchors.body;
  }
  function complete(details={}) {
    const result=confirm(details);
    finished=!result.ok || !['pet','jugar'].includes(mode);
    if (!result.ok) {
      $('result').textContent=result.message;
      hint('Vuelve al valle para elegir otro cuidado.');
    } else {
      rewarded=true;
      $('result').textContent=result.replayed?'Juego libre · Sin coste ni premios extra':result.message;
      if(mode==='pet' && details.zone===pref.zone) pref.zoneKnown=true;
    }
    $('exit').textContent='Terminar';
    if(finished) {
      if($('options').contains(document.activeElement)) $('exit').focus({preventScroll:true});
      $('options').replaceChildren();
      $('simple').hidden=true;
    }
    return result.ok;
  }
  function updateTool() {
    marks.replaceChildren();
    aim.className=mode==='jugar'&&species==='lince'?'path':'';
    const art={comer:half?'mitad':'bocado',curar:'luz',dormir:'luciernaga',
      jugar:{lince:'hoja',toro:'pelota'}[species]}[mode];
    item.hidden=!art;
    item.innerHTML=art?careArt(art):'';
    start=mode==='dormir'?[.21,asleep?.84:.26]:[.16,.81];
    position(item,start);
    if(owl()) flowers.forEach(at=>mark('flor',at,'flower'));
  }
  function explain() {
    const play={lince:'Mueve la hoja por la hierba y suéltala. Prueba a cambiar de velocidad.',
      buho:'Toca dos flores en cualquier orden. '+name+' añadirá una nota a tu canción.',
      toro:'Pasa la pelota hacia el hocico. Prueba a lanzarla desde un lado.'};
    const pet={lince:'Te ofrece una mejilla.',buho:'Inclina la coronilla.',toro:'Adelanta el pecho.'};
    const food=pref.halfKnown?(pref.half?'Le gusta en trocitos. ':'Lo prefiere entero. '):'';
    const stain={briznas:'las briznas',polen:'el polen',barro:'el barro'}[debris];
    hint({
      comer:food+(simple?'Elige la porción y ofrécele el pan.':'Acerca el pan a '+(species==='buho'?'su pico':'su boca')+' y suelta. Puedes partirlo.'),
      pet:pet[species]+(simple?' Elige una zona y deja que se acerque.':' Acaricia y deja el dedo quieto un instante.'),
      jugar:simple&&!owl()?'Elige hacia dónde mandar '+(species==='lince'?'la hoja.':'la pelota.'):play[species],
      lavar:brush?'Ya está limpio. Cepilla las dos zonas que brillan.':simple?'Enjabona cada mancha y vuelve a tocar para aclarar.':'Frota '+stain+' y vuelve a pasar por la espuma para aclarar.',
      curar:simple?'Elige dónde colocar la hoja de luz.':'Guía la hoja de luz hasta el pecho para despejar la niebla.',
      dormir:asleep?'Devuelve la luciérnaga al cielo para despertar a '+name+'.':'Baja la luciérnaga a la hierba. La luz del valle sigue tu mano.'
    }[mode]);
  }
  function options() {
    const active=Array.from($('options').children).indexOf(document.activeElement);
    $('options').replaceChildren();
    if(finished) return;
    if(mode==='comer') {
      option(half?'Juntar el pan':'Partir el pan',()=>{
        half=!half;
        options();
        item.innerHTML=careArt(half?'mitad':'bocado');
        hint(half?'Dos trocitos. Ofrécele uno y observa cómo come.':'El pan está entero. Acércaselo para que lo pruebe.');
        soundFx();
      });
    }
    if(simple) tapOptions();
    if(active!==-1) $('options').children[active]?.focus({preventScroll:true});
  }
  function tapOptions() {
    if(mode==='pet'){
      for(const [key,label] of Object.entries(spots)) option(label,()=>{
        zone=key;
        hint('Has elegido '+label.toLowerCase()+'. Deja que '+name+' se acerque.');
      });
      option('Dejar que se acerque',()=>zone?respond(anchors[zone],zone):hint('Primero elige una zona.'));
    } else if(mode==='jugar'){
      if(owl()) ['Grave','Media','Aguda'].forEach((label,i)=>option(label,()=>note(i)));
      else ['Izquierda','Centro','Derecha'].forEach((label,i)=>option(label,()=>respond([.29+i*.21,.72])));
    } else if(mode==='lavar'){
      dirt.forEach((v,i)=>option((v===0?'Enjabonar ':v===2?'Lista ':brush?'Cepillar ':'Aclarar ')+(i+1),()=>{
        if(v<2) wash(new Set([i]));
      }));
    } else if(mode==='curar'){
      option('En el pecho',()=>respond(anchors.body));
      option('En la frente',()=>respond(anchors.head));
    } else if(mode==='dormir') option(asleep?'Al cielo':'A la hierba',()=>respond(target()));
    else option('Ofrecer',()=>respond(anchors.mouth));
  }

  function respond(at,part,vigor=.65) {
    if(reaction || finished) return;
    // Un pase cuenta al volver el objeto. En los demás cuidados el punto
    // de confirmación es el contacto, incluso si se bloquea el móvil.
    if(mode!=='jugar' && !complete({zone:part,half})) return;
    reaction={at,start:t,duration:1.28,part};
    if(mode==='comer'){
      const reply={lince:'olfatea el pan y da dos mordisquitos.',buho:'inclina la cabeza y recoge el pan con el pico.',toro:'lo recoge con el hocico y mastica de lado.'};
      hint(name+' '+reply[species]);
      reaction.duration=half?1.18:1.75;
    }else if(mode==='pet'){
      const pleased=part===pref.zone;
      reaction.pleased=pleased;
      const reply={lince:'¡Esa mejilla! Se frota contra tu mano.',buho:'Cierra los ojos y ahueca las plumas.',toro:'Se inclina y te devuelve un empujoncito.'};
      hint(pleased?reply[species]:name+' se relaja. Prueba otra zona.');
    }else if(mode==='jugar'){
      const side=at[0]>.5?-1:1;
      const reach=.17+.17*vigor;
      reaction.from=at;
      reaction.vigor=vigor;
      reaction.duration=1.55-.47*vigor;
      reaction.to=[.5+side*reach,.78+.06*(1-vigor)];
      hint(species==='lince'?(vigor>.58?'¡Qué salto! Atrapa la hoja en el aire.':'Se agazapa y acecha la hoja entre la hierba.'):
        (vigor>.58?'Corre a buscar la pelota y te la devuelve.':'Amortigua la pelota con el hocico.'));
    }else if(mode==='dormir'){
      asleep=!asleep;
      reaction.duration=.65;
      updateTool();
      hint(asleep?'El valle se apaga mientras '+name+' descansa.':'¡Buenos días, '+name+'! La luz ha vuelto al valle.');
    }else if(mode==='lavar') hint({lince:'Sacude las orejas y se estira.',buho:'Abre las alas y se arregla las plumas.',toro:'Suelta un resoplido de contento.'}[species]);
    else {
      healed=true;
      if(species==='toro') [[.29,.82],[.71,.85],[.82,.8]].forEach(p=>mark('flor',p));
      hint({lince:'La niebla se abre. Levanta las orejas.',buho:'Recupera el ánimo y abre las alas.',toro:'Levanta la cabeza y vuelve a mirarte.'}[species]);
    }
    if(mode!=='dormir' && mode!=='jugar') sparkle(at);
    soundFx(mode==='pet'?'pet':mode==='jugar'?'step':'care');
  }

  function tone(i){
    const flower=marks.children[i];
    if(!flower) return;
    if(glow) marks.children[glow.i]?.classList.remove('lit');
    glow={i,until:t+.3};
    flower.classList.add('lit');
    soundFx('tap',[392,494,587][i]);
  }
  function note(i){
    if(reaction || finished) return;
    notes.push(i); tone(i);
    if(notes.length===1){hint('Una nota más y '+name+' te contestará.');return;}
    const third=(notes[1]+(notes[1]>notes[0]?1:2))%3;
    reaction={start:t,duration:1.8,notes:[...notes,third],played:0};
    notes=[];
    hint(name+' repite las dos notas y añade la suya. Prueba otra melodía.');
  }
  function stains(){
    const {head,body}=anchors;
    return [[head[0]-.091,head[1]+.03],[body[0]+.08,body[1]]];
  }
  function paintDirt(preview=new Set()){
    marks.replaceChildren();
    if(!anchors) return;
    stains().forEach((at,i)=>{
      const level=dirt[i]+Number(preview.has(i));
      if(level<2) mark(brush?'brillo':level?'espuma':debris,at);
    });
  }
  function wash(visited){
    if(reaction || finished || dirt.every(v=>v===2)) return;
    for(const i of visited) dirt[i]=Math.min(2,dirt[i]+1);
    paintDirt(); options();
    if(dirt.every(v=>v===2)) respond(anchors.head);
    else if(visited.size) {
      soundFx('tap',710);
      hint(brush?'Solo queda una zona por cepillar.':dirt.includes(0)?'Queda suciedad. Pasa el dedo por la otra mancha.':'Pasa el dedo por las pompas para aclarar.');
    }
  }

  // Distancia al segmento completo, incluso si llegan pocas muestras del dedo.
  function crosses(a,b,p,radius) {
    const x=b[0]-a[0],y=b[1]-a[1];
    const f=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1));
    return dist(p,mix(a,b,f))<radius;
  }
  function coords(event){
    const r=field.getBoundingClientRect();
    return [(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height];
  }
  function nearest(at){
    const values=Object.keys(spots);
    return values.reduce((a,b)=>dist(anchors[a],at)<dist(anchors[b],at)?a:b);
  }
  function near(at){
    if(mode==='dormir') return asleep?at[1]<.44:at[1]>.66;
    if(mode==='jugar') return dist(at,hand.origin)>.095;
    return dist(at,target())<.18;
  }
  function move(at){
    const prev=hand.at;
    hand.at=at;
    if(mode==='lavar'){
      const count=hand.visited.size;
      stains().forEach((p,i)=>{if(crosses(prev,at,p,.115))hand.visited.add(i);});
      if(count!==hand.visited.size)paintDirt(hand.visited);
    }else if(mode==='pet'){
      if(dist(hand.still,at)>.04){hand.since=t;hand.still=at;}
    }else if(!owl()){
      // Dejar el centro del objeto visible por encima del pulgar.
      position(item,[at[0],Math.max(.06,at[1]-.065)]);
      aim.classList.toggle('near',near(at));
    }
  }
  field.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary || reaction || hand || finished || IB.paused) return;
    const at=coords(e);
    if(!item.hidden && dist(start,at)>.17) { hint('Empieza sobre el objeto y muévelo con un dedo.'); return; }
    if(mode==='pet' && dist(at,anchors[nearest(at)])>.215) return;
    field.setPointerCapture(e.pointerId);
    hand={id:e.pointerId,at,began:e.timeStamp,origin:at,still:at,since:t,visited:new Set()};
    move(at);
  };
  field.onpointermove=e=>{if(hand?.id===e.pointerId)move(coords(e));};
  function cancel(){
    if(!hand) return;
    const id=hand.id;
    hand=null;
    if(field.hasPointerCapture(id))field.releasePointerCapture(id);
    if(mode==='lavar')paintDirt();
    redraw=true;
    position(item,start);
    aim.classList.remove('near');
  }
  field.onpointerup=e=>{
    if(!hand || hand.id!==e.pointerId) return;
    const at=coords(e);
    if(at.some(v=>v<0 || v>1)) return cancel();
    move(at);
    const valid=near(at), visited=hand.visited;
    const distance=dist(at,hand.origin), speed=distance/Math.max(.1,(e.timeStamp-hand.began)/1000);
    const vigor=clamp(species==='lince'?speed*.55:distance*1.35);
    cancel();
    if(mode==='lavar') wash(visited);
    else if(mode==='pet'){
      const part=nearest(at);
      if(dist(anchors[part],at)<.215)respond(at,part);
    }else if(owl()){
      const i=flowers.findIndex(p=>dist(at,p)<.134);
      if(i>=0) note(i);
    }else if(valid) respond(at,undefined,vigor);
    else hint('Prueba a acercarlo un poco más o activa «Por toques».');
  };
  field.onpointercancel=field.onlostpointercapture=e=>{if(hand?.id===e.pointerId)cancel();};
  function suspend(){
    cancel();
    last=undefined;
  }
  window.addEventListener('blur',suspend,events);
  window.addEventListener('resize',suspend,events);
  document.addEventListener('iberis:cancel-gesture',suspend,events);
  document.addEventListener('visibilitychange',suspend,events);
  if(typeof IntersectionObserver==='function'){
    observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      last=undefined;
      if(!visible)cancel();
    });
    observer.observe(field);
  }
  media.addEventListener('change',()=>{redraw=true;},events);
  IB.mini.events.addEventListener('change',()=>{redraw=true;},events);

  function draw(dt){
    const r=reaction, age=r?t-r.start:0, f=r?clamp(age/r.duration):0;
    const power=relax()?1:Math.sin(Math.PI*f);
    const playing=mode==='jugar', sleeping=mode==='dormir';
    if(glow && t>=glow.until){ marks.children[glow.i]?.classList.remove('lit');glow=null; }
    if(r?.notes && r.played<3 && age>.35+.37*r.played)tone(r.notes[r.played++]);
    const invited=mode==='pet' && !r && !hand && (!rewarded || companion.caracter==='afectuoso');
    const gentle=hand && mode==='pet' && t-hand.since>.35;
    const look=hand?.at || (glow?flowers[glow.i]:r?.at || (!item.hidden?start:[.5,.5]));
    const x=clamp(look[0])*2-1;
    const night=sleeping && hand?clamp((look[1]-.26)/.58):Number(asleep);
    dark+=(night-dark)*(relax()?1:1-Math.exp(-dt*8));
    const pet=mode==='pet'?(hand?(gentle?1:.53):r?power*(r.pleased?1:.69):0):0;
    const tilt=invited?(species==='buho'?-.54:.49):pet?(hand?x:2*r.at[0]-1)*2.1:playing?x*.58:0;
    const pose={species,t,dt,mode,companion,progress:f,vigor:r?.vigor,healed,waking,fps,
      zone:mode==='pet' && hand?nearest(hand.at):r?.part || zone || pref.zone,
      approach:hand?1-clamp(dist(hand.at,target())*3):0,night:dark,rest:dark,pet,tilt,joy:r?power:0,x:invited?.44:x,
      y:(clamp(look[1])-.52)*2,eat:mode==='comer'&&r?power:0,play:(playing || mode==='curar' && species==='buho')&&r?f:0,reduced:relax()};
    anchors=drawCompanion(animal,pose);
    const mist=mode==='curar' && !healed ? (hand ? .38*clamp(dist(hand.at,anchors.body)*2.8) : .38) : 0;
    if(sleeping || mode==='curar') dusk.style.opacity=String(Math.max(dark,mist));
    aim.hidden=finished || !!r || owl() || mode==='lavar' || (mode==='pet' && (!!hand || pref.zoneKnown));
    if(!aim.hidden) position(aim,target());
    if(!r)return;
    if(mode==='comer' || mode==='curar'){
      position(item,mode==='curar'?r.at:mix(r.at,target(),clamp(f*3.6)));
      item.style.opacity=String(relax()?0:1-clamp(f*3.7));
    }
    if(playing && !owl()){
      const middle=anchors.mouth, u=clamp((f-.38)/.62);
      const at=f<.38?mix(r.from,middle,f/.38):mix(middle,r.to,u);
      if(!relax())at[1]-=.17*Math.sin(Math.PI*u);
      position(item,relax()?r.to:at);
    }
    if(f>=1){
      if(playing && complete()) {
        hint(owl()?'¿Otra melodía? Toca dos flores.':'¿Otro pase? Mueve '+(species==='lince'?'la hoja':'la pelota')+' desde donde ha caído.');
        if(r.to) {
          start=r.to;
          soundFx('tap',440);
        }
      }
      reaction=null;
      redraw=true;
      if(finished && mode!=='dormir') item.hidden=true;
      item.style.opacity='1';
      position(item,start);
    }
  }
  function frame(now){
    const moving=hand || reaction || glow || Math.abs(dark-Number(asleep))>.002;
    fps=IB.frameRate(!!moving,asleep && !moving);
    if(visible && !document.hidden && !IB.paused && (!relax() || moving || redraw) &&
      (last===undefined || now-last>=1000/fps-1)){
      const dt=last===undefined?0:Math.min(.1,(now-last)/1000);
      last=now; t+=dt; redraw=false;
      draw(dt);
    }
    raf=requestAnimationFrame(frame);
  }
  $('exit').onclick=exit;
  $('simple').setAttribute('aria-pressed',String(simple));
  $('simple').onclick=()=>{
    cancel();
    simple=IB.careByTap=!simple;
    $('simple').setAttribute('aria-pressed',String(simple));
    options();
    explain();
  };
  updateTool();
  explain();
  options();
  draw(0);
  if(mode==='lavar') paintDirt();
  raf=requestAnimationFrame(frame);
  return ()=>{
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    listener.abort();
    dialog?.removeAttribute('aria-labelledby');
    dialog?.removeAttribute('aria-describedby');
    observer?.disconnect();
    cancel();
  };
};
