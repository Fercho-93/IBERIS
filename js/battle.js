// IBERIS — interfaz de combate (la misma para combates contra la máquina y online)
(function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  IB.sleep = sleep;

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
    const anim = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

    api.log = (msg) => {
      const p = document.createElement('p');
      p.innerHTML = msg;
      logEl.appendChild(p);
      while (logEl.children.length > 4) logEl.removeChild(logEl.firstChild);
    };
    api.status = (txt) => { box.querySelector('.b-status').textContent = txt || ''; };
    api.timer = (sec) => { box.querySelector('.b-timer').textContent = sec == null ? '' : `${sec} s`; };
    api.setButtons = (on, cd = 0) => {
      btns.forEach((b) => {
        b.disabled = !on || (b.dataset.m === 'especial' && cd > 0);
        if (b.dataset.m === 'especial') b.querySelector('small').textContent = cd > 0 ? `Recargando (${cd})` : spLabel;
      });
    };
    btns.forEach((b) => (b.onclick = () => api.onMove && api.onMove(b.dataset.m)));

    api.intro = () => {
      api.log(`¡${nm(opp)} (${IB.SPECIES[shown[opp].especie].nombre}) quiere combatir!`);
      if (shown[me].animo > 1) api.log(`${nm(me)} está en plena forma (+10%).`);
      if (shown[me].animo < 1) api.log(`${nm(me)} está desanimado (−15%). Cuídalo mejor.`);
    };

    // Reproduce los eventos de un turno con animaciones.
    api.play = async (events) => {
      for (const ev of events) {
        if (!api.alive) return;
        const a = ev.i, d = 1 - ev.i;
        if (ev.t === 'defend') {
          shown[a].hp = ev.hp;
          api.log(`${nm(a)} se pone en guardia.`);
          draw(a);
          IB.animateSprite(el[side(a)], 'guard');
        } else {
          IB.animateSprite(el[side(a)], ev.special ? 'especial' : 'basico');
          IB.beep(ev.special ? 520 : 400, 90);
          await sleep(250);
          if (!api.alive) return;
          if (ev.miss) {
            IB.animateSprite(el[side(d)], 'dodge');
            api.log(`${nm(a)} usa ${ev.name}… ¡${nm(d)} lo esquiva!`);
          } else {
            shown[d].hp = ev.hp;
            anim(el[side(d)], 'hit');
            if (d === me) IB.haptic(ev.crit ? 'heavy' : 'medium');
            let extra = '';
            if (ev.crit) extra += ' ¡Golpe crítico!';
            if (ev.mult > 1) extra += ' ¡Es muy eficaz!';
            if (ev.mult < 1) extra += ' No es muy eficaz…';
            api.log(`${nm(a)} usa ${ev.name}: ${ev.dmg} de daño.${extra}`);
            draw(d);
            IB.animateSprite(el[side(d)], 'hit');
          }
        }
        await sleep(650);
      }
    };

    api.finish = async (win, msg) => {
      api.setButtons(false);
      api.timer(null);
      api.status('');
      api.log(msg || (win ? `¡${nm(me)} ha ganado!` : `${nm(me)} ha caído…`));
      IB.animateSprite(el[win ? 'P' : 'E'], 'win');
      await sleep(1300);
    };
    // Ajustar la vida mostrada al estado real (tras una reconexión).
    api.sync = (fs) => { fs.forEach((f, i) => { shown[i].hp = f.hp; draw(i); }); };
    api.destroy = () => { api.alive = false; };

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
      await ui.play(r.events);
      if (!ui.alive) return;
      if (r.over) {
        IB.haptic(r.winner === 0 ? 'success' : 'error');
        await ui.finish(r.winner === 0);
        if (ui.alive) onEnd(r.winner === 0);
      } else ui.setButtons(true, F[0].cd);
    };
    ui.setButtons(true, 0);
    return ui.destroy;
  };
})();
