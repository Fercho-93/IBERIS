// Dos encuentros sin contrarreloj. El compañero propone una frase con
// el cuerpo y el jugador responde. Al anochecer comparten el cielo.
(() => {
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const mod=(a,n=8)=>(a%n+n)%n;
  const dirs=['Izquierda','Abajo','Derecha'];
  const arrows=['←','↓','→'];
  const parts={head:'frente',body:'pecho',cheek:'mejilla'};
  const pace={lince:.69,buho:.81,toro:.93};
  const cues={head:'Baja la cabeza',body:'Adelanta el pecho',cheek:'Ofrece la mejilla'};
  IB.careTrust=api=>{
    const {variant,level,seed}=api.challenge;
    const favorite=api.pref.zone;
    const rest=Object.keys(parts).filter(k=>k!==favorite);
    if(variant%2) rest.reverse();
    const zones=[favorite,...rest];
    const beat=pace[api.species];
    let acceptedCount=0;
    let round=0, step=0, seq=[], zone, since, played, ready, hold, done, guide=false, missed=0;
    let last=-10, echo=1, penalty=0;
    api.layer.innerHTML=`<div class="trust-score"></div>
      <svg class="trust-ink" viewBox="0 0 400 400">
        <g><circle r="26" fill="#192d2770" stroke="#fff4c4" stroke-width="2"/>
          <circle r="7" stroke="#443c25" fill="#ffda91" stroke-width="2"/></g>
        <path stroke="#fff5ce" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    const staff=api.layer.querySelector('.trust-score'), dot=api.layer.querySelector('g'), ink=api.layer.querySelector('path');
    const anchor=()=>api.anchors[zone];
    const repeat=()=>{since=api.t;played=-1;announce();};
    function compose() {
      zone=zones[round];
      step=0;
      const start=(variant+round+level)%3;
      seq=[start];
      for(let j=1;j<round+2+(level===2?1:0);j++){
        // Cambiar de dirección en cada acento permite ligar una frase
        // entera sin levantar el dedo ni contar eventos del navegador.
        seq.push((seq[j-1]+1+((seed>>>(4*round+j))&1))%3);
      }
      staff.innerHTML=seq.map(()=>'<i></i>').join('');
      api.phase('Contacto · '+(round+1)+'/3');
      repeat();
      ready=false;
      if(api.simple || api.reduced) listen();
      else api.refresh();
    }
    function announce(){
      api.title('A dos voces');
      api.hint(cues[zone]+'. Mira sus movimientos y contesta con caricias en ese orden.');
    }
    function describe(note=''){
      if(!ready) return;
      const help=guide||api.reduced||missed>1;
      api.title('Tu turno · '+parts[zone]);
      const tail=seq.slice(step).map(i=>dirs[i].toLowerCase()).join(', ');
      const prompt='Desliza desde el círculo. Puedes levantar el dedo entre caricias.';
      const lead=api.simple?'Elige en orden. ':'Desde el círculo, desliza en orden. ';
      api.hint(note+((help||api.simple)?lead+tail[0].toUpperCase()+tail.slice(1)+'.':prompt));
    }
    function respond(d,t) {
      if(!ready||done) return;
      if(d!==seq[step]) {
        missed++;
        hold=null;
        if(!api.challenge.bonus || missed>1) penalty+=5;
        api.sound('tap',176);
        describe('Se aparta un poco. Prueba '+dirs[seq[step]].toLowerCase()+'. ');
        return;
      }
      last=t;
      echo=d;
      api.sound('brush', [294,370,440][d],(d-1)*.5);
      api.pulse('light');
      acceptedCount++;
      step++;
      if(step===seq.length){
        hold=null;
        if(++round===3){
          done=true;
          dot.style.display=staff.style.display='none';
          ink.setAttribute('d','');
          api.sound('settle',494);
          api.commit({points:Math.max(40,100-penalty),zone:favorite,
            technique:penalty<=20?'pulso':undefined,
            tip:!missed?'Reconociste los tres gestos. Cerró los ojos al sentir tu mano.':
              'Se relaja al sentir tu mano en '+api.pref.zoneName+'. Puedes volver a observar el gesto en cada pausa.'});
        }else compose();
      }else {
        describe();
        paint(false,-1);
      }
    }
    function begin(at){
      if(!ready || done || api.simple) return;
      if(dist(at,anchor())>.165) {
        describe('Empieza sobre el círculo. ');
        return;
      }
      hold={origin:at,trail:[at],dir:-1,answers:[]};
    }
    function move(at,t) {
      if(!hold || at.some(v=>v<0 || v>1)) return;
      const {origin,trail}=hold;
      if(dist(at,trail[trail.length-1])>.008) {
        if(trail.length>=28) trail.shift();
        trail.push(at);
      }
      const dx=at[0]-origin[0],dy=at[1]-origin[1];
      if(Math.hypot(dx,dy)<.069) return;
      const d=Math.abs(dx)>=Math.abs(dy)?(dx<0?0:2):dy>0?1:-1;
      if(d<0) return;
      const different=hold.dir!==d;
      hold.origin=at;
      hold.dir=d;
      // Los acentos dibujados siguen siendo provisionales hasta soltar.
      if(different && hold.answers.length+step<seq.length) hold.answers.push(d);
    }
    function end(at,t){
      if(!hold) return;
      move(at,t);
      const {answers}=hold;
      hold=null;
      if(!answers.length) describe('Alarga un poco la caricia. ');
      for(const d of answers){
        const correct=d===seq[step];
        respond(d,t);
        if(!correct) break;
      }
    }
    function options(){
      if(done) return [];
      if(!ready) return [['Ver la frase',()=>{guide=true;listen();}]];
      const again=['Observar',()=>{ready=false;repeat();api.refresh();}];
      if(api.simple) return dirs.map((d,i)=>[d,()=>respond(i,api.t)]);
      return [again,[guide?'De memoria':'Ver la frase',()=>{guide=!guide;describe();api.refresh();}]];
    }
    function listen(){
      ready=true;
      describe();
      paint(false,-1);
      api.refresh();
    }
    function paint(showing,index){
      const current=step+(hold?.answers.length||0);
      for(let i=0;i<seq.length;i++){
        const el=staff.children[i], active=showing && i===index, accepted=i<current;
        const show=active||accepted||guide||api.simple||api.reduced||missed>1||(!ready&&i<=index);
        const glyph=show?arrows[seq[i]]:'·';
        if(el.textContent!==glyph) el.textContent=glyph;
        el.classList.toggle('answer',accepted);
        el.classList.toggle('now',active || ready && i===current);
      }
    }
    function frame(dt,t){
      const offset=(t-since)/beat-.3;
      const index=Math.floor(offset);
      if(!done && !ready && (index>=seq.length || api.reduced || api.simple)) listen();
      const showing=!ready && index>=0 && !done;
      if(showing && index!==played) {
        played=index;
        api.sound('tap',[294,370,440][seq[index]],(seq[index]-1)*.5);
      }
      const progress=acceptedCount/(9+(level===2?3:0));
      const [x,y]=anchor();
      if(!done){
        api.meter(progress,ready?step+' de '+seq.length:'Observa');
        paint(showing,index);
        dot.setAttribute('transform','translate('+400*x+' '+400*y+')');
        dot.style.opacity=ready?'1':'.47';
        ink.setAttribute('d',hold?'M'+hold.trail.map(q=>q.map(v=>Math.round(v*400)).join(' ')).join('L'):'');
      }
      const ease=clamp(1-(t-last)/.7);
      const pulse=showing?Math.sin(Math.PI*(offset-index)):ease;
      const d=showing?seq[index]:echo;
      const dx=(d-1)*pulse,dy=d===1?pulse:0;
      return {x:dx,y:dy,turn:dx*.95,lean:dx*.8,tilt:dx,zone,
        breath:Math.sin(t*2.35),pet:hold ? .88 : showing ? dy*.8 : done ? .96 : ease*.84,
        joy:progress,progress:1-ease,warm:.16+progress*.27};
    }
    compose();
    return {frame,options,begin,move,end,cancel:()=>{hold=null;},onSimple(){guide=api.simple;listen();}};
  };

  // Cada rueda gira en octavos. En el segundo cielo, la rueda siguiente
  // acompaña un paso. Un giro exterior nunca deshace una rueda mayor.
  const rings=['Exterior','Media','Interior'];
  const radii=[117,81,45];
  const polar=(i,p)=>{
    const a=p*Math.PI/4;
    return [200+radii[i]*Math.sin(a),134-radii[i]*Math.cos(a)];
  };
  const arc=(a,b)=>mod(a-b+4)-4;
  const star='<path d="M0-15L4-4L13 0L4 4L0 15L-4 4L-13 0L-4-4Z" fill="#ffdd8e" stroke="#674620"/>';
  IB.careShelter=api=>{
    const {seed,level,variant}=api.challenge;
    let chapter=0,target,pos,selected,count,penalty=0,par,history,drag,done=false,light=.36;
    const finished=()=>target.every((x,i)=>x===pos[i]);
    const progress=()=>pos.filter((v,i)=>v===target[i]).length/count;
    const nearest=()=>pos.findIndex((v,i)=>v!==target[i]);
    const path=(p)=>p.map((v,i)=>polar(i,v).join(',')).join(' ');
    const link=()=>chapter===0?0:level===2?-1:1;
    const host=api.layer;
    const angle=at=>Math.atan2(at[0]-.5,.335-at[1])*4/Math.PI;
    let links, glow, svg, nodes;
    function build(){
      count=chapter===0 && level===0?2:3;
      selected=0;
      history=[];
      pos=[];target=[];
      par=0;
      let carry=0;
      for(let i=0;i<count;i++){
        const key=(seed>>>(4*i+8*chapter))%16;
        const calm=api.challenge.bonus && chapter===0 && i===count-1;
        const turns=calm?0:(key%2?1:-1)*(1+mod(key+variant+i,level+2));
        target.push(mod(variant+key+chapter*3+i*3));
        pos.push(mod(target[i]-turns-carry));
        par+=Math.abs(turns);
        carry=link()*turns;
      }
      host.innerHTML=`<svg class="firmament" viewBox="0 0 400 400">
        <defs><radialGradient id="lunar-halo"><stop stop-color="#7f9bc1" stop-opacity=".7"/><stop offset="1" stop-color="#192747" stop-opacity="0"/></radialGradient></defs>
        ${Array.from({length:34},(_,i)=>'<circle cx="'+mod(17+i*53+seed,390)+'" cy="'+mod(i*129+seed,271)+'" r="'+(i%3*.55+.6)+'" fill="#fff5c3" opacity=".8"/>').join('')}
        <circle cx="200" cy="134" r="132" fill="#102045" opacity=".82"/>
        <circle cx="200" cy="134" r="132" fill="url(#lunar-halo)" stroke="#d8c596"/>
        <path d="M207 118a17 17 0 1 0 10 24a17 17 0 0 1-10-24" fill="#ffe5ab"/>
        <polyline points="${path(target)} 200,134" stroke="#dee8fc" stroke-width="2" fill="none" stroke-dasharray="3 5"/>
        <polyline class="sky-link" stroke="#ffdea2" stroke-width="2.5" fill="none"/>
        ${pos.map((v,i)=>`<g class="star-ring">
          <circle cx="200" cy="134" r="${radii[i]}" fill="none" stroke="#bdc8d8" stroke-opacity=".58"/>
          ${Array.from({length:8},(_,j)=>'<circle cx="'+polar(i,j)[0]+'" cy="'+polar(i,j)[1]+'" r="2" fill="#cfd8f0"/>').join('')}
          <circle cx="${polar(i,target[i])[0]}" cy="${polar(i,target[i])[1]}" r="14" class="sky-target" fill="#122843" stroke="#fff9de" stroke-width="3"/>
          <g class="sky-star"><circle r="19" fill="#e2bb72" opacity=".25"/>${star}</g>
        </g>`).join('')}
      </svg>`;
      svg=host.querySelector('.firmament');
      nodes=Array.from(svg.querySelectorAll('.star-ring'));
      links=svg.querySelector('.sky-link');
      glow=nodes.map(el=>el.querySelector('.sky-star'));
      update();
    }
    function draw(p=pos){
      nodes.forEach((g,i)=>{
        glow[i].setAttribute('transform','translate('+polar(i,p[i]).join(' ')+')');
        g.classList.toggle('selected',selected===i);
        g.classList.toggle('aligned',target[i]===p[i]);
      });
      links.setAttribute('points',path(p)+' 200,134');
    }
    function update(){
      draw();
      api.phase('Cielo '+(chapter+1)+' / 2');
      api.meter((chapter+progress())/2,Math.round(progress()*count)+' de '+count+' estrellas');
      const d=arc(target[selected],pos[selected]);
      api.title(finished()?(chapter?'La última luz':'Cielo despejado'):'Órbita '+rings[selected].toLowerCase());
      let rule=chapter?(link()===1?'Mueve también la siguiente órbita.':'La siguiente gira al revés.'):'Lleva cada estrella a su aro.';
      if(api.simple) rule+=' '+(d===0?'Ya encaja.':Math.abs(d)+(Math.abs(d)===1?' paso ':' pasos ')+(d>0?'a la derecha.':'a la izquierda.'));
      else rule+=' Gira desde fuera hacia dentro.';
      api.hint(finished()?(chapter?'Las estrellas están en su sitio. Deja que cierre los ojos.':
        'Ya distingue la constelación. Ahora las ruedas girarán por parejas.'):rule);
      api.refresh();
    }
    function rotate(base,i,turns){
      const p=base.slice();
      p[i]=mod(p[i]+turns);
      if(i+1<count) p[i+1]=mod(p[i+1]+turns*link());
      return p;
    }
    function turn(i,turns) {
      if(done || finished()) return;
      selected=i;
      if(turns){
        history.push({pos,i,cost:Math.abs(arc(turns,0))});
        pos=rotate(pos,i,turns);
        if(pos[i]===target[i]){
          api.sound('settle',[294,370,440][i]);
          api.pulse('light');
          if(!finished()) selected=nearest();
        }else api.sound('tap',240+i*55);
      }
      update();
    }
    function next(){
      if(done || !finished()) return;
      penalty+=Math.max(0,history.reduce((a,b)=>a+b.cost,0)-par);
      if(!chapter) {
        chapter++;
        build();
        return;
      }
      done=true;
      api.sound('settle',523);
      api.commit({points:Math.max(40,100-penalty*4),technique:penalty<5?'ocaso':undefined,
        tip:penalty?'Afina desde la rueda exterior para conservar las estrellas ya encajadas.':'Dos cielos en el mínimo de giros. Dormirá hasta que vuelva la luz.'});
    }
    function options(){
      if(done) return [];
      if(finished()) return [[chapter?'Dejar dormir':'Siguiente cielo',next]];
      return [['↶ Izq.',()=>turn(selected,-1)],[rings[selected],()=>turn((selected+1)%count,0)],
        ['Der. ↷',()=>turn(selected,1)],['Deshacer',()=>{
          const prev=history.pop();
          if(prev){pos=prev.pos;selected=prev.i;update();}
        },!history.length]];
    }
    function begin(at){
      if(finished()||done||api.simple) return;
      const r=dist(at,[.5,.335])*400;
      if(r<17||r>147) return;
      const i=clamp(Math.round((117-r)/36),0,count-1);
      drag={i,origin:angle(at)};
    }
    function move(at){
      if(!drag) return;
      const delta=arc(angle(at),drag.origin);
      draw(rotate(pos,drag.i,api.reduced?Math.round(delta):delta));
    }
    function end(at){
      if(!drag) return;
      const {i,origin}=drag;
      drag=null;
      turn(i,Math.round(arc(angle(at),origin)));
    }
    function cancel(){
      if(drag) draw();
      drag=null;
    }
    function frame(dt,t){
      const targetLight=done?1:.35+.27*chapter+.24*progress();
      light+=(targetLight-light)*(api.reduced?1:1-Math.exp(-dt*5));
      const [x,y]=polar(selected,pos[selected]);
      return {night:light,rest:clamp((light-.47)*1.9),warm:(1-light)*.6,
        breath:Math.sin(t*1.9),x:(x-200)/125,y:(y-230)/235,turn:(x-200)/230};
    }
    build();
    return {options,frame,begin,move,end,cancel,onSimple:update};
  };
})();
