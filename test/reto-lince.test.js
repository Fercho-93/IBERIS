const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../js/reto-lince'), 'utf8');

// Un solo reloj para los fotogramas de búsqueda y las pausas de cada respuesta.
function partida() {
  let ahora = 0, foco;
  const pendientes = new Set(), resultados = [];
  function programar(fn, ms = 0) {
    const tarea = { fn, ms };
    pendientes.add(tarea);
    return tarea;
  }
  function avanzar(ms = 0) {
    assert.equal(pendientes.size, 1);
    const [tarea] = pendientes;
    pendientes.delete(tarea);
    ahora += tarea.ms + ms;
    tarea.fn();
  }
  const cancelar = tarea => pendientes.delete(tarea);
  const IB = { randInt: min => min };
  vm.runInNewContext(source, {
    IB, performance: { now: () => ahora },
    requestAnimationFrame: programar, cancelAnimationFrame: cancelar,
    setTimeout: programar, clearTimeout: cancelar,
  });
  const estado = {}, barra = { style: {} };
  const box = {
    querySelector: s => ({ '.mg-status': estado, '.timer .fill': barra })[s],
    querySelectorAll(selector) {
      assert.equal(selector, '.reto-casilla');
      this.casillas = Array.from(this.innerHTML.matchAll(/<button [^>]*class="reto-casilla"/g), () => ({
        setAttribute(k, v) { this[k] = v; },
        focus() { foco = this; },
        querySelector() { return { insertAdjacentHTML: (_, dibujo) => { this.marca = dibujo; } }; },
      }));
      return this.casillas;
    }
  };
  const cerrar = IB.retos.lince.play(box, (...args) => resultados.push(args));
  const { casillas } = box;
  function huella() {
    const huellas = casillas.filter(b => b['aria-label'] === 'Huella de lince');
    assert.equal(huellas.length, 1);
    return huellas[0];
  }
  return { casillas, estado, barra, huella, cerrar, avanzar, pendientes, resultados,
    foco: () => foco, esperar: ms => { ahora += ms; } };
}

test('Rastro fugaz se registra para el lince sin reemplazar los demás retos', () => {
  const toro = {}, IB = { retos: { toro } };
  vm.runInNewContext(source, { IB });
  assert.equal(IB.retos.toro, toro);
  const { id, nombre, stat, icon, play } = IB.retos.lince;
  assert.deepEqual([id, nombre, stat, icon], ['rastro', 'Rastro fugaz', 'agilidad', 'agilidad']);
  assert.equal(typeof play, 'function');
});

test('el ensayo no corre ni puntúa y las nueve casillas se pueden recorrer con teclado', () => {
  const p = partida();
  assert.equal(p.casillas.length, 9);
  assert.equal(p.foco(), p.huella());
  for (const boton of p.casillas) {
    assert.ok(boton['aria-label']);
    assert.match(boton.innerHTML, /<svg [^>]*aria-hidden="true"/);
  }
  p.foco().onkeydown({ key: 'ArrowDown', preventDefault() {} });
  assert.equal(p.foco(), p.casillas[7]);
  p.foco().onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(p.foco(), p.casillas[6]);
  p.foco().onclick();
  p.esperar(60000);
  assert.equal(p.pendientes.size, 0);
  p.huella().onclick();
  p.avanzar();
  assert.match(p.estado.textContent, /Tanda 1\/3 · Huella 1\/4/);
  p.cerrar();
});

test('cambia la huella, se añaden otras pisadas y cada toque cuenta una sola vez', () => {
  const p = partida();
  let anterior = p.huella();
  anterior.onclick();
  for (let i = 0; i < 12; i++) {
    p.avanzar();
    const objetivo = p.huella();
    assert.notEqual(objetivo, anterior);
    assert.ok(p.casillas.every(b => b['aria-disabled'] === 'false'));
    const nombres = p.casillas.map(b => b['aria-label']);
    assert.equal(nombres.includes('Huella de ave'), i >= 4);
    assert.equal(nombres.includes('Huella de corzo'), i >= 8);
    objetivo.onclick();
    assert.ok(p.casillas.every(b => b['aria-disabled'] === 'true'));
    objetivo.onclick();
    anterior.onclick();
    anterior = objetivo;
  }
  p.avanzar();
  assert.equal(p.pendientes.size, 0);
  assert.equal(p.resultados.length, 1);
  const [[score, detalle]] = p.resultados;
  assert.equal(score, 1);
  assert.match(detalle, /12 de 12/);
  assert.doesNotMatch(detalle, /[<>]/);
});

test('las tres tandas acortan el plazo y se terminan sin tocar ninguna huella', () => {
  const p = partida();
  p.huella().onclick();
  for (const ms of [2600, 1800, 1250]) {
    for (let i = 0; i < 4; i++) {
      p.avanzar();
      p.avanzar(ms / 2);
      assert.equal(p.barra.style.transform, 'scaleX(0.5)');
      p.avanzar(ms / 2);
      assert.match(p.estado.textContent, /Se borró/);
    }
  }
  p.avanzar();
  assert.equal(p.resultados.length, 1);
  assert.equal(p.resultados[0][0], 0);
});

test('un fallo y un toque fuera de plazo antes del siguiente fotograma pierden una huella cada uno', () => {
  const p = partida();
  p.huella().onclick();
  p.avanzar();
  const otra = p.casillas.find(b => b !== p.huella());
  otra.onclick();
  assert.ok(otra.marca && p.huella().marca);
  p.huella().onclick();
  p.avanzar();
  p.esperar(2601);
  p.huella().onclick();
  assert.match(p.estado.textContent, /Se borró/);
  for (let i = 0; i < 10; i++) {
    p.avanzar();
    p.huella().onclick();
  }
  p.avanzar();
  assert.equal(p.resultados[0][0], 10 / 12);
});

test('cerrar al buscar o justo antes del resultado anula incluso los callbacks pendientes', () => {
  for (const final of [false, true]) {
    const p = partida();
    p.huella().onclick();
    if (final) {
      for (let i = 0; i < 12; i++) {
        p.avanzar();
        p.huella().onclick();
      }
    } else p.avanzar();
    const [pendiente] = p.pendientes, toque = p.huella().onclick;
    p.cerrar();
    p.cerrar();
    assert.equal(p.pendientes.size, 0);
    assert.ok(p.casillas.every(b => !b.onclick && !b.onkeydown));
    pendiente.fn();
    toque();
    assert.equal(p.pendientes.size, 0);
    assert.equal(p.resultados.length, 0);
  }
});
