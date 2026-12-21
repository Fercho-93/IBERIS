// IBERIS — combate por turnos
(function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  IB.combatant = (d, needs) => {
    const sp = IB.SPECIES[d.especie];
    let animo = 1;
    if (needs) { const avg = IB.avgNeeds(needs); animo = avg >= 70 ? 1.1 : avg < 35 ? 0.85 : 1; } // cuidarlo bien da ventaja
    const hpMax = Math.round(40 + d.nivel * 6 + d.stats.defensa * 2);
    return { nombre: d.nombre, especie: d.especie, tipo: sp.tipo, nivel: d.nivel, stats: { ...d.stats }, hpMax, hp: hpMax, cd: 0, def: false, animo, sp };
  };

  IB.typeMult = (a, d) => (IB.TYPE_ADV[a] === d ? 1.5 : IB.TYPE_ADV[d] === a ? 0.75 : 1);

  IB.battle = (box, pData, pNeeds, rData, onEnd) => {
    const P = IB.combatant(pData, pNeeds), E = IB.combatant(rData, null);
    let alive = true;
    const chip = (t) => `<span class="chip" style="background:${IB.TYPES[t].color}">${IB.TYPES[t].nombre}</span>`;
    const fighter = (F, cls) => `<div class="fighter ${cls}">
        <div class="f-info"><div><b>${IB.esc(F.nombre)}</b> <span class="lv">Nv ${F.nivel}</span> ${chip(F.tipo)}</div>
          <div class="bar hp"><div class="fill"></div></div><small class="hp-txt"></small></div>
        <div class="f-sprite"></div></div>`;
    const spStat = IB.STAT_NAMES[P.sp.especial.stat];
    box.innerHTML = `<div class="battle">${fighter(E, 'enemy')}${fighter(P, 'player')}
      <div class="b-log" aria-live="polite"></div>
      <div class="b-moves">
        <button class="btn move" data-m="basico">${P.sp.basico}<small>Fuerza · poder 10</small></button>
        <button class="btn move special" data-m="especial">${P.sp.especial.nombre}<small>${spStat} · poder 18 · ${IB.TYPES[P.tipo].nombre}</small></button>
        <button class="btn move" data-m="defender">Defender<small>½ daño · +5% PS</small></button>
      </div>
      <p class="hint">Ventajas: Dehesa › Monte › Noche › Dehesa</p></div>`;
    const el = { E: box.querySelector('.enemy'), P: box.querySelector('.player') };
    const logEl = box.querySelector('.b-log');
    const btns = [...box.querySelectorAll('.move')];

    function draw(F, side) {
      const root = el[side];
      const pct = (F.hp / F.hpMax) * 100;
      const f = root.querySelector('.fill');
      f.style.width = pct + '%';
      f.className = 'fill ' + (pct < 25 ? 'low' : pct < 50 ? 'mid' : '');
      root.querySelector('.hp-txt').textContent = `${Math.max(0, Math.ceil(F.hp))} / ${F.hpMax} PS`;
      const mood = F.hp <= 0 ? 'dormido' : pct < 30 ? 'triste' : 'normal';
      const sp = root.querySelector('.f-sprite');
      if (sp.dataset.mood !== mood) { sp.innerHTML = IB.sprite(F.especie, mood, IB.stageOf(F.nivel)); sp.dataset.mood = mood; }
    }
    function log(msg) {
      const p = document.createElement('p');
      p.innerHTML = msg;
      logEl.appendChild(p);
      while (logEl.children.length > 4) logEl.removeChild(logEl.firstChild);
    }
    function setButtons(on) {
      btns.forEach((b) => {
        b.disabled = !on || (b.dataset.m === 'especial' && P.cd > 0);
        if (b.dataset.m === 'especial') b.querySelector('small').textContent = P.cd > 0 ? `Recargando (${P.cd})` : `${spStat} · poder 18 · ${IB.TYPES[P.tipo].nombre}`;
      });
    }
    const sideOf = (F) => (F === P ? 'P' : 'E');
    const nm = (F) => `<b>${IB.esc(F.nombre)}</b>`;

    async function act(A, D, m) {
      if (m === 'defender') {
        A.def = true;
        A.hp = Math.min(A.hpMax, A.hp + A.hpMax * 0.05);
        log(`${nm(A)} se pone en guardia.`);
        draw(A, sideOf(A));
        return;
      }
      const special = m === 'especial';
      const name = special ? A.sp.especial.nombre : A.sp.basico;
      const stat = special ? A.sp.especial.stat : 'fuerza';
      const power = special ? 18 : 10;
      if (special) A.cd = 3;
      el[sideOf(A)].classList.add('lunge');
      IB.beep(special ? 520 : 400, 90);
      await sleep(250);
      el[sideOf(A)].classList.remove('lunge');
      const dodge = IB.clamp(0.05 + (D.stats.agilidad - A.stats.agilidad) * 0.01, 0.03, 0.25);
      if (Math.random() < dodge) { log(`${nm(A)} usa ${name}… ¡${nm(D)} lo esquiva!`); return; }
      const mult = special ? IB.typeMult(A.tipo, D.tipo) : 1;
      const crit = Math.random() < 0.06 ? 1.5 : 1;
      let dmg = power * (1 + A.stats[stat] / 8) * (10 / (10 + D.stats.defensa)) * mult * crit * A.animo * (0.85 + Math.random() * 0.3);
      if (D.def) dmg /= 2;
      dmg = Math.max(1, Math.round(dmg));
      D.hp = Math.max(0, D.hp - dmg);
      const root = el[sideOf(D)];
      root.classList.remove('hit'); void root.offsetWidth; root.classList.add('hit');
      let extra = '';
      if (crit > 1) extra += ' ¡Golpe crítico!';
      if (mult > 1) extra += ' ¡Es muy eficaz!';
      if (mult < 1) extra += ' No es muy eficaz…';
      log(`${nm(A)} usa ${name}: ${dmg} de daño.${extra}`);
      draw(D, sideOf(D));
    }

    function ai() {
      if (E.hp / E.hpMax < 0.35 && Math.random() < 0.35) return 'defender';
      if (E.cd === 0 && Math.random() < 0.6) return 'especial';
      return 'basico';
    }

    async function round(pm) {
      setButtons(false);
      const order = [[P, E, pm], [E, P, ai()]];
      const pri = (x) => (x[2] === 'defender' ? 1 : 0);
      order.sort((a, b) => pri(b) - pri(a) || b[0].stats.agilidad - a[0].stats.agilidad || (Math.random() < 0.5 ? -1 : 1));
      for (const [A, D, m] of order) {
        if (!alive || A.hp <= 0 || D.hp <= 0) break;
        await act(A, D, m);
        await sleep(650);
      }
      if (!alive) return;
      P.def = E.def = false;
      P.cd = Math.max(0, P.cd - 1);
      E.cd = Math.max(0, E.cd - 1);
      if (P.hp <= 0 || E.hp <= 0) {
        const win = P.hp > 0;
        log(win ? `🏆 ¡${nm(P)} ha ganado!` : `💫 ${nm(P)} ha caído…`);
        await sleep(1300);
        if (alive) onEnd(win);
        return;
      }
      setButtons(true);
    }

    btns.forEach((b) => (b.onclick = () => round(b.dataset.m)));
    draw(P, 'P'); draw(E, 'E');
    log(`¡${nm(E)} (${E.sp.nombre}) quiere combatir!`);
    if (P.animo > 1) log(`${nm(P)} está en plena forma (+10%).`);
    if (P.animo < 1) log(`${nm(P)} está desanimado (−15%). Cuídalo mejor.`);
    setButtons(true);
    return () => { alive = false; };
  };
})();
