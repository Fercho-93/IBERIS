const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const IB = require('../js/data.js');
for (const name of ['companion', 'state', 'poses', 'training', 'disciplinas', 'sprites']) {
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
      for (const stage of Object.keys(IB.STAGE_NAMES)) {
        const pose = IB.poseFor(species, stage, mood);
        assert.ok(pose);
        assert.equal(!!pose.eyes, mood !== 'dormido');
        const file = ['img/' + species, stage, mood].join('-') + '.webp';
        assert.ok(fs.existsSync(path.join(__dirname, '..', file)));
        const html = IB.sprite(species, mood, stage);
        assert.ok(html.includes('data-species="' + species + '"'));
        assert.ok(html.includes('data-mood="' + mood + '"'));
        assert.ok(html.includes(file));
      }
    }
  });

  test(sp.especial.nombre + ' tiene un minijuego de su especialidad', () => {
    assert.equal(IB.disciplinas.filter(g => g.stat === sp.especial.stat).length, 1);
  });
}

test('actualizar una partida anterior conserva la criatura y su carácter al recargar', () => {
  const c = { nombre: 'Doñana', especie: 'lince', nivel: 8, xp: 33, stats: { fuerza: 12 } };
  const old = structuredClone(c);
  IB.initCompanion(c);
  for (const key of Object.keys(old)) assert.deepEqual(c[key], old[key]);
  assert.ok(IB.NATURES[c.caracter]);
  const loaded = IB.initCompanion(JSON.parse(JSON.stringify(c)));
  assert.equal(loaded.caracter, c.caracter);
  assert.equal(loaded.vinculo, 0);
});

test('la actividad preferida suma más vínculo, con un intervalo por actividad y un máximo', () => {
  for (const [id, nature] of Object.entries(IB.NATURES)) {
    const c = IB.newCreature('toro', 'Roble');
    c.caracter = id;
    const favorite = nature.favorite;
    const gain = IB.bond(c, favorite, 0);
    assert.equal(gain, favorite === 'pet' ? 4 : 5);
    assert.equal(IB.bond(c, favorite, 59999), 0);
    assert.equal(IB.bond(c, 'comer', 100), 3);
    const reloaded = IB.initCompanion(JSON.parse(JSON.stringify(c)));
    assert.equal(IB.bond(reloaded, favorite, 60000), gain);
    reloaded.vinculo = 99;
    assert.equal(IB.bond(reloaded, 'curar'), 1);
    assert.equal(reloaded.vinculo, 100);
  }
});

test('el sueño y las acciones bloqueadas no regalan puntos de vínculo', () => {
  const c = IB.newCreature('buho', 'Sol');
  assert.equal(IB.bond(c, 'dormir'), 0);
  c.durmiendo = true;
  assert.equal(IB.bond(c, 'dormir'), 2);
  assert.equal(IB.bond(c, 'pet'), 0);
  assert.equal(IB.bond(c, 'jugar'), 0);
});

test('la confianza reduce el consumo de energía del entrenamiento', () => {
  for (const [vinculo, cost] of [[0,12],[49,12],[50,11],[79,11],[80,10],[100,10]]) {
    assert.equal(IB.trainingCost({ vinculo }), cost);
  }
});

test('el aspecto responde a la práctica y excluye las mejoras automáticas de nivel', () => {
  const c = IB.newCreature('lince', 'Niebla');
  c.stats.mente++;
  assert.match(IB.sprite(c.especie, 'normal', IB.stage(c), c), /data-coat="natural"/);
  for (let level = 2; level <= 10; level++) {
    IB.gainXP(c, IB.xpNext(c));
    assert.equal(IB.stage(c), level >= 10 ? 'adulto' : level >= 5 ? 'joven' : 'cria');
    assert.equal(IB.coat(c), 'mente');
  }
  assert.match(IB.sprite(c.especie, 'feliz', IB.stage(c), c), /data-coat="mente"/);
  c.stats.agilidad++;
  assert.equal(IB.coat(c), 'natural');
  c.stats.agilidad++;
  assert.equal(IB.coat(c), 'agilidad');
});
