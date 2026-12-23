// Intercambios libres. La primera devolución confirma el cuidado. La técnica
// se puede aprender en cualquier ronda, aunque el cuidado ya esté guardado.
(function () {
  const clip = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  const mix = (a,b,f) => [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
  const eye = ([x,y]) => ({ x:2*x-1, y:2*y-1 });
  const sideName = sign => sign < 0 ? 'izquierda' : 'derecha';

  function part(api, cls, art) {
    const el = document.createElement('span');
    el.className = 'duet-' + cls;
    if (art) el.innerHTML = careArt(art);
    api.layer.append(el);
    return el;
  }
  function place(el, [x,y], angle = 0, scale = 1) {
    el.style.left = (100*x) + '%';
    el.style.top = (100*y) + '%';
    el.style.transform = 'translate(-50%,-50%) rotate(' + angle + 'deg) scale(' + scale + ')';
  }

  function lure(api, challenge) {
    const leaf = part(api, 'leaf', 'hoja'), shadow = part(api, 'shade');
    const right = !!api.dusk !== !!(challenge.opening & 2);
    let origin = [right ? .82 : .18, .81], drag, flight, choice;
    const goal = () => !challenge.level ? 'libre' :
      (challenge.level + challenge.opening + Number(!!api.dusk)) % 2 ? 'quiebro' : 'salto';

    function ready() {
      api.phase('Señuelo');
      api.meter(0, challenge.level ? 'Acecho' : 'Pasada libre');
      if (api.simple) {
        api.hint(goal()==='salto' ? 'Provoca el acecho y termina en altura.' :
          'Haz que se agache antes de cambiar de dirección.');
        return;
      }
      api.hint({
        libre:'Arrastra la hoja frente al lince y frena bajo su hocico.',
        salto:'Frena la hoja bajo el hocico. Cuando se agache, elévala.',
        quiebro:'Frena la hoja bajo el hocico. Cuando se agache, cambia de lado.'
      }[goal()]);
    }
    function begin(at,t) {
      if (flight || api.simple) return;
      if (dist(at,origin) > .18) return api.hint('Sujeta la hoja antes de arrastrar.');
      drag = { at:origin, far:0, speed:0, last:t, crouch:0, passed:false };
    }
    // El gesto puede atravesar el sector en una sola muestra. La postura
    // se carga al frenar en él, nunca por dejar el dedo sobre el origen.
    function move(at,t) {
      if (!drag) return;
      const d = drag, prev = d.at, delta = t-d.last;
      const dx = at[0]-prev[0];
      const u = dx ? clip((.5-prev[0])/dx) : 1;
      const [x,y] = mix(prev,at,u);
      if (Math.abs(x-.5) < .20 && y > .32) d.passed = true;
      if (dist(prev,at) > .006) {
        d.speed = clip(dist(prev,at)/Math.max(delta,.025)/2.1);
        d.last = t;
      }
      d.far = Math.max(d.far,dist(at,origin));
      d.at = at;
      if (d.lock) {
        const reversed = (d.lock[0]-at[0])*d.sign;
        if (reversed > .135) d.cut = true;
        if (d.lock[1]-at[1] > .18) d.lift = true;
      }
    }
    function stalk(dt) {
      const d = drag;
      if (!d || d.lock) return;
      const near = Math.abs(d.at[0]-.5) < .20 && d.at[1] > .58 && d.far > .12;
      const wait = challenge.misses ? .26 : .4;
      d.crouch = clip(d.crouch + (near ? dt/wait : -dt*5));
      api.meter(d.crouch, d.crouch===1 ? 'En tensión' : 'Acecho');
      if (d.crouch === 1) {
        d.lock = d.at;
        d.sign = Math.sign(d.at[0]-origin[0]) || 1;
        api.phase('Al acecho');
        api.hint(goal()==='salto' ? 'Alza la hoja y suelta.' :
          'Cambia a la '+sideName(-d.sign)+' y suelta.');
        api.pulse('light');
      }
    }
    function send(at, vigor, cut, lift, t) {
      const skill = !!((cut && goal()!=='salto') || (lift && goal()!=='quiebro'));
      const direction = at[0] < .5 ? 1 : -1;
      flight = { from:[at[0],Math.max(.09,at[1]-.06)], to:[.5+direction*(.18+.16*vigor),.81],
        vigor, t, duration:1.04+.28*vigor, skill };
      drag = choice = null;
      api.phase(lift ? 'Salto' : cut ? 'Quiebro' : 'Captura');
      api.hint(skill ? 'Ha leído tu cambio de ritmo.' : 'Sigue su mirada hasta la caída.');
      api.sound('step',360,at[0]*2-1);
      api.refresh();
    }
    function end(at,t) {
      if (!drag) return;
      move(at,t);
      const d=drag;
      if (!d.passed || d.far < .12) {
        cancel();
        api.hint('Lleva la hoja hacia el centro del claro.');
        return;
      }
      const speed = d.speed * clip(1-(t-d.last)/.24);
      send(at,d.lift ? 1 : .22+.66*speed,d.cut,d.lift,t);
    }
    function cancel() {
      if (drag) { drag = null; ready(); }
    }
    function frame(dt,t) {
      stalk(dt);
      let at = drag ? [drag.at[0],Math.max(.09,drag.at[1]-.06)] : origin;
      let turn = 0, f = 0, vigor = 0;
      if (choice) at = [.5,.77];
      if (flight) {
        const r = flight;
        f = clip((t-r.t)/r.duration);
        vigor = r.vigor;
        if (!r.contact && f >= .38) {
          r.contact = api.anchors.mouth;
          api.pulse('light');
        }
        const u = clip((f-.38)/.62), mouth = r.contact || api.anchors.mouth;
        at = f < .38 ? mix(r.from,mouth,f/.38) : mix(mouth,r.to,u);
        at[1] -= .16*Math.sin(Math.PI*u);
        turn = 290*u*Math.sign(r.to[0]-.5);
        if (api.reduced) at = r.to;
        if (f >= 1) {
          origin = r.to;
          flight = null;
          if (challenge.settle(r.skill)) ready();
        }
      }
      const stalkAmount = choice==='quiet' ? 1 : drag?.crouch || 0;
      const aim = at[0]*2-1;
      place(shadow,[at[0],.865],0,clip(at[1],.35,1));
      place(leaf,at,api.reduced ? 0 : turn + aim*33);
      return { ...eye(at), play:f, progress:f, vigor, stalk:stalkAmount, approach:stalkAmount,
        turn:.54*aim, lean:.66*aim, joy:Math.sin(Math.PI*f) };
    }
    function options() {
      if (!api.simple) return [];
      if (flight) return ['Invertir','Elevar','Soltar'].map(label=>[label,()=>{},true]);
      if (choice) {
        const direction = origin[0] < .5 ? -1 : 1;
        return [
          ['Invertir',()=>send([.5+direction*.22,.77],.78,choice==='quiet',false,api.t)],
          ['Elevar',()=>send([.5,.37],1,false,choice==='quiet',api.t)],
          ['Soltar',()=>send([.5,.77],.33,false,false,api.t)]
        ];
      }
      function stage(stop) {
        choice = stop ? 'quiet' : 'run';
        api.phase(stop ? 'Al acecho' : 'En carrera');
        api.meter(stop ? 1 : .45,stop ? 'En tensión' : 'Impulso');
        api.hint(stop ? 'Se agacha. Elige cómo rematar el movimiento.' : 'Te sigue al trote. Elige la salida.');
        api.refresh();
      }
      return [['Frenar',()=>stage(true)],['Acelerar',()=>stage(false)]];
    }
    function onSimple() {
      choice=null;
      if (!flight) ready();
    }
    ready();
    return {begin,move,end,cancel,frame,options,onSimple,busy:()=>!!flight};
  }

  // Vuelo con gravedad constante. La velocidad inicial en vertical determina
  // cuánto tarda el corcho en tocar tierra y, con el ángulo, dónde aterriza.
  const floor = .84, gravity = 2.4;
  function returnPath([x,y], side, power, short) {
    const vy = -.32-.42*power;
    const time = (Math.sqrt(vy*vy+2*gravity*(floor-y))-vy)/gravity;
    const vx = side*(short ? .24 : .37+.08*power);
    const landing = clip(x+vx*time,.13,.87);
    const speed = (landing-x)/time;
    const bounce = .23*(vy+gravity*time);
    function position(t) {
      if (t <= time) return [x+speed*t, y+vy*t+gravity*t*t/2];
      const b = Math.min(t-time,2*bounce/gravity);
      return [landing+.22*speed*b, floor-bounce*b+gravity*b*b/2];
    }
    return { position, time, landing };
  }

  function cork(api,challenge) {
    const ball = part(api,'ball','pelota'), shadow = part(api,'shade');
    const target = part(api,'target'), glove = part(api,'glove');
    let origin=[.16,.81], drag, shot, reception, round=0;
    const side = () => (round + challenge.opening + Number(!!api.dusk)) % 2 ? 1 : -1;
    const short = () => api.dusk ? Math.floor((round+challenge.opening)/2)%2===0 :
      (challenge.level>=2 || challenge.opening>0) && (round+challenge.opening)%3===2;
    const untimed = () => api.simple || api.reduced;
    const line = () => api.anchors?.mouth || [.5,.55];
    function ready() {
      api.phase(short() ? 'Pase corto' : 'Pase cruzado');
      api.hint((api.simple ? 'Pasa por la ' : 'Arrastra al hombro de la ')+sideName(side())+
        '. Recibe '+(short() ? 'en ese lado.' : 'al otro lado.'));
      api.meter(0,'Orientación');
    }
    function aim(at) {
      const offset = at[0]-line()[0];
      return Math.abs(offset) < .045 ? 0 : Math.sign(offset);
    }
    function begin(at,t) {
      if (api.simple) return;
      if (shot) {
        if (shot.path) reception = at;
      } else if (dist(at,origin)<.18) {
        drag={at:origin,t};
      } else api.hint('Arrastra la pelota hacia un hombro del toro.');
    }
    function move(at) {
      if (reception) reception = at;
      if (drag) {
        drag.at = at;
        api.meter(clip((origin[1]-at[1])/.28),'Impulso');
      }
    }
    function throwBall(at,power,angle,t) {
      const deflection = angle || Math.sign(.5-origin[0]);
      shot = { at, power, angle, t, direction:short() ? deflection : -deflection,
        approach:.39-.17*power, side:side() };
      drag = null;
      api.phase('Contacto');
      api.hint('Observa el giro de la cabeza.');
      api.sound('step',290,at[0]*2-1);
      api.refresh();
    }
    function end(at,t) {
      if (shot && reception) {
        const path=shot.path, width=challenge.misses || !challenge.level ? .17 : .125;
        reception = null;
        if (at[1] > .62 && Math.abs(at[0]-path.landing)<width) {
          shot.caught = true;
          api.hint('Recepción controlada.');
          if (shot.landed) settle();
        } else api.hint('Recibe sobre la hierba, bajo la pelota.');
      } else if (drag) {
        const height=origin[1]-at[1];
        if (height < .09 || Math.abs(at[0]-line()[0])>.34) {
          cancel();
          api.hint('Apunta más alto, hacia el hombro de la '+sideName(side())+'.');
          return;
        }
        const strength = clip(.8*height + .25*height/Math.max(.09,t-drag.t));
        throwBall([at[0],Math.max(.09,at[1]-.06)],strength,aim(at),t);
      }
    }
    function cancel() {
      if (drag) ready();
      drag = reception = null;
    }
    function settle() {
      const caught = shot.caught, placed = shot.angle===shot.side;
      origin=[shot.path.landing,floor];
      if (caught) api.pulse('medium');
      shot = reception = null;
      round++;
      if (challenge.settle(caught && placed)) {
        ready();
        if (!caught || !placed) {
          api.hint((!caught ? 'Se escapó el bote. ' : 'Cambia el ángulo. ')+
            'Pasa por la '+sideName(side())+' y recibe '+(short()?'ahí mismo.':'al otro lado.'));
        }
      }
    }
    function contact(s) {
      const m = line();
      const p=[clip(m[0]+s.angle*.048,.38,.62),clip(m[1],.4,.72)];
      s.path=returnPath(p,s.direction,s.power,short());
      api.phase('Recepción');
      api.hint(api.simple ? 'Elige el lado de la caída.' : api.reduced ?
        'Toca la franja de hierba para controlar el pase.' : 'Toca la franja de hierba antes del segundo bote.');
      api.sound('tap',240,2*p[0]-1);
      api.pulse('light');
      api.refresh();
    }
    function frame(dt,t) {
      let at = drag ? [drag.at[0],Math.max(.09,drag.at[1]-.06)] : origin;
      let turn = 0, f = 0, angle=side(), power=0;
      let mark = [line()[0]+.16*side(),line()[1]+.075];
      if (shot) {
        const s=shot, elapsed=t-s.t;
        power=s.power;
        angle=s.angle;
        f=clip(elapsed/.94);
        if (elapsed < s.approach) {
          const u=elapsed/s.approach;
          const m=line();
          at=mix(s.at,[m[0]+s.angle*.048,m[1]],u);
          at[1]-=.22*u*(1-u);
          turn=110*u;
          if (api.reduced) at=s.at;
        } else {
          if (!s.path) contact(s);
          const path=s.path, age=elapsed-s.approach;
          const u=clip(age/path.time);
          angle=s.direction;
          at=path.position(age);
          mark=[path.landing,.91];
          turn=110+u*270*s.direction;
          if (api.reduced) at=[path.landing,floor];
          api.meter(u,s.caught ? 'Recibido' : 'Devolución');
          if (u===1 && !s.landed) {
            s.landed=true;
            api.sound('tap',156,2*path.landing-1);
          }
          const freePass = api.reduced && !api.simple && !round;
          if (s.landed && (s.caught || s.chosen || ((!untimed() || freePass) && age > path.time+.33))) {
            settle();
            at=origin;
          }
        }
      }
      const sending = !shot?.path;
      const state='duet-target'+(sending ? ' shoulder' : shot.caught ? ' caught' : '');
      if (target.className!==state) target.className=state;
      place(target,mark);
      glove.hidden=!reception;
      if (reception) place(glove,[reception[0],.89]);
      place(shadow,[at[0],floor+.056],0,clip(at[1],.33,1));
      place(ball,at,api.reduced ? 0 : turn,1-.28*clip((floor-at[1])/.45));
      return {...eye(at), turn:angle*.59, lean:angle*.75, vigor:.22*power, progress:f, play:f};
    }
    function options() {
      if (!api.simple) return [];
      const controls=[-1,1].map(dir=>{
        const label=dir===-1?'Izquierda':'Derecha';
        return [label,()=>{
          if (shot) {
            if (!shot.path || shot.chosen) return;
            shot.chosen=true;
            shot.caught=dir===shot.direction;
            if (shot.landed) settle();
            else api.hint('Has elegido la '+sideName(dir)+'.');
          } else throwBall(origin,.6,dir,api.t);
        },!!shot && (!shot.path || !!shot.chosen)];
      });
      if (shot) controls.push(['Soltar',()=>{
        if (!shot?.path || shot.chosen) return;
        shot.chosen=true;
        if (shot.landed) settle();
        else api.hint('Deja que ruede hasta la hierba.');
      },!shot.path || !!shot.chosen]);
      return controls;
    }
    function onSimple() {
      if (!shot) ready();
      else if (shot.path) api.hint(untimed() ? 'Elige el lado de la caída.' : 'Recibe en la franja de hierba.');
    }
    ready();
    return {begin,move,end,cancel,frame,options,onSimple,busy:()=>!!shot};
  }

  // El búho adopta el motivo del jugador y modifica su final. La respuesta
  // puede ir a otro tempo. Se compara la proporción entre pausas, en segundos.
  function duet(api,challenge) {
    const names=['Grave','Media','Aguda'], pitch=api.dusk ? [294,349,440] : [330,415,494];
    const reeds=names.map((name,i)=>{
      const el=part(api,'reed');
      el.textContent=String(i+1);
      place(el,[.2+i*.3,.83]);
      el.style.setProperty('--tone',i);
      return el;
    });
    const score=part(api,'score');
    const glyphs=Array.from({length:5},()=>{
      const note=document.createElement('span');
      score.append(note);
      return note;
    });
    let phrase=null, voice, response=[], lit, round=0;
    const freeTime=()=>api.simple || api.reduced;
    function phraseText() {
      return phrase.map(n=>n.key+1).join(' · ');
    }
    function ready() {
      api.phase(phrase ? 'Tu respuesta' : 'Frase libre');
      api.meter(0,phrase ? 'Eco' : 'Motivo');
      if (!phrase) api.hint('Toca dos notas. El búho completará la frase.');
      else if (api.simple) api.hint('Repite sin prisa. '+phrase.map(n=>names[n.key]).join(' · '));
      else api.hint('Repite '+phraseText()+'. '+(freeTime() ? 'A tu ritmo.' : 'Deja más tiempo en los espacios largos.'));
    }
    function display(notes) {
      score.hidden=!notes;
      glyphs.forEach((g,i)=>{
        const n=notes?.[i];
        g.hidden=!n;
        if (!n) return;
        g.className='';
        g.textContent=String(n.key+1);
        g.style.marginLeft=(i ? Math.max(3,n.gap*60-19) : 0)+'px';
        g.style.transform='translateY('+((1-n.key)*5)+'px)';
      });
    }
    function ring(key,t,singing) {
      if (lit) reeds[lit.key].classList.remove('lit');
      lit={key,t,singing};
      reeds[key].classList.add('lit');
      api.sound('tap',pitch[key],(key-1)*.66);
      if (!singing) api.pulse('light');
    }
    function rhythm(notes) {
      if (freeTime()) return true;
      const duration=arr=>arr.reduce((s,n)=>s+n.gap,0);
      const tempo=duration(notes)/duration(phrase);
      if (tempo <= 0) return false;
      const tolerance = challenge.misses ? .60 : .46;
      return notes.slice(1).every((n,i)=>Math.abs(n.gap/tempo-phrase[i+1].gap)<tolerance*phrase[i+1].gap);
    }
    function answer(notes,t,outcome) {
      voice={t,notes,played:0,next:t+.28,outcome};
      response=[];
      display(notes);
      api.phase('Canto del búho');
      api.hint('Escucha el ritmo y sigue los intervalos.');
      api.refresh();
    }
    function variation(notes) {
      const first=notes[0].key, second=notes[1].key;
      const next = second===first ? (first+1)%3 : 3-first-second;
      const beat = api.dusk ? .45 : .34;
      if (!phrase) {
        const input = clip(notes[1].gap,beat,2*beat);
        return [{key:first,gap:0},{key:second,gap:input},{key:next,gap:input>beat*1.5 ? beat : 2*beat}];
      }
      const size=Math.min(5,3+Math.floor((challenge.level+1)/2));
      return Array.from({length:size},(_,i)=>({
        key:(notes[i%notes.length].key+round+1+i%2)%3,
        gap:i===0 ? 0 : (round+i)%2 ? beat : beat*2
      }));
    }
    function hit(key,t) {
      if (voice) return;
      const gap=response.length ? t-response[response.length-1].t : 0;
      response.push({key,t,gap});
      ring(key,t,false);
      const n=response.length, size=phrase?.length || 2;
      if (phrase) glyphs[n-1].className=phrase[n-1].key===key ? 'played' : 'other';
      api.meter(n/size,n+' de '+size+' notas');
      if (n<size) return;
      const tune=phrase && response.every((note,i)=>note.key===phrase[i].key);
      const match=tune && rhythm(response);
      const next=phrase && !match ? phrase : variation(response);
      answer(next,t,!phrase ? 'start' : !tune ? 'pitch' : !match ? 'pace' : 'matched');
    }
    function end(at,t) {
      if (voice) return;
      if (at[1]<.69) return api.hint('Toca las lengüetas de la parte inferior.');
      hit(clip(Math.floor(at[0]*3),0,2),t);
    }
    function frame(dt,t) {
      if (voice && t>=voice.next) {
        const v=voice;
        if (v.played < v.notes.length) {
          const i=v.played++;
          ring(v.notes[i].key,t,true);
          glyphs[i].className='played';
          v.next+=v.notes[i+1]?.gap || .4;
          api.meter(v.played/v.notes.length,'Canto');
        } else {
          voice=null;
          const previous=!!phrase;
          phrase=v.notes;
          if (!previous || v.outcome==='matched') round++;
          if (v.outcome==='call' || challenge.settle(v.outcome==='matched',previous)) {
            display(phrase);
            ready();
            if (v.outcome==='pitch') api.hint('Ha repetido el motivo. Sigue '+phraseText()+'.');
            if (v.outcome==='pace') api.hint('Notas correctas. Alarga la pausa del espacio mayor.');
            api.refresh();
          }
        }
      }
      const age = lit ? t-lit.t : 1;
      if (lit && age>.23) {
        reeds[lit.key].classList.remove('lit');
        lit=null;
      }
      const key=lit?.key ?? voice?.notes[voice.played]?.key ?? 1;
      const note=lit?.singing ? Math.sin(Math.PI*age/.23) : 0;
      return { x:(key-1)*.61, y:lit ? .52-.24*note : .19,
        tilt:(key-1)*.52, turn:(key-1)*.45, note, joy:note*.74 };
    }
    function options() {
      if (api.simple) return names.map((name,i)=>[(i+1)+' · '+name,()=>hit(i,api.t),!!voice]);
      return phrase ? [['Oír de nuevo',()=>answer(phrase,api.t,'call'),!!voice]] : [];
    }
    if (challenge.level) {
      const keys=api.dusk ? [2,0,1] : [0,2,1];
      const beat=api.dusk ? .47 : .38;
      const gaps=challenge.opening%2 ? [0,2*beat,beat] : [0,beat,2*beat];
      answer(keys.map((key,i)=>({key:(key+challenge.opening)%3,gap:gaps[i]})),api.t,'call');
    } else {
      display(null);
      ready();
    }
    function onSimple() {
      if (!voice) {
        response=[];
        display(phrase);
        ready();
      }
    }
    return {end,frame,options,onSimple,busy:()=>!!voice};
  }

  IB.carePlay = api => {
    api.title({lince:'Acecho y quiebro',toro:'Pase de hombro',buho:'Contracanto'}[api.species]);
    const learned=api.c.cuaderno?.includes('duo');
    const visit=Number.isInteger(api.c.apertura)?api.c.apertura:0;
    // Los encargos desplazan el inicio de la secuencia sin anular la
    // alternancia entre lados si se elige una ruta distinta en cada visita.
    const route=[2,4,8][api.c.encargos?.ultimo] || 0;
    const challenge = {
      level:learned ? 1 : 0,
      opening:learned ? Math.abs(visit+route)%12 : 0,
      misses:0,
      settle(skill, attempted=true) {
        const result=api.commit(skill ? {technique:'duo'} : {});
        if (!result.ok) return false;
        if (skill) {
          this.level=Math.max(2,this.level+1);
          this.misses=0;
          api.pulse('success');
        } else {
          if (attempted) this.misses++;
          if (!this.level) this.level=1;
        }
        api.refresh();
        return true;
      }
    };
    return ({lince:lure,toro:cork,buho:duet})[api.species](api,challenge);
  };
})();
