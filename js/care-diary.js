// El día del valle cambia a medianoche local, también en jornadas de 23 o 25 h.
// Los dibujos se reconstruyen al abrir el diario. Nunca se guardan bitmaps.
(() => {
  const games = {
    comer: ['Piedra y brasa', 'Dora la corteza sin resecar la miga.'],
    jugar: ['Tras el zorro', 'Captura un retrato y un salto sin espantarlo.'],
    lavar: ['A flor de piel', 'Suelta la tierra sin enredar las fibras.'],
    curar: ['Contrafase', 'Encuentra la señal que rompe el equilibrio.'],
    pet: ['Pulso salvaje', 'Retira la mano antes de que te atrape.'],
    dormir: ['La crecida', 'Corta el paso del agua hasta el nido.'],
  };
  // Cada taller aporta una ayuda opcional al siguiente durante el día.
  // El jugador conserva la libertad de empezar o terminar en cualquiera.
  const names = ['comer','jugar','lavar','pet','curar','dormir'];
  const perks = {
    jugar:'Una foto más', lavar:'Bruma sobre la tierra seca',
    pet:'Una segunda oportunidad', curar:'Un error de polaridad sin coste',
    dormir:'Un dique de reserva', comer:'El punto de cocción a la vista'
  };
  const bonus=(played,k)=>played.includes(names[mod(names.indexOf(k)-1,names.length)]);
  const routes = [
    ['La senda del viento', 'brisa', 'jugar'],
    ['El último rescoldo', 'lluvia', 'comer'],
    ['Siesta entre jaras', 'sol', 'pet'],
    ['Luces del barranco', 'brisa', 'dormir'],
    ['El río despierta', 'sol', 'curar'],
    ['Olor a tierra mojada', 'lluvia', 'lavar']
  ];
  const days = t => {
    const d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  };
  const mod = (x,k) => (x%k+k)%k;
  const valid = n => Number.isInteger(n) && n>=0 && n<=100;
  const speciesIndex = c => ({buho:1,toro:2}[c.especie] || 0);
  const date = day => new Date(day*86400000).toLocaleDateString('es-ES',
    {timeZone:'UTC',day:'numeric',month:'short'});
  IB.dayPlan = (c,now=Date.now()) => {
    const day = days(now), id = mod(day+speciesIndex(c),routes.length);
    const [title,weather,first] = routes[id];
    const journal = c.diario;
    const marks = journal?.day === day ? journal.marks : null;
    const played = names.filter(k=>valid(marks?.[k]));
    return {day,id,title,weather,first,marks,played};
  };
  IB.careChallenge = (c,mode,now=Date.now(),preview=0) => {
    const {day,weather,played} = IB.dayPlan(c,now);
    const visits = c.diario?.day===day && Number.isSafeInteger(c.diario.visits?.[mode]) ?
      Math.max(0,c.diario.visits[mode]) : 0;
    const best = c.diario?.best?.[mode];
    const expert=c.expertoCuidados===true;
    const level = expert?2:valid(best) && best>=75 ? (best>=90?2:1) : 0;
    const key = day+speciesIndex(c)*461+names.indexOf(mode)*53+(visits+preview)*31;
    return {day,weather,expert,bonus:!expert && bonus(played,mode),seed:1+((Math.imul(key,1664525)+1013904223)>>>0),variant:mod(key,6),level};
  };

  // Se llama después del último gesto. Un reintento conserva el tablero y
  // puede mejorar la marca. El cierre de una escena nunca la puntúa.
  IB.noteCare = (c,mode,points,now=Date.now(),retry=false) => {
    if(!names.includes(mode) || !valid(points)) return;
    const {day,id,played} = IB.dayPlan(c,now);
    const old = c.diario;
    const expert=c.expertoCuidados===true;
    const book = {day, marks:{}, visits:{}, best:{}, expertBest:{}, cards:{}};
    for (const k of names) {
      if(valid(old?.best?.[k])) book.best[k]=old.best[k];
      if(valid(old?.expertBest?.[k])) book.expertBest[k]=old.expertBest[k];
      if(old?.day!==day || !valid(old.marks?.[k])) continue;
      book.marks[k]=old.marks[k];
      book.visits[k]=Number.isSafeInteger(old.visits?.[k]) ? IB.clamp(old.visits[k],0,9999) : 1;
    }
    routes.forEach((_,i)=>{
      const card=old?.cards?.[i];
      if(Number.isSafeInteger(card?.day) && Math.abs(card.day)<100000000 && names.includes(card.action)) book.cards[i]=card;
    });
    if(Number.isInteger(old?.pin) && book.cards[old.pin]) book.pin=old.pin;
    // El historial experto no sube la dificultad del modo progresivo.
    const records=expert?book.expertBest:book.best;
    const record=records[mode]!=null && points>records[mode];
    records[mode]=Math.max(records[mode]||0,points);
    book.marks[mode]=Math.max(book.marks[mode]||0,points);
    if(!retry || !book.visits[mode]) book.visits[mode]=(book.visits[mode]||0)+1;
    const count=Object.keys(book.marks).length;
    const earned = count===2 && played.length<2;
    if(earned) {
      book.cards[id]={day,action:mode,stage:IB.stage(c)};
      if(!old?.cards || !Object.keys(old.cards).length) book.pin=id;
    }
    c.diario=book;
    const next=names[(names.indexOf(mode)+1)%names.length];
    const follow=expert?'Experto · '+games[next][0]:games[next][0]+' · '+perks[next].toLowerCase();
    return {count,record,earned,best:records[mode],id,next,follow};
  };

  // El estómago lleno permite ensayar la receta. Los reintentos y ensayos
  // pasan por el diario, sin volver a tocar necesidades, XP o vínculo.
  IB.careVisit = (c,mode,apply,practice=false) => {
    let paid=false;
    return (details={},now=Date.now())=>{
      if(!valid(details.points)) return apply(details);
      if(c.durmiendo) return {ok:false,message:'Está durmiendo.'};
      let result = paid || practice ?
        IB.carePractice(c,mode,details) : apply(details);
      // El reloj sigue corriendo mientras se juega. Si cambia un umbral,
      // la sesión conserva la marca sin aplicar el coste o la cura antiguos.
      if(!result.ok && !c.durmiendo && (mode==='curar' || IB.careBlock(c,mode))) {
        result=IB.carePractice(c,mode,details);
      }
      if(result.ok) {
        result.day=IB.noteCare(c,mode,details.points,now,paid);
        paid=true;
      }
      return result;
    };
  };
  IB.careTitles = games;

  // Primer plano de cada estampa. El mismo dibujo se puede fijar al paisaje.
  function motif(id) {
    const sprig='<path d="M0 0Q-10-25 8-61M-3-18Q-21-19-23-35Q-5-33-3-18M-2-29Q20-46 22-33Q14-23-2-29" stroke="#69804c" stroke-width="2" fill="#6a935f"/>';
    const pieces=[
      '<path d="M-20 1Q-7-15 17-5Q3 10-20 1M-24 5L10-3" stroke="#f6db8c" fill="#b68e49"/>',
      '<path d="M0 9Q-9 5 1-12Q2-3 5-9Q13 7 0 9" fill="#ffb360"/><circle cy="3" r="3" fill="#fff5be"/>',
      sprig+'<g transform="translate(7 -57)"><path d="M0 0C-27 4-21-21-6-10Q-4-29 9-14Q31-12 13 1Q21 20-3 9Q-21 17-14-1" fill="#fff2dc"/><circle r="5" fill="#e4a344"/></g>',
      '<circle r="16" fill="#f3dc80" opacity=".19"/><circle r="4" fill="#fffbc2"/><path d="M0-12V12M-11 0H11" stroke="#fff9ac" opacity=".7"/>',
      '<path d="M-14 3Q-24-18 0-5Q24-18 14 3Q5 7 0 1Q-6 7-14 3" fill="#73ccca" stroke="#dbf2dd"/><path d="M0-7V12" stroke="#174c53" stroke-width="3"/>',
      sprig+'<path d="M-3-48Q-7-78 15-91Q24-62-3-48" fill="#a0a9ef" stroke="#cfb1dc" stroke-width="3" stroke-dasharray="4 2"/>'
    ];
    const plants=id===2||id===5;
    const marks=Array.from({length:plants?14:10},(_,i)=>{
      const x=i%2 ? 394-i*9 : 6+i*9;
      const y=plants?209+(i*11)%24:54+(i*43+id*13)%143;
      const a=plants?(i%2?-1:1)*(i*3%27):id===1?0:i*39%100-50;
      return '<g transform="translate('+x+' '+y+') rotate('+a+') scale('+(.45+i%5*.11)+')">'+pieces[id]+'</g>';
    });
    return '<svg class="diary-art art-'+id+'" viewBox="0 0 400 210" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+marks.join('')+'</svg>';
  }
  function seal(id){
    const paths={
      brisa:'M4 10h13a3 3 0 1 0-3-3M5 14h10a3 3 0 1 1-3 3M5 6h3',
      lluvia:'M5 14A4 4 0 1 1 7 6a6 6 0 0 1 11 2a3.5 3.5 0 0 1 0 7M10 13l-2 5m7-5-3 8',
      sol:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'
    };
    return '<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="'+paths[routes[id][1]]+'"/></svg>';
  }
  IB.dayButton=(button,stage,c)=>{
    const {id,played,title}=IB.dayPlan(c), pin=c.diario?.pin;
    const key=id+'-'+played.length+'-'+(c.expertoCuidados===true);
    if(button.dataset.day!==key){
      button.dataset.day=key;
      button.innerHTML=seal(id)+'<span><small>Diario del valle'+(c.expertoCuidados===true?' · Experto':'')+'</small>'+title+'</span><b>'+
        (played.length<2 ? played.length+'/2' : 'Ver estampa')+'</b><i aria-hidden="true">›</i>';
    }
    const decor=stage.querySelector('.diary-art');
    if(!Number.isInteger(pin) || !routes[pin] || !c.diario.cards?.[pin]) return decor?.remove();
    if(decor?.classList.contains('art-'+pin)) return;
    decor?.remove();
    stage.querySelector('#sprite-holder').insertAdjacentHTML('beforebegin',motif(pin));
  };

  IB.openDiary=(box,c,act,save)=>{
    const {title,weather,first,marks,id,day,played}=IB.dayPlan(c);
    const cards=c.diario?.cards||{};
    const present=i=>Number.isSafeInteger(cards[i]?.day) && Math.abs(cards[i].day)<100000000 && names.includes(cards[i].action);
    const collected=routes.filter((_,i)=>present(i)).length;
    const caption={
      comer:'Quedaron migas junto al fuego.',jugar:'Quedaron dos rastros en la hierba.',
      curar:'Volvió la calma al valle.',lavar:'El viento peinó las últimas motas.',
      pet:'Buscó mi mano una vez más.',dormir:'Se durmió al arrullo del agua.'
    };
    let card=id;
    box.innerHTML=`<section class="day-book">
      <header>Diario del valle · ${date(day)} · ${weather}</header>
      <div class="day-album"></div>
      <p class="day-goal">${played.length>=2?'Estampa de hoy guardada. Puedes superar tus marcas.':
        'Completa '+(played.length?'otro cuidado':'dos cuidados distintos')+' para guardar «'+title+'». Elige cualquiera.'}</p>
      <div class="day-difficulty"><button aria-pressed="false">Experto</button><span></span></div>
      <div class="day-menu"></div></section>`;
    const album=box.querySelector('.day-album');
    function preview(focus) {
      const owned=present(card), pinned=card===c.diario?.pin;
      const stage=owned && ['cria','joven','adulto'].includes(cards[card].stage)?cards[card].stage:IB.stage(c);
      const mood=owned && cards[card].action==='dormir'?'dormido':'feliz';
      album.innerHTML=`<figure class="day-view view-${card}" style="background-image:url(${IB.scene(c.especie)})">
        ${owned?`<img alt="${IB.esc(c.nombre)}" src="img/${c.especie}-${stage}-${mood}.webp">`:''}
        ${motif(card)}
        <figcaption><small>${owned?date(cards[card].day):card===id?'Hoy · '+played.length+'/2':'Por descubrir'}</small>
        <b>${routes[card][0]}</b></figcaption>
        ${owned?'<span class="day-caption">'+caption[cards[card].action]+'</span>':''}
        ${owned?`<button class="day-pin" aria-pressed="${pinned}">${pinned?'Quitar del valle':'Fijar al valle'}</button>`:''}
      </figure><div class="day-roll">${routes.map(([name],i)=>`<button data-card="${i}" aria-label="${name}${present(i)?', guardada':''}" aria-pressed="${i===card}" class="${present(i)?'kept':''}">${String(i+1).padStart(2,'0')}</button>`).join('')}</div>
      <div class="day-count">${collected}/6 estampas · Cada paisaje vuelve en seis días</div>`;
      for(const b of album.querySelectorAll('[data-card]')) b.onclick=()=>{card=Number(b.dataset.card);preview('[data-card="'+card+'"]');};
      const pin=album.querySelector('.day-pin');
      if(pin) pin.onclick=()=>{
        if(pinned) delete c.diario.pin;
        else c.diario.pin=card;
        save();
        preview('.day-pin');
      };
      if(focus) album.querySelector(focus)?.focus({preventScroll:true});
    }
    preview();
    const menu=box.querySelector('.day-menu');
    const toggle=box.querySelector('.day-difficulty button');
    function list(){
      const expert=c.expertoCuidados===true;
      toggle.setAttribute('aria-pressed',String(expert));
      box.querySelector('.day-difficulty span').textContent=expert?
        'Máxima dificultad, sin ayudas del día. Récords propios.':'Dificultad progresiva con ayudas entre cuidados.';
      const order=[first,...names.filter(k=>k!==first)];
      const perk=k=>!expert && bonus(played,k);
      const priority=k=>played.includes(k)?2:perk(k)?0:1;
      const best=expert?c.diario?.expertBest:c.diario?.best;
      const mark=k=>!expert && played.includes(k)?marks[k]+'/100':IB.careBlock(c,k)?'Ensayo':
        valid(best?.[k])?'Mejor '+best[k]:'›';
      order.sort((a,b)=>priority(a)-priority(b));
      menu.innerHTML=c.durmiendo?'<button data-visit="dormir">Despertar a '+IB.esc(c.nombre)+' ›</button>':
        order.map(k=>`<button data-visit="${k}">${IB.icon(k==='pet'?'salud':k)}
          <span><b>${games[k][0]}</b>${perk(k)?'<em>'+perks[k]+'</em>':games[k][1]}</span>
          <strong>${mark(k)}</strong></button>`).join('');
      for(const b of menu.querySelectorAll('button')) b.onclick=()=>act(b.dataset.visit);
    }
    toggle.onclick=()=>{
      c.expertoCuidados=!(c.expertoCuidados===true);
      save();
      list();
    };
    list();
  };
})();
