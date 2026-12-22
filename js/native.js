// IBERIS — funciones nativas del iPhone (vía Capacitor): vibración, notificaciones, guardado y ciclo de vida.
// En el navegador todo esto no hace nada, así que el juego sigue funcionando igual.
(function () {
  const Cap = window.Capacitor;
  const native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const P = native ? Cap.Plugins : {};
  const has = (name) => native && !!P[name];
  IB.native = native;

  // ---------- Vibración (Taptic Engine) ----------
  // kind: light | medium | heavy | success | warning | error
  IB.haptic = (kind = 'light') => {
    if (!has('Haptics')) return;
    const p = ['success', 'warning', 'error'].includes(kind)
      ? P.Haptics.notification({ type: kind.toUpperCase() })
      : P.Haptics.impact({ style: kind.toUpperCase() });
    p.catch(() => {});
  };

  // ---------- Guardado ----------
  // iOS puede borrar el almacenamiento de la vista web si el móvil se queda sin espacio.
  // Guardamos también una copia en el almacenamiento nativo (UserDefaults) y la recuperamos al arrancar.
  IB.storage = {
    async restore(key) {
      if (!has('Preferences') || localStorage.getItem(key)) return;
      try {
        const { value } = await P.Preferences.get({ key });
        if (value) localStorage.setItem(key, value);
      } catch (e) { /* sin copia */ }
    },
    mirror(key, value) { if (has('Preferences')) P.Preferences.set({ key, value }).catch(() => {}); },
    remove(key) { return has('Preferences') ? P.Preferences.remove({ key }).catch(() => {}) : Promise.resolve(); },
  };

  // ---------- Notificaciones locales ----------
  const IDS = [{ id: 1 }, { id: 2 }];
  const MSG = {
    hambre: (n) => `🍖 ¡${n} tiene hambre!`,
    alegria: (n) => `😢 ${n} se aburre. ¿Jugáis un rato?`,
    higiene: (n) => `🫧 ${n} necesita un baño.`,
    energia: (n) => `🥱 ${n} está agotado. Llévalo a dormir.`,
  };
  IB.notify = {
    // Pedir permiso en contexto (justo después de adoptar), como recomienda Apple.
    async ask() {
      if (!has('LocalNotifications')) return;
      try {
        const st = await P.LocalNotifications.checkPermissions();
        if (st.display === 'prompt' || st.display === 'prompt-with-rationale') await P.LocalNotifications.requestPermissions();
      } catch (e) { /* nada */ }
    },
    async cancel() {
      if (!has('LocalNotifications')) return;
      try { await P.LocalNotifications.cancel({ notifications: IDS }); } catch (e) { /* nada */ }
    },
    // Al salir de la app: avisar cuando la primera necesidad baje de 20, y un recordatorio a las 24 h.
    async schedule(c) {
      if (!has('LocalNotifications') || !c) return;
      await IB.notify.cancel();
      try {
        const st = await P.LocalNotifications.checkPermissions();
        if (st.display !== 'granted') return;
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
    if (!native) return;
    await IB.storage.restore(IB.SAVE_KEY);
    if (has('StatusBar')) P.StatusBar.setStyle({ style: 'LIGHT' }).catch(() => {}); // texto oscuro sobre fondo claro
    if (has('App')) {
      P.App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) { IB.notify.cancel(); onResume(); }
        else {
          document.dispatchEvent(new Event('iberis:cancel-gesture'));
          IB.notify.schedule(getCreature());
        }
      });
    }
    IB.notify.cancel();
  };
})();
