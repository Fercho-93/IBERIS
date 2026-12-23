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

  function cielo(i, marca, dibujo, luna) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <rect width="100" height="100" fill="${['#252940', '#2c3c5a', '#405877'][Math.floor(i / 3)]}"/>
      <g fill="#e4ebf3" opacity=".7" transform="rotate(${i * 90} 50 50)">
        <circle cx="13" cy="43" r="1.2"/><circle cx="80" cy="16" r="1.6"/>
        <circle cx="87" cy="26" r=".9"/><circle cx="28" cy="80" r="1.4"/>
      </g>
      ${i === luna ? '<path d="M25 10A12 12 0 1 0 34 29A14 14 0 0 1 25 10" fill="#fff0c8"/>' : ''}
      ${i >= 6 ? `<path d="M0 85Q25 71 50 86T100 85V100H0Z" fill="#30465b"/>
        <path d="M0 92L13 89H6L13 79H9L16 65L23 79H19L26 89H20Q60 99 100 83V100H0Z" fill="#192d3c"/>` : ''}
      ${i === 8 ? `<path d="M74 89Q70 83 73 77L72 68L78 72H84L90 68L89 77Q93 84 87 90Z" fill="#192d3c"/>
        <g fill="#ffce6b"><circle cx="77" cy="78" r="2"/><circle cx="85" cy="78" r="2"/></g>` : ''}
      <path transform="translate(${50 - x(i)} ${50 - y(i)})" d="${dibujo}" stroke="#f8d988" stroke-width="2.5" fill="none"/>
      ${marcas[marca]}
    </svg>`;
  }

  // La luna y las estrellas viajan juntas. El dibujo cambia de orientación
  // pero conserva las distancias, incluso cuando una estrella queda en el eje.
  const vistas = [
    {nombre:'Cielo quieto', destino:i=>i, pista:'El cielo se quedará quieto al ocultarlas.'},
    {nombre:'Reflejo', destino:i=>i+2-2*(i%3), pista:'Intercambia izquierda y derecha como en un espejo.'},
    {nombre:'Cuarto de vuelta', destino:i=>3*(i%3)+2-Math.floor(i/3), pista:'Gira un cuarto a la derecha. Arriba pasa a la derecha.'},
    {nombre:'Media vuelta', destino:i=>8-i, pista:'Lleva cada punto al lado opuesto del centro.'}
  ];
  const tonos=[659,494,330];
  const alturas=['Fila alta','Fila media','Fila baja'];
  function nota(i) {
    IB.audio?.play('tap', { pan: (i%3-1)*.65, strength:.5, freq:tonos[Math.floor(i/3)], ms:240, species:'buho' });
  }

  function play(box, finish, c) {
    const mejor = Number(c?.marcas?.constelaciones) || 0;
    box.innerHTML = `<section class="especialidad astros">
      <header><span>Bosque · Mente${mejor ? ' · '+mejor+'%' : ''}</span><h2>Constelaciones</h2></header>
      <p class="mg-info"></p>
      <div class="prueba">
        <div class="reto-tablero" role="group" aria-label="Cielo de tres filas y tres columnas">
          ${'<button type="button" class="reto-casilla"></button>'.repeat(9)}
        </div>
      </div>
      <p class="mg-status" role="status" aria-atomic="true"></p>
      <div class="mandos-astro">
        <button type="button" data-eco>Oír el dibujo</button>
        <button type="button" class="btn big"></button>
      </div>
    </section>`;
    const casillas = [...box.querySelectorAll('.reto-casilla')];
    const info = box.querySelector('.mg-info'), estado = box.querySelector('.mg-status');
    const boton = box.querySelector('.btn'), eco=box.querySelector('[data-eco]');
    const limpiarTablero = IB.trainingGrid?.(casillas, 3);
    const reloj=IB.trainingClock?.();
    const marcasVisibles = [];
    let trazoVisible, lunaVisible;
    let ronda = 0, aciertos = 0, fase, origen, objetivo, elegidas, aciertosRonda;
    let silencio;

    // Durante el recuerdo solo se oye la altura y se ilumina la fila. El
    // jugador todavía tiene que deducir la columna de cada estrella.
    function silenciar() {
      silencio?.();
      silencio=null;
      for(const b of casillas) b.removeAttribute('data-sonando');
      if(eco) eco.disabled=false;
    }
    function cantar() {
      if(!reloj?.active() || silencio || fase==='cerrado' || fase==='revisar') return;
      const muestra=fase==='mirar', notas=muestra ? origen : objetivo;
      let indice=0;
      eco.disabled=true;
      function pulso() {
        if(fase==='cerrado') return;
        for(const b of casillas) b.removeAttribute('data-sonando');
        if(indice===notas.length) {
          silenciar();
          pintar();
          return;
        }
        const i=notas[indice++], fila=Math.floor(i/3);
        casillas.forEach((b,j)=>{
          if(muestra ? i===j : fila===Math.floor(j/3)) b.setAttribute('data-sonando','');
        });
        estado.textContent=`Eco ${indice}/${notas.length} · ${alturas[fila]}`;
        nota(i);
        silencio=reloj.later(pulso,indice%2===0 ? 740 : 490);
      }
      pulso();
    }

    function pintar() {
      const jugando = fase === 'marcar', revisando = fase === 'revisar';
      const vista = vistas[ronda];
      const visibles = jugando ? elegidas : revisando ? objetivo : origen;
      const luna = fase==='mirar' ? 0 : vista.destino(0);
      const dibujo = trazo([...visibles].sort((a, b) => a - b));
      const completas = elegidas.length === objetivo.length;
      casillas.forEach((b, i) => {
        const elegida = elegidas.includes(i);
        let marca = visibles.includes(i) ? 'estrella' : 'vacía';
        if (revisando && elegida !== objetivo.includes(i)) marca = elegida ? 'sobra' : 'faltaba';
        if (dibujo !== trazoVisible || marcasVisibles[i] !== marca || luna!==lunaVisible) {
          b.innerHTML = cielo(i, marca, dibujo, luna);
          marcasVisibles[i] = marca;
        }
        const sitio = `Fila ${Math.floor(i / 3) + 1}, columna ${i % 3 + 1}`;
        b.setAttribute('aria-label', jugando ? sitio : `${sitio}, ${marca}`);
        if(i===luna) b.setAttribute('aria-description','Luna de referencia');
        else b.removeAttribute('aria-description');
        b.setAttribute('aria-disabled', !jugando || (completas && !elegida));
        if (jugando) b.setAttribute('aria-pressed', elegida);
        else b.removeAttribute('aria-pressed');
      });
      trazoVisible = dibujo;
      lunaVisible = luna;
      boton.disabled = jugando && !completas;
      if(eco) {
        eco.hidden=revisando;
        eco.textContent=jugando?'Eco de filas':'Oír el dibujo';
      }
      const avance = `${ronda + 1}/4 · ${vista.nombre} · `;
      if (jugando) {
        info.textContent = ronda ? vista.pista+' Guíate por la luna.' : 'Marca las estrellas. Toca otra vez para corregir. El eco te recuerda las filas.';
        estado.textContent = avance + `${elegidas.length}/${objetivo.length} marcadas`;
        boton.textContent = 'Comprobar';
      } else if (revisando) {
        info.textContent = aciertosRonda === objetivo.length ? 'Las estrellas encajan. El dibujo vuelve a brillar.'
          : 'Faltaban las estrellas vacías. Las cruces señalan los fallos.';
        estado.textContent = avance + `Aciertos ${aciertosRonda}/${objetivo.length}`;
        boton.textContent = ronda + 1 === rondas.length ? 'Ver resultado' : 'Siguiente cielo';
      } else {
        info.textContent = 'Recuerda las estrellas. '+vista.pista;
        estado.textContent = avance + `${objetivo.length} estrellas`;
        boton.textContent = ['Ocultar estrellas','Reflejar el cielo','Girar a la derecha','Girar el cielo'][ronda];
      }
    }

    function preparar() {
      fase = 'mirar';
      const libres = [...casillas.keys()];
      origen = Array.from({ length: rondas[ronda] }, () => libres.splice(IB.randInt(0, libres.length - 1), 1)[0]);
      const transformar=vistas[ronda].destino;
      // Una forma con simetría perfecta ocultaría la regla que se está aprendiendo.
      if (ronda && origen.every(i=>origen.includes(transformar(i)))) {
        const j=libres.find(i=>i!==transformar(i));
        if (j!=null) origen[0]=j;
        else origen[0]=libres[0];
      }
      objetivo = origen.map(transformar);
      elegidas = [];
      pintar();
    }

    function cerrar() {
      fase = 'cerrado';
      silenciar();
      reloj?.stop();
      limpiarTablero?.();
      if(eco) eco.onpointerdown=eco.onclick=eco.onkeydown=null;
      boton.onpointerdown = boton.onclick = boton.onkeydown = null;
      casillas.forEach(b => { b.onpointerdown = b.onclick = b.onkeydown = null; });
    }

    casillas.forEach((b, i) => {
      b.onclick = () => {
        if (fase !== 'marcar') return;
        if (elegidas.includes(i)) elegidas.splice(elegidas.indexOf(i), 1);
        else if (elegidas.length < objetivo.length) elegidas.push(i);
        else return;
        silenciar();
        IB.haptic?.('light');
        nota(i);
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
      if(fase==='cerrado' || boton.disabled) return;
      silenciar();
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
    if(eco) { eco.onclick=cantar; IB.trainingPress?.(eco); }
    IB.trainingPress?.(boton);
    preparar();
    return cerrar;
  }

  IB.retos = IB.retos || {};
  IB.retos.buho = {
    id: 'constelaciones', nombre: 'Constelaciones', icon: 'mente', stat: 'mente',
    desc: 'Reconstruye el cielo tras cada giro.', play,
  };
})();
