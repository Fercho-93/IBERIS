// Safari. Se revela la misma composición que está viendo el jugador, sin
// permiso de cámara, lecturas de píxeles ni guardar imágenes en la partida.
(function () {
  const clamp = (x, min=0, max=1) => Math.min(max, Math.max(min, x));
  const mix = (x,y,k) => x + (y-x)*k;
  const smooth = t => { const u=clamp(t); return u*u*(3-2*u); };
  const side = x => x < .5 ? -1 : 1;
  const word = sign => sign < 0 ? 'izq.' : 'der.';
  const inks = [
    ['#ffda67','#f2862a','#4e261d'], ['#aaf4ff','#4484dc','#152c4b'], ['#fffdf1','#bbb9b3','#443f3a']
  ];
  const habits = {
    lince:{
      title:'Ámbar a solas', commands:['Izquierda','Derecha'],
      task:'Cuando se separen, haz que el lince amague hacia la azul. Deja sola a la ámbar.',
      goal:'Lince y ámbar, sin azul.',
      miss:'La azul siguió al lince. Amaga hacia ella cuando estén separadas.',
      event:'Amago', hit:'Acecho limpio'
    },
    buho:{
      title:'Vuelo a dúo', commands:['Eco corto','Eco largo'],
      task:'Reúne las alas con el búho. Eco corto si comparten lado, largo si están separadas.',
      goal:'Búho, azul y ámbar juntos.',
      miss:'El eco las dispersó. Usa el corto en el mismo lado y el largo en lados opuestos.',
      event:'Llamada', hit:'Vuelo en pareja'
    },
    toro:{
      title:'Posada de ámbar', commands:['Izquierdo','Derecho'],
      task:'Ofrece el cuerno hacia el que vuela la ámbar. Su estela indica de dónde viene.',
      goal:'Espera a que la ámbar se pose.',
      miss:'Cambió de rumbo. Ofrécele el cuerno que tiene por delante.',
      event:'Inclinación', hit:'Alas en reposo'
    }
  };

  function wing(ctx, bug, index, flap) {
    const [light, mid, dark] = inks[index];
    ctx.save();
    ctx.translate(bug.x,bug.y);
    ctx.scale(index === 2 ? .74 : 1,1);
    ctx.rotate(.43*bug.dir);
    ctx.scale(.0025,.0025);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0,-3); ctx.quadraticCurveTo(-1,-10,-6,-11);
    ctx.moveTo(0,-3); ctx.quadraticCurveTo(1,-10,6,-11);
    ctx.stroke();
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(sign*flap,1);
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.bezierCurveTo(8,-14,23,-19,20,-10);
      ctx.quadraticCurveTo(18,1,11,2);
      ctx.bezierCurveTo(21,8,7,19,3,11);
      ctx.closePath();
      ctx.fillStyle = mid;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(1,1); ctx.lineTo(13,-9); ctx.lineTo(10,-1); ctx.closePath();
      ctx.moveTo(2,2); ctx.lineTo(9,4); ctx.lineTo(6,10); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff6d2';
      ctx.fillRect(15,-10,2.4,2.4);
      ctx.fillRect(13,-6,2,2);
      ctx.restore();
    }
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(0,2,1.8,7,0,0,7); ctx.fill();
    ctx.restore();
  }

  function display(api) {
    const root = document.createElement('div');
    root.className = 'hunt';
    root.innerHTML = `<canvas class="hunt-air" width="512" height="512"></canvas>
      <div class="hunt-frame"><i></i><i></i><i></i><i></i></div>
      <div class="hunt-film">${[1,2,3].map(n=>
        `<div><canvas width="288" height="240"></canvas><span>0${n}</span></div>`).join('')}</div>`;
    api.layer.append(root);
    const air = root.querySelector('.hunt-air');
    const ctx = air.getContext('2d');
    const lens = root.querySelector('.hunt-frame');
    const film = Array.from(root.querySelectorAll('.hunt-film div'));
    const scene = new Image();
    scene.decoding = 'async';
    scene.src = IB.scene(api.species);
    function draw(bugs,view,time,ready) {
      ctx.setTransform(512,0,0,512,0,0);
      ctx.clearRect(0,0,1,1);
      bugs.forEach((b,i)=>{
        const flap = api.reduced ? 1 : .79+.21*Math.cos(time*18+i);
        const dir = b.dir;
        if (!view && i!==2) {
          ctx.fillStyle = inks[i][0];
          for(let j=1;j<=4;j++) {
            ctx.beginPath();
            ctx.arc(b.x-dir*(.046+j*.015),b.y+.004*j,.008-j*.001,0,7);
            ctx.fill();
          }
        }
        wing(ctx,b,i,flap);
      });
      if(view) {
        lens.style.transform = 'translate('+(view.x*100/view.width)+'%,'+(view.y*100/view.height)+'%)';
        lens.classList.toggle('ready',ready);
      }
    }
    function stage(phase,index) {
      root.dataset.phase = phase;
      lens.classList.toggle('wide',index===1);
      film.forEach((f,i)=>{
        f.classList.toggle('current',i===index);
        f.classList.toggle('shot',i<index || phase==='review' && i===index);
      });
    }
    function expose(view,index,score) {
      const item = film[index], photo = item.querySelector('canvas').getContext('2d');
      const zoom=288/view.width;
      photo.setTransform(zoom,0,0,zoom,-view.x*zoom,-view.y*zoom);
      photo.fillStyle = '#526652';
      photo.fillRect(0,0,1,1);
      if (scene.complete && scene.naturalWidth) {
        // Misma escala cover y posición 50% 54% que el fondo del claro.
        const area = api.field.parentElement.getBoundingClientRect();
        const field = api.field.getBoundingClientRect();
        const scale = Math.max(area.width/scene.naturalWidth,area.height/scene.naturalHeight);
        const w = scene.naturalWidth*scale, h = scene.naturalHeight*scale;
        photo.drawImage(scene, (area.left-field.left+.5*(area.width-w))/field.width,
          (area.top-field.top+.54*(area.height-h))/field.width,w/field.width,h/field.width);
      }
      photo.drawImage(api.animal,0,0,1,1);
      photo.drawImage(air,0,0,1,1);
      item.querySelector('span').textContent = score;
    }
    return {draw,stage,expose,destroy:()=>root.remove()};
  }

  IB.careHunt = api => {
    const {seed,level,variant,weather} = api.challenge;
    const habit = habits[api.species], lynx = api.species==='lince', owl = api.species==='buho';
    const art = display(api), photos = [];
    const manual = () => api.simple || api.reduced;
    let phase, attempt = 0, spare = api.challenge.bonus ? 2 : 1, elapsed = 0, clock = 0, start, dir, pan, drag;
    let bugs, view, moment, quality, expression, stopped = false, byStep=manual();
    const sign = variant%2 ? -1 : 1;
    const pace = ({brisa:1.04,lluvia:.92,sol:1.12}[weather])*(1+.07*level);
    const offset = (seed%109)*.08 + variant*.65;
    const cue = () => {
      const [a,b] = bugs;
      const split = side(a.x)!==side(b.x);
      if (lynx) return split ? side(b.x) : 0;
      if (owl) return split ? 1 : -1;
      return a.dir;
    };
    function flight(i) {
      // Volar en arcos independientes evita que el eco y el amago tengan una
      // respuesta fija. La estela usa el sentido instantáneo, no el destino.
      // La blanca desfasa un cuarto de vuelta entre poses. En cuatro
      // ocasiones pasa por ambos extremos incluso con el reloj por toques.
      const k = elapsed * (i===2 ? 2.5*Math.PI/3.52 : i ? 1.47 : 1.13) + offset + attempt*.71 + i*(1.9+.15*variant);
      const flip = i===1 ? -sign : sign;
      const gust = weather==='brisa' ? .20 : .07;
      const u = k+gust*Math.sin(3*k);
      const y = .32+.16*Math.cos(k*1.87+i)+.09*(weather==='lluvia');
      return {x:.5+flip*.36*Math.sin(u), y, dir:flip*(Math.cos(u)<0?-1:1)};
    }
    function flutter() {
      bugs = [flight(0),flight(1)];
      if (photos.length) bugs.push(flight(2));
    }
    function describe() {
      const [a,b] = bugs;
      if (!lynx && !owl) return 'Vuela a la '+word(a.dir);
      return 'Ámbar '+word(side(a.x))+' · Azul '+word(side(b.x));
    }
    const tell = text=>api.hint(text);
    const framing = () => habit.goal + ['', ' Evita la blanca.', ' Incluye la blanca.'][photos.length];
    function instruct() {
      if (phase==='seek') tell(habit.task);
      if (phase==='frame') {
        const controls = manual() ? ' Mueve, avanza y haz la foto.' : ' Desliza y suelta para hacer la foto.';
        tell(framing() + controls);
      }
    }
    function prepare() {
      phase = 'seek';
      pan=0;
      elapsed = 0;
      clock = 0;
      attempt++;
      drag = null;
      art.stage(phase,photos.length);
      api.title([habit.title,'Sin intrusos','Una invitada más'][photos.length]);
      api.phase('Toma '+(photos.length+1)+'/3');
      instruct();
      render();
      api.refresh();
    }
    function command(choice) {
      if (phase!=='seek') return;
      if (choice!==cue()) {
        tell(!cue() ? 'Aún vuelan juntas. Espera a que se separen y amaga hacia la azul.' : habit.miss);
        elapsed+=.57;
        render();
        api.sound('step',195,choice);
        return;
      }
      dir = owl ? side(bugs[0].x) : lynx ? -choice : choice;
      phase = 'frame';
      start = bugs;
      clock = 0;
      api.phase(habit.event);
      art.stage(phase,photos.length);
      instruct();
      api.sound(owl ? 'tap' : 'step',owl ? 690 : 380,dir*.5);
      api.pulse('light');
      render();
      api.refresh();
    }
    function compose() {
      const head = api.anchors?.head || [.5,.4];
      const hx = clamp(head[0],.4,.6), hy=clamp(head[1],.21,.56);
      // El animal repite la maniobra. Al pasar por la cresta del gesto
      // convergen las alas. La blanca sigue volando con independencia.
      const approach = smooth(clock/.94);
      moment = approach * (.5-.5*Math.cos(clock*Math.PI/1.76));
      const reach = owl ? .165 : lynx ? .23 : .185;
      const ax = clamp(hx+dir*reach,.12,.88);
      const ay = hy-(owl ? .118 : lynx ? .015 : .095);
      const bx = owl ? ax+dir*.09 : .5-dir*.396;
      const by = owl ? ay+.155 : .31;
      const pose = [[ax,ay],[bx,by]];
      flutter();
      for(let i=0;i<2;i++) {
        const f=bugs[i], from=start[i];
        const w=smooth(moment);
        const x=mix(mix(from.x,f.x,approach),pose[i][0],w);
        const y=mix(mix(from.y,f.y,approach),pose[i][1],w);
        bugs[i]={x,y,dir:moment>.5 ? (i ? -dir : dir) : f.dir};
      }
      const target = clamp(hx+dir*.107,.37,.63);
      // La segunda toma abre el plano: entran los apoyos y es más difícil
      // excluir la blanca. La última vuelve al retrato para reunirlas.
      const wide=photos.length===1;
      const center=.5+pan*(wide ? .115 : .13);
      const width=wide ? .72 : .6, height=wide ? .6 : .5;
      view = {x:center-width/2, y:clamp(hy-(wide ? .17 : .225),.025,.96-height),width,height};
      const inFrame = b => Math.abs(b.x-center)<width/2-.033 &&
        Math.abs(b.y-view.y-height/2)<height/2-.024;
      const full = inFrame(bugs[0]) && (owl ? inFrame(bugs[1]) : !lynx || !inFrame(bugs[1]));
      // Última foto: hay que esperar al regreso de la blanca por la zona
      // baja del visor, sin perder el gesto del compañero.
      const invite=photos.length===2;
      if (invite) bugs[2].y=mix(bugs[2].y,hy+.158,approach);
      const clear = !bugs[2] || inFrame(bugs[2])===invite;
      const aligned = clamp(1-Math.max(0,Math.abs(center-target)-.052)/.17);
      const value = 10 + 34*moment + 25*full + 15*aligned + 16*clear;
      quality = Math.round(full ? value : Math.min(51,value));
      expression = aligned<.8 ? 'Mueve a la '+word(dir) :
        !full ? (owl ? 'Faltan alas' : lynx && inFrame(bugs[1]) ? 'Sobra la azul' : 'Falta ámbar') :
        !clear ? (invite ? 'Falta la blanca' : 'Sobra la blanca') :
        moment<.8 ? 'Espera la pose' : habit.hit;
      api.meter(quality/100,expression+' · '+quality);
    }
    function render() {
      if (phase==='seek') {
        flutter();
        api.meter(photos.length/3,describe());
        view = null;
      } else if (phase==='frame') compose();
      art.draw(bugs,view,elapsed,quality>=92);
    }
    function advance() {
      if (!manual() || phase==='review') return;
      elapsed += .44;
      clock += .44;
      render();
      if (phase==='seek') tell(describe()+'. '+habit.task);
      else readFrame();
    }
    function readFrame() {
      tell((pan ? 'Visor '+word(pan) : 'Visor centrado')+' · '+expression+' · '+quality+'/100. '+framing());
    }
    function expose() {
      if (phase!=='frame') return;
      const i=photos.length;
      art.expose(view,i,quality);
      photos.push(quality);
      phase = 'review';
      art.stage(phase,i);
      api.phase('Toma '+(i+1)+'/3');
      api.title(quality>=92 ? habit.hit : 'Foto de campo');
      api.meter(photos.length/3,quality+' / 100');
      const verdict = quality>=92 ? 'Has captado el gesto y el vuelo.' :
        expression.startsWith('Mueve') ? 'Prueba a centrar la acción en el visor.' :
        expression==='Espera la pose' ? 'Faltó esperar la pose.' : expression+'.';
      tell(verdict+(spare===2 ? ' Tras la comida tienes dos tomas extra.' :
        spare ? ' Queda una toma extra para toda la sesión.' : ' Sin tomas extra.'));
      api.sound('tap',710,pan*.45);
      api.pulse(quality>=92 ? 'success':'light');
      api.refresh();
    }
    function keep() {
      if (phase!=='review') return;
      if (photos.length<3) return prepare();
      phase='done';
      art.stage(phase,3);
      const points=Math.round(photos.reduce((sum,n)=>sum+n,0)/3);
      api.title('Safari de campo');
      api.phase('Serie completa');
      api.meter(points/100,points+' / 100');
      tell('Tres instantáneas de '+api.c.nombre+'.');
      api.commit({points,tip:'Tomas de '+photos.join(' · ')+' puntos.',technique:points>=85?'duo':undefined});
    }
    function retry() {
      if (phase!=='review' || !spare) return;
      spare--;
      photos.pop();
      prepare();
    }
    function shift() {
      pan = pan===1 ? -1 : pan+1;
      render();
      if (manual()) readFrame();
    }
    function options() {
      if(stopped || phase==='done') return [];
      if (phase==='review') {
        const items=[[photos.length===3 ? 'Revelar serie' : 'Guardar foto',keep]];
        if (spare) items.push(['Repetir',retry]);
        return items;
      }
      if (phase==='seek') {
        const items=habit.commands.map((name,i)=>[name,()=>command(2*i-1)]);
        if (manual()) items.push(['Esperar',advance]);
        return items;
      }
      return manual() ? [['Mover',shift],['Avanzar',advance],['Foto',expose]] : [['Mover',shift],['Foto',expose]];
    }
    function move([x]) {
      if (drag && phase==='frame') {
        pan=clamp((x-.5)*3,-1,1);
        render();
      }
    }
    function begin(at) {
      if (phase==='seek' || phase==='frame') {
        drag={pan};
        move(at);
      }
    }
    function end(at) {
      if(!drag) return;
      move(at);
      drag=null;
      if (phase==='seek') command(side(at[0]));
      else if (manual()) readFrame();
      else expose();
    }
    function cancel() {
      if (!drag) return;
      pan=drag.pan;
      drag=null;
      render();
    }
    function frame(dt) {
      if (phase==='review' || phase==='done' || stopped) return {joy:.75};
      if (manual()!==byStep) {
        byStep=manual();
        cancel();
        instruct();
        api.refresh();
      }
      if (!manual()) {
        const step = dt*pace*(drag ? .38 : 1);
        elapsed += step;
        clock += step;
        render();
      }
      const engaged = phase==='frame';
      const x=engaged ? dir*.78 : (bugs[0].x-.5)*2;
      const y=(bugs[0].y-.5)*1.7;
      const play=engaged ? (clock%3.52)/3.52 : 0;
      const effort=engaged ? moment : 0;
      return {x,y,turn:x*.72,lean:x*.45,tilt:x*effort,progress:play,
        play:lynx || owl ? play : 0, note:owl ? effort : 0, vigor:owl ? .52 : .27,
        stalk:lynx ? effort*.78 : 0, joy:effort*.66};
    }
    prepare();
    return {begin,move,end,cancel,frame,options,busy:()=>phase!=='seek',
      onSimple(){ byStep=manual(); cancel(); instruct(); render(); },
      destroy(){stopped=true; drag=null; art.destroy();}};
  };
})();
