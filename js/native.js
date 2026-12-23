// El guardado y las pausas también funcionan en el navegador. En iPhone,
// Capacitor añade la copia nativa, el motor háptico y las alertas de iOS.
(function () {
  const Cap = window.Capacitor;
  const native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const P = (native && Cap.Plugins) || {};
  const has = (name) => native && !!P[name];
  IB.native = native;
  IB.paused = false;
  IB.power = { lowPower: false, thermal: 'nominal' };
  let coreHaptics = has('IberisDevice');
  function powerChanged({ lowPower, thermal, haptics }) {
    coreHaptics = haptics !== false;
    if (IB.power.lowPower === lowPower && IB.power.thermal === thermal) return;
    IB.power = { lowPower, thermal };
    document.dispatchEvent(new Event('iberis:power'));
  }

  // ---------- Vibración (Taptic Engine) ----------
  const hapticsKey = 'iberis_haptics_v1';
  let enabled = true, lastPulse = -Infinity;
  try { enabled = localStorage.getItem(hapticsKey) !== 'off'; } catch { /* solo en memoria */ }
  IB.hapticsEnabled = () => enabled && (has('Haptics') || coreHaptics);
  IB.setHapticsEnabled = (value) => {
    enabled = !!value;
    try { localStorage.setItem(hapticsKey, enabled ? 'on' : 'off'); } catch { /* solo en memoria */ }
    if (!enabled && has('IberisDevice')) P.IberisDevice.stopHaptics().catch(() => {});
  };
  IB.haptic = async (kind = 'light') => {
    if (!IB.hapticsEnabled() || IB.paused || IB.power.thermal === 'critical') return;
    const result = ['success', 'warning', 'error'].includes(kind);
    if (!result && !['light', 'medium', 'heavy'].includes(kind)) kind = 'light';
    const now = performance.now();
    if (!result && now - lastPulse < (IB.power.lowPower ? 100 : 55)) return;
    lastPulse = now;
    if (coreHaptics) {
      try { await P.IberisDevice.playHaptic({ kind }); return; } catch { /* motor interrumpido */ }
    }
    if (!has('Haptics') || !enabled || IB.paused) return;
    try {
      if (result) await P.Haptics.notification({ type: kind.toUpperCase() });
      else await P.Haptics.impact({ style: kind.toUpperCase() });
    } catch { /* dispositivo sin respuesta háptica */ }
  };

  // ---------- Guardado ----------
  // iOS puede borrar el almacenamiento de la vista web si el móvil se queda sin espacio.
  // Guardamos también una copia en el almacenamiento nativo (UserDefaults) y la recuperamos al arrancar.
  // Mantener el orden de las operaciones incluso si se pulsa Reiniciar
  // mientras sigue en curso la copia del último cambio.
  let pending;
  function write(operation) {
    const run = async () => {
      try { await operation(); return true; } catch { return false; }
    };
    const task = pending ? pending.then(run) : run();
    pending = task;
    task.then(() => { if (pending === task) pending = null; });
    return task;
  }
  IB.storage = {
    async restore(key) {
      if (!has('Preferences')) return;
      try { return (await P.Preferences.get({ key })).value; }
      catch { return null; }
    },
    mirror(key, value) {
      if (has('Preferences')) return write(() => P.Preferences.set({ key, value }));
    },
    remove(key) {
      return has('Preferences') ? write(() => P.Preferences.remove({ key })) : Promise.resolve(true);
    },
  };

  // ---------- Notificaciones locales ----------
  const IDS = [{ id: 1 }, { id: 2 }];
  const MSG = {
    hambre: (n) => `🍖 ¡${n} tiene hambre!`,
    alegria: (n) => `😢 ${n} se aburre. ¿Jugáis un rato?`,
    higiene: (n) => `🫧 ${n} necesita un baño.`,
    energia: (n) => `🥱 ${n} está agotado. Llévalo a dormir.`,
  };
  let notice = 0;
  async function clearNotifications() {
    if (!has('LocalNotifications')) return;
    try { await P.LocalNotifications.cancel({ notifications: IDS }); } catch { /* sin permisos */ }
  }
  IB.notify = {
    // Pedir permiso en contexto (justo después de adoptar), como recomienda Apple.
    async ask() {
      if (!has('LocalNotifications')) return;
      try {
        const st = await P.LocalNotifications.checkPermissions();
        if (st.display === 'prompt' || st.display === 'prompt-with-rationale') await P.LocalNotifications.requestPermissions();
      } catch (e) { /* nada */ }
    },
    cancel() {
      notice++;
      return clearNotifications();
    },
    // Al salir de la app: avisar cuando la primera necesidad baje de 20, y un recordatorio a las 24 h.
    async schedule(c) {
      if (!has('LocalNotifications') || !c) return;
      const request = ++notice;
      await clearNotifications();
      try {
        const st = await P.LocalNotifications.checkPermissions();
        if (request !== notice || st.display !== 'granted') return;
        let best = null;
        if (!c.durmiendo) {
          for (const k in IB.DECAY) {
            const min = (c.nec[k] - 20) / IB.DECAY[k];
            if (min >= 10 && (!best || min < best.min)) best = { k, min };
          }
        }
        const list = [];
        if (best) list.push({ id: 1, title: 'IBERIS', body: MSG[best.k](c.nombre), schedule: { at: new Date(Date.now() + best.min * 60000) } });
        list.push({ id: 2, title: 'IBERIS', body: `${c.nombre} te echa de menos. ¡Vuelve a verlo!`, schedule: { at: new Date(Date.now() + 24 * 3600000) } });
        await P.LocalNotifications.schedule({ notifications: list });
      } catch (e) { /* nada */ }
    },
  };

  // ---------- Arranque y ciclo de vida ----------
  // getCreature: devuelve la criatura actual. onResume: refrescar la pantalla al volver.
  IB.nativeInit = async ({ getCreature, onResume }) => {
    if (native) await IB.restoreSave();
    if (has('StatusBar')) P.StatusBar.setStyle({ style: 'LIGHT' }).catch(() => {}); // texto oscuro sobre fondo claro
    // WKWebView y UIKit pueden anunciar una misma pausa varias veces y en
    // distinto orden. Reanudar solo cuando ambas capas estén visibles.
    let active = true, away = false, reloading = false;
    function update() {
      if (reloading) return;
      const paused = away || !active || document.hidden;
      // Safari puede recuperar la página de su caché sin enviar 'storage'.
      // En ese caso descartar también las acciones ligadas a la mascota anterior.
      if (!paused && IB.saveChanged()) {
        reloading = true;
        window.location.reload();
        return;
      }
      if (IB.paused === paused) return;
      IB.paused = paused;
      if (paused) {
        document.dispatchEvent(new Event('iberis:cancel-gesture'));
        document.dispatchEvent(new Event('iberis:pause'));
        const creature = getCreature();
        if (creature && IB.save(creature)) IB.notify.schedule(creature);
      } else {
        IB.notify.cancel();
        document.dispatchEvent(new Event('iberis:resume'));
        onResume();
      }
    }
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pagehide', () => { away = true; update(); });
    window.addEventListener('pageshow', () => { away = false; update(); });
    window.addEventListener('storage', ({ key }) => {
      if (key === null || key === IB.SAVE_KEY) update();
    });
    if (has('App')) {
      P.App.addListener('appStateChange', ({ isActive }) => {
        active = isActive;
        update();
      });
    }
    if (has('IberisDevice')) {
      P.IberisDevice.addListener('powerChange', powerChanged);
      P.IberisDevice.power().then(powerChanged).catch(() => {});
    }
    IB.notify.cancel();
    update();
  };
})();
