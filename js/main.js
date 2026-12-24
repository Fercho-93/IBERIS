// IBERIS — interfaz y flujo principal
(function () {
  const $ = (s) => document.querySelector(s);
  let C = null; // criatura actual
  const trial = new URLSearchParams(location.search).get('prueba');
  const lab = !IB.native && Object.hasOwn(IB.SPECIES,trial);
  const save = () => { if (!lab) IB.save(C); };
  let school;
  let cleanup = null;

  const NEEDS = [['hambre', 'Comida'], ['energia', 'Energía'], ['alegria', 'Alegría'], ['higiene', 'Higiene'], ['salud', 'Salud']];

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // ---------------- Pantalla de inicio ----------------
  function renderStart() {
    const list = $('#species-list');
    list.innerHTML = Object.entries(IB.SPECIES).map(([id, sp]) => `
      <button class="species-card" data-id="${id}">
        <span class="portrait" style="background-image:url(${IB.scene(id)})">${IB.sprite(id, 'normal')}</span>
        <strong>${sp.nombre}</strong>
        <span class="chip" style="background:${IB.TYPES[sp.tipo].color}">${IB.TYPES[sp.tipo].nombre}</span>
        <small>${sp.desc}</small>
      </button>`).join('');
    list.querySelectorAll('.portrait').forEach(IB.stillSprite);
    let chosen = null;
    list.onclick = (e) => {
      const b = e.target.closest('.species-card');
      if (!b) return;
      chosen = b.dataset.id;
      const portrait = b.querySelector('.portrait');
      portrait.innerHTML = IB.sprite(chosen, 'feliz');
      IB.animateSprite(portrait, 'jugar');
      list.querySelectorAll('.selected').forEach((prev) => {
        if (prev === b) return;
        const old=prev.querySelector('.portrait');
        old.innerHTML=IB.sprite(prev.dataset.id, 'normal');
        IB.stillSprite(old);
      });
      list.querySelectorAll('.species-card').forEach((x) => x.classList.toggle('selected', x === b));
      $('#name-input').placeholder = IB.SPECIES[chosen].sugerido;
      $('#btn-born').disabled = false;
    };
    $('#btn-born').onclick = () => {
      if (!chosen) return;
      const name = ($('#name-input').value.trim() || IB.SPECIES[chosen].sugerido).slice(0, 16);
      C = IB.newCreature(chosen, name);
      showGame();
      toast(`${name} llega al valle.`);
      IB.haptic('success');
      setTimeout(() => IB.notify.ask(), 1500); // pedir permiso de avisos en contexto
    };
  }

  function showGame() {
    $('#screen-start').classList.add('hidden');
    $('#species-list').replaceChildren();
    $('#screen-game').classList.remove('hidden');
    $('#stage').style.backgroundImage = `url(${IB.scene(C.especie)})`;
    IB.initCompanion(C);
    // Guardar la adopción o la migración antes de que el reloj actualice
    // las necesidades. Recargar una partida intacta no debe cambiar la copia.
    save();
    IB.preloadArt(C.especie, IB.stage(C));
    school=IB.school(C,{open:openOverlay,close:closeOverlay,blocked,save,bond:rewardBond,levelLines,lab});
    IB.rest(C);
    render(false);
    if (C.vinculo >= 20 && IB.mood(C) === 'feliz') {
      IB.animateSprite($('#sprite-holder'), 'jugar');
      toast(`¡${C.nombre} ha venido a saludarte!`);
    }
  }

  // ---------------- Render principal ----------------
  function render(persist=true) {
    if (!C) return;
    IB.tick(C);
    const sp = IB.SPECIES[C.especie], mood = IB.mood(C), stage = IB.stage(C);
    $('#c-name').textContent = C.nombre;
    $('#c-sub').innerHTML = `${sp.nombre} · <span class="chip" style="background:${IB.TYPES[sp.tipo].color}">${IB.TYPES[sp.tipo].nombre}</span> · ${IB.STAGE_NAMES[stage]}`;
    $('#c-level').textContent = 'Nv ' + C.nivel;
    $('#c-xp').style.width = (C.xp / IB.xpNext(C)) * 100 + '%';
    $('#c-xp-txt').textContent = `${C.xp} / ${IB.xpNext(C)} XP`;
    $('#persona').textContent = IB.NATURES[C.caracter].name;
    $('#bond').textContent = 'Vínculo ' + C.vinculo + '/100';
    $('#note-count').textContent = C.cuaderno.length + '/6';
    $('#companion').setAttribute('aria-label', `${IB.NATURES[C.caracter].name}, vínculo ${C.vinculo} de 100. Ver evoluciones`);
    const holder = $('#sprite-holder'), key = C.especie + mood + stage + IB.coat(C);
    if (holder.dataset.key !== key) {
      IB.companionSprite(holder, C, mood, stage);
      holder.dataset.key = key;
    }
    holder.setAttribute('aria-label', C.durmiendo ? C.nombre + ' está durmiendo' : 'Acariciar a ' + C.nombre);
    holder.disabled = C.durmiendo;
    const message = IB.careInvitation(C);
    IB.valleyChanges($('#stage'), C);
    IB.dayButton($('#day-trip'), $('#stage'), C);
    if ($('#bubble').textContent !== message) $('#bubble').textContent = message;
    $('#stage').className = 'stage ' + (C.durmiendo ? 'night' : '');
    $('#needs').innerHTML = NEEDS.map(([k, l]) => {
      const v = k==='energia' ? Math.floor(C.nec[k]) : Math.round(C.nec[k]);
      return `<div class="need ${v < 25 ? 'low' : v < 50 ? 'mid' : ''}" style="--v:${v}" role="img" aria-label="${l}: ${v} de 100"><span>${l}</span><b>${v}</b></div>`;
    }).join('');
    $('#act-dormir').innerHTML = C.durmiendo ? IB.icon('despertar') + '<span>Despertar</span>' : IB.icon('dormir') + '<span>Dormir</span>';
    $('#act-curar span').textContent = C.nec.salud >= 60 ? 'Revisar' : 'Curar';
    $('[data-act="lavar"] span').textContent = C.nec.higiene > 95 ? 'Cepillar' : 'Lavar';
    school.status();
    if(persist) save();
  }

  function pet(event) {
    if (!C || C.durmiendo) return;
    const zone = event.petZone || event.currentTarget.dataset.stroke;
    const result = careCommit('pet')({ zone });
    if (result.ok) {
      IB.animateSprite($('#sprite-holder'), 'pet');
      IB.audio.play('pet', { species: C.especie });
    }
    toast(result.message);
  }

  function rewardBond(action) {
    const previousCost = IB.trainingCost(C);
    const added = IB.bond(C, action);
    if (IB.trainingCost(C) !== previousCost) school.tip();
    if (added && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('#companion').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 440);
    }
    return added;
  }

  // ---------------- Cuidar ----------------
  function careCommit(action, practice=false) {
    const session = action === 'pet' ? null : IB.careSession(C, action);
    const visit = IB.careVisit(C,action, details => (session || IB.careSession(C,action))(details), practice);
    return details => {
      const previousCost = IB.trainingCost(C);
      // Cada pasada puede descubrir una zona. La alegría y el vínculo
      // mantienen su propio intervalo, incluso al acariciar en el paisaje.
      const result = visit(details);
      if (result.ok && (!result.replayed || result.learned || result.day)) {
        if (IB.trainingCost(C) !== previousCost) school.tip();
        render();
        IB.haptic(result.learned || result.discovered || result.evolved ? 'success' : 'light');
      }
      return result;
    };
  }

  function doAction(action) {
    IB.tick(C);
    const reason = IB.careBlock(C, action);
    const practice = !!reason && !C.durmiendo && ['comer','jugar'].includes(action);
    if (reason && !practice) return toast(reason);
    openOverlay(box => IB.careScene(box, C, action, careCommit(action, practice), closeOverlay,
      false, {practice, diary, next:doAction}));
  }

  function diary() {
    IB.tick(C);
    openOverlay(box => IB.openDiary(box, C, doAction, () => render()));
  }

  function errands() {
    IB.tick(C);
    if (C.durmiendo) return toast(C.nombre + ' está durmiendo…');
    openOverlay(box => IB.errand(box, C, () => {
      C.ultimaAventura = 'encargos';
      render();
    }, closeOverlay));
  }

  // ---------------- Overlay (minijuegos y combates) ----------------
  let returnFocus;
  function openOverlay(setup) {
    document.dispatchEvent(new Event('iberis:cancel-gesture'));
    $('#toast').classList.remove('show');
    const overlay = $('#overlay'), box = $('#overlay-box');
    if (overlay.classList.contains('hidden')) returnFocus = document.activeElement;
    if (cleanup) cleanup();
    $('#screen-start').inert = $('#screen-game').inert = true;
    overlay.classList.remove('hidden');
    cleanup = setup(box) || null;
    if (!box.contains(document.activeElement)) {
      const start = box.querySelector('.btn.big:not(:disabled)') || $('#overlay-close');
      start.focus({ preventScroll: true });
    }
    $('.overlay-panel').scrollTop = 0;
  }
  function closeOverlay() {
    document.dispatchEvent(new Event('iberis:cancel-gesture'));
    if (cleanup) cleanup();
    cleanup = null;
    $('#overlay').classList.add('hidden');
    $('#overlay-box').innerHTML = '';
    $('#screen-start').inert = $('#screen-game').inert = false;
    render();
    returnFocus?.focus({ preventScroll: true });
    returnFocus = null;
  }
  function levelLines(ups, stageBefore) {
    const out = [];
    if (ups) out.push(`¡Sube a nivel ${C.nivel}! (+${ups} ${IB.STAT_NAMES[IB.SPECIES[C.especie].especial.stat]})`);
    if (IB.stage(C) !== stageBefore) out.push(`¡${IB.esc(C.nombre)} ha evolucionado a ${IB.STAGE_NAMES[IB.stage(C)]}!`);
    return out;
  }

  function blocked(minEnergy) {
    IB.tick(C);
    if (C.durmiendo) return toast(`${C.nombre} está durmiendo. Despiértalo primero.`), true;
    if (C.nec.salud < 30) return toast('Está enfermo. Cúralo antes.'), true;
    if (C.nec.energia < minEnergy) return toast('Está demasiado cansado. Déjale dormir.'), true;
    return false;
  }

  // Solo el servidor confirma los combates entre jugadores.
  function startOnline(mode, code) {
    if (blocked(15)) return;
    if (mode === 'join' && !/^[A-Z0-9]{5}$/.test(code)) return toast('El código de sala tiene 5 letras o números.');
    openOverlay(box => IB.onlineBattle(box,C,mode,code,school.onlineResult,school.settleOnline));
  }

  function graphicsSettings() {
    const button=$('#graphics');
    function update() {
      if (['brizna','papel'].includes($('#stage').dataset.renderer)) {
        button.hidden=button.disabled=false;
        button.textContent='Estilos ›';
        button.title='Cambiar el estilo del espíritu';
        button.setAttribute('aria-label',button.title);
        return;
      }
      const current=IB.animalRenderer();
      const label={webgpu:'WebGPU',webgl:'WebGL 2',canvas:'2D'}[current];
      button.hidden=false;
      button.disabled=!IB.gpu?.available;
      button.textContent=button.disabled?label:label+' ⇄';
      const next=current==='webgpu'?'WebGL 2':'WebGPU';
      const help=button.disabled?'Gráficos en '+label:'Gráficos en '+label+'. Cambiar a '+next;
      button.setAttribute('aria-label',help);
      button.title=help;
    }
    update();
    // Una pérdida de contexto WebGL también puede dejar la partida en 2D.
    new MutationObserver(update).observe($('#stage'),{attributeFilter:['data-renderer']});
    button.onclick=()=>{
      if(['brizna','papel'].includes($('#stage').dataset.renderer)) IB.openStudio(C.especie);
      else IB.gpu?.toggle();
    };
    if(!IB.gpu) return;
    IB.gpu.onChange=()=>{
      update();
      IB.refreshPortraits();
    };
  }

  const soundKey='iberis_sound';
  function settings(box) {
    box.innerHTML=`<section class="game-settings">
      <h2>Ajustes</h2>
      <fieldset class="feedback-settings">
        <legend>Sonido y vibración</legend>
        <label><input id="game-sound" type="checkbox">Efectos de sonido</label>
        <label id="haptics-row" hidden><input id="game-haptics" type="checkbox">Vibración</label>
      </fieldset>
      <p class="version" id="version"></p>
      <button id="btn-reset" type="button" class="link">Reiniciar partida</button>
    </section>`;
    $('#version').textContent = IB.CONFIG.version;
    const sound=$('#game-sound'), haptics=$('#game-haptics');
    sound.checked=IB.audio.enabled();
    sound.onchange=()=>{
      IB.audio.setEnabled(sound.checked);
      if(sound.checked) IB.audio.play('care',{species:C.especie});
      try { localStorage.setItem(soundKey,sound.checked?'on':'off'); } catch { /* solo en memoria */ }
    };
    $('#haptics-row').hidden=!IB.native;
    haptics.checked=IB.hapticsEnabled();
    haptics.onchange=()=>{
      IB.setHapticsEnabled(haptics.checked);
      if(haptics.checked) IB.haptic('light');
    };
    $('#btn-reset').onclick=()=>{
      if (confirm(`¿Seguro? ${C.nombre} se irá para siempre.`)) IB.reset().then(()=>location.reload());
    };
  }

  // ---------------- Arranque ----------------
  async function init() {
    document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = IB.icon(i.dataset.icon)));
    await IB.nativeInit({ getCreature: () => lab ? null : C, onResume: () => render(false) });
    try { IB.audio.setEnabled(localStorage.getItem(soundKey)==='on'); } catch { /* sin sonido */ }
    document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => doAction(b.dataset.act)));
    document.querySelectorAll('nav [data-tab]').forEach((b) => (b.onclick = () => {
      document.dispatchEvent(new Event('iberis:cancel-gesture'));
      $('#toast').classList.remove('show');
      const tab=b.dataset.tab;
      if(lab && tab==='cuidar') return;
      if(lab) history.replaceState(null,'','#'+tab);
      $('#screen-game').classList.toggle('in-school',tab!=='cuidar');
      document.querySelectorAll('nav [data-tab]').forEach((x) => {
        x.classList.toggle('active',x===b);
        x.setAttribute('aria-pressed',String(x===b));
      });
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + tab));
      if(tab!=='cuidar') school.show(tab);
      $('#screen-game main').scrollTop=0;
    }));
    const holder = $('#sprite-holder');
    holder.onclick = pet;
    $('#stage').onpointermove = (event) => IB.lookAt(holder, event);
    const album = () => openOverlay(box => IB.album(box, C));
    IB.openStudio = species => {
      openOverlay(box => IB.studio(box, species, selection => {
        openOverlay(next => IB.album(next, C, false, false, selection));
      }, C?.especie));
    };
    IB.openIdeas = species => {
      openOverlay(box => IB.ideas(box, species, selection => {
        openOverlay(next => IB.album(next, C, false, false, selection));
      }, C?.especie));
    };
    $('#album-start').onclick = $('#companion').onclick = album;
    $('#day-trip').onclick = diary;
    $('#notebook').onclick = () => {
      album();
      $('.field-notes').open = true;
      $('.field-notes summary').focus({preventScroll:true});
    };
    IB.openRehearsal = () => {
      if (!C || C.durmiendo || !C.cuaderno.includes('duo')) return;
      const rehearse=IB.rehearsal(C);
      openOverlay(box => IB.careScene(box, C, 'jugar', details => {
        const result=rehearse(details);
        if (result.ok) save();
        return result;
      }, closeOverlay, true));
    };
    $('#overlay-close').onclick = closeOverlay;
    $('#btn-online').onclick = () => startOnline('queue');
    $('#btn-room').onclick = () => startOnline('create');
    $('#btn-join').onclick = () => startOnline('join', $('#room-code').value.trim().toUpperCase());
    $('#version-start').textContent = 'Versión ' + IB.CONFIG.version;
    $('#errands').onclick = errands;
    $('#server-url').value = IB.serverUrl();
    $('#btn-server').onclick = () => {
      const v = $('#server-url').value.trim().replace(/\/+$/, '');
      if (v && !/^https?:\/\/[^\s]+$/.test(v)) return toast('La dirección debe empezar por http:// o https://');
      IB.setServerUrl(v);
      $('#server-url').value = IB.serverUrl();
      school.network();
      toast('Servidor guardado');
    };
    $('#btn-settings').onclick = () => openOverlay(settings);
    // Los cambios de juego y la pausa ya guardan la partida. Actualizar los
    // indicadores sin escribir en disco ni reconstruir la interfaz oculta.
    setInterval(() => {
      if (!IB.paused && !document.hidden && !$('#screen-game').inert) render(false);
    }, 15000);

    if(lab) {
      // Este compañero solo vive en esta pestaña. Durante la pausa tampoco
      // se entrega al guardado nativo la referencia a la partida temporal.
      C=IB.newCreature(trial,IB.SPECIES[trial].sugerido);
      const link=$('#playtest');
      link.hidden=false;
      link.innerHTML=`<a href="./">‹ Mi partida</a><span>Prueba sin guardar</span>
        <select aria-label="Cambiar animal">${Object.entries(IB.SPECIES).map(([id,sp])=>'<option value="'+id+'">'+sp.nombre+'</option>').join('')}</select>`;
      const pick=link.querySelector('select');
      pick.value=trial;
      pick.onchange=()=>{
        const url=new URL(location.href);
        url.searchParams.set('prueba',pick.value);
        location.replace(url);
      };
      $('nav [data-tab=cuidar]').hidden=true;
      showGame();
      $(location.hash==='#combatir'?'nav [data-tab=combatir]':'nav [data-tab=entrenar]').click();
      return;
    }
    C = IB.load();
    if (C && IB.SPECIES[C.especie]) showGame();
    else { C = null; renderStart(); }
    if (C && ['#entrenar','#combatir'].includes(location.hash)) $('nav [data-tab='+location.hash.slice(1)+']').click();
    graphicsSettings();
    if (location.hash === '#espiritus') IB.openStudio(C?.especie);
    if (location.hash === '#criaturas') IB.openIdeas(C?.especie);
    if (location.hash === '#evoluciones') album();
    if (location.hash === '#habitat') openOverlay(box => IB.album(box, C, true));
    if (location.hash === '#paisaje') openOverlay(box => IB.album(box, C, true, true));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
