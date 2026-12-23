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
  IB.battleUI = (box, fighters, me) => {
    const opp = 1 - me;
    const shown = fighters.map((f) => ({ ...f })); // copia para mostrar (el motor/servidor ya va por delante)
    const side = (i) => (i === me ? 'P' : 'E');
    const nm = (i) => `<b>${IB.esc(shown[i].nombre)}</b>`;
    const chip = (t) => `<span class="chip" style="background:${IB.TYPES[t].color}">${IB.TYPES[t].nombre}</span>`;
    const fighter = (F, cls) => `<div class="fighter ${cls}">
        <div class="f-info"><div><b>${IB.esc(F.nombre)}</b> <span class="lv">Nv ${F.nivel}</span> ${chip(F.tipo)}</div>
          <div class="bar hp"><div class="fill"></div></div><small class="hp-txt"></small></div>
        <div class="f-sprite"></div></div>`;
    const sp = IB.SPECIES[shown[me].especie];
    const spLabel = `${IB.STAT_NAMES[sp.especial.stat]} · poder 18 · ${IB.TYPES[sp.tipo].nombre}`;

    box.innerHTML = `<div class="battle"><div class="arena" data-biome="${IB.esc(shown[me].especie)}" style="background-image:url(${IB.scene(shown[me].especie)})">${fighter(shown[opp], 'enemy')}${fighter(shown[me], 'player')}</div>
      <div class="b-turn"><span class="b-status"></span><span class="b-timer"></span></div>
      <div class="b-log" aria-live="polite"></div>
      <div class="b-moves">
        <button class="btn move" data-m="basico">${sp.basico}<small>Fuerza · poder 10</small></button>
        <button class="btn move special" data-m="especial">${sp.especial.nombre}<small>${spLabel}</small></button>
        <button class="btn move" data-m="defender">Defender<small>½ daño · +5% PS</small></button>
      </div>
      <p class="hint">Ventajas: Dehesa › Monte › Noche › Dehesa</p></div>`;

    const el = { E: box.querySelector('.enemy'), P: box.querySelector('.player') };
    const logEl = box.querySelector('.b-log');
    const btns = [...box.querySelectorAll('.move')];
    const api = { alive: true, onMove: null };
    const arena = box.querySelector('.arena');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let impact, wake, epoch = 0, buffering = false, queued = null;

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
      impact = null;
      for (const root of [el.P, el.E]) holds.delete(root.querySelector('.sprite'));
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
        if (b.dataset.m === 'especial') b.querySelector('small').textContent = cd > 0 ? `Recargando (${cd})` : spLabel;
      });
    }
    api.setButtons = (on, cd = 0) => {
      const next = queued;
      queued = null;
      buffering = false;
      buttons(on, cd);
      if (next && !next.disabled && api.alive && !hidden()) api.onMove(next.dataset.m);
    };
    btns.forEach(b => {
      b.onclick = () => {
        if (!api.alive || b.disabled || hidden() || !api.onMove) return;
        IB.haptic('light');
        if (!buffering) return api.onMove(b.dataset.m);
        queued = b;
        api.status('Acción preparada');
        buttons(false, 0);
      };
    });

    api.interrupt = () => {
      epoch++;
      if (buffering) {
        api.setButtons(false);
        api.status('');
      }
      clearImpact();
      wake?.();
    };
    document.addEventListener('iberis:pause', api.interrupt);
    reduced.addEventListener('change', clearImpact);

    api.intro = () => {
      api.log(`¡${nm(opp)} (${IB.SPECIES[shown[opp].especie].nombre}) quiere combatir!`);
      if (shown[me].animo > 1) api.log(`${nm(me)} está en plena forma (+10%).`);
      if (shown[me].animo < 1) api.log(`${nm(me)} está desanimado (−15%). Cuídalo mejor.`);
    };

    // Reproduce los eventos de un turno con animaciones.
    api.play = async (events, nextCd = null, deadline = Infinity) => {
      const id = epoch;
      const visible = () => id === epoch && api.alive && !hidden();
      api.status('');
      for (const ev of events) {
        if (!api.alive) return;
        const a = ev.i, d = 1 - ev.i;
        if (ev.t === 'defend') {
          shown[a].hp = ev.hp;
          api.log(`${nm(a)} se pone en guardia.`);
          draw(a);
          if (visible()) IB.animateSprite(el[side(a)], 'guard');
        } else {
          if (visible()) {
            IB.animateSprite(el[side(a)], ev.special ? 'especial' : 'basico');
            await wait(250);
          }
          if (!api.alive) return;
          if (ev.miss) {
            if (visible()) IB.animateSprite(el[side(d)], 'dodge');
            api.log(`${nm(a)} usa ${ev.name}… ¡${nm(d)} lo esquiva!`);
          } else {
            shown[d].hp = ev.hp;
            let extra = '';
            if (ev.crit) extra += ' ¡Golpe crítico!';
            if (ev.mult > 1) extra += ' ¡Es muy eficaz!';
            if (ev.mult < 1) extra += ' No es muy eficaz…';
            api.log(`${nm(a)} usa ${ev.name}: ${ev.dmg} de daño.${extra}`);
            draw(d);
            if (visible()) {
              IB.animateSprite(el[side(d)], 'hit');
              hit(d, ev);
            }
          }
        }
        if (!visible()) continue;
        // Sólo aceptar una orden al final de la última recuperación.
        // La validación y el envío esperan a que el turno esté abierto.
        const last = nextCd != null && ev === events[events.length - 1] && Date.now() + 650 < deadline;
        await wait(last ? 650 - bufferMs : 650);
        if (last && visible()) {
          if (Date.now() + bufferMs < deadline) {
            buffering = true;
            buttons(true, nextCd);
            api.status('Elige tu movimiento');
          }
          await wait(bufferMs);
        }
      }
    };

    api.finish = async (win, msg) => {
      api.setButtons(false);
      api.timer(null);
      api.status('');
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
      document.removeEventListener('iberis:pause', api.interrupt);
      reduced.removeEventListener('change', clearImpact);
    };

    draw(0); draw(1);
    return api;
  };

  // Combate contra la máquina (todo se calcula en el dispositivo).
  IB.battle = (box, pData, pNeeds, rData, onEnd) => {
    const F = [IB.Engine.combatant(pData, pNeeds), IB.Engine.combatant(rData, null)];
    const ui = IB.battleUI(box, F, 0);
    ui.intro();
    ui.onMove = async (m) => {
      ui.setButtons(false);
      const r = IB.Engine.resolveRound(F, [m, IB.Engine.ai(F[1])]);
      await ui.play(r.events, r.over ? null : F[0].cd);
      if (!ui.alive) return;
      if (r.over) {
        await ui.finish(r.winner === 0);
        if (ui.alive) onEnd(r.winner === 0);
      } else {
        ui.status('Elige tu movimiento');
        ui.setButtons(true, F[0].cd);
      }
    };
    ui.status('Elige tu movimiento');
    ui.setButtons(true, 0);
    return ui.destroy;
  };
})();
