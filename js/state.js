// IBERIS — estado de la criatura, paso del tiempo y guardado
(function () {
  const SAVE_KEY = (IB.SAVE_KEY = 'iberis_save_v1');
  // Cuánto baja cada necesidad por minuto (despierto). También lo usan las notificaciones.
  IB.DECAY = { hambre: 0.8, energia: 0.5, alegria: 0.6, higiene: 0.4 };
  const NEED_KEYS = ['hambre', 'energia', 'alegria', 'higiene', 'salud'];

  let reset = false, fallback, known;
  function readLocal() {
    // null significa que se borró la partida. Si WebKit bloquea la lectura
    // no conocemos su contenido y sigue disponible la copia en memoria.
    try { return localStorage.getItem(SAVE_KEY); } catch { return undefined; }
  }
  function localSave() {
    const raw = readLocal();
    if (known === undefined) known = raw;
    return fallback ?? raw;
  }
  // Otra pestaña puede haber ganado experiencia o reiniciado el juego.
  // Comparar con la última copia de esta página antes de pisar sus cambios.
  IB.saveChanged = () => {
    if (reset || known === undefined) return false;
    const raw = readLocal();
    return raw !== undefined && raw !== known;
  };
  function parse(value) {
    try { return JSON.parse(value); } catch { return null; }
  }
  function persist(value) {
    try {
      localStorage.setItem(SAVE_KEY, value);
      known = value;
      fallback = null;
    } catch { fallback = value; }
  }
  IB.restoreSave = async () => {
    const raw = localSave();
    if (raw === 'null') return;
    const local = parse(raw);
    const value = await IB.storage.restore(SAVE_KEY);
    const backup = parse(value);
    // Con la cuota web agotada, la copia nativa puede ser más reciente.
    if (backup?.especie && !reset && !IB.saveChanged() &&
        (!local?.especie || backup.ultimo > local.ultimo)) persist(value);
  };
  IB.load = () => reset ? null : parse(localSave());
  IB.save = (c) => {
    if (!c || reset || IB.saveChanged()) return false;
    const v = JSON.stringify(c);
    // Completar la copia síncrona antes de que iOS suspenda la vista web.
    // Una cuota agotada no tiene que impedir la escritura en Preferences.
    if (v !== known || fallback) persist(v);
    IB.storage?.mirror(SAVE_KEY, v);
    return true;
  };
  IB.reset = async () => {
    if (IB.saveChanged()) return;
    // Ignorar el render periódico y pagehide hasta que la página se
    // recargue. La marca impide restaurar una copia pendiente de borrar.
    reset = true;
    fallback = null;
    IB.notify?.cancel();
    try {
      if (IB.native) localStorage.setItem(SAVE_KEY, 'null');
      else localStorage.removeItem(SAVE_KEY);
    } catch {
      // Si falla la escritura de la marca por falta de espacio, intentar
      // liberar al menos la partida local antes de esperar al puente.
      try { localStorage.removeItem(SAVE_KEY); } catch { /* almacenamiento no disponible */ }
    }
    const removed = await IB.storage?.remove(SAVE_KEY);
    // Otra vista puede haber adoptado mientras terminaba Preferences.remove.
    if (IB.native && removed && readLocal() === 'null') {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* almacenamiento no disponible */ }
    }
  };

  IB.newCreature = (especie, nombre) => IB.initCompanion({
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

  const SLEEP_DECAY = { hambre: 0.4, energia: -3, alegria: 0.2, higiene: 0.2 };
  const CRITICAL = { hambre: 15, higiene: 15, energia: 10 };

  // La salud cambia de ritmo al cruzar un umbral. Contar solo el tiempo
  // efectivo a cada lado evita penalizar todo el descanso al volver a la app.
  function advance(n, minutes, decay) {
    if (minutes <= 0) return;
    const ends = [minutes];
    for (const key in CRITICAL) {
      const crossing = (n[key] - CRITICAL[key]) / decay[key];
      if (crossing > 0 && crossing < minutes) ends.push(crossing);
    }
    let start = 0;
    for (const end of ends.sort((a, b) => a - b)) {
      const mid = (start + end) / 2;
      let low = 0;
      for (const key in CRITICAL) if (n[key] - decay[key] * mid < CRITICAL[key]) low++;
      n.salud = IB.clamp(n.salud + (low ? -0.4 * low : 0.15) * (end - start));
      start = end;
    }
    for (const key in decay) n[key] = IB.clamp(n[key] - decay[key] * minutes);
  }

  // Avanza el tiempo también con el juego cerrado, hasta 24 h.
  IB.tick = (c, now = Date.now()) => {
    let min = Math.min((now - c.ultimo) / 60000, 60 * 24);
    c.ultimo = now;
    if (min <= 0) return;
    const n = c.nec;
    if (c.durmiendo) {
      const wake = Math.max(0, (100 - n.energia) / -SLEEP_DECAY.energia);
      advance(n, Math.min(min, wake), SLEEP_DECAY);
      if (min < wake) return;
      c.durmiendo = false;
      min -= wake;
    }
    advance(n, min, IB.DECAY);
  };

  IB.avgNeeds = (n) => (n.hambre + n.energia + n.alegria + n.higiene) / 4;

  // Las caricias siempre tienen respuesta. La alegría sólo se recupera una vez por minuto.
  IB.pet = (c, now = Date.now()) => {
    if (c.durmiendo || (c.ultimaCaricia != null && now - c.ultimaCaricia < 60000)) return 0;
    const before = c.nec.alegria;
    c.nec.alegria = IB.clamp(c.nec.alegria + 2);
    c.ultimaCaricia = now;
    return Math.round(c.nec.alegria) - Math.round(before);
  };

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
    if (m === 'feliz' && c.ultimaCaricia == null) return '¡Tócame para acariciarme!';
    if (m === 'feliz') return IB.NATURES[c.caracter].line;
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
})();
