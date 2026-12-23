// Las escuelas y el circuito comparten las reglas de la partida. Los ensayos
// pasan por los mismos juegos y nunca pasan por las funciones de recompensa.
IB.school = function(c,{open,close,blocked,save,bond,levelLines,lab}) {
  const $=s=>document.querySelector(s), tour=IB.circuit;
  const creature=IB.SPECIES[c.especie], games=IB.gamesFor(c.especie);
  let practice=false, route=tour.next(c);
  const energy=()=>Math.floor(c.nec.energia);
  const provisions=lab ? {...c.nec} : null;
  function refuel(){
    if(!lab) return;
    // El laboratorio no tiene pestaña Cuidar. Permite recorrer las nueve
    // pruebas sin agotar al compañero temporal ni alterar la partida.
    Object.assign(c.nec,provisions);
    c.ultimo=Date.now();
  }
  const common={memoria:'bosque',precision:'monte',logica:'dehesa',fuerza:'monte'};
  const roles={fuerza:'Ataque', agilidad:'Iniciativa', mente:'Réplica', defensa:'Resistencia'};
  function status(){
    refuel();
    for(const node of document.querySelectorAll('.school-name')) {
      node.textContent=c.nombre+' · Nv '+c.nivel;
    }
    for(const node of document.querySelectorAll('.supply')) {
      node.innerHTML=IB.icon('energia')+energy()+'<span> / 100</span>';
      node.setAttribute('aria-label','Energía '+energy()+' de 100');
    }
    $('#record').textContent=c.victorias+' victorias · '+c.derrotas+' derrotas';
  }
  function tip(){
    $('#training-tip').textContent=practice?'Sin coste, XP ni cambios en tus marcas.':
      lab?'En la prueba se repone la energía al terminar.':'Al terminar · −'+IB.trainingCost(c)+' energía y −6 comida';
  }
  function mode(free){
    practice=free;
    $('#score-mode').setAttribute('aria-pressed',String(!free));
    $('#free-mode').setAttribute('aria-pressed',String(free));
    tip();
  }
  function medals(){
    $('#stats').innerHTML=Object.entries(roles).map(([k,role])=>
      `<div aria-label="${IB.STAT_NAMES[k]} ${c.stats[k]}"><span>${IB.icon(k)}${c.stats[k]}</span><b>${IB.STAT_NAMES[k]}</b><small>${role}</small></div>`).join('');
    for(const g of games){
      const best=tour.mark(c,g.id);
      const el=$('[data-id="'+g.id+'"].game-card .drill-best');
      el.textContent=best===null?'Sin marca':'Mejor '+best+'/100';
      el.classList.toggle('master',best>=60);
    }
    tip();
  }
  function rival(){
    return tour.rival(c,route.rank,route.species);
  }
  function plate(){
    const enemy=rival(), species=enemy.especie, rank=enemy.rank;
    const sp=IB.SPECIES[species], mult=IB.Engine.typeMult(creature.tipo,sp.tipo);
    const edge=mult===1?'Especial neutro':mult>1?'Tu especial ×1,5':'Tu especial ×0,75';
    const progress=tour.progress(c);
    $('#region').innerHTML=tour.regions.map(({name},i)=>
      `<option value="${i}" ${i>progress.unlocked?'disabled':''}>${['I','II','III'][i]} · ${name}${i>progress.unlocked?' · Cerrada':''}</option>`).join('');
    $('#region').value=String(rank);
    $('#seal-count').textContent=progress.count+' / 9 sellos';
    $('#circuit-plate').style.backgroundImage='url('+IB.scene(species)+')';
    $('#circuit-plate').innerHTML=`<div class="rival-inset">
      <small>${sp.nombre} · Nv ${enemy.nivel}</small>
      <h3>${enemy.nombre}</h3><span>${edge}</span>
      <p>${tour.style[species]}</p>
      </div>
      <div class="rival-portrait">${IB.sprite(species,'normal',IB.stage(enemy))}</div>
      <p class="route-goal">${IB.icon('entrenar')}${tour.regions[rank].goal}</p>`;
    IB.animateSprite($('.rival-portrait'),'');
    for(const [i,s] of tour.order.entries()){
      const card=$('[data-challenger="'+s+'"]'), best=progress.seals[rank*3+i];
      card.setAttribute('aria-pressed',String(species===s));
      card.querySelector('b').textContent=tour.rival(c,rank,s).nombre;
      card.querySelector('small').textContent=best?'✓ '+best+(best===1?' turno':' turnos'):IB.TYPES[IB.SPECIES[s].tipo].nombre;
    }
    const attrs=tour.options(c), current=tour.equipped(c);
    const kit=$('#kit');
    if(!attrs.length){
      kit.innerHTML='<button id="learn-kit">Entrena hasta 60 puntos para equipar un atributo <b>›</b></button>';
      $('#learn-kit').onclick=()=>go('entrenar');
    }else{
      kit.innerHTML=`<label for="loadout">Preparación</label>
        <select id="loadout"><option value="">Sin refuerzo</option>${attrs.map(k=>'<option value="'+k+'">'+IB.STAT_NAMES[k]+' +2</option>').join('')}</select>
        <p id="benefit"></p>`;
      const select=$('#loadout');
      select.value=current;
      function describe(){ $('#benefit').textContent=select.value?tour.benefit(c,select.value):'Solo se aplican los atributos entrenados.'; }
      select.onchange=()=>{c.preparacion=select.value;describe();save();};
      describe();
    }
  }
  function go(tab){
    $('nav [data-tab="'+tab+'"]').click();
    $('nav [data-tab="'+tab+'"]').focus({preventScroll:true});
  }
  function show(tab){
    status();
    if(tab==='entrenar') medals();
    if(tab==='combatir') plate();
  }
  function summary({label,title,detail,lines,win,actions,points}){
    open(box=>{
      box.innerHTML=`<article class="school-result">
        <header style="background-image:url(${IB.scene(c.especie)})">
          <div class="result-animal">${IB.sprite(c.especie,win?'feliz':'normal',IB.stage(c),c)}</div>
          <div><small>${label}</small><h2 tabindex="-1">${title}</h2></div></header>
        <div class="result-body">
        ${points!=null?`<div class="drill-score"><span>${points}<small> / 100</small></span>
          <div style="--score:${points}%"><i></i><i></i><i></i></div></div>`:''}
        <p class="analysis-note">${IB.esc(detail)}</p>
        ${lines.filter(Boolean).map(line=>'<p>'+line+'</p>').join('')}
        <footer>${actions.map(([text],i)=>'<button class="'+(i===0?'school-main':'')+'">'+text+'</button>').join('')}
          <button id="res-ok">Volver</button>
        </footer></div></article>`;
      const buttons=box.querySelectorAll('footer button');
      actions.forEach(([,fn],i)=>{buttons[i].onclick=fn;});
      $('#res-ok').onclick=close;
      IB.animateSprite($('.result-animal'),win?'win':'');
      if(win) IB.audio.play('win',{species:c.especie});
      $('.school-result h2').focus({preventScroll:true});
    });
  }
  function train(game,free=practice,returnToDuel=null){
    refuel();
    if(!game || blocked(free ? 0 : IB.trainingCost(c))) return;
    const stage=IB.stage(c);
    open(box=>IB.train(c,game,box,res=>{
      const {gain,xp,ups,before,points,previous,detail,unlocked}=res;
      const name=IB.STAT_NAMES[game.stat];
      const lines=[];
      const actions=[['Repetir sin coste',()=>train(game,true,returnToDuel)]];
      if(free) {
        lines.push('Ensayo libre · Sin coste ni recompensas.');
        if(previous!=null) lines.push('Marca en entrenamiento · '+previous+'/100');
        if(returnToDuel) actions.unshift(returnToDuel);
        else actions.push([lab?'Entrenar':'Entrenar · −'+IB.trainingCost(c)+' energía',()=>train(game,false)]);
      } else {
        c.ultimaAventura='entrenar';
        const affinity=bond('entrenar');
        save();
        medals();
        status();
        if(!$('#tab-combatir').classList.contains('hidden')) plate();
        const extra=ups && game.stat===creature.especial.stat ? ups : 0;
        lines.push((gain||extra?name+' '+before+' → '+c.stats[game.stat]:'Sin mejora de '+name.toLowerCase())+
          ' · +'+xp+' XP'+(affinity?' · +'+affinity+' vínculo':''),...levelLines(ups,stage));
        if(previous!=null && points>previous) lines.push('Nueva marca · '+previous+' → '+points);
        if(unlocked) {
          lines.push('Preparación desbloqueada · '+name+' +2 para el circuito.');
          actions.unshift(['Equipar y ver rivales',()=>{c.preparacion=game.stat;save();close();go('combatir');}]);
        } else if(!tour.options(c).includes(game.stat)) lines.push('Alcanza 60 para equipar '+name+' +2 en el circuito.');
        else lines.push(tour.benefit(c,game.stat));
      }
      summary({label:free?'Ensayo libre':name+' · Entrenamiento',title:game.nombre,
        points,detail,lines,win:points>=60,actions});
    },free));
  }
  function reward(win,enemy,online){
    const stage=IB.stage(c);
    IB.tick(c);
    c.nec.energia-=15; c.nec.hambre-=10; c.nec.alegria+=win?10:-8;
    IB.clampNeeds(c);
    const xp=win ? (online?15:10)+enemy.nivel*4 : online?6:4;
    if(win) c.victorias++;
    else c.derrotas++;
    const ups=IB.gainXP(c,xp);
    c.ultimaAventura='combatir';
    const affinity=bond('combatir');
    return ['+'+xp+' XP'+(affinity?' · +'+affinity+' vínculo':''),...levelLines(ups,stage)];
  }
  function fight(free=false,enemy=rival(),original=null){
    refuel();
    if(blocked(free?0:15)) return;
    const origin=original?.checkpoint;
    const player=tour.prepare(c);
    function settle(win,report){
      if(free) return [];
      const gains=reward(win,enemy,false);
      const stamp=tour.record(c,enemy,win,report);
      if(win && tour.regions[enemy.rank].met(report)) route=tour.next(c);
      save();
      status();
      plate();
      return [stamp,...gains];
    }
    open(box=>IB.battle(box,player,c.nec,enemy,(win,report,receipt)=>{
      const {turns,hp,hpMax,checkpoint,detail,stat}=report;
      const turnCount=turns+(origin?.turn ?? 1)-1;
      const lines=[turnCount+(turnCount===1?' turno':' turnos')+' · '+hp[0]+' / '+hpMax[0]+' PS restantes'];
      if(free){
        if(original){
          const was=original.win?'Victoria':'Derrota';
          const then=original.turns+(original.turns===1?' turno':' turnos');
          lines.push('Duelo original · '+was+' en '+then+' · '+original.hp+' PS');
        }
        lines.push('Ensayo libre · Sin coste ni cambios de clasificación.');
      }else lines.push(...receipt);
      const actions=[];
      const replay=original || {checkpoint,win,turns,hp:hp[0]};
      const resume=replay.checkpoint && ['Repetir desde el turno '+replay.checkpoint.turn+' · Gratis',()=>fight(true,enemy,replay)];
      if(resume) actions.push(resume);
      const game=games.find(g=>g.stat===stat);
      if(game) actions.push(['Ensayar '+IB.STAT_NAMES[stat].toLowerCase()+' · '+game.nombre,()=>train(game,true,resume)]);
      summary({label:(origin?'Repetición':free?'Ensayo':tour.regions[enemy.rank].name)+' · '+enemy.nombre,
        title:win?'Victoria':'Derrota',win,detail,lines,actions});
    },origin,settle));
  }
  function settleOnline(win,enemy){
    const lines=reward(win,enemy,true);
    save();
    status();
    plate();
    return lines;
  }
  function onlineResult(win,enemy,lines){
    summary({label:'Duelo online',title:win?'Victoria':'Derrota',win,lines,actions:[],
      detail:win?'Has vencido a '+enemy.nombre+'.':enemy.nombre+' ha ganado el duelo.'});
  }
  function network(){
    const available=!!IB.serverUrl();
    $('#net-info').textContent=available?'Ambos elegís a la vez. La preparación del circuito solo se aplica contra la máquina. Coste de 15 de energía y 10 de comida.':
      'Para jugar online en esta web, configura un servidor de combate HTTPS.';
    for(const id of ['#btn-online','#btn-room','#room-code','#btn-join']) $(id).disabled=!available;
    $('#network .server').open=!available;
  }
  $('#games').innerHTML=games.map(g=>{
    const special=g===IB.retos[c.especie];
    const attr=IB.STAT_NAMES[g.stat];
    const landscape=special ? IB.scene(c.especie) : 'img/valle-'+common[g.id]+'.webp';
    return `<button class="game-card${special?' native-drill':''}" data-id="${g.id}" aria-haspopup="dialog"
      style="background-image:var(--inked),url(${landscape})">
      ${special?`<img alt="" src="img/brizna-${c.especie}.webp" draggable="false">`:''}
      <span class="drill-type">${IB.icon(g.stat)}${special?'Especialidad · ':''}${attr}</span>
      <strong>${g.nombre}</strong><span class="drill-desc">${g.desc}</span>
      <span class="drill-best"></span></button>`;
  }).join('');
  $('#games').onclick=e=>{
    const card=e.target.closest('.game-card');
    if(card) train(games.find(g=>g.id===card.dataset.id));
  };
  $('#score-mode').onclick=()=>mode(false);
  $('#free-mode').onclick=()=>mode(true);
  $('#challengers').innerHTML=tour.order.map(s=>
    `<button data-challenger="${s}"><img alt="" src="img/brizna-${s}.webp" draggable="false"><span><b></b><small></small></span></button>`).join('');
  $('#challengers').onclick=e=>{
    const s=e.target.closest('[data-challenger]')?.dataset.challenger;
    if(!s || route.species===s) return;
    route.species=s;
    plate();
    IB.haptic('light');
  };
  $('#region').onchange=e=>{route=tour.next(c,Number(e.target.value));plate();};
  $('#btn-wild').innerHTML=lab?'Combatir <small>Energía libre</small>':'Combatir <small>−15 energía · −10 comida</small>';
  $('#btn-wild').onclick=()=>fight();
  $('#btn-spar').onclick=()=>fight(true);
  if(lab) $('#network').hidden=true;
  else network();
  return {status,show,network,settleOnline,onlineResult,tip};
};
