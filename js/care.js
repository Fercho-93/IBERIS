// Los encuentros comparten reloj, captura de un dedo y confirmación de partida.
// Las reglas y el lenguaje corporal pertenecen a cada actividad.
IB.careScene = function (box, c, mode, confirm, exit, rehearsal=false, visit={}) {
  const species=c.especie, pref=IB.carePreferences(c);
  const names={pet:'Contacto',comer:'Alimentación',jugar:rehearsal?'Ensayo':'Juego',lavar:pref.brush?'Cepillado':'Aseo',
    curar:pref.checkup?'Revisión':'Cura',dormir:c.durmiendo?'Amanecer':'Descanso'};
  const habitat={lince:'Monte',buho:'Bosque',toro:'Dehesa'}[species];
  const activity={jugar:IB.carePlay, lavar:IB.careTreatment, curar:IB.careTreatment, pet:IB.careTouch,
    comer:IB.careMeal, dormir:IB.careRest}[mode];
  const workshop=!rehearsal && !c.durmiendo && {comer:IB.careKitchen,jugar:IB.careHunt,
    lavar:IB.careSpa,curar:IB.careSpa,pet:IB.careTrust,dormir:IB.careShelter}[mode];
  const challenge=workshop ? IB.careChallenge(c,mode,Date.now(),visit.preview) : null;
  const vary=visit.preview!==undefined && workshop && mode!=='dormir';
  const returnLabel=vary?'Variar':'Volver';
  let full=!!workshop, scored=false, retry=false, started=false;
  const canChoose=()=>!full && mode==='jugar' && IB.hasDusk(c);
  box.innerHTML=`<section class="care" data-mode="${mode}" aria-labelledby="care-title">
    <div class="care-scene" style="background-image:url(${IB.scene(species)})">
      <div id="care-sky"></div>
      <div id="care-dusk"></div>
      <div class="care-id">
        <svg width="35" height="35" viewBox="0 0 42 42" fill="none" stroke="currentColor" aria-hidden="true">
          <circle cx="21" cy="21" r="16"/><path d="M21 0v9m0 24v9M0 21h9m24 0h9M10 32l7-15 15-7-7 15z" />
          <path fill="currentColor" d="M17 17l15-7-7 15z"/></svg>
        <div><small>${habitat} · ${names[mode]}</small><b>${IB.esc(c.nombre)}</b></div>
        <span id="care-weather" hidden></span>
        <button id="care-time" aria-pressed="false" ${canChoose()?'':'hidden'}>Ocaso</button>
      </div>
      <div id="care-field" aria-hidden="true">
        <canvas id="care-animal" width="512" height="512"></canvas>
        <div id="care-layer"></div>
      </div>
    </div>
    <div class="care-guide">
      <div class="care-track"><span id="care-phase"></span><span id="care-meter"></span></div>
      <div class="care-scale"><div id="care-fill"></div></div>
      <h2 id="care-title"></h2>
      <p id="care-hint" aria-live="polite"></p>
      <div id="care-options"></div>
      <p id="care-result" role="status" aria-atomic="true"></p>
      <button id="care-next" hidden></button>
      <div class="care-controls">
        <button id="care-simple" aria-pressed="false">Por toques</button>
        <button id="care-brief" hidden>Breve</button>
        <button id="care-again" hidden>Repetir</button>
        <button id="care-journal" hidden>Diario</button>
        <button id="care-exit">${returnLabel}</button>
      </div>
    </div>
  </section>`;
  const $=id=>box.querySelector('#care-'+id);
  const field=$('field'), animal=$('animal'), layer=$('layer'), buttons=$('options'), simple=$('simple');
  const sky=$('sky'), dusk=$('dusk'), time=$('time'), fill=$('fill'), reading=$('meter');
  const dialog=box.closest('[role=dialog]');
  dialog?.setAttribute('aria-labelledby','care-title');
  dialog?.setAttribute('aria-describedby','care-hint');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const controller=new AbortController(), events={signal:controller.signal};
  let game, pointer, bounds, visible=true, finished=false, dismounted=false, raf, observer;
  let t=0, last, activeUntil=0, finishAt=Infinity, meterValue, illumination, revision=0;

  function label(node,value) {
    if(node.textContent!==value) node.textContent=value;
  }
  function meter(value, caption='') {
    if(scored) return;
    const n=Math.round(IB.clamp(value,0,1)*200);
    if(meterValue!==n) {
      meterValue=n;
      fill.style.transform='scaleX('+n/200+')';
    }
    label(reading,caption);
  }
  function refresh() {
    const prev=Array.from(buttons.children).indexOf(document.activeElement);
    const choices=finished ? [] : game?.options?.() || [];
    const sequence=++revision;
    const items=choices.map(([text,fn,disabled])=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=text;
      button.disabled=!!disabled;
      button.onclick=()=>{
        if(sequence!==revision || !enabled() || pointer!=null) return;
        engage();
        fn();
      };
      return button;
    });
    buttons.replaceChildren(...items);
    if(prev>=0) (items[prev] || items[0] || $('exit')).focus({preventScroll:true});
  }
  function enabled(){
    return !finished && !dismounted && !IB.paused && !document.hidden;
  }
  function engage(){
    activeUntil=t+2.6;
  }
  function commit(details={}) {
    if(!enabled()) return {ok:false};
    const result=confirm(details);
    started=true;
    finished=full || !result.ok || !['pet','jugar'].includes(mode);
    if(!result.ok) api.hint('Vuelve al valle para elegir otra actividad.');
    const feedback=result.replayed && !result.learned ? 'Práctica libre · Sin coste de energía' : result.message;
    label($('result'),feedback);
    $('brief').hidden=true;
    time.hidden=finished || !canChoose();
    label($('exit'),vary?'Variar':'Terminar');
    if(finished) {
      finishAt=t;
      refresh();
      simple.hidden=$('brief').hidden=true;
      if(full && result.ok) {
        const {day}=result;
        const star=day?.earned;
        const title=IB.careTitles[mode][0];
        label($('phase'),day?.record?'Nueva marca':title);
        const best=day?.best>details.points?' · Mejor '+day.best:'';
        meter(1,details.points+' / 100'+best);
        const ending={pet:'Fin del pulso',jugar:'Revelado',lavar:'Manto limpio',comer:'La cata final',
          curar:'En equilibrio',dormir:'Nido a cubierto'};
        label($('title'),star?'Estampa conseguida':day?.record?title:details.points===100?'Sesión perfecta':ending[mode]);
        label($('hint'),details.tip || feedback);
        const note=visit.diary && day && day.count<2 ? ' · Diario '+day.count+'/2' : '';
        label($('result'),(star ? IB.dayPlan(c).title+' · ' : '')+feedback.replace(/\.$/,'')+note);
        $('again').hidden=mode==='dormir';
        $('journal').hidden=!visit.diary;
        label($('journal'),star?'Ver estampa':'Diario');
        if(day && day.count<2 && visit.next && !c.durmiendo){
          const next=$('next');
          next.hidden=false;
          label(next,day.follow+' ›');
          next.onclick=()=>visit.next(day.next);
        }
        scored=true;
      }
    }
    return result;
  }

  const api={
    c, species, mode, pref, challenge, field, layer, animal, dusk:false, simple:!!IB.careByTap,
    get reduced(){return media.matches;},
    get t(){return t;},
    title:value=>!scored && label($('title'),value), phase:value=>!scored && label($('phase'),value),
    hint:value=>!scored && label($('hint'),value), meter, refresh, commit,
    sound:(kind='tap',freq=440,pan=0)=>IB.audio.play(kind,{species,freq,pan,ms:190}),
    pulse:(kind='light')=>IB.haptic(kind)
  };

  function draw(dt,fps) {
    const pose=game?.frame?.(dt,t) || {};
    if(!time.hidden && game) {
      const busy=!!game.busy?.();
      if(time.disabled!==busy) time.disabled=busy;
    }
    const night=pose.night ?? (api.dusk ? .48 : 0);
    const warm=pose.warm ?? (api.dusk?1:0);
    const opacity=Math.round(100*night)+':'+Math.round(100*warm);
    if(illumination!==opacity) {
      illumination=opacity;
      sky.style.opacity=String(warm);
      dusk.style.opacity=String(night);
    }
    api.anchors=drawCompanion(animal,{...pose,night,warm,species,companion:c,mode,t,dt,fps,reduced:api.reduced});
  }
  function mount(){
    game?.destroy?.();
    game=null;
    layer.replaceChildren();
    field.classList.toggle('at-dusk',api.dusk);
    meter(0);
    draw(0,30);
    $('brief').hidden=!workshop || !!visit.practice || started;
    label($('brief'),full?'Breve':'Taller');
    $('weather').hidden=!full;
    if(full) {
      label($('weather'),retry||visit.practice?'Práctica':challenge.expert?'Experto':challenge.weather);
      field.setAttribute('data-weather',challenge.weather);
    }else if(workshop) field.removeAttribute('data-weather');
    time.hidden=!canChoose();
    label($('result'),'');
    game=(full?workshop:activity)(api);
    refresh();
    draw(0,30);
  }
  function coords(event) {
    return [(event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height];
  }
  function release(){
    const id=pointer;
    pointer=null;
    if(id!=null && field.hasPointerCapture(id)) field.releasePointerCapture(id);
  }
  function cancel(){
    if(pointer==null) return;
    release();
    game.cancel?.();
  }
  field.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary || pointer!=null || !enabled()) return;
    bounds=field.getBoundingClientRect();
    pointer=e.pointerId;
    field.setPointerCapture(pointer);
    engage();
    game.begin?.(coords(e),t);
  };
  field.onpointermove=e=>{if(pointer===e.pointerId) game.move?.(coords(e),t);};
  field.onpointerup=e=>{
    if(pointer!==e.pointerId) return;
    const at=coords(e);
    if(!enabled() || at.some(v=>!Number.isFinite(v) || v<0 || v>1)) return cancel();
    release();
    activeUntil=t+2.6;
    game.end?.(at,t);
  };
  field.onpointercancel=field.onlostpointercapture=e=>{if(pointer===e.pointerId) cancel();};
  function frame(now) {
    raf=null;
    if(dismounted || !visible || document.hidden || IB.paused || t-finishAt>3) return;
    const fps=IB.frameRate(pointer!=null || t<activeUntil,!!c.durmiendo && finished);
    if(last===undefined || now-last>=1000/fps-1) {
      const dt=last===undefined ? 0 : Math.min(.1,(now-last)/1000);
      last=now;
      t+=dt;
      draw(dt,fps);
    }
    raf=requestAnimationFrame(frame);
  }
  function resume(){
    last=undefined;
    if(!dismounted && raf==null) raf=requestAnimationFrame(frame);
  }
  function interrupt(){
    cancel();
    resume();
  }
  window.addEventListener('blur',interrupt,events);
  window.addEventListener('resize',interrupt,events);
  document.addEventListener('iberis:cancel-gesture',interrupt,events);
  document.addEventListener('iberis:resume',resume,events);
  document.addEventListener('visibilitychange',interrupt,events);
  if(typeof IntersectionObserver==='function'){
    observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      interrupt();
    });
    observer.observe(field);
  }
  media.addEventListener('change',interrupt,events);
  IB.mini.events.addEventListener('change',resume,events);
  $('exit').onclick=exit;
  $('journal').onclick=()=>visit.diary?.();
  $('again').onclick=()=>{
    if(!scored || dismounted || c.durmiendo) return;
    cancel();
    finished=scored=simple.hidden=false;
    retry=true;
    $('next').hidden=$('again').hidden=$('journal').hidden=true;
    finishAt=Infinity;
    label($('exit'),returnLabel);
    mount();
    resume();
    simple.focus({preventScroll:true});
  };
  $('brief').onclick=()=>{
    if(!enabled() || !workshop || visit.practice || started) return;
    cancel();
    full=!full;
    api.dusk=false;
    time.setAttribute('aria-pressed','false');
    label(time,'Ocaso');
    mount();
    resume();
  };
  time.onclick=()=>{
    if(!canChoose() || time.hidden || game.busy?.() || !enabled() || pointer!=null) return;
    api.dusk=!api.dusk;
    time.setAttribute('aria-pressed',String(api.dusk));
    time.textContent=api.dusk?'Volver al día':'Ocaso';
    mount();
  };
  simple.setAttribute('aria-pressed',String(api.simple));
  simple.onclick=()=>{
    cancel();
    api.simple=IB.careByTap=!api.simple;
    simple.setAttribute('aria-pressed',String(api.simple));
    game.onSimple?.();
    refresh();
  };
  mount();
  if(rehearsal) label($('result'),'Serie 0 · Mejor '+(Number.isSafeInteger(c.mejorSerie)?c.mejorSerie:0));
  resume();
  return ()=>{
    dismounted=true;
    cancelAnimationFrame(raf);
    controller.abort();
    observer?.disconnect();
    cancel();
    game.destroy?.();
    dialog?.removeAttribute('aria-labelledby');
    dialog?.removeAttribute('aria-describedby');
  };
};
