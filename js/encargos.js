// Encargos del valle. Una visita no tiene reloj ni coste y sólo deja un recuerdo al terminar.
(function () {
  const jobs = {
    lince: {
      title: 'Guía del monte',
      hint: 'Una cría se ha perdido. Aparta las dos zarzas hacia los lados o tócalas.',
      labels: ['Apartar la zarza izquierda', 'Apartar la zarza derecha'],
      keepsakes: ['Huellas del río', 'Huellas del pinar'],
      ending: ['¡Juntos en la orilla! Siguiendo tus huellas, la cría ha vuelto a casa.',
        '¡En casa! La cría ha cruzado el pinar junto a su guía.']
    },
    buho: {
      title: 'Correo del valle',
      hint: 'Lleva los dos extremos de la hoja sobre la carta o tócalos para doblarlos.',
      labels: ['Doblar el lado izquierdo', 'Doblar el lado derecho', 'Entregar en la casa del sol', 'Entregar en la casa de la luna'],
      keepsakes: ['Sol de papel', 'Luna de papel'],
      ending: ['En la casa del sol han dibujado un amanecer para ti.',
        'De la casa de la luna llega un dibujo del cielo de anoche.']
    },
    toro: {
      title: 'Jardín silvestre',
      hint: 'Hay un surco nuevo. Desliza el dedo por las semillas o toca cada una para sembrar.',
      labels: ['Sembrar amapolas', 'Sembrar margaritas', 'Sembrar malvas'],
      keepsakes: ['Amapolas', 'Margaritas', 'Malvas'],
      ending: ['¡Han brotado las amapolas!', '¡Se ha llenado de margaritas!', '¡Han florecido las malvas!']
    }
  };

  function book(c) {
    const saved = c.encargos;
    const valid = i => Number.isInteger(i) && i >= 0 && i < jobs[c.especie].keepsakes.length;
    const memories = Array.isArray(saved?.recuerdos) ? [...new Set(saved.recuerdos.filter(valid))] : [];
    return {
      veces: Number.isSafeInteger(saved?.veces) && saved.veces > 0 ? saved.veces : 0,
      recuerdos: memories,
      ultimo: memories.includes(saved?.ultimo) ? saved.ultimo : memories[0]
    };
  }

  // Los toques, arrastres y activaciones de teclado pasan por las mismas reglas.
  // El primer lado despejado decide la ruta. La primera semilla da color al jardín.
  IB.errandRound = c => {
    const owl = c.especie === 'buho', labels = jobs[c.especie].labels;
    const picked = [];
    let done = false;
    function accepts(i) {
      return !done && !c.durmiendo && Number.isInteger(i) && i >= 0 && i < labels.length &&
        !picked.includes(i) && (!owl || i < 2 || picked.length === 2);
    }
    function choose(i) {
      if (!accepts(i)) return false;
      picked.push(i);
      if (picked.length === (owl ? 3 : labels.length)) {
        const saved = book(c), keepsake = owl ? i - 2 : picked[0];
        if (!saved.recuerdos.includes(keepsake)) saved.recuerdos.push(keepsake);
        saved.ultimo = keepsake;
        saved.veces++;
        c.encargos = saved;
        done = true;
      }
      return true;
    }
    return { accepts, choose, picked, get done() { return done; } };
  };

  // Dibujos sobre el paisaje. Las mismas miniaturas se guardan en la libreta y el claro.
  const svg = content => `<svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  const colors = ['#e9694d', '#fff6dc', '#c19ade'];
  const flower = i => svg(`
    <path d="M47 95Q60 64 49 35" stroke="#486632" stroke-width="5"/>
    <path d="M51 83Q25 84 19 60Q47 59 51 83M51 71Q61 48 82 56Q72 74 51 71" fill="#849d42" stroke="#4f6225" stroke-width="2"/>
    ${[0,60,120,180,240,300].map(a=>`<ellipse cx="50" cy="21" rx="12" ry="17" transform="rotate(${a} 50 36)" fill="${colors[i]}" stroke="#80512c" stroke-width="1.7"/>`).join('')}
    <circle cx="50" cy="36" r="13" fill="#efa727" stroke="#875229" stroke-width="2.5"/><path d="M44 31l4-2" stroke="#fff5a8" stroke-width="4"/>`);
  const paw = i => svg(`<g transform="rotate(${i ? 16 : -16} 50 50)" fill="${i ? '#6d8043' : '#477996'}" stroke="#f8eaca" stroke-width="3">
    <path d="M23 70Q36 44 50 44T77 70Q85 92 65 88Q51 81 35 88Q15 92 23 70Z"/>
    <ellipse cx="15" cy="45" rx="10" ry="14"/><ellipse cx="37" cy="24" rx="10" ry="15"/>
    <ellipse cx="63" cy="24" rx="10" ry="15"/><ellipse cx="85" cy="45" rx="10" ry="14"/></g>`);
  const sky = i => i ? `<path d="M50 25A26 26 0 1 0 75 58Q47 59 50 25" fill="#fad36e" stroke="#794a32" stroke-width="3"/>
    <path d="M69 25l2 9 10 3-10 3-2 9-3-9-9-3 9-3Z" fill="#fff3cd"/>` :
    `<path d="M50 12V88M12 50H88M24 24L76 76M76 24L24 76" stroke="#bd5730" stroke-width="5"/>
    <circle cx="50" cy="50" r="23" fill="#fac24b" stroke="#bc592c" stroke-width="4"/>`;
  const drawing = i => svg(`<path d="M7 4h86v91H7z" fill="#fff2d6" stroke="#a67846" stroke-width="3"/>
    <path d="M15 12h70v74H15z" fill="${i ? '#414873' : '#99cfcf'}"/>${sky(i)}
    <path d="M15 75L38 66L61 80L85 65V86H15" fill="${i ? '#2b4452' : '#618656'}"/>`);
  const art = { toro: flower, lince: paw, buho: drawing };
  const branch = svg(`<path d="M-5 98Q50 54 88 9M24 73L25 16M52 50L94 55M51 47L48 7M7 85L64 88" stroke="#623c20" stroke-width="7"/>
    <g fill="#758845" stroke="#394a27" stroke-width="2">
      <path d="M18 57Q-1 48 1 21L11 29L15 25Q34 43 18 57M27 45Q28 4 58 3L52 16L60 17Q51 40 27 45M51 45Q69 4 98 6Q87 44 51 45"/>
      <path fill="#435f38" d="M45 55Q67 41 96 53L85 60L90 67Q59 80 45 55M2 91Q26 66 66 79L59 86L75 91Q33 104 2 91"/>
    </g><path d="M17 51L7 31M27 44L45 13M53 43L87 14M12 89L56 84M52 56L84 59" stroke="#b3bf63" stroke-width="2.3"/>
    <g stroke="#452b26" stroke-width="2" fill="#c14d3d"><circle cx="67" cy="57" r="8"/><circle cx="79" cy="61" r="7"/><circle cx="69" cy="69" r="8"/><circle cx="23" cy="27" r="7"/></g>
    <path d="M63 55l2-2M77 58h2M65 67l2-2M20 25l2-1" stroke="#ffac69" stroke-width="3"/>`);
  const house = i => svg(`<path d="M14 44L50 12L86 44V93H14Z" fill="#ffe2ae" stroke="#71432c" stroke-width="4"/>
    <path d="M5 46L50 7L95 46H84L50 21L16 46Z" fill="${i ? '#446070' : '#bd5534'}" stroke="#5b362a" stroke-width="4"/>
    <path d="M19 48H29M18 77h4M72 48h9M78 83h3" stroke="#cf9054" stroke-width="3"/>
    <path class="errand-light" d="M26 89V62A24 24 0 0 1 74 62V89Z" stroke="#643826" stroke-width="4"/>
    <g transform="translate(22 34) scale(.56)">${sky(i)}</g>`);
  const leaf = svg(`<path d="M95 76Q10 96 5 13Q85 3 95 76Z" fill="#a0b553" stroke="#445a30" stroke-width="4"/>
    <path d="M12 20Q61 8 89 70Z" fill="#bcc860"/>
    <path d="M91 74L16 21M53 47L48 26M71 60L36 57M43 40L23 38M73 61L69 43" stroke="#587337" stroke-width="3"/>`);
  const letter = svg(`<path d="M5 20H95V80H5Z" fill="#fff6d8" stroke="#84562d" stroke-width="3"/>
    <path d="M6 22L50 55L94 22M6 78L38 49M94 78L62 49" stroke="#c28b4d" stroke-width="3"/>
    <circle cx="50" cy="53" r="10" fill="#b94832" stroke="#8d3c25" stroke-width="3"/>`);
  const seed = i => svg(`<circle cx="50" cy="50" r="45" fill="#503421" fill-opacity=".72" stroke="#ffedbc" stroke-width="3" stroke-dasharray="6 7"/>
    <path d="M68 17Q85 70 50 79C25 86 13 47 68 17Z" fill="${colors[i]}" stroke="#67381b" stroke-width="4"/>
    <path d="M38 61Q41 52 54 42" stroke="#fff5cf" stroke-width="6"/>`);
  const arrow = svg('<path d="M64 24L36 50L64 76" stroke="#fffbe7" stroke-width="12"/>');

  IB.valleyChanges = (stage, c) => {
    const saved = book(c), type = c.especie, existing = stage.querySelector('.valley-keepsake');
    if (!saved.recuerdos.length) return existing?.remove();
    const key = type + saved.ultimo;
    if (existing?.dataset.key === key) return;
    const keepsake = existing || document.createElement('span');
    keepsake.className = 'valley-keepsake valley-' + type;
    keepsake.dataset.key = key;
    keepsake.setAttribute('aria-hidden', 'true');
    const picture = art[type](saved.ultimo);
    keepsake.innerHTML = type === 'buho' ? picture : picture.repeat(3);
    // Los recuerdos quedan detrás del animal cuando se acerca al borde del claro.
    if (!existing) stage.insertBefore(keepsake, stage.querySelector('#sprite-holder'));
  };

  IB.errand = (box, c, onDone, exit) => {
    const species = c.especie, job = jobs[species], owl = species === 'buho', bull = species === 'toro';
    const clock = IB.trainingClock(), controller = new AbortController(), { signal } = controller;
    const steps = owl ? [leaf, leaf, house(0), house(1)] : bull ? colors.map((_, i) => seed(i)) : [branch, branch];
    box.innerHTML = `<section class="errand errand-${species}" aria-label="Encargos del valle">
      <header><small>Encargos del valle</small><h2>${job.title}</h2></header>
      <div class="errand-scene" style="background-image:url(${IB.scene(species)})">
        ${bull ? '<div class="errand-soil"></div>' : ''}
        <canvas class="errand-companion" aria-hidden="true"></canvas>
        ${!bull && !owl ? '<canvas class="errand-cub" aria-hidden="true"></canvas>' : ''}
        ${owl ? '<div class="errand-letter">' + letter + '</div>' : ''}
        ${steps.map((picture, i) => `<button type="button" class="errand-step" data-step="${i}" aria-label="${job.labels[i]}">
          <span>${picture}</span>${!bull && i < 2 ? '<i>' + arrow + '</i>' : ''}</button>`).join('')}
        <div class="errand-prize" aria-hidden="true"></div>
      </div>
      <div class="errand-progress">
        <p role="status" aria-live="polite"></p>
        <div class="errand-end" hidden>
          <button type="button" class="btn errand-reset">Otra vez</button>
          <button type="button" class="btn big errand-exit">Volver al valle</button>
        </div>
      </div>
      <aside><small>Recuerdos</small><ul></ul></aside>
    </section>`;
    const $ = sel => box.querySelector(sel);
    const scene = $('.errand-scene'), canvas = $('.errand-companion'), cub = $('.errand-cub');
    const buttons = Array.from(scene.querySelectorAll('button')), status = $('.errand-progress p');
    const end = $('.errand-end'), prize = $('.errand-prize');
    let round, drag, start, finish, last, until, look = 0, queued = false;

    function album() {
      const { recuerdos } = book(c);
      $('.errand ul').innerHTML = job.keepsakes.map((name, i) => recuerdos.includes(i) ?
        `<li>${art[species](i)}${name}</li>` : `<li class="pending"><b aria-hidden="true">?</b>${name}</li>`).join('');
    }

    // Al quedar quieta la escena se detiene el dibujo. El reloj excluye el tiempo en segundo plano.
    function draw(now) {
      queued = false;
      const reduced = clock.reduced.matches, t = (now - start) / 1000;
      const dt = Math.min(.08, (now - last) / 1000), fps = IB.frameRate(round.done || !!drag);
      if (!reduced && dt && dt < 1 / fps - .001) return request();
      last = now;
      const progress = round.done ? reduced ? 1 : Math.min(1, (now - finish) / 1750) : 0;
      const trip = Math.sin(progress * Math.PI) ** 2;
      const side = round.done && c.encargos.ultimo === 0 ? -1 : 1;
      const back = progress < .5 ? 0 : 1 - trip;
      const intro = reduced ? 0 : Math.max(0, 1 - t / .95);
      const opts = { companion: c, species, t, dt, fps, reduced, mode: 'encargo', progress,
        x: round.done ? (owl ? side : 1) * trip : look, y: owl && round.done ? trip : -.38,
        joy: round.done ? .95 : 0, play: bull ? 0 : (progress * 2) % 1 };
      if (cub) {
        canvas.style.left = (24 + 40 * trip + 11 * back) + '%';
        cub.style.left = (83 - 13 * back) + '%';
        window.drawCompanion(cub, { ...opts, stage: 'cria', x: -.65, play: back, t: t + .63 });
      } else if (owl) {
        canvas.style.left = (50 + side * trip * 20) + '%';
        canvas.style.bottom = (29 + 10 * trip) + '%';
        scene.style.setProperty('--delivery', String(trip));
      } else {
        if (!round.done) opts.progress = 1 - intro;
        scene.style.setProperty('--furrow', String(round.done ? 1 : 1 - intro ** 2));
      }
      window.drawCompanion(canvas, opts);
      if (round.done && progress >= .62) scene.classList.add('delivered');
      if (!reduced && now < until) request();
    }
    function request() {
      if (!queued) {
        queued = true;
        clock.frame(draw);
      }
    }
    function wake() {
      until = clock.now() + 2400;
      request();
    }

    function refresh() {
      buttons.forEach((button, i) => {
        button.disabled = !round.accepts(i);
        button.classList.toggle('picked', round.picked.includes(i));
      });
      scene.classList.toggle('wrapped', owl && round.picked.length >= 2);
    }
    function play(choices) {
      if (!clock.active()) return;
      const keyboard = buttons.includes(document.activeElement);
      let advanced = false;
      for (const i of choices) if (round.choose(i)) advanced = true;
      if (!advanced) return;
      refresh();
      if (round.done) {
        finish = clock.now();
        onDone(); // Guardar antes del primer fotograma de la vuelta.
        const i = c.encargos.ultimo;
        prize.innerHTML = art[species](i).repeat(owl ? 1 : 3);
        scene.classList.add('finished');
        status.textContent = job.ending[i] + (bull ? ' La primera semilla elige el color del jardín.' : '');
        end.hidden = false;
        album();
        IB.haptic('success');
        IB.audio.play('care', { species });
        if (keyboard) $('.errand-exit').focus({ preventScroll: true });
      } else {
        const first = round.picked[0];
        status.textContent = bull ? (round.picked.length === 2 ? 'Queda una semilla.' : '¡Bien! Quedan dos semillas.') :
          owl ? (round.picked.length === 2 ? '¡Carta lista! Elige una ventana iluminada para entregarla.' :
            'Dobla el otro extremo para cerrar la carta.') :
          (first === 0 ? 'Vamos por el río. Aparta la otra zarza para abrir el paso.' :
            'Vamos por el pinar. Aparta la otra zarza para abrir el paso.');
        IB.haptic('light');
        IB.beep(460 + 95 * choices[0], 95);
        if (keyboard) buttons.find(button => !button.disabled)?.focus({ preventScroll: true });
      }
      wake();
    }

    // Ningún arrastre avanza hasta levantar el dedo. También aceptamos un
    // solo barrido rápido por las tres semillas, aunque falten eventos intermedios.
    function move(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { button, i, bounds, trail } = drag;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      look = Math.max(-1, Math.min(1, 2 * (e.clientX - bounds.left) / bounds.width - 1));
      drag.distance = Math.max(drag.distance, Math.hypot(dx, dy));
      if (bull) {
        const row = buttons[0].getBoundingClientRect();
        if (e.clientY >= row.top - 10 && e.clientY <= row.bottom + 10) {
          const order = e.clientX < drag.previous ? [2,1,0] : [0,1,2];
          for (const id of order) {
            const b = buttons[id], box = b.getBoundingClientRect();
            if (!b.disabled && Math.max(drag.previous, e.clientX) >= box.left && Math.min(drag.previous, e.clientX) <= box.right) {
              trail.add(id);
              b.classList.add('sown');
            }
          }
        }
        drag.previous = e.clientX;
      } else if (i < 2) {
        const direction = (i ? 1 : -1) * (owl ? -1 : 1);
        drag.offset = Math.max(0, Math.min(bounds.width * .19, dx * direction));
        button.style.setProperty('--shift', (drag.offset * direction) + 'px');
      }
      wake();
    }
    function cancel() {
      if (!drag) return;
      const { id, button } = drag;
      drag = null;
      look = 0;
      button.style.removeProperty('--shift');
      button.classList.remove('held');
      buttons.forEach(b => b.classList.remove('sown'));
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }
    scene.addEventListener('pointerdown', e => {
      const button = e.target.closest('.errand-step');
      if (!button || button.disabled || drag || !e.isPrimary || e.button !== 0 || !clock.active()) return;
      e.preventDefault();
      const i = Number(button.dataset.step);
      button.setPointerCapture(e.pointerId);
      button.classList.add('held');
      drag = { id: e.pointerId, button, i, x: e.clientX, y: e.clientY, bounds: scene.getBoundingClientRect(),
        previous: e.clientX, trail: new Set([i]), distance: 0, offset: 0 };
      move(e);
    }, { signal });
    scene.addEventListener('pointermove', move, { signal });
    scene.addEventListener('pointerup', e => {
      if (!drag || drag.id !== e.pointerId) return;
      move(e);
      const { distance, offset, trail, button } = drag;
      const rect = button.getBoundingClientRect();
      const inRow = e.clientY >= rect.top - 16 && e.clientY <= rect.bottom + 16;
      cancel();
      if (distance < 16 || (inRow && (bull || offset > 18))) play([...trail]);
    }, { signal });
    scene.addEventListener('click', e => {
      const button = e.target.closest('.errand-step');
      if (!e.detail && !e.pointerType && !drag && button) play([Number(button.dataset.step)]);
    }, { signal });
    for (const name of ['pointercancel','lostpointercapture']) {
      scene.addEventListener(name, e => { if (drag?.id === e.pointerId) cancel(); }, { signal });
    }
    for (const name of ['iberis:cancel-gesture','visibilitychange','iberis:pause']) {
      document.addEventListener(name, cancel, { signal });
    }
    window.addEventListener('resize', cancel, { signal });

    function reset() {
      round = IB.errandRound(c);
      start = last = clock.now();
      end.hidden = true;
      status.textContent = job.hint;
      scene.classList.remove('finished', 'delivered');
      prize.replaceChildren();
      refresh();
      album();
      wake();
      buttons[0].focus({ preventScroll: true });
    }
    $('.errand-reset').addEventListener('click', reset, { signal });
    $('.errand-exit').addEventListener('click', exit || (() => document.querySelector('#overlay-close').click()), { signal });
    reset();
    return () => {
      cancel();
      controller.abort();
      clock.stop();
    };
  };
})();
