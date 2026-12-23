// Unidades locales del esqueleto: 480 por ancho de la criatura. El suelo
// se mide en píxeles CSS. Las huellas se proyectan después de resolver el paso.
(function () {
  const { sin, cos, abs, PI, exp } = Math;
  const clamp = x => IB.clamp(x, 0, 1);
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const pulse = x => x<=0 || x>=1 ? 0 : sin(PI*x) ** 2;
  const mix = (a,b,f) => a+(b-a)*f;
  const stride=s=>s.bull?132:s.volume?184:155;
  const footPhases=[0,.75,.5,.25];
  const stanceAngle=bull=>bull?.46:.48;
  const nearest = (angle,reference) => reference + Math.atan2(sin(angle-reference),cos(angle-reference));

  // Solución exacta del muelle con amortiguación crítica para un objetivo fijo.
  function follow(s, key, target, frequency, dt) {
    const delta = s[key]-target, k = (s.velocity[key] || 0)+frequency*delta;
    const decay = exp(-frequency*dt);
    s.velocity[key] = (k-frequency*(delta+k*dt))*decay;
    return s[key] = target+(delta+k*dt)*decay;
  }
  IB.followMotion=follow;

  IB.newMotion = actor => {
    const owl = actor.species === 'buho', bull = actor.species === 'toro';
    const combat=!!actor.combat, lynx=actor.species==='lince';
    const presenting=!owl && !combat;
    const yaw=presenting?(bull?1:-1)*stanceAngle(bull):owl?.37:.76;
    const down = Number(actor.mood==='dormido' || !combat && actor.mood==='enfermo');
    return { owl, bull, lynx, combat, t:0, u:.5, depth:0, yaw, head:presenting?0:.137, pitch:0,
      eyeX:0,eyeY:0,tilt:0,stroke:0,lean:0,pet:0,stretch:0,prick:0,chew:0,shake:0,
      idle:0,seat:0,sit:0,paw:0,greet:0,stalk:0,ruffle:0,joy:actor.mood==='feliz'?.51:0,
      concern:actor.mood==='triste'||actor.mood==='enfermo'?1:0,
      sick:actor.mood==='enfermo'?1:0,
      velocity: {}, phase: 0, weight: 0, rest: down, hipFold: down, chestFold: down,
      foreLoad:0, hindLoad:0, shoulders:0, hips:0, turn:0,
      tuck: down, investigate: 0, jump: 0, spread: 0, flap: 0, feet: [], contacts: [],
      next: 2.73, round: 0, actionTime: 10, hold: 0, inspect: 0, nap: 0, playTime: 10 };
  };

  function destination(s, actor) {
    s.round++;
    const near = s.round%3 === 0;
    const edge=.12+Math.random()*.168;
    const u=near ? .4+Math.random()*.2 : s.u>.52 ? edge : 1-edge;
    return { u, depth: near ? .03 : .21+Math.random()*.73,
      speed: (.82+Math.random()*.36)*actor.pace };
  }

  // Inversa de la cámara del hábitat. Un apoyo fijo en la pantalla debe
  // conservar su posición también al cambiar la escala con la distancia.
  IB.plantFoot = (s, foot) => {
    const scale=s.size/480;
    const d=(foot.y-s.ground)/(scale*s.slope);
    foot.depth=2*d/(1+Math.sqrt(Math.max(.01,1+.00104*d)));
    foot.lateral=(foot.x-s.x)/(scale*(1+.00026*foot.depth));
  };

  // Mantener la cadencia aun si el compositor tarda más que un paso. Al
  // volver de segundo plano se descarta la pausa, sin adelantar la escena.
  IB.advanceHabitat=(s,actor,elapsed,now)=>{
    const gap=elapsed>=.25;
    const dt=gap && (!s.previousGap || elapsed>=1)?0:Math.min(.16,elapsed);
    s.previousGap=gap;
    // Los apoyos breves del bípedo necesitan la misma precisión incluso
    // si el navegador sólo consigue presentar uno de cada cuatro cuadros.
    const interval=s.mini?1/60:.05;
    if(dt<=interval) return IB.advanceMotion(s,actor,dt,now);
    const count=Math.ceil(dt/interval-1e-8), step=dt/count, contacts=[];
    for(let i=1;i<=count;i++) {
      IB.advanceMotion(s,actor,step,now-(count-i)*step*1000);
      contacts.push(...s.contacts);
    }
    s.dt=dt;
    s.contacts=contacts;
  };

  // El apoyo se guarda en el plano del suelo, antes de proyectar con la
  // cámara. Al girar el tronco la huella sigue en el mismo sitio. El
  // siguiente paso se anticipa al desplazamiento del cuerpo.
  IB.placeFeet = (s, dt=0, dx=0, dz=0) => {
    const { yaw, bull, x, ground, size, weight, hipFold, chestFold, jump } = s;
    const scale=size/480, side=sin(yaw), forward=cos(yaw);
    const biped=s.volume, count=biped?2:4, turn=abs(s.velocity.yaw);
    if(s.feet.length!==count) s.feet=[];
    s.contacts=[];
    for (let i=0;i<count;i++) {
      const front=!biped && i%2===1, sign=i<count/2?-1:1;
      const fold=front?Math.max(chestFold,s.stretch*(bull?.27:.49)):hipFold;
      let along,across;
      if(biped) {
        // Adelantar el pie del lado más alejado de cámara. Al girarse
        // de frente cambia el apoyo de forma continua, sin cruzar los pies.
        const lead=sign*IB.clamp(side/.38,-1,1)*(34+8*s.ready)*(1-weight);
        along=mix(mix(lead,65,s.sit),94,hipFold);
        across=sign*((bull?68:55)+s.ready*8);
      } else {
        // El dibujo articulado de Canvas conserva sus cuatro extremidades.
        const gather=s.sit*(1-hipFold);
        const stagger=s.ready*(front ? -sign*23 : sign*14);
        const joint=front ? 84+fold*(bull?37:68)-gather*24 : -101+fold*42+gather*82;
        along=joint+sign*5+stagger;
        across=sign*((front?45:50)+s.ready*9);
      }
      const tx=along*side+across*forward, tz=along*forward-across*side;
      const foot=s.feet[i] ??= { lateral:tx,depth:tz,lift:0,front,sign };
      const planted=foot.step||foot;
      if(s.slope && s.volume && planted.x!==undefined) IB.plantFoot(s,planted);
      else {
        planted.lateral-=dx;
        planted.depth-=dz;
      }
      const error=Math.hypot(tx-foot.lateral,tz-foot.depth);
      const adjusting=weight<.12 || fold>.01 || turn>1.3 || biped && s.cadence<.21;
      // Al salir de un giro el pie que iba delante puede haber quedado atrás.
      // Recuperarlo antes de estirar la rodilla y retomar el medio ciclo.
      const cycle=s.phase+(biped?i*.5:footPhases[i]), phase=cycle%1;
      const inPhase=phase>=.6 && foot.cycle!==Math.floor(cycle);
      const trail=-(foot.lateral*side+foot.depth*forward);
      const due=adjusting ? error>8 : biped ? trail>stride(s)*(inPhase?.12:.31) :
        error>49 || phase>.59 && error>13;
      const partner=s.feet[i^(count/2)];
      if (!foot.step && due && (!partner?.step || !biped && turn>1.8 && partner.step.elapsed>partner.step.duration*.65)) {
        const swing=biped ? Math.min(.36,1-phase+dt*s.cadence) : .4;
        const duration=adjusting ? (turn>1.4?.115:.16) : IB.clamp(swing/s.cadence,.117,.31);
        if(biped && !adjusting) foot.cycle=Math.floor(cycle);
        foot.step={lateral:foot.lateral,depth:foot.depth,x:foot.x,y:foot.y,elapsed:0,duration,
          lift:adjusting?10:bull?21:27, reach:adjusting?0:biped?stride(s)*.31:bull?32:38};
      }
      if(foot.step) {
        const step=foot.step;
        const f=clamp((step.elapsed+=dt)/step.duration);
        const reach=step.reach*weight;
        foot.lateral=mix(step.lateral,tx+reach*side,smooth(f));
        foot.depth=mix(step.depth,tz+reach*forward,smooth(f));
        const swing=IB.footfall(.6+.4*f,0,step.lift);
        foot.lift=-swing.y;
        foot.curl=swing.curl*(biped?smooth(foot.lift/12):1);
        if(f===1) foot.step=null;
      }
      const gesture=front && sign===-s.dir ? s.paw : 0;
      foot.gesture=gesture;
      foot.greet=front && sign===s.dir && !foot.step ? s.greet : 0;
      if(!foot.step) {
        foot.lift=gesture*(bull?23:60)+foot.greet*67;
        foot.curl=gesture*(bull?-.38:.45)+foot.greet*1.12;
      }
      const perspective=1+foot.depth*.00026;
      foot.localX=foot.lateral*perspective;
      const offset=foot.depth*perspective*(s.volume && s.slope || .105);
      foot.localY=offset-foot.lift-jump*(front?40:25);
      if(foot.x===undefined || foot.step || planted!==foot) {
        foot.x=x+foot.localX*scale;
        foot.y=ground+offset*scale;
        if(planted!==foot && !foot.step && !s.flight && !adjusting) {
          s.contacts.push({x:foot.x,y:foot.y,index:i});
        }
      }
    }
  };

  // La cintura escapular acompaña el pie opuesto. Los muelles absorben
  // las interrupciones de la zancada y los cambios bruscos de rumbo.
  function balance(s,dt) {
    const side=sin(s.yaw), forward=cos(s.yaw);
    const [left,right]=s.feet;
    const reach=foot=>foot.lateral*side+foot.depth*forward;
    const twist=IB.clamp((reach(left)-reach(right))*.002,-.16,.16)*s.weight;
    const load=IB.clamp((left.lift-right.lift)/25,-1,1);
    follow(s,'foreLoad',-load,21,dt);
    follow(s,'hindLoad',load,19,dt);
    follow(s,'shoulders',-twist,21,dt);
    follow(s,'hips',twist,19,dt);
    follow(s,'turn',IB.clamp(s.velocity.yaw*.21,-1,1),12,dt);
  }

  // Actividad entre paseos. El gesto se interrumpe al recibir una orden,
  // pero el peso vuelve al apoyo antes de que arranque el siguiente paso.
  function pauseMotion(s,actor,dt,asleep,weak) {
    const idle=!s.combat && !s.goal && !s.air && !s.rest && !s.jump && !actor.touching &&
      !asleep && (!actor.action || s.actionTime>1.85) && !s.moving;
    const cuddle=s.sit>.3 && (actor.touching || actor.action==='pet' && s.actionTime<1.6);
    s.idle=idle ? s.idle+dt : cuddle ? s.idle : 0;
    const time=s.idle*actor.pace;
    const cycle=time%10.8;
    // Al reconocer al cuidador enseña una mano y ladea la cabeza. Esperar
    // a que termine de olfatear y se estabilice al girarse.
    const alert=s.lynx && s.volume && idle && !weak && !s.sit && s.investigate<.035;
    const welcome=s.t-s.idle<.1 || time>10.8 || actor.action==='despertar';
    const ready=alert && welcome &&
      abs(s.velocity.yaw || 0)<.42 && abs(sin(s.yaw))>.24 && cos(s.yaw)>.25;
    const greet=ready ? smooth((cycle-.06)/.43)*smooth((1.45-cycle)/.45) : 0;
    follow(s,'greet',greet,s.mini && s.goal?32:22,dt);
    const restHere=weak || s.stationary || s.round>0 && s.round%3===0;
    // Acechar solo cuando la mariposa vuela baja y por delante del hocico.
    let stalk=0;
    if(alert && !restHere && s.butterfly && s.idle>1.66 && abs(s.velocity.yaw)<.35) {
      const ahead=(s.butterfly.x-s.x)*sin(s.yaw)/s.size;
      const altitude=(s.ground-s.butterfly.y)/s.size;
      stalk=smooth((ahead-.08)/.22)*smooth((1.1-ahead)/.36)*smooth((.89-altitude)/.39);
    }
    follow(s,'stalk',stalk,8,dt);
    const seated=!s.bull && !s.owl && restHere && cycle>1.39 && cycle<8.23;
    const rise=s.mini && s.goal ? .38 : .61;
    const change=dt/(seated?.87:rise);
    // Si ya está sentado, mantener la pelvis abajo hasta que el peso
    // se haya transferido a las patas recogidas.
    if(!s.lying || s.hipFold===1) s.seat=clamp(s.seat+(seated?change:-change));
    s.sit=smooth(s.seat);
    const tap=pulse((cycle-3.03)/1.317);
    const paw=s.owl ? 0 : s.bull ? .93*pulse((cycle-2.27)/.84)+.71*pulse((cycle-3.13)/.72) :
      s.sit*tap*(weak?.52:1)*(cuddle?0:1);
    follow(s,'paw',paw,22,dt);
    follow(s,'ruffle',s.owl ? pulse((cycle-2.09)/1.54) : 0,15,dt);
  }

  // Elegir primero un punto de atención. Los ojos llegan antes que la
  // cabeza. Después hay una pausa de observación y una vuelta a la mirada.
  function attention(s,actor,dt,now,asleep,weak) {
    const {t,owl}=s, time=t*actor.pace+actor.offset;
    const awake=(1-s.tuck)*(1-s.pet);
    const attentive=now<actor.until && !asleep && !s.orbiting;
    const pause=awake*(1-s.weight)*(1-s.investigate);
    const beat=(time+1.35)%9.43;
    const glance=pulse((beat-.56)/1.82)-.87*pulse((beat-5.31)/2.33);
    const interest=pulse((beat-2.91)/1.46);
    const track=s.butterfly && !weak && !attentive && !s.stationary ?
      pause*Math.max(s.stalk,pulse(((time+.62)%7.6)/3.08)) : 0;
    let look=.094*sin(time*.89)+glance*(owl?.86:weak?.28:.49);
    let gaze=.13*cos(time*1.13)-.27*interest+.23*glance;
    if(attentive) {
      look=actor.horizontal;
      gaze=actor.gaze;
    } else if(s.greet>.001) {
      look=mix(look,0,s.greet);
      gaze=mix(gaze,-.06,s.greet);
    } else if(track) {
      look=mix(look,Math.atan2(s.butterfly.x-s.x,s.size*.35),track);
      const height=(s.butterfly.y-s.ground)/s.size*2+1.19;
      gaze=mix(gaze,IB.clamp(height,-1,1),track);
    }
    const directed=s.goal||s.air||s.stationary&&s.heading>1;
    let tracking=directed ? s.yaw+IB.clamp((s.velocity.yaw||0)*.14,-.5,.5) : nearest(look,s.yaw);
    if(s.showcase) {
      tracking=mix(tracking,s.yaw-.09,s.showcase);
      gaze=mix(gaze,-.06,s.showcase);
    }
    if(s.combat) {
      tracking=s.yaw-.164+.08*glance;
      gaze=(actor.enemy?.257:-.129)+.062*sin(time*1.35);
    }
    const bias=Math.max(s.weight,s.investigate,s.tuck);
    const snuggle=s.yaw+.44*nearest(-s.yaw,0);
    const head=mix(mix(tracking,s.yaw,.76*bias),snuggle,s.tuck);
    const turn=owl?2.36:s.bull?1.01:1.12;
    const target=s.yaw+IB.clamp(head-s.yaw,-turn,turn);
    follow(s,'head',target,attentive?14:owl?12:9,dt);
    follow(s,'pitch',gaze*(1-s.tuck),11,dt);
    const eyes=IB.clamp(tracking-s.head,-1,1);
    follow(s,'eyeX',(.26*eyes+.078*sin(look))*awake,31,dt);
    follow(s,'eyeY',(-.22*gaze+.12*s.pitch-.125*s.investigate)*awake,29,dt);
    follow(s,'tilt',pause*(s.combat?.029*glance:.067*glance+.074*interest+(attentive?.085*look:0)),7,dt);
    s.breathPhase=(s.breathPhase ?? actor.offset)+dt*actor.pace*mix(weak?2:2.47,1.52,s.rest);
    s.breath=sin(s.breathPhase+.25*sin(time*1.2));
    s.listen=(pulse((time%5.3)/.47)+.47*pulse((time%7.7)/.24))*awake;
    // Un parpadeo rápido, otro doble menos frecuente y cierres sostenidos
    // al recibir caricias. En reposo profundo la respiración continúa.
    const blink=Math.max(pulse((time%3.91)/.235),pulse(((time+.4)%7.37)/.21),
      .84*pulse(((time+.07)%7.37)/.192));
    s.blink=Math.max(s.tuck*(1-.5*s.sick),smooth(s.pet*1.43),blink);
  }

  // El impacto del turno cae a los 250 ms. Cargar el peso antes, extender
  // el gesto hasta ese punto y recogerlo sin alterar el rumbo del esqueleto.
  function combatPose(s,action,a) {
    const attack=action==='basico'||action==='especial';
    s.strike=attack ? pulse(a/.52) : 0;
    s.special=action==='especial';
    s.windup=attack ? pulse(a/.197) : 0;
    s.drive=attack ? smooth((a-.089)/.161)*smooth((.533-a)/.283) : 0;
    s.guard=action==='guard' ? pulse(a/.56) : 0;
    s.dodge=action==='dodge' ? pulse(a/.46) : 0;
    s.hit=action==='hit' ? pulse(a/.37) : 0;
    s.ready=s.combat ? (1-s.rest)*(1-s.prick) : s.showcase;
    s.compression+=s.guard*.92+s.hit*.62+s.windup*.91+s.strike*.16;
    if(s.owl) {
      // Un picotazo usa el cuello. Al ulular despliega ambas alas.
      const wings=s.special ? smooth(a/.204)*smooth((.61-a)/.24) : .39*s.strike;
      s.spread=Math.max(s.spread,wings,.23*s.guard,.39*s.dodge);
    }
  }

  IB.advanceMotion = (s,actor,dt,now) => {
    const { w,h,base,width,owl,bull } = s;
    const t = s.t += dt;
    s.dt = dt;
    const weak = actor.mood==='enfermo' || actor.mood==='triste';
    const asleep = actor.mood==='dormido';
    const demo=actor.action==='especial' && !s.combat && s.stationary;
    const rate=demo?.64:1;
    if (actor.start !== s.lastAction) {
      s.lastAction = actor.start;
      // Dejar que se levante o aterrice antes de ensayar la técnica.
      const preparation=demo ? Math.max(.41,s.rest*(bull?1.78:1.48)+.22,s.seat*.61+.21,
        1.41-s.playTime) : 0;
      s.actionTime = -preparation*rate;
      s.held=actor.action==='pet' && s.stroke>.4;
      if (actor.action==='jugar' && s.playTime>1.3) s.playTime=0;
      if (actor.action) {
        s.goal = null;
        s.nap = s.inspect = 0;
        s.hold = t + (actor.action==='despertar' ? 2.4 : 1.7);
        s.next = s.hold+.8;
      }
    }
    // El servidor y la arena local resuelven el golpe por tiempo real.
    // Una caída de fotogramas no debe retrasar el gesto respecto a la vida.
    s.actionTime=s.combat ? Math.max(0,(now-actor.start)/1000) : s.actionTime+dt*rate;
    const a=s.actionTime;
    s.showcase=demo?smooth((a+.25)/.25)*smooth((.76-a)/.21):0;
    const action = actor.action;
    if (weak || asleep || actor.touching) s.goal = null;
    if (!s.stationary && !actor.touching && !weak && !asleep && !s.goal && t>=s.next && t>s.hold && !s.air) {
      if (s.round && s.round%5===0 && !s.rested) {
        s.nap = t+4.8;
        s.next = s.nap+2;
        s.rested = true;
      } else {
        s.goal = destination(s,actor);
        s.rested = false;
      }
    }
    const lie = (asleep || !s.combat && actor.mood==='enfermo' || t<s.nap) && !s.air && !s.jump;
    s.lying=lie;
    const down = lie ? 1 : 0;
    s.rest = clamp(s.rest+(down ? 1 : -1)*dt/(bull ? 1.78 : 1.48));
    // El felino recoge primero la grupa. El toro apoya antes las rodillas.
    // Al levantarse se despeja el cuello antes de cargar las patas.
    const early = smooth(s.rest/.63), late = smooth((s.rest-.23)/.59);
    s.hipFold = bull ? late : early;
    s.chestFold = bull ? early : late;
    // Enfermo, descansa con los ojos entreabiertos y atiende a una caricia.
    follow(s,'sick',actor.mood==='enfermo'?1:0,8,dt);
    s.tuck = smooth((s.rest-.56)/.44)*(1-.39*s.sick);
    // Completar el arco balístico aunque se reciba otra orden en el aire.
    // Una orden durante el vuelo espera al aterrizaje. Si ya está
    // cogiendo impulso para jugar y se le manda dormir, no despega.
    const queued=s.mini && IB.miniPreparing(s);
    if(queued && (asleep || lie)) s.playTime=10;
    if (s.rest && s.playTime<.21) s.playTime=lie ? 10 : 0;
    const wait=queued && (s.air || s.rest || s.sit>.08) && s.playTime<1.3;
    const playTime = wait ? (s.playTime=0) : (s.playTime+=dt);
    const play = playTime<1.3;
    if(s.mini) IB.miniJump(s);
    else {
      const duration = owl ? .86 : bull ? .42 : .56;
      const j = clamp((playTime-.21)/duration);
      s.jump = play ? 4*j*(1-j) : 0;
      s.compression = play ? pulse(playTime/.27)+pulse((playTime-.21-duration)/.32) : 0;
    }
    follow(s,'stroke',actor.touching && !asleep ? 1 : 0,13,dt);
    follow(s,'lean',actor.touching ? actor.horizontal : 0,8,dt);
    const caress=s.held ? 1-smooth(a/.91) : pulse(a/1.48);
    const pet=Math.max(s.stroke,action==='pet' ? caress : 0)*(1-s.tuck*(1-s.sick));
    const stretch=action==='despertar' ? pulse((a-.81)/1.41) : 0;
    const prick=action==='curar' || action==='win' ? pulse(a/1.05) : 0;
    const chew=action==='comer' ? pulse(a/1.65) : 0;
    if(s.mini){
      // Cuando llega otra orden, terminar de recoger el gesto anterior
      // mientras se inicia el nuevo. La sacudida acaba con menos fuerza.
      follow(s,'pet',pet,27,dt);
      follow(s,'stretch',stretch,21,dt);
      follow(s,'prick',prick,24,dt);
      follow(s,'chew',chew,23,dt);
      const shake=action==='lavar' ? smooth(a/.35)*smooth((1.36-a)/.96)*sin(a*(32-4*a)) : 0;
      follow(s,'shake',shake,bull?32:44,dt);
    }else{
      s.pet=pet;
      s.stretch=stretch;
      s.prick=prick;
      s.chew=chew;
      s.shake=action==='lavar' ? pulse(a/1.36)*sin(a*31) : 0;
    }
    s.sniff = (1-s.chew)*s.investigate*sin(t*16);

    pauseMotion(s,actor,dt,asleep,weak);
    const oldU = s.u, oldDepth = s.depth;
    const terrain=s.slope && s.volume && !owl;
    const depthScale=terrain ? 1/s.slope : s.volume ? 1.65 : 1;
    let yaw = s.air?.heading ?? s.yaw;
    const goal = s.goal;
    let remaining=0;
    // Los espíritus bípedos ocupan menos ancho que los modelos clásicos.
    // El margen incluye la cola extendida, las astas y el arco de las manos.
    const extent=s.mini && !owl && !s.combat ? .45 : s.volume ? (bull?.609:owl?.615:.574) : .54;
    const steering=s.mini && s.air && s.airTime<.61;
    if (goal && !s.rest && (!s.air || steering) && !play && s.sit<.06 && s.greet<.06) {
      const margin = Math.min(.49,(width*(1-.41*goal.depth)*extent+4)/w);
      goal.u = IB.clamp(goal.u,margin,1-margin);
      const dx = (goal.u-s.u)*w, dy = (goal.depth-s.depth)*h*.16*depthScale;
      const distance = Math.hypot(dx,dy);
      yaw = nearest(Math.atan2(dx,s.volume ? -dy : abs(dy)*.8+1),s.yaw);
      const aligned = smooth(1-abs(s.yaw-yaw)/1.07);
      const max = width*(terrain?1-.41*s.depth:1)*(bull ? .43 : .65)*(goal.speed || actor.pace);
      // Frenar con la distancia restante y esperar a tener los apoyos orientados.
      const speed=aligned*Math.min(max,Math.sqrt(4*max*distance));
      if (steering) {
        if(distance<1.5) yaw=s.yaw;
        IB.aimMiniFlight(s,goal,yaw,distance);
        s.goal=null;
      } else if (distance<(s.mini && !owl?.5:1.5)) {
        s.goal = null;
        s.inspect = t;
        s.next = t+3.89+Math.random()*2.49;
      } else if (owl && aligned>.91) {
        if(s.mini) IB.aimMiniFlight(s,goal,yaw,distance);
        else s.air = { u:s.u, depth:s.depth, target:goal, start:t, duration:1.55+distance/width*.53 };
        s.goal = null;
      } else if (s.mini && !owl) {
        remaining=distance;
      } else if (!owl) {
        const f = Math.min(1,dt*speed/distance);
        s.u += (goal.u-s.u)*f;
        s.depth += (goal.depth-s.depth)*f;
      }
    } else if (!goal && !s.air && !s.rest && !play && t>s.inspect+1.5) {
      const direction=s.u>.54 || s.lynx && s.u>=.46 && sin(s.yaw)<0 ? -1 : 1;
      const centered=s.volume && !owl;
      const angle=centered?stanceAngle(bull):owl?.34:s.lynx?.92:.663;
      // Durante una caricia basta con seguir el dedo con los ojos y el
      // cuello. Mantener el rumbo evita pivotar y deshacer la guardia.
      if(!centered || !actor.touching && s.pet<.01) {
        const aim=!centered && now<actor.until ? .31*actor.horizontal : 0;
        yaw=nearest(direction*(angle+(centered?.04:.084)*sin(t*.81))+aim,s.yaw);
      }
    }
    if(s.mini && !owl) IB.miniTravel(s,dt,depthScale,yaw,remaining,goal?.speed||actor.pace);
    if (s.stationary) yaw=s.heading;
    if(s.mini) IB.miniTurn(s,yaw,dt);
    else {
      const feline=s.lynx && s.volume && !s.combat;
      const maxTurn=owl?2.16:bull?1.39:feline?1.16:1.55;
      const aim=s.yaw+IB.clamp(yaw-s.yaw,-maxTurn,maxTurn);
      follow(s,'yaw',aim,bull ? 6.4 : feline?7.34:8.5,dt);
    }
    let flight = 0, spread = 0;
    if (s.air) {
      const air = s.air, f = clamp((t-air.start)/air.duration);
      if(s.mini) {
        IB.moveMiniFlight(s,f);
        flight=IB.miniFlight(s,f);
        spread=s.spread;
      } else {
        const travel=smooth((f-.1)/.8);
        s.u = mix(air.u,air.target.u,travel);
        s.depth = mix(air.depth,air.target.depth,travel);
        flight = f<=.1 || f>=.9 ? 0 : sin(PI*(f-.1)/.8);
        spread = smooth(f/.2)*smooth((1-f)/.22);
        s.compression += pulse(f/.15)+pulse((f-.88)/.12);
      }
      if (f===1) {
        s.air = null;
        s.inspect = t;
        s.next = t+3.9+Math.random()*2;
      }
    }
    s.liftFraction=flight;
    s.spread = Math.max(spread,owl && play ? smooth(playTime/.23)*smooth((1.28-playTime)/.28) : 0);
    s.flap += dt*(owl ? 13.8-6*flight : 0);
    s.size = width*(1-.41*s.depth);
    const border=Math.min(w/2,s.size*extent+4);
    s.x = IB.clamp(s.u*w,border,w-border);
    s.u = s.x/w;
    s.ground = base-s.depth*h*.16;
    combatPose(s,action,a);
    const rise=s.showcase*s.drive*(owl?.14:bull?0:.055);
    const crown=s.mini?(owl?.795:bull?.786:.814):owl?1.01-.335*s.spread:1.005;
    const space=Math.max(0,s.ground-s.ceiling-s.size*crown);
    // Reducir la amplitud del arco entero. Recortar sólo el punto más
    // alto deja al animal suspendido bajo la barra en pantallas bajas.
    const amplitude=y=>s.mini?Math.min(space,y):y;
    s.flight=Math.min(space,Math.max(flight*amplitude(h*.29),
      s.jump*amplitude(s.size*(owl?.21:bull?.09:.16)),rise*s.size));
    const dx=(s.u-oldU)*w*480/s.size;
    const dz=(oldDepth-s.depth)*h*.16*depthScale*480/s.size;
    const cycles=Math.hypot(dx,dz)/stride(s);
    s.phase += cycles;
    s.cadence = cycles/Math.max(.001,dt);
    follow(s,'weight',clamp(s.cadence*.83),18,dt);
    s.moving = s.weight>.08 || !!s.air;
    s.dir = Math.sign(sin(s.yaw)) || 1;
    const inspect = s.inspect ? pulse((t-s.inspect)/1.65) : 0;
    follow(s,'investigate',Math.max(inspect,s.chew,(bull?.36:.64)*s.paw),14,dt);
    if(s.mini) IB.miniAttention(s,actor,dt,now);
    else attention(s,actor,dt,now,asleep,weak);
    s.blink=Math.max(s.blink*(1-s.strike),s.hit*.91);
    s.weak = weak;
    s.happy = actor.mood==='feliz';
    follow(s,'joy',s.happy?.51:0,7,dt);
    follow(s,'concern',weak?1:0,7,dt);
    if(s.mini) IB.advanceMiniFeet(s);
    else {
      s.gait=null;
      if (!owl) IB.placeFeet(s,dt,dx,dz);
      if (!owl && s.volume) balance(s,dt);
    }
    s.mode = demo && a<.76 ? 'special' : s.air ? 'flight' : s.rest===1 ? 'sleep' : s.rest ? down ? 'lie' : 'rise' :
      s.jump ? 'jump' : s.moving ? 'walk' : s.investigate>.05 ? 'inspect' :
      abs(s.velocity.yaw)>.5 ? 'turn' : s.sit>.93 ? 'sit' : 'rest';
  };
})();
