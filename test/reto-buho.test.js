const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../js/reto-buho'), 'utf8');

function cargar(retos,extras={}) {
  let semilla = 17;
  const IB = { retos, randInt: (a, b) => a + (semilla++ * 7) % (b - a + 1), ...extras };
  vm.runInNewContext(source, { IB });
  return IB.retos;
}

// El jugador solo conoce las casillas por sus etiquetas y el dibujo visible.
function partida(extras) {
  const casillas = [], resultados = [], estado = {}, boton = {}, eco={};
  const box = {
    set innerHTML(html) {
      assert.match(html, /class="reto-tablero"/);
      assert.match(html, /class="mg-status" role="status"/);
      assert.match(html, /class="btn big"/);
      for (const _ of html.matchAll(/<button type="button" class="reto-casilla"/g)) {
        casillas.push({
          setAttribute(nombre, valor) { this[nombre] = String(valor); },
          removeAttribute(nombre) { delete this[nombre]; },
          focus() { box.foco = this; },
        });
      }
    },
    querySelectorAll: selector => selector === '.reto-casilla' && casillas,
    querySelector: selector => ({ '.btn': boton, '.mg-status': estado, '.mg-info': {}, '[data-eco]':eco })[selector],
  };
  const cerrar = cargar(undefined,extras).buho.play(box, (...args) => resultados.push(args));
  assert.equal(casillas.length, 9);
  const estrellas = () => casillas.filter(b => b['aria-label'].endsWith(', estrella'));
  return { box, casillas, estado, boton, estrellas, resultados, cerrar, eco };
}

// Destinos de los nueve puntos originales en los cuatro cielos.
const giros=[
  [0,1,2,3,4,5,6,7,8],
  [2,1,0,5,4,3,8,7,6],
  [2,5,8,1,4,7,0,3,6],
  [8,7,6,5,4,3,2,1,0]
];
const girar=(puntos,casillas,n)=>puntos.map(b=>casillas[giros[n-2][casillas.indexOf(b)]]);

test('Constelaciones registra solo el entrenamiento de mente del búho', () => {
  const retos = cargar({ lince: 'otro reto' });
  assert.equal(retos.lince, 'otro reto');
  const { id, nombre, stat, icon, desc } = retos.buho;
  assert.deepEqual([id, nombre, stat, icon], ['constelaciones', 'Constelaciones', 'mente', 'mente']);
  assert.ok(desc.length > 0 && desc.length < 45);
});

test('cuatro dibujos progresivos admiten cualquier orden y dan un único resultado perfecto', () => {
  const { casillas, estado, boton, estrellas, resultados, cerrar } = partida();
  for (const n of [2, 3, 4, 5]) {
    const objetivo = girar(estrellas(),casillas,n);
    if(n>2) assert.ok(objetivo.some(b=>!estrellas().includes(b)));
    assert.equal(objetivo.length, n);
    assert.ok(casillas.every(b => b['aria-disabled'] === 'true' && b.innerHTML.includes('<svg')));
    const dibujo = casillas.map(b => b.innerHTML);
    objetivo[0].onclick();
    assert.deepEqual(casillas.map(b => b.innerHTML), dibujo);
    boton.onclick();
    assert.ok(boton.disabled);
    assert.equal(estrellas().length, 0);
    assert.deepEqual(casillas.filter(b=>b.innerHTML.includes('#fff0c8')),[casillas[giros[n-2][0]]]);
    for (const b of casillas) {
      assert.match(b['aria-label'], /^Fila [123], columna [123]$/);
      assert.equal(b['aria-pressed'], 'false');
      assert.doesNotMatch(b.innerHTML, /NaN|undefined/);
    }
    for (const b of objetivo.reverse()) b.onclick();
    assert.equal(boton.disabled, false);
    const respuesta = casillas.map(b => b.innerHTML);
    assert.equal(respuesta.filter(v=>v.includes('#ffda74')).length,n);
    boton.onclick();
    assert.ok(estado.textContent.endsWith(`Aciertos ${n}/${n}`));
    assert.deepEqual(casillas.map(b => b.innerHTML), respuesta);
    assert.equal(resultados.length, 0);
    const continuar = boton.onclick;
    continuar();
    if (n === 5) continuar();
  }
  cerrar();
  assert.deepEqual(resultados, [[1, 'Recordaste 14 de 14 estrellas.']]);
});

