// IBERIS — ilustraciones de las criaturas e iconos de la interfaz.
(function () {
  const SCALE = { cria: 0.82, joven: 0.91, adulto: 1 };

  // Devuelve la ilustración de una criatura. mood: feliz | normal | triste | dormido | enfermo
  IB.sprite = (especie, mood = 'normal', stage = 'cria', creature = null) => {
    const coat = creature && stage !== 'cria' ? IB.coat(creature) : 'natural';
    return `<div class="sprite mood-${mood}" data-species="${especie}" data-mood="${mood}" data-stage="${stage}" data-coat="${coat}" data-nature="${IB.NATURES[creature?.caracter] ? creature.caracter : ''}" style="--s:${SCALE[stage]}">
      <img decoding="async" src="img/${especie}-${stage}-${mood}.webp" alt="${IB.SPECIES[especie].nombre}" draggable="false"></div>`;
  };

  // Paisaje de cada especie
  IB.scene = (especie) => `img/valle-${IB.SPECIES[especie].paisaje}.webp`;

  // Descarga por adelantado los estados de una criatura para que el cambio sea inmediato.
  IB.preloadArt = (especie, stage) => {
    if (IB.miniStyle?.(especie) != null) return;
    for (const mood of ['feliz','normal','triste','dormido','enfermo']) {
      const img = new Image();
      img.decoding = 'async';
      img.fetchPriority = 'low';
      img.src = `img/${especie}-${stage}-${mood}.webp`;
    }
  };

  // Iconos de línea (24x24)
  const ICONS = {
    ampliar: '<path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/>',
    reducir: '<path d="M4 10h6V4M14 4v6h6M20 14h-6v6M10 20v-6H4"/>',
    comer: '<path d="M4 13h16a8 8 0 0 1-5 7H9a8 8 0 0 1-5-7z"/><path d="M8 9c0-2 2-2 2-4M13 9c0-2 2-2 2-4"/>',
    jugar: '<circle cx="12" cy="12" r="8.5"/><path d="M5.5 6.5c4 3 4 8 0 11M18.5 6.5c-4 3-4 8 0 11"/>',
    lavar: '<path d="M12 3.5c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0c0-3 2-5.500 6-10.500z"/><path d="M9.500 14.500a2.800 2.800 0 0 0 2.500 2.500"/>',
    dormir: '<path d="M19.500 14.500A8.500 8.500 0 0 1 9.500 4.500a8.500 8.500 0 1 0 10 10z"/>',
    despertar: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/>',
    curar: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 14z"/><path d="M4 21c3-6 6-9 10-11"/>',
    energia: '<path d="M13 3L5.500 13.500H11L10 21l8-11h-5.500z"/>',
    salud: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
    cuidar: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    entrenar: '<path d="M3 20l6-11 4 6 2.500-4L21 20z"/><path d="M9 9V3.500l4 1.700-4 1.700"/>',
    combatir: '<path d="M4 4l11 11M4 4v3l9.500 9.500M20 4L9 15M20 4v3l-9.500 9.500"/><path d="M5 14l5 5M4 20l3.500-3.500M19 14l-5 5M20 20l-3.500-3.500"/>',
    fuerza: '<path d="M4 9v6M7 6.500v11M17 6.500v11M20 9v6M7 12h10"/>',
    agilidad: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
    mente: '<path d="M9 18h6M10 21h4"/><path d="M8.500 15A6.500 6.500 0 1 1 15.500 15c-.6.500-.8 1.500-.8 3H9.300c0-1.500-.2-2.500-.8-3z"/>',
    defensa: '<path d="M12 3l7.500 3v5.500c0 4.500-3 7.500-7.500 9.500-4.500-2-7.500-5-7.500-9.500V6z"/>',
    memoria: '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><path d="M15 16.500l1.500 1.500 3-3.500"/>',
    precision: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 1.500V6M12 18v4.500M1.500 12H6M18 12h4.500"/>',
    logica: '<path d="M4 8h4.500a2 2 0 1 1 4 0H17v4.500a2 2 0 1 1 0 4V20H4z"/>',
  };
  Object.assign(ICONS, { hambre: ICONS.comer, alegria: ICONS.jugar, higiene: ICONS.lavar });
  IB.icon = (n) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
})();
