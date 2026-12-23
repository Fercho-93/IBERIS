// IBERIS — Constelaciones. El búho recuerda un dibujo entero, en cualquier orden.
(function () {
  const rondas = [2, 3, 4, 5];
  const total = rondas.reduce((suma, n) => suma + n, 0);
  const x = i => 50 + 100 * (i % 3);
  const y = i => 50 + 100 * Math.floor(i / 3);

  // Une dos estrellas salvo si otra queda más cerca de ambas. Así el dibujo
  // depende solo de sus posiciones, también mientras se reconstruye.
  function trazo(puntos) {
    const distancia = (a, b) => Math.hypot(x(a) - x(b), y(a) - y(b));
    let d = '';
    for (const a of puntos) for (const b of puntos) {
      if (a >= b) continue;
      const largo = distancia(a, b);
      if (puntos.some(c => distancia(a, c) < largo && distancia(b, c) < largo)) continue;
      d += `M${x(a)} ${y(a)}L${x(b)} ${y(b)}`;
    }
    return d;
  }

  const estrella = 'M50 20Q54 44 77 50Q54 55 50 80Q46 55 23 50Q46 44 50 20Z';
  const marcas = {
    vacía: '<circle cx="50" cy="50" r="8" fill="#263550" stroke="#a9c1d5" stroke-width="2"/>',
    estrella: `<circle cx="50" cy="50" r="31" fill="#ffc969" opacity=".14"/>
      <path d="M32 32L50 40L68 32L60 50L68 68L50 60L32 68L40 50Z" fill="#e69f40"/>
      <path d="${estrella}" fill="#ffda74" stroke="#fff1bc" stroke-width="2"/>
      <path d="M50 34L54 46L65 50L54 54L50 66L46 54L35 50L46 46Z" fill="#fffdf0"/>`,
    faltaba: `<path d="${estrella}" fill="#263550" stroke="#ffe8ab" stroke-width="3"/>`,
    sobra: '<path d="M36 36L64 64M64 36L36 64" stroke="#ffab92" stroke-linecap="round" stroke-width="7"/>',
  };

  function cielo(i, marca, dibujo) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <rect width="100" height="100" fill="${['#252940', '#2c3c5a', '#405877'][Math.floor(i / 3)]}"/>
      <g fill="#e4ebf3" opacity=".7" transform="rotate(${i * 90} 50 50)">
        <circle cx="13" cy="43" r="1.2"/><circle cx="80" cy="16" r="1.6"/>
        <circle cx="87" cy="26" r=".9"/><circle cx="28" cy="80" r="1.4"/>
      </g>
      ${i === 0 ? '<path d="M25 10A12 12 0 1 0 34 29A14 14 0 0 1 25 10" fill="#fff0c8"/>' : ''}
      ${i >= 6 ? `<path d="M0 85Q25 71 50 86T100 85V100H0Z" fill="#30465b"/>
        <path d="M0 92L13 89H6L13 79H9L16 65L23 79H19L26 89H20Q60 99 100 83V100H0Z" fill="#192d3c"/>` : ''}
      ${i === 8 ? `<path d="M74 89Q70 83 73 77L72 68L78 72H84L90 68L89 77Q93 84 87 90Z" fill="#192d3c"/>
        <g fill="#ffce6b"><circle cx="77" cy="78" r="2"/><circle cx="85" cy="78" r="2"/></g>` : ''}
      <path transform="translate(${50 - x(i)} ${50 - y(i)})" d="${dibujo}" stroke="#f8d988" stroke-width="2.5" fill="none"/>
      ${marcas[marca]}
    </svg>`;
  }

  function play(box, finish) {
    box.innerHTML = `<h2>Constelaciones</h2><p class="mg-info"></p>
      <div class="reto-tablero" role="group" aria-label="Cielo de tres filas y tres columnas">
        ${'<button type="button" class="reto-casilla"></button>'.repeat(9)}
      </div>
      <p class="mg-status" role="status" aria-atomic="true"></p>
      <button type="button" class="btn big"></button>`;
    const casillas = [...box.querySelectorAll('.reto-casilla')];
    const info = box.querySelector('.mg-info'), estado = box.querySelector('.mg-status');
    const boton = box.querySelector('.btn');
    const limpiarTablero = IB.trainingGrid?.(casillas, 3);
    const marcasVisibles = [];
    let trazoVisible;
    let ronda = 0, aciertos = 0, fase, objetivo, elegidas, aciertosRonda;

    function pintar() {
      const jugando = fase === 'marcar', revisando = fase === 'revisar';
      const visibles = jugando ? elegidas : objetivo;
      const dibujo = trazo([...visibles].sort((a, b) => a - b));
      const completas = elegidas.length === objetivo.length;
      casillas.forEach((b, i) => {
        const elegida = elegidas.includes(i);
        let marca = visibles.includes(i) ? 'estrella' : 'vacía';
        if (revisando && elegida !== objetivo.includes(i)) marca = elegida ? 'sobra' : 'faltaba';
        if (dibujo !== trazoVisible || marcasVisibles[i] !== marca) {
          b.innerHTML = cielo(i, marca, dibujo);
          marcasVisibles[i] = marca;
        }
        const sitio = `Fila ${Math.floor(i / 3) + 1}, columna ${i % 3 + 1}`;
        b.setAttribute('aria-label', jugando ? sitio : `${sitio}, ${marca}`);
        b.setAttribute('aria-disabled', !jugando || (completas && !elegida));
        if (jugando) b.setAttribute('aria-pressed', elegida);
        else b.removeAttribute('aria-pressed');
      });
      trazoVisible = dibujo;
      boton.disabled = jugando && !completas;
      const avance = `Ronda ${ronda + 1}/${rondas.length} · `;
      if (jugando) {
        info.textContent = 'Márcalas en cualquier orden. Otro toque borra la marca.';
        estado.textContent = avance + `${elegidas.length} de ${objetivo.length} marcadas`;
        boton.textContent = 'Comprobar';
      } else if (revisando) {
        info.textContent = aciertosRonda === objetivo.length ? '¡Constelación completa! Has recordado todas las estrellas.'
          : 'Faltaban las estrellas vacías. Las cruces señalan los fallos.';
        estado.textContent = avance + `Aciertos ${aciertosRonda}/${objetivo.length}`;
        boton.textContent = ronda + 1 === rondas.length ? 'Ver resultado' : 'Siguiente ronda';
      } else {
        info.textContent = 'Fíjate en las estrellas doradas. Luego marca dónde estaban.';
        estado.textContent = avance + `Memoriza ${objetivo.length} estrellas`;
        boton.textContent = 'Ocultar estrellas';
      }
    }

    function preparar() {
      fase = 'mirar';
      const libres = [...casillas.keys()];
      objetivo = Array.from({ length: rondas[ronda] }, () => libres.splice(IB.randInt(0, libres.length - 1), 1)[0]);
      elegidas = [];
      pintar();
    }

    function cerrar() {
      fase = 'cerrado';
      limpiarTablero?.();
      boton.onpointerdown = boton.onclick = boton.onkeydown = null;
      casillas.forEach(b => { b.onpointerdown = b.onclick = b.onkeydown = null; });
    }

    casillas.forEach((b, i) => {
      b.onclick = () => {
        if (fase !== 'marcar') return;
        if (elegidas.includes(i)) elegidas.splice(elegidas.indexOf(i), 1);
        else if (elegidas.length < objetivo.length) elegidas.push(i);
        else return;
        IB.haptic?.('light');
        IB.audio?.play('tap', { pan: (i % 3 - 1) * .55, strength: .45, species: 'buho' });
        pintar();
      };
      b.onkeydown = e => {
        const salto = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
        if (!salto || fase === 'cerrado') return;
        e.preventDefault();
        casillas[(i + salto + 9) % 9].focus();
      };
      IB.trainingPress?.(b);
    });
    boton.onclick = () => {
      if (fase === 'mirar') {
        fase = 'marcar';
        pintar();
        casillas[0].focus({ preventScroll: true });
      } else if (fase === 'marcar' && elegidas.length === objetivo.length) {
        fase = 'revisar';
        aciertosRonda = elegidas.filter(i => objetivo.includes(i)).length;
        aciertos += aciertosRonda;
        IB.beep?.(aciertosRonda === objetivo.length ? 784 : 392, 180);
        pintar();
      } else if (fase === 'revisar') {
        if (++ronda < rondas.length) {
          preparar();
          casillas[0].focus({ preventScroll: true });
        } else {
          cerrar();
          finish(aciertos / total, `Recordaste ${aciertos} de ${total} estrellas.`);
        }
      }
    };
    IB.trainingPress?.(boton);
    preparar();
    return cerrar;
  }

  IB.retos = IB.retos || {};
  IB.retos.buho = {
    id: 'constelaciones', nombre: 'Constelaciones', icon: 'mente', stat: 'mente',
    desc: 'Recuerda dónde hay estrellas.', play,
  };
})();
