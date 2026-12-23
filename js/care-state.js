// IBERIS — un cuidado se confirma cuando la criatura responde al gesto.
(function () {
  const zones = { lince: 'cheek', buho: 'head', toro: 'body' };
  const labels = { cheek: 'la mejilla', head: 'la coronilla', body: 'el pecho' };
  const greetings = { lince: 'Ronronea', buho: 'Ulula suavemente', toro: 'Te acaricia con el hocico' };
  const games = {
    lince: ['¿Me mueves la hoja?', '¿A que la atrapo?', '¿Acechamos la hoja?'],
    buho: ['¿Qué flor suena?', '¿Cantamos a dúo?', '¡Empieza tú la melodía!'],
    toro: ['¿Me pasas la pelota?', '¡Lánzala un poco más lejos!', '¿Probamos un pase largo?'],
  };

  IB.carePreferences = c => ({
    zone: zones[c.especie],
    zoneName: labels[zones[c.especie]],
    half: c.gustos.panPartido,
    zoneKnown: !!c.gustos.caricia,
    halfKnown: !!c.gustos.merienda,
    brush: c.nec.higiene > 95,
  });

  // Reservar el bocadillo para la necesidad urgente antes de invitar a jugar.
  IB.careInvitation = c => {
    const n = c.nec, mood = IB.mood(c);
    if (c.durmiendo || n.salud < 30 || n.hambre < 25 || n.energia < 20 || n.higiene < 25 || n.alegria < 25) {
      return IB.moodText(c, mood);
    }
    if (n.salud < 60) return '¿Me traes la hoja de luz?';
    const prefs = IB.carePreferences(c);
    if (c.caracter === 'afectuoso') return prefs.zoneKnown ? '¿Otra caricia en ' + prefs.zoneName + '?' : '¡Acaríciame un poquito!';
    if (c.caracter === 'inquieto') {
      const age = IB.stage(c);
      return games[c.especie][age === 'cria' ? 0 : age === 'joven' ? 1 : 2];
    }
    if (n.hambre <= 80) {
      if (!prefs.halfKnown) return '¿Cómo me ofrecerás el pan?';
      return prefs.half ? '¿Partimos el pan?' : '¡Me gusta el pan entero!';
    }
    return IB.moodText(c, mood);
  };

  IB.careBlock = (c, action) => {
    if (c.durmiendo && action !== 'dormir') return c.nombre + ' está durmiendo…';
    if (action === 'comer' && c.nec.hambre > 95) return 'No tiene hambre ahora mismo.';
    if (action === 'jugar' && c.nec.energia < 10) return 'Está demasiado cansado para jugar.';
    if (action === 'curar' && c.nec.salud >= 60) return 'Ya se encuentra bien.';
    return '';
  };

  // Abrir o cancelar una escena es gratis. Cada intercambio se aplica una sola
  // vez, aunque el juguete regrese varias veces o lleguen dos eventos al soltar.
  IB.careSession = (c, action) => {
    const waking = c.durmiendo;
    const brush = action === 'lavar' && IB.carePreferences(c).brush;
    let confirmed = false;
    return (details = {}, now = Date.now()) => {
      if (confirmed) return { ok: action === 'jugar', replayed: true, message: 'Sin coste ni premio' };
      IB.tick(c, now);
      const reason = IB.careBlock(c, action);
      if (reason) return { ok: false, message: reason };

      const prefs = IB.carePreferences(c);
      const stage = IB.stage(c), n = c.nec;
      let ups = 0, discovered = false, message;
      switch (action) {
        case 'pet': {
          const gain = IB.pet(c, now);
          const zone = details.zone === 'crown' ? 'head' : details.zone;
          if (!prefs.zoneKnown && zone === prefs.zone) {
            discovered = c.gustos.caricia = true;
            message = '¡Le encanta ' + prefs.zoneName + '! · Al álbum';
          } else message = greetings[c.especie];
          if (gain) message += ' · +' + gain + ' alegría';
          break;
        }
        case 'comer':
          n.hambre += 30;
          n.higiene -= 4;
          message = details.half === prefs.half ? '¡Ñam, ñam!' :
            prefs.half ? '¿La próxima vez en trocitos?' : '¿La próxima vez entero?';
          if (!prefs.halfKnown && details.half === prefs.half) {
            discovered = c.gustos.merienda = true;
            message = (prefs.half ? 'Prefiere el pan partido' : 'Prefiere el pan entero') + ' · Al álbum';
          }
          break;
        case 'jugar':
          n.alegria += 25;
          n.energia -= 10;
          n.hambre -= 5;
          c.ultimaAventura = 'jugar';
          ups = IB.gainXP(c, 2);
          message = '+2 XP';
          if (ups) message += ' · Nivel ' + c.nivel;
          break;
        case 'lavar':
          if (!brush) {
            n.higiene += 45;
            n.alegria -= 2;
          }
          delete c.ultimaAventura;
          message = brush ? '¡Qué bien sienta el cepillado!' : '¡Limpito y reluciente!';
          break;
        case 'curar':
          n.salud += 40;
          n.alegria -= 5;
          message = '¡Se encuentra mejor!';
          break;
        case 'dormir':
          // Si se despierta solo durante el gesto, levantar la luz sigue
          // significando despertar. No invertir el estado recién actualizado.
          c.durmiendo = !waking;
          message = waking ? '¡Buenos días!' : 'Buenas noches…';
          break;
        default:
          return { ok: false, message: 'Cuidado desconocido.' };
      }

      confirmed = true;
      IB.clampNeeds(c);
      const bond = IB.bond(c, action, now);
      if (bond) message += ' · +' + bond + ' vínculo';
      const evolved = IB.stage(c) !== stage;
      if (evolved) message += ' · ¡' + c.nombre + ' ha evolucionado a ' + IB.STAGE_NAMES[IB.stage(c)] + '!';
      return { ok: true, message, bond, ups, evolved, replayed: false, discovered, brush };
    };
  };
})();
