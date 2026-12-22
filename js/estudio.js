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
        ${Object.entries(spirits).map(([k,data])=>`<button data-spirit="${k}">${data[0]}</button>`).join('')}
      </div>
      <div class="studio-scene">
        <button class="studio-actor"><canvas width="704" height="704"></canvas></button>
        <button class="studio-turn" aria-label="Girar la criatura">${icon('M3 14C0 7 17 6 21 10Q25 16 11 17M15 13L11 17L15 21')}360°</button>
        <button class="studio-light"></button>
        <p class="studio-error" hidden>Este visor necesita WebGL 2. Puedes seguir jugando con la versión anterior.</p>
      </div>
      <div class="idea-info">
        <h3 aria-live="polite"></h3>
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
    const save=get('.idea-choose'),error=get('.studio-error');
    const tabs=box.querySelectorAll('[data-spirit]'),options=box.querySelectorAll('[data-surface]');
    const canvas=actor.querySelector('canvas'), ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/435,canvas.height/435);
    let frame=0,last=null,t=0,start=null,time=0,nextBlink=2.1,env;
    let drag=null,angle=-.31,target=angle,spin=null,ignore=false;
    let focusX=0,focusY=0,until=-1;
    const state={...pose};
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
    function frameAt(now) {
      frame=0;
      if(document.hidden)return;
      if(last!=null && now-last<1000/60-1){
        frame=requestAnimationFrame(frameAt);
        return;
      }
      const dt=last==null?0:Math.min(.06,(now-last)/1000);
      last=now;
      time+=dt;
      if(!reduced.matches) t+=dt;
      if(spin!=null){
        const p=Math.min(1,(time-spin.at)/2.9);
        target=spin.from+PI*2*(p-sin(2*PI*p)/(2*PI));
        if(p===1) spin=null;
      }
      const k=reduced.matches?1:1-Math.exp(-dt*12.7);
      angle+=(target-angle)*k;
      const a=start==null?0:Math.min(1,(time-start)/1.65);
      if(a>=1) start=null;
      const pulse=sin(PI*a);
      if(t>nextBlink+.22) nextBlink=t+2.35+Math.random()*2.9;
      const watch=time<until;
      state.lookX+=((watch?focusX:.45*sin(t*1.12))-state.lookX)*k;
      state.lookY+=((watch?focusY:.25*sin(t*1.91))-state.lookY)*k;
      Object.assign(state,{t,env,yaw:angle+.084*sin(t*1.13),blink:Math.max(0,1-Math.abs(t-nextBlink)/.12),
        action:a,pulse});
      const fly=animal==='buho' && a>.24 && a<.80?sin(PI*(a-.24)/.56)**2:0;
      ctx.clearRect(0,0,435,435);
      shade(217.5-env.sunX*40,387-12*env.sunZ,132,22,.31-fly*.12);
      shade(217.5,387,93,15,.47-fly*.32);
      for(const d of [-1,1]){
        const x=d*44*cos(state.yaw)+13*sin(state.yaw),z=13*cos(state.yaw)-d*44*sin(state.yaw);
        shade(217.5+x,387+z*.15,39,9,.62*(1-fly));
      }
      ctx.save();
      ctx.translate(0,-18*fly);
      const ok=IB.mini.draw(ctx,animal,state,style);
      ctx.restore();
      if(error.hidden!==ok) {
        error.hidden=ok;
        if(save) save.disabled=!ok;
      }
      if(ok && (!reduced.matches || start!=null)) frame=requestAnimationFrame(frameAt);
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
      if(back && animal!==name) style=IB.miniChoice(name)??0;
      animal=name;
      start=null;
      root.dataset.origin=animal;
      get('h3').textContent=spirits[name][1];
      trigger.innerHTML=icon('M10 4Q10 13 2 14Q10 15 10 22Q11 15 18 14Q11 13 10 4Z M19 2V8M16 5H22')+spirits[name][2];
      actor.setAttribute('aria-label',spirits[name][1]+'. Toca para ver el gesto o arrastra para girar.');
      scene.style.backgroundImage='url("'+IB.scene(name)+'")';
      tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spirit===animal)));
      label();
      illuminate();
    }
    function gesture(){
      if(start==null) start=time;
      refresh();
    }
    function look(e){
      if(reduced.matches) return;
      const rect=actor.getBoundingClientRect();
      focusX=IB.clamp((e.clientX-rect.left)*2/rect.width-1,-1,1);
      focusY=IB.clamp((e.clientY-rect.top)*2/rect.height-1,-1,1);
      until=time+1.6;
    }
    actor.onpointerdown=e=>{
      if(!e.isPrimary || e.button!==0) return;
      actor.setPointerCapture(e.pointerId);
      ignore=false; spin=null;
      drag={x:e.clientX,from:angle};
      look(e);
    };
    actor.onpointermove=e=>{
      if(!e.isPrimary) return;
      look(e);
      if(!drag) return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)>5) ignore=true;
      if(ignore){
        target=drag.from+dx*PI*2/actor.clientWidth;
        if(reduced.matches) refresh();
      }
    };
    actor.onpointercancel=actor.onlostpointercapture=actor.onpointerup=()=>{drag=null;};
    actor.onclick=e=>{ if(!ignore || !e.detail) gesture(); ignore=false; };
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
      else spin={from:angle,at:time};
      refresh();
    };
    trigger.onclick=gesture;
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
    document.addEventListener('visibilitychange',refresh);
    reduced.addEventListener('change',refresh);
    IB.mini.events.addEventListener('change',illuminate);
    choose(animal);
    return ()=>{
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',refresh);
      reduced.removeEventListener('change',refresh);
      IB.mini.events.removeEventListener('change',illuminate);
    };
  };
})();
