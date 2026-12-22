// El claro y la arena comparten los mismos huesos que el visor de criaturas.
(function(){
  const {sin,cos,PI}=Math;
  const signed=x=>IB.clamp(x,-1,1);
  const cycle=x=>x>0 && x<1 ? x : 0;
  IB.miniStyle=(name,scene)=>{
    if(!IB.mini || IB.mini.unavailable || !IB.miniAnchors[name] || !IB.briznas?.[name]) return null;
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
    function point(name,at,floor=false,radius=0) {
      const [x,y,z]=joints[name].at(at);
      const depth=z*c-x*d, scale=unit*(1+depth*.00021);
      const p={x:s.x+scale*(x*c+z*d),
        y:s.ground-170*unit+scale*(170+depth*pose.slope)};
      if(floor) {
        p.height=Math.max(0,(s.flight+(y-radius)*scale)*480/s.size);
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
      if(parts.hands && pose.chestFold>.3 && !pose.env.compact){
        const [x,y,z,r]=parts.palm;
        pose.env.hands=parts.hands.map((name,i)=>point(name,[i?x:-x,y,z],true,r));
      }
      if(s.gait) return focus;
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

  // El dedo se mueve en pantalla. El lado de la oreja que recibe la
  // caricia se invierte al ver al animal de espaldas. En la coronilla
  // cede el cuello, en la mejilla ofrece la barbilla al cuidador.
  function nuzzle(p) {
    const {crown,cheek,body,side,dx,dy,speed}=p.contact;
    const front=cos(p.yaw), awake=1-p.tuck;
    const flex=awake*(p.species==='toro'?.71:p.species==='buho'?.87:1);
    const head=crown+cheek;
    p.lookY=signed(p.lookY+flex*(crown*(.88-p.lookY)-.38*cheek+.29*dy*head));
    p.tilt-=flex*head*(.14*p.pet+front*(.16*side+.078*dx));
    p.earAim=signed(p.earAim+awake*front*(.77*side*crown+.68*dx*head));
    p.listen=Math.max(p.listen,.74*awake*speed*crown);
    // El tronco acompaña la mano y la cadera compensa sin desplazar
    // las plantas. De perfil, el mismo gesto se convierte en flexión.
    const support=flex*(1-Math.max(p.rest,p.flight,p.walk));
    const push=support*(body+.45*cheek+.22*crown)*(.56*side+.44*dx);
    p.touchRoll=front*push;
    p.touchPitch=sin(p.yaw)*push;
    p.touchDrop=support*(.9*crown+.27*cheek+body*(.38+.62*dy));
  }

  IB.drawMiniGame=(ctx,actor,s,style)=>{
    const parts=IB.miniAnchors[actor.species], env=s.environment, gait=s.gait;
    const span=env && !env.compact ? parts.span : 407;
    const play=s.playTime<1.3, flying=!!s.air;
    const kind=flying?'vuelo':play?'jugar':actor.action||'';
    const action=kind==='basico'||kind==='especial' ? cycle(s.actionTime/.52) : 0;
    const delta=s.head-s.yaw;
    const heading=s.combat?s.yaw-(s.owl?.12:.23):s.yaw+(s.orbit||0);
    let focus;
    const pose={
      kind,species:actor.species,t:s.t,blink:s.blink,pet:s.pet,eat:s.chew,rest:s.rest,action,pulse:sin(PI*action),
      yaw:s.combat?heading-.18*s.windup+.18*s.drive-.24*s.dodge+.17*s.hit:heading,
      lookX:s.combat ? .22+.46*s.drive-.46*s.hit : s.mini ? s.lookX :
        signed(1.48*Math.atan2(sin(delta),cos(delta))+1.57*s.eyeX+.12*s.lean),
      lookY:s.mini ? s.lookY : signed(s.pitch-.91*s.eyeY+.4*s.investigate+.05*(s.sniff||0)+.35*s.guard-.34*s.hit-.22*s.stretch-.23*s.prick),
      irisX:s.mini?s.irisX:undefined,irisY:s.mini?s.irisY:undefined,
      sway:s.sway,earAim:s.earAim,brake:s.brake,expression:s.expression,contact:s.contact,
      walk:gait?.walk??(s.owl?0:s.weight*(1-s.rest)),phase:s.phase,
      steps:gait?.steps, load:gait?.load, stride:gait?.stride, arm:gait?.arm,
      hipFold:s.hipFold,chestFold:s.chestFold,tuck:s.tuck,sit:s.sit,stretch:s.stretch,
      compression:s.compression,jump:s.jump,prick:s.prick,ruffle:s.ruffle,
      spread:s.spread,flight:flying?s.liftFraction||0:s.jump||0,
      airTime:flying?s.airTime:play?s.playTime/1.3:0,flap:s.flap,hit:s.hit,guard:s.guard,
      dodge:s.dodge,joy:s.joy,concern:s.concern,greet:s.greet,paw:s.paw,
      investigate:s.investigate,listen:s.listen,turn:s.turn,lean:s.lean,shake:s.shake,
      breath:s.breath,tilt:s.tilt,stalk:s.stalk,ready:s.ready,
      env,slope:s.slope??.12,
      onPose:bones=>{ focus=project(s,pose,span,parts,bones); }
    };
    if(pose.contact) nuzzle(pose);
    // La arena usa el reloj del turno. Cerrar el mordisco y el picotazo
    // cuando se aplica el daño, incluso si se omite un fotograma.
    if(s.combat && action && !pose.expression){
      const bite=kind==='basico' && !s.bull;
      const jaw=bite ? sin(PI*cycle(s.actionTime/.25))**2 : (s.bull?.2:.58)*pose.pulse;
      pose.expression={jaw};
    }
    IB.miniAttack(pose);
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
