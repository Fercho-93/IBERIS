// Horno de campo. Las posiciones se numeran en sentido horario, desde las once.
// Cada golpe de calor dora las dos porciones que quedan frente a las brasas.
(function () {
  const ring=[0,1,2,3,4,5], mod=i=>(i%6+6)%6, unit=x=>Math.max(0,Math.min(x,1));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const xy=(i,r=68)=>[Math.cos((i-2)*Math.PI/3)*r,Math.sin((i-2)*Math.PI/3)*r];
  const pan=[155,254], oven=[200,250], plate=[110,310];
  const basket=i=>[341,167+91*i];
  const fruit={
    higo:{name:'Higo',plural:'Higos',fem:false},
    pera:{name:'Pera',plural:'Peras',fem:true},
    mora:{name:'Mora',plural:'Moras',fem:true},
    nuez:{name:'Nuez',plural:'Nueces',fem:true}
  };
  function recipe(species,{seed,variant,level,weather}) {
    const pantry={lince:['higo','mora','nuez'],buho:['mora','pera','higo'],toro:['nuez','pera','mora']}[species];
    const first=variant%3, step=variant<3?1:-1;
    const items=[0,1,2].map(n=>pantry[(first+3+n*step)%3]);
    // Basta pedir dos distancias para que siempre exista al menos una solución.
    const goals=level===0?(variant%2?[3,3]:[1,1]):level===1?(variant%2?[3,1]:[1,3]):
      [[1,2],[2,3],[2,2],[3,2]][seed%4];
    function clue(i) {
      const f=fruit[items[i]];
      return f.plural+' '+['',f.fem?'juntas':'juntos','con un fruto entre sí',f.fem?'opuestas':'opuestos'][goals[i]];
    }
    const rounds=4+level;
    return {items,goals,clue:clue(0)+'. '+clue(1)+'.',seed,weather,rounds};
  }
  function tastes(order,{goals}) {
    return goals.map((gap,i)=>{
      const d=order.lastIndexOf(i)-order.indexOf(i);
      return Math.min(d,6-d)===gap;
    });
  }
  function heat(target,i,change=1) {
    target[i]+=change;
    target[mod(i+1)]+=change;
  }
  // Se construye el puzle en sentido inverso. Partimos de tres exposiciones
  // disjuntas y añadimos brasas a los pares según el relleno, el día y el clima.
  // Cualquier distribución de fruta admite una cocción perfecta en los turnos dados.
  const firstFire=(order,plan)=>mod(plan.seed+{brisa:1,sol:2,lluvia:3}[plan.weather]+order.indexOf(0));
  function toasts(order,{seed,weather,rounds}) {
    const target=ring.map(()=>1), climate={brisa:1,sol:2,lluvia:3}[weather];
    const start=firstFire(order,{seed,weather});
    const direction=(seed+order[mod(start+1)])%2?1:-1;
    heat(target,start);
    if(rounds>=5) heat(target,mod(start+direction*climate));
    if(rounds>=6) heat(target,mod(start-direction*(climate===3?1:2)));
    return target;
  }

  // Ilustraciones en coordenadas locales para reutilizar los mismos ingredientes
  // en la despensa, la masa, el horno y la porción que se lleva a la boca.
  const art=''+
    '<defs>'+
    '<radialGradient id="ck-dough" cx=".4" cy=".35" r=".7"><stop stop-color="#fff0b5"/><stop offset=".7" stop-color="#efbb69"/><stop offset=".91" stop-color="#c57837"/><stop offset="1" stop-color="#83411d"/></radialGradient>'+
    '<linearGradient id="ck-tile" x2=".28" y2="1"><stop stop-color="#386459"/><stop offset=".8" stop-color="#153937"/><stop offset="1" stop-color="#071d20"/></linearGradient>'+
    '<linearGradient id="ck-gold" x2=".5" y2="1"><stop stop-color="#ffeea2"/><stop offset=".5" stop-color="#c58238"/><stop offset="1" stop-color="#8f5126"/></linearGradient>'+
    '<linearGradient id="ck-skin" x2=".36" y2="1"><stop stop-color="#bd899c"/><stop offset=".43" stop-color="#88516c"/><stop offset="1" stop-color="#42263f"/></linearGradient>'+
    '<pattern id="ck-grain" width="56" height="32" patternUnits="userSpaceOnUse"><path d="M5 8l5-3m20 11 4 2m13 7 3-4M2 28l5-2" stroke="#873d16" opacity=".22" stroke-width="2.5" stroke-linecap="round"/><circle fill="#ffef9f" cx="21" cy="27" r="2"/></pattern>'+
    '<g id="ck-pear-leaf"><path d="M-1-12Q2-27 21-23Q13-9-1-12" fill="#527336" stroke="#305125" stroke-width="2"/><path d="M2-14l12-6" stroke="#c2d877" stroke-width="1.5"/></g>'+
    '<g id="ck-higo"><path d="M-4-24Q-2-16-16-6C-36 24 11 30 18 11Q23 1 11-10L0-26Z" fill="url(#ck-skin)" stroke="#4b2943" stroke-width="2"/>'+
    '<path d="M-2-16C-6-4-22-5-15 10C-11 20 11 20 15 7Q17 0 8-7Z" fill="#c14e45" stroke="#ffe0a6" stroke-width="4"/><path d="M-10 4l5 2m5-12v5m8 3-4 3m-6 7 1-3m10-1-2 2" stroke="#ffb562" stroke-width="2.8" stroke-linecap="round"/></g>'+
    '<g id="ck-pera"><path d="M0-13Q0-24-9-27" fill="none" stroke="#58301c" stroke-width="4"/><use href="#ck-pear-leaf"/>'+
    '<path d="M0-17C-8-17-9-9-15-6C-32 19 3 28 15 16Q27 8 10-7Q7-18 0-17" fill="#a2af45" stroke="#575b19" stroke-width="2"/><path d="M-1-14C-8-8-4-6-13 1C-23 23 25 21 13 0Q6-5 5-12Z" fill="#fff1b1"/><path d="M-2 8q-8-3-3-7M3 9q7-4 3-7" fill="#684723"/></g>'+
    '<g id="ck-mora"><use href="#ck-pear-leaf" transform="rotate(-25)"/>'+
    [[-10,-9],[3,-12],[12,-5],[-14,3],[-6,14],[7,14],[15,5],[-1,0]].map(([x,y])=>
      '<circle cx="'+x+'" cy="'+y+'" r="8.5" fill="#473154" stroke="#291f36" stroke-width="2"/><circle cx="'+(x-1)+'" cy="'+(y-3)+'" r="3" fill="#b279ad"/>').join('')+'</g>'+
    '<g id="ck-nuez"><path d="M-4-23C-13-24-18-15-17-10Q-27-4-17 8C-23 19-9 27-1 19Q7 27 16 19Q22 14 17 7Q27-3 17-11Q17-23 6-22L0-18Z" fill="url(#ck-gold)" stroke="#6b341c" stroke-width="2"/>'+
    '<path d="M-8-14l6 5-3 11 6 6-3 11M-15-3l6 4m15-15-3 7 3 7-1 5m9-9-4 4m-22 8 4 5m20-6-4 6" fill="none" stroke="#87451d" stroke-width="3.6" stroke-linecap="round"/><path d="M-12-11q-5 5 0 5M7-17q6-1 5 8M-8 7l4 4M8 16l5-5" fill="none" stroke="#ffe5a0" stroke-width="3"/></g>'+
    '<g id="ck-fire"><path fill="#ed6632" d="M-21 7Q-22-4-13-14L-9-3Q2-15-2-28Q17-18 12-4L18-10Q32 17 6 23Q-18 26-21 7"/><path fill="#ffd367" d="M-11 12Q-10 5 0 0L3-11Q16 7 8 19Q-1 28-11 12"/></g>'+
    '<g id="ck-crust"><circle cy="4" r="111" fill="#5a2918"/><circle r="111" fill="url(#ck-dough)" stroke="#6e2916" stroke-width="2"/>'+
    '<circle r="106" fill="url(#ck-grain)"/>'+
    ring.map(i=>'<path transform="rotate('+60*i+')" d="M-36-95Q-22-105-10-101M-1-101L8-98M19-99Q31-95 34-90" stroke="#ffe9a4" stroke-width="4" stroke-linecap="round" fill="none"/>').join('')+'</g>'+
    '</defs>';
  function use(id,x=0,y=0,scale=1) {
    return '<use href="#ck-'+id+'" transform="translate('+x+' '+y+') scale('+scale+')"/>';
  }
  function board() {
    return '<path d="M0 137Q169 123 400 129V400H0Z" fill="#3e231d" stroke="#d29c60" stroke-width="3"/>'+
      '<path d="M0 144Q214 130 400 135V400H0Z" fill="#74412b"/>'+
      [169,215,254,302,356].map((y,i)=>'<path d="M0 '+y+'q83 -'+(i+8)+' 167 -5t233 -6m-391 14q213 -11 385 -6" fill="none" stroke="#45211b" stroke-width="2" opacity=".48"/>').join('')+
      '<path d="M0 153H400V400H0Z" fill="url(#ck-grain)" opacity=".37"/>';
  }

  IB.careKitchen=api=>{
    const {pref,species}=api, plan=recipe(species,api.challenge);
    const order=ring.map(()=>null), heatMap=ring.map(()=>0), history=[], fires=[];
    const mouth=species==='buho'?'el pico':'la boca';
    let stage='prep', face=0, target, hand, split=false, guided=false, serving, ready=0;
    let look=pan, received=-3, positive=false, stopped=false;
    const matched=()=>split===pref.half;
    const next=()=>order.indexOf(null);
    const left=i=>2-order.filter(n=>n===i).length;
    const success=()=>ring.filter(i=>heatMap[i]===target[i]).length;
    const free=()=>!stopped && !serving;
    const panX=x=>(x-200)/200;
    function react(point,good) {
      look=point;
      positive=good;
      received=api.t;
      api.sound(good?'tap':'brush',good?620:270,panX(point[0]));
      api.pulse('light');
    }

    function shell(x,y,body,r=123) {
      return '<g transform="translate('+x+' '+y+')">'+
        '<circle cy="6" r="'+(r+4)+'" fill="#260f0c" opacity=".6"/><circle r="'+r+'" fill="url(#ck-tile)" stroke="#d99e55" stroke-width="3"/>'+
        '<circle r="'+(r-5)+'" stroke="#fdedbc" stroke-width="2" fill="none" opacity=".55"/>'+body+'</g>';
    }
    function topping(i,baking) {
      const [x,y]=xy(i,baking?61:65), id=order[i], count=heatMap[i];
      if(id===null) {
        const current=i===next();
        return '<circle cx="'+x+'" cy="'+y+'" r="27" fill="'+(current?'#315548':'#a35d2c')+'" fill-opacity="'+(current?'.96':'.26')+'" stroke="'+(current?'#fffbd9':'#88481a')+'" stroke-width="2.5" stroke-dasharray="'+(current?'none':'6 5')+'"/>'+
          (current?'<path transform="translate('+x+' '+y+')" d="M-10 0H10M0-10V10" stroke="#ffe0a3" stroke-width="4" stroke-linecap="round"/>':'');
      }
      const toasted=target && count>=target[i], over=target && count>target[i];
      const body='<g transform="translate('+x+' '+y+') rotate('+(baking?face*60:0)+') translate(0 '+(baking?-5:0)+')">'+
        '<ellipse cy="8" rx="23" ry="15" fill="#692a14" opacity=".42"/>'+
        use(plan.items[id],0,0,baking?.82:1.04);
      let dots='';
      if(baking) {
        const n=target[i];
        dots='<g transform="translate(0 26)"><rect x="-24" y="-10" width="48" height="20" rx="10" fill="'+(over?'#892f1c':toasted?'#1e644e':'#402619')+'" stroke="#fddc95"/>';
        if(toasted) dots+='<path d="'+(over?'M-5-5L5 5M5-5L-5 5':'M-7 0l5 4 9-9')+'" class="ck-mark"/>';
        else for(let j=0;j<n;j++) dots+='<circle cx="'+(j-(n-1)/2)*13+'" r="4.3" stroke="#ffedb9" stroke-width="1.8" fill="'+(j<count?'#ffcd58':'none')+'"/>';
        dots+='</g>';
      }
      return body+dots+'</g>';
    }
    function loaf(baking=false) {
      const crust=ring.map(i=>{
        const over=target && heatMap[i]>target[i], toasted=target && heatMap[i]===target[i];
        const shade=over?'#6a270e':toasted?'#ba5220':'#e99e3d';
        return '<path transform="rotate('+(i*60)+')" d="M0 0L-83-48A96 96 0 0 1 0-96Z" stroke="#924316" stroke-opacity=".38" stroke-width="1.8" fill="'+shade+'" fill-opacity="'+(over?.7:toasted?.4:.06*heatMap[i])+'"/>';
      }).join('');
      return use('crust')+crust+ring.map(i=>topping(i,baking)).join('')+
        '<circle r="16" fill="#cd7438" stroke="#fee19d" stroke-width="2"/><path d="M-9 4Q-9-9 4-9Q4 4-9 4M0 9Q0 0 10 0Q10 10 0 9" fill="#fff1b7"/>';
    }
    function mise() {
      const trays=plan.items.map((id,i)=>{
        const n=left(i);
        const tray='<g opacity="'+(n?1:.32)+'">'+use(id,0,-6,1.08)+'</g>'+
          '<rect x="-39" y="15" width="78" height="25" rx="10" fill="#172f2b"/>'+
          '<text y="33">'+fruit[id].name+' ×'+n+'</text>';
        return shell(...basket(i),tray,39);
      }).join('');
      return board()+shell(...pan,loaf())+trays+'<g class="ck-hand"></g>';
    }
    function fire() {
      const markers='<path d="M-111-62A128 128 0 0 1 111-62" stroke="#692313" stroke-width="14" fill="none"/>'+
        '<path d="M-111-62A128 128 0 0 1 111-62" stroke="#ffd574" stroke-width="8" stroke-dasharray="15 4" fill="none"/>'+
        [-1,1].map(s=>'<g transform="translate('+(s*65)+' -111)">'+use('fire',0,0,.8)+'</g>').join('')+
        '<path d="M-51-90l17 7-5-19M51-90l-17 7 5-19" fill="#fff5c3" stroke="#913810" stroke-width="2"/>';
      const button=fires.length<plan.rounds?shell(359,250,use('fire',0,0,.92),34):'';
      return board()+shell(...oven,'<g class="ck-dial" transform="rotate('+(-face*60)+')">'+loaf(true)+'</g>'+markers)+button+
        '<path d="M79 316Q145 420 268 378m-15-6 15 6-7 15" stroke="#f7db92" stroke-linecap="round" stroke-width="4" fill="none"/>';
    }
    function meal() {
      const half=i=>'<g class="ck-piece'+i+'" transform="translate('+(plate[0]+(split?(i?6:-6):0))+' '+plate[1]+') scale(.67)" clip-path="url(#ck-clip'+i+')"><use href="#ck-food"/></g>';
      return '<defs><g id="ck-food">'+loaf()+'</g>'+
        '<clipPath id="ck-clip0"><rect x="-124" y="-125" width="'+(split?124:248)+'" height="250"/></clipPath>'+
        '<clipPath id="ck-clip1"><rect y="-125" width="124" height="250"/></clipPath></defs>'+
        '<g transform="translate(110 310) scale(.74)">'+shell(0,0,'')+'</g>'+
        half(0)+(split?half(1):'')+'<path class="ck-cut" d="M110 225V395" stroke-dasharray="9 7" opacity="0"/>';
    }
    api.layer.innerHTML='<svg class="ck-scene" viewBox="0 0 400 400" aria-hidden="true">'+art+'<g class="ck-table"></g></svg>';
    const table=api.layer.querySelector('.ck-table');
    let moving,dial,pieces,blade;
    function paint() {
      api.field.classList.toggle('ck-preparing',stage!=='share');
      table.innerHTML=stage==='prep'?mise():stage==='fire'?fire():meal();
      moving=table.querySelector('.ck-hand');
      dial=table.querySelector('.ck-dial');
      pieces=[table.querySelector('.ck-piece0'),table.querySelector('.ck-piece1')];
      blade=table.querySelector('.ck-cut');
    }

    function guide() {
      if(stage==='prep') {
        const n=order.filter(v=>v!==null).length;
        api.phase('1 · Receta');
        api.meter(n/18,n+' de 6 frutos');
        api.title('Torta de campo');
        const likes=tastes(order,plan);
        const how=next()<0?(likes.every(Boolean)?'Le encanta la mezcla.':'Puedes cambiar el orden.'):
          api.simple?'Toca un fruto para llenar el +.':'Toca un fruto o arrástralo al pan.';
        api.hint(plan.clue+' '+how);
      } else if(stage==='fire') {
        const n=fires.length;
        api.phase('2 · Brasas');
        api.meter((1+n/plan.rounds)/3,'Fuego '+n+' de '+plan.rounds);
        api.title(n===plan.rounds?success()+' de 6 al punto':'Tuesta por parejas');
        if(n===plan.rounds) api.hint(success()===6?'Dorado uniforme. Es hora de compartirlo.':'Puedes deshacer el último fuego o compartir la torta tal cual.');
        else {
          const pending=i=>Math.max(0,target[i]-heatMap[i]);
          const a=pending(face), b=pending(mod(face+1));
          const status=a && b?'Puntos por llenar · '+a+' y '+b+'.':
            a+b===0?'Gira para buscar otra pareja.':'Gira para que no se pase el trozo de la '+(a?'derecha.':'izquierda.');
          if(heatMap.some((n,i)=>n>target[i])) api.hint('Se ha tostado de más un trozo. Deshaz el fuego o gira la torta para seguir.');
          else if(!n && api.challenge.bonus && face===firstFire(order,plan)) api.hint('Te señala el primer par. Tuéstalo antes de girar. '+status);
          else api.hint((api.simple?'Girar cambia la pareja. Tostar dora ambos. ':'Gira la torta y tuesta los dos trozos de arriba. ')+status);
        }
      } else {
        api.phase('3 · Compartir');
        api.meter(.7,split?'En porciones':'Torta entera');
        api.title('El primer bocado');
        const known=pref.halfKnown?(pref.half?'Prefiere un trozo. ':'La prefiere entera. '):'';
        api.hint(known+(api.simple?'Elige el tamaño y acércala para ver su reacción.':
          split?'Levanta una mitad y espera a que abra '+mouth+'.':'Corta de arriba abajo o acerca la torta entera a '+mouth+'.'));
      }
    }
    function refresh() {
      hand=null;
      paint();
      guide();
      api.refresh();
    }
    function put(id,i=next(),from=null) {
      if(!free() || stage!=='prep' || i<0 || (from===null && !left(id))) return;
      if(from===null && order[i]!==null) {
        api.hint('Busca un hueco libre o arrastra un fruto sobre otro para intercambiarlos.');
        return;
      }
      if(history.length>=36) history.shift();
      history.push(order.slice());
      if(from!==null) order[from]=order[i];
      order[i]=id;
      const [x,y]=xy(i);
      const like=id<2 && left(id)===0 && tastes(order,plan)[id];
      react([pan[0]+x,pan[1]+y],next()===-1?tastes(order,plan).every(Boolean):like);
      refresh();
    }
    function undo() {
      if(!free()) return;
      if(stage==='prep' && history.length) order.splice(0,6,...history.pop());
      else if(stage==='fire' && fires.length) {
        face=fires.pop();
        heat(heatMap,face,-1);
      } else return;
      refresh();
    }
    function light() {
      if(!free() || stage!=='prep' || next()>=0) return;
      target=toasts(order,plan);
      if(api.challenge.bonus) face=firstFire(order,plan);
      stage='fire';
      api.sound('settle',315);
      refresh();
    }
    function turn(i,drag=0) {
      if(!free() || stage!=='fire' || fires.length===plan.rounds) return;
      const snap=(i-face)*60+drag;
      face=mod(i);
      api.sound('tap',290);
      refresh();
      if(!api.reduced && Math.abs(snap)>1) dial.animate?.([
        {transform:'rotate('+(snap-face*60)+'deg)'},{transform:'rotate('+(-face*60)+'deg)'}
      ],{duration:160,easing:'ease-out'});
    }
    function bake() {
      if(!free() || stage!=='fire' || fires.length===plan.rounds) return;
      heat(heatMap,face);
      fires.push(face);
      react([200,139],heatMap[face]<=target[face] && heatMap[mod(face+1)]<=target[mod(face+1)]);
      api.sound('crust',325);
      refresh();
    }
    function share() {
      if(!free() || stage!=='fire' || fires.length<plan.rounds) return;
      stage='share';
      refresh();
    }
    function cut() {
      if(!free() || stage!=='share') return;
      split=!split;
      ready=0;
      guided=false;
      api.sound('crust',290,-.4);
      api.pulse('light');
      refresh();
    }
    function feedback() {
      return matched()?'Se acerca y abre '+mouth+'. Puedes darle el primer bocado.':
        pref.half?'Duda por el tamaño. Puedes retirarla y ofrecerle una mitad.':'Mira la otra mitad. Prueba a ofrecerle la torta entera.';
    }
    function present() {
      if(!free() || stage!=='share') return;
      guided=!guided;
      ready=0;
      hand=guided?{kind:'lift',at:api.anchors.mouth.map(v=>v*400),piece:0}:null;
      if(guided) api.hint(feedback());
      else { paint(); guide(); }
      api.refresh();
    }
    function finish(t) {
      if(!free() || stage!=='share' || hand?.kind!=='lift') return;
      const likes=tastes(order,plan).filter(Boolean).length;
      const golden=success();
      const precision=ready>=1 || guided;
      const points=20+likes*15+golden*5+(matched()?15:0)+(precision?5:0);
      const technique=matched() && precision && likes===2 && golden===6?'corte':undefined;
      const tip=likes<2?'La próxima vez prueba este orden. '+plan.clue:
        golden<6?'Hay '+golden+' de 6 al punto. Evita volver a calentar los marcados con ✓.':
        !matched()?(pref.half?'Prefiere una mitad.':'Le gusta la torta entera.'):
        !precision?'Espera a que abra '+mouth+' del todo.':'La combinación y el dorado le han encantado.';
      serving={at:hand.at,piece:hand.piece,t};
      hand=null;
      guided=false;
      if(!api.commit({points,half:split,technique,tip}).ok) {
        stopped=true;
        serving=null;
        return;
      }
      api.sound('crust');
      api.phase('Ración aceptada');
      api.meter(1,points+' / 100');
      api.title('A mesa puesta');
      api.hint(tip);
    }
    function options() {
      if(!free()) return [];
      if(stage==='prep') {
        if(next()<0) return [['Deshacer',undo],['A las brasas',light]];
        return [...plan.items.map((id,i)=>[fruit[id].name,()=>put(i),!left(i)]),['Deshacer',undo,!history.length]];
      }
      if(stage==='fire') return fires.length===plan.rounds?
        [['Deshacer',undo],['Compartir',share]]:
        [['Girar',()=>turn(face+1)],['Tostar',bake],['Deshacer',undo,!fires.length]];
      if(guided) return [['Retirar',present],['Entregar',()=>finish(api.t)]];
      return [[split?'Unir':'Partir',cut],['Acercar',present]];
    }

    function slot(at) {
      let best=-1, d=45;
      for(const i of ring) {
        const [x,y]=xy(i,65), gap=dist(at,[pan[0]+x,pan[1]+y]);
        if(gap<d) { d=gap;best=i; }
      }
      return best;
    }
    const angle=p=>Math.atan2(p[1]-oven[1],p[0]-oven[0])*180/Math.PI;
    function begin(point) {
      if(!free() || guided) return;
      const at=point.map(v=>v*400);
      if(stage==='prep') {
        const bin=plan.items.findIndex((_,i)=>dist(at,basket(i))<47);
        const from=slot(at);
        if(bin>=0 && left(bin)) hand={kind:'fruit',bin,from:null,origin:at};
        else if(from>=0 && order[from]!==null) hand={kind:'fruit',bin:order[from],from,origin:at};
        if(hand) moving.innerHTML=use(plan.items[hand.bin],0,0,1.1);
      } else if(stage==='fire' && fires.length<plan.rounds) {
        if(dist(at,[359,250])<36) hand={kind:'fire',origin:at};
        else if(dist(at,oven)<135 && dist(at,oven)>25) hand={kind:'turn',angle:angle(at),origin:at};
      } else if(stage==='share' && dist(at,plate)<100) {
        hand={kind:'plate',origin:at,piece:split && at[0]>plate[0]?1:0};
      }
      if(hand) move(point);
    }
    function move(point) {
      if(!hand || guided || !free()) return;
      const at=point.map(v=>v*400);
      hand.at=at;
      if(hand.kind==='fruit') {
        moving.setAttribute('transform','translate('+at[0]+' '+at[1]+')');
      } else if(hand.kind==='turn') {
        if(dist(at,oven)>25) {
          hand.shift=angle(at)-hand.angle;
          dial.setAttribute('transform','rotate('+(hand.shift-face*60)+')');
        }
      } else if(stage==='share') {
        const dy=at[1]-hand.origin[1];
        if(hand.kind==='plate' && Math.abs(dy)>9) hand.kind=dy>0 && !split?'cut':'lift';
        if(hand.kind==='cut') {
          blade.setAttribute('opacity','1');
          blade.setAttribute('d','M'+plate[0]+' 230V'+Math.max(230,at[1]));
        }
      }
    }
    function cancel() {
      if(!free() || guided) return;
      hand=null;
      ready=0;
      if(moving) moving.innerHTML='';
      if(dial) dial.setAttribute('transform','rotate('+(-face*60)+')');
      if(blade) paint();
      guide();
    }
    function end(point,t) {
      if(!free() || !hand || guided) return;
      move(point);
      const {at,origin,kind,bin,from,shift}=hand;
      if(kind==='fruit') {
        const to=dist(origin,at)<20 && from===null?next():slot(at);
        if(to>=0 && to!==from) {
          cancel();
          return put(bin,to,from);
        }
      } else if(kind==='turn') {
        if(dist(origin,at)<16) return turn(face+1);
        return turn(face-Math.round((shift || 0)/60),shift || 0);
      } else if(kind==='fire' && dist(at,origin)<36) return bake();
      else if(kind==='cut' && origin[1]<plate[1]+8 && at[1]>plate[1]+24 && Math.abs(at[0]-plate[0])<64) return cut();
      else if(kind==='lift' && dist(at,api.anchors.mouth.map(v=>v*400))<85) {
        if(ready>=.38) return finish(t);
        cancel();
        api.hint('Aún estaba olfateando. Acerca la torta y espera a que abra '+mouth+'.');
        return;
      }
      cancel();
    }
    function frame(dt,t) {
      const elapsed=Math.max(0,t-received), reaction=unit(1-elapsed/1.35);
      if(stage!=='share') {
        const focus=hand?.at || (reaction?look:stage==='fire'?oven:pan);
        const x=panX(focus[0]);
        return {x,y:Math.max(.15,focus[1]/200-.65),turn:x*.58,approach:.35*reaction,
          joy:positive?.7*reaction:0,tilt:positive?.1*reaction:-.2*reaction,
          warm:stage==='fire'?.36:0};
      }
      const mouthAt=api.anchors.mouth.map(v=>v*400);
      const lifting=hand?.kind==='lift';
      if(guided) hand.at=mouthAt;
      const approach=lifting?unit(1-dist(hand.at,mouthAt)/128):0;
      if(lifting) {
        const was=ready;
        ready=unit(ready+dt*(approach>.32?1/(species==='toro'?.64:.5):-4));
        if(ready===1 && was<1) {
          api.pulse('light');
          api.hint(feedback());
        }
        api.meter(.7+.28*ready,ready===1?'Boca abierta':ready?'Olfatea':'Acercamiento');
      }
      const bite=serving?t-serving.t:0;
      const chew=unit(bite/(split?1.12:1.55));
      if(serving) table.setAttribute('opacity',String(1-unit((bite-.25)/.38)));
      const held=serving || (lifting?hand:null);
      if(held) {
        const piece=pieces[held.piece], into=unit(bite/.38);
        const x=held.at[0]*(1-into)+mouthAt[0]*into, y=held.at[1]*(1-into)+mouthAt[1]*into;
        const scale=(split?.29:.23)*(1-into);
        const offset=split?(held.piece?-46:46)*scale:0;
        piece.setAttribute('transform','translate('+(x+offset)+' '+(y+(guided?23:9)*(1-into))+') scale('+scale+')');
      }
      const focus=held?.at || plate;
      return {x:panX(focus[0]),y:panX(focus[1]),turn:panX(focus[0])*.65,approach,
        eat:Math.sin(chew*Math.PI),progress:chew,joy:.6*Math.sin(chew*Math.PI),
        jaw:lifting?ready*.84:undefined,relief:lifting && matched()?ready*.48:0};
    }
    function onSimple() {
      if(!free()) return;
      if(guided) present();
      else cancel();
    }
    function destroy() {
      stopped=true;
      hand=null;
      api.field.classList.remove('ck-preparing');
    }
    paint();
    guide();
    return {begin,move,end,cancel,frame,options,onSimple,destroy};
  };
})();
