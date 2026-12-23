// Visor de los modelos del juego. En cada comparación conservamos el
// ángulo, el instante de la animación y la dirección de la luz.
(function(){
  const {sin,cos,PI}=Math;
  const spirits={
    lince:['Lince','Ascua','Zarpazo'],
    buho:['Búho','Selene','Aletear'],
    toro:['Toro','Brezal','Embestir']
  };
  const names=IB.mini.finishes;
  const times=['Día','Ocaso','Noche'];
  const lightIcon=['M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12',
    'M3 16H21M6 20H18M6 16A6 6 0 1 1 18 16M12 3V5M2 9L4 10M22 9L20 10',
    'M20 15A9 9 0 0 1 9 4A9 9 0 1 0 20 15Z'];
  const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const jumpIcon=icon('M12 16V4M6 10L12 4L18 10M5 19Q12 22 19 19');
  const flyIcon=icon('M2 5Q10 6 12 13Q14 6 22 5Q21 15 12 19Q3 15 2 5Z');
  const duration={jugar:1.15,vuelo:2.4,especial:1.25,pet:1.38};
  const pulse=p=>p>0 && p<1 ? sin(PI*p)**2 : 0;
  const pose={t:0,walk:0,phase:0,blink:0,lookX:0,lookY:0,action:0,pulse:0,pet:0,rest:0,eat:0,yaw:-.31};

  function atmosphere(name,hour) {
    return IB.sceneLight({light:['dia','dorado','noche'][hour],depth:0,flight:0,h:435,
      width:435,base:387.5,t:0,owl:name==='buho',bull:name==='toro'});
  }

  IB.studio=(box,initial,back,companion)=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let animal=Object.hasOwn(spirits,initial)?initial:'lince';
    let style=IB.miniChoice(animal)??0, hour=0;
    box.innerHTML=`<section class="ideas studio" aria-label="Espíritus 3D">
      ${back?'<button class="idea-back" aria-label="Volver a evoluciones">'+icon('M20 12H4M11 5L4 12L11 19')+'</button>':''}
      <h2>Espíritus 3D</h2>
      <div class="idea-tabs" role="group" aria-label="Especie">
        ${Object.entries(spirits).map(([k,data])=>`<button data-spirit="${k}"><b>${data[1]}</b> ${data[0]}</button>`).join('')}
      </div>
      <div class="studio-scene">
        <button class="studio-actor"><canvas width="704" height="704"></canvas></button>
        <button class="studio-turn" aria-label="Girar la criatura">${icon('M3 14C0 7 17 6 21 10Q25 16 11 17M15 13L11 17L15 21')}360°</button>
        <button class="studio-light"></button>
        <p class="studio-error" hidden>Este visor necesita WebGL 2. Puedes seguir jugando con la versión anterior.</p>
      </div>
      <div class="idea-info" role="group" aria-label="Movimientos">
        <button class="studio-sleep"></button>
        <button class="studio-play"></button>
        <button class="idea-action"></button>
      </div>
      <div role="group" class="idea-forms studio-options" aria-label="Acabado">
        ${names.map((n,i)=>`<button data-surface="${i}"><canvas aria-hidden="true" width="214" height="156"></canvas>${n}</button>`).join('')}
      </div>
      ${back?'<button class="idea-choose"></button>':''}
    </section>`;
    const get=sel=>box.querySelector(sel);
    const root=get('.studio'), scene=get('.studio-scene'), actor=get('.studio-actor');
    const trigger=get('.idea-action'),light=get('.studio-light'),turn=get('.studio-turn');
    const sleep=get('.studio-sleep'),play=get('.studio-play');
    const save=get('.idea-choose'),error=get('.studio-error');
    const tabs=box.querySelectorAll('[data-spirit]'),options=box.querySelectorAll('[data-surface]');
    const canvas=actor.querySelector('canvas'), ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/435,canvas.height/435);
    let frame=0,last=null,t=0,env;
    let sleeping=false,rest=0,rise=-Infinity,current='',pending='',elapsed=0;
    let drag=null,angle=-.31,target=angle,spin=null,ignore=false;
    const viewer={until:-1};
    const state={...pose,onPose:contact};
    const budget=IB.frameBudget();
    const restDuration=()=>animal==='toro'?1.78:1.48;
    function label(){
      options.forEach((b,i)=>b.setAttribute('aria-pressed',String(style===i)));
      if(!save) return;
      const selected=IB.miniChoice(animal);
      options.forEach((b,i)=>{
        b.toggleAttribute('data-current',i===selected);
        b.setAttribute('aria-label',names[i]+(i===selected?', en uso':''));
      });
      const active=selected===style;
      save.setAttribute('aria-pressed',String(active));
      const subject=animal===companion?'Usar '+names[style]+' en el juego':
        'Guardar '+names[style]+' para el '+spirits[animal][0].toLowerCase();
      save.textContent=active?'Volver al modelo clásico':subject;
    }
    function thumbnails(){
      options.forEach((b,index)=>{
        const thumb=b.querySelector('canvas'), c=thumb.getContext('2d');
        c.setTransform(1,0,0,1,0,0);
        c.clearRect(0,0,thumb.width,thumb.height);
        c.translate(107,0);
        c.scale(.711,.711);
        c.translate(-217.5,-23);
        IB.mini.draw(c,animal,{...pose,env},index);
      });
    }
    function shade(x,y,rx,ry,alpha) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(rx,ry);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,'#2f1e1a');
      grad.addColorStop(1,'#29182500');
      ctx.globalAlpha=alpha;
      ctx.fillStyle=grad;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    // Proyectar los apoyos de la pose real, incluso con las patas recogidas.
    // El lienzo del visor aún está vacío cuando llega la malla animada.
    function contact(bones){
      if(!IB.miniAnchors) return;
      const {feet,x,z,hands,palm}=IB.miniAnchors[animal];
      const lift=state.lift||0, fly=Math.min(1,lift/86);
      const c=cos(state.yaw), d=sin(state.yaw);
      ctx.save();
      ctx.translate(0,lift);
      shade(217.5-env.sunX*(40+lift*.6),387-(12+lift*.12)*env.sunZ,132,22+10*fly,.31-fly*.1);
      shade(217.5,387,93,15+6*fly,.47-.35*fly);
      function support(name,position,radius){
        const [u,h,v]=bones.find(b=>b.name===name).at(position);
        const depth=v*c-u*d, scale=1+depth*.00021;
        const load=IB.clamp(1-(lift+(h-radius)*scale)/13,0,1);
        if(load>0) shade(217.5+scale*(u*c+v*d),217.5+scale*(170+.12*depth),39,9,.62*load);
      }
      for(let i=0;i<2;i++){
        support(feet[i],[i?x:-x,0,z],0);
        if(hands && state.chestFold>.3) support(hands[i],[i?palm[0]:-palm[0],palm[1],palm[2]],palm[3]);
      }
      ctx.restore();
    }

    function sleepLabel(){
      sleep.innerHTML=icon(lightIcon[sleeping?0:2])+(sleeping?'Despertar':'Dormir');
      sleep.toggleAttribute('data-active',sleeping);
    }
    function highlight(){
      const name=pending||current;
      play.toggleAttribute('data-active',name==='jugar'||name==='vuelo');
      trigger.toggleAttribute('data-active',name==='especial');
    }
    function gesture(name){
      if(sleeping && name!=='pet'){
        sleeping=false;
        sleepLabel();
      }
      rise=-Infinity;
      if(reduced.matches) {
        rest=Number(sleeping);
        current=current===name?'':name;
      } else pending=current===name?'':name;
      highlight();
      refresh();
    }
    // Dejar que termine el salto y apoyar las patas antes de tumbarse.
    // Se puede invertir el movimiento de descanso en cualquier instante.
    function animate(dt){
      if(current && !reduced.matches && (elapsed+=dt)>=duration[current]){
        current='';
        highlight();
      }
      if(!current || current==='pet'){
        rest=IB.clamp(rest+(sleeping?dt:-dt)/restDuration(),0,1);
      }
      if(!current && pending && (!rest || pending==='pet')){
        current=pending;
        elapsed=0;
        pending='';
      }
      // Con movimiento reducido el gesto es una pose fija. Otro toque
      // devuelve al animal al reposo sin reproducir el recorrido.
      const progress=!current?0:reduced.matches?.48:elapsed/duration[current];
      const pet=current==='pet'?pulse(progress):0;
      const action=current==='pet'?0:progress;
      Object.assign(state,{t,dt,env,yaw:angle,species:animal,kind:current,rest,pet,blink:0,
        stretch:pulse((t-rise)/1.31),action});
      IB.miniGesture(state);
      if(!reduced.matches) IB.miniAttention(state,viewer,dt,t);
    }
    function frameAt(now) {
      frame=0;
      if(document.hidden || IB.paused)return;
      const active=drag || spin || current || pending || t<viewer.until || Math.abs(target-angle)>.01 || rest!==Number(sleeping);
      const fps=IB.frameRate(active,sleeping && !active);
      if(last!=null && now-last<1000/fps-1){
        frame=requestAnimationFrame(frameAt);
        return;
      }
      const dt=last==null||reduced.matches?0:Math.min(.08,(now-last)/1000);
      env.quality=budget(dt,fps);
      last=now;
      t+=dt;
      if(spin!=null){
        const p=Math.min(1,(t-spin.at)/2.9);
        target=spin.from+PI*2*(p-sin(2*PI*p)/(2*PI));
        if(p===1) spin=null;
      }
      const k=reduced.matches?1:1-Math.exp(-dt*12.7);
      angle+=(target-angle)*k;
      animate(dt);
      ctx.clearRect(0,0,435,435);
      // Reservar el mismo espacio por encima de las orejas en las tres
      // especies. La cámara no cambia de tamaño en mitad de un salto.
      ctx.save();
      ctx.translate(217.5,380);
      ctx.scale(.84,.84);
      ctx.translate(-217.5,-387.5-(state.lift||0));
      const ok=IB.mini.draw(ctx,animal,state,style);
      ctx.restore();
      if(error.hidden!==ok) {
        error.hidden=ok;
        if(save) save.disabled=!ok;
      }
      if(ok && !reduced.matches) frame=requestAnimationFrame(frameAt);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      last=null;
      if(!document.hidden) frame=requestAnimationFrame(frameAt);
    }
    function illuminate(){
      scene.dataset.time=hour;
      env=atmosphere(animal,hour);
      light.innerHTML=icon(lightIcon[hour])+times[hour];
      light.setAttribute('aria-label',times[hour]+'. Cambiar a '+times[(hour+1)%3].toLowerCase());
      thumbnails();
      refresh();
    }
    function choose(name){
      cancelTurn();
      if(back && animal!==name) style=IB.miniChoice(name)??0;
      animal=name;
      viewer.species=name;
      viewer.until=-1;
      state.attention=null;
      state.expression=null;
      pending=current='';
      highlight();
      rest=0;
      sleeping=false;
      rise=-Infinity;
      sleepLabel();
      root.dataset.origin=animal;
      play.innerHTML=animal==='buho'?flyIcon+'Volar':jumpIcon+'Saltar';
      trigger.innerHTML=icon('M10 4Q10 13 2 14Q10 15 10 22Q11 15 18 14Q11 13 10 4Z M19 2V8M16 5H22')+spirits[name][2];
      actor.setAttribute('aria-label',spirits[name][1]+'. Toca para acariciar o arrastra para girar.');
      scene.style.backgroundImage='url("'+IB.scene(name)+'")';
      tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spirit===animal)));
      label();
      illuminate();
    }
    function look(e){
      if(reduced.matches) return;
      const rect=actor.getBoundingClientRect();
      viewer.horizontal=IB.clamp((e.clientX-rect.left)*2/rect.width-1,-1,1);
      viewer.gaze=IB.clamp((e.clientY-rect.top)*2/rect.height-1,-1,1);
      viewer.until=t+1.6;
    }
    actor.onpointerdown=e=>{
      if(drag || !e.isPrimary || e.button!==0) return;
      actor.setPointerCapture(e.pointerId);
      ignore=false; spin=null;
      target=angle;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:angle,time:e.timeStamp,speed:0};
      look(e);
    };
    actor.onpointermove=e=>{
      if(!e.isPrimary || drag && drag.id!==e.pointerId) return;
      look(e);
      if(!drag) return;
      const dx=e.clientX-drag.x;
      if(Math.hypot(dx,e.clientY-drag.y)>5) ignore=true;
      if(ignore){
        const next=drag.from+dx*PI*2/actor.clientWidth;
        const dt=Math.max(.001,(e.timeStamp-drag.time)/1000);
        const speed=IB.clamp((next-target)/dt,-7,7);
        drag.speed+=(speed-drag.speed)*(1-Math.exp(-dt*26));
        drag.time=e.timeStamp;
        target=next;
        if(reduced.matches) refresh();
      }
    };
    // Un giro rápido conserva un poco de impulso. Al detener el dedo
    // antes de levantarlo se puede encuadrar una postura con precisión.
    actor.onpointerup=e=>{
      if(drag?.id!==e.pointerId) return;
      if(ignore && !reduced.matches) target+=.065*drag.speed*Math.exp(-.026*(e.timeStamp-drag.time));
      drag=null;
    };
    function cancelTurn(){
      if(!drag) return;
      const {id}=drag;
      drag=null;
      target=angle;
      viewer.until=-1;
      ignore=true;
      if(actor.hasPointerCapture(id)) actor.releasePointerCapture(id);
    }
    actor.onpointercancel=actor.onlostpointercapture=e=>{
      if(e.pointerId===drag?.id) cancelTurn();
    };
    actor.onclick=e=>{ if(!ignore || !e.detail) gesture('pet'); ignore=false; };
    actor.onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        spin=null;
        target+=(e.key==='ArrowLeft'?-1:1)*PI/6;
        refresh();
      }
    };
    turn.onclick=()=>{
      if(reduced.matches) target+=PI*.5;
      else spin={from:angle,at:t};
      refresh();
    };
    sleep.onclick=()=>{
      sleeping=!sleeping;
      pending='';
      rise=!sleeping && rest>.6 ? t+(rest-.45)*restDuration() : -Infinity;
      if(reduced.matches){
        rest=Number(sleeping);
        current='';
      }
      highlight();
      sleepLabel();
      refresh();
    };
    play.onclick=()=>gesture(animal==='buho'?'vuelo':'jugar');
    trigger.onclick=()=>gesture('especial');
    light.onclick=()=>{hour=(hour+1)%3;illuminate();};
    tabs.forEach(b=>b.onclick=()=>choose(b.dataset.spirit));
    options.forEach((b,i)=>b.onclick=()=>{style=i;label();refresh();});
    if(back){
      get('.idea-back').onclick=()=>back(animal);
      save.onclick=()=>{
        IB.setMini(animal,IB.miniChoice(animal)===style?-1:style);
        IB.refreshPortraits();
        label();
      };
    }
    function motionPreference(){
      cancelTurn();
      spin=null;
      state.attention=null;
      state.expression=null;
      Object.assign(state,{lookX:0,lookY:0,irisX:0,irisY:0,earAim:0,sway:0,tilt:0,listen:0,breath:0});
      rest=Number(sleeping);
      rise=-Infinity;
      pending=current='';
      highlight();
      refresh();
    }
    window.addEventListener('blur',cancelTurn);
    document.addEventListener('iberis:cancel-gesture',cancelTurn);
    document.addEventListener('visibilitychange',cancelTurn);
    document.addEventListener('visibilitychange',refresh);
    document.addEventListener('iberis:resume',refresh);
    reduced.addEventListener('change',motionPreference);
    IB.mini.events.addEventListener('change',illuminate);
    choose(animal);
    return ()=>{
      cancelTurn();
      cancelAnimationFrame(frame);
      window.removeEventListener('blur',cancelTurn);
      document.removeEventListener('iberis:cancel-gesture',cancelTurn);
      document.removeEventListener('visibilitychange',cancelTurn);
      document.removeEventListener('visibilitychange',refresh);
      document.removeEventListener('iberis:resume',refresh);
      reduced.removeEventListener('change',motionPreference);
      IB.mini.events.removeEventListener('change',illuminate);
    };
  };
})();
