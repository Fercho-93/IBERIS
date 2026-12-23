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
  const botones = Array.from({ length: 9 }, (_, i) =>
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
  const cerrar = id && IB.retos[id].play(box, (...args) => resultados.push(args));
  return { IB, nodo, botones, grid, pasar, ocultar, pausar, cerrar, sonidos, vibraciones, resultados, timers, frames,
    estado: nodo('.mg-status'), barra: nodo('.timer .fill') };
}

// Estos contratos de entrada y reloj se prueban sin las cuatro pantallas
// antiguas. Las rutas, los tiros y los obstáculos se prueban en disciplinas.
test('un toque no confirma otra acción al recibir un clic tardío, secundario o una repetición',()=>{
  const p=partida(), button=p.botones[0];
  let count=0;
  p.IB.trainingPress(button,()=>count++);
  button.tocar();
  button.emitir('click',{detail:1});
  button.emitir('click',{pointerType:'touch',detail:0});
  button.tocar({button:2});
  button.tocar({isPrimary:false});
  assert.equal(count,1);
  assert.ok(button.emitir('keydown',{key:'Enter',repeat:true}).defaultPrevented);
  button.emitir('click',{detail:0});
  assert.equal(count,2);
  button.disabled=true;
  button.tocar();
  assert.equal(count,2);
});

test('la separación de la cuadrícula pertenece a una única casilla. Cerrar elimina la captura',()=>{
  const p=partida(), selected=[];
  p.botones.forEach((b,i)=>p.IB.trainingPress(b,()=>selected.push(i)));
  const stop=p.IB.trainingGrid(p.botones,3);
  p.grid.tocar({clientX:99,clientY:120});
  p.grid.tocar({clientX:100,clientY:120});
  p.ocultar(true);
  p.grid.tocar({clientX:250,clientY:180});
  p.ocultar(false);
  stop();
  p.grid.tocar({clientX:250,clientY:180});
  assert.deepEqual(selected,[3,4]);
});

test('el reloj descuenta la pausa del sistema y la pestaña oculta solo una vez',()=>{
  const p=partida(), clock=p.IB.trainingClock();
  let end=0;
  clock.countdown(p.barra,8000,()=>end++);
  p.pasar(3000);p.ocultar(true);p.pausar(true);
  assert.ok(p.barra.animacion.pausa);
  p.pasar(60000);p.ocultar(false);
  assert.equal(p.timers.size,0);
  p.pausar(false);
  assert.equal(p.barra.animacion.pausa,false);
  p.pasar(4999);
  assert.equal(end,0);
  p.pasar(1);
  assert.equal(end,1);
  assert.equal(clock.now(),8000);
  clock.stop();
});

test('con movimiento reducido la barra avanza a pasos y salir en pausa no la reactiva',()=>{
  const p=partida(null,true), clock=p.IB.trainingClock();
  clock.countdown(p.barra,8000,assert.fail);
  assert.equal(p.barra.animacion.options.easing,'steps(8)');
  p.pausar(true);
  clock.stop();
  p.pausar(false);
  p.pasar(10000);
  assert.ok(p.barra.animacion.fin);
  assert.equal(p.timers.size,0);
});

test('se puede cancelar una pista pendiente y no se acumulan plazos al reanudar',()=>{
  const p=partida(), clock=p.IB.trainingClock();
  let count=0;
  const cancel=clock.later(assert.fail,400);
  clock.later(()=>count++,700);
  p.pasar(250);p.pausar(true);
  cancel();p.pasar(5000);p.pausar(false);
  p.pasar(449);
  assert.equal(count,0);
  p.pasar(1);
  assert.equal(count,1);
  clock.stop();
});

test('el ahorro de batería reduce los dibujos y conserva el tiempo de juego',()=>{
  const p=partida(), clock=p.IB.trainingClock(), frames=[];
  p.IB.frameRate=()=>30;
  function paint(t){frames.push(t);clock.frame(paint);}
  clock.frame(paint);
  p.pasar(10);p.pasar(16);p.pasar(18);
  assert.deepEqual(frames,[10,44]);
  p.ocultar(true);
  p.pasar(10000);
  p.ocultar(false);
  p.pasar(34);
  assert.deepEqual(frames,[10,44,78]);
  clock.stop();
  assert.equal(p.frames.size,0);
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
