// Taller del manto y resonancia. Todas las distancias están en la misma
// escala que el escenario, independientemente de la densidad de pantalla.
(function () {
  const tau=Math.PI*2;
  const ink='#102c2b', gold='#ffd588', ivory='#fff3d4', sea='#87f0cb';
  const names=['Frente','Mejilla','Pecho'], zones=['head','cheek','body'];
  const tools=['Pinzas','Paño','Peine'], timbres=['Redonda','Doble','En punta'];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
  const xy=([x,y])=>[x*400,y*400];

  function line(g,points,color,width) {
    g.beginPath();
    for(const [x,y] of points) g.lineTo(x,y);
    g.strokeStyle=color;
    g.lineWidth=width;
    g.stroke();
  }
  function dot(g,x,y,r,color) {
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.fillStyle=color;
    g.fill();
  }
  function text(g,x,y,label,color=ivory,size=16) {
    g.fillStyle=color;
    g.font='600 '+size+'px system-ui, sans-serif';
    g.textAlign='center';
    g.textBaseline='middle';
    g.fillText(label,x,y);
  }
  function panel(g,y) {
    const grad=g.createLinearGradient(0,y,0,394);
    grad.addColorStop(0,'#1b413dfc');
    grad.addColorStop(1,'#0b2123fc');
    g.beginPath();
    g.roundRect(6,y,388,394-y,24);
    g.fillStyle=grad;
    g.fill();
    g.lineWidth=1.5;
    g.strokeStyle='#e6c993cc';
    g.stroke();
    for(const x of [22,378]) {
      dot(g,x,y+16,4,'#0b191b');
      dot(g,x,y+15,3,'#c7af78');
      line(g,[[x-1,y+16],[x+1,y+14]],'#725436',1);
    }
  }

  // Los medallones siguen al animal, con espacio entre ellos incluso al
  // inclinar la cabeza. También se puede tocar directamente sobre el cuerpo.
  function locations(api) {
    const a=api.anchors;
    const points=[xy(a.head),xy(a.cheek),xy(a.body)];
    return points.map(([x,y],i)=>({
      point:[x,y],
      badge:i===1?[339,limit(y-17,140,225)]:i===2?[63,limit(y,249,328)]:[62,limit(y-28,62,143)]
    }));
  }
  function zoneAt(api,p) {
    let pick=-1, near=50;
    locations(api).forEach(({point,badge},i)=>{
      const d=Math.min(distance(p,point),distance(p,badge));
      if(d<near) { pick=i; near=d; }
    });
    return pick;
  }
  function map(g,api,seen,active,paint) {
    locations(api).forEach(({point:p,badge:[x,y]},i)=>{
      const color=seen[i]?sea:active===i?ivory:gold;
      const path=[[x,y],[(x+p[0])/2,y],p];
      line(g,path,'#132225a8',4);
      line(g,path,color,1.5);
      dot(g,...p,5,ink);
      dot(g,...p,3.5,color);
      dot(g,x,y,28,'#0f201db5');
      dot(g,x,y,active===i?27:24,color);
      dot(g,x,y,22,ink);
      if(seen[i]) line(g,[[x-9,y],[x-3,y+6],[x+10,y-7]],sea,3);
      else paint(x,y,i);
      line(g,[[x-28,y+38],[x+28,y+38]],'#0c2524ea',24);
      text(g,x,y+38,names[i],color,15);
    });
  }

  function material(g,x,y,kind,scale,brush) {
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    if(kind===0) {
      // Una espiga con dos hileras de aristas.
      g.rotate(.7);
      line(g,[[0,14],[0,-12]],gold,1.8);
      for(let j=0;j<3;j++) for(const side of [-1,1]) {
        const yy=8-6*j;
        line(g,[[0,yy],[7*side,yy-11]],'#ffd278',1);
        line(g,[[1.5*side,yy-1],[4.5*side,yy-6]],j===1?'#de8c35':'#ffce6d',3);
      }
    } else if(kind===1) {
      for(const [a,b,r] of [[-5,-3,7],[4,2,8],[6,-8,3],[-7,6,5],[12,9,2]]) {
        dot(g,a,b,r,brush?'#9fdcde':'#cf8454');
        dot(g,a-r*.4,b-r*.42,r*.27,brush?'#e1ffff':'#ffd89d');
      }
    } else {
      for(const k of [-1,1]) {
        g.beginPath();
        g.ellipse(0,0,14,6,k*.68,0,tau);
        g.strokeStyle=k>0?ivory:'#dda455';
        g.lineWidth=2.3;
        g.stroke();
      }
    }
    g.restore();
  }

  // La herramienta sobresale por encima del dedo. El punto de contacto
  // sigue visible entre las puntas de las pinzas o bajo los dientes del peine.
  function implementAt(g,kind,[x,y]) {
    g.save();
    g.translate(x,y);
    g.rotate(x>200?-.42:.42);
    if(kind===0) {
      for(const side of [-1,1]) {
        const prong=[[0,-59],[side*10,-22],[side*6,-12]];
        line(g,prong,ink,8);
        line(g,prong,ivory,4);
      }
      dot(g,0,-58,5,gold);
    } else if(kind===1) {
      for(const [dy,color] of [[-2,ink],[0,'#89baa8'],[6,'#d7e5d4']]) {
        line(g,[[-10,-37+dy],[10,-37+dy]],color,dy===-2?31:24);
      }
      line(g,[[-17,-36],[17,-36]],'#628e84',3);
      for(const [dx,dy] of [[-21,-16],[11,-11],[23,-21]]) dot(g,dx,dy,3,ivory);
    } else {
      for(let j=-2;j<=2;j++) {
        const tooth=[[j*8,-36],[j*8,-15]];
        line(g,tooth,ink,7);
        line(g,tooth,ivory,4);
      }
      line(g,[[-17,-36],[17,-36]],ink,17);
      line(g,[[-17,-36],[17,-36]],gold,12);
      line(g,[[-16,-39],[16,-39]],ivory,2);
    }
    g.restore();
  }

  // Cada herramienta tiene un recorrido con un cambio de dirección, o más.
  // El mismo trazado se lee por tramos en el modo sin arrastre.
  function route(kind,flip,up) {
    const paths=[
      [[-116,41],[-116,-38],[-24,-38],[-24,41],[116,41]],
      [[-98,51],[-98,-51],[100,-51],[100,51],[-16,51],[-16,1],[39,1]],
      [[-138,-46],[-48,-46],[-48,45],[55,45],[55,-46],[138,-46]]
    ];
    const corners=paths[kind].map(([x,y])=>[200+flip*x,302+up*y]);
    const path=[corners[0]],steps=[];
    for(let i=1;i<corners.length;i++) {
      const [x,y]=corners[i], [a,b]=corners[i-1];
      const length=distance([x,y],[a,b]);
      const dir=x>a?'Derecha':x<a?'Izquierda':y>b?'Abajo':'Arriba';
      // Redondear los codos sin perder las direcciones de las pasadas.
      const k=i===corners.length-1?0:Math.min(24,Math.ceil(length/4));
      const [nx,ny]=corners[i+1]||[x,y];
      const r=distance([x,y],[nx,ny])||1;
      const from=path[path.length-1];
      const tx=x-(x-a)*k/length, ty=y-(y-b)*k/length;
      const n=Math.ceil(distance(from,[tx,ty])/4);
      for(let j=1;j<=n;j++) path.push([from[0]+(tx-from[0])*j/n,from[1]+(ty-from[1])*j/n]);
      for(let j=1;j<=k;j++) {
        const f=j/k;
        path.push([(1-f)**2*tx+2*(1-f)*f*x+f*f*(x+k*(nx-x)/r),
          (1-f)**2*ty+2*(1-f)*f*y+f*f*(y+k*(ny-y)/r)]);
      }
      steps.push({dir,stop:path.length-1});
    }
    return {path,steps};
  }

  function atelier(api,g,roll,level) {
    const brush=api.pref.brush;
    const coat={lince:'pelaje',buho:'plumaje',toro:'manto'}[api.species];
    const fibers={lince:'#df9853',buho:'#e3c18b',toro:'#af755a'}[api.species];
    const materialNames=['Espiga',brush?'Rocío':'Barro','Nudo'];
    const actions=['Suelta las púas','Frota en espiral','Abre el nudo'];
    const weather={brisa:0,lluvia:1,sol:2}[api.challenge.weather];
    const first=roll(3), sign=roll(2)?1:2;
    const areas=names.map((_,i)=>{
      const kind=(first+i*sign)%3;
      const items=[kind];
      if((kind-weather+3)%3<=level) items.push(kind===2?1:2);
      return items.map(k=>({kind:k,...route(k,roll(2)?1:-1,roll(2)?1:-1)}));
    });
    const total=4+level;
    let selected=-1, working=false, completed=0, fault=0, misses=0;
    let index=0, hand, done=false, redraw=true, reward=0;
    const current=()=>areas[selected]?.[0];
    const fraction=()=>working?index/(current().path.length-1):0;
    const next=()=>current().steps.find(step=>step.stop>index);
    const complete=()=>areas.map(a=>!a.length);
    function meter() {
      api.meter((completed+fraction())/total,completed+' / '+total+' capas');
    }
    function describe(hint) {
      redraw=true;
      meter();
      const item=current();
      if(!item) {
        api.phase(brush?'Cepillado':'Aseo');
        api.title(completed?'Otra zona':'Taller del '+coat);
        api.hint(hint||'Elige una zona. Examina lo que se ha prendido entre las fibras.');
      } else {
        const k=item.kind;
        api.phase(names[selected]+' · '+(areas[selected].length>1?'Dos capas':'Última capa'));
        api.title(materialNames[k]+(working?' · '+tools[k].toLowerCase():''));
        api.hint(hint||(working?(api.simple?
          'Sigue las flechas desde el círculo dorado. Ahora, '+next().dir.toLowerCase()+'.':
          actions[k]+'. Sigue la línea desde el círculo dorado hasta el aro.'):
          (api.challenge.bonus && !completed?'En la foto se distingue bien. Prueba con '+tools[k].toLowerCase()+'.':
          ['Algo rígido se engancha por las puntas. ¿Con qué lo retirarías?',
            brush?'Las gotas apelmazan las fibras. ¿Con qué las secarías?':'La tierra húmeda cubre las fibras. ¿Con qué la quitarías?',
            'Las fibras se cruzan y se enredan. ¿Cómo las separarías?'][k])));
      }
    }
    function choose(i) {
      if(done || !areas[i]?.length || current()) return;
      selected=i;
      api.sound('tap',330+i*65);
      describe(); api.refresh();
    }
    function pick(i) {
      if(done || working || !current()) return;
      if(current().kind!==i) {
        fault++;
        api.hint(['Agarra la espiga con las pinzas.','El paño absorbe la humedad.','Usa el peine para separar las fibras.'][current().kind]);
        api.sound('tap',184);
        return;
      }
      working=true;
      api.pulse('light');
      describe(); api.refresh();
    }
    function advance() {
      if(index<current().path.length-1) return;
      api.pulse('medium');
      api.sound('brush',460+completed*25);
      completed++;
      reward=1;
      areas[selected].shift();
      index=0;
      working=false;
      if(completed===total) {
        done=true;
        redraw=true;
        const points=Math.max(40,100-fault*7-misses*3);
        api.meter(1,'3 zonas');
        api.title('Fibras en orden');
        api.phase('Acabado');
        api.hint('El '+coat+' vuelve a moverse con soltura.');
        const tip=fault?'Revisa el material antes de elegir la herramienta.':misses?
          'Retoma el trazo en el círculo dorado si pierdes el hilo.':total+' capas · Herramientas a la primera';
        api.commit({points,tip,
          technique:points>=75?'manto':undefined});
      } else {
        if(!current()) selected=-1;
        describe(); api.refresh();
      }
    }
    function step(dir) {
      if(done || !working) return;
      if(dir!==next().dir) {
        misses++;
        return describe('Mira la flecha que sale del círculo. Sigue hacia '+next().dir.toLowerCase()+'.');
      }
      index=next().stop;
      if(index===current().path.length-1) return advance();
      api.pulse('light');
      describe();
    }

    // Muestrear la línea entre eventos, incluido el último del dedo. Un
    // salto a la salida no puede cortar los recodos. Al soltar se conserva
    // el último tramo válido y al cancelar se recupera el estado anterior.
    function move(p) {
      if(!hand || !working || api.simple) return;
      const dest=xy(p), path=current().path;
      const n=Math.ceil(Math.min(800,distance(hand.at,dest))/4);
      const previous=index;
      for(let j=1;j<=n;j++) {
        const at=hand.at.map((v,k)=>v+(dest[k]-v)*j/n);
        let best=distance(at,path[index]);
        const end=Math.min(index+12,path.length);
        for(let i=index+1;i<end;i++) {
          const d=distance(at,path[i]);
          if(d<=best && d<=28) { best=d; index=i; }
        }
        if(best>38) hand.slipped=true;
      }
      hand.at=dest;
      if(index!==previous) {
        redraw=true;
        if(current().steps.some(s=>s.stop>previous && s.stop<=index)) api.pulse('light');
        meter();
      }
    }
    function end(p) {
      if(!hand || done) return;
      if(!working) {
        const i=zoneAt(api,xy(p));
        if(i===hand.zone) choose(i);
        hand=null;
        return;
      }
      if(api.simple) {
        hand=null;
        if(distance(xy(p),current().path[next().stop])<35) step(next().dir);
        return;
      }
      move(p);
      if(hand.slipped) misses++;
      hand=null;
      if(index>=current().path.length-5) {
        index=current().path.length-1;
        return advance();
      }
      describe('Puedes continuar desde el círculo dorado, sin repetir el trazo.');
    }

    function drawDetail() {
      const {kind,path,steps}=current();
      panel(g,213);
      const f=fraction();
      for(let i=0;i<31;i++) {
        const x=32+i*11;
        g.beginPath();
        g.moveTo(x,231);
        const bend=5+(1-f)*Math.sin(i*.53)*19;
        g.bezierCurveTo(x+bend*1.6,275,x-bend,337,x+6,377);
        g.strokeStyle=fibers;
        g.lineWidth=2+i%4;
        g.globalAlpha=(working?.14:.24)+.05*(i%3);
        g.stroke();
      }
      g.globalAlpha=1;
      if(!working) {
        material(g,200,302,kind,4.1,brush);
        return;
      }
      for(let i=0;i<steps.length;i++) {
        const [x,y]=path[steps[i].stop];
        if(steps[i].stop>index) material(g,x,y,kind,1.35,brush);
      }
      line(g,path,'#0c1919d6',13);
      line(g,path,'#f3dbacaa',4);
      if(index) line(g,path.slice(0,index+1),sea,6);
      let start=0;
      for(const {stop,dir} of steps) {
        const [x,y]=path[Math.floor((start+stop)/2)];
        start=stop;
        if(stop<=index) continue;
        g.save();
        g.translate(x,y);
        g.rotate(['Derecha','Abajo','Izquierda','Arriba'].indexOf(dir)*tau/4);
        line(g,[[-5,-6],[2,0],[-5,6]],ink,7);
        line(g,[[-5,-6],[2,0],[-5,6]],ivory,3);
        g.restore();
      }
      const last=path[path.length-1];
      dot(g,...last,12,ivory);
      dot(g,...last,8,ink);
      dot(g,...path[index],17,'#121f1feb');
      dot(g,...path[index],14,gold);
      dot(g,...path[index],6,'#855732');
      if(hand && !api.simple) implementAt(g,kind,path[index]);
    }

    return {
      begin(p) {
        if(done) return;
        const at=xy(p);
        if(working && !api.simple && distance(at,current().path[index])>41) {
          api.hint('Empieza sobre el círculo dorado. Puedes soltar y continuar.');
          return;
        }
        hand={at,start:index,zone:zoneAt(api,at)};
        redraw=true;
      },
      move,end,
      cancel() {
        if(!hand) return;
        index=hand.start;
        hand=null;
        describe();
      },
      onSimple:()=>describe(),
      options() {
        if(done) return [];
        if(!current()) return names.map((name,i)=>[name,()=>choose(i),!areas[i].length]);
        if(!working) return tools.map((name,i)=>[name,()=>pick(i)]);
        return api.simple?['Izquierda','Arriba','Abajo','Derecha'].map(dir=>[dir,()=>step(dir)]):[];
      },
      frame(dt) {
        if(redraw || (!done && !current())) {
          g.clearRect(0,0,400,400);
          if(!done && !current()) map(g,api,complete(),hand?.zone,(x,y,i)=>material(g,x,y,areas[i][0].kind,1,brush));
          if(!done && current()) drawDetail();
          redraw=false;
        }
        reward=api.reduced?0:Math.max(0,reward-dt*1.6);
        const touch=working && hand;
        return {zone:zones[selected],pet:touch ? .6 : 0,progress:fraction(),joy:done ? .92 : Math.max(reward,completed/total*.6),
          relief:Math.sin(reward*Math.PI)*.74,
          tilt:touch?(hand.at[0]-200)/230:0,x:touch?(hand.at[0]-200)/200:0,y:working ? .63 : 0};
      },
      detail:()=>!!current(),
      start:describe
    };
  }

  function resonance(api,g,roll,level) {
    // El eco es una propiedad fantástica del compañero. Los valores son
    // divisiones del instrumento y no representan constantes clínicas.
    const check=api.pref.checkup;
    const odd=roll(3), count=5+level;
    const base=api.species==='buho'?486:api.species==='toro'?226:352;
    const target=[1+roll(count),1+roll(count),roll(3)];
    const live=target.map((n,i)=>i===2?(n+1+roll(2))%3:1+(n+roll(count-1))%count);
    // Solo el efecto «tap» admite altura variable. Escalas discretas
    // para que dos ecos iguales suenen igual incluso al repetir el juego.
    const note=s=>base+s[0]*52+s[1]*9;
    const scanned=[false,false,false];
    const sample=i=>i===odd?live:target;
    const active=()=>scanned.filter(Boolean).length;
    const rail=j=>320+49*j;
    const track=n=>122+(n-1)*238/(count-1);
    const status=s=>'ritmo '+s[0]+', fuerza '+s[1];
    let stage='scan', last=-1, hand, mistakes=0, edits=0, redraw=true;
    const locked=()=>Number(live[0]===target[0])+Number(live[1]===target[1]);
    function describe(hint) {
      redraw=true;
      switch(stage) {
        case 'scan':
          api.meter(active()/7,active()+' / 3 ecos');
          api.phase(check?'Revisión':'Alivio');
          api.title('Mapa de ecos');
          api.hint(hint||(last<0?'Escucha las tres zonas. Cada una deja una huella en el visor.':
            names[last]+' · '+status(sample(last))+'. Explora otra zona.'));
          break;
        case 'compare':
          api.meter(3/7,'3 / 3 ecos');
          api.phase('Comparación');
          api.title('¿Cuál desentona?');
          api.hint(hint||(api.simple?names.map((n,i)=>n+' '+sample(i).slice(0,2).join(' y ')).join(' · ')+'. Elige el distinto.':
            'Dos zonas repiten la misma onda. Localiza la que rompe el patrón.'));
          break;
        case 'tune':
          api.meter((4+locked())/7,locked()+' / 2 ajustes');
          api.phase('Resonancia');
          api.title('Afina el eco');
          api.hint(hint||(api.simple?'Ahora, '+status(live)+'. Busca '+status(target)+'.':
            'Desliza los dos mandos. Iguala el número y la altura de las crestas doradas.'));
          break;
        case 'shape':
          api.meter(6/7,'2 / 2 ajustes');
          api.phase('Timbre');
          api.title('Dale forma');
          api.hint(hint||(api.simple?['La cresta forma un arco suave. ¿Qué forma tiene?',
            'Dos cimas suaves separadas por un valle. ¿Qué forma tiene?',
            'Dos rectas se juntan en un vértice. ¿Qué forma tiene?'][target[2]]:
            'Observa la onda dorada. ¿Cómo es cada una de sus crestas?'));
          break;
      }
    }
    function hear(i) {
      if(stage!=='scan' && stage!=='compare') return;
      last=i;
      const signal=sample(i);
      api.sound('tap',note(signal),i===1 ? .4 : -.24);
      api.pulse(signal[1]>=4?'medium':'light');
      if(stage==='scan') {
        scanned[i]=true;
        if(active()===3) stage='compare';
        describe();
      } else if(i!==odd) {
        mistakes++;
        describe(names[i]+' comparte su eco con otra zona. Busca el ritmo que no se repite.');
      } else {
        stage='tune';
        describe();
      }
      api.refresh();
    }
    function adjust(j,value) {
      if(live[j]===value) return;
      live[j]=value;
      api.sound('tap',note(live));
      if(locked()===2 || live[j]===target[j]) api.pulse('light');
      describe();
    }
    function settle() {
      if(locked()===2) {
        stage='shape';
        api.sound('settle',base);
      }
      describe(); api.refresh();
    }
    function change(j,delta) {
      if(stage!=='tune') return;
      const diff=Math.abs(live[j]-target[j]);
      adjust(j,limit(live[j]+delta,1,count));
      if(diff<Math.abs(live[j]-target[j])) edits++;
      settle();
    }
    function finish(i) {
      if(stage!=='shape') return;
      if(i!==target[2]) {
        mistakes++;
        api.sound('tap',184);
        return describe(['La cresta dorada es curva y lisa.','Hay dos cimas en cada cresta dorada.','La cresta dorada acaba en un vértice.'][target[2]]);
      }
      stage='done';
      redraw=true;
      api.sound('settle',base);
      api.pulse('success');
      const errors=Math.max(0,mistakes-(api.challenge.bonus?1:0));
      const points=Math.max(40,100-10*errors-Math.min(18,3*edits));
      api.meter(1,'3 zonas');
      api.phase(check?'Revisión':'Alivio');
      api.title('En armonía');
      api.hint({lince:'Afloja los hombros y ronronea.',buho:'Ahueca las plumas y ulula.',toro:'Baja la cabeza y respira con calma.'}[api.species]);
      api.commit({points,tip:names[odd]+' · '+status(target),
        technique:points>=75?'alivio':undefined});
    }
    function move(p) {
      if(!hand || stage!=='tune') return;
      const [x]=xy(p);
      const n=1+Math.round(limit((x-122)/238,0,1)*(count-1));
      adjust(hand.j,n);
    }
    function cancel() {
      if(hand && stage==='tune') {
        live[hand.j]=hand.initial;
        describe();
      }
      hand=null;
    }
    function waveform(signal,x,y,w,h,color,thickness) {
      const [beats,volume,shape]=signal;
      const points=[];
      for(let j=0;j<=180;j++) {
        const u=j/180;
        const s=Math.sin(tau*u*beats);
        // Pulso de cima redonda, bifurcada o triangular.
        const v=shape===0?s:shape===1?s*(1.9-1.42*s*s):Math.asin(s)*2/Math.PI;
        points.push([x+w*u,y-h*(.29+.71*volume/count)*v]);
      }
      line(g,points,color,thickness);
    }
    function drawScope() {
      const compare=stage==='compare', tune=stage==='tune';
      panel(g,207);
      if(compare) {
        names.forEach((name,i)=>{
          const y=243+57*i;
          const s=sample(i);
          text(g,65,y,name,i===last?gold:ivory,16);
          line(g,[[113,y],[302,y]],'#d9f9e733',1);
          waveform(s,113,y,189,25,sea,2.4);
          text(g,345,y,s[0]+' · '+s[1],ivory,16);
        });
        return;
      }
      const y=tune?258:290, height=tune?37:53;
      for(let i=0;i<9;i++) line(g,[[40+i*40,y-height],[40+i*40,y+height]],'#84c6b221',1);
      line(g,[[34,y],[366,y]],'#a4cbb654',1);
      // El timbre se aísla al final para que no oculte el ajuste de altura.
      waveform(target,36,y,328,height,gold,5);
      if(!tune) {
        text(g,200,367,'REFERENCIA',gold,14);
        return;
      }
      waveform([live[0],live[1],target[2]],36,y,328,height,sea,2.5);
      for(let j=0;j<2;j++) {
        const yy=rail(j), color=live[j]===target[j]?sea:ivory;
        text(g,66,yy,(j?'Fuerza ':'Ritmo ')+live[j],color,16);
        line(g,[[122,yy],[360,yy]],'#031312',8);
        line(g,[[122,yy],[track(live[j]),yy]],sea,3);
        for(let i=1;i<=count;i++) dot(g,track(i),yy,3,'#e6dcc0');
        const x=track(live[j]);
        dot(g,x,yy,15,'#031e1ffd');
        dot(g,x,yy,12,color);
        line(g,[[x,yy-5],[x,yy+5]],ink,2);
      }
    }
    const compareAt=p=>p[1]>=209?limit(Math.round((p[1]-243)/57),0,2):-1;
    return {
      start:describe,
      detail:()=>stage!=='scan' && stage!=='done',
      onSimple:()=>describe(),
      begin(p) {
        const at=xy(p);
        if(stage==='scan') hand={zone:zoneAt(api,at)};
        if(stage==='compare') hand={zone:compareAt(at)};
        if(stage==='tune' && at[1]>=292 && at[0]>=88) {
          const j=Number(at[1]>=345);
          hand={j,initial:live[j]};
          move(p);
        }
      },
      move,cancel,
      end(p) {
        if(!hand) return;
        const {zone,j,initial}=hand;
        if(stage==='tune') {
          move(p);
          if(Math.abs(live[j]-target[j])>Math.abs(initial-target[j])) edits++;
          settle();
        } else if(zone>=0 && zone===(stage==='scan'?zoneAt(api,xy(p)):compareAt(xy(p)))) hear(zone);
        hand=null;
      },
      options() {
        if(stage==='scan'||stage==='compare') return names.map((name,i)=>[name,()=>hear(i),stage==='scan'&&scanned[i]]);
        if(stage==='tune' && api.simple) return ['Ritmo −','Ritmo +','Fuerza −','Fuerza +'].map((name,i)=>
          [name,()=>change(i>>1,i%2?1:-1),live[i>>1]===(i%2?count:1)]);
        if(stage==='shape') return timbres.map((name,i)=>[name,()=>finish(i)]);
        return [];
      },
      frame(dt,t) {
        if(stage==='scan' || redraw) g.clearRect(0,0,400,400);
        if(stage==='scan') {
          map(g,api,scanned,hand?.zone,(x,y)=>line(g,[[x-12,y],[x-6,y],[x-3,y-9],[x+2,y+9],[x+6,y],[x+12,y]],gold,2));
          if(last!==-1) {
            line(g,[[122,38],[278,38]],ink,44);
            waveform(sample(last),114,38,172,18,sea,2.5);
          }
        } else if(stage!=='done' && redraw) drawScope();
        redraw=false;
        const focus=stage==='scan'?hand?.zone??last:odd;
        const eased=stage==='done'||stage==='shape';
        const shiver=focus===odd && !api.reduced && !eased ? .35*Math.sin(t*7)**4 : 0;
        return {zone:zones[focus],pet:hand?.zone>=0 ? .4 : 0,approach:eased?1:active()/6,
          shiver,healed:check||stage==='done',joy:eased ? .85 : .05,
          relief:stage==='done' ? .55 : 0,x:focus===1 ? .32 : 0,y:stage==='scan'?0:.55};
      }
    };
  }

  IB.careSpa=api=>{
    const canvas=api.layer.ownerDocument.createElement('canvas');
    canvas.width=canvas.height=720;
    canvas.className='care-spa';
    api.layer.append(canvas);
    const g=canvas.getContext('2d');
    g.scale(1.8,1.8);
    g.lineCap='round';
    g.lineJoin='round';
    const {seed,level,variant,weather}=api.challenge;
    // Mezclar antes del primer sorteo para dispersar también días vecinos.
    let state=Math.imul(seed+variant*73+{lince:41,buho:3,toro:83}[api.species]+weather.length*37,0x9e3779b1)>>>0;
    const roll=n=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(state*n/4294967296);
    };
    const game=(api.mode==='lavar'?atelier:resonance)(api,g,roll,level);
    game.start();
    const draw=game.frame;
    let detail=false;
    game.frame=(dt,t)=>{
      if(detail!==game.detail()) {
        detail=!detail;
        canvas.className=detail?'care-spa spa-detail':'care-spa';
      }
      return draw(dt,t);
    };
    game.destroy=()=>canvas.remove();
    return game;
  };
})();
