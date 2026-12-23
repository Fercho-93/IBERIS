// Un solo reloj para la criatura, los contactos y el paisaje. No se avanza
// durante los minijuegos ni cuando la página queda en segundo plano.
(function () {
  const ramp=x=>{x=IB.clamp(x,0,1);return x*x*(3-2*x);};

  // Medir en anchos de criatura por segundo. Un arrastre en un móvil
  // pequeño mueve el cuello igual que en el álbum a pantalla completa.
  function stroke(s,hand) {
    if(!hand && !s.contact) return;
    const c=s.contact??={velocity:{},crown:0,cheek:0,body:0,side:0,dx:0,dy:0,speed:0};
    const dt=s.dt;
    let crown=0,body=0,dx=0,dy=0;
    if(hand) {
      // La altura es relativa a los ojos proyectados, incluso al agacharse.
      crown=ramp((-hand.gaze-.01)/.23);
      body=ramp((hand.gaze-.24)/.28);
      if(dt>0) {
        const x=hand.clientX-hand.px, y=hand.clientY-hand.py;
        const norm=Math.max(1.7*s.size*dt,Math.hypot(x,y));
        dx=x/norm; dy=y/norm;
        hand.px=hand.clientX; hand.py=hand.clientY;
      }
    }
    const rate=s.bull?17:23;
    const follow=IB.followMotion;
    follow(c,'crown',crown,rate,dt);
    follow(c,'cheek',hand?1-crown-body:0,rate,dt);
    follow(c,'body',body,rate,dt);
    follow(c,'side',hand?.side||0,rate,dt);
    follow(c,'dx',dx,28,dt);
    follow(c,'dy',dy,28,dt);
    follow(c,'speed',Math.hypot(dx,dy),28,dt);
    if(!hand && c.crown+c.cheek+c.body<.001) s.contact=null;
  }

  IB.habitat = (sprite,actor) => {
    const holder=sprite.parentElement;
    const stage=holder.parentElement;
    const home=stage.id==='stage';
    if (!home && !stage.matches('.album-scene')) return null;
    const world=IB.landscape(stage,actor.species);
    if (!world) return null;
    const age=Number(sprite.style.getPropertyValue('--s'));
    const explore=home || stage.dataset.explore==='true';
    let motion;
    const s=IB.newMotion(actor);
    s.stationary=!explore;
    s.heading=s.yaw;
    let press, hand, raster;
    const probe=document.createElement('canvas');
    probe.width=probe.height=5;
    const hit=probe.getContext('2d',{willReadFrequently:true});

    // El lienzo incluye un margen transparente para los giros y saltos.
    // Muestrear sólo al tocar para distinguir una caricia de una orden de ir.
    function touches(event) {
      if(!s.volume || !hit || !raster) return holder.contains(event.target);
      const rect=raster.getBoundingClientRect();
      if(!rect.width) return false;
      const scale=raster.width/rect.width;
      const x=(event.clientX-rect.left)*scale, y=(event.clientY-rect.top)*scale;
      const r=scale*6;
      hit.clearRect(0,0,5,5);
      hit.drawImage(raster,x-r,y-r,2*r,2*r,0,0,5,5);
      const pixels=hit.getImageData(0,0,5,5).data;
      return pixels.some((channel,i)=>i%4===3 && channel>64);
    }

    function sample() {
      IB.lookAt(holder,hand);
      hand.gaze=actor.gaze||0;
      hand.side=IB.clamp(actor.horizontal||0,-1,1);
    }

    function cancel() {
      if(!press) return;
      const {capture,id}=press;
      press=hand=null;
      lastPress={consumed:true};
      actor.touching=s.orbiting=false;
      actor.until=0;
      if(capture.hasPointerCapture(id)) capture.releasePointerCapture(id);
    }

    function gesture(event) {
      if(event.type==='pointerdown') {
        if(press || !event.isPrimary || event.button!==0 ||
           event.target!==stage && !holder.contains(event.target)) return;
        lastPress=null;
        const pet=touches(event) && actor.mood!=='dormido';
        const capture=explore && pet?holder:stage;
        capture.setPointerCapture(event.pointerId);
        const {clientX:x,clientY:y}=event;
        press={id:event.pointerId,x,y,clientX:x,clientY:y,px:x,py:y,angle:s.orbit||0,pet,capture};
        if(!explore && s.volume) {
          s.orbiting=true;
        } else if(pet) {
          hand=press;
          hand.bounds=stage.getBoundingClientRect();
          hand.until=s.t+.2;
          sample();
          actor.touching=true;
          s.nap=s.inspect=0;
        }
      } else if(press && press.id===event.pointerId) {
        if(event.type==='lostpointercapture' && event.target!==press.capture) return;
        if(event.type==='pointercancel' || event.type==='lostpointercapture') return cancel();
        const dx=event.clientX-press.x, dy=event.clientY-press.y;
        if(Math.hypot(dx,dy)>6) press.dragged=true;
        press.clientX=event.clientX;
        press.clientY=event.clientY;
        if(s.orbiting && s.w) s.orbit=press.angle+dx*Math.PI*2/s.w;
        if(actor.touching && press.dragged && s.size) {
          // La captura permite salir del botón. Al alejarse del animal
          // se suelta la caricia sin premiarla ni marcar un destino.
          const x=event.clientX-hand.bounds.left-s.x;
          const y=event.clientY-hand.bounds.top-s.ground+s.flight;
          if(Math.abs(x)>.65*s.size || y>.15*s.size || y< -1.15*s.size ||
             event.type==='pointerup' && !touches(event)) return cancel();
        }
        if(event.type==='pointermove') return;
        lastPress=press;
        press=null;
        actor.touching=false;
        if(s.orbiting) actor.until=0;
        s.orbiting=false;
        // Algunos navegadores suprimen el clic tras un deslizamiento.
        // Un gesto completo debe entrar una sola vez en el cuidado normal.
        if(lastPress.dragged) lastPress.consumed=true;
        if(lastPress.pet && home) {
          // La captura también cubre la mejilla y el pecho durante un arrastre.
          lastPress.zone=lastPress.gaze<-.12?'head':lastPress.gaze>.36?'body':'cheek';
          if(lastPress.dragged) {
            holder.dataset.stroke=lastPress.zone;
            holder.click();
            delete holder.dataset.stroke;
          }
        }
        else if(lastPress.pet && !home && (!lastPress.dragged || explore)) IB.animateSprite(holder,'pet');
      }
    }
    const events=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
    events.forEach(name=>stage.addEventListener(name,gesture));
    document.defaultView?.addEventListener('blur',cancel);
    document.addEventListener?.('visibilitychange',cancel);
    document.addEventListener?.('iberis:cancel-gesture',cancel);
    let last,lastPress;

    function point(event) {
      if(!explore || !sprite.isConnected || !s.w || !event.detail ||
         event.target!==stage && !holder.contains(event.target)) return;
      const touch=lastPress;
      lastPress=null;
      if(press || touch?.consumed) {
        event.stopPropagation();
        return;
      }
      if(touch?.pet && home) event.petZone=touch.zone;
      if(touch?.pet || !touch && touches(event)) return;
      if(holder.contains(event.target)) event.stopPropagation();
      if(!['normal','feliz'].includes(actor.mood)) return;
      const rect=stage.getBoundingClientRect();
      const x=event.clientX-rect.left, y=event.clientY-rect.top;
      s.marker={x,y,time:s.t};
      s.goal={u:x/rect.width,depth:IB.clamp((s.base-y)/(.16*rect.height),0,1)};
      s.nap=s.inspect=0;
    }
    stage.addEventListener('click',point,true);

    function frame(ctx,now,idle,effects,frameRate=60) {
      const w=stage.clientWidth,h=stage.clientHeight,width=holder.offsetWidth*age;
      if (!width || !h || !w) return false;
      const base=holder.offsetTop+holder.offsetHeight;
      const elapsed=last===undefined?0:Math.max(0,(now-last)/1000);
      last=now;
      const style=IB.miniStyle?.(actor.species,stage);
      const form=home && style==null ? IB.papelHomeForm?.(actor.species) : null;
      const volume=style!=null || form!=null || IB.canDrawAnimal3D();
      if(s.w!==w || s.h!==h || s.width!==width || s.base!==base || s.volume!==volume) {
        s.feet=[];
        s.bladeMemory=[];
        s.volume=volume;
      }
      Object.assign(s,{w,h,base,width,ceiling:world.ceiling(),slope:world.slope,frameRate,elapsed});
      s.light=stage.dataset.light || IB.daylight(new Date().getHours());
      if(s.mini && style==null) s.feet=[];
      s.mini=style!=null;
      if(actor.touching) {
        if(actor.mood==='dormido') cancel();
        else sample();
      }
      IB.advanceHabitat(s,actor,elapsed,now);
      // Un toque más corto que un fotograma conserva su zona de contacto.
      if(!actor.touching && hand && s.t>=hand.until) hand=null;
      stroke(s,hand);
      world.prepare(s);
      const resolution=s.mini ? s.environment.quality?.pixels??832 : s.environment.low && s.volume?448:832;
      if(ctx.canvas.width!==resolution) ctx.canvas.width=ctx.canvas.height=resolution;
      const mini=style!=null && IB.drawMiniGame(ctx,actor,s,style);
      if(s.mini && !mini && !s.owl) IB.placeFeet(s);
      const paper=form!=null && IB.drawPaperHome(ctx,actor,s,form);
      if(s.volume && !mini && !paper && !IB.drawAnimal3D(ctx,actor.species,sprite.dataset.stage,s)) {
        // La creación del contexto puede fallar en este mismo fotograma.
        // Volver a los apoyos del dibujo sin avanzar dos veces el reloj.
        s.volume=false;
        s.bladeMemory=[];
        delete s.environment.pads;
        if(!s.owl) IB.placeFeet(s);
      }
      if(!s.volume && ctx.canvas.width!==832) ctx.canvas.width=ctx.canvas.height=832;
      raster=ctx.canvas;
      actor.focus=mini || paper || (s.volume && s.face ? {...IB.projectAnimal(s,s.face),size:s.size} : null);
      const renderer=mini?'brizna':paper?'papel':s.volume?IB.animalRenderer():'canvas';
      if (stage.dataset.renderer!==renderer) stage.dataset.renderer=renderer;
      if(!s.volume && explore) motion ??= IB.locomotion(actor.species,sprite.dataset.stage);
      if (s.volume || motion && motion.ready()) {
        const scale=s.size/width;
        const offset=home ? 'translateX(-50%) ' : '';
        holder.style.transform=offset+'translate('+(s.x-w/2)+'px,'+(s.ground-base-s.flight)+'px) scale('+scale+')';
        if (holder.dataset.motion!==s.mode) holder.dataset.motion=s.mode;
        if (!s.volume) motion.draw(ctx,s);
        const ratio=ctx.canvas.width/832;
        ctx.setTransform(ratio,0,0,ratio,96*ratio,96*ratio);
        effects(ctx,actor.action,s.actionTime,actor.species,s);
      } else {
        Object.assign(s,{x:w/2,ground:base,size:width,dir:1,flight:0});
        idle(ctx,actor,now);
      }
      if(explore && s.contacts.length && s.moving && !s.flight && IB.audio?.enabled() &&
          s.t-(s.lastStepSound||0)>.19){
        s.lastStepSound=s.t;
        IB.audio.play('step',{pan:s.u*1.6-.8,strength:.26*(1-.5*s.depth),species:actor.species});
      }
      world.frame(s);
      return true;
    }

    function destroy() {
      cancel();
      actor.touching=false;
      actor.focus=null;
      stage.removeEventListener('click',point,true);
      events.forEach(name=>stage.removeEventListener(name,gesture));
      document.defaultView?.removeEventListener('blur',cancel);
      document.removeEventListener?.('visibilitychange',cancel);
      document.removeEventListener?.('iberis:cancel-gesture',cancel);
      world.destroy();
      if (!holder.querySelector('.sprite') || holder.querySelector('.sprite')===sprite) {
        delete stage.dataset.renderer;
        holder.style.removeProperty('transform');
        delete holder.dataset.motion;
      }
    }
    // Recuperar el ritmo de juego en el primer cuadro del toque, incluso
    // si aún no se ha calculado la nueva postura.
    const active=now=>press || s.goal || s.air || s.orbiting || actor.touching ||
      now<actor.until || now-actor.start<2100 || s.moving || s.idle<3 ||
      (s.mode!=='rest' && s.mode!=='sit' && s.mode!=='sleep');
    return {frame,destroy,active};
  };
})();
