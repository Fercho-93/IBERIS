const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Elemento extends EventTarget {
  style = {};
  dataset = {};
  classList = Object.assign(new Set(), { remove(name) { this.delete(name); } });
  hijos = new Map();
  escrituras = 0;
  querySelector(s) {
    if (!this.hijos.has(s)) this.hijos.set(s, new Elemento());
    return this.hijos.get(s);
  }
  setAttribute(k, v) { this[k] = String(v); this.escrituras++; }
  removeAttribute(k) { delete this[k]; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 300, bottom: 300, width: 300, height: 300 }; }
  get offsetWidth() { assert.fail('lectura forzada de diseño'); }
  focus() { this.foco = true; }
  setPointerCapture(id) { this.captura = id; }
  hasPointerCapture(id) { return this.captura === id; }
  releasePointerCapture() { this.captura = null; }
  insertAdjacentHTML() {}
  animate(frames, options) {
    return this.animacion = {
      frames, options, pause() { this.pausa = true; }, play() { this.pausa = false; }, cancel() { this.fin = true; },
    };
  }
  emitir(tipo, datos) {
    const e = Object.assign(new Event(tipo, { cancelable: true }), datos);
    this.dispatchEvent(e);
    this['on' + tipo]?.(e);
    return e;
  }
  tocar(datos) {
    this.emitir('pointerdown', { pointerType: 'touch', pointerId: 7, button: 0, isPrimary: true, ...datos });
  }
}

// Se cargan a la vez el reloj común y el reto, como en la vista web del iPhone.
// Un paso ejecuta los vencimientos y, al final, como mucho un fotograma.
function partida(id, reducido = false) {
  const document = new Elemento(), box = new Elemento(), grid = new Elemento();
  const resultados = [], sonidos = [], vibraciones = [], timers = new Set(), frames = new Set();
  const botones = Array.from({ length: id === 'memoria' ? 4 : id === 'logica' ? 3 : 9 }, (_, i) =>
    Object.assign(new Elemento(), { parentElement: grid, dataset: { i } }));
  box.querySelectorAll = () => botones;
  const nodo = s => box.querySelector(s);
  let t = 0;
  const IB = {
    randInt: min => min, pick: lista => lista[0], clamp: (x, a, b) => Math.max(a, Math.min(b, x)),
    haptic: tipo => vibraciones.push(tipo), audio: { play: (tipo, opts) => sonidos.push([tipo, opts.freq]) },
  };
  const contexto = vm.createContext({
    IB, document, window: new Elemento(), AbortController, matchMedia: () => ({ matches: reducido }),
    Math: Object.assign(Object.create(Math), { random: () => 0 }), performance: { now: () => t },
    setTimeout(fn, ms) { const tarea = { fn, fin: t + ms }; timers.add(tarea); return tarea; },
    clearTimeout: tarea => timers.delete(tarea),
    requestAnimationFrame(fn) { frames.add(fn); return fn; }, cancelAnimationFrame: fn => frames.delete(fn),
  });
  for (const nombre of ['training', 'reto-lince', 'reto-buho', 'reto-toro']) {
    vm.runInContext(fs.readFileSync(require.resolve('../js/' + nombre), 'utf8'), contexto);
  }
  function pasar(ms) {
    const fin = t + ms;
    for (;;) {
      const tarea = [...timers].sort((a, b) => a.fin - b.fin)[0];
      if (!tarea || tarea.fin > fin) break;
      timers.delete(tarea);
      t = tarea.fin;
      tarea.fn();
    }
    t = fin;
    for (const fn of [...frames]) if (frames.delete(fn)) fn(t);
  }
  const ocultar = hidden => { document.hidden = hidden; document.emitir('visibilitychange'); };
  const pausar = pausa => { IB.paused = pausa; document.emitir(pausa ? 'iberis:pause' : 'iberis:resume'); };
  const juego = IB.retos[id] ?? IB.GAMES.find(g => g.id === id);
  const cerrar = juego.play(box, (...args) => resultados.push(args));
  return { IB, nodo, botones, grid, pasar, ocultar, pausar, cerrar, sonidos, vibraciones, resultados, timers, frames,
    estado: nodo('.mg-status'), barra: nodo('.timer .fill') };
}

