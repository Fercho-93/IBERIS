const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const IB = {};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/encargos'), 'utf8'), { IB });
const creature = especie => ({ especie, nec: { energia: 11 }, xp: 2, vinculo: 34 });
const saved = c => JSON.parse(JSON.stringify(c));

test('Las dos zarzas abren un único paso y la primera determina el camino', () => {
  const c = creature('lince'), game = IB.errandRound(c);
  assert.equal(game.choose(1), true);
  assert.equal(game.choose(1), false);
  assert.equal(game.done, false);
  assert.deepEqual(c, creature('lince'));
  assert.equal(game.choose(0), true);
  assert.equal(game.done, true);
  assert.equal(game.choose(0), false);
  assert.deepEqual(saved(c), { ...creature('lince'), encargos: { veces: 1, recuerdos: [1], ultimo: 1 } });
});

test('El búho sólo entrega la carta después de ambos pliegues y admite cualquiera de las casas', () => {
  let c = creature('buho');
  for (const window of [3, 2, 3]) {
    const game = IB.errandRound(c);
    assert.equal(game.choose(window), false);
    assert.ok(game.choose(1));
    assert.equal(game.choose(window), false);
    assert.ok(game.choose(0));
    assert.ok(game.accepts(2) && game.accepts(3));
    assert.ok(game.choose(window));
    assert.equal(game.choose(window === 2 ? 3 : 2), false);
    c = saved(c);
  }
  assert.deepEqual(c, { ...creature('buho'), encargos: { veces: 3, recuerdos: [1, 0], ultimo: 1 } });
});

test('Un surco a medias se puede abandonar sin gastar recursos ni desbloquear recuerdos', () => {
  const c = creature('toro');
  const first = IB.errandRound(c);
  first.choose(0);
  first.choose(1);
  assert.deepEqual(c, creature('toro'));
  for (const sequence of [[2,0,1], [1,2,0], [1,0,2], [0,1,2]]) {
    const next = IB.errandRound(c);
    for (const i of sequence) assert.ok(next.choose(i));
    assert.equal(c.encargos.ultimo, sequence[0]);
  }
  assert.deepEqual(saved(c), { ...creature('toro'), encargos: { veces: 4, recuerdos: [2,1,0], ultimo: 0 } });
});

test('No se completa un encargo durante el sueño ni con pasos desconocidos', () => {
  const c = creature('lince');
  const game = IB.errandRound(c);
  for (const i of [-1, 2, 0.1, '0', null]) assert.equal(game.choose(i), false);
  assert.ok(game.choose(0));
  c.durmiendo = true;
  assert.equal(game.choose(1), false);
  assert.equal(c.encargos, undefined);
});

test('Los recuerdos inválidos o duplicados se descartan al terminar el siguiente encargo', () => {
  const c = creature('buho');
  c.encargos = { veces: -1, recuerdos: [null, 8, 0, '1', 0], ultimo: 'inventado' };
  const game = IB.errandRound(c);
  for (const i of [0, 1, 3]) assert.ok(game.choose(i));
  assert.deepEqual(saved(c).encargos, { veces: 1, recuerdos: [0,1], ultimo: 1 });
});

test('el compañero sugiere recuerdos nuevos sin modificar el guardado al abrir o abandonar', () => {
  for (const especie of ['lince','buho','toro']) {
    const c=creature(especie);
    assert.equal(IB.errandRound(c).clue,null);
    c.encargos={veces:2,recuerdos:[0],ultimo:0};
    const before=saved(c);
    const game=IB.errandRound(c);
    assert.equal(game.clue,1);
    assert.ok(game.choose(1));
    assert.equal(game.together,false);
    assert.deepEqual(c,before);
    assert.equal(IB.errandRound(c).clue,1);
  }
});

test('se puede seguir una pista o elegir otra ruta, conservando el historial y la decisión real', () => {
  for (const [especie,directo,desvio] of [
    ['lince',[1,0],[0,1]], ['buho',[0,1,3],[1,0,2]], ['toro',[1,0,2],[0,2,1]]
  ]) {
    for (const seguir of [true,false]) {
      const c=creature(especie);
      c.encargos={veces:1,recuerdos:[0],ultimo:0};
      const game=IB.errandRound(c);
      for (const i of seguir?directo:desvio) assert.ok(game.choose(i));
      assert.equal(game.together,seguir);
      assert.deepEqual(saved(c).encargos,{veces:2,recuerdos:seguir?[0,1]:[0],ultimo:seguir?1:0});
      assert.equal(c.nec.energia,11);
      assert.equal(c.vinculo,34);
    }
  }
});

test('con el jardín completo, la señal alterna entre flores sin duplicar la colección', () => {
  const c=creature('toro');
  c.encargos={veces:7,recuerdos:[0,1,2],ultimo:2};
  for (const i of [0,1,2]) {
    const game=IB.errandRound(c);
    assert.equal(game.clue,i);
    for (const step of [i,(i+1)%3,(i+2)%3]) game.choose(step);
    assert.ok(game.together);
  }
  assert.deepEqual(saved(c).encargos,{veces:10,recuerdos:[0,1,2],ultimo:2});
});
