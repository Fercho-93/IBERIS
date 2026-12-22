// Unidades locales del esqueleto: 480 por ancho de la criatura. El suelo
// y los apoyos se conservan en coordenadas de la escena (píxeles CSS).
(function () {
  const { sin, cos, abs, PI, exp } = Math;
  const clamp = x => IB.clamp(x, 0, 1);
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const pulse = x => sin(PI*clamp(x)) ** 2;
  const mix = (a,b,f) => a+(b-a)*f;
  const nearest = (angle,reference) => reference + Math.atan2(sin(angle-reference),cos(angle-reference));

  // Solución exacta del muelle con amortiguación crítica para un objetivo fijo.
  function follow(s, key, target, frequency, dt) {
    const delta = s[key]-target, k = (s.velocity[key] || 0)+frequency*delta;
    const decay = exp(-frequency*dt);
    s.velocity[key] = (k-frequency*(delta+k*dt))*decay;
    s[key] = target+(delta+k*dt)*decay;
  }

  IB.newMotion = actor => {
    const owl = actor.species === 'buho', bull = actor.species === 'toro';
    const down = Number(['dormido','enfermo'].includes(actor.mood));
    return { owl, bull, t: 0, u: .5, depth: 0, yaw: .82, head: .39, pitch: 0,
      velocity: {}, phase: 0, weight: 0, rest: down, hipFold: down, chestFold: down,
      tuck: down, investigate: 0, jump: 0, spread: 0, flap: 0, feet: [], contacts: [],
      next: 1.65, round: 0, actionTime: 10, hold: 0, inspect: 0, nap: 0, playTime: 10 };
  };

  function destination(s, actor) {
    s.round++;
    const near = s.round%3 === 0;
    const u = near ? .43+Math.random()*.14 : s.u > .52 ? .18 : .82;
    return { u, depth: near ? .03 : .38+Math.random()*.59,
      speed: (.82+Math.random()*.36)*actor.pace };
  }

  // Los giros cambian la posición de cada hombro. Mientras haya apoyo,
  // conservar la huella incluso al cambiar de escala o invertir la marcha.
  function feet(s, dt) {
    const { yaw, bull, x, ground, size, weight, hipFold, chestFold, jump } = s;
    const scale = size/480, side = sin(yaw), forward = cos(yaw);
    s.contacts = [];
    for (let i=0; i<4; i++) {
      const front = i%2 === 1, sign = i<2 ? -1 : 1;
      const fold = front ? chestFold : hipFold;
      const along = (front ? 77 + fold*(bull ? 42 : 87) : -155 + fold*69) + sign*14;
      const across = sign*(front ? 37 : 41);
      const tx = x+scale*(along*side+across*forward);
      const ty = ground+scale*((along*forward-across*side)*.105-5);
      const foot = s.feet[i] ??= { x:tx, y:ty, lift:0, front, sign };
      foot.depth = along*forward-across*side;
      const error = Math.hypot(tx-foot.x,ty-foot.y)/scale;
      const partner = s.feet[i^2];
      const adjusting = weight<.1 || fold>.01 || abs(s.velocity.yaw)>1;
      const phase = (s.phase+[0,.75,.5,.25][i])%1;
      if (!foot.step && !partner?.step && (adjusting ? error>9 : error>52 || phase>.6 && error>12)) {
        const duration = adjusting ? .15 : IB.clamp(.4/s.cadence,.12,.32);
        foot.step = { x:foot.x, y:foot.y, elapsed:0, duration,
          reach: adjusting ? 0 : (bull ? 33 : 44)*scale };
      }
      if (foot.step) {
        const step = foot.step;
        const f = clamp((step.elapsed+=dt)/step.duration);
        const reach = step.reach*weight;
        foot.x = mix(step.x,tx+reach*sin(yaw),smooth(f));
        foot.y = mix(step.y,ty,smooth(f));
        const swing = IB.footfall(.6+.4*f,0,adjusting ? 11 : bull ? 24 : 34);
        foot.lift = -swing.y;
        foot.curl = swing.curl;
        if (f===1) {
          foot.step = null;
          if (!s.flight && !adjusting) s.contacts.push({ x:foot.x, y:foot.y });
        }
      }
      foot.localX = mix((foot.x-x)/scale,(front ? 45 : -122)*side+across*forward,jump);
      foot.localY = (foot.y-ground)/scale-foot.lift-jump*(front ? 40 : 25);
    }
  }

  IB.advanceMotion = (s,actor,dt,now) => {
    const { w,h,base,width,owl,bull } = s;
    const t = s.t += dt;
    s.dt = dt;
    const weak = actor.mood==='enfermo' || actor.mood==='triste';
    const asleep = actor.mood==='dormido';
    if (actor.start !== s.lastAction) {
      s.lastAction = actor.start;
      s.actionTime = 0;
      if (actor.action==='jugar' && s.playTime>1.3) s.playTime=0;
      if (actor.action) {
        s.goal = null;
        s.nap = s.inspect = 0;
        s.hold = t + (actor.action==='despertar' ? 2.4 : 1.7);
        s.next = s.hold+.8;
      }
    }
    const a = s.actionTime += dt;
    const action = actor.action;
    if (weak || asleep) s.goal = null;
    if (!s.stationary && !weak && !asleep && !s.goal && t>=s.next && t>s.hold && !s.air) {
      if (s.round && s.round%5===0 && !s.rested) {
        s.nap = t+4.8;
        s.next = s.nap+2;
        s.rested = true;
      } else {
        s.goal = destination(s,actor);
        s.rested = false;
      }
    }
    const lie = (asleep || actor.mood==='enfermo' || t<s.nap) && !s.air && !s.jump;
    const down = lie ? 1 : 0;
    s.rest = clamp(s.rest+(down ? 1 : -1)*dt/(bull ? 1.78 : 1.48));
    // El felino recoge primero la grupa. El toro apoya antes las rodillas.
    // Al levantarse se despeja el cuello antes de cargar las patas.
    const early = smooth(s.rest/.63), late = smooth((s.rest-.23)/.59);
    s.hipFold = bull ? late : early;
    s.chestFold = bull ? early : late;
    s.tuck = smooth((s.rest-.56)/.44);
    // Completar el arco balístico aunque se reciba otra orden en el aire.
    if (s.rest && s.playTime<.21) s.playTime=lie ? 10 : 0;
    const playTime = s.playTime += dt;
    const play = playTime<1.3;
    const duration = owl ? .86 : bull ? .42 : .56;
    const j = clamp((playTime-.21)/duration);
    s.jump = play ? 4*j*(1-j) : 0;
    s.compression = play ? pulse(playTime/.27)+pulse((playTime-.21-duration)/.32) : 0;
    s.pet = action==='pet' ? pulse(a/1.48) : 0;
    s.chew = action==='comer' ? pulse(a/1.65) : 0;
    s.shake = action==='lavar' ? pulse(a/1.36)*sin(a*31) : 0;

    const oldU = s.u, oldDepth = s.depth;
    let yaw = s.yaw;
    const goal = s.goal;
    if (goal && !s.rest && !s.air && !play) {
      const margin = Math.min(.49,(width*(1-.41*goal.depth)*.54+4)/w);
      goal.u = IB.clamp(goal.u,margin,1-margin);
      const dx = (goal.u-s.u)*w, dy = (goal.depth-s.depth)*h*.16;
      const distance = Math.hypot(dx,dy);
      yaw = nearest(Math.atan2(dx,s.volume ? -dy*.82 : abs(dy)*.8+1),s.yaw);
      const aligned = smooth(1-abs(s.yaw-yaw)/1.07);
      const max = width*(bull ? .43 : .65)*(goal.speed || actor.pace);
      // Frenar con la distancia restante y esperar a tener los apoyos orientados.
      const speed = aligned*Math.min(max,Math.sqrt(4*max*distance));
      if (distance<1.5) {
        s.goal = null;
        s.inspect = t;
        s.next = t+2.6+Math.random()*2.2;
      } else if (owl && aligned>.91) {
        s.air = { u:s.u, depth:s.depth, target:goal, start:t, duration:1.55+distance/width*.53 };
        s.goal = null;
      } else if (!owl) {
        const f = Math.min(1,dt*speed/distance);
        s.u += (goal.u-s.u)*f;
        s.depth += (goal.depth-s.depth)*f;
      }
    } else if (!s.air && !s.rest && !play && t>s.inspect+1.5) {
      yaw = nearest((s.u>.54 ? -1 : 1)*(.78+.14*sin(t*.81)),s.yaw);
    }
    if (s.stationary) yaw=s.heading;
    follow(s,'yaw',yaw,bull ? 6.4 : 8.5,dt);
    let flight = 0, spread = 0;
    if (s.air) {
      const air = s.air, f = clamp((t-air.start)/air.duration);
      const travel = smooth((f-.1)/.8);
      s.u = mix(air.u,air.target.u,travel);
      s.depth = mix(air.depth,air.target.depth,travel);
      flight = sin(PI*clamp((f-.1)/.8));
      spread = smooth(f/.2)*smooth((1-f)/.22);
      s.compression += pulse(f/.15)+pulse((f-.88)/.12);
      if (f===1) {
        s.air = null;
        s.inspect = t;
        s.next = t+2.2+Math.random()*2;
      }
    }
    s.spread = Math.max(spread,owl && play ? smooth(playTime/.23)*smooth((1.28-playTime)/.28) : 0);
    s.flap += dt*(owl ? 13.8-6*flight : 0);
    s.size = width*(1-.41*s.depth);
    const border=Math.min(w/2,s.size*.54+4);
    s.x = IB.clamp(s.u*w,border,w-border);
    s.u = s.x/w;
    s.ground = base-s.depth*h*.16;
    s.flight = Math.max(flight*h*.29,s.jump*s.size*(owl ? .21 : bull ? .09 : .16));
    s.flight = Math.min(s.flight,Math.max(0,s.ground-s.ceiling-s.size*(owl ? .91-.29*s.spread : bull ? .78 : .91)));
    const distance = Math.hypot((s.u-oldU)*w,(s.depth-oldDepth)*h*.16);
    const cycles = distance*480/(s.size*(bull ? 132 : 166));
    s.phase += cycles;
    s.cadence = cycles/Math.max(.001,dt);
    follow(s,'weight',clamp(s.cadence*.83),18,dt);
    s.moving = s.weight>.08 || !!s.air;
    s.dir = Math.sign(sin(s.yaw)) || 1;
    const inspect = s.inspect ? pulse((t-s.inspect)/1.65) : 0;
    follow(s,'investigate',Math.max(inspect,s.chew),14,dt);
    const time = t*actor.pace+actor.offset;
    const attentive = now<actor.until && !asleep;
    const track = s.butterfly && !weak && !asleep && !s.moving && !attentive ?
      pulse((time%6.3)/3.2) : 0;
    const gaze = attentive ? actor.gaze : .26*sin(time*2)+.18*cos(time*.84);
    let look = attentive ? actor.horizontal : .57*sin(time*1.1)+.26*sin(time*2.7);
    if (track) look=mix(look,Math.atan2(s.butterfly.x-s.x,s.size*.27),track);
    const tracking = s.goal || s.air || s.stationary && s.heading>1 ? yaw : nearest(look,s.yaw);
    const bias = Math.max(s.weight,s.investigate,s.tuck);
    const head = mix(mix(tracking,s.yaw,.76*bias),s.yaw+.3*nearest(-s.yaw,0),s.tuck);
    follow(s,'head',s.yaw+IB.clamp(head-s.yaw,owl ? -2.4 : -1.32,owl ? 2.4 : 1.32),12,dt);
    const pitch = track ? mix(gaze,IB.clamp((s.butterfly.y-s.ground)/s.size*2+1.3,-1,1),track) : gaze;
    follow(s,'pitch',pitch*(1-s.tuck),11,dt);
    s.breathPhase = (s.breathPhase ?? actor.offset) + dt*actor.pace*mix(weak ? 2 : 2.47,1.52,s.rest);
    s.breath = sin(s.breathPhase+.25*sin(time*1.2));
    s.listen = pulse((time%5.3)/.47)+.47*pulse((time%7.7)/.24);
    s.blink = Math.max(s.tuck,s.pet,pulse((time%3.79)/.23),pulse((time%5.6)/.19));
    s.weak = weak;
    s.happy = actor.mood==='feliz';
    const attack = action==='basico' || action==='especial' ? pulse(a/.52) : 0;
    const brace = action==='guard' ? pulse(a/.56) : 0;
    if (attack || brace) {
      s.compression+=.72*brace+.32*attack;
      s.pitch+=attack*(bull?1.7:-.55)+brace;
      s.head+=.23*attack;
      if (owl) s.spread=Math.max(s.spread,attack);
    }
    if (!owl) feet(s,dt);
    s.mode = s.air ? 'flight' : s.rest===1 ? 'sleep' : s.rest ? down ? 'lie' : 'rise' :
      s.jump ? 'jump' : s.moving ? 'walk' : s.investigate>.05 ? 'inspect' :
      abs(s.velocity.yaw)>.5 ? 'turn' : 'rest';
  };
})();
