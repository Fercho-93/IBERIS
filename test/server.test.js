// Pruebas del servidor de combates: emparejamiento, salas, turnos, abandono e inactividad.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { io: ioc } = require('socket.io-client');
const { createServer, cleanCreature } = require('../server/index.js');

let srv, url;
const sockets = [];
before(async () => {
  srv = createServer({ turnTime: 1, graceMs: 100, afkLimit: 2 });
  await new Promise((r) => srv.server.listen(0, r));
  url = `http://localhost:${srv.server.address().port}`;
});
after(() => { sockets.forEach((s) => s.disconnect()); srv.io.close(); srv.server.close(); });

const creature = (nombre, especie = 'lince', nivel = 3) => ({
  nombre, especie, nivel, stats: { fuerza: 6, agilidad: 6, mente: 6, defensa: 6 }, nec: { hambre: 80, energia: 80, alegria: 80, higiene: 80 },
});
function client() {
  const s = ioc(url, { transports: ['websocket'], reconnection: false });
  sockets.push(s);
  return s;
}
const once = (s, ev) => new Promise((r) => s.once(ev, r));

// Juega eligiendo siempre un movimiento hasta que acabe el combate.
function autoplay(s, move = 'basico') {
  return new Promise((resolve) => {
    let turn = 1;
    s.on('start', (d) => { turn = d.turn; s.emit('move', { m: move, turn }); });
    s.on('round', (r) => {
      if (r.over) return resolve(r);
      turn = r.turn;
      s.emit('move', { m: move, turn });
    });
  });
}

test('cleanCreature rechaza datos inválidos y limpia el nombre', () => {
  assert.equal(cleanCreature({ especie: 'dragon', nivel: 1, stats: {} }), null);
  assert.equal(cleanCreature({ ...creature('X'), nivel: 0 }), null);
  assert.equal(cleanCreature({ ...creature('X'), stats: { fuerza: 9999, agilidad: 1, mente: 1, defensa: 1 } }), null);
  assert.equal(cleanCreature(creature('<b>Malo</b>')).nombre, 'bMalo/b');
});

test('dos jugadores en cola se emparejan y juegan hasta el final', async () => {
  const a = client(), b = client();
  const ra = autoplay(a), rb = autoplay(b);
  const sa = once(a, 'start'), sb = once(b, 'start');
  a.emit('queue', creature('Ana', 'lince'));
  await once(a, 'waiting');
  b.emit('queue', creature('Beto', 'toro'));
  const [da, db] = await Promise.all([sa, sb]);
  assert.deepEqual([da.you, db.you].sort(), [0, 1]);
  assert.equal(da.fighters[1 - da.you].nombre, 'Beto');
  const [fa, fb] = await Promise.all([ra, rb]);
  assert.equal(fa.winner, fb.winner);
  assert.ok(fa.state.hp.some((h) => h === 0), 'alguien debe quedar sin PS');
});

test('sala privada: crear, unirse con código y error con código falso', async () => {
  const host = client(), guest = client(), wrong = client();
  host.emit('createRoom', creature('Host', 'buho'));
  const { code } = await once(host, 'roomCreated');
  assert.match(code, /^[A-Z0-9]{5}$/);

  wrong.emit('joinRoom', { code: 'ZZZZZ', creature: creature('Nadie') });
  const err = await once(wrong, 'errorMsg');
  assert.match(err.msg, /sala/);

  const sh = once(host, 'start'), sg = once(guest, 'start');
  guest.emit('joinRoom', { code: code.toLowerCase(), creature: creature('Guest', 'toro') });
  const [dh, dg] = await Promise.all([sh, sg]);
  assert.equal(dh.fighters[1 - dh.you].nombre, 'Guest');
  assert.equal(dg.fighters[1 - dg.you].nombre, 'Host');
  host.disconnect(); guest.disconnect();
});

test('si un jugador se desconecta, el otro gana por abandono', async () => {
  const a = client(), b = client();
  const sb = once(b, 'start');
  a.emit('queue', creature('A'));
  await once(a, 'waiting');
  b.emit('queue', creature('B'));
  await sb;
  const left = once(b, 'opponentLeft');
  a.disconnect();
  const info = await left;
  assert.equal(info.reason, 'desconexión');
});

test('movimientos de un turno equivocado se ignoran y la inactividad hace perder', async () => {
  const a = client(), b = client();
  const sa = once(a, 'start'), sb = once(b, 'start');
  a.emit('queue', creature('Activo'));
  await once(a, 'waiting');
  b.emit('queue', creature('Dormilón'));
  const [da] = await Promise.all([sa, sb]);
  a.emit('move', { m: 'basico', turn: 99 }); // turno incorrecto: ignorado
  let turn = da.turn;
  a.on('round', (r) => { if (!r.over) { turn = r.turn; a.emit('move', { m: 'defender', turn }); } });
  a.emit('move', { m: 'defender', turn });
  const left = await once(a, 'opponentLeft');
  assert.equal(left.reason, 'inactividad');
});
