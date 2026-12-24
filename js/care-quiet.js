// Pulso salvaje. La mano mueve el juego, no hay una secuencia que copiar.
// Cada encuentro tiene su propia anticipación y un posible amago de cabeza.
(() => {
  const clamp=x=>Math.max(0,Math.min(x,1));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const style={
    lince:{t:1,attack:'Te atrapó con la pata.',signal:'Encoge las patas'},
    buho:{t:1.04,attack:'Te rozó con el ala.',signal:'Abre las alas'},
    toro:{t:1.14,attack:'Te alcanzó con el hocico.',signal:'Baja la cabeza'}
  };
  function rhythm(c,challenge,round) {
    const {seed,level,variant}=challenge;
    let n=(seed+Math.imul(round+1,0x9e3779b9))>>>0;
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    n=(n^(n>>>16))>>>0;
    const tempo=style[c.especie].t*(c.caracter==='inquieto' ? .93 : c.caracter==='afectuoso'?1.09:1);
    return {
      alert:tempo*(1.9+(n%97)/82+.3*round),
      window:tempo*(.86-.125*level-.042*round),
      fake:round===0 && level===0?0:.32+((n>>>12)%33)/100,
      target:6+(variant+round+(n>>>20))%4
    };
  }
  IB.careTrust=api=>{
    const {c,challenge,species}=api;
    const animal=style[species];
    const scores=[];
    let hand,manual,plan,attempt=0,spare=!!challenge.bonus;
    let spring=-5,last=-5,failed=false,done=false,catches=0,previous='',from='head';
    let lastStroke=-5,force=0,feedback='';
    let favoriteSeen=false;
    const zone=api.pref.zone;
    const quick=()=>api.simple;
    const dot=p=>p.map(x=>Math.round(x*400)).join(' ');
    const user=()=>quick()?manual:hand;
    api.layer.innerHTML=`<div class="touch-history"></div>
      <svg class="touch-strokes" viewBox="0 0 400 400">
        <defs><linearGradient id="warm-hand" x2="1" y2="1">
          <stop stop-color="#fff5c3"/><stop offset="1" stop-color="#e49948"/>
        </linearGradient></defs>
        <path class="palm-trail" fill="none" stroke="url(#warm-hand)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <g class="palm-light" opacity="0" fill="none" stroke="#fff4c4">
          <circle r="19" stroke-width="1.5"/><circle r="24" stroke-dasharray="2 7" stroke-width="2"/>
        </g>
      </svg>`;
    const history=api.layer.querySelector('.touch-history');
    const ink=api.layer.querySelector('.palm-trail'),trail=api.layer.querySelector('.palm-light');
    function record(){
      history.innerHTML=[0,1,2].map((k)=>'<span class="'+(k===scores.length?'current':'')+'">'+
        (scores[k]===undefined?'—':scores[k])+'</span>').join('');
    }
    function motion(at) {
      // La proyección de la mejilla contraria se refleja con respecto al hocico.
      const a=api.anchors;
      const left=[2*a.mouth[0]-a.cheek[0],a.cheek[1]];
      const locations=[['head',a.head],['cheek',a.cheek],['cheek',left],['body',a.body]];
      let best=.196,part;
      for(const [k,p] of locations){
        const d=dist(at,p);
        if(d<best){best=d;part=k;}
      }
      return part;
    }
    function intro(){
      api.phase('Pulso · '+(scores.length+1)+' / 3');
      api.meter(0,spare?'Un intento extra':'En espera');
      api.title('Pulso salvaje');
      const explain=quick()?'Cinco gestos. Roce suma 1 y masaje 2. Retírate al tensarse o te pillará.':
        'Acaricia sin parar. Suelta cuando tense el cuerpo, antes del salto. Un giro de cabeza puede ser un amago.';
      api.hint(previous || explain);
      feedback='';
    }
    function reset(){
      hand=manual=null;
      plan=rhythm(c,challenge,attempt++);
      record();
      intro();
      api.refresh();
    }
    function tension(m){
      if(!m) return 0;
      if(quick()) return m.heat>=plan.target?1:m.heat===plan.target-1 ? .34 : 0;
      return clamp((m.heat-plan.alert)/.16);
    }
    function points(m) {
      if(m.caught) return 20;
      if(quick()) return Math.round(100*m.heat/plan.target);
      const q=m.heat/plan.alert;
      // Retirarse antes del amago conserva una parte. El tramo arriesgado
      // empieza con la compresión y termina cuando el animal despega.
      const aim=q<1?75*q:85+15*clamp((m.heat-plan.alert)/(plan.window*.48));
      return Math.round(aim*(.74+.26*clamp(m.travel/.49)));
    }
    function leap(m,t){
      m.caught=true;
      spring=t;
      failed=true;
      api.pulse('medium');
      api.sound('tap',184);
    }
    function bank(m,t){
      const score=points(m);
      favoriteSeen ||= m.favorite;
      failed=!!m.caught;
      if(!failed){
        spring=m.heat>=(quick()?plan.target:plan.alert)?t-0.03:-5;
        api.sound('settle',score>80?523:349);
        api.pulse('light');
      }
      last=t;
      from=m.part;
      if(m.caught && spare){
        spare=false;
        previous='El manto suave te da otra oportunidad. '+animal.signal+' justo antes de saltar.';
      }else {
        if(m.caught) catches++;
        scores.push(score);
        previous=m.caught?animal.attack+' Retira la mano en cuanto se prepare.':
          score>=85?'Por muy poco. La siguiente vez puede amagar antes del salto.':
          'Te retiraste pronto. '+animal.signal+' antes de saltar.';
      }
      if(quick()) previous+=' Quedan cinco gestos.';
      hand=manual=null;
      if(scores.length<3) return reset();
      done=true;
      record();
      const average=Math.round(scores.reduce((a,b)=>a+b)/3);
      api.commit({points:average,zone:favoriteSeen?zone:from,technique:average>=80?'pulso':undefined,
        tip:average>=80?'Leíste bien su postura. '+(favoriteSeen?'Buscó tu mano en '+api.pref.zoneName+'.':'Volvió a acercarse a ti.'):
          catches?'Te alcanzó. '+animal.signal+' antes de saltar. Suelta mientras se prepara.':
          'Si solo mueve la cabeza, sigue acariciando. Espera al cambio de postura.'});
    }
    function begin(at,t){
      if(quick() || done || t-last<.25) return;
      const part=motion(at);
      if(!part) {
        api.hint('Apoya la mano en la cabeza o el pecho y acaricia con pasadas continuas.');
        return;
      }
      hand={part,favorite:part===zone,at,heat:0,travel:0,pending:0,trace:[at],still:0};
      previous='';
      feedback='';
    }
    function move(at){
      if(!hand || hand.caught || at.some(v=>v<0 || v>1)) return;
      const part=motion(at), d=dist(at,hand.at);
      if(part && motion(hand.at) && d<.24){
        hand.travel+=d;
        hand.pending=Math.min(.09,hand.pending+d);
        hand.part=part;
        hand.favorite ||= part===zone;
      }
      hand.at=at;
      if(dist(at,hand.trace.at(-1))>.007){
        hand.trace.push(at);
        if(hand.trace.length>12) hand.trace.shift();
      }
    }
    function end(at,t){
      if(!hand) return;
      move(at);
      if(hand.heat<.34 || hand.travel<.065){
        hand=null;
        intro();
        api.hint('Prueba una caricia más larga. Mueve la mano sobre la cara o el pecho.');
        return;
      }
      bank(hand,t);
    }
    function cancel(){
      hand=null;
      if(!manual&&!done) intro();
    }
    function advance(n){
      if(!quick()||done) return;
      if(!manual) {
        manual={heat:0,steps:0};
        previous='';
        feedback='';
      }
      if(manual.steps>=5) return;
      manual.heat+=n;
      manual.steps++;
      manual.part=n===1?zone:zone==='body'?'head':'body';
      manual.favorite ||= manual.part===zone;
      lastStroke=api.t;
      api.sound('brush',n===1?294:370);
      if(manual.heat>plan.target){
        leap(manual,api.t);
        bank(manual,api.t);
      }else {
        read(manual);
        api.refresh();
      }
    }
    function options(){
      if(done||!quick()) return [];
      const spent=manual?.steps>=5;
      return [['Roce +1',()=>advance(1),spent],['Masaje +2',()=>advance(2),spent],
        ['Retirar',()=>{if(manual)bank(manual,api.t);},!manual]];
    }
    function read(m) {
      const touch=quick();
      const q=touch?m.heat/plan.target:m.heat/plan.alert;
      const held=touch?m.heat>=plan.target:m.heat>=plan.alert;
      const feint=!touch && plan.fake && q>plan.fake && q<plan.fake+.17;
      const state=m.caught?'caught':held?'poised':touch&&m.heat===plan.target-1?'eyes':
        touch&&manual.steps===5?'spent':feint?'feint':!touch&&m.still>.6?'still':'relax';
      if(feedback!==state) {
        feedback=state;
        const cue={
          caught:[animal.attack,'Levanta la mano para seguir.'],
          poised:[animal.signal,touch?'Está a punto de saltar. Otra caricia puede costarte el pulso.':'La postura ha cambiado.'],
          eyes:['Fija la mirada','Va a tensarse. Un masaje puede ser demasiado.'],
          spent:['Último gesto','Retira la mano para conservar esta ronda.'],
          feint:['Gira la cabeza','¿Va a saltar o está siguiendo tu mano?'],
          still:['Espera tu mano','Desliza sobre la frente, la mejilla o el pecho para seguir.'],
          relax:['Se deja querer',touch?'A mayor confianza, más puntos. Observa si cambia la mirada.':'Si retiras pronto la mano, conservas parte de los puntos.']
        }[state];
        api.title(cue[0]);
        api.hint(cue[1]);
      }
      if(touch){
        api.phase('Pulso '+(scores.length+1)+' · '+manual.steps+'/5');
        api.meter(manual.steps/5,'Contacto '+m.heat);
      }else api.meter(points(m)/100,m.caught?'Te pilló':points(m)+' puntos');
    }
    function live(dt,t){
      const m=hand;
      if(!m || m.caught) return;
      const speed=dt?Math.min(1,m.pending/(.32*dt)):0;
      m.pending=Math.max(0,m.pending-dt*.72);
      if(speed>.08) m.still=0;
      else m.still+=dt;
      // Una mano quieta deja de estimularlo. Una vez que se agazapa
      // sigue su propio impulso, aunque se detenga el dedo.
      const before=m.heat;
      m.heat+=dt*(before>=plan.alert?1:speed*(m.part===zone?1.2:1));
      if(before<plan.alert && m.heat>=plan.alert) {
        api.sound('brush',225);
        api.pulse('light');
      }
      if(m.heat>=plan.alert+plan.window) leap(m,t);
    }
    function frame(dt,t){
      live(dt,t);
      const m=user();
      if(m) read(m);
      const h=hand&&!hand.caught?hand:null;
      if(h){
        trail.setAttribute('transform','translate('+dot(h.at)+')');
        ink.setAttribute('d',h.trace.length>1?'M'+h.trace.map(dot).join('L'):'');
      }
      trail.setAttribute('opacity',h?'1':'0');
      if(!h) ink.setAttribute('d','');
      const age=t-spring, jumping=age>=0 && age<.82;
      const part=m?.part || from;
      const pos=h?h.at:api.anchors[part];
      const tense=m&&!m.caught?tension(m):0;
      const fake=feedback==='feint' || feedback==='eyes';
      const target=m&&!m.caught?(quick() ? .4+.56*clamp(1-(t-lastStroke)*1.8):.84):0;
      force+=(target-force)*(api.reduced?1:1-Math.exp(-dt*12));
      const x=m?clamp(pos[0])*2-1:0;
      return {x:x*1.7,y:m?(pos[1]-.5)*2:0,turn:fake ? .9 : x*.84,zone:part,
        lean:x*.8,tilt:fake?-.68:x,pet:force*(1-tense),poise:tense,stalk:tense,
        relief:(1-tense)*force*.64,joy:failed?0:Math.max(force*.72,clamp(1-(t-last))),
        play:jumping ? .17+.83*age/.82:0,vigor:.72,breath:Math.sin(t*2.7),warm:.15};
    }
    function onSimple(){
      manual=hand=null;
      previous='';
      intro();api.refresh();
    }
    reset();
    return {options,frame,begin,move,end,cancel,onSimple};
  };
})();