test('se puede rectificar, sin exceder el límite ni puntuar dos veces por estrella', () => {
  const { casillas, boton, estrellas, resultados } = partida();
  for (const n of [2, 3, 4, 5]) {
    const objetivo = girar(estrellas(),casillas,n);
    const otras = casillas.filter(b => !objetivo.includes(b));
    boton.onclick();
    objetivo[0].onclick();
    objetivo[0].onclick();
    assert.equal(objetivo[0]['aria-pressed'], 'false');
    boton.onclick();
    assert.ok(boton.disabled);
    otras[0].onclick();
    for (const b of objetivo.slice(1)) b.onclick();
    objetivo[0].onclick();
    assert.equal(objetivo[0]['aria-disabled'], 'true');
    assert.equal(casillas.filter(b => b['aria-pressed'] === 'true').length, n);
    boton.onclick();
    assert.match(objetivo[0]['aria-label'], /faltaba/);
    assert.match(otras[0]['aria-label'], /sobra/);
    assert.equal(estrellas().length, n - 1);
    boton.onclick();
  }
  assert.deepEqual(resultados, [[10 / 14, 'Recordaste 10 de 14 estrellas.']]);
});

test('las flechas mueven el foco por el cielo sin marcar casillas', () => {
  const { box, boton, casillas } = partida();
  boton.onclick();
  assert.equal(box.foco, casillas[0]);
  for (const [key, i] of [['ArrowDown', 3], ['ArrowRight', 4], ['ArrowUp', 1], ['ArrowLeft', 0]]) {
    box.foco.onkeydown({ key, preventDefault() {} });
    assert.equal(box.foco, casillas[i]);
  }
  assert.ok(casillas.every(b => b['aria-pressed'] === 'false'));
});

test('el eco da una pista de fila sin seleccionar y se interrumpe al tocar o salir',()=>{
  const notas=[], pendientes=new Set();
  const p=partida({
    audio:{play:(_,opts)=>notas.push(opts.freq)},
    trainingClock:()=>({
      active:()=>true,stop:()=>pendientes.clear(),
      later:fn=>{pendientes.add(fn);return ()=>pendientes.delete(fn);}
    })
  });
  const iluminadas=()=>p.casillas.filter(b=>b['data-sonando']!=null);
  p.eco.onclick();
  assert.equal(iluminadas().length,1);
  const primera=iluminadas()[0];
  assert.equal(notas.length,1);
  p.boton.onclick();
  assert.equal(pendientes.size,0);
  p.eco.onclick();
  assert.equal(iluminadas().length,3);
  assert.ok(iluminadas().includes(primera));
  assert.equal(notas[0],notas[1]);
  assert.ok(p.casillas.every(b=>b['aria-pressed']==='false'));
  primera.onclick();
  assert.equal(iluminadas().length,0);
  assert.equal(pendientes.size,0);
  p.eco.onclick();
  const [pendiente]=pendientes;
  p.cerrar();
  pendiente();
  assert.equal(pendientes.size,0);
  assert.equal(iluminadas().length,0);
});

test('cerrar al observar, marcar o revisar invalida incluso los manejadores anteriores', () => {
  for (const fase of ['mirar', 'marcar', 'revisar']) {
    const { casillas, boton, estrellas, resultados, cerrar } = partida();
    const objetivo = estrellas();
    if (fase !== 'mirar') boton.onclick();
    if (fase === 'revisar') {
      objetivo.forEach(b => b.onclick());
      boton.onclick();
    }
    const avanzar = boton.onclick, tocar = casillas[0].onclick;
    const antes = casillas.map(b => b.innerHTML);
    cerrar();
    cerrar();
    assert.equal(boton.onclick, null);
    assert.ok(casillas.every(b => !b.onclick && !b.onkeydown));
    avanzar();
    tocar();
    assert.deepEqual(casillas.map(b => b.innerHTML), antes);
    assert.deepEqual(resultados, []);
  }
});
