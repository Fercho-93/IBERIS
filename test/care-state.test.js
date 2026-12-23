const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const IB = require('../js/data.js');
const values = new Map();
const localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
for (const name of ['companion', 'state', 'care-state']) {
  const file = require.resolve('../js/' + name + '.js');
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { IB, localStorage }, { filename: file });
}

function companion(species = 'lince') {
  const c = IB.newCreature(species, 'Nube');
  c.caracter = 'afectuoso';
  c.ultimo = 0;
  return c;
}

test('la merienda conserva su preferencia individual en partidas nuevas y anteriores', () => {
  for (const half of [false, true]) {
    const c = companion();
    delete c.gustos;
    IB.initCompanion(c);
    assert.equal(typeof IB.carePreferences(c).half, 'boolean');
    c.gustos.panPartido = half;
    c.nec.hambre = 30;
    assert.equal(IB.careSession(c, 'comer')({ half: !half }, 0).discovered, false);
    assert.equal(c.nec.hambre, 60);
    const feed = IB.careSession(c, 'comer');
    const result = feed({ half }, 0);
    assert.equal(result.discovered, true);
    assert.equal(result.bond, 0);
    assert.equal(feed({ half }, 0).ok, false);
    assert.equal(c.nec.hambre, 90);
    assert.equal(c.nec.higiene, 82);
    assert.ok(IB.save(c));
    const prefs = IB.carePreferences(IB.initCompanion(IB.load()));
    assert.equal(prefs.halfKnown, true);
    assert.equal(prefs.half, half);
  }
});

test('descubrir una zona en la segunda pasada no duplica el vínculo ni la alegría', () => {
  for (const [species, zone] of Object.entries({ lince: 'cheek', buho: 'head', toro: 'body' })) {
    const c = companion(species);
    const pet = part => IB.careSession(c, 'pet')({ zone: part }, 0);
    assert.equal(IB.carePreferences(c).zone, zone);
    assert.equal(pet(zone === 'cheek' ? 'body' : 'cheek').discovered, false);
    assert.equal(c.vinculo, 4);
    assert.equal(pet(zone).discovered, true);
    assert.equal(pet(zone).discovered, false);
    assert.equal(c.nec.alegria, 82);
    assert.equal(c.vinculo, 4);
    IB.save(c);
    assert.equal(IB.carePreferences(IB.initCompanion(IB.load())).zoneKnown, true);
  }
});

test('abrir una escena y retirarse no toca las necesidades ni inicia el intervalo', () => {
  const c = companion();
  const original = JSON.stringify(c);
  for (const action of ['pet', 'comer', 'jugar', 'lavar', 'curar', 'dormir']) IB.careSession(c, action);
  assert.equal(JSON.stringify(c), original);
});

test('volver a validar al confirmar evita comer de más, jugar sin energía y curar sin necesidad', () => {
  for (const [action, need, value] of [['comer', 'hambre', 96], ['jugar', 'energia', 9], ['curar', 'salud', 60]]) {
    const c = companion();
    c.nec.salud = 59;
    assert.equal(IB.careBlock(c, action), '');
    const finish = IB.careSession(c, action);
    c.nec[need] = value;
    const before = JSON.stringify(c);
    assert.equal(finish({}, 0).ok, false);
    assert.equal(JSON.stringify(c), before);
  }
  const c = companion();
  c.nec.energia = 10;
  assert.equal(IB.careSession(c, 'jugar')({}, 60000).ok, false);
  assert.equal(c.xp, 0);
  assert.equal(c.nec.energia, 9.5);
});

test('solo la primera devolución da XP, cambia necesidades y anuncia la evolución', () => {
  const c = companion('buho');
  c.caracter = 'inquieto';
  c.nivel = 4;
  c.xp = IB.xpNext(c) - 2;
  c.nec.energia = 10;
  const play = IB.careSession(c, 'jugar');
  const first = play({}, 0);
  assert.equal(first.ups, 1);
  assert.ok(first.evolved);
  assert.match(first.message, /evolucionado a Joven/);
  assert.equal(first.bond, 5);
  assert.equal(c.nec.alegria, 100);
  assert.equal(c.nec.energia, 0);
  assert.equal(c.nec.hambre, 75);
  assert.equal(c.ultimaAventura, 'jugar');
  const after = JSON.stringify(c);
  const second = play({}, 65000);
  assert.ok(second.ok && second.replayed);
  assert.equal(JSON.stringify(c), after);
});

