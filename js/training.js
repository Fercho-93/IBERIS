// IBERIS — minijuegos de entrenamiento.
// Cada juego recibe (box, finish) y llama a finish(puntuación 0..1, texto). Devuelve una función de limpieza.
(function () {
  let actx = null;
  IB.beep = (freq = 440, ms = 120) => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = 'triangle';
      g.gain.setValueAtTime(0.12, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000);
    } catch (e) { /* sin sonido */ }
  };

  // ---------- MEMORIA (mente): repetir la secuencia de colores ----------
  function memoria(box, finish) {
    const colors = ['#b5523b', '#5d7f45', '#d9a441', '#4f7a94'];
    const tones = [330, 392, 494, 587];
    box.innerHTML = `<h2>Memoria</h2><p class="mg-info">Observa la secuencia y repítela.</p>
      <div class="simon">${colors.map((c, i) => `<button class="pad" data-i="${i}" style="--c:${c}" aria-label="color ${i + 1}"></button>`).join('')}</div>
      <p class="mg-status"></p>`;
    const pads = [...box.querySelectorAll('.pad')];
    const status = box.querySelector('.mg-status');
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    let seq = [IB.randInt(0, 3), IB.randInt(0, 3)], pos = 0, accepting = false;
    const flash = (i, d = 380) => { pads[i].classList.add('lit'); IB.beep(tones[i], d - 60); later(() => pads[i].classList.remove('lit'), d); };
    function next() {
      seq.push(IB.randInt(0, 3)); pos = 0; accepting = false;
      status.textContent = `Secuencia de ${seq.length}… mira bien`;
      seq.forEach((v, k) => later(() => flash(v), 700 + k * 620));
      later(() => { accepting = true; status.textContent = '¡Tu turno!'; }, 700 + seq.length * 620);
    }
    pads.forEach((p) => (p.onclick = () => {
      if (!accepting) return;
      const i = +p.dataset.i;
      flash(i, 220);
      if (i !== seq[pos]) {
        accepting = false;
        const done = seq.length - 1;
        status.textContent = '¡Fallo!';
        later(() => finish(Math.min(1, done / 8), `Recordaste una secuencia de ${done}.`), 600);
        return;
      }
      pos++;
      if (pos === seq.length) {
        accepting = false;
        if (seq.length >= 9) later(() => finish(1, '¡Secuencia de 9 completada! Memoria prodigiosa.'), 500);
        else { status.textContent = '¡Bien!'; later(next, 700); }
      }
    }));
    next();
    return () => timers.forEach(clearTimeout);
  }

  // ---------- PRECISIÓN (agilidad): parar la aguja en la zona ----------
  function precision(box, finish) {
    box.innerHTML = `<h2>Precisión</h2><p class="mg-info">Para la aguja dentro de la zona verde. Cuanto más al centro, mejor.</p>
      <div class="pbar"><div class="zone"></div><div class="needle"></div></div>
      <p class="mg-status">Intento 1 de 5</p><button class="btn big" id="p-stop">¡YA!</button>`;
    const zone = box.querySelector('.zone'), needle = box.querySelector('.needle'), status = box.querySelector('.mg-status');
    let round = 0, total = 0, x = 0, dir = 1, speed = 1, zl = 0, zw = 20, paused = false, raf, last = performance.now();
    const timers = [];
    function setup() {
      zw = 22 - round * 3; zl = Math.random() * (100 - zw); speed = 55 + round * 14; // % por segundo
      zone.style.left = zl + '%'; zone.style.width = zw + '%';
    }
    function loop(t) {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!paused) {
        x += dir * speed * dt;
        if (x >= 100) { x = 100; dir = -1; }
        if (x <= 0) { x = 0; dir = 1; }
        needle.style.left = x + '%';
      }
      raf = requestAnimationFrame(loop);
    }
    box.querySelector('#p-stop').onclick = () => {
      if (paused) return;
      paused = true;
      const c = zl + zw / 2;
      const inside = x >= zl && x <= zl + zw;
      const acc = inside ? 1 - (Math.abs(x - c) / (zw / 2)) * 0.5 : 0;
      total += acc;
      IB.beep(inside ? 660 : 180, 150);
      status.textContent = inside ? (acc > 0.85 ? '¡Perfecto!' : '¡Dentro!') : 'Fuera…';
      round++;
      timers.push(setTimeout(() => {
        if (round >= 5) return finish(total / 5, `Precisión media: ${Math.round((total / 5) * 100)}%.`);
        status.textContent = `Intento ${round + 1} de 5`;
        setup(); paused = false;
      }, 750));
    };
    setup();
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
  }

  // ---------- LÓGICA (defensa): series y cálculo contrarreloj ----------
  function logica(box, finish) {
    box.innerHTML = `<h2>Lógica</h2><p class="mg-info">Resuelve todo lo que puedas en 30 segundos. Los fallos restan.</p>
      <div class="timer"><div class="fill"></div></div>
      <p class="question"></p><div class="options"></div><p class="mg-status">0 aciertos</p>`;
    const q = box.querySelector('.question'), opts = box.querySelector('.options'), status = box.querySelector('.mg-status'), tfill = box.querySelector('.timer .fill');
    let ok = 0, ko = 0, left = 30, over = false;
    function gen() {
      const t = IB.randInt(0, 2);
      if (t === 0) {
        const a = IB.randInt(1, 9), d = IB.randInt(2, 7);
        return { txt: `${a}, ${a + d}, ${a + 2 * d}, ?`, ans: a + 3 * d };
      }
      if (t === 1) {
        const a = IB.randInt(1, 4), r = IB.pick([2, 3]);
        return { txt: `${a}, ${a * r}, ${a * r * r}, ?`, ans: a * r * r * r };
      }
      const a = IB.randInt(2, 12), b = IB.randInt(2, 12), op = IB.pick(['+', '−', '×']);
      return { txt: `${a} ${op} ${b} = ?`, ans: op === '+' ? a + b : op === '−' ? a - b : a * b };
    }
    function show() {
      const g = gen();
      const set = new Set([g.ans]);
      while (set.size < 3) set.add(g.ans + IB.pick([-1, 1]) * IB.randInt(1, 4));
      const arr = [...set].sort(() => Math.random() - 0.5);
      q.textContent = g.txt;
      opts.innerHTML = arr.map((v) => `<button class="btn opt" data-v="${v}">${v}</button>`).join('');
      opts.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
        if (over) return;
        if (+b.dataset.v === g.ans) { ok++; IB.beep(660, 90); } else { ko++; IB.beep(180, 160); box.querySelector('.question').classList.add('shake'); setTimeout(() => q.classList.remove('shake'), 300); }
        status.textContent = `${ok} aciertos · ${ko} fallos`;
        show();
      }));
    }
    const iv = setInterval(() => {
      left--;
      tfill.style.width = (left / 30) * 100 + '%';
      if (left <= 0) {
        over = true; clearInterval(iv);
        finish(IB.clamp((ok - ko * 0.5) / 10, 0, 1), `${ok} aciertos y ${ko} fallos.`);
      }
    }, 1000);
    show();
    return () => clearInterval(iv);
  }

  // ---------- FUERZA: golpes rápidos al tronco ----------
  function fuerza(box, finish) {
    box.innerHTML = `<h2>Fuerza</h2><p class="mg-info">¡Golpea el tronco todo lo rápido que puedas durante 8 segundos!</p>
      <div class="timer"><div class="fill"></div></div>
      <button class="log-btn" aria-label="Golpear"><svg viewBox="0 0 200 130" stroke="#4a3526" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M38 24h122c18 0 30 18 30 41s-12 41-30 41H38z" fill="#8a6547"/><path d="M38 78c50 8 100 6 150-2-3 18-14 30-28 30H38z" fill="#6f4f37" stroke="none"/>
        <path d="M80 38c25-4 50 3 75-1M95 60c28 4 50-3 82 1M84 90c26 3 48-2 70 1" fill="none" stroke-width="2"/>
        <path d="M118 25c4-9 16-12 26-8 6 3 8 6 8 8z" fill="#74904f"/>
        <ellipse cx="38" cy="65" rx="27" ry="41" fill="#d8b384"/><ellipse cx="38" cy="65" rx="18" ry="28" fill="none" stroke-width="1.8"/><ellipse cx="38" cy="65" rx="9" ry="14" fill="none" stroke-width="1.8"/></svg></button><p class="mg-status">Toca el tronco para empezar</p>`;
    const btn = box.querySelector('.log-btn'), status = box.querySelector('.mg-status'), tfill = box.querySelector('.timer .fill');
    const GOAL = 50, DUR = 8000;
    let taps = 0, start = 0, raf, over = false;
    function loop() {
      const el = performance.now() - start;
      tfill.style.width = Math.max(0, 100 - (el / DUR) * 100) + '%';
      if (el >= DUR) {
        over = true;
        return finish(Math.min(1, taps / GOAL), `${taps} golpes en 8 segundos.`);
      }
      raf = requestAnimationFrame(loop);
    }
    btn.onpointerdown = (e) => {
      e.preventDefault();
      if (over) return;
      if (!start) { start = performance.now(); raf = requestAnimationFrame(loop); }
      taps++;
      IB.haptic('light');
      status.textContent = `${taps} golpes`;
      btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit');
      if (taps % 5 === 0) IB.beep(200 + taps * 4, 60);
    };
    return () => cancelAnimationFrame(raf);
  }

  IB.GAMES = [
    { id: 'memoria', nombre: 'Memoria', icon: 'memoria', stat: 'mente', desc: 'Repite secuencias de colores.', play: memoria },
    { id: 'precision', nombre: 'Precisión', icon: 'precision', stat: 'agilidad', desc: 'Para la aguja en el sitio justo.', play: precision },
    { id: 'logica', nombre: 'Lógica', icon: 'logica', stat: 'defensa', desc: 'Series y cálculo contrarreloj.', play: logica },
    { id: 'fuerza', nombre: 'Fuerza', icon: 'fuerza', stat: 'fuerza', desc: 'Golpea el tronco sin parar.', play: fuerza },
  ];

  // El reto propio abre la lista. Los cuatro juegos comunes permiten
  // entrenar cualquier atributo, también en especies sin reto asignado.
  IB.gamesFor = (especie) => {
    const reto = IB.retos?.[especie];
    return reto ? [reto, ...IB.GAMES] : IB.GAMES;
  };

  IB.train = (c, game, box, done) => {
    let active = true;
    const stop = game.play(box, (score, detail) => {
      if (!active) return;
      active = false;
      score = IB.clamp(score, 0, 1);
      const gain = score >= 0.9 ? 3 : score >= 0.6 ? 2 : score >= 0.3 ? 1 : 0;
      const xp = 5 + Math.round(score * 15);
      const before = c.stats[game.stat];
      IB.tick(c);
      c.stats[game.stat] += gain;
      c.nec.energia -= IB.trainingCost(c);
      c.nec.hambre -= 6;
      c.nec.alegria += score >= 0.5 ? 6 : -3;
      IB.clampNeeds(c);
      const ups = IB.gainXP(c, xp);
      done({ gain, xp, ups, before, detail });
    });
    return () => {
      active = false;
      stop();
    };
  };
})();
