// IBERIS — Rastro fugaz, entrenamiento de agilidad del lince ibérico.
(function () {
  // Almohadilla con tres lóbulos en la base y cuatro dedos sin uñas.
  const lince = {
    nombre: 'Huella de lince',
    dibujo: `<g fill="#593a29" stroke="#432d23" stroke-width="2">
      <ellipse cx="22" cy="44" rx="8" ry="12" transform="rotate(-27 22 44)"/>
      <ellipse cx="39" cy="29" rx="8.5" ry="13" transform="rotate(-12 39 29)"/>
      <ellipse cx="60" cy="27" rx="8.5" ry="13" transform="rotate(12 60 27)"/>
      <ellipse cx="78" cy="42" rx="8" ry="12" transform="rotate(26 78 42)"/>
      <path d="M27 67Q31 61 38 53Q43 46 50 49Q57 45 63 53L73 65C81 79 70 86 60 81
        Q50 88 40 81C29 86 20 78 27 67Z"/>
    </g>
    <path d="M17 43q3 8 7 8M35 30q1 7 5 7M56 31q2 6 6 2M74 47q4 4 9-6M31 70q-4 10 9 6q10 6 20 0q8 4 10-3"
      stroke="#956641" stroke-width="3" fill="none"/>`
  };
  const hoja = {
    nombre: 'Hoja de roble',
    dibujo: `<path d="M36 75Q16 65 29 59Q8 38 31 44Q21 20 42 32Q52 4 60 27Q81 12 70 40
      Q90 33 73 56Q85 69 60 69Q51 82 36 75Z" fill="#d89a43" stroke="#905832" stroke-width="2.6"/>
      <path d="M36 75Q50 56 56 28Q63 43 58 53L71 46L57 62L69 61Q60 69 52 68L46 75Z" fill="#b86b32"/>
      <path d="M26 86Q48 62 56 29M37 74L32 62M44 62L30 49M50 50L43 38M43 64L62 60M50 51L66 41"
        fill="none" stroke="#77482a" stroke-width="2.8"/>`
  };
  const rama = {
    nombre: 'Rama de olivo',
    dibujo: `<g fill="#769152" stroke="#485e37" stroke-width="2.5">
      <path d="M38 66Q8 52 20 20Q44 35 38 66Z"/>
      <path d="M44 57Q41 23 73 12Q71 46 44 57Z" fill="#5c7840"/>
      <path d="M39 66Q57 44 87 52Q64 79 39 66Z" fill="#97a65d"/>
    </g>
    <path d="M24 86Q45 57 59 32M37 67Q34 51 24 31M37 68Q49 61 73 56"
      stroke="#4d532f" stroke-width="3" fill="none"/>
    <path d="M22 30L23 43M49 42Q53 28 64 22M54 57L68 53" stroke="#cdd28b" stroke-width="2.5" fill="none"/>`
  };
  const bellota = {
    nombre: 'Bellota',
    dibujo: `<g stroke="#69432b" stroke-width="2.8">
      <path d="M31 41Q26 73 49 84Q70 79 69 41Z" fill="#bf773c"/>
      <path d="M50 33Q46 20 60 14" stroke-width="5" fill="none"/>
      <path d="M27 44Q26 23 50 25Q73 25 73 44Q52 55 27 44Z" fill="#896542"/>
    </g>
    <path d="M38 54Q37 66 44 73" fill="none" stroke="#f1bc64" stroke-width="5"/>
    <path d="M34 38l4 4 4-4m3 2 4 4 4-4m3-2 4 4 4-4M40 32l4 3 4-3m3 0 4 3 4-3"
      stroke="#c39960" stroke-width="2.5" fill="none"/>`
  };
  const ave = {
    nombre: 'Huella de ave',
    dibujo: `<path d="M44 58L14 29Q27 29 45 48L49 12Q56 24 54 48L83 27Q78 42 55 58
      L49 86Q43 80 46 65Z" fill="#694832" stroke="#513827" stroke-width="2"/>
      <path d="M30 41L49 58L68 42M50 51V32" fill="none" stroke="#996943" stroke-width="3"/>`
  };
  const corzo = {
    nombre: 'Huella de corzo',
    dibujo: `<path d="M44 18C18 40 19 70 38 68Q51 68 44 18ZM56 18C82 40 81 70 62 68Q49 68 56 18Z"
        fill="#61422f" stroke="#493124" stroke-width="2.5"/>
      <path d="M30 54Q30 64 38 62M61 62Q69 66 70 53" stroke="#986842" stroke-width="3" fill="none"/>
      <path d="M24 72Q20 82 34 83L31 75ZM76 72Q80 82 66 83L69 75Z" fill="#694832"/>`
  };

  const tandas = [
    { ms: 2600, monte: [hoja, rama, bellota, hoja, rama, bellota, hoja, rama] },
    { ms: 1800, monte: [hoja, rama, bellota, hoja, rama, bellota, ave, ave] },
    { ms: 1250, monte: [hoja, rama, bellota, hoja, ave, ave, corzo, corzo] },
  ];
  const porTanda = 4, total = tandas.length * porTanda;

  function ilustrar(marca, giro) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">
      <path fill="#d8b27b" opacity=".22" d="M10 61Q2 33 31 18T83 27Q103 57 77 78T21 81Z"/>
      <path d="M12 32l4-3m61 48l6-3M20 74h2m57-52h2M62 88h1" fill="none" stroke="#c7a676" stroke-width="3"/>
      <g transform="rotate(${giro} 50 50)">${marca.dibujo}</g>
    </svg>`;
  }

  const direccion = (de, a) => Math.round(Math.atan2(a%3 - de%3, Math.floor(de/3)-Math.floor(a/3)) * 4 / Math.PI);
  const rumbos = ['arriba', 'arriba a la derecha', 'derecha', 'abajo a la derecha', 'abajo',
    'abajo a la izquierda', 'izquierda', 'arriba a la izquierda'];
  // El tramo nunca atraviesa una tercera marca. Los rastros que se cruzan
  // nacen al lado del anterior y la punta de la brújula resuelve la bifurcación.
  function vecinos(i) {
    return Array.from({length:9},(_,j)=>j).filter(j=>j!==i && Math.abs(i%3-j%3)<=1 &&
      Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1);
  }
  function origen(angulo) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle r="39" cx="50" cy="50" fill="#163a34" stroke="#8c693a" stroke-width="2"/>
      <circle r="33" cx="50" cy="50" fill="none" stroke="#a59975" stroke-width="4" stroke-dasharray="2 11"/>
      <g transform="rotate(${angulo} 50 50)">
        <path d="M50 10 66 64 50 53 34 64Z" fill="#ffda91" stroke="#fff1d2" stroke-width="1.5"/>
        <path d="M50 54 62 62 50 86 38 62Z" fill="#9ab49b"/>
      </g></svg>`;
  }

  function play(box, finish, c) {
    const mejor = Number(c?.marcas?.rastro) || 0;
    box.innerHTML = `<section class="especialidad rastreo">
      <header><span>Monte · Agilidad${mejor ? ' · '+mejor+'%' : ''}</span><h2>Rastro fugaz</h2>
        <div data-brujula aria-hidden="true"></div></header>
      <p class="mg-info">Busca huellas de cuatro dedos. Tócalas una a una o enlázalas sin levantar el dedo.</p>
      <div class="prueba">
        <div class="timer" aria-hidden="true"><div class="fill" style="transform-origin:left"></div></div>
        <div class="reto-tablero" role="group" aria-label="Rastros del monte">
          ${'<button type="button" class="reto-casilla"></button>'.repeat(9)}
        </div>
      </div>
      <p class="mg-status" role="status" aria-atomic="true">Busca la pisada del centro</p>
      <button type="button" class="sin-reloj"></button>
    </section>`;
    const casillas = [...box.querySelectorAll('.reto-casilla')];
    const tablero=casillas[0].parentElement, modo=box.querySelector('.sin-reloj');
    const info=box.querySelector('.mg-info'), rumbo=box.querySelector('[data-brujula]');
    const estado = box.querySelector('.mg-status'), barra = box.querySelector('.timer .fill');
    const relojJuego = IB.trainingClock?.();
    const ahora = relojJuego?.now ?? (() => performance.now());
    const limpiarTablero = IB.trainingGrid?.(casillas, 3);
    let objetivo = 4, inicio, intento = 0, aciertos = 0, fase = 'ensayo';
    let limite, duracion, frame, pausa, detenerBarra, puntero;
    let libre = !!relojJuego?.reduced.matches, serie = 0, mejorSerie = 0;
    let bifurcacion, previo;

    function dibujar(tanda) {
      const monte = tandas[tanda].monte.slice(inicio == null ? 0 : 1 + tanda);
      const ensayo = fase==='ensayo';
      const pasos = ensayo ? [] : vecinos(inicio);
      const extras = pasos.filter(i=>i!==objetivo);
      const cruces = [];
      while(cruces.length<tanda) cruces.push(extras.splice(IB.randInt(0, extras.length - 1), 1)[0]);
      const giros = ensayo ? 0 : direccion(inicio, objetivo);
      bifurcacion = rumbos[(giros+8)%8];
      // Si el jugador mantiene el dedo sobre el rastro tapa la aguja del
      // tablero. La segunda brújula queda siempre visible sobre el dedo.
      if (rumbo && !ensayo) rumbo.innerHTML=origen(giros*45);
      casillas.forEach((boton, i) => {
        if (i===inicio) {
          boton.innerHTML = origen(giros * 45);
          boton.setAttribute('aria-label','Brújula hacia '+bifurcacion);
        } else {
          const marca = i===objetivo || cruces.includes(i) ? lince : monte.splice(IB.randInt(0, monte.length - 1), 1)[0];
          const giro = marca===lince && !ensayo ? 45*direccion(inicio,i) : IB.randInt(-25,25);
          boton.innerHTML = ilustrar(marca, giro);
          boton.setAttribute('aria-label',marca.nombre);
        }
        boton.setAttribute('aria-description',`Fila ${Math.floor(i/3)+1}, columna ${i%3+1}`);
        boton.setAttribute('aria-disabled', 'false');
      });
    }

    function reloj() {
      if (fase !== 'busca' || libre) return;
      const queda = limite - ahora();
      if (queda <= 0) return elegir(-1);
      barra.style.transform = `scaleX(${queda / duracion})`;
      frame = requestAnimationFrame(reloj);
    }
    function parar() {
      if (relojJuego) detenerBarra?.();
      else cancelAnimationFrame(frame);
      detenerBarra=undefined;
      barra.style.transform='scaleX(1)';
    }
    function contar(){
      limite = libre ? Infinity : ahora() + duracion;
      if(libre) return;
      if (relojJuego) detenerBarra = relojJuego.countdown(barra, duracion, () => elegir(-1));
      else reloj();
    }
    function actualizarModo(){
      if(!modo) return;
      modo.textContent=libre?'Activar reloj':'Sin reloj';
      modo.setAttribute('aria-pressed',String(libre));
      barra.style.opacity=libre?'0':'1';
    }
    if (modo) {
      modo.onclick=()=>{
        if(fase==='fin') return;
        libre=!libre;
        actualizarModo();
        if (fase==='busca') { parar(); contar(); }
      };
      IB.trainingPress?.(modo);
      actualizarModo();
    }
    function siguiente() {
      if (fase !== 'pausa') return;
      if (intento === total) {
        limpiar();
        return finish(aciertos / total, `Seguiste ${aciertos} de ${total} huellas. Mejor cadena de ${mejorSerie}.`);
      }
      const tanda = Math.floor(intento / porTanda);
      const opciones = vecinos(objetivo).filter(i=>i!==inicio);
      inicio = objetivo;
      objetivo = opciones[IB.randInt(0,opciones.length-1)];
      dibujar(tanda);
      if (info) info.textContent = [
        'Sigue la pisada vecina. La aguja señala el rumbo.',
        'Se cruzan dos linces. Sigue solo la huella que señala la aguja.',
        'Tres rastros. Anticipa cada cambio de rumbo desde la brújula.'
      ][tanda];
      estado.textContent = `Tanda ${tanda + 1}/${tandas.length} · Huella ${intento % porTanda + 1}/${porTanda}` +
        (libre ? ' · Sin reloj' : '');
      duracion = tandas[tanda].ms;
      fase = 'busca';
      contar();
    }

    function marcar(i, bien) {
      if (!bien) {
        casillas[objetivo].querySelector('svg').insertAdjacentHTML('beforeend',
          '<circle cx="50" cy="50" r="46" stroke="#165847" stroke-width="5" fill="none"/>');
      }
      if (i < 0) return;
      const senal = bien ? 'M73 80l5 5 10-11' : 'M75 75l10 10m0-10L75 85';
      casillas[i].querySelector('svg').insertAdjacentHTML('beforeend', `
        <circle cx="80" cy="80" r="15" fill="${bien ? '#165847' : '#a8472f'}" stroke="#fff9e9" stroke-width="3"/>
        <path d="${senal}" fill="none" stroke="#fff9e9" stroke-width="4"/>`);
    }

    function elegir(i) {
      const ensayo = fase === 'ensayo';
      if ((!ensayo && fase !== 'busca') || i===inicio) return;
      if (ensayo && i !== objetivo) {
        estado.textContent = 'Busca la huella del centro';
        return;
      }
      fase = 'pausa';
      parar();
      casillas.forEach(boton => boton.setAttribute('aria-disabled', 'true'));
      if (!ensayo && ahora() >= limite) i = -1;
      const bien = i === objetivo;
      if (!ensayo) {
        intento++;
        if (bien) aciertos++;
        serie = bien ? serie+1 : 0;
        mejorSerie = Math.max(serie, mejorSerie);
      }
      const mensaje = bien ? 'Serie '+serie : i < 0 ? 'Se borró' : 'Rumbo '+bifurcacion;
      estado.textContent = ensayo ? 'Sigue el rastro' : `${mensaje} · ${aciertos}/${total} aciertos`;
      barra.style.transform = bien ? 'scaleX(1)' : 'scaleX(0)';
      marcar(i, bien);
      IB.beep?.(bien ? 415+Math.min(serie,8)*38 : 190,100);
      if (bien) IB.haptic?.('light');
      const finalTanda=intento%porTanda===0;
      pausa = (relojJuego?.later ?? setTimeout)(siguiente, finalTanda ? 900 : bien ? 350 : 650);
    }

    // Al deslizar, solo cuenta la entrada en el centro de una casilla.
    // La franja neutra entre dos centros deja cortar en diagonal sin fallar.
    function soltar() {
      const id=puntero;
      puntero=previo=null;
      if(id!=null && tablero?.hasPointerCapture?.(id)) tablero.releasePointerCapture(id);
    }
    const eventos=['visibilitychange','iberis:cancel-gesture','iberis:pause'];
    if (tablero) {
      if(typeof document!=='undefined') eventos.forEach(tipo=>document.addEventListener(tipo,soltar));
      const alHueco=tablero.onpointerdown;
      tablero.onpointerdown = e=>{
        if(e.isPrimary===false || e.button!==0 || puntero!=null ||
           (relojJuego && !relojJuego.active())) return;
        puntero=e.pointerId;
        tablero.setPointerCapture?.(puntero);
        previo=null;
        alHueco?.(e);
      };
      tablero.onpointermove = e=>{
        if(puntero!==e.pointerId || (fase!=='busca' && fase!=='ensayo') ||
           (relojJuego && !relojJuego.active())) return;
        const r=tablero.getBoundingClientRect();
        const x=3*(e.clientX-r.left)/r.width, y=3*(e.clientY-r.top)/r.height;
        if(x<0 || y<0 || x>=3 || y>=3) return;
        const i=Math.floor(x)+3*Math.floor(y);
        if(i===previo || Math.hypot(x%1-.5,y%1-.5)>.39) return;
        previo=i;
        elegir(i);
      };
      tablero.onpointerup=tablero.onpointercancel=tablero.onlostpointercapture=e=>{
        if(puntero===e.pointerId) soltar();
      };
    }
    function limpiar() {
      fase = 'fin';
      soltar();
      if(typeof document!=='undefined') eventos.forEach(tipo=>document.removeEventListener(tipo,soltar));
      if (relojJuego) relojJuego.stop();
      else {
        cancelAnimationFrame(frame);
        clearTimeout(pausa);
      }
      limpiarTablero?.();
      if(tablero) tablero.onpointerdown=tablero.onpointermove=tablero.onpointerup=
        tablero.onpointercancel=tablero.onlostpointercapture=null;
      if(modo) modo.onpointerdown=modo.onclick=modo.onkeydown=null;
      casillas.forEach(boton => { boton.onpointerdown = boton.onclick = boton.onkeydown = null; });
    }

    dibujar(0);
    casillas.forEach((boton, i) => {
      boton.onclick = () => elegir(i);
      boton.onkeydown = e => {
        if (e.key === 'Enter' && e.repeat) return e.preventDefault();
        const salto = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
        if (!salto) return;
        e.preventDefault();
        casillas[(i + salto + 9) % 9].focus();
      };
      IB.trainingPress?.(boton);
    });
    casillas[objetivo].focus({ preventScroll: true });
    return limpiar;
  }

  IB.retos = IB.retos || {};
  IB.retos.lince = {
    id: 'rastro', nombre: 'Rastro fugaz', icon: 'agilidad', stat: 'agilidad',
    desc: 'Distingue tu rastro en los cruces.', play,
  };
})();