test('el último aclarado quita las manchas y un cepillado posterior no resta alegría', () => {
  const c = companion('toro');
  c.nec.higiene = 55;
  c.ultimaAventura = 'entrenar';
  assert.equal(IB.careSession(c, 'lavar')({}, 0).brush, false);
  assert.equal(c.nec.higiene, 100);
  assert.equal(c.nec.alegria, 78);
  assert.equal(c.ultimaAventura, undefined);
  assert.equal(IB.careSession(c, 'lavar')({}, 0).brush, true);
  assert.equal(c.nec.alegria, 78);
  assert.equal(c.vinculo, 2);
});

test('la hoja de luz recupera la salud y da vínculo al confirmar una sola vez', () => {
  const c = companion();
  c.nec.salud = 12;
  const heal = IB.careSession(c, 'curar');
  assert.equal(heal({}, 0).bond, 4);
  assert.equal(heal({}, 0).ok, false);
  assert.equal(c.nec.salud, 52);
  assert.equal(c.nec.alegria, 75);
});

test('las invitaciones responden al carácter y edad sin ocultar una necesidad urgente', () => {
  const c = companion('toro');
  assert.match(IB.careInvitation(c), /Acaríciame/);
  c.caracter = 'curioso';
  assert.match(IB.careInvitation(c), /pan/);
  c.caracter = 'inquieto';
  const lines = [1, 5, 10].map(level => {
    c.nivel = level;
    return IB.careInvitation(c);
  });
  assert.equal(new Set(lines).size, 3);
  c.nec.hambre = 10;
  assert.match(IB.careInvitation(c), /hambre/);
});

test('una criatura dormida no recibe cuidados y despertarla no da vínculo', () => {
  const c = companion();
  assert.equal(IB.careSession(c, 'dormir')({}, 0).bond, 2);
  assert.equal(c.durmiendo, true);
  for (const action of ['pet', 'comer', 'jugar', 'lavar', 'curar']) {
    assert.equal(IB.careSession(c, action)({}, 0).ok, false);
  }
  assert.equal(IB.careSession(c, 'dormir')({}, 60000).bond, 0);
  assert.equal(c.nec.energia, 93);
  assert.equal(c.vinculo, 2);
  assert.equal(c.durmiendo, false);
});

test('si se despierta durante el gesto, levantar la luz no vuelve a acostarlo', () => {
  const c = companion();
  c.durmiendo = true;
  c.nec.energia = 70;
  const wake = IB.careSession(c, 'dormir');
  const result = wake({}, 20 * 60000);
  assert.equal(c.durmiendo, false);
  assert.equal(result.bond, 0);
  assert.equal(c.nec.energia, 95);
  assert.equal(c.nec.hambre, 68);
  assert.equal(c.nec.alegria, 72);
  assert.equal(c.nec.higiene, 84);
});

test('al volver de la pausa todas las necesidades coinciden con la simulación a intervalos de 15 segundos', () => {
  for (const [energia, hambre, higiene, salud, durmiendo, steps] of [
    [70, 80, 90, 100, true, 80],
    [0, 40, 35, 0, true, 320],
    [4, 17, 18, 99.9, true, 132],
    [16, 23, 23, 99, false, 120],
    [55, 90, 90, 60, true, 360],
  ]) {
    const offline = companion();
    Object.assign(offline.nec, { energia, hambre, higiene, salud });
    offline.durmiendo = durmiendo;
    const live = structuredClone(offline);
    IB.tick(offline, steps * 15000);
    for (let i = 1; i <= steps; i++) IB.tick(live, i * 15000);
    assert.equal(offline.durmiendo, live.durmiendo);
    for (const key of Object.keys(offline.nec)) {
      assert.ok(Math.abs(offline.nec[key] - live.nec[key]) < 1e-8, key);
    }
  }
});
