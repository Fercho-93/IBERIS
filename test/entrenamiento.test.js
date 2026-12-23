const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const IB = { ...require('../js/data') };
for (const name of ['companion', 'state', 'training', 'disciplinas', 'reto-lince', 'reto-buho', 'reto-toro']) {
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/' + name), 'utf8'), { IB });
}

for (const [species, sp] of Object.entries(IB.SPECIES)) {
  const [challenge, ...common] = IB.gamesFor(species);
  test(sp.nombre + ' tiene su propio reto y conserva las cuatro vías de entrenamiento', () => {
    assert.equal(challenge.stat, sp.especial.stat);
    assert.equal(typeof challenge.play, 'function');
    assert.deepEqual(new Set(common.map(g => g.stat)), new Set(Object.keys(sp.base)));
    assert.equal(new Set(IB.gamesFor(species).map(g => g.id)).size, 5);
    for (const other of Object.keys(IB.SPECIES)) {
      if (other !== species) assert.ok(!IB.gamesFor(other).some(g => g.id === challenge.id));
    }
  });

  test(sp.nombre + ' recibe los puntos del reto una sola vez, incluso si sube de nivel', () => {
    for (const [score, gain] of [[0, 0], [.29, 0], [.3, 1], [.6, 2], [.9, 3], [1, 3]]) {
      const c = IB.newCreature(species, 'Prueba');
      c.vinculo = 80;
      c.xp = IB.xpNext(c) - 5;
      c.ultimo = Date.now() + 1000;
      let finish, rewards = 0, stopped = false;
      const stop = IB.train(c, { ...challenge, play: (_, fn) => {
        finish = fn;
        return () => { stopped = true; };
      } }, null, result => {
        rewards++;
        assert.equal(result.gain, gain);
        assert.equal(result.ups, 1);
        assert.equal(result.before, sp.base[challenge.stat]);
      });
      finish(score, 'Fin');
      finish(1, 'Fin');
      stop();
      assert.equal(stopped, true);
      assert.equal(rewards, 1);
      assert.deepEqual({ ...c.stats }, { ...sp.base, [challenge.stat]: sp.base[challenge.stat] + gain + 1 });
      assert.equal(c.nec.energia, 80);
      assert.equal(c.nec.hambre, 74);
      assert.equal(c.xp, Math.round(score * 15));
      assert.equal(IB.coat(c), gain ? challenge.stat : 'natural');
    }
  });
}

test('salir antes del resultado no altera la partida aunque llegue una respuesta tardía', () => {
  const c = IB.newCreature('toro', 'Roble');
  const before = structuredClone(c);
  let finish;
  const stop = IB.train(c, { stat: 'defensa', play: (_, fn) => {
    finish = fn;
    return () => {};
  } }, null, assert.fail);
  stop();
  finish(1, 'Tarde');
  assert.deepEqual(structuredClone(c), before);
});
