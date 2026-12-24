// IBERIS — un cuidado se confirma cuando la criatura responde al gesto.
(function () {
  const zones = { lince: 'cheek', buho: 'head', toro: 'body' };
  const labels = { cheek: 'la mejilla', head: 'la coronilla', body: 'el pecho' };
  const greetings = { lince: 'Ronronea', buho: 'Ulula en voz baja', toro: 'Apoya el hocico' };
  const games = {
    lince: ['Sigue el vuelo de una mariposa.', 'Se agazapa en la hierba.', 'Mide la distancia del salto.'],
    buho: ['Oye un aleteo.', 'Sigue a las polillas.', 'Espera a que se junten.'],
    toro: ['Vigila las flores.', 'Baja los cuernos.', 'Aguarda a la mariposa.'],
  };
  const duos = { lince: 'Quiebro de acecho', buho: 'Contracanto', toro: 'Pase de hombro' };
  const titles = {
    pulso: 'Pulso sereno', corte: 'Ración a punto', manto: 'Cuidado del manto',
    alivio: 'Tacto preciso', ocaso: 'Respiración al ocaso',
  };
  IB.techniqueTitle = (c, id) => id === 'duo' ? duos[c.especie] : titles[id];

  // La técnica registra una observación una sola vez. Es independiente del
  // premio de la sesión, así que también se puede aprender en juego libre.
  function record(c, action, details, result) {
    const id = IB.careTechniques[action];
    const learned = details.technique === id && !c.cuaderno.includes(id) &&
      (action !== 'comer' || details.half === c.gustos.panPartido);
    result.learned = learned;
    result.unlocked = false;
    if (learned) {
      c.cuaderno.push(id);
      result.unlocked = c.cuaderno.length === 2;
      // Priorizar la observación en la pantalla pequeña. Mantener el gusto
      // recién descubierto o la evolución junto a la técnica.
      const extra = result.discovered || (action === 'jugar' && !result.replayed) ? ' ' + result.message + '.' : '';
      result.message = 'Cuaderno · ' + IB.techniqueTitle(c, id) + '.' + extra;
      if (result.unlocked) result.message += ' Ocaso disponible en Jugar › Breve.';
    }
    return result;
  }

  // Un ensayo puede revelar una técnica sin volver a cobrar el cuidado.
  IB.carePractice = (c, action, details) => record(c, action, details,
    {ok:true, replayed:true, bond:0, ups:0, message:'Práctica libre'});

  IB.carePreferences = c => ({
    zone: zones[c.especie],
    zoneName: labels[zones[c.especie]],
    half: c.gustos.panPartido,
    zoneKnown: !!c.gustos.caricia,
    halfKnown: !!c.gustos.merienda,
    brush: c.nec.higiene > 95,
    checkup: c.nec.salud >= 60,
  });

  // Reservar el bocadillo para la necesidad urgente antes de invitar a jugar.
  IB.careInvitation = c => {
    const n = c.nec, mood = IB.mood(c);
    if (c.durmiendo || n.salud < 30 || n.hambre < 25 || n.energia < 20 || n.higiene < 25 || n.alegria < 25) {
      return IB.moodText(c, mood);
    }
    if (n.salud < 60) return 'Necesita una cura.';
    const prefs = IB.carePreferences(c);
    if (c.caracter === 'afectuoso') return prefs.zoneKnown ? 'Acerca ' + prefs.zoneName + '.' : 'Busca tu mano.';
    if (c.caracter === 'inquieto') {
      const age = IB.stage(c);
      return games[c.especie][age === 'cria' ? 0 : age === 'joven' ? 1 : 2];
    }
    if (n.hambre <= 80) {
      if (!prefs.halfKnown) return 'Observa el pan.';
      return prefs.half ? 'Prefiere el pan partido.' : 'Prefiere el pan entero.';
    }
    return IB.moodText(c, mood);
  };

  IB.careBlock = (c, action) => {
    if (c.durmiendo && action !== 'dormir') return c.nombre + ' está durmiendo.';
    if (action === 'comer' && c.nec.hambre > 95) return 'Ya ha comido suficiente.';
    if (action === 'jugar' && c.nec.energia < 10) return 'Necesita descansar antes de jugar.';
    return '';
  };

  // El ensayo se abre desde el cuaderno una vez dominado el intercambio.
  // La serie pertenece a esta visita. El récord se conserva al salir.
  IB.rehearsal = c => {
    let series=0, started=false;
    return (details={}) => {
      if (c.durmiendo || !c.cuaderno.includes('duo')) {
        return {ok:false, message:'El ensayo no está disponible.'};
      }
      if (!started) c.apertura=((Number.isInteger(c.apertura) ? c.apertura : 0)+1)%12;
      started=true;
      series=details.technique==='duo' ? series+1 : 0;
      const best=Number.isSafeInteger(c.mejorSerie) ? c.mejorSerie : 0;
      c.mejorSerie=Math.max(best,series);
      return {ok:true, rehearsal:true, record:series>best,
        message:'Serie ' + series + ' · Mejor ' + c.mejorSerie};
    };
  };

  // Abrir o cancelar una escena es gratis. Cada intercambio se aplica una sola
  // vez, aunque el juguete regrese varias veces o lleguen dos eventos al soltar.
  IB.careSession = (c, action) => {
    const waking = c.durmiendo;
    const opening = IB.carePreferences(c);
    const brush = action === 'lavar' && opening.brush;
    const checkup = action === 'curar' && opening.checkup;
    const blocked = message => ({ok:false, learned:false, unlocked:false, message});
    let confirmed = false;
    return (details = {}, now = Date.now()) => {
      if (confirmed) {
        if (action !== 'jugar') return blocked('Observación completada.');
        return record(c, action, details, { ok:true, replayed:true, bond:0, ups:0, message:'Juego libre' });
      }
      IB.tick(c, now);
      const reason = IB.careBlock(c, action);
      if (reason) return blocked(reason);

      const prefs = IB.carePreferences(c);
      const stage = IB.stage(c), n = c.nec;
      let ups = 0, joy = 0, discovered = false, message;
      switch (action) {
        case 'pet': {
          joy = IB.pet(c, now);
          const zone = details.zone === 'crown' ? 'head' : details.zone;
          if (!prefs.zoneKnown && zone === prefs.zone) {
            discovered = c.gustos.caricia = true;
            message = 'Prefiere ' + prefs.zoneName;
          } else message = greetings[c.especie];
          break;
        }
        case 'comer':
          n.hambre += 30;
          n.higiene -= 4;
          const cake=Number.isInteger(details.points);
          message = details.half === prefs.half ? 'Acepta la ración' :
            cake ? (prefs.half?'Prefiere media torta':'Prefiere la torta entera') :
            prefs.half ? 'Prueba a partir el pan la próxima vez' : 'Prueba con el pan entero la próxima vez';
          if (!prefs.halfKnown && details.half === prefs.half) {
            discovered = c.gustos.merienda = true;
            message = cake ? (prefs.half?'Prefiere media torta':'Prefiere la torta entera') :
              prefs.half ? 'Prefiere el pan partido' : 'Prefiere el pan entero';
          }
          break;
        case 'jugar':
          n.alegria += 25;
          n.energia -= 10;
          n.hambre -= 5;
          c.ultimaAventura = 'jugar';
          // Solo rota al guardar la primera devolución de una visita.
          c.apertura = ((Number.isInteger(c.apertura) ? c.apertura : 0) + 1) % 12;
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
          message = brush ? 'Cepillado completo' : 'Manto limpio';
          break;
        case 'curar':
          if (checkup !== prefs.checkup) return blocked('La salud ha cambiado. Vuelve a examinarlo.');
          if (checkup) message = 'Revisión completa';
          else {
            n.salud += 40;
            n.alegria -= 5;
            message = 'Recupera fuerzas';
          }
          break;
        case 'dormir':
          // Si se despierta solo durante el gesto, levantar la luz sigue
          // significando despertar. No invertir el estado recién actualizado.
          c.durmiendo = !waking;
          message = waking ? 'Se despereza' : 'Descansa en el refugio';
          break;
        default:
          return blocked('Cuidado desconocido.');
      }

      confirmed = true;
      IB.clampNeeds(c);
      const bond = checkup ? 0 : IB.bond(c, action, now);
      const evolved = IB.stage(c) !== stage;
      if (evolved) message += ' · ' + c.nombre + ' ha evolucionado a ' + IB.STAGE_NAMES[IB.stage(c)];
      const result = record(c, action, details, { ok: true, message, bond, ups, evolved, replayed: false, discovered, brush, checkup });
      if (!result.learned) {
        if (joy) result.message += ' · +' + joy + ' alegría';
        if (bond) result.message += ' · +' + bond + ' vínculo';
      }
      return result;
    };
  };
})();
