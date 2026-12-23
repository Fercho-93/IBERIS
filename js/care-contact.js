// Una respiración tiene una inspiración corta y una salida de aire más larga.
// La caja torácica, la indicación de fase y el gesto usan el mismo reloj.
(function () {
  const unit=x=>Math.max(0,Math.min(1,x));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const zones={head:'Frente',cheek:'Mejilla',body:'Pecho'};
  function breath(species,t) {
    const period={lince:2.55,buho:2.88,toro:3.18}[species];
    const cycle=t/period, phase=cycle%1, out=phase>=.4;
    const u=out ? (phase-.4)/.6 : phase/.4;
    const air=.5-.5*Math.cos(Math.PI*u);
    return {out,air:out?1-air:air,index:Math.floor(cycle)};
  }

  IB.careTouch=api=>{
    const {pref,species}=api;
    const lead={lince:'Gira la cabeza y ofrece un costado.',buho:'Inclina la cabeza hacia ti.',toro:'Adelanta el pecho.'}[species];
    const response={lince:'Se apoya en tu mano y cambia de lado.',buho:'Ahueca el plumaje y baja la cabeza.',toro:'Descarga el peso sobre las patas delanteras.'}[species];
    let touch, lastPart, selected, ease=0, side=1, accepted=-10, tuned=false;
    const atZone=key=>{
      const a=api.anchors[key];
      return key==='cheek' && side<0?[2*api.anchors.mouth[0]-a[0],a[1]]:a;
    };
    function nearest(at){
      const parts=Object.keys(zones);
      return parts.reduce((a,b)=>dist(at,atZone(a))<=dist(at,atZone(b))?a:b);
    }
    function explain() {
      api.hint(api.simple?'Elige la zona que te ofrece. Después acompasa la mano con su respiración.':
        (pref.zoneKnown?'Busca '+pref.zoneName+'. ':lead+' ')+'Desliza despacio y apoya la mano al exhalar.');
    }
    api.title('Confianza');
    explain();
    function begin(at,t) {
      const part=nearest(at);
      if(dist(at,atZone(part))>.20) return;
      touch={origin:at,at,part,since:t,steady:t,coverage:0,walked:0,ready:false};
    }
    function move(at,t) {
      if(!touch) return;
      const d=dist(at,touch.at);
      touch.walked+=d;
      touch.at=at;
      if(dist(at,touch.origin)>.048) {touch.steady=t;touch.origin=at;}
      const part=nearest(at);
      if(part!==touch.part) {
        if(touch.ready) explain();
        touch.part=part;
        touch.coverage=0;
        touch.ready=false;
      }
    }
    function stroke(part,t,match) {
      if(!api.commit({zone:part,technique:match?'pulso':undefined}).ok) return;
      accepted=t;
      tuned=match;
      lastPart=part;
      selected=null;
      if(part===pref.zone) {
        side*=-1;
        pref.zoneKnown=true;
      }
      api.hint(match?response:part===pref.zone?'Mantén la mano quieta mientras suelta el aire.':lead+' Prueba otra zona.');
      api.sound(match?'settle':'brush',220,side*.3);
      api.refresh();
    }
    function end(at,t) {
      if(!touch) return;
      move(at,t);
      const hand=touch;
      touch=null;
      if(dist(at,atZone(hand.part))>.19) return explain();
      if(hand.walked<.047 && t-hand.since<.34) {
        api.hint('Recorre el pelaje o deja la mano apoyada durante la exhalación.');
        return;
      }
      stroke(hand.part,t,hand.ready && hand.part===pref.zone);
    }
    function cancel(){
      if(touch) explain();
      touch=null;
    }
    function options() {
      if(!api.simple) return [];
      if(!selected) return Object.entries(zones).map(([key,title])=>[title,()=>{
        selected=key;
        api.hint(key===pref.zone?'Cede el peso hacia la mano. Sigue el ritmo de su respiración.':'Mantiene el cuerpo erguido. Puedes probar otra zona.');
        api.refresh();
      }]);
      return [['Cambiar zona',()=>{selected=null;explain();api.refresh();}],
        ['Acompasar',()=>stroke(selected,api.t,selected===pref.zone)]];
    }
    function frame(dt,t) {
      const b=breath(species,t), since=t-accepted;
      const part=touch?.part || selected || (since<1.6?lastPart:pref.zone);
      const offered=part===pref.zone;
      const pressure=touch && dist(touch.at,atZone(part))<.2;
      if(pressure && offered && !touch.ready) {
        const calm=t-touch.steady>.1;
        touch.coverage=unit(touch.coverage+dt*(b.out && calm ? 1.72 : -.32));
        if(touch.coverage>=1) {
          touch.ready=true;
          api.pulse('light');
          api.hint('El cuerpo se relaja. Retira la mano despacio.');
        }
      }
      const relief=unit(1-since/1.6);
      const target=pressure ? .34+.66*touch.coverage : selected ? .36 : relief*(tuned?1:.58);
      ease+=(target-ease)*(api.reduced?1:1-Math.exp(-dt*11));
      const reached=touch?.ready || (!touch && tuned && relief>0);
      api.phase(reached?'En sintonía':b.out?'Exhala':'Inspira');
      api.meter(reached?1:pressure?touch.coverage:b.air,pressure?'Contacto':'Respiración');
      const focus=touch?.at || atZone(part);
      const gaze=unit(focus[0])*2-1;
      const bias=species==='buho'?-.54:species==='toro'?.29:.74;
      return {breath:2.8*b.air-1.4,zone:part,pet:ease,relief:unit(ease*1.17),
        tilt:side*bias*(1-ease)+gaze*ease,turn:side*.52*(1-ease),lean:side*.55*ease,
        approach:ease,progress:unit(since/1.6),joy:relief,x:touch?gaze:side*.46,y:(focus[1]-.5)*1.6};
    }
    return {begin,move,end,cancel,frame,options,onSimple(){selected=null;explain();}};
  };

  IB.careRest=api=>{
    const waking=api.c.durmiendo;
    const arc=document.createElement('div');
    arc.className='sun-path';
    arc.innerHTML='<i></i>';
    api.layer.append(arc);
    const sun=arc.firstElementChild;
    let touch, progress=0, light=Number(waking), doneAt, pulses=new Set(), guided=0;
    const direction=waking?-1:1;
    api.title(waking?'Primera luz':'Última luz');
    function explain() {
      api.hint(api.simple?(waking?'Deja entrar la luz en dos etapas.':'Atenúa la luz en dos exhalaciones.'):
        waking?'Desliza hacia arriba para abrir el día.':'Baja el sol al exhalar. Pausa al inspirar y continúa en la siguiente exhalación.');
    }
    explain();
    function begin(at) {
      touch={at,initial:progress,beats:new Set(pulses),previous:progress};
    }
    function move(at,t) {
      if(!touch) return;
      progress=unit(touch.initial+direction*(at[1]-touch.at[1])*1.63);
      const beat=breath(api.species,t);
      const delta=progress-touch.previous;
      if(delta>0 && beat.out && !waking) {
        if(touch.index!==beat.index){touch.index=beat.index; touch.amount=0;}
        touch.amount+=delta;
        if(touch.amount>=.13) pulses.add(beat.index);
      }
      touch.previous=progress;
    }
    function cancel(){
      if(touch){ progress=touch.initial; pulses=touch.beats; touch=null; }
    }
    function finish(t) {
      if(progress<.91) {
        api.hint(progress<.03?(waking?'Desliza hacia el cielo.':'Desliza hacia la hierba.'):
          waking?'Eleva la luz hasta el horizonte.':'Continúa en la siguiente exhalación. Puedes volver a apoyar el dedo más arriba.');
        return;
      }
      if(!api.commit({technique:!waking && (guided>=2 || pulses.size>=2)?'ocaso':undefined}).ok) return;
      doneAt=t;
      progress=1;
      api.sound('settle');
      api.hint(waking?'Vuelve a mirar el valle.':'El descanso continúa aunque cierres el juego.');
    }
    function end(at,t){
      move(at,t);
      touch=null;
      finish(t);
    }
    function options() {
      if(!api.simple) return [];
      return [[waking?(guided?'Abrir el día':'Aclarar el cielo'):(guided?'Segunda exhalación':'Primera exhalación'),()=>{
        guided++;
        progress=Math.max(progress,.5*guided);
        if(guided===1) api.hint(waking?'Deja entrar el resto de la luz.':'El pecho desciende. Acompaña una segunda exhalación.');
        else finish(api.t);
        api.refresh();
      }]];
    }
    function frame(dt,t){
      const b=breath(api.species,t);
      const done=doneAt!=null;
      const night=waking?1-progress:progress;
      light+=(night-light)*(api.reduced?1:1-Math.exp(-dt*8));
      sun.style.top=(10+light*69)+'%';
      sun.style.left=(17+Math.sin(Math.PI*light)*5)+'%';
      sun.style.opacity=String(1-unit((light-.74)/.26));
      api.phase(done?(waking?'Amanecer':'En reposo'):waking?'Despertar':b.out?'Exhala':'Inspira');
      api.meter(progress,done?(waking?'Día':'Noche'):waking?'Luz':(guided||Math.min(2,pulses.size))+' / 2 ciclos');
      return {night:light,rest:light,warm:Math.sin(light*Math.PI),waking,
        x:-.45,y:light-.38,breath:2.5*b.air-1.25,progress:done?unit((t-doneAt)/1.42):0};
    }
    return {begin,move,end,cancel,frame,options,onSimple:explain};
  };
})();