test('Fuerza responde al contacto, mantiene el blanco inmóvil y admite teclado sin repetir golpes', () => {
  const p = partida('fuerza'), tronco = p.nodo('.log-btn');
  tronco.tocar();
  assert.equal(p.estado.textContent, '1 golpe');
  tronco.emitir('click', { detail: 1 });
  tronco.emitir('click', { pointerType: 'touch', detail: 0 });
  tronco.tocar({ button: 2 });
  tronco.tocar({ isPrimary: false });
  assert.ok(tronco.emitir('keydown', { key: 'Enter', repeat: true }).defaultPrevented);
  tronco.emitir('click', { detail: 0 });
  assert.equal(p.estado.textContent, '2 golpes');
  assert.equal(p.vibraciones.length, 2);
  assert.ok(tronco.querySelector('svg').animacion);
  assert.equal(tronco.animacion, undefined);
  assert.equal(p.frames.size, 0);
  assert.equal(p.timers.size, 1);
  p.pasar(3000);
  p.ocultar(true);
  p.pausar(true);
  assert.ok(p.barra.animacion.pausa);
  assert.equal(p.timers.size, 0);
  p.ocultar(false);
  tronco.tocar();
  p.pasar(60000);
  p.pausar(false);
  assert.equal(p.barra.animacion.pausa, false);
  p.pasar(4999);
  assert.deepEqual(p.resultados, []);
  p.pasar(1);
  assert.deepEqual(p.resultados, [[2 / 50, '2 golpes en 8 segundos.']]);
  p.cerrar();
  assert.ok(p.barra.animacion.fin);
});

test('con movimiento reducido el tronco no se sacude y cerrar en pausa no reactiva la cuenta', () => {
  const p = partida('fuerza', true), tronco = p.nodo('.log-btn');
  tronco.tocar();
  assert.equal(tronco.querySelector('svg').animacion, undefined);
  assert.equal(p.barra.animacion.options.easing, 'steps(8)');
  p.pausar(true);
  p.cerrar();
  p.pausar(false);
  tronco.tocar();
  p.pasar(10000);
  assert.deepEqual(p.resultados, []);
  assert.equal(p.vibraciones.length, 1);
  assert.equal(p.timers.size, 0);
});

test('Lógica mantiene los controles y un clic tardío no contesta la siguiente pregunta', () => {
  const p = partida('logica', true);
  const correcta = p.botones.find(b => +b.textContent === 7);
  correcta.tocar();
  correcta.emitir('click', { detail: 1 });
  p.botones.find(b => +b.textContent !== 7).emitir('click', { detail: 0 });
  assert.equal(p.estado.textContent, '1 acierto · 1 fallo');
  assert.ok(!p.nodo('.question').classList.has('shake'));
  p.pasar(29950);
  p.ocultar(true);
  p.pasar(60000);
  p.ocultar(false);
  p.pasar(50);
  assert.deepEqual(p.resultados, [[.05, '1 acierto y 1 fallo.']]);
  p.cerrar();
});

test('Memoria conserva la secuencia al ocultarse y un toque en la separación elige una sola casilla', () => {
  const p = partida('memoria', true);
  p.pasar(750);
  p.pausar(true);
  p.pasar(30000);
  assert.equal(p.sonidos.length, 1);
  assert.equal(p.timers.size, 0);
  p.pausar(false);
  p.pasar(1810);
  assert.equal(p.estado.textContent, '¡Tu turno!');
  p.grid.tocar({ clientX: 149, clientY: 40 });
  p.botones[0].tocar();
  p.botones[0].emitir('click', { detail: 1 });
  assert.equal(p.vibraciones.length, 2);
  p.botones[0].emitir('click', { detail: 0 });
  assert.equal(p.estado.textContent, '¡Bien!');
  p.cerrar();
  assert.equal(p.timers.size, 0);
});

test('Precisión admite el borde durante 55 ms, descansa entre rondas y no acumula tiempo oculta', () => {
  for (const retraso of [55, 56]) {
    const p = partida('precision');
    for (let i = 0; i < 8; i++) p.pasar(50);
    const pista = p.nodo('.track');
    assert.equal(pista.style.transform, 'translateX(22%)');
    p.ocultar(true);
    assert.equal(p.frames.size, 0);
    p.pasar(60000);
    p.ocultar(false);
    p.pasar(50);
    p.pasar(retraso - 50);
    p.nodo('.pbar').tocar();
    assert.equal(p.estado.textContent, retraso === 55 ? '¡Dentro!' : 'Fuera…');
    assert.equal(p.frames.size, 0);
    for (let i = 1; i < 5; i++) {
      p.pasar(750);
      p.nodo('#p-stop').emitir('click', { detail: 0 });
    }
    p.pasar(750);
    assert.equal(p.resultados.length, 1);
    assert.equal(p.resultados[0][0], retraso === 55 ? .1 : 0);
    p.cerrar();
  }
});

