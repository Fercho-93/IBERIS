// IBERIS — Empuje, entrenamiento de fuerza del toro.
(function () {
  const rondas = 4, salida = 110, radio = 19, margen = 1.25;
  const medida = m => (Math.round(m * 10) / 10).toString().replace('.', ',') + ' m';

  const dehesa = `<svg viewBox="0 0 392 144" width="100%" aria-hidden="true" focusable="false"
      style="display:block;border-radius:14px" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="luz-dehesa" x2="0" y2="1">
        <stop stop-color="#f8d58a" stop-opacity=".04"/><stop offset="1" stop-color="#462619" stop-opacity=".24"/>
      </linearGradient>
    </defs>
    <path fill="url(#luz-dehesa)" d="M0 0h392v144H0z"/>
    <path fill="#654734" d="M0 94Q68 86 180 89T392 93v37Q295 128 117 132T0 128Z"/>
    <path data-piso fill="#cfa465" d="M0 95Q68 87 180 90T392 94v35Q295 124 117 129T0 125Z"/>
    <path fill="none" stroke="#fff4cc" stroke-opacity=".44" stroke-width="1.5" d="M0 101q87-5 159-3t233 0M14 114h84m20-5h28m-2 7h30m84-4h39m21 3h54"/>
    <path fill="#55452b" fill-opacity=".29" d="M0 120q130-8 230-2t162-1v12Q295 124 117 129T0 125Z"/>
    <path stroke="#60783e" fill="none" stroke-width="3" d="M21 135l-5-8m6 8 4-13m34 16 6-7m273 7-5-13m7 13 7-8m21 2 3-10"/>
    <path fill="none" stroke="#fde69d" stroke-width="4" d="M27 130h2m37 9h1m264-6h3m38-3h2"/>
    <g data-meta>
      <rect x="-20" y="98" width="40" height="25" rx="4" fill="#55733d" stroke="#fff9d8" stroke-width="2"/>
      ${[-1, 1].map(s => `<g transform="scale(${s} 1)">
        <path stroke="#70452b" stroke-width="3.5" d="M20 111V43"/>
        <path fill="#356041" stroke="#fff9d8" stroke-width="2" d="M20 43l25 9-25 10Z"/>
        <circle cx="20" cy="42" r="3" fill="#79462c"/>
      </g>`).join('')}
    </g>
    <g data-regla fill="#392f23"></g>
    <g data-toro>
      <ellipse cx="46" cy="111" rx="36" ry="5" fill="#946339" opacity=".5"/>
      <path d="M26 73Q12 67 11 84T4 97Q18 99 15 84T26 78" fill="#713829"/>
      <path data-paso fill="#53282a" d="M32 85l4 24h11l-4-23m8 0 8 23h10l-6-23"/>
      <path data-apoyo fill="#783524" stroke="#522725" stroke-width="2" d="M23 84l-4 26h11l7-21m14 2-4 19h11l6-20"/>
      <g data-pecho stroke="#582c23" stroke-width="2">
        <path fill="#ad4929" d="M59 60C49 59 44 66 31 66 11 67 14 92 26 96Q43 102 59 97T76 76Z"/>
        <path fill="#e48137" stroke="none" d="M20 76Q21 65 34 67L53 64Q47 75 37 72T20 76"/>
        <path fill="#ce5a2a" d="M49 85L41 91Q41 81 45 77L38 78Q41 64 54 62L50 57Q73 50 83 69L87 87Q79 105 59 100L51 95Z"/>
        <path fill="#ffe2a0" d="M66 70Q83 68 84 47Q99 65 78 79M60 71Q38 70 42 46Q49 59 66 59Z"/>
        <path fill="#b94721" d="M59 68L45 65Q45 76 57 77Q55 94 77 96Q94 94 86 76T59 68Z"/>
        <path fill="#f5a440" stroke="none" d="M58 67Q58 54 77 61L72 63 84 66 69 70 72 66Z"/>
        <path fill="#739448" stroke="#485e37" d="M66 60Q50 58 54 46Q66 48 66 60Q65 45 77 44Q80 57 66 60Z"/>
        <path fill="#ffdfa1" stroke="none" d="M61 79Q72 74 77 79L80 90Q67 91 61 79Z"/>
        <circle cx="71" cy="80" r="4" fill="#382029" stroke="none"/>
        <circle cx="72" cy="79" r="1.5" fill="#fff" stroke="none"/>
        <path fill="#754034" d="M79 84Q90 81 91 89T80 96Q69 91 79 84Z"/>
        <path d="M82 89h1m5-1v1" stroke="#381e22" stroke-width="3"/>
      </g>
    </g>
    <g data-tronco>
      <ellipse cy="111" rx="22" ry="5" fill="#805232" opacity=".55"/>
      <path data-calzo fill="#603726" stroke="#ffe0a2" stroke-width="1.25" d="M12 109L25 99V110H12Z"/>
      <g data-corte stroke="#60391f" stroke-width="2">
        <circle r="${radio}" fill="#986038"/>
        <path d="M-14-4Q-9-19 6-14T14 7Q5 21-8 13T-14-4Z" fill="#edb76b"/>
        <path fill="none" stroke="#af6738" d="M9 2Q8-11-3-9T-9 6Q0 14 6 6T-1-3Q-6-1-2 3"/>
        <path fill="none" d="M3-17l-3 6m-13 22 5-4m23 2-5-4"/>
      </g>
    </g>
  </svg>`;

  const firmes = [
    {nombre:'Tierra', rueda:1, color:'#c78d4d', pista:'El tronco rodará otro tanto. Suelta a mitad de camino.'},
    {nombre:'Arcilla lisa', rueda:1.25, color:'#b55d3b', pista:'Rueda un cuarto más de lo empujado. Suelta antes de la mitad.'},
    {nombre:'Arena', rueda:.5, color:'#f1cf80', pista:'Rueda la mitad de lo empujado. Acércate más a la meta.'},
    {nombre:'Hierba', rueda:.75, color:'#799855', pista:'Rueda tres cuartos de lo empujado. Avanza algo más de la mitad.'},
  ];

  function play(box, finish, c) {
    const mejor=Number(c?.marcas?.empuje)||0;
    box.innerHTML = `<section class="especialidad carga">
      <header><span>Dehesa · Fuerza${mejor ? ' · '+mejor+'%' : ''}</span><h2>Empuje</h2></header>
      <p class="mg-info" id="empuje-ayuda"></p>
      <div class="prueba">
        <p class="mg-status" id="empuje-estado" role="status" aria-atomic="true"></p>
        ${dehesa}
        <p data-pista></p>
      </div>
      <div class="switcher" role="group" aria-label="Cómo empujar">
        <button type="button" data-mantener>Mantener</button>
        <button type="button" data-toques>Por toques</button>
      </div>
      <div class="mandos-empuje">
        <button type="button" class="btn" data-menos aria-label="Empujar un metro menos">−</button>
        <button type="button" class="btn big" aria-describedby="empuje-ayuda empuje-estado" style="touch-action:none"></button>
        <button type="button" class="btn" data-mas aria-label="Empujar un metro más">+</button>
      </div>
      <button type="button" data-cuna>Colocar cuña</button>
    </section>`;
    const buscar = selector => box.querySelector(selector);
    const ayuda = buscar('.mg-info'), estado = buscar('.mg-status'), boton = buscar('.big');
    const mantener = buscar('[data-mantener]'), toques = buscar('[data-toques]');
    const menos = buscar('[data-menos]'), mas = buscar('[data-mas]');
    const meta = buscar('[data-meta]'), toro = buscar('[data-toro]'), pecho = buscar('[data-pecho]');
    const paso = buscar('[data-paso]'), apoyo = buscar('[data-apoyo]');
    const tronco = buscar('[data-tronco]'), corte = buscar('[data-corte]');
    const pista=buscar('[data-pista]'), cuna=buscar('[data-cuna]'), calzo=buscar('[data-calzo]');
    const piso=buscar('[data-piso]'), regla=buscar('[data-regla]');
    const reloj = IB.trainingClock?.();
    const ahora = reloj?.now ?? (() => performance.now());
    const animar = reloj?.frame ?? requestAnimationFrame;
    const parar = reloj?.cancelFrame ?? cancelAnimationFrame;
    const reducido = reloj?.reduced ?? matchMedia('(prefers-reduced-motion: reduce)');
    const eventos = new AbortController();
    const escuchar = (nodo, tipo, fn) => nodo.addEventListener(tipo, fn, { signal: eventos.signal });
    const cerca = [4, 6, 8], lejos = [10, 12, 14];
    let ronda = 0, objetivo, aciertos = 0, puntos = 0;
    let manual = reducido.matches, metros = 3, fase = 'listo', pulsacion = null, inicio, frame, pausa;
    let ultimoAvance, ultimaFuerza, ultimoCalzo, firme, escala, frenar, conCuna;
    const orden = IB.randInt(0,1) ? [0,3,2,1] : [0,1,2,3];

    function dibujar(distancia, avance, fuerza, enRodada=false) {
      // Tras soltar y recuperar la postura, solo sigue moviéndose el tronco.
      if (avance !== ultimoAvance || fuerza !== ultimaFuerza) {
        const zancada = Math.sin(avance * 4) * fuerza;
        if (avance !== ultimoAvance) toro.setAttribute('transform', `translate(${avance * escala} 0)`);
        if (fuerza !== ultimaFuerza) pecho.setAttribute('transform', `rotate(${fuerza * 6} 86 90)`);
        paso.setAttribute('transform', `translate(${4 * zancada} ${Math.min(0, zancada) * 4})`);
        apoyo.setAttribute('transform', `translate(${-4 * zancada} ${Math.min(0, -zancada) * 4})`);
        ultimoAvance = avance;
        ultimaFuerza = fuerza;
      }
      const aplicar = conCuna && enRodada;
      if (aplicar!==ultimoCalzo) calzo.setAttribute('opacity',aplicar?'1':'0');
      ultimoCalzo=aplicar;
      tronco.setAttribute('transform', `translate(${salida + distancia * escala} 0)`);
      corte.setAttribute('transform', `translate(0 91) rotate(${distancia * escala / radio * 180 / Math.PI})`);
    }

    function controles() {
      const ocupado = fase !== 'listo';
      menos.hidden = mas.hidden = !manual;
      menos.disabled = ocupado || metros === 1;
      mas.disabled = ocupado || metros === 8;
      mantener.disabled = toques.disabled = ocupado;
      mantener.setAttribute('aria-pressed', String(!manual));
      toques.setAttribute('aria-pressed', String(manual));
      boton.setAttribute('aria-live', manual && !ocupado ? 'polite' : 'off');
      boton.setAttribute('aria-disabled', String(fase === 'rodando' || fase === 'resultado'));
      cuna.disabled=ocupado;
      cuna.setAttribute('aria-pressed',String(conCuna));
      cuna.textContent=conCuna ? (ocupado?'Cuña colocada':'Retirar cuña') : 'Colocar cuña';
      if (!ocupado) {
        ayuda.textContent = manual
          ? 'Ajusta el impulso con − y +. La cuña reduce la rodada a un tercio.'
          : 'Deja el tronco entre las banderas. Puedes frenar una vez al rodar.';
        pista.textContent=firme.nombre+' · '+(conCuna ? 'Cuña activa. La rodada se reduce a un tercio.' : firme.pista);
        boton.textContent = manual ? `Empujar ${metros} m` : 'Mantén para empujar';
      }
    }

    function preparar() {
      fase = 'listo';
      estado.textContent = `Ronda ${ronda + 1} de ${rondas} · Meta a ${objetivo} m`;
      dibujar(0, 0, 0);
      controles();
    }

    function siguiente() {
      if (fase === 'fin') return;
      if (ronda === rondas) {
        limpiar();
        return finish(puntos / rondas, `Dejaste el tronco en la meta ${aciertos} de ${rondas} veces.`);
      }
      firme=firmes[orden[ronda]];
      conCuna=false;
      escala=Math.min(16,260/(8*(1+firme.rueda)));
      piso.setAttribute('fill',firme.color);
      regla.innerHTML=Array.from({length:Math.floor(260/escala)+1},(_,i)=>
        `<rect x="${salida+i*escala-.8}" y="119" width="1.6" height="${i%2 ? 3 : 6}"/>`).join('');
      const opciones = ronda % 2 ? lejos : cerca;
      objetivo = opciones.splice(IB.randInt(0, opciones.length - 1), 1)[0];
      meta.setAttribute('transform', `translate(${salida + objetivo * escala} 0) scale(${escala/16} 1)`);
      preparar();
    }

    function puntuar(distancia) {
      fase = 'resultado';
      cuna.disabled=true;
      const error = Math.abs(distancia - objetivo), dentro = error <= margen+1e-8;
      puntos += dentro ? 1 : Math.max(0, 1 - (error - margen) / (2 * margen));
      if (dentro) aciertos++;
      ronda++;
      estado.textContent = dentro ? 'Entre las banderas' : (distancia < objetivo ? 'Faltó impulso' : 'Demasiado impulso')+' · '+medida(error);
      boton.textContent = `Llegó a ${medida(distancia)}`;
      IB.beep?.(dentro ? 620 : 180, 130);
      IB.haptic?.(dentro ? 'success' : 'light');
      pausa = (reloj?.later ?? setTimeout)(siguiente, 1500);
    }

    function empujar(t) {
      const m = 2 * t * t;
      if (!reducido.matches) dibujar(m, m, Math.min(1, t * 5));
      const texto = manual ? 'Empujando…' : (m === 8 ? 'Suelta · ' : 'Empujando · ') + medida(m);
      if (boton.textContent !== texto) boton.textContent = texto;
    }

    // El empuje acelera a 4 m/s². Cada firme determina la deceleración
    // durante la rodada libre. La cuña triplica el rozamiento restante.
    // Recalcular desde el contacto mantiene continuas posición y velocidad,
    // aunque la pulsación llegue a mitad de dos fotogramas.
    function tramo(x, velocidad, t, frenando) {
      const freno=(frenando ? 12 : 4)/firme.rueda;
      const duracion=velocidad/freno;
      const final=x+velocidad*duracion/2;
      return {
        restante:ahora=>Math.max(0,duracion-(ahora-t)),
        posicion:queda=>final-.5*freno*queda*queda,
        rapidez:queda=>freno*queda, final
      };
    }
    function lanzar(avance) {
      fase = 'rodando';
      controles();
      const duracion = Math.sqrt(avance / 2);
      const comienzo = ahora() - (manual ? 0 : duracion * 1000);
      const tiempo=()=>Math.max(0,(ahora()-comienzo)/1000);
      let curva=tramo(avance,4*duracion,duracion,conCuna);
      IB.haptic?.('medium');
      frenar=()=>{
        if(fase!=='rodando' || conCuna || reducido.matches) return;
        const t=tiempo(), queda=curva.restante(t);
        if(t<duracion || !queda) return;
        curva=tramo(curva.posicion(queda),curva.rapidez(queda),t,true);
        conCuna=true;
        controles();
        IB.audio?.play('crust',{species:'toro'});
        IB.haptic?.('light');
      };
      function rodar() {
        if (fase !== 'rodando') return;
        const t=tiempo(), queda=curva.restante(t);
        if (reducido.matches || queda<1e-6) {
          dibujar(curva.final, avance, 0, true);
          return puntuar(curva.final);
        }
        if (t < duracion) empujar(t);
        else {
          dibujar(curva.posicion(queda),avance,Math.max(0,1-(t-duracion)*5),true);
          if(boton.textContent!=='Rodando…') {
            boton.textContent='Rodando…';
            if(!conCuna) {
              cuna.disabled=false;
              cuna.textContent='Frenar con cuña';
            }
          }
        }
        frame = animar(rodar);
      }
      rodar();
    }

    function segundos() {
      return Math.min(2, (ahora() - inicio) / 1000);
    }

    function empezar(id) {
      pulsacion = id;
      fase = 'empujando';
      inicio = ahora();
      controles();
      function avanzar() {
        if (fase !== 'empujando') return;
        const t = segundos();
        empujar(t);
        if (t < 2) frame = animar(avanzar);
      }
      avanzar();
    }

    function soltar() {
      const id = pulsacion;
      pulsacion = null;
      parar(frame);
      if (typeof id === 'number' && boton.hasPointerCapture(id)) boton.releasePointerCapture(id);
    }

    function impulsar() {
      const t = segundos();
      soltar();
      lanzar(2 * t * t);
    }

    function cancelar() {
      if (fase !== 'empujando') return;
      soltar();
      preparar();
    }

    function limpiar() {
      fase = 'fin';
      eventos.abort();
      soltar();
      if (reloj) reloj.stop();
      else clearTimeout(pausa);
      for (const b of [mantener, toques, menos, mas, boton, cuna]) b.onpointerdown = b.onclick = b.onkeydown = null;
    }

    const pulsar = IB.trainingPress ?? ((b, accion) => escuchar(b, 'click', accion));
    pulsar(mantener, () => { manual = false; controles(); });
    pulsar(toques, () => { manual = true; controles(); });
    pulsar(menos, () => { metros--; controles(); });
    pulsar(mas, () => { metros++; controles(); });
    pulsar(cuna, () => {
      if(fase==='listo') {
        conCuna=!conCuna;
        controles();
      } else frenar?.();
    });
    pulsar(boton, () => {
      if (manual && fase === 'listo') lanzar(metros);
    });
    escuchar(boton, 'pointerdown', e => {
      if (IB.paused || document.hidden || manual || fase !== 'listo' || e.button !== 0 || !e.isPrimary) return;
      boton.setPointerCapture(e.pointerId);
      empezar(e.pointerId);
    });
    escuchar(boton, 'pointerup', e => {
      if (e.pointerId !== pulsacion) return;
      const r = boton.getBoundingClientRect();
      // Al levantar el pulgar suele desplazarse unos píxeles. Alejarse
      // deliberadamente del botón sigue cancelando el empuje.
      const holgura = e.pointerType === 'touch' ? 12 : 0;
      if (e.clientX < r.left - holgura || e.clientX > r.right + holgura ||
          e.clientY < r.top - holgura || e.clientY > r.bottom + holgura) return cancelar();
      impulsar();
    });
    for (const tipo of ['pointercancel', 'lostpointercapture']) {
      escuchar(boton, tipo, e => { if (e.pointerId === pulsacion) cancelar(); });
    }
    escuchar(boton, 'contextmenu', e => e.preventDefault());
    escuchar(boton, 'keydown', e => {
      if (e.key === 'Enter' && e.repeat) return e.preventDefault();
      if (IB.paused || document.hidden || manual || (e.key !== ' ' && e.key !== 'Enter')) return;
      e.preventDefault();
      if (!e.repeat && fase === 'listo') empezar(e.key);
    });
    escuchar(boton, 'keyup', e => {
      if (e.key !== pulsacion) return;
      e.preventDefault();
      impulsar();
    });
    escuchar(window, 'keydown', e => { if (e.key === 'Escape') cancelar(); });
    escuchar(window, 'blur', cancelar);
    escuchar(boton, 'blur', cancelar);
    escuchar(document, 'iberis:cancel-gesture', cancelar);
    escuchar(document, 'iberis:pause', cancelar);
    escuchar(document, 'visibilitychange', () => { if (document.hidden) cancelar(); });
    siguiente();
    boton.focus({ preventScroll: true });
    return limpiar;
  }

  IB.retos = IB.retos || {};
  IB.retos.toro = { id: 'empuje', nombre: 'Empuje', icon: 'fuerza', stat: 'fuerza', desc: 'Ajusta el empuje al terreno y frena.', play };
})();
