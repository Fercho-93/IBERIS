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
    const motion=explore && IB.locomotion(actor.species,sprite.dataset.stage);
    const s=IB.newMotion(actor);
    s.stationary=!explore;
    s.heading=s.yaw;
    let drag;
    function orbit(event) {
      if (event.type==='pointerdown') {
        if (explore || !s.volume || event.target!==stage) return;
        drag={id:event.pointerId,x:event.clientX,angle:s.orbit||0};
        stage.setPointerCapture(event.pointerId);
      } else if (drag && drag.id===event.pointerId) {
        if (event.type==='pointermove') s.orbit=drag.angle+(event.clientX-drag.x)*Math.PI*2/s.w;
        else drag=null;
      }
    }
    const events=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
    events.forEach(name=>stage.addEventListener(name,orbit));
    let last;

    function point(event) {
      if (!explore || !sprite.isConnected || event.target!==stage || !s.w ||
          !['normal','feliz'].includes(actor.mood)) return;
      const rect=stage.getBoundingClientRect();
      const x=event.clientX-rect.left, y=event.clientY-rect.top;
      s.marker={x,y,time:s.t};
      s.goal={u:x/rect.width,depth:IB.clamp((s.base-y)/(.16*rect.height),0,1)};
      s.nap=s.inspect=0;
    }
    stage.addEventListener('click',point);

    function frame(ctx,now,idle,effects) {
      const w=stage.clientWidth,h=stage.clientHeight,width=holder.offsetWidth*age;
      if (!width || !h || !w) return false;
      const base=holder.offsetTop+holder.offsetHeight;
      const dt=last && now-last<250 ? Math.min(.075,(now-last)/1000) : 0;
      last=now;
      if (s.w!==w || s.h!==h || s.width!==width) s.feet=[];
      Object.assign(s,{w,h,base,width,ceiling:home ? 64 : 0});
      s.light=stage.dataset.light || IB.daylight(new Date().getHours());
      IB.advanceMotion(s,actor,dt,now);
      s.volume=IB.drawAnimal3D(ctx,actor.species,sprite.dataset.stage,s);
      const renderer=s.volume?'webgl':'canvas';
      if (stage.dataset.renderer!==renderer) stage.dataset.renderer=renderer;
      if (s.volume || motion && motion.ready()) {
        const scale=s.size/width;
        const offset=home ? 'translateX(-50%) ' : '';
        holder.style.transform=offset+'translate('+(s.x-w/2)+'px,'+(s.ground-base-s.flight)+'px) scale('+scale+')';
        if (holder.dataset.motion!==s.mode) holder.dataset.motion=s.mode;
        if (!s.volume) motion.draw(ctx,s);
        ctx.setTransform(1,0,0,1,96,96);
        effects(ctx,actor.action,s.actionTime,actor.species);
      } else {
        Object.assign(s,{dt,x:w/2,ground:base,size:width,dir:1,flight:0});
        idle(ctx,actor,now);
      }
      world.frame(s);
      return true;
    }

    function destroy() {
      stage.removeEventListener('click',point);
      events.forEach(name=>stage.removeEventListener(name,orbit));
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
