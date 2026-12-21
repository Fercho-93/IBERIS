// IBERIS — estado de la criatura, paso del tiempo y guardado
(function () {
  const SAVE_KEY = 'iberis_save_v1';
  const NEED_KEYS = ['hambre', 'energia', 'alegria', 'higiene', 'salud'];

  IB.load = () => {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
  };
  IB.save = (c) => localStorage.setItem(SAVE_KEY, JSON.stringify(c));
  IB.reset = () => localStorage.removeItem(SAVE_KEY);

  IB.newCreature = (especie, nombre) => ({
    v: 1,
    especie,
    nombre,
    nivel: 1,
    xp: 0,
    stats: { ...IB.SPECIES[especie].base },
    nec: { hambre: 80, energia: 90, alegria: 80, higiene: 90, salud: 100 },
    durmiendo: false,
    nacido: Date.now(),
    ultimo: Date.now(),
    victorias: 0,
    derrotas: 0,
  });

  IB.clampNeeds = (c) => NEED_KEYS.forEach((k) => (c.nec[k] = IB.clamp(c.nec[k])));

  // Avanza el tiempo: las necesidades bajan poco a poco (también con el juego cerrado, máx. 24 h).
  IB.tick = (c, now = Date.now()) => {
    const min = Math.min((now - c.ultimo) / 60000, 60 * 24);
    c.ultimo = now;
    if (min <= 0) return;
    const n = c.nec;
    if (c.durmiendo) {
      n.energia += 3 * min;
      n.hambre -= 0.4 * min;
      n.alegria -= 0.2 * min;
      n.higiene -= 0.2 * min;
      if (n.energia >= 100) c.durmiendo = false; // se despierta solo
    } else {
      n.hambre -= 0.8 * min;
      n.energia -= 0.5 * min;
      n.alegria -= 0.6 * min;
      n.higiene -= 0.4 * min;
    }
    const mal = (n.hambre < 15) + (n.higiene < 15) + (n.energia < 10);
    n.salud += mal ? -0.4 * mal * min : 0.15 * min;
    IB.clampNeeds(c);
  };

  IB.avgNeeds = (n) => (n.hambre + n.energia + n.alegria + n.higiene) / 4;

  IB.mood = (c) => {
    if (c.durmiendo) return 'dormido';
    const n = c.nec;
    if (n.salud < 30) return 'enfermo';
    const avg = IB.avgNeeds(n);
    const min = Math.min(n.hambre, n.energia, n.alegria, n.higiene);
    if (min < 20 || avg < 40) return 'triste';
    if (avg > 70) return 'feliz';
    return 'normal';
  };

  IB.moodText = (c, m) => {
    const n = c.nec;
    if (m === 'dormido') return 'Zzz…';
    if (m === 'enfermo') return 'No me encuentro bien…';
    if (n.hambre < 25) return '¡Tengo hambre!';
    if (n.energia < 20) return 'Estoy agotado…';
    if (n.higiene < 25) return 'Necesito un baño…';
    if (n.alegria < 25) return '¿Jugamos un rato?';
    if (m === 'feliz') return '¡Me siento genial!';
    return 'Todo bien por aquí.';
  };

  IB.stageOf = (nivel) => (nivel >= 10 ? 'adulto' : nivel >= 5 ? 'joven' : 'cria');
  IB.stage = (c) => IB.stageOf(c.nivel);
  IB.xpNext = (c) => 20 + c.nivel * 15;

  // Devuelve cuántos niveles se han subido. Cada nivel suma +1 a la estadística principal de la especie.
  IB.gainXP = (c, x) => {
    c.xp += x;
    let ups = 0;
    while (c.xp >= IB.xpNext(c)) {
      c.xp -= IB.xpNext(c);
      c.nivel++;
      ups++;
      c.stats[IB.SPECIES[c.especie].especial.stat]++;
    }
    return ups;
  };

  // Rival controlado por la máquina, de nivel parecido al tuyo.
  IB.rival = (nivel) => {
    const especie = IB.pick(Object.keys(IB.SPECIES));
    const sp = IB.SPECIES[especie];
    const lv = Math.max(1, nivel + IB.randInt(-1, 1));
    const stats = { ...sp.base };
    const keys = Object.keys(stats);
    for (let i = 0; i < (lv - 1) * 2; i++) stats[IB.pick(keys)]++;
    return { nombre: IB.pick(sp.rivales), especie, nivel: lv, stats };
  };

  // Código para compartir tu criatura con un amigo (combate asíncrono contra su "fantasma").
  IB.exportCode = (c) =>
    'IB1-' + btoa(unescape(encodeURIComponent(JSON.stringify({ n: c.nombre, e: c.especie, l: c.nivel, s: c.stats }))));

  IB.importCode = (code) => {
    const raw = String(code).trim().replace(/^IB1-/, '');
    const o = JSON.parse(decodeURIComponent(escape(atob(raw))));
    if (!IB.SPECIES[o.e]) throw new Error('especie');
    const lv = Math.round(Number(o.l));
    if (!(lv >= 1 && lv <= 100)) throw new Error('nivel');
    const stats = {};
    for (const k of Object.keys(IB.STAT_NAMES)) {
      const v = Math.round(Number(o.s && o.s[k]));
      if (!(v >= 1 && v <= 500)) throw new Error('stats');
      stats[k] = v;
    }
    return { nombre: String(o.n || 'Amigo').slice(0, 16), especie: o.e, nivel: lv, stats };
  };
})();
