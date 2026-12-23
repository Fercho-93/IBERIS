// IBERIS — interfaz de combate (la misma para combates contra la máquina y online)
(function () {
  const hidden = () => document.hidden || IB.paused;
  const bufferMs = 160;
  const holds = new WeakMap();
  // Sólo afecta al dibujo de los dos luchadores. Tras retener la pose
  // de impacto, recuperar el tiempo poco a poco antes de la acción siguiente.
  IB.impactTime = (sprite, now) => {
    const hold = holds.get(sprite);
    if (!hold || now <= hold.start) return now;
    const t = now - hold.start - hold.ms;
    if (t <= 0) return hold.start;
    if (t < 180) return now - hold.ms * (1 - t / 180) ** 2;
    holds.delete(sprite);
    return now;
  };

  // fighters: [luchador0, luchador1] tal y como los crea el motor. me: índice del jugador.
  IB.battleUI = (box, fighters, me, duel = null) => {
    const opp = 1 - me;
    const shown = fighters.map((f) => ({ ...f })); // copia para mostrar (el motor/servidor ya va por delante)
    const side = (i) => (i === me ? 'P' : 'E');
    const nm = (i) => `<b>${IB.esc(shown[i].nombre)}</b>`;
    const fighter = (F, cls) => `<div class="fighter ${cls}">
        <div class="f-info">
          <div><b>${IB.esc(F.nombre)}</b> <span class="lv">Nv ${F.nivel}</span></div>
          <div class="bar hp"><div class="fill"></div><div class="hp-ghost"></div></div>
          <div class="f-line"><small>${IB.TYPES[F.tipo].nombre}</small><small class="hp-txt"></small></div>
        </div>
        <div class="f-sprite"></div><span class="b-impact" aria-hidden="true"></span>
      </div>`;
    const sp = IB.SPECIES[shown[me].especie];
    const spLabel = `${IB.STAT_NAMES[sp.especial.stat]} · 18`;
    const marks = {
      basico:'M4 20 17 7m-2-2 5-1-1 5M4 13l7-7m0 14 7-7',
      especial:'m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8ZM5 3v4m-2-2h4M19 17v4m-2-2h4',
      defender:'m12 2 8 3v6q0 7-8 11-8-4-8-11V5Zm0 4v11',
    };
    const roles = {basico:'Básico',especial:'Especial',defender:'Defensa'};
    const card = (m,title,note) => `<button class="btn move ${m==='especial'?'special':''}" data-m="${m}">
      <span class="b-kind"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[m]}"/></svg>${roles[m]}</span>
      <b>${title}</b><small>${note}</small></button>`;

    box.innerHTML = `<section class="battle" aria-label="Combate" data-mode="${duel?'local':'online'}">
      <div class="arena" data-biome="${IB.esc(shown[me].especie)}" style="background-image:url(${IB.scene(shown[me].especie)})">
        ${fighter(shown[opp], 'enemy')}${fighter(shown[me], 'player')}
        <div class="b-log" aria-live="polite"></div>
      </div>
      <div class="b-command">
        <div class="b-turn"><span class="b-status"></span><span class="b-timer"></span></div>
        <div class="b-read" aria-live="polite" aria-atomic="true">
          <h2 class="b-intent">${duel?'':'Duelo en línea'}</h2>
          <p class="b-clue">${duel?'':'Ambos elegís a la vez. La guardia reduce el daño a la mitad.'}</p>
        </div>
        <div class="b-moves">
          ${card('basico',sp.basico,'Fuerza · 10')}
          ${card('especial',sp.especial.nombre,spLabel)}
          ${card('defender','Guardia','+5 % PS')}
        </div>
        <p class="b-guide">${duel?'Mantén y desliza para comparar. Suelta para actuar.':'Ventajas · Dehesa › Monte › Noche › Dehesa'}</p>
      </div>
    </section>`;

    const el = { E: box.querySelector('.enemy'), P: box.querySelector('.player') };
    const logEl = box.querySelector('.b-log');
    const btns = [...box.querySelectorAll('.move')];
    const api = { alive: true, onMove: null };
    const arena = box.querySelector('.arena');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let impact, approach, wake, epoch = 0, buffering = false, queued = null;

    // Sólo hay una espera visual en curso por combate. Cancelarla al
    // salir permite aplicar el resultado sin reproducir efectos atrasados.
    function wait(ms) {
      return new Promise(resolve => {
        const timer = setTimeout(done, ms);
        wake = done;
        function done() {
          clearTimeout(timer);
          wake = null;
          resolve();
        }
      });
    }

    function clearImpact() {
      impact?.cancel();
      approach?.cancel();
      impact = null;
      approach = null;
      for (const root of [el.P, el.E]) holds.delete(root.querySelector('.sprite'));
    }

    // battlePosition anima la zancada en el lienzo. Añadir solo el alcance
    // que falta para tocar al otro luchador en pantallas altas o estrechas.
    function reach(i, ev) {
      if (reduced.matches) return;
      const source=el[side(i)].querySelector('.sprite'), target=el[side(1-i)].querySelector('.sprite');
      if (!source?.animate || !target?.getBoundingClientRect) return;
      const a=source.getBoundingClientRect(), b=target.getBoundingClientRect();
      const species=shown[i].especie;
      const step=ev.special ? species==='buho' ? .22 : species==='toro' ? .29 : .31 : .19;
      const lift=ev.special ? species==='buho' ? .23 : species==='toro' ? .31 : .25 : .19;
      const gap=(distance,stride,radius)=>Math.sign(distance)*
        Math.max(0,Math.abs(distance)-a.width*1.3*stride-(a.width+b.width)*radius);
      const x=gap(b.left+b.width*.5-a.left-a.width*.5,step,.16);
      const y=gap(b.bottom-b.height*.38-a.bottom+a.height*.38,lift,.075);
      if (!x && !y) return;
      const extend={translate:x+'px '+y+'px'};
      approach=source.animate([
        {translate:'0px 0px',easing:'ease-in-out'},
        {...extend,offset:.36},{...extend,offset:.49,easing:'ease-in-out'},
        {translate:'0px 0px'},
      ],{delay:85,duration:465});
    }

    function hit(d, ev) {
      const direction = d === me ? -1 : 1;
      const strength = ev.crit ? 1 : ev.special ? .8 : .55;
      IB.audio?.play('hit', { pan: direction * .45, strength, species: shown[me].especie });
      IB.haptic(d === me ? (ev.crit ? 'heavy' : 'medium') : 'light');
      if (reduced.matches) return;
      const hold = { start: performance.now(), ms: ev.crit ? 60 : ev.special ? 48 : 36 };
      for (const root of [el.P, el.E]) holds.set(root.querySelector('.sprite'), hold);
      const dx = direction * strength * 2.5;
      impact?.cancel();
      impact = arena.animate?.([
        { transform: 'none' },
        { transform: `translate(${dx}px, -1px)` },
        { transform: `translateX(${-dx * .4}px)` },
        { transform: 'none' }
      ], { duration: 135, easing: 'ease-out' });
    }

    function draw(i) {
      const F = shown[i], root = el[side(i)];
      const pct = (F.hp / F.hpMax) * 100;
      const f = root.querySelector('.fill');
      f.style.width = pct + '%';
      f.className = 'fill ' + (pct < 25 ? 'low' : pct < 50 ? 'mid' : '');
      root.querySelector('.hp-txt').textContent = `${Math.max(0, Math.ceil(F.hp))} / ${F.hpMax} PS`;
      const mood = F.hp <= 0 ? 'dormido' : pct < 30 ? 'enfermo' : 'normal';
      const s = root.querySelector('.f-sprite');
      if (s.dataset.mood !== mood) {
        if (s.dataset.mood) IB.changeMood(s, mood);
        else {
          s.innerHTML = IB.sprite(F.especie, mood, IB.stageOf(F.nivel), F);
          IB.animateSprite(s);
        }
        s.dataset.mood = mood;
      }
    }
    api.log = (msg) => {
      const p = document.createElement('p');
      p.innerHTML = msg;
      logEl.appendChild(p);
      while (logEl.children.length > 4) logEl.removeChild(logEl.firstChild);
      logEl.scrollTop = logEl.scrollHeight;
    };
    api.status = (txt) => { box.querySelector('.b-status').textContent = txt || ''; };
    api.timer = (sec) => { box.querySelector('.b-timer').textContent = sec == null ? '' : `${sec} s`; };
    function buttons(on, cd) {
      btns.forEach((b) => {
        b.disabled = !on || (b.dataset.m === 'especial' && cd > 0);
        if (!duel && b.dataset.m === 'especial') b.querySelector('small').textContent = cd > 0 ? `Recargando (${cd})` : spLabel;
      });
    }
    api.setButtons = (on, cd = 0) => {
      const next = queued;
      queued = null;
      buffering = false;
      buttons(on, cd);
      if (on && !choice) plan();
      if (next && !next.disabled && api.alive && !hidden()) api.onMove(next.dataset.m);
    };
    const caption = box.querySelector('.b-intent'), advice = box.querySelector('.b-clue');
    const foe = IB.SPECIES[shown[opp].especie];
    let choice, pointer, opening, instruction;
    function initiative(result) {
      const first=(result || duel.forecast('basico')).events[0].i;
      box.querySelector('.b-timer').textContent=first===me?'Tú primero':'Rival primero';
    }
    function plan() {
      if (!duel || !api.alive) return;
      const [us,them] = duel.fighters;
      const action = duel.intent;
      const mode = action==='defender' ? 'Guardia' : them.reply ? 'Réplica' :
        action==='especial' ? 'Especial' : 'Básico';
      opening = action==='especial' ? foe.especial.nombre : action==='defender' ? 'En guardia' :
        them.reply ? 'Réplica inminente' : foe.basico;
      instruction = us.reply ? 'Réplica lista. Tu básico sale primero y suma Mente al daño.' :
        them.readsBasic ? 'Ha leído tu patrón. Esquivará si repites el básico.' :
        action==='defender' ? 'Un básico rompe su guardia. Tu especial le daría una réplica.' :
        them.reply ? 'Contraataca primero. Su réplica atraviesa tu guardia.' :
        action==='especial' ? us.guarded ? 'Guardia fatigada. Solo frenará el 20 % del golpe.' :
        'La guardia frena el 80 % del especial y prepara tu réplica.' :
        us.cd ? 'El básico rival rompe tu guardia. Tu especial se está recargando.' :
        'Su básico rompe la guardia. Tu especial reduce su golpe a la mitad.';
      if (duel.turn === IB.Engine.turnLimit) instruction = 'Último turno. Decide el porcentaje de salud restante.';
      const turn = 'Turno '+duel.turn+' · '+mode+' rival';
      api.status(turn);
      initiative();
      el.E.dataset.intent=action;
      el.P.dataset.intent=us.reply?'replica':'';
      caption.textContent=opening;
      advice.textContent=instruction;
      btns[0].querySelector('b').textContent=us.reply?'Réplica':sp.basico;
      for (const b of btns) {
        const m=b.dataset.m;
        const r=duel.forecast(m);
        const dealt=them.hp-r.hp[opp], received=us.hp-r.hp[me];
        b.querySelector('small').textContent=m==='especial' && us.cd ? 'Recarga · '+us.cd :
          m==='defender' ? action==='defender' ? 'Sin daño' : 'Recibes '+received :
          m==='basico' && them.readsBasic ? 'Esquivado' : dealt ? 'Daño '+dealt : 'Sin daño';
      }
    }

    // Al deslizar sólo se leen las previsiones del motor. El compromiso
    // ocurre en el botón bajo el dedo al soltar, nunca en pointerdown.
    function preview(button) {
      if (choice===button) return;
      if (choice) delete choice.dataset.preview;
      choice=button;
      if (button) button.dataset.preview='';
      const r=button && duel.forecast(button.dataset.m);
      initiative(r);
      for (const i of [me,opp]) {
        const f=shown[i], root=el[side(i)];
        const after=r ? r.hp[i] : f.hp;
        const ghost=root.querySelector('.hp-ghost');
        ghost.style.left=after/f.hpMax*100+'%';
        ghost.style.width=(f.hp-after)/f.hpMax*100+'%';
        root.querySelector('.hp-txt').textContent=after===f.hp ? f.hp+' / '+f.hpMax+' PS' : f.hp+' → '+after+' PS';
      }
      if (!button) {
        caption.textContent=opening;
        advice.textContent=instruction;
        return;
      }
      const dealt=shown[opp].hp-r.hp[opp], received=shown[me].hp-r.hp[me];
      const cost=n=>n?'−'+n+' PS':'0 PS';
      caption.textContent='Tú '+cost(received)+' · Rival '+cost(dealt);
      const parry=r.events.find(e=>e.parry);
      advice.textContent=r.over ? (r.winner===me?'Ganas':'Pierdes')+' el duelo con esta jugada.' :
        parry ? parry.i===opp?'Tendrás una réplica en tu próximo turno.':'El rival prepara una réplica para el próximo turno.' :
        r.events.some(e=>e.read) ? 'Reconoce el ataque y lo esquiva.' :
        r.events.some(e=>e.broken) ? duel.intent==='defender'?'Rompes su guardia y causas un 40 % más.':'Rompe tu guardia y causa un 40 % más.' :
        'Suelta para confirmar. Aparta el dedo de los botones para cancelar.';
    }
    function cancel() {
      if (!duel) return;
      const held=pointer;
      pointer=null;
      preview(null);
      if (held?.button.hasPointerCapture(held.id)) held.button.releasePointerCapture(held.id);
    }
    function under(e) {
      return btns.find((b,i)=>{
        const r=pointer.rects[i];
        return !b.disabled && e.clientX>=r.left-3 && e.clientX<=r.right+3 &&
          e.clientY>=r.top-8 && e.clientY<=r.bottom+8;
      }) || null;
    }
    function choose(b) {
      if (!api.alive || b.disabled || hidden() || !api.onMove) return;
      IB.haptic('light');
      if (!buffering) return api.onMove(b.dataset.m);
      queued=b;
      api.status('Acción preparada');
      buttons(false,0);
    }
    btns.forEach(b => {
      b.onclick = e => {
        if (duel && (e?.detail || e?.pointerType || pointer)) return;
        cancel();
        choose(b);
      };
      if (!duel) return;
      b.onpointerdown=e=>{
        if (!api.alive || b.disabled || hidden() || pointer || !e.isPrimary || e.button!==0) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        pointer={id:e.pointerId,button:b,rects:btns.map(btn=>btn.getBoundingClientRect())};
        preview(b);
      };
      b.onpointermove=e=>{if(pointer?.id===e.pointerId) preview(under(e));};
      b.onpointerup=e=>{
        if(pointer?.id!==e.pointerId) return;
        const selected=under(e);
        cancel();
        if(selected) choose(selected);
      };
      b.onpointercancel=b.onlostpointercapture=e=>{if(pointer?.id===e.pointerId) cancel();};
      b.onfocus=()=>{if(!pointer && !b.disabled && b.matches(':focus-visible')) preview(b);};
      b.onblur=()=>{if(!pointer) preview(null);};
    });

    api.interrupt = () => {
      epoch++;
      cancel();
      if (buffering) {
        api.setButtons(false);
        api.status('');
      }
      clearImpact();
      wake?.();
    };
    const interruptions = ['iberis:cancel-gesture','visibilitychange'];
    interruptions.forEach(name=>document.addEventListener(name,cancel));
    window.addEventListener?.('blur',cancel);
    window.addEventListener?.('resize',cancel);
    document.addEventListener('iberis:pause', api.interrupt);
    reduced.addEventListener('change', clearImpact);

    api.intro = checkpoint => {
      if (duel) {
        if (checkpoint?.move) {
          const previous=checkpoint.move==='defender' ? 'Guardia' : checkpoint.move==='especial' ?
            sp.especial.nombre : duel.fighters[0].reply ? 'Réplica' : sp.basico;
          api.log('Antes elegiste <b>'+previous+'</b>.');
          return;
        }
        api.log(shown[me].animo>1 ? 'En plena forma · +10 % de daño' :
          shown[me].animo<1 ? 'Ánimo bajo · −15 % de daño' : 'Duelo del valle');
        return;
      }
      api.log(`¡${nm(opp)} (${IB.SPECIES[shown[opp].especie].nombre}) quiere combatir!`);
      if (shown[me].animo > 1) api.log(`${nm(me)} está en plena forma (+10%).`);
      if (shown[me].animo < 1) api.log(`${nm(me)} está desanimado (−15%). Cuídalo mejor.`);
    };

    // Reproduce los eventos de un turno con animaciones.
    api.play = async (events, nextCd = null, deadline = Infinity) => {
      const id = epoch;
      el.E.dataset.intent=el.P.dataset.intent='';
      const visible = () => id === epoch && api.alive && !hidden();
      api.status(duel ? 'Resolución del turno' : '');
      if (duel) api.timer(null);
      for (const ev of events) {
        if (!api.alive) return;
        const a = ev.i, d = 1 - ev.i;
        if (duel && visible()) {
          caption.textContent=ev.t==='defend' ? 'Guardia' : ev.name;
          advice.textContent=shown[a].nombre+(ev.t==='defend'?' se protege.':' ataca.');
        }
        if (ev.t === 'defend') {
          shown[a].hp = ev.hp;
          api.log(`${nm(a)} se pone en guardia.`);
          draw(a);
          if (visible()) IB.animateSprite(el[side(a)], 'guard');
        } else {
          if (visible()) {
            IB.animateSprite(el[side(a)], ev.special ? 'especial' : 'basico');
            reach(a,ev);
            await wait(250);
          }
          if (!api.alive) return;
          if (ev.miss) {
            if (visible()) IB.animateSprite(el[side(d)], 'dodge');
            if (duel) advice.textContent='Ha leído el ataque y lo ha esquivado.';
            api.log(`${nm(a)} usa ${ev.name}… ¡${nm(d)} lo esquiva!`);
          } else {
            shown[d].hp = ev.hp;
            let extra = '';
            if (ev.crit) extra += ' ¡Golpe crítico!';
            if (ev.mult > 1) extra += ' ¡Es muy eficaz!';
            if (ev.mult < 1) extra += ' No es muy eficaz…';
            if (duel) {
              const effect=ev.parry?'Guardia firme · Réplica lista':ev.broken?'Guardia rota':
                ev.weakened?'Golpe amortiguado':ev.reply?'Réplica':ev.mult>1?'Ventaja de hábitat':
                ev.mult<1?'Resistencia de hábitat':'Impacto';
              advice.textContent=effect+' · '+shown[d].nombre+' pierde '+ev.dmg+' PS.';
              api.log(nm(a)+' · '+ev.name+' · −'+ev.dmg+' PS');
            } else api.log(`${nm(a)} usa ${ev.name}: ${ev.dmg} de daño.${extra}`);
            draw(d);
            if (visible()) {
              const target=el[side(d)];
              IB.animateSprite(target, ev.parry ? 'guard' : 'hit');
              target.querySelector('.b-impact').textContent='−'+ev.dmg;
              target.dataset.effect=ev.parry?'parry':ev.broken?'broken':'hit';
              hit(d, ev);
            }
          }
        }
        if (!visible()) continue;
        // Sólo aceptar una orden al final de la última recuperación.
        // La validación y el envío esperan a que el turno esté abierto.
        const last = nextCd != null && ev === events[events.length - 1] && Date.now() + 650 < deadline;
        await wait(last ? 650 - bufferMs : 650);
        if (ev.t==='attack') delete el[side(d)].dataset.effect;
        if (last && visible()) {
          if (Date.now() + bufferMs < deadline) {
            buffering = true;
            buttons(true, nextCd);
            if (duel) plan();
            else api.status('Elige tu movimiento');
          }
          await wait(bufferMs);
        }
      }
    };

    api.finish = async (win, msg) => {
      api.setButtons(false);
      api.timer(null);
      api.status('');
      caption.textContent=win?'Victoria':'Derrota';
      advice.textContent=msg || 'Duelo finalizado.';
      api.log(msg || (win ? `¡${nm(me)} ha ganado!` : `${nm(me)} ha caído…`));
      if (!hidden()) {
        IB.haptic(win ? 'success' : 'error');
        IB.animateSprite(el[win ? 'P' : 'E'], 'win');
        await wait(1300);
      }
    };
    // Ajustar la vida mostrada al estado real (tras una reconexión).
    api.sync = (fs) => { fs.forEach((f, i) => { shown[i].hp = f.hp; draw(i); }); };
    api.destroy = () => {
      api.alive = false;
      api.interrupt();
      interruptions.forEach(name=>document.removeEventListener(name,cancel));
      window.removeEventListener?.('blur',cancel);
      window.removeEventListener?.('resize',cancel);
      document.removeEventListener('iberis:pause', api.interrupt);
      reduced.removeEventListener('change', clearImpact);
    };

    draw(0); draw(1);
    return api;
  };

  // Solo el duelo local conoce la intención antes de elegir. El servidor
  // sigue decidiendo en los combates entre jugadores, con elecciones ocultas.
  IB.battle = (box, pData, pNeeds, rData, onEnd, checkpoint, settle) => {
    const duel = IB.Engine.duel(pData,pNeeds,rData,checkpoint);
    const ui = IB.battleUI(box,duel.fighters,0,duel);
    ui.intro(checkpoint);
    ui.onMove = async m => {
      const r=duel.play(m);
      if (!r) return;
      ui.setButtons(false);
      // La orden ya se ha resuelto. Cerrar o suspender durante el último
      // golpe solo debe interrumpir la animación, nunca el guardado.
      const report=r.over ? duel.report() : null;
      const receipt=r.over ? settle?.(r.winner===0,report) : null;
      await ui.play(r.events,r.over ? null : duel.fighters[0].cd);
      if (!ui.alive) return;
      if (r.over) {
        const win=r.winner===0;
        await ui.finish(win,r.limit?'Decisión por puntos · '+(win?'Victoria':'Derrota'):null);
        if (ui.alive) onEnd(win,report,receipt);
      } else {
        ui.setButtons(true,duel.fighters[0].cd);
      }
    };
    ui.setButtons(true,duel.fighters[0].cd);
    return ui.destroy;
  };
})();
