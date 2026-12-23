// IBERIS — carácter, confianza y aspecto. No se envían datos personales al rival.
(function () {
  IB.NATURES = {
    inquieto: { name: 'Inquieto', favorite: 'jugar', likes: 'jugar contigo', pace: 1.24, line: 'Prepara el siguiente salto.' },
    afectuoso: { name: 'Afectuoso', favorite: 'pet', likes: 'recibir caricias', pace: .86, line: 'Se acerca a tu mano.' },
    curioso: { name: 'Curioso', favorite: 'entrenar', likes: 'entrenar contigo', pace: 1.06, line: 'Explora el terreno.' },
  };

  IB.careTechniques = {
    pet: 'pulso', comer: 'corte', jugar: 'duo', lavar: 'manto', curar: 'alivio', dormir: 'ocaso',
  };
  const validTechniques = new Set(Object.values(IB.careTechniques));
  IB.hasDusk = c => (c?.cuaderno?.length ?? 0) >= 2;

  // Se ejecuta también en guardados v1 que aún no tienen estos campos.
  IB.initCompanion = (c) => {
    if (!Object.hasOwn(IB.NATURES, c.caracter)) c.caracter = IB.pick(Object.keys(IB.NATURES));
    c.vinculo = IB.clamp(Number.isFinite(c.vinculo) ? c.vinculo : 0);
    c.ultimosCuidados ??= {};
    // La preferencia se sortea una vez, también en las partidas anteriores.
    // Las dos presentaciones del pan sacian exactamente igual.
    if (typeof c.gustos?.panPartido !== 'boolean') c.gustos = { panPartido: IB.pick([true, false]) };
    const notes = Array.isArray(c.cuaderno) ? c.cuaderno : [];
    c.cuaderno = [...new Set(notes.filter(id => validTechniques.has(id)))];
    return c;
  };

  IB.bondName = (c) => c.vinculo >= 80 ? 'Inseparables' : c.vinculo >= 50 ? 'Amistad' :
    c.vinculo >= 20 ? 'Confianza' : 'Primeros pasos';

  IB.trainingCost = (c) => c.vinculo >= 80 ? 10 : c.vinculo >= 50 ? 11 : 12;

  // Cada actividad tiene su propio intervalo. Dormir sólo cuenta al acostarse.
  const reward = { pet: 2, jugar: 3, lavar: 2, comer: 3, dormir: 2, curar: 4, entrenar: 3, combatir: 3 };
  IB.bond = (c, action, now = Date.now()) => {
    if (!Object.hasOwn(reward, action) || (c.durmiendo && action !== 'dormir') ||
        (action === 'dormir' && !c.durmiendo)) return 0;
    const last = c.ultimosCuidados[action];
    if (last != null && now - last < 60000) return 0;
    const points = reward[action] + (IB.NATURES[c.caracter].favorite === action ? 2 : 0);
    const before = c.vinculo;
    c.vinculo = IB.clamp(before + points);
    c.ultimosCuidados[action] = now;
    return c.vinculo - before;
  };

  IB.COATS = { natural: 'Natural', fuerza: 'Cobre', agilidad: 'Dorado', mente: 'Ceniza', defensa: 'Umbrío' };
  // Sólo cuentan puntos entrenados, descontando los de nacimiento y de nivel.
  // Los dos clientes pueden deducirlo de la ficha de combate sin cambiar el protocolo.
  IB.coat = (c) => {
    const sp = IB.SPECIES[c.especie];
    let best = 0, coat = 'natural';
    for (const key of Object.keys(sp.base)) {
      const growth = sp.especial.stat === key ? c.nivel - 1 : 0;
      const earned = c.stats[key] - sp.base[key] - growth;
      if (earned > best) { best = earned; coat = key; }
      else if (earned === best) coat = 'natural';
    }
    return coat;
  };
})();
