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

  // Solo en el valle. La elección anunciada y una previsión de puntos de
  // salud deben seguir siendo exactas al soltar el dedo y al repetir un turno.
  const patterns = {
    lince: ['basico','especial','basico','defender','basico','especial'],
    buho: ['defender','especial','basico','defender','especial','basico'],
    toro: ['especial','basico','basico','especial','defender','basico'],
  };
  function intention(fighters, turn, previous, repeated, rank) {
    const [player,rival] = fighters;
    if (rival.reply || repeated && previous === 'defender') return 'basico';
    if (!rival.cd && (repeated && previous === 'basico' || rank && player.guarded)) return 'especial';
    // Los veteranos vigilan la recarga de tu especial. Al subir a la
    // tercera liga también presionan durante la recuperación de tu golpe.
    if (rank>0 && turn>1 && !player.cd && !player.reply && !rival.guarded && previous==='basico') return 'defender';
    if (rank>1 && !rival.cd && player.cd && !player.reply) return 'especial';
    const pattern = patterns[rival.especie];
    const planned = pattern[(turn-1) % pattern.length];
    if (planned === 'especial' && rival.cd) return 'basico';
    if (planned === 'defender' && (player.cd || player.reply || rival.guarded)) return 'basico';
    return planned;
  }

  const turnLimit = 18;
  function tacticalRound(F, orders, turn) {
    const moves = F.map((f,i) => !MOVES.includes(orders[i]) || (orders[i] === 'especial' && f.cd) ? 'basico' : orders[i]);
    const guard = moves.map(m => m === 'defender');
    const reply = moves.map((m,i) => m === 'basico' && !!F[i].reply);
    const priority = i => guard[i] ? 2 : reply[i] ? 1 : 0;
    const order = [0,1].sort((a,b) => priority(b)-priority(a) || F[b].stats.agilidad-F[a].stats.agilidad);
    const events = [];
    for (const i of order) {
      const j = 1-i, a = F[i], d = F[j];
      if (!a.hp || !d.hp) break;
      if (guard[i]) {
        events.push({t:'defend',i,hp:a.hp});
        continue;
      }
      const sp = IB.SPECIES[a.especie];
      const special = moves[i] === 'especial';
      if (!special && !reply[i] && d.readsBasic) {
        events.push({t:'attack',i,name:sp.basico,special,miss:true,read:true});
        continue;
      }
      if (special) a.cd = SPECIAL_CD;
      const stat = special ? sp.especial.stat : 'fuerza';
      const mult = special ? typeMult(a.tipo,d.tipo) : 1;
      const power = special ? 18 : 10;
      let impact = power * (1+(a.nivel-1)*.065) * (1+a.stats[stat]/8) * (10/(10+d.stats.defensa)) * a.animo * mult;
      if (reply[i]) impact = impact*1.6 + a.stats.mente;
      const broken = guard[j] && !special;
      const parry = guard[j] && special && !d.guarded;
      const weakened = !special && !reply[i] && moves[j] === 'especial';
      if (broken) impact *= 1.4;
      if (special && guard[j]) impact *= parry ? .2 : .8;
      if (weakened) impact *= .5;
      const dmg = Math.min(d.hp, Math.max(1,Math.round(impact)));
      d.hp -= dmg;
      events.push({t:'attack',i,name:reply[i] ? 'Réplica' : special ? sp.especial.nombre : sp.basico,
        special,mult,dmg,hp:d.hp,reply:reply[i],broken,parry,weakened});
    }
    F.forEach((f,i)=>{
      f.cd = Math.max(0,f.cd-1);
      f.reply = guard[i] && !f.guarded && moves[1-i] === 'especial';
      f.guarded = guard[i];
    });
    const limit = turn>=turnLimit && !!F[0].hp && !!F[1].hp;
    const over = !F[0].hp || !F[1].hp || limit;
    const edge = F[0].hp*F[1].hpMax - F[1].hp*F[0].hpMax || F[0].stats.agilidad-F[1].stats.agilidad;
    return {events,over,limit,winner:over ? (edge>=0 ? 0 : 1) : null};
  }

  const copy = fighters => fighters.map(f=>({...f,stats:{...f.stats}}));
  const names = {defender:'Guardia',especial:'Especial',basico:'Básico'};

  // El informe conserva una instantánea del turno con mayor diferencia
  // inmediata de PS respecto a la mejor alternativa de ese turno.
  function duel(player,needs,rival,checkpoint) {
    const fighters = checkpoint ? copy(checkpoint.fighters) : [combatant(player,needs),combatant(rival)];
    const rank = checkpoint?.rank ?? rival.rank ?? 0;
    let turn = checkpoint?.turn ?? 1, previous = checkpoint?.previous, repeated = checkpoint?.repeated ?? false;
    let intent = intention(fighters,turn,previous,repeated,rank), finished = false, rounds = 0, highlight;
    function forecast(m) {
      const f = copy(fighters);
      const r = tacticalRound(f,[m,intent],turn);
      return {...r,hp:f.map(x=>x.hp)};
    }
    function evaluate(r) {
      const reply = r.over ? 0 : r.events.reduce((v,e)=>v+(e.parry ? e.i===1 ? .24 : -.24 : 0),0);
      return (r.over ? r.winner === 0 ? 4 : -4 : 0) + r.hp[0]/fighters[0].hpMax-r.hp[1]/fighters[1].hpMax+reply;
    }
    function play(m) {
      if (finished || !MOVES.includes(m) || m==='especial' && fighters[0].cd) return null;
      const chosen = forecast(m);
      let best = chosen, suggestion = m;
      for (const move of MOVES) {
        if (m===move || move==='especial' && fighters[0].cd) continue;
        const r = forecast(move);
        if (evaluate(r)>evaluate(best)) { best=r; suggestion=move; }
      }
      const gap = evaluate(best)-evaluate(chosen);
      if (!highlight || gap>highlight.gap) {
        const saved = {turn,previous,repeated,rank,fighters:copy(fighters),intent,move:m};
        const stat = suggestion==='defender' ? 'defensa' : suggestion==='especial' ?
          IB.SPECIES[fighters[0].especie].especial.stat : fighters[0].reply ? 'mente' : 'fuerza';
        const first = chosen.events.find(e=>e.t==='attack');
        const outcome = best.hp[0]-chosen.hp[0], hit = chosen.hp[1]-best.hp[1];
        const diff = outcome>0 ? 'conservaba '+outcome+' PS más' : hit>0 ? 'causaba '+hit+' más de daño' :
          suggestion==='defender' ? 'preparaba tu réplica' : 'evitaba la réplica rival';
        const detail = 'Turno '+turn+' · '+(gap>0 ?
          names[suggestion]+' en lugar de '+names[m].toLowerCase()+' '+diff+'.' :
          names[m]+' ante '+names[intent].toLowerCase()+'.');
        highlight = {gap,saved,stat:chosen.over && first?.i===1 && !chosen.hp[0] && m!=='defender' ? 'agilidad' : stat,detail};
      }
      const r = tacticalRound(fighters,[m,intent],turn);
      rounds++;
      finished = r.over;
      if (!finished) {
        repeated = m===previous;
        previous = m;
        intent = intention(fighters,++turn,previous,repeated,rank);
        fighters[1].readsBasic = m==='basico' && (repeated || rank===2 && !fighters[0].cd && intent!=='defender');
      }
      return {...r,hp:fighters.map(x=>x.hp)};
    }
    function report() {
      if (!highlight) return null;
      return {turns:rounds,hp:fighters.map(x=>x.hp),hpMax:fighters.map(x=>x.hpMax),
        detail:highlight.detail,stat:highlight.stat,checkpoint:highlight.saved};
    }
    return {fighters,get turn(){return turn;},get intent(){return intent;},forecast,play,report};
  }

  const Engine = { MOVES, combatant, typeMult, ai, resolveRound, duel, turnLimit };
  if (isNode) module.exports = Engine;
  else IB.Engine = Engine;
})();
