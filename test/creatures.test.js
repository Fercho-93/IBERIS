const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const IB = require('../js/data.js');
for (const name of ['state', 'poses', 'training', 'sprites']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', name + '.js'), 'utf8'), { IB });
}

test('la primera caricia funciona en partidas anteriores y se recuerda al recargar', () => {
  const c = IB.newCreature('lince', 'Jara');
  assert.equal(IB.pet(c, 0), 2);
  assert.equal(c.nec.alegria, 82);
  const loaded = JSON.parse(JSON.stringify(c));
  assert.equal(IB.pet(loaded, 59999), 0);
  assert.equal(IB.pet(loaded, 60000), 2);
  assert.equal(loaded.nec.alegria, 84);
  assert.equal(loaded.xp, 0);
});

test('la caricia respeta el sueño y el máximo de alegría', () => {
  const c = IB.newCreature('buho', 'Luna');
  c.durmiendo = true;
  assert.equal(IB.pet(c), 0);
  assert.equal(c.ultimaCaricia, undefined);
  c.durmiendo = false;
  c.nec.alegria = 99;
  assert.equal(IB.pet(c), 1);
  assert.equal(c.nec.alegria, 100);
});

for (const [species, sp] of Object.entries(IB.SPECIES)) {
  test(sp.nombre + ' tiene arte y articulaciones para cada estado', () => {
    for (const mood of ['normal', 'feliz', 'triste', 'enfermo', 'dormido']) {
      const pose = IB.poses[species][mood];
      assert.ok(pose);
      assert.equal(!!pose.eyes, mood !== 'dormido');
      const file = 'img/' + species + '-cria-' + mood + '.webp';
      assert.ok(fs.existsSync(path.join(__dirname, '..', file)));
      for (const stage of Object.keys(IB.STAGE_NAMES)) {
        const html = IB.sprite(species, mood, stage);
        assert.ok(html.includes('data-species="' + species + '"'));
        assert.ok(html.includes('data-mood="' + mood + '"'));
        assert.ok(html.includes(file));
      }
    }
  });

  test(sp.especial.nombre + ' tiene un minijuego de su especialidad', () => {
    assert.equal(IB.GAMES.filter(g => g.stat === sp.especial.stat).length, 1);
  });
}
