// La vista previa nunca escribe en la criatura ni altera el nivel de juego.
(function () {
  const stages = { cria: 1, joven: 5, adulto: 10 };
  const poses = { normal: 'En reposo', feliz: 'Feliz', triste: 'Triste', dormido: 'Dormido', enfermo: 'Enfermo' };

  function fieldNotes(c) {
    const prefs = IB.carePreferences(c);
    const portion = !prefs.halfKnown ? 'su ración preferida' : prefs.half ? 'el pan partido' : 'el pan entero';
    const game = {
      lince: ['Espera a que se agazape y cambia de lado.', 'Se agazapa justo antes de cambiar de dirección.'],
      buho: ['Repite las tres notas a compás.', 'Completa tu motivo con una tercera nota.'],
      toro: ['Orienta el pase al hombro y anticipa el retorno.', 'El hombro marca la dirección del retorno.'],
    };
    const mouth = c.especie === 'buho' ? 'el pico' : 'la boca';
    const entries = {
      pet: ['Acariciar', 'Acompaña la exhalación con la mano.', 'Se relaja al acariciarlo mientras exhala.'],
      comer: ['Comer', 'Ofrécele ' + portion + ' cuando abra ' + mouth + '.', 'Abre ' + mouth + ' para recibir ' + portion + '.'],
      jugar: ['Jugar', ...game[c.especie]],
      lavar: ['Lavar', 'Aclara o cepilla de arriba abajo.', 'Las fibras se ordenan con pasadas descendentes.'],
      curar: [prefs.checkup ? 'Revisar' : 'Curar', 'Localiza el pulso y mantén la mano quieta.', 'El pulso se estabiliza al sostener el contacto.'],
      dormir: ['Dormir', 'Sigue dos exhalaciones al bajar la luz.', 'Relaja el cuerpo tras dos exhalaciones.'],
    };
    const dusk = IB.hasDusk(c) ? 'Para jugar al ocaso, elige Jugar › Breve › Ocaso.' :
      c.cuaderno.length ? 'Aprende otra técnica para jugar al ocaso.' : 'Aprende dos técnicas para jugar al ocaso.';
    const workshops = {
      pet:'Juega tres pulsos y consigue una media de 80. Un giro de cabeza puede ser un amago.',
      jugar:'Consigue 85 de media entre el retrato del zorro y su salto.',
      comer:'Sirve la ración preferida y consigue 85 puntos. Cata una miga antes de retirar el pan.',
      lavar:'Consigue 75 puntos al soltar la tierra y desenredar el manto.',
      curar:'Compensa las tres señales y consigue al menos 75 puntos.',
      dormir:'Resguarda el nido y al menos dos flores de la crecida.'
    };
    const rows = Object.entries(entries).map(([action, [label, hint, observation]]) => {
      const id = IB.careTechniques[action], observed = c.cuaderno.includes(id);
      return `<li class="${observed ? 'observed' : ''}">
        ${IB.icon(action === 'pet' ? 'salud' : action)}
        <div><small>${label} · ${observed ? 'Anotada' : 'Por descubrir'}</small>
        <b>${IB.techniqueTitle(c, id)}</b><p>${workshops[action]} Breve · ${observed ? observation : hint}</p></div></li>`;
    });
    return `<details class="field-notes">
      <summary>Cuaderno de campo <span>${c.cuaderno.length} / ${rows.length}</span></summary>
      <p>${dusk}</p>
      ${c.cuaderno.includes('duo') ? `<button class="rehearse btn" type="button" ${c.durmiendo?'disabled':''}>
        Ensayar · Mejor serie ${Number.isSafeInteger(c.mejorSerie)?c.mejorSerie:0}</button>
        <p>${c.durmiendo?'Disponible al despertar.':'Encadena técnicas sin gastar energía ni ganar XP.'}</p>` : ''}
      <ul>${rows.join('')}</ul>
    </details>`;
  }

  function bondInfo(c) {
    const nature = IB.NATURES[c.caracter];
    const prefs = IB.carePreferences(c);
    const pet = prefs.zoneKnown ? 'Le encanta que le acaricies ' + prefs.zoneName + '.' :
      'Al acariciarlo, fíjate en qué parte del cuerpo te acerca.';
    const food = prefs.halfKnown ? 'Prefiere el pan ' + (prefs.half ? 'partido.' : 'entero.') :
      'Prueba a ofrecerle el pan entero o partido.';
    const next = c.vinculo < 20 ? 'A los 20 puntos te saludará al volver.' :
      c.vinculo < 50 ? 'A los 50 puntos entrenar costará 11 de energía.' :
      c.vinculo < 80 ? 'A los 80 puntos entrenar costará 10 de energía.' :
      'Entrenar juntos solo cuesta 10 de energía.';
    return `<section class="affinity">
      <div><b>${IB.bondName(c)}</b><strong>${c.vinculo} / 100</strong></div>
      <progress max="100" value="${c.vinculo}" aria-label="Vínculo"></progress>
      <p>${IB.esc(c.nombre)} es ${nature.name.toLowerCase()}. Le encanta ${nature.likes} y eso suma 2 puntos extra de vínculo.</p>
      <p>${next}</p></section>
      <section class="affinity">
      <div><b>Sus gustos</b><strong>${Number(prefs.zoneKnown) + Number(prefs.halfKnown)} / 2</strong></div>
      <p><b>Caricias</b> · ${pet}</p><p><b>Alimentación</b> · ${food}</p></section>`;
  }

  IB.album = (box, c, explore = false, expanded = false, selection = null) => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) explore = false;
    const lights = { dia: 'Día', dorado: 'Ocaso', noche: 'Noche' };
    let light = IB.daylight(new Date().getHours());
    let species = selection || c?.especie || 'lince', stage = c ? IB.stage(c) : 'adulto', mood = 'normal';
    const switcher = (items, key) => `<div class="switcher">${Object.entries(items).map(([id, label]) =>
      `<button data-${key}="${id}">${label}</button>`).join('')}</div>`;
    box.innerHTML = `<div class="album">
      <h2>Evoluciones</h2>
      ${switcher(Object.fromEntries(Object.entries(IB.SPECIES).map(([id, sp]) => [id, sp.nombre])), 'animal')}
      ${c ? fieldNotes(c) : ''}
      <div class="album-scene">
        <button class="scene-expand" type="button"></button>
        <div class="album-actor"></div>
        <div class="scene-controls">
          <button class="album-roam">Explorar</button>
          <button class="album-pose" aria-label="Cambiar postura"></button>
          <button class="album-light" aria-label="Cambiar luz"></button>
          <button class="album-style" type="button"></button>
        </div>
      </div>
      ${switcher(Object.fromEntries(Object.entries(stages).map(([id, level]) =>
        [id, `${IB.STAGE_NAMES[id]}<small>Nv. ${level}</small>`])), 'age')}
      <button class="album-special" type="button">${IB.icon('combatir')}<b></b><span>Probar ▶</span></button>
      <div class="art-catalog">
        <button class="open-studio" type="button">Espíritus 3D <span aria-hidden="true">›</span></button>
        <button class="open-ideas" type="button">Bocetos vivos <span aria-hidden="true">›</span></button>
      </div>
      <p class="album-caption"></p><div class="album-bond"></div></div>`;
    box.querySelector('.open-studio').onclick = () => IB.openStudio(species);
    box.querySelector('.open-ideas').onclick = () => IB.openIdeas(species);
    const actor = box.querySelector('.album-actor');
    const notes = box.querySelector('.field-notes');
    notes?.querySelector('.rehearse')?.addEventListener('click',()=>IB.openRehearsal());
    const poseButton = box.querySelector('.album-pose');
    const special = box.querySelector('.album-special');
    special.onclick = () => {
      if (explore || reduced.matches || actor.dataset.motion === 'special') return;
      mood = 'normal';
      labelPose();
      IB.changeMood(actor,mood);
      IB.animateSprite(actor,'especial');
    };

    const scene = box.querySelector('.album-scene');
    const overlay = box.closest('.overlay');
    const expand = scene.querySelector('.scene-expand');
    // Ampliar el mismo escenario conserva la postura, el giro y la luz.
    // También funciona en las aplicaciones web de iOS sin la API Fullscreen.
    function resize(large) {
      expanded = large;
      overlay.classList.toggle('landscape-view', large);
      expand.innerHTML = IB.icon(large ? 'reducir' : 'ampliar');
      expand.setAttribute('aria-label', large ? 'Volver a Evoluciones' : 'Ampliar paisaje');
      expand.setAttribute('aria-expanded', large);
    }
    expand.onclick = () => resize(!expanded);
    function escape(event) {
      if (event.key === 'Escape' && expanded) {
        resize(false);
        expand.focus();
      }
    }
    resize(expanded);
    document.addEventListener('keydown', escape);
    scene.onpointermove = event => IB.lookAt(actor, event);
    const roam = box.querySelector('.album-roam');
    const style=scene.querySelector('.album-style');
    // La comparación en el álbum es temporal. El visor guarda el acabado.
    function showStyle() {
      if (scene.dataset.finish != null && IB.miniStyle?.(species) != null) {
        const labels=IB.mini.finishes, index=Number(scene.dataset.finish);
        style.textContent=labels[index]+' ⇄';
        style.setAttribute('aria-label','Estilo '+labels[index]+'. Cambiar a '+labels[(index+1)%labels.length]);
        return;
      }
      const current=IB.painted?'Pintado':'Clásico';
      const next=IB.painted?'Clásico':'Pintado';
      style.textContent=current+' ⇄';
      style.setAttribute('aria-label','Estilo '+current+'. Cambiar a '+next);
    }
    style.onclick=()=>{
      if (scene.dataset.finish != null && IB.miniStyle?.(species) != null) {
        scene.dataset.finish=(Number(scene.dataset.finish)+1)%IB.mini.finishes.length;
        showStyle();
        return;
      }
      IB.painted=!IB.painted;
      showStyle();
      IB.refreshPortraits();
    };
    showStyle();
    const lighting = box.querySelector('.album-light');
    function illuminate() {
      scene.dataset.light = light;
      lighting.textContent = lights[light] + ' ›';
    }
    lighting.onclick = () => {
      const keys = Object.keys(lights);
      light = keys[(keys.indexOf(light)+1)%keys.length];
      illuminate();
    };
    illuminate();
    roam.onclick = () => {
      explore = !explore;
      mood = 'normal';
      draw();
    };
    function labelPose() {
      poseButton.textContent = explore ? (mood === 'dormido' ? 'Despertar' : 'Dormir') : poses[mood] + '  ›';
      poseButton.setAttribute('aria-label', explore ? poseButton.textContent : 'Cambiar postura');
    }
    function draw() {
      if (scene.dataset.species !== species) {
        scene.dataset.species=species;
        const finish=IB.miniStyle?.(species);
        if(finish==null) delete scene.dataset.finish;
        else scene.dataset.finish=finish;
        showStyle();
      }
      scene.dataset.explore = explore;
      roam.setAttribute('aria-pressed',explore);
      roam.textContent = explore ? 'Parar' : 'Explorar';
      labelPose();
      const companion = c?.especie === species ? c : null;
      if (notes) notes.hidden = !companion;
      const coat = companion && stage !== 'cria' ? IB.coat(companion) : 'natural';
      box.querySelector('.album-scene').style.backgroundImage = `url(${IB.scene(species)})`;
      box.querySelectorAll('[data-animal]').forEach(b => b.setAttribute('aria-pressed', b.dataset.animal === species));
      box.querySelectorAll('[data-age]').forEach(b => b.setAttribute('aria-pressed', b.dataset.age === stage));
      actor.style.removeProperty('transform');
      delete actor.dataset.motion;
      actor.innerHTML = IB.sprite(species, mood, stage, companion);
      IB.animateSprite(actor, mood === 'feliz' ? 'jugar' : '');
      const ability=IB.SPECIES[species].especial;
      special.querySelector('b').textContent=ability.nombre;
      special.setAttribute('aria-label','Probar '+ability.nombre);
      const caption = box.querySelector('.album-caption');
      caption.textContent = explore ? 'Toca el suelo para guiarlo. Desliza el dedo por su frente, mejillas o cuerpo para acariciarlo.' : coat === 'natural'
        ? 'Desde el nivel 5, el atributo más entrenado cambia el color de la criatura.'
        : `Tono ${IB.COATS[coat].toLowerCase()} por tu entrenamiento de ${IB.STAT_NAMES[coat].toLowerCase()}.`;
      box.querySelector('.album-bond').innerHTML = companion ? bondInfo(companion) :
        `<p class="ability-label">Especial de ${IB.STAT_NAMES[ability.stat].toLowerCase()} · <b>${ability.nombre}</b></p>`;
    }
    box.querySelectorAll('[data-animal]').forEach(b => b.onclick = () => { species = b.dataset.animal; draw(); });
    box.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { stage = b.dataset.age; draw(); });
    poseButton.onclick = () => {
      if (explore && !reduced.matches) {
        mood = mood === 'dormido' ? 'normal' : 'dormido';
        IB.changeMood(actor,mood);
        IB.animateSprite(actor,mood === 'dormido' ? 'dormir' : 'despertar');
        labelPose();
        return;
      }
      explore = false;
      const keys = Object.keys(poses);
      mood = keys[(keys.indexOf(mood) + 1) % keys.length];
      if (['webgl','webgpu','brizna'].includes(scene.dataset.renderer) && !reduced.matches) {
        IB.changeMood(actor,mood);
        IB.animateSprite(actor,mood==='feliz' ? 'jugar' : '');
        labelPose();
        return;
      }
      draw();
    };
    draw();
    return () => {
      document.removeEventListener('keydown', escape);
      overlay.classList.remove('landscape-view');
    };
  };
})();