test('Precisión reduce los dibujos con ahorro de batería y mantiene el ritmo de la aguja', () => {
  const normal = partida('precision'), ahorro = partida('precision'), lento = partida('precision', true);
  ahorro.IB.frameRate = () => 30;
  const posicion = p => parseFloat(p.nodo('.track').style.transform.slice(11));
  for (const p of [normal, ahorro, lento]) p.pasar(20);
  const antes = posicion(ahorro);
  for (const p of [normal, ahorro, lento]) p.pasar(20);
  assert.equal(posicion(ahorro), antes);
  assert.ok(posicion(normal) > antes);
  for (const p of [normal, ahorro, lento]) p.pasar(20);
  assert.equal(posicion(normal), posicion(ahorro));
  assert.ok(posicion(lento) < posicion(normal));
  for (const p of [normal, ahorro, lento]) p.cerrar();
});

test('Rastro fugaz congela tanto la espera como la búsqueda y descarta el clic de la huella anterior', () => {
  const p = partida('lince'), huella = () => p.botones.find(b => b['aria-label'] === 'Huella de lince');
  const inicio = huella();
  inicio.tocar();
  p.pasar(400);
  p.pausar(true);
  p.pasar(30000);
  p.pausar(false);
  p.pasar(500);
  inicio.emitir('click', { detail: 1 });
  assert.match(p.estado.textContent, /Huella 1/);
  assert.equal(p.frames.size, 0);
  p.pasar(2500);
  p.ocultar(true);
  p.pasar(30000);
  p.ocultar(false);
  p.pasar(99);
  huella().tocar();
  assert.match(p.estado.textContent, /1\/12 aciertos/);
  p.pasar(350 + 2600);
  assert.match(p.estado.textContent, /Se borró/);
  p.cerrar();
  assert.equal(p.timers.size, 0);
});

test('Constelaciones mantiene la selección tras el clic táctil y respeta las flechas', () => {
  const p = partida('buho'), siguiente = p.nodo('.btn'), [a, b] = p.botones;
  siguiente.tocar();
  a.tocar();
  a.emitir('click', { detail: 1 });
  assert.equal(a['aria-pressed'], 'true');
  a.emitir('keydown', { key: 'ArrowRight' });
  assert.ok(b.foco);
  b.emitir('click', { detail: 0 });
  siguiente.tocar();
  siguiente.emitir('click', { detail: 1 });
  assert.match(p.estado.textContent, /Aciertos 2\/2/);
  p.cerrar();
});

test('Empuje tolera el deslizamiento del pulgar, cancela al alejarse y pausa el rodaje y el resultado', () => {
  const p = partida('toro'), boton = p.nodo('.big');
  const soltar = x => boton.emitir('pointerup', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: 30 });
  boton.tocar();
  p.pasar(500);
  soltar(-20);
  assert.equal(p.frames.size, 0);
  boton.tocar();
  p.pasar(1000);
  soltar(-8);
  p.pasar(300);
  const toro = p.nodo('[data-toro]'), antes = toro.escrituras;
  p.pausar(true);
  p.pasar(60000);
  p.pausar(false);
  p.pasar(680);
  assert.equal(toro.escrituras, antes);
  assert.equal(boton.textContent, 'Rodando…');
  p.pasar(20);
  p.ocultar(true);
  p.pasar(10000);
  p.ocultar(false);
  assert.match(p.estado.textContent, /Entre las banderas/);
  p.pasar(1500);
  assert.match(p.estado.textContent, /Ronda 2/);
  p.cerrar();
});

test('Empuje por toques suma un solo metro por contacto y en movimiento reducido puntúa sin fotogramas', () => {
  const p = partida('toro', true), boton = p.nodo('.big'), menos = p.nodo('[data-menos]');
  menos.tocar();
  menos.emitir('click', { detail: 1 });
  assert.equal(boton.textContent, 'Empujar 2 m');
  boton.tocar();
  boton.emitir('click', { detail: 1 });
  assert.match(p.estado.textContent, /Entre las banderas/);
  assert.equal(p.frames.size, 0);
  assert.equal(p.timers.size, 1);
  p.cerrar();
});
