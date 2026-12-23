// IBERIS — efectos locales. El ajuste pertenece al juego y se restaura con setEnabled.
(function () {
  const RATE = 24000, MAX_BUFFERS = 24, MAX_CHANNELS = 5, IDLE_MS = 6000;
  const buffers = new Map(), channels = [], next = new Map();
  let context, idle, resuming, enabled = false, awake = false;
  const visible = () => !document.hidden && !IB.paused;
  const limit = (v, min, max, fallback) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

  // Intervalo mínimo y notas en ms. Cada nota lleva inicio, duración, Hz, nivel,
  // subida inicial en Hz y cantidad de ruido filtrado (sólo en los contactos).
  const effects = {
    hit:  { gap: 55,  notes: [[0, 145, 118, .78, 195, .34], [0, 59, 356, .17, 88]] },
    step: { gap: 230, notes: [[0, 80, 155, .27, 105, .85]] },
    // Texturas cortas del contacto. Solo suenan al cambiar la acción.
    brush: { gap: 190, notes: [[0, 240, 142, .09, 80, 4], [53, 146, 215, .069, -65, 3]] },
    crust: { gap: 260, notes: [[0, 66, 229, .18, 220, 2], [36, 90, 184, .14, 167, 3], [105, 174, 136, .13, 74, 2]] },
    pulse: { gap: 400, notes: [[0, 175, 91, .55, 44], [166, 160, 78, .35, 36]] },
    settle: { gap: 950, notes: [[0, 726, 196, .36], [120, 690, 293.66, .22], [210, 690, 392, .15]] },
    pet:  { gap: 220, notes: [[0, 195, 392, .45], [72, 200, 494, .34]] },
    care: { gap: 140, notes: [[0, 220, 523, .54], [93, 248, 784, .38]] },
    win:  { gap: 400, notes: [[0, 225, 523, .51], [83, 226, 659, .45], [166, 242, 784, .4], [249, 259, 1047, .33]] },
    tap:  { gap: 35 },
  };
  // Reflexiones tempranas (retardo en ms, amplitud). El bosque devuelve una
  // cola más densa, la dehesa queda casi seca. No hay un convolutor en marcha.
  const rooms = {
    monte:  [[23, .046], [37, -.031], [61, .019], [83, .011], [119, -.006]],
    bosque: [[13, .052], [21, -.041], [29, .035], [43, .029], [58, -.022], [77, .016], [101, -.011], [137, .006]],
    dehesa: [[18, .029], [34, -.017], [63, .009]],
  };
  const frames = ms => Math.round(ms * RATE / 1000);

  function sample(kind, options) {
    const habitat = options.zone ?? IB.SPECIES?.[options.species]?.paisaje;
    const zone = Object.hasOwn(rooms, habitat) ? habitat : 'monte';
    const freq = kind === 'tap' ? limit(options.freq, 100, 1400, 440) : 0;
    const ms = kind === 'tap' ? limit(options.ms, 40, 360, 105) : 0;
    const key = [kind, zone, freq, ms].join('/');
    if (buffers.has(key)) return buffers.get(key);

    // Las notas de Memoria conservan su afinación y duración.
    const notes = kind === 'tap' ? [[0, ms, freq, .55]] : effects[kind].notes;
    const echoes = rooms[zone].map(([delay, level]) => [frames(delay), level]);
    const length = frames(Math.max(...notes.map(([at, duration]) => at + duration)));
    const buffer = context.createBuffer(1, length + echoes.at(-1)[0], RATE);
    const data = buffer.getChannelData(0);
    for (const [at, duration, hz, level, sweep = 0, noise = 0] of notes) {
      const start = frames(at), count = frames(duration), attack = frames(noise ? 2 : 6);
      let phase = 0, rustle = 0, seed = 1;
      for (let i = 0; i < count; i++) {
        const tail = 1 - i / count;
        const decay = tail * tail * tail;
        const envelope = Math.min(1, i / attack) * decay;
        phase += (hz + sweep * decay * decay) * (2 * Math.PI / RATE);
        if (noise) {
          // Ruido local y repetible, sin consumir el azar de los minijuegos.
          seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
          rustle += .32 * (seed / 2147483648 - rustle);
        }
        data[start + i] += level * envelope * (Math.sin(phase) + noise * rustle);
      }
    }
    // Recorrer de atrás hacia delante para reflejar sólo el sonido original.
    for (let i = length - 1; i > 0; i--) {
      const dry = (data[i] + data[i - 1]) * .5;
      for (let j = 0; j < echoes.length; j++) data[i + echoes[j][0]] += dry * echoes[j][1];
    }
    if (buffers.size === MAX_BUFFERS) buffers.delete(buffers.keys().next().value);
    buffers.set(key, buffer);
    return buffer;
  }

  // Sólo la fuente es de un uso. Reutilizar la ganancia y el paneo de cada canal.
  function channel() {
    const free = channels.find(c => !c.source);
    if (free || channels.length >= MAX_CHANNELS) return free;
    const gain = context.createGain(), pan = context.createStereoPanner?.();
    gain.connect(pan || context.destination);
    if (pan) pan.connect(context.destination);
    const c = { gain, pan, source: null };
    channels.push(c);
    return c;
  }

  function release(c, stop) {
    const source = c.source;
    if (!source) return;
    c.source = null;
    source.onended = null;
    if (stop) {
      try { source.stop(); } catch { /* fuente sin iniciar */ }
    }
    source.disconnect();
  }

  function suspend() {
    if (!context || context.state === 'closed') return;
    try { context.suspend().catch(() => {}); } catch { /* interrupción de iOS */ }
  }

  function sleep() {
    if (!awake) return;
    awake = false;
    resuming = null;
    clearTimeout(idle);
    next.clear();
    for (const c of channels) release(c, true);
    suspend();
  }

  function keepAlive() {
    clearTimeout(idle);
    idle = setTimeout(sleep, IDLE_MS);
  }

  function wake() {
    if (!enabled || !visible()) return;
    if (awake) return keepAlive();
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context || context.state === 'closed') {
        channels.length = 0;
        context = new Audio({ latencyHint: 'interactive' });
        context.onstatechange = () => {
          if (context.state === 'interrupted' || context.state === 'closed' ||
              (context.state === 'suspended' && !resuming)) sleep();
          if (!awake && context.state === 'running') suspend();
        };
      }
      awake = true;
      keepAlive();
      // Llamar dentro del gesto, también si se acaba de solicitar una suspensión.
      const request = resuming = context.resume();
      request.then(() => {
        if (resuming === request) resuming = null;
      }, () => {
        if (resuming === request) sleep();
      });
    } catch { sleep(); }
  }

  function play(kind, options) {
    if (!awake || !visible() || typeof kind !== 'string' || !Object.hasOwn(effects, kind)) return;
    options ??= {};
    const strength = limit(options.strength, 0, 1, .8);
    const now = context.currentTime * 1000;
    if (!strength || now < (next.get(kind) || 0)) return;
    let c;
    try {
      c = channel();
      if (!c) return;
      const source = c.source = context.createBufferSource();
      source.buffer = sample(kind, options);
      if (kind === 'hit' || kind === 'pet' || kind === 'step') {
        source.playbackRate.value = options.species === 'toro' ? .82 : options.species === 'buho' ? 1.14 : 1;
      }
      c.gain.gain.value = strength * .18;
      if (c.pan) c.pan.pan.value = limit(options.pan, -1, 1, 0) * .65;
      source.connect(c.gain);
      source.onended = () => release(c, false);
      source.start();
      next.set(kind, now + effects[kind].gap);
      // Los pasos automáticos no mantienen despierto el dispositivo.
      if (kind !== 'step') keepAlive();
    } catch { if (c) release(c, true); }
  }

  // Una preferencia guardada no basta para abrir el dispositivo de audio.
  let trustedClick = false;
  const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  for (const name of gestures) {
    document.addEventListener(name, e => {
      if (!e.isTrusted || e.repeat || (!context && name === 'pointerdown' && e.pointerType === 'touch')) return;
      // En WebKit sin userActivation el cambio de la casilla sigue al clic
      // en la misma tarea. El permiso de ese clic caduca al terminar la tarea.
      if (!enabled && name === 'click' && !window.navigator?.userActivation && !trustedClick) {
        trustedClick = true;
        setTimeout(() => { trustedClick = false; }, 0);
      }
      wake();
    }, { capture: true, passive: true });
  }
  // native.js agrupa las pausas de UIKit, pagehide y visibilitychange.
  document.addEventListener('iberis:pause', sleep);
  IB.audio = {
    play,
    enabled: () => enabled,
    setEnabled(value) {
      enabled = value === true;
      if (!enabled) sleep();
      else if (window.navigator?.userActivation?.isActive || trustedClick) wake();
    },
  };
})();
