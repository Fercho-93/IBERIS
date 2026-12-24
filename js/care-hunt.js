// Tras el zorro. Una sola espera, un carrete limitado y dos motivos. El visor
// recorta la propia escena del juego. No se usa la cámara del dispositivo.
(() => {
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
  const ease=n=>clamp(n)**2*(3-2*clamp(n));
  const verbs=['Olfatea','Camina','Vigila','Salta','Huye'];
  const skills={
    lince:['Acechar',0,'Acecha cuando olfatea'],
    buho:['Ulular',2,'Ulula mientras vigila'],
    toro:['Escarbar',1,'Escarba cuando camina']
  };
  const names=['Retrato','Salto'];
  const paths=new Map();
  function shape(g,color,path) {
    if(!paths.has(path)) paths.set(path,new Path2D(path));
    g.fillStyle=color;
    g.fill(paths.get(path));
  }
  function dot(g,color,x,y,w,h=w) {
    g.beginPath();
    g.ellipse(x,y,w,h,0,0,2*Math.PI);
    g.fillStyle=color;
    g.fill();
  }
  // Vista lateral. Los pies se recogen al saltar. En tierra el pecho
  // desciende al olfatear y las orejas anticipan el cambio de postura.
  function fox(g,s) {
    const {x,y,z,side,air,bow,walk,beat,ears,leap,twitch,alert}=s;
    const cream='#fff1c9', soot='#261f24', deep='#7b321c', rust='#b34b21', gold='#f68a34';
    g.save();
    g.translate(x,y);
    g.scale(side*z,z);
    dot(g,'#39241546',-4,1,77-27*air,7);
    dot(g,'#21110c55',-4,1,49-24*air,3);
    const dip=bow*9+5*Math.sin(beat*2)*walk;
    g.translate(0,-66+dip-air*48);
    g.save();
    g.translate(-41,-6);
    g.rotate(.22*Math.sin(twitch*.76)-.34*bow+.35*air+.06*alert);
    shape(g,deep,'M7 -9Q-25 -9 -43 4Q-63 17 -87 15L-81 19L-97 19Q-81 43 -52 38L-54 42Q-25 43 -9 18L-12 24Q4 14 7 9Z');
    shape(g,'#cf5e25','M8 -12Q-10 -15 -45 2L-42 -2Q-63 16 -89 14Q-58 45 -22 21L-28 30L-3 15L4 5Z');
    shape(g,gold,'M4 -13Q-18 -14 -46 2L-44 -1Q-63 15 -90 15Q-69 27 -40 9L-43 14Q-16 0 4 0Z');
    shape(g,'#f1d7aa','M-61 7L-66 15L-51 9L-64 28L-58 26L-61 38Q-83 37 -97 19L-82 19L-92 13Q-75 15 -61 7Z');
    shape(g,cream,'M-63 9Q-79 16 -92 13L-84 18L-93 18Q-75 30 -62 20L-73 21Z');
    g.restore();
    // Patas traseras y delanteras en oposición. El perfil cambia del
    // impulso a la recepción, en lugar de trasladar una figura rígida.
    function legs(sign){
      const swing=sign*walk*Math.sin(beat);
      for(const hind of [true,false]){
        g.save();
        const stride=hind?-swing:swing;
        const reach=air*(1.15-leap*.7);
        g.translate((hind?-33:38)+sign*6,0);
        g.rotate(stride*.39+(hind?1:-1)*reach);
        g.scale(1,(66-dip-8*Math.max(0,stride)-air*14)/66);
        shape(g,sign<0?'#572927':'#392425',hind?
          'M-3 19L-9 43L-14 40L-5 66H13Q15 60 3 59L1 47L16 25Z':
          'M-8 22L-3 66H15Q17 60 6 59L9 22Z');
        shape(g,sign<0?deep:rust,hind?
          'M-23 -1Q-24 15 -4 28L-9 43L8 28L5 34Q25 23 14 -8Z':
          'M-18 -6L-7 32L-5 27L0 39L4 32L8 35L14 0Z');
        g.restore();
      }
    }
    legs(-1);
    shape(g,deep,'M-58 4Q-62 -26 -27 -23L40 -20Q64 -25 61 10Q51 38 14 21Q-19 11 -43 20Z');
    shape(g,'#d75c1f','M-58 4Q-65 -28 -29 -26Q20 -25 44 -32L51 13L10 17L-41 8Z');
    shape(g,gold,'M-54 -12Q-48 -29 -18 -25Q25 -24 44 -34L34 -13L5 -12L19 -17L-20 -13L-10 -17Z');
    shape(g,'#ffb257','M-43 -17L-8 -24L-16 -20L28 -26L8 -18L14 -23L-21 -18L-18 -21Z');
    shape(g,'#ce5825','M-18 6L20 21L15 10L32 14L17 4L15 11L-13 3Z');
    shape(g,'#e6b684','M-29 12Q4 23 31 16L44 25Q20 26 6 22Z');
    legs(1);
    shape(g,'#e86a21','M-51 -7Q-34 -25 -21 -7L-19 10L-27 4L-24 10L-37 14L-43 23Q-50 13 -51 -7Z');
    g.save();
    g.translate(43,-13);
    g.rotate(1.33*bow-.17+leap*.22);
    shape(g,rust,'M-19 18L-13 -21L13 -42L34 -29L19 17L8 30L3 25L-3 33Z');
    shape(g,cream,'M1 22Q1 8 15 -14L34 -22Q34 10 14 38L14 29L5 33L9 23Z');
    g.translate(19,-28);
    function ear(x,angle) {
      g.save();
      g.translate(x,-6);
      g.rotate(angle);
      shape(g,soot,'M-11 0Q-16 -23 -11 -34Q0 -30 11 -5L4 3Z');
      shape(g,'#ab593d','M-6 -3L-9 -28L8 -6Z');
      shape(g,'#fbba79','M-6 -3L-6 -19L4 -2Z');
      g.restore();
    }
    ear(11,.49+alert*.12);
    shape(g,'#ec7328','M-28 12L-17 -12Q8 -29 25 -4L39 8L34 16L17 21L-9 25L-6 19L-25 20L-16 13Z');
    ear(-12,-.16-.62*(1-ears)+.12*Math.sin(twitch*3));
    shape(g,gold,'M-9 -10Q15 -20 27 -2L38 8L20 6L5 0L12 -3Z');
    shape(g,cream,'M-23 11L-8 10L-15 4L8 10L26 6L39 8L34 17L7 24L-16 22L-8 17Z');
    shape(g,deep,'M14 5L20 4L26 10L16 7Z');
    shape(g,soot,'M4 0Q16 -3 20 1Q18 7 11 5ZM33 7L43 7Q41 15 36 14ZM20 14L37 13Q32 17 20 14Z');
    dot(g,'#f9b442',15,2,2.4);
    dot(g,soot,16,2,1.3,2.3);
    dot(g,'#fffada',16,.5,1.1);
    dot(g,'#ffb25d',10,-4,5,1.5);
    dot(g,'#a65036',27,11,.9);
    dot(g,'#a65036',31,10,.8);
    shape(g,'#7c3e21','M24 13L43 17L25 14ZM24 15L38 23L24 16Z');
    g.restore();
    g.restore();
    // Una franja de hierba fija en el plano del suelo ancla los apoyos.
    for(let i=0;i<19;i++){
      const blade=(i*41)%331+33;
      const ground=y+1+i%4;
      const size=(4+i%6)*z;
      g.fillStyle=i%3?'#7471319c':'#d6af57ab';
      g.beginPath();
      g.moveTo(blade-2,ground);
      g.lineTo(blade-size*.51,ground-size);
      g.lineTo(blade,ground-2);
      g.lineTo(blade+size*.74,ground-size*.72);
      g.lineTo(blade+2,ground);
      g.fill();
    }
  }

  function display(api){
    const root=document.createElement('div');
    root.className='hunt';
    root.innerHTML=`<canvas width="704" height="704" class="hunt-wild"></canvas>
      <div class="hunt-lens"><i></i><i></i><i></i><i></i></div>
      <div class="hunt-info"></div>
      <div class="hunt-film">${names.map(name=>'<div><canvas width="360" height="240"></canvas><span>'+name+'</span></div>').join('')}</div>
      <canvas class="hunt-print" width="360" height="240"></canvas>`;
    api.layer.append(root);
    const wild=root.querySelector('.hunt-wild'), g=wild.getContext('2d');
    const info=root.querySelector('.hunt-info'), lens=root.querySelector('.hunt-lens');
    const film=Array.from(root.querySelectorAll('.hunt-film div'));
    const print=root.querySelector('.hunt-print');
    const scene=new Image();
    scene.decoding='async';
    scene.src=IB.scene(api.species);
    function draw(s,view,label){
      g.setTransform(1.76,0,0,1.76,0,0);
      g.clearRect(0,0,400,400);
      fox(g,s);
      if(info.textContent!==label) info.textContent=label;
      const scale=100/view.w;
      lens.style.transform='translate('+view.x*scale+'%,'+view.y*scale*1.5+'%)';
      lens.classList.toggle('action',view.w>204);
      lens.classList.toggle('lock',Math.abs(s.focus-view.center)<20);
    }
    function expose(view,kind,score,keep) {
      const photo=print.getContext('2d');
      const zoom=360/view.w;
      photo.setTransform(zoom,0,0,zoom,-view.x*zoom,-view.y*zoom);
      photo.fillStyle='#526652';
      photo.fillRect(0,0,400,400);
      if(scene.complete && scene.naturalWidth){
        const area=api.field.parentElement.getBoundingClientRect();
        const field=api.field.getBoundingClientRect();
        const scale=Math.max(area.width/scene.naturalWidth,area.height/scene.naturalHeight);
        const w=scene.naturalWidth*scale, h=scene.naturalHeight*scale;
        photo.drawImage(scene,400*(area.left-field.left+.5*(area.width-w))/field.width,
          400*(area.top-field.top+.54*(area.height-h))/field.width,400*w/field.width,400*h/field.width);
      }
      photo.drawImage(wild,0,0,400,400);
      if(keep){
        const card=film[kind];
        card.querySelector('canvas').getContext('2d').drawImage(print,0,0);
        card.classList.add('exposed');
        card.querySelector('span').textContent=score;
        card.dataset.title=names[kind];
      }
    }
    return {draw,expose,set phase(value){root.dataset.phase=value;},destroy:()=>root.remove()};
  }

  IB.careHunt=api=>{
    const {seed,level,variant,weather,bonus}=api.challenge;
    const [verb,cue,advice]=skills[api.species];
    const owl=api.species==='buho', lynx=api.species==='lince';
    const advantage=lynx?'El lince gana terreno.':owl?'La llamada alarga el salto.':'El polvo tapa el disparo.';
    const byStep=()=>api.simple || api.reduced;
    const art=display(api);
    const pace=(weather==='lluvia' ? .87 : weather==='brisa'?1.06:1)*(1+level*.065);
    const duration=[3.05,2.1,2.45,2.35,1.42];
    const sector=x=>clamp(Math.round((x-200)/32)+4,1,7);
    const dist=[16,10,6];
    const best=[0,0];
    const originalSide=variant%2===0 ? -1 : 1;
    let side=originalSide, depth=0, zoom=0, alarm=0, fled=0, reel=bonus?4:3;
    let stage='track', state=0, time=0, clock=0, cycles=0, aim=200, drag;
    let base=200-side*(36+seed%22), travel=0, focus, view, stopped=false;
    let signal=0, simple=byStep(), hintTimer=0, shots=0;
    art.phase=stage;
    const active=()=>stage==='track' && !stopped;
    const kind=()=>Number(state===3);
    const near=()=>depth===2;
    const word=()=>verbs[state];
    const alert=()=>Math.round(alarm);
    const compose=()=> {
      const leap=state===3?time:0;
      const air=leap ? Math.sin(Math.PI*clamp((leap-.12)/.77)) : 0;
      const walk=state===1||state===4?1:0;
      const bow=state===0 ? .9+.09*Math.sin(clock*4) : state===3?1-air:.08;
      const ears=state===2?1:state===3 ? .9 : .32;
      const beat=time*(state===4?16:9)+seed;
      const x=base+travel*ease(time);
      const y=188+zoom*17;
      const z=.56+.18*zoom;
      // Retrato de hombros y cabeza, salto de cuerpo entero. El visor sigue
      // el plano del suelo. El jugador anticipa el desplazamiento horizontal.
      const center=clamp(x+side*z*(kind()?-14:bow*20+35),kind()?142:105,kind()?258:295);
      const s={x,y,z,air,walk,bow,beat,ears,leap,twitch:clock,side,alert:alarm/100,focus:center};
      const w=kind()?284:204;
      const camera=clamp(aim,w/2,400-w/2);
      focus=s;
      view={x:camera-w/2,y:y-z*(kind()?112:83)-w/3,center:camera,w};
    };
    function title(){
      api.title('Tras el zorro');
      api.phase(reel+' '+(reel===1?'disparo':'disparos'));
    }
    function instruct(){
      if(!active() || hintTimer>0) return;
      if(state===4) return api.hint('Ha salido corriendo. Recupera distancia y deja que se calme.');
      if(byStep()){
        const framing=word()+' · Zorro '+sector(focus.focus)+' · Visor '+sector(aim)+'. ';
        if(state===3) return api.hint(framing+(time<.3?'Toma impulso.':time<.68?'En el aire.':'Está aterrizando.'));
        api.hint(framing+(best[0] && !best[1]?advice+' para el salto.':
          best[1]?'Busca su mirada al vigilar.':'Retrato al vigilar y salto con '+verb.toLowerCase()+'.'));
      }else if(state===3) api.hint(advantage+' Mantén para frenar y suelta en el aire.');
      else if(best[0] && !best[1]) api.hint(advice+' para provocar el salto. Arrastra el visor y suelta en el aire.');
      else if(best[1]) api.hint('Busca su mirada. De cerca ganas detalle y haces más ruido. Suelta para disparar.');
      else api.hint('Fotografía su mirada y su salto. Acércate con sigilo. Arrastra el visor y suelta para disparar.');
    }
    function say(text){
      hintTimer=2.8;
      api.hint(text);
    }
    function draw(){
      if(!active()) return;
      compose();
      const label=word()+'  ·  '+dist[depth]+' m';
      art.draw(focus,view,label);
      api.meter(alarm/100,'Alerta '+alert()+' %');
      instruct();
    }
    function step(next){
      const x=base+travel*ease(time);
      const busy=state>=3;
      base=x;
      time=0;
      state=next;
      travel=0;
      if(next===1 || next===3 || next===4){
        side=x>210?-1:x<190?1:side;
        const span=next===3?80+(seed+cycles*23)%32:next===4?112:60+(seed+cycles*13)%36;
        travel=clamp(base+side*span,130,270)-base;
      }
      if(next===0 && (x>240 || x<160)) side=x>200?-1:1;
      if(active() && busy!==(state>=3)) api.refresh();
    }
    function advance(dt,manual=false) {
      if(!active()) return;
      const speed=state===3?(owl?1.32:1):.86+((seed+state*7+cycles*17)%30)/100;
      const delta=manual ? (state===3 ? .25 : 1) : dt/(duration[state]*speed);
      clock+=manual?delta*duration[state]:dt;
      time+=delta;
      hintTimer=manual?0:Math.max(0,hintTimer-dt);
      signal=manual?0:Math.max(0,signal-dt*1.35);
      // Un ciclo de olfateo reduce el ruido. Mirar sin tocar nunca dispara la huida.
      if(state===0) alarm=Math.max(0,alarm-20*delta);
      if(time>=1){
        time=1;
        // A veces levanta las orejas antes de cruzar. La secuencia se fija
        // por visita y ofrece las tres posturas en cada recorrido completo.
        const listenFirst=((seed+cycles*11+variant*7)%13)<6;
        if(state===0) step(listenFirst?2:1);
        else if((state===2 && listenFirst) || (state===1 && !listenFirst)) {
          step(3-state);
        }else {
          cycles++;
          step(0);
        }
      }
      zoom=manual?depth:zoom+(depth-zoom)*(1-Math.exp(-dt*9));
      draw();
    }
    function disturb(amount) {
      alarm+=amount*(weather==='lluvia' ? .82 : weather==='sol'?1.08:1)*(1+.08*level);
      if(alarm<100) return false;
      depth=0;
      fled++;
      alarm=12;
      step(4);
      api.sound('step',181,side*.6);
      api.pulse('medium');
      say('Lo has espantado. Otro rastro a 16 m. Cada huida resta 5 puntos.');
      return true;
    }
    function walk(){
      if(!active()) return;
      if(state>=3) return instruct();
      const retreat=near();
      if(retreat){
        depth--;
        alarm=Math.max(0,alarm-44);
        say('Te cubres entre los arbustos. Disminuye la alerta.');
      }else{
        depth++;
        const sound=[15,32,63][state];
        if(!disturb(sound)){
          if(state===2) say('Te ha visto avanzar. Cuando baja el hocico oye menos tus pasos.');
          else if(!shots) say('Busca su mirada al vigilar. '+advice+' para provocar un salto.');
        }
      }
      if(byStep()) zoom=depth;
      api.sound('step',263);
      draw();
      api.refresh();
    }
    function assist(){
      if(!active()) return;
      if(state>=3) return instruct();
      const matched=state===cue;
      signal=1;
      api.sound(api.species==='buho'?'tap':'step',api.species==='buho'?520:248);
      if(!disturb(matched?18:49)){
        // La aproximación del lince, la suspensión del búho y el polvo
        // del toro ofrecen rutas distintas a la fotografía de acción.
        if(matched && lynx && !near()) {
          depth++;
          if(byStep()) zoom=depth;
        }
        step(matched?3:2);
        hintTimer=0;
        if(!matched) say('Se ha puesto en guardia. '+advice+' para provocar el salto.');
      }
      draw();
      api.refresh();
    }
    function reveal(){
      if(stopped || stage!=='review') return;
      stage=art.phase='done';
      const points=Math.max(0,Math.round((best[0]+best[1])/2)-5*fled);
      const adviceEnd=!best[1]?advice+' para provocar el salto.':!best[0]?
        'Busca el retrato cuando levante las orejas.':fled?fled+' huidas · −'+5*fled+' puntos.':
        points>=85?'Has captado la mirada y el salto.':'Desde más cerca obtendrás más detalle.';
      api.commit({points,technique:points>=85?'duo':undefined,
        tip:'Retrato '+best[0]+' · Salto '+best[1]+'. '+adviceEnd});
    }
    function resume(){
      if(stopped || stage!=='review' || !reel) return;
      stage=art.phase='track';
      hintTimer=0;
      title();
      draw();
      api.refresh();
    }
    function shoot(){
      if(!active() || state===4 || !reel) return;
      compose();
      const i=kind();
      const distancePenalty=(2-zoom)*(i?12:16);
      const pose=i?focus.air:state===2?1:state===0 ? .34 : .24;
      const aimPenalty=Math.max(0,Math.abs(view.center-focus.focus)-18)*.61;
      const score=Math.round(clamp(100-distancePenalty-(1-pose)*42-aimPenalty,1,100));
      const keep=score>best[i];
      art.expose(view,i,score,keep);
      best[i]=Math.max(best[i],score);
      shots++;
      reel--;
      stage=art.phase='review';
      const scared=disturb(i && !owl && !lynx ? 4 : 14+depth*9);
      if(!scared) step(i?0:1);
      const previous=!keep?'Se conserva la mejor. ':aimPenalty>10?'El zorro quedó en el borde. ':
        pose<.75?i?'Faltó altura. ':'Captaste el perfil. ':distancePenalty>10?'Buen momento, desde lejos. ':'Encuadre limpio. ';
      const lead=!best[1]?advice+' para el salto.':!best[0]?'Falta el retrato al vigilar.':'El díptico ya está completo.';
      api.title(names[i]+' · '+score);
      api.phase(reel===1?'1 disparo':reel+' disparos');
      api.meter(score/100,keep?'Guardada':'Descartada');
      api.hint((scared?'El disparo lo espantó. −5 puntos. ':previous)+lead);
      api.sound('tap',706,(focus.x-200)/100);
      api.pulse(score>=85?'success':'light');
      api.refresh();
    }
    function shift(){
      if(!active()) return;
      aim=200+32*((sector(aim)%7)-3);
      hintTimer=0;
      draw();
    }
    function options(){
      if(stopped || stage==='done') return [];
      if(stage==='review'){
        const items=reel?[['Seguir',resume]]:[];
        if(!reel || best.every(Boolean)) items.push(['Revelar',reveal]);
        return items;
      }
      const buttons=[[near()?'Cubrirse':'Acercar',walk,state>=3],[verb,assist,state>=3]];
      if(byStep()) buttons.push(['Esperar',()=>advance(0,true)]);
      buttons.push(['Visor',shift],['Foto',shoot,state===4]);
      return buttons;
    }
    function begin(at){
      if(!active() || state===4) return;
      drag={aim};
      move(at);
    }
    function move(at){
      if(!drag) return;
      aim=clamp(at[0]*400,102,298);
      draw();
    }
    function end(at){
      if(!drag) return;
      move(at);
      drag=null;
      if(!byStep()) shoot();
    }
    function cancel(){
      if(!drag) return;
      aim=drag.aim;
      drag=null;
      draw();
    }
    function onSimple(){
      simple=byStep();
      cancel();
      zoom=depth;
      hintTimer=0;
      draw();
    }
    function frame(dt){
      if(!active()) return {joy:.84};
      if(simple!==byStep()) {onSimple();api.refresh();}
      if(!simple) advance(Math.min(.1,dt)*pace*(drag ? .28 : 1));
      const x=(focus.x-135)/155;
      const pulse=simple&&state===3 ? .6 : signal;
      return {x,y:-.88,turn:x*.87,lean:x*.36,tilt:x*pulse,progress:pulse,
        note:owl?pulse:0,play:owl?1-pulse:0,vigor:.38,
        stalk:lynx?clamp(.19*depth+.7*pulse):0,joy:focus.air*.6};
    }
    title();
    draw();
    return {options,frame,begin,move,end,cancel,onSimple,destroy(){stopped=true;drag=null;art.destroy();}};
  };
})();
