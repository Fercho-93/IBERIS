// Simular la vista web y el puente de Capacitor sin depender de un iPhone.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

async function app(plugins, local = new Map(), blocked = false) {
  const document = Object.assign(new EventTarget(), {hidden: false});
  const window = new EventTarget();
  const IB = {};
  const creature = {nombre:'Ascua', especie:'lince', xp:12, nec:{hambre:80, energia:90, alegria:70, higiene:75}};
  const events = [];
  window.location = { reload: () => events.push('reload') };
  for (const name of ['pause','resume','power','cancel-gesture']) {
    document.addEventListener('iberis:'+name, () => events.push(name));
  }
  const localStorage = {
    getItem: key => local.get(key) ?? null,
    setItem(key, value) {
      if (blocked) throw Error('Sin cuota');
      local.set(key, value);
    },
    removeItem: key => local.delete(key)
  };
  const listeners = {};
  if (plugins) {
    const addListener = (name, fn) => { listeners[name] = fn; };
    if (plugins.IberisDevice) plugins.IberisDevice.addListener = addListener;
    window.Capacitor = {isNativePlatform:()=>true, Plugins:{App:{addListener}, ...plugins}};
  }
  const scope = vm.createContext({window, document, Event, localStorage, IB, performance:{now:()=>1000}});
  for (const file of ['native', 'state']) {
    const path = require.resolve('../js/'+file);
    vm.runInContext(fs.readFileSync(path, 'utf8'), scope, {filename:path});
  }
  await IB.nativeInit({getCreature:()=>creature, onResume:()=>events.push('render')});
  const hidden = value => {
    document.hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const storage = (key = IB.SAVE_KEY) => window.dispatchEvent(Object.assign(new Event('storage'), { key }));
  return {IB, window, events, local, listeners, creature, hidden, storage};
}

test('pagehide guarda en el navegador y espera a que la pestaña vuelva a ser visible', async () => {
  const {IB,window,events,creature,hidden} = await app();
  creature.xp = 44;
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(IB.load().xp, 44);
  hidden(true);
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(IB.paused, true);
  hidden(false);
  assert.deepEqual(events, ['cancel-gesture','pause','resume','render']);
});

test('la caché de navegación recupera el progreso de otra pestaña incluso sin evento storage', async () => {
  const a = await app();
  a.window.dispatchEvent(new Event('pagehide'));
  const b = await app(undefined, a.local);
  const updated = b.IB.load();
  updated.xp += 35;
  b.IB.save(updated);
  a.window.dispatchEvent(new Event('pageshow'));
  a.window.dispatchEvent(new Event('pagehide'));
  a.storage();
  assert.deepEqual(a.events, ['cancel-gesture','pause','reload']);
  const fresh = await app(undefined, a.local);
  assert.equal(fresh.IB.load().xp, updated.xp);
  fresh.IB.save(fresh.IB.load());
  b.storage();
  assert.deepEqual(b.events, []);
});

test('una pestaña oculta no recupera la partida que otra ha eliminado', async () => {
  const a = await app();
  a.hidden(true);
  const b = await app(undefined, a.local);
  assert.equal(b.IB.load().nombre, a.creature.nombre);
  await b.IB.reset();
  a.storage();
  assert.deepEqual(a.events, ['cancel-gesture','pause']);
  assert.equal(a.IB.save(a.creature), false);
  a.hidden(false);
  a.window.dispatchEvent(new Event('pageshow'));
  assert.deepEqual(a.events, ['cancel-gesture','pause','reload']);
  assert.equal(a.local.has(a.IB.SAVE_KEY), false);
});

test('un guardado externo se protege antes de recibir storage y solo recarga una vez', async () => {
  const a = await app();
  a.IB.save(a.creature);
  const b = await app(undefined, a.local);
  const updated = b.IB.load();
  updated.xp++;
  b.IB.save(updated);
  a.storage('iberis_haptics_v1');
  assert.deepEqual(a.events, []);
  assert.equal(a.IB.save(a.creature), false);
  await a.IB.reset();
  assert.equal(b.IB.load().xp, updated.xp);
  a.storage();
  a.storage();
  a.hidden(true);
  assert.deepEqual(a.events, ['reload']);
  assert.equal(b.IB.load().xp, updated.xp);
});

test('una adopción externa actualiza la pantalla de inicio y borrar el almacenamiento se detecta', async () => {
  const a = await app();
  assert.equal(a.IB.load(), null);
  const b = await app(undefined, a.local);
  b.IB.save(b.creature);
  a.storage();
  assert.deepEqual(a.events, ['reload']);
  b.local.clear();
  b.storage(null);
  assert.deepEqual(b.events, ['reload']);
});

test('UIKit y WKWebView provocan una sola copia y cancelan el aviso pendiente al reanudar', async () => {
  const copies = [], notices = [];
  const permissions = Promise.withResolvers();
  const {IB,events,listeners,hidden,creature} = await app({
    Preferences: {get:async()=>({}), set:async v=>copies.push(v.value)},
    LocalNotifications: {cancel:async()=>{}, checkPermissions:()=>permissions.promise,
      schedule:async v=>notices.push(v)}
  });
  creature.xp = 75;
  listeners.appStateChange({isActive:false});
  hidden(true);
  assert.equal(IB.load().xp, 75);
  assert.deepEqual(copies, [JSON.stringify(creature)]);
  hidden(false);
  assert.ok(IB.paused);
  listeners.appStateChange({isActive:true});
  permissions.resolve({display:'granted'});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(notices, []);
  assert.deepEqual(events, ['cancel-gesture','pause','resume','render']);
});

test('una copia nativa tardía y la salida tras reiniciar no resucitan la partida', async () => {
  const saved = Promise.withResolvers();
  const operations = [];
  const {IB,creature,window,local} = await app({
    Preferences: {get:async()=>({}), set:()=>saved.promise.then(()=>operations.push('guardar')),
      remove:async()=>operations.push('borrar')}
  });
  IB.save(creature);
  const reset = IB.reset();
  assert.equal(IB.load(), null);
  assert.equal(IB.save(creature), false);
  saved.resolve();
  await reset;
  window.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(operations, ['guardar','borrar']);
  assert.equal(local.has(IB.SAVE_KEY), false);
});

test('el borrado interrumpido impide restaurar la copia obsoleta al abrir de nuevo', async () => {
  const Preferences = {get:async()=>({value:'{"especie":"toro"}'}), remove:async()=>{throw Error();}};
  const {IB,local} = await app({Preferences});
  assert.equal(IB.load().especie, 'toro');
  await IB.reset();
  const next = await app({Preferences},local);
  assert.equal(next.IB.load(), null);
});

test('el final de un borrado nativo pendiente respeta una adopción posterior', async () => {
  const removed = Promise.withResolvers();
  const Preferences = {get:async()=>({value:'{"especie":"toro"}'}), remove:()=>removed.promise, set:async()=>{}};
  const a = await app({Preferences});
  const reset = a.IB.reset();
  const b = await app({Preferences}, a.local);
  assert.equal(b.IB.load(), null);
  b.IB.save(b.creature);
  removed.resolve();
  await reset;
  assert.equal(b.IB.load().nombre, b.creature.nombre);
});

test('reiniciar libera la copia local incluso sin cuota para escribir la marca de borrado', async () => {
  const local = new Map([['iberis_save_v1','{"especie":"toro"}']]);
  const Preferences = {get:async()=>({}), remove:async()=>{}};
  const a = await app({Preferences}, local, true);
  await a.IB.reset();
  const b = await app({Preferences}, local);
  assert.equal(b.IB.load(), null);
});

test('Preferences restaura y guarda al salir aunque se haya agotado la cuota de la vista web', async () => {
  let value = '{"especie":"toro","xp":42}';
  const {IB,hidden,creature} = await app({
    Preferences: {get:async()=>({value}), set:async input=>{value=input.value;}}
  },new Map(),true);
  assert.equal(IB.load().xp,42);
  hidden(true);
  assert.equal(value,JSON.stringify(creature));
  assert.equal(IB.load().especie,'lince');
});

test('el arranque elige la copia más reciente cuando una escritura quedó pendiente', async () => {
  const game = time => JSON.stringify({especie:'lince',ultimo:time});
  const Preferences = {get:async()=>({value:game(20)})};
  for (const time of [10,30]) {
    const local = new Map([['iberis_save_v1',game(time)]]);
    const {IB} = await app({Preferences},local,true);
    assert.equal(IB.load().ultimo,Math.max(time,20));
  }
});

test('el motor háptico limita pulsos, respeta la pausa y conserva la preferencia del usuario', async () => {
  const pulses = [];
  const IberisDevice = {
    power:async()=>({thermal:'fair',lowPower:true,haptics:true}),
    playHaptic:async({kind})=>pulses.push(kind), stopHaptics:async()=>pulses.push('parar')
  };
  const {IB,events,local,listeners,hidden} = await app({IberisDevice});
  assert.ok(IB.power.lowPower);
  await IB.haptic('light');
  await IB.haptic('light');
  await IB.haptic('success');
  listeners.powerChange({thermal:'critical',lowPower:true,haptics:true});
  await IB.haptic('success');
  listeners.powerChange({thermal:'nominal',lowPower:false,haptics:true});
  assert.deepEqual(events,['power','power','power']);
  hidden(true);
  await IB.haptic('error');
  hidden(false);
  IB.setHapticsEnabled(false);
  const next = await app({IberisDevice},local);
  assert.equal(next.IB.hapticsEnabled(),false);
  await next.IB.haptic();
  assert.deepEqual(pulses,['light','success','parar']);
});

test('si Core Haptics se interrumpe, Capacitor mantiene los golpes y avisos', async () => {
  const pulses = [];
  const {IB} = await app({
    IberisDevice: {power:async()=>({thermal:'nominal',lowPower:false,haptics:true}),
      playHaptic:async()=>{throw Error();}},
    Haptics: {impact:async({style})=>pulses.push(style),notification:async({type})=>pulses.push(type)}
  });
  await IB.haptic('medium');
  await IB.haptic('warning');
  assert.deepEqual(pulses,['MEDIUM','WARNING']);
});
