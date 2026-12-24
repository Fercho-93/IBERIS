// La escena controla el reloj. Cada lienzo conserva su propia mirada y
// respiración, aunque varias criaturas compartan el mismo visor WebGL.
(function () {
  const actors = new WeakMap();
  const width = 435, floor = 380, slope = .12;
  const unit = value => IB.clamp(value, 0, 1);
  const pulse = phase => Math.sin(Math.PI * unit(phase)) ** 2;
  const sizes = { cria: .755, joven: .8, adulto: .84 };
  // En las láminas de papel cada silueta ocupa una parte distinta de la
  // celda. La cara se proyecta desde el modelo. El pecho usa el atlas.
  const paperChest = {
    lince: [[.48, .60], [.45, .57], [.54, .49]],
    buho: [[.51, .58], [.47, .61], [.50, .51]],
    toro: [[.42, .69], [.56, .57], [.50, .63]]
  };
  const shapes = {
    lince: { torso: 'chest', mouth: [0, 173, 94], head: [0, 250, 69], cheek: [56, 184, 70] },
    buho: { torso: 'pecho', mouth: [0, 182, 101], head: [0, 250, 72], cheek: [57, 178, 80] },
    toro: { torso: 'tronco', mouth: [0, 161, 84], head: [0, 248, 77], cheek: [62, 187, 72] }
  };
  // Las ilustraciones de reserva muestran un ligero giro respecto a la cámara.
  const portraits = {
    lince: { mouth: [.445, .602], head: [.48, .43], cheek: [.575, .58], body: [.49, .72] },
    buho: { mouth: [.55, .565], head: [.51, .43], cheek: [.632, .565], body: [.50, .72] },
    toro: { mouth: [.56, .61], head: [.535, .43], cheek: [.65, .56], body: [.54, .72] }
  };

  function fallback(actor) {
    const {ctx, species, pose, zoom} = actor;
    if (!actor.image) {
      const image = actor.image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (actors.get(ctx.canvas) === actor && actor.fallback) fallback(actor);
      };
      image.src = 'img/brizna-' + species + '.webp';
    }
    // También sin WebGL conservamos el encuadre y los objetivos táctiles.
    const k = zoom / sizes.adulto;
    const left = .5 * (1 - k), top = (1 - k) * floor / width - pose.lift * zoom / width;
    if (actor.image.complete && actor.image.naturalWidth) {
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(actor.image, 512 * left, 512 * top, 512 * k, 512 * k);
    }
    const points = {};
    for (const [part, [x, y]] of Object.entries(portraits[species])) {
      points[part] = [left + k * x, top + k * y];
    }
    return points;
  }

  function create(canvas, species, reduced) {
    const ctx = canvas.getContext('2d');
    const shape = shapes[species], anchors = IB.miniAnchors[species];
    const pose = { species, yaw: 0, slope, phase: 0, walk: 0 };
    const actor = { ctx, pose, species, reduced, budget: IB.frameBudget?.(),
      velocity: {}, pet: 0, tilt: 0,
      viewer: { species, until: Infinity, offset: 0 } };
    actors.set(canvas, actor);

    // Misma proyección que el sombreador de brizna.js con la cámara frontal.
    // La mandíbula se mueve más que el labio superior, tomar su punto medio.
    function orient(x, y, z) {
      const cos = Math.cos(pose.yaw), sin = Math.sin(pose.yaw);
      return [cos * x + sin * z, y, cos * z - sin * x];
    }
    function point(bone, local, jaw) {
      let [x, y, z] = bone.at(local);
      if (jaw) {
        const lower = jaw.at(local);
        x = (x + lower[0]) / 2;
        y = (y + lower[1]) / 2;
        z = (z + lower[2]) / 2;
      }
      [x, y, z] = orient(x, y, z);
      const k = 1 + .00021 * z;
      const height = 170 + pose.lift + (y - slope * z - 170) * k;
      return [unit(.5 + actor.zoom * x * k / width), unit((floor - actor.zoom * height) / width)];
    }

    pose.onPose = bones => {
      if (actor.bones !== bones) {
        actor.bones = bones;
        actor.byName = Object.fromEntries(bones.map(b => [b.name, b]));
      }
      const joints = actor.byName, face = joints[anchors.gaze[0]];
      actor.points = {
        mouth: point(face, shape.mouth, joints['mandíbula']),
        head: point(face, shape.head),
        cheek: point(face, shape.cheek),
        body: point(joints[shape.torso], [0, 93, 49])
      };

      // La sombra se queda en el suelo al saltar y las plantas sólo se
      // oscurecen mientras soportan peso. Se reutiliza el gradiente de juego.
      const ground = 387.5 + pose.lift;
      const air = Math.min(1, pose.lift / 72);
      ctx.save();
      ctx.globalAlpha = .52 - .33 * air;
      IB.sceneArt.glow(ctx, 217.5 - 16 * pose.env.sunX, ground, 132, 22 + 10 * air, '#281e20');
      for (let i = 0; i < 2; i++) {
        const [x, y, z] = orient(...joints[anchors.feet[i]].at([i ? anchors.x : -anchors.x, 0, anchors.z]));
        const k = 1 + .00021 * z;
        const load = unit(1 - (pose.lift + y * k) / 13);
        if (load > 0) {
          ctx.globalAlpha = .74 * load;
          IB.sceneArt.glow(ctx, 217.5 + x * k, 217.5 + pose.lift + (170 + slope * z) * k, 42, 10, '#281e20');
        }
      }
      ctx.restore();
    };
    return actor;
  }

  // El gesto se combina con la respiración, los ojos y los apoyos que
  // ya resuelve el claro. Las fases se miden desde el contacto con el
  // objeto, para que un cambio de frecuencia no añada otra mordida.
  function respond(p, options, tilt) {
    const {mode, zone, progress = 0, approach = 0, reduced, waking, companion} = options;
    const {species, rest, pet, joy, expression} = p;
    const owl = species === 'buho', bull = species === 'toro';
    const f = reduced && progress > 0 ? .5 : progress;
    const pulseJoy = pulse(f);
    const reach = unit(approach);
    const warm = companion?.caracter === 'afectuoso' ? 1 : .78;
    p.tilt -= .18 * tilt * (1 - rest);
    p.touchRoll = IB.clamp(tilt, -1, 1) * pet;
    p.touchDrop = (zone === 'head' ? .85 : .49) * pet;
    p.touchPitch = p.prick = p.lean = p.stretch = p.shake = p.paw = p.stalk = p.ruffle = p.investigate = 0;
    if (mode === 'pet') {
      if (zone === 'head') p.lookY += (.87 - p.lookY) * pet;
      if (zone === 'cheek') p.lookY -= .4 * pet;
      if (owl) {
        p.ruffle = warm * pet;
        p.earAim = IB.clamp(p.earAim + .5 * tilt * pet, -1, 1);
      } else if (bull) {
        p.touchPitch = warm * pet + .56 * pulseJoy + .35 * tilt;
        p.investigate = .78 * pet;
        p.lookY -= .39 * pulseJoy;
      } else {
        const rub = warm * pet * (reduced ? .5 : Math.sin(6.6 * p.t));
        p.touchRoll += .42 * rub;
        p.tilt += .103 * rub;
        p.listen = Math.max(p.listen, .62 * pet);
      }
    } else if (mode === 'comer') {
      const sniff = reach * (reduced ? .8 : .76 + .24 * Math.sin(14 * p.t));
      p.investigate = sniff;
      if (owl) p.tilt += .20 * Math.max(reach, pulse(f / .33));
      if (f > 0) {
        const bite = owl ? pulse((f - .03) / .42) :
          bull ? .5 - .5 * Math.cos(f * 6 * Math.PI) : pulse(f / .39) + pulse((f - .39) / .39);
        const chew = bull ? pulseJoy * Math.sin(f * 6 * Math.PI) : bite;
        expression.jaw = reduced ? .55 : bite;
        expression.chew = reduced ? .3 : chew;
        if (bull) expression.side = reduced ? .55 : pulseJoy * Math.cos(f * 6 * Math.PI);
        p.lookY += (owl ? .58 : .24) * bite - .46 * pulse((f - .66) / .34);
        p.blink = Math.max(p.blink, .78 * pulse((f - .62) / .38));
      } else expression.jaw = .55 * reach;
    } else if (mode === 'lavar') {
      p.shake = reduced ? 0 : pulseJoy * Math.sin((bull ? 4 : 7) * Math.PI * f);
      p.blink = Math.max(p.blink, pulseJoy);
      if (owl) p.ruffle = p.stretch = pulseJoy;
      else if (bull) p.investigate = pulseJoy;
      else {
        p.listen = Math.max(p.listen, .83 * pulseJoy);
        p.stretch = pulse((f - .48) / .52);
      }
    } else if (mode === 'dormir' && waking) {
      if (owl) {
        p.tilt += .16 * pulseJoy;
        p.blink = Math.max(p.blink, .67 * pulse(f / .56));
      } else if (bull) p.investigate = pulseJoy;
      else p.stretch = pulseJoy;
    } else if (mode === 'jugar') {
      if (owl) {
        const note = unit(options.note || 0);
        expression.jaw = note;
        p.lookY -= .44 * note;
      } else if (bull) {
        p.investigate = pulse(f / .58);
        p.prick = pulse((f - .32) / .55);
      } else {
        p.stalk = Math.max(.8 * reach, pulse(f / .76) * (1 - (options.vigor ?? 1)));
        p.paw = .84 * pulse((f - .16) / .46);
      }
    } else if (mode === 'curar') {
      p.prick = pulseJoy;
      if (bull) p.stretch = pulseJoy;
      if (owl) expression.jaw = pulse((f - .3) / .3);
    } else if (mode === 'encargo' && bull) {
      p.investigate = p.compression = pulseJoy;
      p.lookY += (1 - p.lookY) * pulseJoy;
      p.touchPitch = pulseJoy;
    }
    // Los ojos preceden al cuello, el torso gira con más inercia. La misma
    // rotación se usa al proyectar la boca sobre la mano del jugador.
    const lean = IB.clamp(options.lean || 0, -1, 1);
    p.touchRoll += .84 * lean;
    p.tilt += .107 * lean;
    p.stalk = Math.max(p.stalk, unit(options.stalk || 0));
    if (mode === 'pet' && options.poise) {
      // Antes de saltar el lince recoge las patas, el búho separa las
      // alas y el toro baja el testuz. Un amago solo gira el cuello.
      const k = unit(options.poise);
      p.compression = k;
      p.prick = k;
      p.listen = k;
      p.stalk = k;
      p.touchDrop = k;
      p.touchPitch = bull ? k : .4*k;
      p.lookY *= 1-k;
      expression.pupil = k;
      p.blink *= 1-k;
      if (owl) {
        p.spread = .92*k;
        p.ruffle = k;
      }
    }
    if (Number.isFinite(options.breath)) p.breath = reduced ? 0 : options.breath;
    if (Number.isFinite(options.jaw)) expression.jaw = unit(options.jaw);
    if (options.relief) p.blink = Math.max(p.blink, unit(options.relief));
    if (!reduced && options.shiver) p.shake += Math.sin(p.t * 37) * .32 * options.shiver;
    p.lookY = IB.clamp(p.lookY, -1, 1);
  }

  // El cuaderno permite elegir también el dibujo de papel o el modelo
  // clásico. Ambos usan el lienzo del claro (624 unidades, suelo en 552).
  // Sus centros de atención sirven para colocar los objetos en la cara.
  function drawAlternative(actor, options) {
    const {ctx, viewer, pose: p, species, stage} = actor;
    if (!actor.motion) {
      const state = actor.motion = Object.assign(IB.newMotion(viewer), {
        stationary: true, heading: 0, yaw: 0, volume: true, slope,
        w: 624, h: 624, base: 552, width: 480, ceiling: 0
      });
      IB.advanceMotion(state, viewer, 0, 0);
    }
    const s = actor.motion;
    const variant = IB.papelHomeForm?.(species);
    Object.assign(s, {
      t: p.t, dt: options.dt || 0, head: .68 * p.lookX, pitch: p.lookY, yaw: p.yaw,
      eyeX: .25 * p.irisX, eyeY: -.22 * p.irisY, breath: p.breath,
      blink: p.blink, rest: p.rest, hipFold: p.hipFold, chestFold: p.chestFold, tuck: p.tuck,
      pet: p.pet, lean: p.touchRoll, tilt: p.tilt, chew: p.eat,
      actionTime: (options.progress || 0) * 1.65, playTime: (options.play || 0) * 1.65,
      joy: p.joy, concern: p.concern, shake: p.shake, stretch: p.stretch, ruffle: p.ruffle,
      investigate: p.investigate, paw: p.paw, prick: p.prick, listen: p.listen,
      jump: p.jump, compression: p.compression, spread: p.spread, flap: p.flap,
      flight: variant == null ? .85 * p.lift : 0, environment: p.env
    });
    s.environment.compact = true;
    if (!s.owl) IB.placeFeet(s, s.dt);
    let focus;
    if (variant != null) {
      viewer.action = options.play ? 'jugar' : '';
      focus = IB.drawPaperHome(ctx, viewer, s, variant, actor.reduced);
    } else if (IB.drawAnimal3D(ctx, species, stage, s)) {
      focus = IB.projectAnimal(s, s.face);
    }
    if (!focus) return null;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    const scale = ctx.canvas.width / 624;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = .52 - .33 * unit(p.lift / 72);
    IB.sceneArt.glow(ctx, 312, 552, 174, 36, '#281e20');
    ctx.restore();
    const x = unit(focus.x / 624), y = unit(focus.y / 624);
    return {
      mouth: [x, unit(y + (variant != null ? .048 : s.owl ? .057 : .085))],
      head: [x, unit(y - .08)],
      cheek: [unit(x + .10), unit(y + .05)],
      body: variant == null ? [.5, unit(.58 - s.flight / 624)] : paperChest[species][variant]
    };
  }

  window.drawCompanion = (canvas, options) => {
    const {companion, species = companion?.especie, mode, approach = 0,
      t = 0, dt = 0, x = 0, y = 0, rest = 0, pet = 0, tilt = 0, eat = 0, fps = 60,
      play = 0, joy = 0, night = 0, reduced = false, vigor = 1} = options;
    if (canvas.width !== 512 || canvas.height !== 512) canvas.width = canvas.height = 512;
    let actor = actors.get(canvas);
    if (!actor || actor.species !== species || actor.reduced !== reduced) {
      actor = create(canvas, species, reduced);
    }
    const {ctx, viewer, pose} = actor;
    const stage = options.stage ?? (companion && IB.stage?.(companion)) ?? 'adulto';
    const closeUp = mode === 'pet' || mode === 'curar' || mode === 'lavar';
    actor.zoom = sizes[stage] * (closeUp ? 1.17 : mode === 'comer' || mode === 'dormir' ? 1.08 : 1);
    if (actor.stage !== stage || actor.companion !== companion) {
      actor.stage = stage;
      actor.companion = companion;
      viewer.pace = IB.NATURES?.[companion?.caracter]?.pace ?? 1;
      const coat = stage !== 'cria' && companion?.stats ? IB.coat(companion) : 'natural';
      if (canvas.dataset.coat !== coat) canvas.dataset.coat = coat;
    }
    const playing = play > 0 && play < 1;
    const owl = species === 'buho';
    const kind = playing ? (owl ? 'vuelo' : 'jugar') : pet ? 'pet' : '';
    const action = playing ? (reduced ? .44 : play) : 0;
    // La luminosidad ya viene interpolada por la escena.
    const env = IB.sceneLight({ owl, bull: species === 'toro', width, h: width,
      base: 387.5, depth: 0, flight: 0, dt: 0 }, { night, warm: options.warm ?? 0 });
    env.quality = { model: Math.min(512, actor.budget?.(dt, fps).model ?? 512) };
    const concern = mode === 'curar' && !options.healed && companion?.nec?.salud < 60 ? 1 - unit(approach) * .8 : 0;
    Object.assign(pose, { t: reduced ? 0 : t, blink: 0, rest, pet, eat, joy, kind, action, env, concern });
    if (reduced || !dt) {
      actor.pet = pet;
      actor.tilt = tilt;
    } else {
      // Apoyarse en la mano y soltar el peso con la misma inercia que en el claro.
      pose.pet = IB.followMotion(actor, 'pet', pet, 26, dt);
      IB.followMotion(actor, 'tilt', tilt, 19, dt);
    }
    IB.miniGesture(pose);
    const yaw = .41 * IB.clamp(options.turn || 0, -1, 1);
    pose.yaw = reduced || !dt ? yaw : pose.yaw + (yaw - pose.yaw) * (1 - Math.exp(-dt * 9));
    if (playing) {
      const eager = companion?.caracter === 'inquieto' ? .15 : 0;
      const strength = reduced ? 0 : unit(.12 + .85 * vigor + eager);
      pose.lift *= strength;
      pose.jump *= strength;
      pose.flight *= strength;
      pose.compression *= .55 + .45 * strength;
    }
    const attention = companion?.caracter === 'curioso' ? 1.29 : 1;
    viewer.horizontal = x * attention;
    viewer.gaze = y * attention;
    if (reduced) {
      // Poses fijas para cada acción, sin salto de cámara ni parpadeos.
      const awake = 1 - pose.tuck;
      pose.lookX = pose.irisX = x * awake;
      pose.lookY = pose.irisY = y * awake;
      pose.tilt = pose.listen = pose.earAim = pose.breath = 0;
      pose.expression = { jaw: eat * awake, chew: .5 * eat, pupil: night, smile: joy + .5 * pet };
    } else {
      IB.miniAttention(pose, viewer, Math.min(.08, Math.max(0, dt)), t);
    }
    respond(pose, options, actor.tilt);

    const style = IB.miniChoice ? IB.miniChoice(species) : 0;
    if (style == null) {
      const points = drawAlternative(actor, options);
      if (points) {
        actor.fallback = false;
        return points;
      }
    }
    ctx.save();
    ctx.setTransform(512 / width, 0, 0, 512 / width, 0, 0);
    ctx.clearRect(0, 0, width, width);
    ctx.translate(217.5, floor);
    ctx.scale(actor.zoom, actor.zoom);
    ctx.translate(-217.5, -387.5 - pose.lift);
    actor.fallback = !IB.mini.draw(ctx, species, pose, style ?? 0);
    ctx.restore();
    return actor.fallback ? fallback(actor) : actor.points;
  };
})();
