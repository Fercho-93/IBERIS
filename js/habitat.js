// Un solo reloj para la criatura, los contactos y el paisaje. No se avanza
// durante los minijuegos ni cuando la página queda en segundo plano.
(function () {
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
    let press, raster;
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

    function gesture(event) {
      if(event.type==='pointerdown') {
        if(!event.isPrimary || event.button!==0 ||
           event.target!==stage && !holder.contains(event.target)) return;
        lastPress=null;
        const pet=touches(event) && actor.mood!=='dormido';
        press={id:event.pointerId,x:event.clientX,y:event.clientY,angle:s.orbit||0,pet};
        if(!explore && s.volume) {
          stage.setPointerCapture(event.pointerId);
          s.orbiting=true;
        } else if(pet) {
          if(home) holder.setPointerCapture(event.pointerId);
          IB.lookAt(holder,event);
          actor.touching=true;
          s.nap=s.inspect=0;
        }
      } else if(press && press.id===event.pointerId) {
        if(event.type==='pointermove') {
          const dx=event.clientX-press.x, dy=event.clientY-press.y;
          if(Math.hypot(dx,dy)>6) press.dragged=true;
          if(s.orbiting) s.orbit=press.angle+dx*Math.PI*2/s.w;
          return;
        }
        actor.touching=false;
        if(s.orbiting) actor.until=0;
        s.orbiting=false;
        if(event.type==='pointerup') {
          // Algunos navegadores suprimen el clic tras un deslizamiento.
          // Un gesto completo debe entrar una sola vez en el cuidado normal.
          if(press.pet && home && press.dragged) {
            holder.click();
            press.consumed=true;
          } else if(press.pet && !home && (!press.dragged || explore)) {
            IB.animateSprite(holder,'pet');
          }
          lastPress=press;
        }
        press=null;
      }
    }
    const events=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
    events.forEach(name=>stage.addEventListener(name,gesture));
    let last,lastPress;

    function point(event) {
      const touch=lastPress;
      lastPress=null;
      if(!explore || !sprite.isConnected || !s.w || !event.detail ||
         event.target!==stage && !holder.contains(event.target)) return;
      if(touch?.consumed) {
        event.stopPropagation();
        return;
      }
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

    function frame(ctx,now,idle,effects) {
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
      Object.assign(s,{w,h,base,width,ceiling:world.ceiling(),slope:world.slope});
      s.light=stage.dataset.light || IB.daylight(new Date().getHours());
      if(s.mini && style==null) s.feet=[];
      s.mini=style!=null;
      IB.advanceHabitat(s,actor,elapsed,now);
      world.prepare(s);
      const resolution=s.environment.low && s.volume?448:832;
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
      world.frame(s);
      return true;
    }

    function destroy() {
      actor.touching=false;
      actor.focus=null;
      stage.removeEventListener('click',point,true);
      events.forEach(name=>stage.removeEventListener(name,gesture));
      world.destroy();
      if (!holder.querySelector('.sprite') || holder.querySelector('.sprite')===sprite) {
        delete stage.dataset.renderer;
        holder.style.removeProperty('transform');
        delete holder.dataset.motion;
      }
    }
    return {frame,destroy};
  };
})();
