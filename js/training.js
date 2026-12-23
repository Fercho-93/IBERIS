// IBERIS — minijuegos de entrenamiento.
// Cada juego recibe (box, finish) y llama a finish(puntuación 0..1, texto). Devuelve una función de limpieza.
(function () {
  IB.beep = (freq = 440, ms = 120) => IB.audio?.play('tap', { freq, ms });
  const isPaused = () => document.hidden || IB.paused;

  // El dedo decide al bajar. El clic posterior puede llegar incluso cuando
  // ya se muestra otra pregunta. Conservamos los clics del teclado y VoiceOver.
  IB.trainingPress = (button, action = button.onclick) => {
    const keydown = button.onkeydown;
    button.onpointerdown = e => {
      if (e.isPrimary === false || e.button !== 0 || button.disabled || isPaused()) return;
      e.preventDefault();
      action();
    };
    button.onclick = e => {
      if (e?.detail || e?.pointerType || button.disabled || isPaused()) return;
      action();
    };
    button.onkeydown = e => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return e.preventDefault();
      keydown?.(e);
    };
  };

  // Los botones cubren el dibujo entero. En los huecos de una cuadrícula
  // regular dividimos el espacio por la mitad, sin solapar dos destinos.
  IB.trainingGrid = (buttons, columns) => {
    const grid = buttons[0].parentElement;
    grid.onpointerdown = e => {
      if (e.target !== grid) return;
      const { left, top, width, height } = grid.getBoundingClientRect();
      const col = Math.floor((e.clientX - left) * columns / width);
      const row = Math.floor((e.clientY - top) * (buttons.length / columns) / height);
      if (col >= 0 && col < columns) buttons[row * columns + col]?.onpointerdown?.(e);
    };
    return () => { grid.onpointerdown = null; };
  };

  // El reloj solo cuenta tiempo visible. También se detienen los intervalos
  // entre rondas, los destellos de Memoria y las barras animadas por WebKit.
  IB.trainingClock = () => {
    const timers = new Set();
    let hiddenAt = isPaused() ? performance.now() : null, hiddenTime = 0, stopped = false;
    let nextFrame, raf, animation, lastDraw = -Infinity;
    const now = () => (hiddenAt ?? performance.now()) - hiddenTime;
    const active = () => !stopped && hiddenAt === null;
    function schedule(task) {
      task.id = setTimeout(() => {
        if (active() && timers.delete(task)) task.run();
      }, Math.max(0, Math.ceil(task.at - now())));
    }
    function later(run, ms) {
      const task = { run, at: now() + ms };
      timers.add(task);
      if (active()) schedule(task);
      return () => { clearTimeout(task.id); timers.delete(task); };
    }
    function draw() {
      if (!active() || !nextFrame) return;
      const t = now(), fps = IB.frameRate?.(true) ?? 60;
      if (t - lastDraw < 1000 / fps - 1) {
        raf = requestAnimationFrame(draw);
        return;
      }
      lastDraw = t;
      const run = nextFrame;
      nextFrame = null;
      run(t);
    }
    function frame(run) {
      nextFrame = run;
      if (active()) raf = requestAnimationFrame(draw);
    }
    function cancelFrame() {
      nextFrame = null;
      cancelAnimationFrame(raf);
    }
    function suspend() {
      if (hiddenAt !== null) return;
      hiddenAt = performance.now();
      for (const task of timers) clearTimeout(task.id);
      if (nextFrame) cancelAnimationFrame(raf);
      animation?.pause();
    }
    function visibility() {
      if (isPaused()) return suspend();
      if (hiddenAt === null) return;
      hiddenTime += performance.now() - hiddenAt;
      hiddenAt = null;
      for (const task of timers) schedule(task);
      if (nextFrame) frame(nextFrame);
      animation?.play();
    }
    const events = ['visibilitychange', 'iberis:pause', 'iberis:resume'];
    events.forEach(name => document.addEventListener(name, visibility));
    function stop() {
      stopped = true;
      events.forEach(name => document.removeEventListener(name, visibility));
      for (const task of timers) clearTimeout(task.id);
      timers.clear();
      if (nextFrame) cancelFrame();
      animation?.cancel();
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function countdown(bar, ms, end) {
      bar.style.transformOrigin = 'left';
      // Solo un vencimiento en JS. Con movimiento reducido, pasos discretos.
      animation = bar.animate({ transform: ['scaleX(1)', 'scaleX(0)'] }, {
        duration: ms, easing: reduced.matches ? `steps(${Math.ceil(ms / 1000)})` : 'linear', fill: 'forwards',
      });
      if (!active()) animation.pause();
      const cancel = later(end, ms);
      return () => {
        cancel();
        animation?.cancel();
        animation = null;
      };
    }
    return { now, active, later, frame, cancelFrame, countdown, reduced, stop };
  };

  // ---------- MEMORIA (mente): repetir la secuencia de colores ----------
  function memoria(box, finish) {
    const colors = ['#b5523b', '#5d7f45', '#d9a441', '#4f7a94'];
    const tones = [330, 392, 494, 587];
    box.innerHTML = `<h2>Memoria</h2><p class="mg-info">Observa la secuencia y repítela.</p>
      <div class="simon">${colors.map((c, i) => `<button class="pad" data-i="${i}" style="--c:${c}" aria-label="color ${i + 1}"></button>`).join('')}</div>
      <p class="mg-status" role="status"></p>`;
    const pads = [...box.querySelectorAll('.pad')];
    const status = box.querySelector('.mg-status');
    const clock = IB.trainingClock(), { later } = clock;
    const clearGrid = IB.trainingGrid(pads, 2);
    const lights = [];
    let seq = [IB.randInt(0, 3), IB.randInt(0, 3)], pos = 0, accepting = false;
    function flash(i, d = 380) {
      lights[i]?.();
      pads[i].classList.add('lit');
      IB.beep(tones[i], d - 60);
      lights[i] = later(() => pads[i].classList.remove('lit'), d);
    }
    function next() {
      seq.push(IB.randInt(0, 3)); pos = 0; accepting = false;
      status.textContent = `Secuencia de ${seq.length}… mira bien`;
      seq.forEach((v, k) => later(() => flash(v), 700 + k * 620));
      later(() => { accepting = true; status.textContent = '¡Tu turno!'; }, 700 + seq.length * 620);
    }
    pads.forEach((p) => {
      if (clock.reduced.matches) p.style.transform = p.style.transition = 'none';
      IB.trainingPress(p, () => press(+p.dataset.i));
    });
    function press(i) {
      if (!accepting) return;
      IB.haptic?.('light');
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
    }
    next();
    pads[0].focus({ preventScroll: true });
    return () => {
      accepting = false;
      clearGrid();
      clock.stop();
    };
  }

  // ---------- PRECISIÓN (agilidad): parar la aguja en la zona ----------
  function precision(box, finish) {
    box.innerHTML = `<h2>Precisión</h2><p class="mg-info">Para la aguja dentro de la zona verde. Cuanto más al centro, mejor.</p>
      <div class="pbar"><div class="zone"></div><div class="track" style="position:absolute;inset:0"><div class="needle" style="left:0"></div></div></div>
      <p class="mg-status">Intento 1 de 5</p><button class="btn big" id="p-stop">¡YA!</button>`;
    const zone = box.querySelector('.zone'), track = box.querySelector('.track'), status = box.querySelector('.mg-status');
    const clock = IB.trainingClock();
    let round = 0, total = 0, x = 0, dir = 1, speed, zl, zw, paused = false, last, lastInside;
    function setup() {
      zw = 22 - round * 3; zl = Math.random() * (100 - zw);
      speed = (55 + round * 14) * (clock.reduced.matches ? .7 : 1); // % por segundo
      zone.style.left = zl + '%'; zone.style.width = zw + '%';
      last = clock.now();
      lastInside = -Infinity;
      paused = false;
      clock.frame(loop);
    }
    function loop(t) {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      x += dir * speed * dt;
      if (x >= 100) { x = 100; dir = -1; }
      if (x <= 0) { x = 0; dir = 1; }
      if (x >= zl && x <= zl + zw) lastInside = t;
      track.style.transform = `translateX(${x}%)`;
      clock.frame(loop);
    }
    function stop() {
      if (paused || !clock.active()) return;
      paused = true;
      clock.cancelFrame();
      const c = zl + zw / 2;
      // Hasta 55 ms desde el último fotograma verde. Un toque tardío
      // solo vale el borde, nunca un centro perfecto.
      const late = (x < zl || x > zl + zw) && clock.now() - lastInside <= 55;
      if (late) {
        x = x < zl ? zl : zl + zw;
        track.style.transform = `translateX(${x}%)`;
      }
      const inside = x >= zl && x <= zl + zw;
      const acc = inside ? 1 - (Math.abs(x - c) / (zw / 2)) * 0.5 : 0;
      total += acc;
      IB.beep(inside ? 660 : 180, 150);
      if (inside) IB.haptic?.('light');
      status.textContent = inside ? (acc > 0.85 ? '¡Perfecto!' : '¡Dentro!') : 'Fuera…';
      round++;
      clock.later(() => {
        if (round >= 5) return finish(total / 5, `Precisión media: ${Math.round((total / 5) * 100)}%.`);
        status.textContent = `Intento ${round + 1} de 5`;
        setup();
      }, 750);
    }
    IB.trainingPress(box.querySelector('#p-stop'), stop);
    IB.trainingPress(box.querySelector('.pbar'), stop);
    setup();
    return clock.stop;
  }

  // ---------- LÓGICA (defensa): series y cálculo contrarreloj ----------
  function logica(box, finish) {
    box.innerHTML = `<h2>Lógica</h2><p class="mg-info">Resuelve todo lo que puedas en 30 segundos. Los fallos restan.</p>
      <div class="timer"><div class="fill"></div></div>
      <p class="question" aria-live="polite"></p><div class="options">${'<button type="button" class="btn opt"></button>'.repeat(3)}</div><p class="mg-status">0 aciertos</p>`;
    const q = box.querySelector('.question'), options = [...box.querySelectorAll('.opt')], status = box.querySelector('.mg-status');
    const clock = IB.trainingClock(), duration = 30000;
    const clearGrid = IB.trainingGrid(options, 3);
    let ok = 0, ko = 0, answer;
    const score = separator => `${ok} ${ok === 1 ? 'acierto' : 'aciertos'}${separator}${ko} ${ko === 1 ? 'fallo' : 'fallos'}`;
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
      const offsets = [-4, -3, -2, -1, 1, 2, 3, 4];
      const arr = [g.ans];
      while (arr.length < 3) arr.push(g.ans + offsets.splice(IB.randInt(0, offsets.length - 1), 1)[0]);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = IB.randInt(0, i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      q.textContent = g.txt;
      answer = g.ans;
      options.forEach((b, i) => { b.textContent = arr[i]; });
    }
    options.forEach(b => IB.trainingPress(b, () => {
      if (!clock.active() || clock.now() >= end) return;
      if (+b.textContent === answer) {
        ok++;
        IB.beep(660, 90);
      } else {
        ko++;
        IB.beep(180, 160);
        if (!clock.reduced.matches) q.classList.add('shake');
      }
      status.textContent = score(' · ');
      show();
    }));
    q.onanimationend = () => q.classList.remove('shake');
    show();
    options[0].focus({ preventScroll: true });
    const end = clock.now() + duration;
    clock.countdown(box.querySelector('.timer .fill'), duration, () => {
      finish(IB.clamp((ok - ko * 0.5) / 10, 0, 1), score(' y ') + '.');
    });
    return () => { clearGrid(); clock.stop(); };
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
    const GOAL = 50, DUR = 8000, clock = IB.trainingClock();
    const log = btn.querySelector('svg');
    let taps = 0, end, hit;
    const total = () => taps === 1 ? '1 golpe' : `${taps} golpes`;
    btn.focus({ preventScroll: true });
    IB.trainingPress(btn, () => {
      if (!clock.active()) return;
      if (taps === 0) {
        end = clock.now() + DUR;
        clock.countdown(tfill, DUR, () => {
          finish(Math.min(1, taps / GOAL), `${total()} en 8 segundos.`);
        });
      }
      if (clock.now() >= end) return;
      taps++;
      IB.haptic?.('light');
      status.textContent = total();
      // Solo se encoge el dibujo. El botón conserva su área entre golpes.
      if (!clock.reduced.matches) {
        if (hit) { hit.currentTime = 0; hit.play(); }
        else hit = log.animate({ transform: ['none', 'scale(.9) rotate(-4deg)', 'none'] }, 120);
      }
      if (taps % 5 === 0) IB.beep(200 + taps * 4, 60);
    });
    return () => { hit?.cancel(); clock.stop(); };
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
