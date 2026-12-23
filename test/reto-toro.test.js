const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../js/reto-toro'), 'utf8');

class Elemento extends EventTarget {
  focus() {}
  setAttribute(nombre, valor) { this[nombre] = String(valor); }
  setPointerCapture(id) { this.captura = id; }
  hasPointerCapture(id) { return this.captura === id; }
  releasePointerCapture() { this.captura = null; }
  getBoundingClientRect() { return { left: 0, right: 264, top: 0, bottom: 56 }; }
  emitir(tipo, datos = {}) {
    if (tipo === 'click' && this.disabled) return;
    this.dispatchEvent(Object.assign(new Event(tipo, { cancelable: true }), datos));
  }
}

// El reloj avanza solo cuando se pide un fotograma. Así también se prueban
// entregas tardías, sin depender de la frecuencia de refresco del dispositivo.
function partida(reducido = false) {
  const IB = { randInt: a => a, beep() {}, haptic() {} };
  const window = new Elemento(), document = new Elemento(), resultados = [];
  let ahora = 0, id = 0;
  const pendientes = new Map();
  function programar(fn, ms = 0) {
    pendientes.set(++id, { fn, cuando: ahora + ms });
    return id;
  }
  function pasar(ms) {
    ahora += ms;
    for (const [k, { fn, cuando }] of [...pendientes]) {
      if (cuando <= ahora && pendientes.delete(k)) fn(ahora);
    }
  }
  const anular = k => pendientes.delete(k);
  vm.runInNewContext(source, {
    IB, window, document, AbortController, matchMedia: () => ({ matches: reducido }),
    performance: { now: () => ahora }, requestAnimationFrame: programar, cancelAnimationFrame: anular,
    setTimeout: programar, clearTimeout: anular,
  });
  const nodos = {};
  const box = {
    querySelector(selector) {
      const marca = selector.startsWith('.') ? selector.slice(1) : selector.slice(1, -1);
      assert.ok(this.innerHTML.includes(marca), selector);
      return nodos[selector] ??= new Elemento();
    },
  };
  const cerrar = IB.retos.toro.play(box, (...args) => resultados.push(args));
  const boton = nodos['.big'], estado = nodos['.mg-status'];
  const puntero = (tipo, extra) => boton.emitir(tipo, {
    pointerId: 7, isPrimary: true, button: 0, clientX: 120, clientY: 28, ...extra,
  });
  const meta = () => Number(estado.textContent.match(/Meta a (\d+) m/)[1]);
  const posicion = () => Number(nodos['[data-tronco]'].transform.match(/translate\(([\d.]+)/)[1]);
  const tocar = cual => nodos[`[data-${cual}]`].emitir('click');
  return { boton, estado, puntero, pasar, pendientes, meta, posicion, tocar, cerrar, resultados, window, document,
    pista:nodos['[data-pista]'], cuna:nodos['[data-cuna]'] };
}

test('Empuje conserva los otros retos y registra solo la especialidad del toro', () => {
  const IB = { retos: { lince: {} } }, lince = IB.retos.lince;
  vm.runInNewContext(source, { IB });
  assert.equal(IB.retos.lince, lince);
  const { id, nombre, stat, icon, desc } = IB.retos.toro;
  assert.deepEqual([id, nombre, stat, icon], ['empuje', 'Empuje', 'fuerza', 'fuerza']);
  assert.ok(desc.length > 0 && desc.length < 45);
});

test('el toro acelera el tronco y al soltarlo este sigue rodando y pierde velocidad', () => {
  const { boton, puntero, pasar, posicion, estado, meta, cerrar } = partida();
  assert.equal(meta(), 4);
  const x = [posicion()];
  puntero('pointerdown');
  pasar(500);
  x.push(posicion());
  puntero('pointerup', { pointerId: 8 });
  assert.equal(boton.captura, 7);
  pasar(500);
  x.push(posicion());
  puntero('pointerup');
  puntero('lostpointercapture');
  boton.emitir('click');
  pasar(500);
  x.push(posicion());
  pasar(500);
  x.push(posicion());
  assert.deepEqual(x.map((v, i) => v - x[i - 1]).slice(1), [8, 24, 24, 8]);
  assert.match(estado.textContent, /Entre las banderas/);
  assert.match(boton.textContent, /4 m/);
  pasar(1500);
  assert.notEqual(meta(), 4);
  assert.equal(posicion(), x[0]);
  cerrar();
});

test('espacio e Intro permiten cuatro metas distintas y un único resultado perfecto', () => {
  const { boton, pasar, meta, resultados, pendientes, cerrar, pista } = partida();
  const metas = new Set();
  for (const key of [' ', 'Enter', 'Enter', ' ']) {
    metas.add(meta());
    const [suelo,extra]=[['Tierra',1],['Arcilla lisa',1.25],['Arena',.5],['Hierba',.75]][metas.size-1];
    assert.ok(pista.textContent.startsWith(suelo));
    const ms = 1000 * Math.sqrt(meta() / (2*(1+extra)));
    boton.emitir('keydown', { key });
    pasar(ms / 2);
    boton.emitir('keydown', { key, repeat: true });
    pasar(ms / 2);
    boton.emitir('keyup', { key });
    boton.emitir('keyup', { key });
    pasar(2100);
    const [pausa] = pendientes.values();
    pasar(1500);
    if (metas.size === 4) pausa.fn();
  }
  assert.equal(metas.size, 4);
  assert.deepEqual(resultados, [[1, 'Dejaste el tronco en la meta 4 de 4 veces.']]);
  assert.equal(pendientes.size, 0);
  cerrar();
});

test('el modo por toques usa la misma inercia, sin tener que medir el tiempo', () => {
  const { boton, pasar, tocar, posicion, resultados, cerrar } = partida();
  tocar('toques');
  tocar('menos');
  const inicio = posicion();
  pasar(60000);
  assert.equal(posicion(), inicio);
  boton.emitir('click');
  pasar(1000);
  boton.emitir('click');
  const contacto = posicion();
  pasar(1000);
  assert.ok(contacto > inicio);
  assert.equal(posicion() - contacto, contacto - inicio);
  assert.match(boton.textContent, /4 m/);
  cerrar();
  pasar(5000);
  assert.deepEqual(resultados, []);
});

test('con movimiento reducido se puede ajustar y puntuar sin animación', () => {
  const { boton, pasar, pendientes, tocar, resultados, estado } = partida(true);
  for (let i = 0; i < 10; i++) tocar('menos');
  assert.equal(boton.textContent, 'Empujar 1 m');
  for (let i = 0; i < 4; i++) {
    if (i === 1) for (let j = 0; j < 10; j++) tocar('mas');
    assert.equal(boton.textContent, i === 0 ? 'Empujar 1 m' : 'Empujar 8 m');
    boton.emitir('click');
    boton.emitir('click');
    assert.match(estado.textContent, i === 0 ? /Faltó/ : /Demasiado/);
    assert.equal(pendientes.size, 1);
    pasar(1500);
  }
  // El primer empuje se quedó a dos metros. El último se pasó por dos
  // al rodar seis metros sobre la hierba tras empujar ocho.
  assert.equal(resultados[0][0],.35);
  assert.equal(resultados.length, 1);
});

test('colocar la cuña a mitad de rodada conserva la posición y reduce el recorrido restante a un tercio',()=>{
  const p=partida();
  const x=p.posicion();
  p.puntero('pointerdown');
  p.pasar(1000);
  p.puntero('pointerup');
  p.pasar(500);
  assert.equal(p.posicion()-x,3.5*16);
  p.tocar('cuna');
  p.pasar(0);
  assert.equal(p.posicion()-x,3.5*16);
  assert.ok(p.cuna.disabled);
  p.tocar('cuna');
  p.pasar(200);
  assert.ok(Math.abs((p.posicion()-x)/16-(3.5+.5/3))<1e-8);
  assert.match(p.estado.textContent,/Entre las banderas/);
  p.cerrar();
});

test('la cuña anticipada funciona sin depender del tiempo y se retira al cambiar de terreno',()=>{
  const p=partida(true);
  const x=p.posicion();
  p.tocar('cuna');
  assert.equal(p.cuna['aria-pressed'],'true');
  p.boton.emitir('click');
  assert.equal(p.posicion()-x,4*16);
  p.pasar(1500);
  assert.equal(p.cuna['aria-pressed'],'false');
  assert.match(p.pista.textContent,/Arcilla/);
  p.cerrar();
});

test('perder la captura o el foco, salir y cancelar conservan la ronda', () => {
  const { boton, puntero, window, document, pasar, posicion, estado, pendientes, cerrar } = partida();
  const inicio = posicion(), ronda = estado.textContent;
  puntero('pointerdown', { isPrimary: false });
  puntero('pointerdown', { button: 2 });
  assert.equal(pendientes.size, 0);
  for (const cancelar of [
    () => puntero('pointercancel'), () => puntero('lostpointercapture'),
    () => puntero('pointerup', { clientX: -1 }), () => window.emitir('blur'),
    () => window.emitir('keydown', { key: 'Escape' }), () => document.emitir('iberis:cancel-gesture'),
    () => { document.hidden = true; document.emitir('visibilitychange'); },
  ]) {
    puntero('pointerdown');
    pasar(800);
    assert.ok(posicion() > inicio);
    cancelar();
    puntero('pointerup');
    assert.equal(boton.captura, null);
    assert.equal(pendientes.size, 0);
    assert.equal(posicion(), inicio);
    assert.equal(estado.textContent, ronda);
  }
  boton.emitir('keydown', { key: ' ' });
  boton.emitir('blur');
  boton.emitir('keyup', { key: ' ' });
  assert.equal(pendientes.size, 0);
  cerrar();
});

test('cerrar al empujar, rodar o esperar el resultado cancela toda actividad', () => {
  for (const fase of ['empuje', 'rodaje', 'resultado']) {
    const { boton, puntero, pasar, pendientes, cerrar, resultados } = partida();
    if (fase === 'resultado') {
      for (let i = 0; i < 3; i++) {
        puntero('pointerdown');
        pasar(500);
        puntero('pointerup');
        pasar(500);
        pasar(1500);
      }
    }
    puntero('pointerdown');
    if (fase !== 'empuje') {
      pasar(9000);
      assert.match(boton.textContent, /Suelta · 8 m/);
      puntero('pointerup');
    }
    if (fase === 'resultado') pasar(2200);
    const [pendiente] = pendientes.values();
    cerrar();
    cerrar();
    pendiente.fn();
    puntero('pointerup');
    puntero('pointerdown');
    boton.emitir('keydown', { key: 'Enter' });
    assert.equal(pendientes.size, 0);
    assert.equal(boton.captura, null);
    pasar(60000);
    assert.deepEqual(resultados, []);
  }
});
