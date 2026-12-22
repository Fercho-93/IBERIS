// Posición normalizada en el claro. El reloj local se detiene al abrir
// un minijuego, cambiar de pestaña o activar la reducción de movimiento.
(function () {
  const smooth = value => { const v=IB.clamp(value,0,1); return v*v*(3-2*v); };
  const mix = (a,b,f) => a+(b-a)*f;
  IB.habitat = (sprite,actor) => {
    const holder=sprite.parentElement;
    const stage=holder.parentElement;
    const home=stage.id==='stage';
    if (!home && !stage.matches('.album-scene')) return null;
    const world=IB.landscape(stage,actor.species);
    if (!world) return null;
    const owl=actor.species==='buho', bull=actor.species==='toro';
    const age=Number(sprite.style.getPropertyValue('--s'));
    const stride=bull ? 132 : 166;
    const explore=home || stage.dataset.explore==='true';
    const active=explore && ['normal','feliz'].includes(actor.mood);
    const motion=active && IB.locomotion(actor.species,sprite.dataset.stage);
    const state={owl,bull,stride,dir:1,phase:0,weight:0,t:0,flight:0,progress:0,investigate:0};
    let u=.5,depth=0,trip=null,last=0,next=home ? 1.8 : .85,goal=null,round=0;

    function point(event) {
      if (!active || !sprite.isConnected || event.target!==stage) return;
      const rect=stage.getBoundingClientRect();
      const x=event.clientX-rect.left, y=event.clientY-rect.top;
      state.marker={x,y,time:state.t};
      goal={u:IB.clamp(x/rect.width,.14,.86),depth:IB.clamp((state.base-y)/(.16*rect.height),0,1)};
      next=state.t;
    }
    stage.addEventListener('click',point);

    function travel(w,width,h) {
      let target=goal;
      goal=null;
      if (!target) {
        round++;
        target=round%3===0 ? {u:.5,depth:0} : {u:u<.51 ? .78 : .22,depth:.56+Math.random()*.42};
      }
      const border=(width*age*(1-target.depth*.41)*.53+6)/w;
      target.u=IB.clamp(target.u,border,1-border);
      const distance=Math.hypot((target.u-u)*w,(target.depth-depth)*h*.16);
      if (distance<4) { next=state.t+1;return; }
      state.dir=target.u>u ? 1 : -1;
      const speed=(bull ? .33 : .48)*width*age*actor.pace;
      const duration=owl ? 1.55 : IB.clamp(distance/speed+.5,1.1,4.2);
      trip={u,depth,target,start:state.t,duration};
    }

    // Fundido breve entre dos dibujos de distinta perspectiva al girar.
    let previous, changed=0, facing=1, wasMoving=false;
    function frame(ctx,now,idle) {
      const w=stage.clientWidth,h=stage.clientHeight,width=holder.offsetWidth;
      if (!width || !h || !w) return false;
      const base=holder.offsetTop+holder.offsetHeight;
      const dt=Math.max(0,Math.min(.075,(now-last)/1000));
      last=now;
      state.t+=dt;
      state.dt=dt;
      const {t}=state;
      const reaction=actor.action && now-actor.start<1700;
      if (reaction) {
        trip=null;
        next=t+1.4;
      } else if (active && motion.ready() && (!trip || goal) && t>=next) {
        travel(w,width,h);
      }
      let flight=0;
      if (trip) {
        const elapsed=t-trip.start;
        const p=Math.min(1,elapsed/trip.duration);
        const f=smooth(p);
        const old=u, oldDepth=depth;
        u=mix(trip.u,trip.target.u,f);
        depth=mix(trip.depth,trip.target.depth,f);
        const distance=Math.hypot((old-u)*w,(oldDepth-depth)*h*.16);
        state.phase+=distance*480/(width*age*(1-depth*.41)*stride);
        state.progress=p;
        state.weight=smooth(p*6)*smooth((1-p)*6);
        const pause=owl ? 0 : 1.12;
        state.investigate=Math.sin(Math.PI*IB.clamp((elapsed-trip.duration)/1.12,0,1))**2;
        if (owl) flight=h*.32*Math.sin(Math.PI*p);
        if (elapsed>=trip.duration+pause) {
          trip=null;
          next=t+(home ? 3.2 : 1.6)+Math.random()*1.25;
        }
      }
      const scale=1-depth*.41;
      const size=width*age*scale;
      const x=IB.clamp(u*w,size*.52+3,w-size*.52-3);
      const ground=base-depth*h*.16;
      const z=owl && trip ? 1-.22*Math.sin(state.progress*Math.PI) : 1;
      if (trip && owl) flight=Math.min(flight,Math.max(0,ground-size*z*.63-(home ? 81 : 6)));
      const jump=actor.action==='jugar' ? Math.sin(Math.PI*IB.clamp((now-actor.start)/950,0,1))*size*.11 : 0;
      Object.assign(state,{w,h,base,x,size,ground,flight:flight+jump,moving:!!trip});
      const mode=trip ? (owl ? 'flight' : state.progress<1 ? 'walk' : 'inspect') : 'rest';
      if (holder.dataset.motion!==mode) holder.dataset.motion=mode;
      const direction=trip ? state.dir : x>w*.6 ? -1 : 1;
      if (wasMoving!==!!trip || direction!==facing) {
        if (!previous) {
          const canvas=document.createElement('canvas');
          canvas.width=ctx.canvas.width;
          canvas.height=ctx.canvas.height;
          previous=canvas.getContext('2d');
        }
        if (previous) {
          previous.setTransform(1,0,0,1,0,0);
          previous.clearRect(0,0,previous.canvas.width,previous.canvas.height);
          if (direction!==facing) previous.setTransform(-1,0,0,1,previous.canvas.width,0);
          previous.drawImage(ctx.canvas,0,0);
          changed=t;
        }
        facing=direction;
        holder.dataset.facing=facing===1 ? 'right' : 'left';
        wasMoving=!!trip;
      }
      const offset=home ? 'translateX(-50%) ' : '';
      holder.style.transform=offset+'translate('+(x-w/2)+'px,'+(ground-base-flight)+'px) scale('+
        (scale*z*direction)+','+scale*z+')';
      world.frame(state);
      if (trip) {
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
        ctx.translate(416,736);
        ctx.scale(640/480,640/480);
        motion.draw(ctx,state);
      } else {
        idle(ctx,actor,now);
      }
      if (previous && t-changed<.16) {
        const f=smooth((t-changed)/.16);
        ctx.save();
        ctx.setTransform(1,0,0,1,0,0);
        ctx.globalCompositeOperation='destination-in';
        ctx.fillStyle='rgba(0,0,0,'+f+')';
        ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha=1-f;
        ctx.drawImage(previous.canvas,0,0);
        ctx.restore();
      }
      return true;
    }

    function destroy() {
      stage.removeEventListener('click',point);
      world.destroy();
      if (!holder.querySelector('.sprite') || holder.querySelector('.sprite')===sprite) {
        holder.style.removeProperty('transform');
        delete holder.dataset.motion;
        delete holder.dataset.facing;
      }
    }
    return {frame,destroy};
  };
})();
