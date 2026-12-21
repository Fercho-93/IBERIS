// IBERIS — servidor de combates en tiempo real (Socket.io).
// El servidor es la autoridad: recibe solo los movimientos elegidos, calcula el turno con el motor
// compartido y envía el resultado a los dos jugadores. Así nadie puede trucar el daño desde su móvil.
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const IB = require('../js/data.js');
const Engine = require('../js/engine.js');

const STAT_KEYS = ['fuerza', 'agilidad', 'mente', 'defensa'];
const NEED_KEYS = ['hambre', 'energia', 'alegria', 'higiene'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Comprueba y limpia la criatura que manda el cliente.
// (Mientras no haya cuentas, las estadísticas vienen del móvil; con cuentas se leerán de la base de datos.)
function cleanCreature(c) {
  if (!c || typeof c !== 'object' || !IB.SPECIES[c.especie]) return null;
  const nivel = Math.round(Number(c.nivel));
  if (!(nivel >= 1 && nivel <= 100)) return null;
  const stats = {};
  for (const k of STAT_KEYS) {
    const v = Math.round(Number(c.stats && c.stats[k]));
    if (!(v >= 1 && v <= 500)) return null;
    stats[k] = v;
  }
  let nec = null;
  if (c.nec && typeof c.nec === 'object') {
    nec = {};
    for (const k of NEED_KEYS) {
      const v = Number(c.nec[k]);
      nec[k] = Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 50;
    }
  }
  const nombre = String(c.nombre || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Criatura';
  return { nombre, especie: c.especie, nivel, stats, nec };
}

function createServer(opts = {}) {
  const turnTime = opts.turnTime || Number(process.env.TURN_TIME) || 30; // segundos para elegir movimiento
  const graceMs = opts.graceMs ?? 4000; // margen extra para las animaciones
  const afkLimit = opts.afkLimit || 3; // turnos sin elegir seguidos antes de perder
  const maxTurns = opts.maxTurns || 60;

  const app = express();
  const root = path.join(__dirname, '..');
  app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));
  app.use('/css', express.static(path.join(root, 'css')));
  app.use('/js', express.static(path.join(root, 'js')));

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: '*' } });
  app.get('/health', (req, res) => res.json({ ok: true, conectados: io.engine.clientsCount, enCola: queue.length, combates: battles.size }));

  let queue = []; // sockets esperando rival aleatorio
  const rooms = new Map(); // código de sala privada -> socket anfitrión
  const battles = new Set();
  let nextId = 1;

  function newCode() {
    let code;
    do code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    while (rooms.has(code));
    return code;
  }

  function leaveLobby(s) {
    queue = queue.filter((x) => x !== s);
    if (s.data.room) { rooms.delete(s.data.room); s.data.room = null; }
  }

  function start(a, b) {
    leaveLobby(a); leaveLobby(b);
    const ca = a.data.creature, cb = b.data.creature;
    const battle = {
      id: 'b' + nextId++, sockets: [a, b],
      F: [Engine.combatant(ca, ca.nec), Engine.combatant(cb, cb.nec)],
      moves: [null, null], afk: [0, 0], turn: 1, over: false, timer: null,
    };
    battles.add(battle);
    [a, b].forEach((s, i) => {
      s.data.battle = battle;
      s.data.idx = i;
      s.emit('start', { you: i, turn: 1, fighters: battle.F, timeLimit: turnTime });
    });
    arm(battle);
  }

  function arm(b) {
    clearTimeout(b.timer);
    b.timer = setTimeout(() => {
      for (const i of [0, 1]) if (!b.moves[i]) { b.moves[i] = 'basico'; b.afk[i]++; }
      const idle = b.afk.findIndex((x) => x >= afkLimit);
      if (idle >= 0) return forfeit(b, idle, 'inactividad');
      resolve(b);
    }, turnTime * 1000 + graceMs);
  }

  function resolve(b) {
    clearTimeout(b.timer);
    const r = Engine.resolveRound(b.F, b.moves);
    b.moves = [null, null];
    b.turn++;
    let { over, winner } = r;
    if (!over && b.turn > maxTurns) {
      over = true;
      winner = b.F[0].hp / b.F[0].hpMax >= b.F[1].hp / b.F[1].hpMax ? 0 : 1;
    }
    const msg = { events: r.events, turn: b.turn, state: { hp: b.F.map((f) => f.hp), cd: b.F.map((f) => f.cd) }, over, winner, timeLimit: turnTime };
    b.sockets.forEach((s) => s.emit('round', msg));
    if (over) end(b); else arm(b);
  }

  function end(b) {
    b.over = true;
    clearTimeout(b.timer);
    battles.delete(b);
    b.sockets.forEach((s) => { if (s.data.battle === b) s.data.battle = null; });
  }

  function forfeit(b, loser, reason) {
    const w = 1 - loser;
    b.sockets[w].emit('opponentLeft', { reason });
    b.sockets[loser].emit('round', { events: [], turn: b.turn, over: true, winner: w, reason, state: { hp: b.F.map((f) => f.hp), cd: [0, 0] } });
    end(b);
  }

  io.on('connection', (s) => {
    s.data.battle = null;
    const busy = () => s.data.battle && !s.data.battle.over;
    const setCreature = (c) => {
      const cr = cleanCreature(c);
      if (!cr) s.emit('errorMsg', { msg: 'Criatura no válida.' });
      else s.data.creature = cr;
      return cr;
    };

    s.on('queue', (c) => {
      if (busy() || !setCreature(c)) return;
      leaveLobby(s);
      const other = queue.find((x) => x !== s && x.connected);
      if (other) start(other, s);
      else { queue.push(s); s.emit('waiting'); }
    });

    s.on('createRoom', (c) => {
      if (busy() || !setCreature(c)) return;
      leaveLobby(s);
      const code = newCode();
      rooms.set(code, s);
      s.data.room = code;
      s.emit('roomCreated', { code });
    });

    s.on('joinRoom', ({ code, creature } = {}) => {
      if (busy() || !setCreature(creature)) return;
      const host = rooms.get(String(code || '').trim().toUpperCase());
      if (!host || host === s || !host.connected) return s.emit('errorMsg', { msg: 'No existe ninguna sala con ese código.' });
      start(host, s);
    });

    s.on('cancel', () => leaveLobby(s));

    s.on('move', ({ m, turn } = {}) => {
      const b = s.data.battle;
      if (!b || b.over || turn !== b.turn) return;
      const i = s.data.idx;
      if (!Engine.MOVES.includes(m) || b.moves[i]) return;
      if (m === 'especial' && b.F[i].cd > 0) return;
      b.moves[i] = m;
      b.afk[i] = 0;
      b.sockets[1 - i].emit('opponentReady');
      if (b.moves[0] && b.moves[1]) resolve(b);
    });

    s.on('disconnect', () => {
      leaveLobby(s);
      const b = s.data.battle;
      if (b && !b.over) {
        b.sockets[1 - s.data.idx].emit('opponentLeft', { reason: 'desconexión' });
        end(b);
      }
    });
  });

  return { app, server, io };
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().server.listen(port, () => console.log(`IBERIS: servidor de combates en http://localhost:${port}`));
}

module.exports = { createServer, cleanCreature };
