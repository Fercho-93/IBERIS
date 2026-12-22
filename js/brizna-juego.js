// El claro y la arena comparten los mismos huesos que el visor de criaturas.
(function(){
  const {sin,cos,PI}=Math;
  const signed=x=>IB.clamp(x,-1,1);
  const cycle=x=>x>0 && x<1 ? x : 0;
  // Puntos en la malla de enlace. Adaptamos el ciclo de marcha original a
  // dos apoyos de 44 unidades en el lince y de 42 unidades en el toro.
  const anchors={
    lince:{feet:['footL','footR'],x:44,z:15,stride:184/88,
      gaze:['head',[0,205,85]],strike:['handR',[100,100,42]]},
    toro:{feet:['pezuña -1','pezuña 1'],x:44,z:9,stride:132/84,
      gaze:['testuz',[0,209,75]],strike:['testuz',[0,326,0]]},
    buho:{feet:['apoyo -1','apoyo 1'],x:43,z:20,stride:1,
      gaze:['cabeza',[0,201,87]],strike:['pico',[0,175,102]]}
  };
  IB.miniStyle=(name,scene)=>{
    if(!IB.mini || IB.mini.unavailable || !anchors[name] || !IB.briznas?.[name]) return null;
    return scene?.dataset.finish!=null ? Number(scene.dataset.finish) : IB.miniChoice?.(name) ?? null;
  };

  // Las tres tarjetas iniciales de Témpera se exportan de esta misma pose
  // con su sombra y margen. Así el arranque no compila shaders ni crea mallas.
  IB.miniCard=(sprite,style)=>{
    const img=sprite.querySelector('img');
    const cover=style===0 && sprite.closest('.species-card');
    if(img.dataset.poster!==undefined) {
      if(cover) return true;
      img.onerror=null;
      img.src=img.dataset.poster;
      delete img.dataset.poster;
      delete img.dataset.shadow;
      img.style.cssText='';
    }
    if(!cover) return false;
    img.dataset.poster=img.getAttribute('src');
    img.dataset.shadow='';
    img.style.cssText='position:absolute;inset:-15%;width:130%;height:130%';
    img.onerror=()=>IB.miniCard(sprite,null);
    img.src='img/brizna-'+sprite.dataset.species+'.webp';
    return true;
  };
  IB.mini?.events?.addEventListener('change',()=>IB.refreshPortraits());

  function gesture(actor,s) {
    // El impacto en la arena sucede a los 250 ms. La altura del salto y
    // el vuelo ya los calcula el reloj del claro para toda la criatura.
    if(actor.action==='basico'||actor.action==='especial') return cycle(s.actionTime/.52);
    if(s.air) return cycle((s.t-s.air.start)/s.air.duration);
    if(s.playTime<1.3) return cycle(s.playTime/(s.owl?1.3:s.bull?.88:1.04));
    if(actor.action==='win') return cycle(s.actionTime/1.05);
    return 0;
  }

  // Misma rotación, pendiente y perspectiva que el vértice de brizna.js.
  // Evaluar en onPose evita reutilizar la pose de otro combatiente.
  const bindings=new WeakMap();
  function project(s,pose,span,parts,bones) {
    let joints=bindings.get(bones);
    if(!joints) {
      joints=Object.fromEntries(bones.map(b=>[b.name,b]));
      bindings.set(bones,joints);
    }
    const c=cos(pose.yaw), d=sin(pose.yaw), unit=s.size/span;
    function point(name,at,floor=false) {
      const [x,y,z]=joints[name].at(at);
      const depth=z*c-x*d, scale=unit*(1+depth*.00021);
      const p={x:s.x+scale*(x*c+z*d),
        y:s.ground-170*unit+scale*(170+depth*pose.slope)};
      if(floor) {
        p.height=Math.max(0,(s.flight+y*scale)*480/s.size);
        p.load=Math.max(0,1-p.height/13);
      } else p.y-=s.flight+y*scale;
      return p;
    }
    const focus=point(...parts.gaze);
    focus.size=330*unit;
    if(s.special) s.miniStrike=point(...parts.strike);
    if(pose.env) {
      const pads=parts.feet.map((name,i)=>point(name,[i?parts.x:-parts.x,0,parts.z],true));
      pose.env.pads=pads;
      s.contacts=[];
      if(pose.walk>.15 && !s.flight) {
        pads.forEach((pad,index)=>{
          if(pad.load>.85 && s.miniPads?.[index].load<=.85) s.contacts.push({index});
        });
      }
      s.miniPads=pads;
    }
    return focus;
  }

  // Una copia pequeña de la silueta permite proyectar la sombra en la
  // dirección de la luz sin leer píxeles de la GPU ni duplicar la malla.
  let mask;
  function shadow(canvas,s) {
    const env=s.environment;
    if(!env?.target) return;
    const ctx=env.target;
    if(env.compact) {
      const k=canvas.width/624;
      ctx.save();
      ctx.globalCompositeOperation='destination-over';
      ctx.setTransform(k,0,0,k,k*(312-s.x),k*(552-s.ground));
      const {glow}=IB.sceneArt;
      glow(ctx,s.x,s.ground,s.size*.29,s.size*.071,'#302725bc');
      for(const foot of env.pads) {
        ctx.globalAlpha=foot.load;
        glow(ctx,foot.x,foot.y,s.size*.096,s.size*.028,'#140d09ee');
      }
      ctx.restore();
      return;
    }
    // El terreno resuelve aparte la oclusión de contacto y las huellas.
    if(env.low) return;
    if(!mask) {
      const stamp=document.createElement('canvas');
      stamp.width=stamp.height=104;
      mask=stamp.getContext('2d');
      if(!mask) return;
    }
    mask.globalCompositeOperation='copy';
    mask.drawImage(canvas,0,0,104,104);
    mask.globalCompositeOperation='source-in';
    mask.fillStyle='#372821';
    mask.fillRect(0,0,104,104);
    const scale=s.size/80, dx=env.sunX, dy=env.sunZ*s.slope;
    ctx.save();
    ctx.globalAlpha=.19*(1-.5*env.night)*Math.exp(-5*s.flight/s.size);
    ctx.transform(scale,0,scale*dx,scale*dy,s.x-s.flight*dx,s.ground-s.flight*dy);
    ctx.drawImage(mask.canvas,-52,-92);
    ctx.restore();
  }

  IB.drawMiniGame=(ctx,actor,s,style)=>{
    const parts=anchors[actor.species], env=s.environment;
    const span=env && !env.compact ? (s.lynx?470:450) : 407;
    const action=gesture(actor,s);
    const rest=Math.max(s.rest*s.rest*(3-2*s.rest)*(1-.32*(s.sick||0)),s.sit*.43,.26*s.guard);
    const delta=s.head-s.yaw;
    // En un giro sobre el sitio no hay distancia recorrida. Alternar los
    // apoyos según el arco para despegar los pies sin acelerar el paseo.
    const pivot=Math.max(0,Math.abs(s.turn||0)-.17)*(1-s.weight)*(1-rest);
    s.pivotPhase=(s.pivotPhase||0)+(s.dt||0)*pivot*3.1;
    const heading=s.combat?s.yaw-(s.owl?.12:.23):s.yaw+(s.orbit||0);
    let focus;
    const pose={
      t:s.t,blink:s.blink,pet:s.pet,eat:s.chew,rest,action,pulse:sin(PI*action),
      yaw:heading+.096*s.shake-.18*s.windup+.18*s.drive-.24*s.dodge+.17*s.hit,
      lookX:s.combat ? .22+.46*s.drive-.46*s.hit :
        signed(1.48*Math.atan2(sin(delta),cos(delta))+1.57*s.eyeX+.12*s.lean),
      lookY:signed(s.pitch-.91*s.eyeY+.4*s.investigate+.05*(s.sniff||0)+.35*s.guard-.34*s.hit-.22*s.stretch-.23*s.prick),
      walk:s.owl ? 0 : s.weight*(1-rest)+.76*pivot,
      phase:s.phase*parts.stride*span/480+s.pivotPhase,
      env,slope:s.slope??.12,
      onPose:bones=>{ focus=project(s,pose,span,parts,bones); }
    };
    const canvas=ctx.canvas, ratio=canvas.width/832, scale=ratio*640/span;
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(416*ratio,736*ratio);
    ctx.scale(scale,scale);
    ctx.translate(-217.5,-387.5);
    const drawn=IB.mini.draw(ctx,actor.species,pose,style);
    ctx.restore();
    if(!drawn) {
      if(IB.mini.unavailable) queueMicrotask(IB.refreshPortraits);
      return false;
    }
    shadow(canvas,s);
    return focus;
  };
})();
