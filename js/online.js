// IBERIS — combates online en tiempo real (cliente)
(function () {
  // En GitHub Pages no hay servidor de combates (solo sirve archivos): hasta publicarlo, el online no está disponible.
  const onPages = /\.github\.io$/.test(location.hostname);
  const fallback = onPages ? '' : location.protocol.startsWith('http') ? location.origin : 'http://localhost:3000';
  const DEFAULT_URL = (IB.CONFIG && IB.CONFIG.serverUrl) || fallback;
  IB.serverUrl = () => localStorage.getItem('iberis_server') || DEFAULT_URL;
  IB.setServerUrl = (u) => (u ? localStorage.setItem('iberis_server', u) : localStorage.removeItem('iberis_server'));

  // mode: 'queue' (rival aleatorio) | 'create' (sala privada) | 'join' (unirse con código)
  // onEnd(victoria, rival) se llama al terminar el combate.
  IB.onlineBattle = (box, creature, mode, code, onEnd) => {
    const lobby = (html) => { box.innerHTML = `<div class="lobby">${html}</div>`; };
    if (!window.io) { lobby('<h2>Sin conexión</h2><p>No se ha podido cargar el módulo de red.</p>'); return null; }

    const url = IB.serverUrl();
    if (!url) {
      lobby('<h2>🌐 Muy pronto</h2><p>Los combates online necesitan el servidor de combates, que todavía no está publicado.</p><p class="note">Mientras tanto, prueba la práctica contra la máquina.</p>');
      return null;
    }
    // Reconexión automática: en el iPhone la conexión se corta al bloquear la pantalla o cambiar de app.
    const socket = window.io(url, { transports: ['websocket'], reconnection: true, reconnectionAttempts: 15, reconnectionDelay: 800, timeout: 8000 });
    IB._socket = socket; // acceso para depurar y para las pruebas
    const payload = { nombre: creature.nombre, especie: creature.especie, nivel: creature.nivel, stats: creature.stats, nec: creature.nec };
    let ui = null, me = 0, turn = 1, chosen = false, rival = null, token = null, closed = false, ended = false, iv = null, playing = Promise.resolve();

    function countdown(sec) {
      clearInterval(iv);
      let left = sec;
      ui.timer(left);
      iv = setInterval(() => { left = Math.max(0, left - 1); if (ui) ui.timer(left); if (!left) clearInterval(iv); }, 1000);
    }
    const stop = () => { clearInterval(iv); if (ui) ui.timer(null); };
    function ready(cd) {
      chosen = false;
      ui.setButtons(true, cd);
      ui.status('Elige tu movimiento');
    }
    async function finish(win, msg) {
      if (ended) return;
      ended = true;
      stop();
      IB.haptic(win ? 'success' : 'error');
      if (ui) await ui.finish(win, msg);
      socket.disconnect();
      if (!closed) onEnd(win, rival);
    }

    lobby('<h2>🌐 Combate online</h2><p class="mg-status">Conectando…</p><div class="spinner"></div>');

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
    socket.on('waiting', () => lobby('<h2>🌐 Buscando rival…</h2><div class="spinner"></div><p class="note">El combate empezará en cuanto otra persona busque partida.</p>'));
    socket.on('roomCreated', ({ code }) => lobby(`<h2>🏠 Sala creada</h2><p>Dile a tu amigo que se una con este código:</p><div class="room-code">${IB.esc(code)}</div><div class="spinner"></div><p class="note">Esperando a que entre…</p>`));
    socket.on('errorMsg', ({ msg }) => lobby(`<h2>Ups</h2><p>${IB.esc(msg)}</p>`));

    socket.on('start', (data) => {
      me = data.you;
      turn = data.turn;
      token = data.token;
      rival = data.fighters[1 - me];
      ui = IB.battleUI(box, data.fighters, me);
      ui.intro();
      ui.log('🌐 Combate online: los dos elegís a la vez.');
      IB.haptic('medium');
      ui.onMove = (m) => {
        if (chosen) return;
        chosen = true;
        IB.haptic('light');
        ui.setButtons(false);
        ui.status('Esperando al rival…');
        socket.emit('move', { m, turn });
      };
      ready(0);
      countdown(data.timeLimit);
    });

    socket.on('opponentReady', () => { if (ui && !chosen) ui.status('¡El rival ya ha elegido! Te toca.'); });
    socket.on('opponentAway', () => { if (ui) ui.log('📶 El rival ha perdido la conexión. Esperándole…'); });
    socket.on('opponentBack', () => { if (ui) ui.log('📶 El rival ha vuelto.'); });

    socket.on('round', (r) => {
      // Los turnos se reproducen en orden aunque lleguen seguidos.
      playing = playing.then(async () => {
        if (!ui || closed || ended) return;
        stop();
        ui.setButtons(false);
        ui.status('');
        await ui.play(r.events);
        if (closed) return;
        turn = r.turn;
        if (r.over) {
          const win = r.winner === me;
          return finish(win, !win && r.reason === 'inactividad' ? '⌛ Has perdido por inactividad.' : null);
        }
        ready(r.state.cd[me]);
        countdown(r.timeLimit);
      });
    });

    // De vuelta tras una reconexión: sincronizar el estado del combate.
    socket.on('resume', (d) => {
      playing = playing.then(() => {
        if (!ui || closed || ended) return;
        turn = d.turn;
        ui.sync(d.fighters);
        ui.log('📶 Conexión recuperada.');
        if (d.chosen) { chosen = true; ui.setButtons(false); ui.status('Esperando al rival…'); }
        else ready(d.fighters[me].cd);
        countdown(d.timeLimit);
      });
    });
    socket.on('rejoinFailed', () => {
      if (ended || !ui) return;
      ended = true;
      stop();
      ui.finish(false, '📶 El combate terminó mientras estabas desconectado.').then(() => {
        socket.disconnect();
        if (!closed) onEnd(false, rival);
      });
    });

    socket.on('opponentLeft', async ({ reason } = {}) => {
      if (!ui || ended) return;
      ui.log(reason === 'inactividad' ? 'El rival no responde.' : 'El rival se ha desconectado.');
      await IB.sleep(800);
      finish(true, '🏆 ¡Victoria por abandono!');
    });

    socket.on('disconnect', () => {
      if (ended || closed) return;
      stop();
      if (ui) { ui.setButtons(false); ui.status('📶 Reconectando…'); }
      else lobby('<h2>📶 Reconectando…</h2><div class="spinner"></div>');
    });
    socket.io.on('reconnect_failed', () => {
      if (ended || closed) return;
      if (ui) ui.status('Se ha perdido la conexión.');
      else lobby('<h2>Sin conexión</h2><p>Se ha perdido la conexión con el servidor.</p>');
    });

    return () => { closed = true; stop(); socket.disconnect(); if (ui) ui.destroy(); };
  };
})();
