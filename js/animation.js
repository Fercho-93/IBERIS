// IBERIS — marionetas articuladas. El dibujo estático sigue siendo el
// respaldo si no hay lienzo o si el jugador prefiere reducir el movimiento.
(function () {
  const size = 640, margin = 96, rad = Math.PI / 180;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const actors = new WeakMap();
  // Sólo observar fichas y escenarios completos. La caja del personaje
  // en movimiento no debe provocar trabajo de diseño en cada fotograma.
  const visibility=typeof IntersectionObserver==='function' && new IntersectionObserver(entries=>{
    for(const entry of entries){
      const actor=actors.get(entry.target);
      if(actor) actor.outside=!entry.isIntersecting;
    }
  });
  const wave = (t) => Math.sin(2 * Math.PI * t);
  const pulse = (t) => t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 2 : 0;

  function surface(width) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = width;
    return canvas.getContext('2d');
  }

  // Cortar una sola vez. Dejar un pequeño solape de pelo o pluma en la unión.
  function split(base, joint, radius) {
    const [x, y, d] = joint, path = new Path2D(d);
    const ctx = surface(size);
    if (!ctx) return null;
    ctx.save();
    ctx.clip(path);
    ctx.drawImage(base.canvas, 0, 0);
    ctx.restore();
    base.save();
    base.globalCompositeOperation = 'destination-out';
    base.fill(path);
    base.restore();
    base.save();
    base.beginPath();
    base.arc(x, y, radius, 0, Math.PI * 2);
    base.clip();
    base.strokeStyle = base.createPattern(ctx.canvas, 'no-repeat');
    base.lineWidth = 34;
    base.lineJoin = 'round';
    base.stroke(path);
    base.restore();
    return { x, y, ctx };
  }

  function rig(img, pose) {
    const body = surface(size);
    if (!body) return null;
    body.drawImage(img, 0, 0, size, size);
    const parts = { body };
    const overlap = { head: 135, ear: 80, tail: 58, wing: 157, farWing: 145, foot: 74 };
    for (const k in overlap) {
      if (!pose[k]) continue;
      const parent = k === 'ear' && parts.head ? parts.head.ctx : body;
      parts[k] = split(parent, pose[k], overlap[k]);
      if (!parts[k]) return null;
    }
    return parts;
  }

  function turn(ctx, part, degrees) {
    if (!part) return;
    ctx.translate(part.x, part.y);
    ctx.rotate(degrees * rad);
    ctx.translate(-part.x, -part.y);
    ctx.drawImage(part.ctx.canvas, 0, 0);
  }

  function limb(ctx, part, degrees) {
    if (!part) return;
    ctx.save();
    turn(ctx, part, degrees);
    ctx.restore();
  }

  function blink(ctx, eyes, amount, species, img) {
    if (!eyes || amount <= 0) return;
    const fur = { lince: '#c79665', buho: '#b39573', toro: '#584336' };
    for (const [x, y, w, h, angle] of eyes) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * rad);
      ctx.beginPath();
      ctx.ellipse(0, 0, w + 2, h + 2, 0, 0, Math.PI * 2);
      ctx.clip();
      const edge = (amount * 2 - 1) * (h + 2);
      ctx.fillStyle = fur[species];
      ctx.fillRect(-w - 2, -h - 2, w * 2 + 4, edge + h + 2);
      // Tomar la textura del pelaje justo bajo el ojo para cubrir el iris.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-w - 2, -h - 2, w * 2 + 4, edge + h + 2);
      ctx.clip();
      ctx.globalAlpha = .78;
      const unit = img.naturalWidth / size;
      ctx.drawImage(img, (x - w) * unit, (y + h + 5) * unit, w * 2 * unit, h * unit, -w - 2, -h - 2, w * 2 + 4, h * 2 + 4);
      ctx.restore();
      ctx.strokeStyle = '#281c17';
      ctx.lineWidth = 4;
      const lid = Math.min(edge, 0);
      ctx.beginPath();
      ctx.moveTo(-w, lid - 3);
      ctx.quadraticCurveTo(0, lid + h * .7, w, lid - 3);
      ctx.stroke();
      ctx.restore();
    }
  }

  function draw(ctx, actor, now) {
    const { parts, pose, species, mood, action } = actor;
    const t = now / 1000 * actor.pace + actor.offset, elapsed = (now - actor.start) / 1000;
    const asleep = mood === 'dormido', weak = mood === 'enfermo' || mood === 'triste';
    const energy = asleep ? .12 : weak ? .4 : 1;
    const breath = wave(t / (asleep ? 4.8 : weak ? 3.9 : 2.9));
    const listen = pulse((t % 6.7) / 1.65) - pulse(((t % 6.7) - 3.1) / 1.1);
    const twitch = pulse((t % 4.3) / .32) + .55 * pulse(((t % 4.3) - .38) / .25);
    const attention = now < actor.until ? actor.gaze : 0;
    actor.look += (attention - actor.look) * .22;
    const pet = action === 'pet' ? pulse(elapsed / 1.35) : 0;
    const eat = action === 'comer' ? pulse(elapsed / 1.6) * (1 - wave(elapsed * 2.6)) : 0;
    const shake = action === 'lavar' ? pulse(elapsed / 1.2) * wave(elapsed * 5) : 0;
    const play = ['jugar', 'win', 'especial', 'despertar'].includes(action) ? pulse(elapsed / 1.15) : 0;
    const nod = action === 'guard' || action === 'basico' ? pulse(elapsed / .46) : 0;
    const owl = species === 'buho', bull = species === 'toro';

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.translate(margin, margin + size);
    ctx.scale(1, 1 + breath * (asleep ? .024 : .012));
    ctx.translate(0, -size);
    limb(ctx, parts.tail, (bull ? 8 : 13) * (wave(t / 2.45) + .42 * wave(t / .87) + play * wave(elapsed * 3)));
    ctx.drawImage(parts.body.canvas, 0, 0);
    const flap = 4 * wave(t / 2.1) + (play * 13 + pet * 8) * wave(elapsed * 3);
    limb(ctx, parts.wing, flap);
    limb(ctx, parts.farWing, -flap);
    limb(ctx, parts.foot, -3 * listen - (bull ? 17 : 12) * play - 7 * pet);

    ctx.save();
    const tilt = energy * ((owl ? 9 : 4) * listen + actor.look * (owl ? 10 : 6) + breath * 1.4);
    const limit = owl ? 11 : 9;
    turn(ctx, parts.head, IB.clamp(tilt + 6 * eat + 6 * shake - 8 * pet + (bull ? 10 : -5) * (play + nod), -limit, limit));
    limb(ctx, parts.ear, (bull ? -1 : 1) * Math.min(15, energy * 14 * twitch + 9 * pet + 11 * shake));
    const close = Math.max(pulse((t % 3.83) / .21), pulse((t % 7.19) / .23), pet);
    blink(ctx, pose.eyes, Math.min(1, close * 1.6), species, actor.img);
    if (eat && pose.mouth) {
      const [x, y] = pose.mouth;
      ctx.fillStyle = '#edbb66';
      for (let i = 0; i < 5; i++) {
        const f = (elapsed * 2 + i * .2) % 1;
        ctx.beginPath();
        ctx.arc(x + (i % 2 ? 1 : -1) * f * 38, y + f * f * 82, 6 * (1 - f), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    effects(ctx, action, elapsed, species);
  }

  // Los efectos se dibujan en el mismo lienzo y caducan con la acción.
  function effects(ctx, action, t, species, motion) {
    if(motion?.volume && action==='especial') return IB.battleTrails(ctx,motion);
    if (!action || t > 1.65) return;
    if (action === 'lavar' || action === 'pet' || action === 'curar') {
      const bubbles = action === 'lavar';
      for (let i = 0; i < (bubbles ? 15 : 5); i++) {
        const f = (t - i * (bubbles ? .04 : .12)) / 1.05;
        if (f < 0 || f > 1) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(1, pulse(f) * 2);
        ctx.translate(50 + i * (bubbles ? 241 : 193) % 550 + wave(f + i) * 24, (bubbles ? 490 : 178) - f * (bubbles ? 460 : 230));
        ctx.scale(.65 + i % 3 * .26, .65 + i % 3 * .26);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#fff9e2';
        if (bubbles) {
          ctx.fillStyle = 'rgba(170,225,249,.42)';
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, 2 * Math.PI);
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 16, 3.5, 4.65);
          ctx.stroke();
        } else {
          const heart = action === 'pet';
          ctx.fillStyle = heart ? '#c55440' : '#9dbd50';
          const path = new Path2D(heart ? 'M0 22C-52 -12 -15 -36 0 -15C15 -36 52 -12 0 22Z' :
            'M0 -30Q4 -4 24 0Q4 4 0 30Q-4 4 -24 0Q-4 -4 0 -30Z');
          ctx.fill(path); ctx.stroke(path);
        }
        ctx.restore();
      }
    }
    if (action !== 'especial' || t > .6) return;
    const f = t / .6;
    ctx.globalAlpha = pulse(f);
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      if (species === 'buho') {
        ctx.strokeStyle = '#efe0ff';
        ctx.arc(460, 210, 36 + i * 52 + f * 80, -1.4, .9);
      } else if (species === 'lince') {
        ctx.strokeStyle = '#fff4bd';
        ctx.moveTo(420 + i * 54, 105);
        ctx.quadraticCurveTo(610 + i * 54, 230, 475 + i * 54, 150 + 400 * f);
      } else {
        ctx.strokeStyle = '#ffd18a';
        ctx.moveTo(130, 224 + i * 84);
        ctx.lineTo(-64 + i * 35, 285 + i * 84);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const headingFor=species=>species==='buho'?.68:.946;

  function battlePosition(canvas,actor,s) {
    // Mismo reloj que los huesos. El lienzo del rival ya está reflejado.
    const forward=s.special ? s.owl?22:s.bull?29:31 : 19;
    const dx=forward*s.drive-4*s.windup-8*s.dodge-3*s.hit;
    const height=s.special ? s.owl?23:s.bull?31:25 : 19;
    const up=(actor.enemy?-.967:1)*height*s.drive+6*s.dodge+3*s.prick;
    canvas.style.translate=dx||up ? dx+'% '+(-up)+'%' : '';
  }

  // Proyectar el pico, la garra o las astas a los 640 píxeles del lienzo.
  // Al girar el álbum los rastros que se alejan pasan por detrás del modelo.
  IB.battleTrails=(ctx,s)=>{
    const t=s.actionTime;
    if(!s.special || !(s.miniStrike || s.attackPoint) || t<.079 || t>.618) return;
    const f=(t-.079)/.539;
    const point=s.miniStrike || IB.projectAnimal(s,s.attackPoint);
    const x=size*.5+(point.x-s.x)*size/s.size;
    const y=size-(s.ground-s.flight-point.y)*size/s.size;
    const tint=s.owl?'#78b7ff':s.bull?'#ff8b28':'#ffc448';
    const angle=s.yaw+(s.orbit||0);
    const facing=Math.sin(angle);
    const side=s.bull?facing:point.x-s.x;
    ctx.save();
    ctx.globalAlpha=Math.min(1,Math.sqrt(pulse(f))*1.28);
    ctx.translate(x,y);
    const left=s.bull?side>0:side<0;
    const space=(left?x:size-x)+margin-14;
    const scale=Math.min(.73+.27*Math.abs(facing),space/(s.bull?260:s.owl?245:149));
    ctx.scale((side<0?-1:1)*scale,1);
    if(s.bull || Math.cos(angle)<-.15) ctx.globalCompositeOperation='destination-over';
    ctx.shadowColor=tint;
    ctx.shadowBlur=14;
    ctx.fillStyle=tint;
    ctx.strokeStyle='#fff9de';
    ctx.lineJoin='round';
    ctx.lineWidth=3.1;
    for(let i=0;i<3;i++) {
      const along=IB.clamp(f*1.72-i*.176,0,1);
      const path=new Path2D();
      if(s.owl) {
        const r=46+57*i+along*128;
        const u=.341*r+17;
        path.moveTo(u,-.76*r);
        path.quadraticCurveTo(u+.89*r,0,u,.76*r);
        path.quadraticCurveTo(u+.89*r-25,0,u,-.76*r);
      } else if(s.bull) {
        const dx=-157-along*103;
        const rise=59-i*86;
        path.moveTo(dx,rise);
        path.quadraticCurveTo(-97,rise+27,98,rise-29);
        path.quadraticCurveTo(-72,rise+74,dx,rise);
      } else {
        const dx=109-i*37;
        const top=-206+i*17+84*along;
        const end=-92+i*14+174*along;
        path.moveTo(dx-5,top);
        path.quadraticCurveTo(dx+63,-54,dx-68,end);
        path.quadraticCurveTo(dx+33,-54,dx-5,top);
      }
      ctx.fill(path);
      ctx.stroke(path);
    }
    ctx.shadowBlur=5;
    for(let i=0;i<8;i++) {
      const drift=16+f*97;
      const dx=s.bull?-131-drift*.82:(s.owl?81:32)+drift*.75;
      const ty=(s.bull?42:-32)+Math.cos(i*2.4)*(97+drift*.39);
      ctx.save();
      ctx.translate(dx+Math.sin(i*1.78)*46,ty);
      ctx.rotate(.43+i*.62+f*.79);
      ctx.fillStyle=i%2?tint:'#fff7c8';
      ctx.fillRect(-3,-8,6,16);
      ctx.restore();
    }
    ctx.restore();
  };

  function displayMotion(actor,still=false) {
    const s=IB.newMotion(actor);
    const heading=actor.combat ? headingFor(actor.species) :
      s.owl ? (still?.48:.75) : s.yaw;
    const welcome=still && !actor.combat && s.lynx && ['normal','feliz'].includes(actor.mood);
    return Object.assign(s,{
      stationary:true, heading, yaw:heading, volume:true,
      head:actor.combat ? heading-.164 : still && s.owl ? .11 : s.head,
      greet:welcome?1:0, w:960, h:640, base:560, width:480, ceiling:0
    });
  }

  // Para las fichas y la preferencia de movimiento reducido se dibuja
  // una pose del mismo modelo una sola vez. La ilustración queda de reserva.
  function portrait(sprite,ctx,scene,form,style) {
    if(!ctx) return false;
    const {species,mood,stage}=sprite.dataset;
    const fighter=!!sprite.closest('.fighter');
    const actor={species,mood,pace:1,offset:1,start:0,until:0,combat:fighter,enemy:!!sprite.closest('.enemy')};
    const s=displayMotion(actor,true);
    if(scene) {
      const holder=sprite.parentElement, field=holder.parentElement;
      Object.assign(s,{w:field.clientWidth,h:field.clientHeight,slope:scene.slope,
        width:holder.offsetWidth*Number(sprite.style.getPropertyValue('--s')),
        base:holder.offsetTop+holder.offsetHeight,ceiling:scene.ceiling(),
        light:field.dataset.light || IB.daylight(new Date().getHours())});
      if(!s.w || !s.h || !s.width) return false;
    }
    IB.advanceMotion(s,actor,0,0);
    if(scene) scene.prepare(s);
    else IB.smallScene(s,sprite,ctx);
    const mini=style!=null && IB.drawMiniGame(ctx,actor,s,style);
    const paper=form!=null && IB.drawPaperHome(ctx,actor,s,form,true);
    s.volume=!!mini || !!paper || IB.drawAnimal3D(ctx,species,stage,s);
    if(scene) {
      const field=sprite.parentElement.parentElement;
      if(mini || paper) field.dataset.renderer=mini?'brizna':'papel';
      else if(['papel','brizna'].includes(field.dataset.renderer)) delete field.dataset.renderer;
    }
    if(s.volume && s.environment?.compact) ctx.canvas.dataset.shadow='';
    scene?.frame(s);
    if(!s.volume) return false;
    ctx.canvas.style.translate='';
    ctx.canvas.dataset.still=mood;
    ctx.canvas.setAttribute('aria-hidden','true');
    if(!ctx.canvas.isConnected) sprite.append(ctx.canvas);
    return true;
  }

  IB.stillSprite=holder=>{
    const sprite=holder.querySelector('.sprite');
    if(!sprite) return;
    const current=sprite.querySelector('canvas[data-still]');
    const style=IB.miniStyle?.(sprite.dataset.species);
    if(IB.miniCard?.(sprite,style) ||
       !portrait(sprite,current?.getContext('2d')||surface(384),null,null,style)) current?.remove();
  };

  IB.refreshPortraits=()=>{
    document.querySelectorAll('.species-card:not(.selected) .portrait').forEach(IB.stillSprite);
  };

  function start(sprite, actor) {
    const img = sprite.querySelector('img');
    if (!sprite.isConnected) return;
    if(sprite.closest('.species-card')) IB.miniCard?.(sprite,IB.miniStyle?.(actor.species));
    actor.img = img;
    const compact=actor.combat || !!sprite.closest('.portrait');
    const ctx = surface(compact && IB.miniStyle?.(actor.species)!=null ? 512 : size+margin*2);
    if (!ctx) return;
    ctx.canvas.setAttribute('aria-hidden', 'true');
    const home = !!sprite.closest('#sprite-holder');
    let last = -Infinity, habitat, stillMood, stillScene, stillRenderer, stillPaint, stillForm, stillStyle;
    const scenic = home || !!sprite.closest('.album-scene');
    const foreground=!!sprite.closest('#overlay');
    let visualLast;
    if(visibility) visibility.observe(sprite);
    const preview = !scenic && displayMotion(actor);
    function model(now,dt) {
      if (!preview) return false;
      IB.advanceMotion(preview,actor,dt,now);
      if(!preview.environment) IB.smallScene(preview,sprite,ctx);
      const style=IB.miniStyle?.(actor.species);
      // Los dos rivales comparten una superficie WebGL. Mantener el
      // mismo tamaño en ambos evita reasignar sus texturas en cada turno.
      const pixels=compact && style!=null ? (IB.powerLevel()?384:512) : 832;
      if(ctx.canvas.width!==pixels) ctx.canvas.width=ctx.canvas.height=pixels;
      preview.miniStrike=null;
      const mini=style!=null && IB.drawMiniGame(ctx,actor,preview,style);
      if(!mini && pixels!==832) ctx.canvas.width=ctx.canvas.height=832;
      if (!mini && !IB.drawAnimal3D(ctx,actor.species,sprite.dataset.stage,preview)) {
        ctx.canvas.style.translate='';
        delete ctx.canvas.dataset.shadow;
        delete ctx.canvas.dataset.fighter;
        return false;
      }
      if(preview.environment && !ctx.canvas.hasAttribute('data-shadow')) ctx.canvas.dataset.shadow='';
      const ratio=ctx.canvas.width/832;
      ctx.setTransform(ratio,0,0,ratio,96*ratio,96*ratio);
      if (actor.combat) {
        if(!ctx.canvas.hasAttribute('data-fighter')) ctx.canvas.dataset.fighter='';
        battlePosition(ctx.canvas,actor,preview);
        IB.battleTrails(ctx,preview);
      } else effects(ctx,actor.action,preview.actionTime,actor.species);
      return true;
    }
    function idle(ctx, actor, now) {
      if(img.dataset.poster!==undefined) IB.miniCard(sprite,null);
      if (!actor.parts && actor.pose && img.complete && img.naturalWidth) actor.parts = rig(img, actor.pose);
      if (actor.parts) draw(ctx, actor, now);
    }
    function frame(now) {
      if(stillScene && (!sprite.isConnected || !reduced.matches)) {
        stillScene.destroy();
        stillScene=null;
      }
      if (!sprite.isConnected || reduced.matches) {
        habitat?.destroy();
        habitat = null;
        if (!sprite.isConnected) {
          if(visibility) visibility.unobserve(sprite);
          return;
        }
        if(scenic) stillScene??=IB.landscape(sprite.parentElement.parentElement,actor.species,true);
        const style=IB.miniStyle?.(actor.species,scenic ? sprite.parentElement.parentElement : null);
        const form=home && stillScene && style==null ? IB.papelHomeForm?.(actor.species) : null;
        if(stillMood!==actor.mood || stillForm!==form || stillStyle!==style ||
            stillRenderer!==IB.animalRenderer() || stillPaint!==IB.painted || stillScene?.changed()) {
          stillStyle=style;
          stillForm=form;
          stillRenderer=IB.animalRenderer();
          stillPaint=IB.painted;
          stillMood=actor.mood;
          if(!portrait(sprite,ctx,stillScene,form,style)) ctx.canvas.remove();
        }
      }
      // Saltar también las fichas tapadas por el álbum o los ajustes.
      const covered=!foreground && !document.getElementById('overlay').classList.contains('hidden');
      const active=scenic ? !habitat || habitat.active(now) : actor.combat && now-actor.start<1050;
      const sleeping=actor.mood==='dormido' && now-actor.start>2100;
      const fps=IB.frameRate(active,sleeping);
      if (now-last>=1000/fps-1 && !document.hidden && !IB.paused && !reduced.matches &&
          !actor.outside && !covered) {
        stillMood=null;
        if(ctx.canvas.dataset.still) delete ctx.canvas.dataset.still;
        const visual=actor.combat ? IB.impactTime?.(sprite,now)??now : now;
        const dt = now-last<250 ? Math.max(0,visual-visualLast)/1000 : 0;
        visualLast=visual;
        last = now;
        if (scenic && !habitat) habitat = IB.habitat(sprite, actor);
        if (!habitat?.frame(ctx, now, idle, effects, fps) && !model(visual,dt)) idle(ctx, actor, visual);
        if (!ctx.canvas.isConnected && (img.naturalWidth || habitat || preview?.mode)) sprite.append(ctx.canvas);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Mantener el reloj, el rumbo y los apoyos al cambiar el ánimo o el pelaje.
  IB.companionSprite = (holder, c, mood, stage) => {
    const sprite = holder.querySelector('.sprite');
    if (!actors.has(sprite) || sprite.dataset.species !== c.especie || sprite.dataset.stage !== stage) {
      holder.innerHTML = IB.sprite(c.especie, mood, stage, c);
      IB.animateSprite(holder);
      return;
    }
    sprite.dataset.coat = stage === 'cria' ? 'natural' : IB.coat(c);
    IB.changeMood(holder, mood);
  };

  IB.changeMood = (holder, mood) => {
    const sprite = holder.querySelector('.sprite');
    const actor = actors.get(sprite);
    if (actor.mood === mood) return;
    const { species, stage } = sprite.dataset;
    sprite.classList.replace('mood-' + actor.mood, 'mood-' + mood);
    sprite.dataset.mood = actor.mood = mood;
    actor.pose = IB.poseFor(species, stage, mood);
    actor.parts = null;
    sprite.querySelector('img').src = `img/${species}-${stage}-${mood}.webp`;
  };

  IB.animateSprite = (holder, action = '') => {
    const sprite = holder.querySelector('.sprite');
    if (!sprite) return;
    let actor = actors.get(sprite);
    if (!actor) {
      const { species, mood, stage, nature } = sprite.dataset;
      actor = { species, mood, pose: IB.poseFor(species, stage, mood), pace: IB.NATURES[nature]?.pace || 1, offset: Math.random() * 7, look: 0, until: 0 };
      actor.combat=!!sprite.closest('.fighter');
      actor.enemy=!!sprite.closest('.fighter.enemy');
      actors.set(sprite, actor);
      start(sprite, actor);
    }
    actor.action = action;
    actor.start = performance.now();
    if (!action || reduced.matches) return;
    sprite.removeAttribute('data-action');
    void sprite.offsetWidth;
    sprite.dataset.action = action;
  };

  IB.lookAt = (holder, event) => {
    const actor = actors.get(holder.querySelector('.sprite'));
    // Durante una caricia, el hábitat mide el contacto una vez por
    // fotograma. Otro dedo no puede desviar la mirada de la criatura.
    if (!actor || reduced.matches || event.isPrimary===false ||
        actor.touching && event.type==='pointermove') return;
    const focus=actor.focus;
    const rect=(focus?holder.parentElement:holder).getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x=event.clientX-rect.left-(focus?.x ?? rect.width*.5);
    const y=event.clientY-rect.top-(focus?.y ?? rect.height*.36);
    actor.horizontal=IB.clamp(x/(focus?.size ?? rect.width)*2.65,-1.45,1.45);
    actor.gaze=IB.clamp(y/(focus?.size ?? rect.height)*2.36,-1,1);
    actor.until = performance.now() + 1000;
  };
})();
