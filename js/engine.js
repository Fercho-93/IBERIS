// IBERIS — motor de combate. Lógica pura, sin interfaz.
// Lo usan la app (combates contra la máquina) y el servidor (combates online, donde el servidor manda).
(function () {
  const isNode = typeof module !== 'undefined' && module.exports;
  const IB = isNode ? require('./data.js') : window.IB;

  const MOVES = ['basico', 'especial', 'defender'];
  const SPECIAL_CD = 3; // el especial no se puede repetir en los 2 turnos siguientes

  function combatant(d, needs) {
    let animo = 1;
    if (needs) {
      const avg = (needs.hambre + needs.energia + needs.alegria + needs.higiene) / 4;
      animo = avg >= 70 ? 1.1 : avg < 35 ? 0.85 : 1; // cuidarlo bien da ventaja
    }
    const hpMax = Math.round(40 + d.nivel * 6 + d.stats.defensa * 2);
    return {
      nombre: d.nombre, especie: d.especie, tipo: IB.SPECIES[d.especie].tipo, nivel: d.nivel,
      stats: { ...d.stats }, hpMax, hp: hpMax, cd: 0, def: false, animo,
    };
  }

  const typeMult = (a, d) => (IB.TYPE_ADV[a] === d ? 1.5 : IB.TYPE_ADV[d] === a ? 0.75 : 1);

  function ai(F, rng = Math.random) {
    if (F.hp / F.hpMax < 0.35 && rng() < 0.35) return 'defender';
    if (F.cd === 0 && rng() < 0.6) return 'especial';
    return 'basico';
  }

  // Resuelve un turno: F = [luchador0, luchador1], moves = [mov0, mov1].
  // Modifica F y devuelve los eventos para animarlos en la interfaz.
  function resolveRound(F, moves, rng = Math.random) {
    const events = [];
    const pri = (i) => (moves[i] === 'defender' ? 1 : 0); // defender siempre va primero
    const tieFirst = rng() < 0.5 ? 0 : 1;
    const order = [0, 1].sort((a, b) => pri(b) - pri(a) || F[b].stats.agilidad - F[a].stats.agilidad || (a === tieFirst ? -1 : 1));

    for (const i of order) {
      const A = F[i], D = F[1 - i];
      if (A.hp <= 0 || D.hp <= 0) break;
      let m = MOVES.includes(moves[i]) ? moves[i] : 'basico';
      if (m === 'especial' && A.cd > 0) m = 'basico';

      if (m === 'defender') {
        A.def = true;
        A.hp = Math.min(A.hpMax, A.hp + Math.round(A.hpMax * 0.05));
        events.push({ t: 'defend', i, hp: A.hp });
        continue;
      }
      const sp = IB.SPECIES[A.especie];
      const special = m === 'especial';
      const ev = { t: 'attack', i, name: special ? sp.especial.nombre : sp.basico, special };
      if (special) A.cd = SPECIAL_CD;
      const dodge = Math.max(0.03, Math.min(0.25, 0.05 + (D.stats.agilidad - A.stats.agilidad) * 0.01));
      if (rng() < dodge) {
        ev.miss = true;
      } else {
        const stat = special ? sp.especial.stat : 'fuerza';
        const power = special ? 18 : 10;
        const mult = special ? typeMult(A.tipo, D.tipo) : 1;
        const crit = rng() < 0.06;
        let dmg = power * (1 + A.stats[stat] / 8) * (10 / (10 + D.stats.defensa)) * mult * (crit ? 1.5 : 1) * A.animo * (0.85 + rng() * 0.3);
        if (D.def) dmg /= 2;
        dmg = Math.max(1, Math.round(dmg));
        D.hp = Math.max(0, D.hp - dmg);
        Object.assign(ev, { dmg, crit, mult, hp: D.hp });
      }
      events.push(ev);
    }

    F.forEach((f) => { f.def = false; f.cd = Math.max(0, f.cd - 1); });
    const over = F[0].hp <= 0 || F[1].hp <= 0;
    return { events, over, winner: over ? (F[0].hp > 0 ? 0 : 1) : null };
  }

  const Engine = { MOVES, combatant, typeMult, ai, resolveRound };
  if (isNode) module.exports = Engine;
  else IB.Engine = Engine;
})();
