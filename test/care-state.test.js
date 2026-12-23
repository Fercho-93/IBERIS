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
  assert.match(IB.careInvitation(c), /mano/);
  c.caracter = 'curioso';
  assert.match(IB.careInvitation(c), /pan/);
  c.caracter = 'inquieto';
  const lines = [1, 5, 10].map(level => {
    c.nivel = level;
    return IB.careInvitation(c);
  });
  assert.equal(new Set(lines).size, 3);
  c.nec.hambre = 10;
  assert.match(IB.careInvitation(c), /comida/);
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

test('el juego activo coincide con la simulación a intervalos de 15 segundos', () => {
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

test('solo la técnica de cada cuidado entra una vez en el cuaderno y dos distintas abren el ocaso', () => {
  const c = companion();
  delete c.cuaderno;
  IB.initCompanion(c);
  assert.equal(IB.hasDusk(c), false);
  const act = (action, details) => IB.careSession(c, action)(details, 0);
  assert.equal(act('pet', { technique:'corte' }).learned, false);
  const first = act('pet', { technique:'pulso', zone:'cheek' });
  assert.ok(first.learned && first.discovered && !first.unlocked);
  assert.match(first.message, /Pulso sereno/);
  assert.equal(act('pet', { technique:'pulso' }).learned, false);
  const second = act('lavar', { technique:'manto' });
  assert.ok(second.learned && second.unlocked);
  assert.match(second.message, /Ocaso disponible en Jugar/);
  assert.ok(IB.hasDusk(c));
  assert.equal(act('dormir', { technique:'ocaso' }).unlocked, false);
  assert.equal(act('jugar', { technique:'duo' }).learned, false);
  IB.save(c);
  const loaded = IB.initCompanion(IB.load());
  assert.ok(IB.hasDusk(loaded));
  assert.deepEqual([...loaded.cuaderno], ['pulso','manto','ocaso']);
  loaded.cuaderno = ['pulso', 'pulso', 'desconocida', false];
  IB.initCompanion(loaded);
  assert.equal(IB.hasDusk(loaded), false);
  assert.deepEqual([...loaded.cuaderno], ['pulso']);
});

test('la técnica del corte requiere la presentación preferida y la señal del animal', () => {
  for (const half of [false, true]) {
    const c = companion();
    c.nec.hambre = 20;
    c.gustos.panPartido = half;
    const offer = details => IB.careSession(c, 'comer')(details, 0);
    assert.equal(offer({ half: !half, technique:'corte' }).learned, false);
    assert.equal(offer({ half }).learned, false);
    assert.equal(offer({ half, technique:'corte' }).learned, true);
    assert.deepEqual([...c.cuaderno], ['corte']);
  }
});

test('el juego libre puede enseñar una técnica por especie sin consumir energía ni premiar dos veces', () => {
  const titles = new Set();
  for (const species of ['lince','buho','toro']) {
    const c = companion(species);
    c.nec.energia = 10;
    c.cuaderno.push('manto');
    const play = IB.careSession(c, 'jugar');
    assert.equal(play({}, 0).learned, false);
    const before = JSON.stringify(c);
    const second = play({ technique:'duo' }, 65000);
    assert.ok(second.ok && second.replayed && second.learned && second.unlocked);
    assert.match(second.message,/Ocaso disponible en Jugar/);
    assert.equal(second.bond, 0);
    assert.equal(JSON.stringify({...c, cuaderno:['manto']}), before);
    const title = IB.techniqueTitle(c, 'duo');
    assert.ok(second.message.includes(title));
    titles.add(title);
    assert.equal(play({ technique:'duo' }, 66000).learned, false);
  }
  assert.equal(titles.size, 3);
});

test('una revisión permite aprender sin enfermar ni curar ni gastar un premio de vínculo', () => {
  const c = companion();
  c.nec.salud = 60;
  const before = JSON.stringify(c);
  const result = IB.careSession(c, 'curar')({ technique:'alivio' }, 0);
  assert.ok(result.checkup && result.learned && result.ok);
  assert.equal(result.bond, 0);
  assert.equal(JSON.stringify({...c, cuaderno:[]}), before);
  const exam = IB.careSession(c, 'curar');
  c.nec.salud = 59;
  assert.equal(exam({}, 0).ok, false);
  assert.equal(c.nec.salud, 59);
  assert.equal(IB.careSession(c, 'curar')({}, 0).bond, 4);
  assert.equal(c.nec.salud, 99);
});

test('pausas breves y recargas sucesivas conservan el paso del tiempo y el coste normal', () => {
  for (const asleep of [true,false]) {
    const c = companion();
    c.durmiendo = asleep;
    c.nec.hambre = 22;
    c.nec.energia = 84;
    const live = structuredClone(c);
    for (let i=1; i<=3; i++) {
      IB.tick(live, i*300000);
      IB.rest(c, i*300000);
      assert.equal(JSON.stringify(c),JSON.stringify(live));
    }
  }
});

test('el refugio protege las ausencias largas y respeta el despertar, incluso tras suspensión sin aviso', () => {
  for (const asleep of [true,false]) {
    for (const hours of [4,8,24,168]) {
      const c = companion();
      c.durmiendo = asleep;
      c.nec.energia = 70;
      c.nec.salud = 56;
      const restored = structuredClone(c);
      IB.rest(c,hours*3600000);
      IB.tick(restored,hours*3600000);
      assert.equal(JSON.stringify(c),JSON.stringify(restored));
      assert.ok(!c.durmiendo);
      assert.equal(c.nec.salud,56);
      assert.equal(c.nec.energia,asleep ? 75 : 40);
      assert.equal(c.nec.hambre,asleep ? 36 : 32);
      assert.equal(c.ultimo,hours*3600000);
      assert.equal(IB.careBlock(c,'jugar'),'');
    }
  }
});

test('el refugio conserva las necesidades bajas sin regalar salud ni puntos', () => {
  const c = companion();
  Object.assign(c.nec,{hambre:29,energia:14,alegria:9,higiene:41,salud:12});
  IB.rest(c, 3600000 * 8);
  assert.deepEqual({...c.nec},{hambre:25,energia:14,alegria:9,higiene:25,salud:12});
  assert.equal(c.vinculo,0);
  assert.equal(c.xp,0);
});

test('al volver de la pausa nativa se aplica el refugio antes de renderizar y se evita el aviso de agotamiento', async () => {
  const c = companion();
  const game = { ...IB };
  const document = Object.assign(new EventTarget(), {hidden:false});
  const window = new EventTarget();
  const notices = [];
  window.Capacitor = {isNativePlatform:()=>true, Plugins:{LocalNotifications:{
    cancel:async()=>{},
    checkPermissions:async()=>({display:'granted'}),
    schedule:async({notifications})=>notices.push(...notifications)
  }}};
  const storage = new Map();
  const scope = vm.createContext({ IB:game, document, window, Event, localStorage:{
    getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,value)
  }});
  for (const name of ['native', 'state']) {
    const file = require.resolve('../js/' + name);
    vm.runInContext(fs.readFileSync(file, 'utf8'), scope, { filename:file });
  }
  let resumed;
  await game.nativeInit({getCreature:()=>c, onResume:()=>{resumed={...c.nec};}});
  window.dispatchEvent(new Event('pagehide'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(notices.length,1);
  assert.doesNotMatch(notices[0].body,/agotado|hambre|echa de menos/);
  window.dispatchEvent(new Event('pageshow'));
  assert.deepEqual(resumed, {hambre:32, energia:60, alegria:44, higiene:66, salud:100});
});

test('ensayar conserva el récord sin gastar necesidades, XP ni vínculo',()=>{
  const c=companion('toro');
  const round=IB.rehearsal(c);
  assert.equal(round({technique:'duo'}).ok,false);
  c.cuaderno.push('duo');
  const before=JSON.stringify(c);
  const win={technique:'duo'};
  assert.ok(round(win).record);
  assert.ok(round(win).record);
  assert.equal(round({}).record,false);
  assert.equal(c.mejorSerie,2);
  assert.equal(IB.rehearsal(c)(win).record,false);
  const {mejorSerie,apertura,...rest}=c;
  assert.equal(apertura,2);
  assert.equal(JSON.stringify(rest),before);
  c.durmiendo=true;
  assert.equal(IB.rehearsal(c)(win).ok,false);
});
