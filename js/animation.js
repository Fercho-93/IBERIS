// IBERIS — marionetas articuladas. El dibujo estático sigue siendo el
// respaldo si no hay lienzo o si el jugador prefiere reducir el movimiento.
(function () {
  const size = 640, margin = 96, rad = Math.PI / 180;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const actors = new WeakMap();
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
  function effects(ctx, action, t, species) {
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

  // Para las fichas y la preferencia de movimiento reducido se dibuja
  // una pose del mismo modelo una sola vez. La ilustración queda de reserva.
  function portrait(sprite,ctx) {
    if(!ctx) return false;
    const {species,mood,stage}=sprite.dataset;
    const actor={species,mood,pace:1,offset:1,start:0,until:0};
    const fighter=!!sprite.closest('.fighter');
    const heading=fighter?1.12:species==='buho'?.48:.73;
    const s=Object.assign(IB.newMotion(actor),{
      stationary:true, heading, yaw:heading, head:fighter?.94:.11,
      w:960, h:640, base:560, width:480, ceiling:0
    });
    IB.advanceMotion(s,actor,0,0);
    if(!IB.drawAnimal3D(ctx,species,stage,s)) return false;
    ctx.canvas.dataset.still=mood;
    ctx.canvas.setAttribute('aria-hidden','true');
    if(!ctx.canvas.isConnected) sprite.append(ctx.canvas);
    return true;
  }

  IB.stillSprite=holder=>{
    const sprite=holder.querySelector('.sprite');
    if(sprite) portrait(sprite,surface(384));
  };

  function start(sprite, actor) {
    const img = sprite.querySelector('img');
    if (!sprite.isConnected) return;
    actor.img = img;
    const ctx = surface(size + margin * 2);
    if (!ctx) return;
    ctx.canvas.setAttribute('aria-hidden', 'true');
    const home = !!sprite.closest('#sprite-holder');
    let last = -Infinity, habitat, stillMood;
    const scenic = home || !!sprite.closest('.album-scene');
    const fps = home || sprite.closest('[data-explore=true]') ? 60 : 30;
    const preview = !scenic && Object.assign(IB.newMotion(actor), {
      stationary:true, heading:sprite.closest('.fighter') ? 1.24 : .75,
      w:960, h:640, base:560, width:480, ceiling:0
    });
    function model(now,dt) {
      if (!preview) return false;
      IB.advanceMotion(preview,actor,dt,now);
      if (!IB.drawAnimal3D(ctx,actor.species,sprite.dataset.stage,preview)) return false;
      ctx.setTransform(1,0,0,1,96,96);
      effects(ctx,actor.action,preview.actionTime,actor.species);
      return true;
    }
    function idle(ctx, actor, now) {
      if (!actor.parts && actor.pose && img.complete && img.naturalWidth) actor.parts = rig(img, actor.pose);
      if (actor.parts) draw(ctx, actor, now);
    }
    function frame(now) {
      if (!sprite.isConnected || reduced.matches) {
        habitat?.destroy();
        habitat = null;
        if (!sprite.isConnected) return;
        if(stillMood!==actor.mood) {
          stillMood=actor.mood;
          if(!portrait(sprite,ctx)) ctx.canvas.remove();
        }
      }
      // No repintar la mascota detrás de los minijuegos ni del combate.
      if (now - last >= 1000 / fps - 1 && !document.hidden && !reduced.matches &&
          (!home || document.getElementById('overlay').classList.contains('hidden'))) {
        stillMood=null;
        if(ctx.canvas.dataset.still) delete ctx.canvas.dataset.still;
        const dt = now-last<250 ? (now-last)/1000 : 0;
        last = now;
        if (scenic && !habitat) habitat = IB.habitat(sprite, actor);
        if (!habitat?.frame(ctx, now, idle, effects) && !model(now,dt)) idle(ctx, actor, now);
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
    if (!actor || reduced.matches) return;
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
