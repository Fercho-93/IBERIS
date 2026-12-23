// IBERIS — minijuegos de entrenamiento.
// Cada juego recibe (box, finish, c) y llama a finish(puntuación 0..1, texto). Devuelve una función de limpieza.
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
  // entre rondas, las señales y las barras animadas por WebKit.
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

  // El reto propio abre la lista. Los cuatro juegos comunes permiten
  // entrenar cualquier atributo, también en especies sin reto asignado.
  IB.gamesFor = (especie) => {
    const reto = IB.retos?.[especie];
    const common = IB.disciplinas;
    return reto ? [reto, ...common] : common;
  };

  IB.train = (c, game, box, done, practice=false) => {
    let active = true;
    const stop = game.play(box, (score, detail) => {
      if (!active) return;
      active = false;
      score = Number.isFinite(score) ? IB.clamp(score, 0, 1) : 0;
      const points = Math.floor(score*100 + 1e-8);
      const previous = IB.circuit?.mark(c,game.id) ?? null;
      if (practice) return done({ practice, points, previous, detail });
      const trained = IB.circuit?.options(c) || [];
      if (game.id && (previous===null || points>previous)) {
        c.marcas = {...c.marcas,[game.id]:points};
      }
      const unlocked = !trained.includes(game.stat) && IB.circuit?.options(c).includes(game.stat);
      if (unlocked && !c.preparacion) c.preparacion=game.stat;
      const gain = points >= 90 ? 3 : points >= 60 ? 2 : points >= 30 ? 1 : 0;
      const xp = 5 + Math.round(score * 15);
      const before = c.stats[game.stat];
      IB.tick(c);
      c.stats[game.stat] += gain;
      c.nec.energia -= IB.trainingCost(c);
      c.nec.hambre -= 6;
      c.nec.alegria += score >= 0.5 ? 6 : -3;
      IB.clampNeeds(c);
      const ups = IB.gainXP(c, xp);
      done({ gain, xp, ups, before, detail, points, previous, unlocked });
    }, c);
    return () => {
      active = false;
      stop();
    };
  };
})();
