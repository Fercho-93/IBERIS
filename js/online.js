// IBERIS — combates online en tiempo real (cliente)
(function () {
  // En GitHub Pages no hay servidor de combates (solo sirve archivos): hasta publicarlo, el online no está disponible.
  const onPages = /\.github\.io$/.test(location.hostname);
  const fallback = onPages ? '' : location.protocol.startsWith('http') ? location.origin : 'http://localhost:3000';
  const DEFAULT_URL = (IB.CONFIG && IB.CONFIG.serverUrl) || fallback;
  let server = DEFAULT_URL;
  try { server = localStorage.getItem('iberis_server') || DEFAULT_URL; } catch { /* sin almacenamiento web */ }
  IB.serverUrl = () => server;
  IB.setServerUrl = (u) => {
    server = u || DEFAULT_URL;
    try {
      if (u) localStorage.setItem('iberis_server', u);
      else localStorage.removeItem('iberis_server');
    } catch { /* conservar durante esta sesión */ }
  };

  // mode: 'queue' (rival aleatorio) | 'create' (sala privada) | 'join' (unirse con código)
  // settle confirma el resultado del servidor. onEnd presenta el informe
  // tras la animación, solo si la persona sigue en la arena.
  IB.onlineBattle = (box, creature, mode, code, onEnd, settle) => {
    const lobby = (html) => { box.innerHTML = `<div class="lobby">${html}</div>`; };
    if (!window.io) { lobby('<h2>Sin conexión</h2><p>No se ha podido cargar el módulo de red.</p>'); return null; }

    const url = IB.serverUrl();
    if (!url) {
      lobby('<h2>Muy pronto</h2><p>Los combates online necesitan el servidor de combates, que todavía no está publicado.</p><p class="note">Mientras tanto, prueba la práctica contra la máquina.</p>');
      return null;
    }
    // Reconexión automática: en el iPhone la conexión se corta al bloquear la pantalla o cambiar de app.
    const socket = window.io(url, { transports: ['websocket'], reconnection: true, reconnectionAttempts: 15, reconnectionDelay: 800, timeout: 8000 });
    IB._socket = socket; // acceso para depurar y para las pruebas
    const payload = { nombre: creature.nombre, especie: creature.especie, nivel: creature.nivel, stats: creature.stats, nec: creature.nec };
    let ui = null, me = 0, turn = 1, chosen = false, rival = null, token = null, closed = false, ended = false, playing = Promise.resolve();
    let deadline = 0, timer, revision = 0;

    // El servidor ya está contando mientras se muestran los golpes.
    // Al volver de segundo plano basta con leer el plazo una sola vez.
    const pause = () => clearTimeout(timer);
    function countdown() {
      pause();
      if (!deadline || closed || ended || document.hidden || IB.paused) return;
      const remaining = Math.max(0, deadline - Date.now());
      const left = Math.ceil(remaining / 1000);
      ui.timer(left);
      if (left) timer = setTimeout(countdown, remaining - (left - 1) * 1000);
      else if (!chosen) {
        ui.setButtons(false);
        ui.status('Resolviendo turno…');
      }
    }
    document.addEventListener('iberis:pause', pause);
    document.addEventListener('iberis:resume', countdown);
    function lock() {
      pause();
      deadline = 0;
      chosen = true;
      if (ui) {
        ui.timer(null);
        ui.interrupt();
        ui.setButtons(false);
      }
      return ++revision;
    }
    function ready(cd, until, committed = false) {
      chosen = committed;
      deadline = until;
      ui.status(chosen ? 'Esperando al rival…' : 'Elige tu movimiento');
      countdown();
      ui.setButtons(!chosen && Date.now() < deadline, cd);
    }
    let receipt, resolved=false;
    function confirm(win) {
      if (resolved) return;
      resolved=true;
      receipt=settle?.(win,rival);
    }
    async function finish(win, msg) {
      if (ended || closed) return;
      ended = true;
      lock();
      if (ui) await ui.finish(win, msg);
      socket.disconnect();
      if (!closed) onEnd(win, rival, receipt);
    }

    lobby('<h2>Combate online</h2><p class="mg-status">Conectando…</p><div class="spinner"></div>');

    socket.on('connect', () => {
      if (ended) return;
      if (token) return socket.emit('rejoin', { token }); // volvemos a un combate ya empezado
      if (mode === 'queue') socket.emit('queue', payload);
      else if (mode === 'create') socket.emit('createRoom', payload);
      else socket.emit('joinRoom', { code, creature: payload });
    });
    socket.on('connect_error', () => {
      if (!ui) lobby(`<h2>Sin conexión</h2><p>No se puede conectar con el servidor de combates.</p><p class="note"><code>${IB.esc(url)}</code></p>`);
    });
    socket.on('waiting', () => lobby('<h2>Buscando rival…</h2><div class="spinner"></div><p class="note">El combate empezará en cuanto otra persona busque partida.</p>'));
    socket.on('roomCreated', ({ code }) => lobby(`<h2>Sala creada</h2><p>Dile a tu amigo que se una con este código:</p><div class="room-code">${IB.esc(code)}</div><div class="spinner"></div><p class="note">Esperando a que entre…</p>`));
    socket.on('errorMsg', ({ msg }) => lobby(`<h2>Ups</h2><p>${IB.esc(msg)}</p>`));

    socket.on('start', (data) => {
      me = data.you;
      turn = data.turn;
      token = data.token;
      rival = data.fighters[1 - me];
      ui = IB.battleUI(box, data.fighters, me);
      ui.intro();
      ui.log('Combate online: los dos elegís a la vez.');
      IB.haptic('medium');
      ui.onMove = (m) => {
        if (chosen || closed || ended || !socket.connected || Date.now() >= deadline) return;
        chosen = true;
        ui.setButtons(false);
        ui.status('Esperando al rival…');
        socket.emit('move', { m, turn });
      };
      ready(0, Date.now() + data.timeLimit * 1000);
    });

    socket.on('opponentReady', () => { if (ui && !chosen) ui.status('¡El rival ya ha elegido! Te toca.'); });
    socket.on('opponentAway', () => { if (ui) ui.log('El rival ha perdido la conexión. Esperándole…'); });
    socket.on('opponentBack', () => { if (ui) ui.log('El rival ha vuelto.'); });

    socket.on('round', (r) => {
      if (!ui || closed || ended || resolved) return;
      if (r.over) confirm(r.winner===me);
      const id = lock(), until = Date.now() + r.timeLimit * 1000;
      // Los resultados se muestran en orden. Una desconexión u otro
      // turno invalidan cualquier acción anticipada del turno anterior.
      playing = playing.then(async () => {
        if (closed || ended) return;
        if (id === revision) await ui.play(r.events, r.over ? null : r.state.cd[me], until);
        else ui.sync(r.state.hp.map(hp => ({ hp })));
        if (closed || ended) return;
        turn = r.turn;
        if (r.over) {
          const win = r.winner === me;
          return finish(win, !win && r.reason === 'inactividad' ? 'Has perdido por inactividad.' : null);
        }
        if (id === revision) ready(r.state.cd[me], until);
      });
    });

    // De vuelta tras una reconexión: sincronizar el estado del combate.
    socket.on('resume', (d) => {
      if (!ui || closed || ended) return;
      const id = lock(), until = Date.now() + d.timeLimit * 1000;
      playing = playing.then(() => {
        if (closed || ended || id !== revision) return;
        turn = d.turn;
        ui.sync(d.fighters);
        ui.log('Conexión recuperada.');
        ready(d.fighters[me].cd, until, d.chosen);
      });
    });
    socket.on('rejoinFailed', () => {
      if (ended || closed || !ui || resolved) return;
      confirm(false);
      lock();
      playing = playing.then(() => finish(false, 'El combate terminó mientras estabas desconectado.'));
    });

    socket.on('opponentLeft', ({ reason } = {}) => {
      if (!ui || ended || closed || resolved) return;
      confirm(true);
      lock();
      playing = playing.then(() => {
        if (closed || ended) return;
        ui.log(reason === 'inactividad' ? 'El rival no responde.' : 'El rival se ha desconectado.');
        return finish(true, '¡Victoria por abandono!');
      });
    });

    socket.on('disconnect', () => {
      if (ended || closed) return;
      lock();
      if (ui) ui.status('Reconectando…');
      else lobby('<h2>Reconectando…</h2><div class="spinner"></div>');
    });
    socket.io.on('reconnect_failed', () => {
      if (ended || closed) return;
      if (ui) ui.status('Se ha perdido la conexión.');
      else lobby('<h2>Sin conexión</h2><p>Se ha perdido la conexión con el servidor.</p>');
    });

    return () => {
      closed = true;
      pause();
      document.removeEventListener('iberis:pause', pause);
      document.removeEventListener('iberis:resume', countdown);
      socket.disconnect();
      if (ui) ui.destroy();
    };
  };
})();
