// IBERIS · Cuatro disciplinas del valle. La simulación se expresa en unidades
// del mapa (360 × 320), independientes de la densidad y el tamaño de pantalla.
(function () {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const unit = x => clamp(x, 0, 1);
  const pick = (a, random) => a[Math.floor(random() * a.length)];

  // El paso siempre une las dos orillas. Cada fila tiene como máximo un
  // desvío horizontal, de modo que no hay saltos diagonales ni ciclos.
  function trail(level, random = Math.random) {
    const rows = [3, 2, 1, 0], detours = new Set();
    for (let i = 0; i <= level; i++) {
      detours.add(rows.splice(Math.floor(random() * rows.length), 1)[0]);
    }
    const longRow = level>=2 ? pick([...detours],random) : -1;
    const route = [];
    let x = Math.floor(random() * 4);
    for (let y = 3; y >= 0; y--) {
      route.push(y * 4 + x);
      if (detours.has(y)) {
        const gap = y===longRow ? 2 : 1;
        const sign = pick([-1, 1].filter(dir => x + dir * gap >= 0 && x + dir * gap < 4), random);
        for (let i = 0; i < gap; i++) {
          x += sign;
          route.push(y * 4 + x);
        }
      }
    }
    return route;
  }

  // El collado crece en el tercer frente. El centro deja de frenar ambas
  // diagonales. Se descartan los frentes imposibles y aquellos con defensas de sobra.
  function directions(size) {
    const axis = Array.from({length:size}, (_,i)=>i);
    return [...axis.map(y=>axis.map(x=>y*size+x)), ...axis.map(x=>axis.map(y=>y*size+x)),
      axis.map(i=>i*(size+1)),axis.map(i=>(i+1)*(size-1))];
  }
  const caught = (lines, posts) => lines.filter(line => line.some(n => posts.includes(n)));
  function combinations(list, n) {
    if (!n) return [[]];
    return list.flatMap((v, i) => combinations(list.slice(i+1), n-1).map(tail => [v, ...tail]));
  }
  const banks = [];
  function squall(level, random = Math.random) {
    const count = [1,2,2,3][level], length = [2,3,4,6][level], size = level<2?3:4;
    if (!banks[level]) {
      const nodes = Array.from({length:size*size}, (_, i) => i);
      const mask = cells=>cells.reduce((m,i)=>m | (1 << i),0);
      const possible = combinations(nodes,count).map(mask);
      const cheaper = combinations(nodes,count-1).map(mask);
      const covers = lines => {
        const rays = lines.map(mask);
        return posts=>rays.every(bits=>bits & posts);
      };
      banks[level] = combinations(directions(size),length).filter(lines =>
        !cheaper.some(covers(lines)) && possible.some(covers(lines)));
    }
    return {count, size, lines:pick(banks[level],random)};
  }

  function gates(level, random = Math.random) {
    const course = [];
    for (let i = 0; i < 10; i++) {
      const lane = pick([0,1,2].filter(v => !i || v !== course[i-1].lane), random);
      // Hasta el salto de dos carriles deja 750 ms para decidir antes de
      // gastar los 385 ms que tarda el animal en cambiar de lado.
      const duration = Math.max(1150, 2040 - i * 100 - level * 115);
      course.push({lane, duration});
    }
    return course;
  }

  // Impulso en el plano del lago y aceleración lateral de la ráfaga. El
  // tiempo de vuelo aumenta con la distancia. La sombra sigue el plano y la
  // piña sube y cae bajo gravedad constante. La diana usa el punto de contacto.
  function shot(x, y, wind, t) {
    const range = (290-y) / 180;
    return { x:180 + (x-180)*t + wind*range*t*t, y:290 + (y-290)*t,
      height:4*48*range*t*(1-t), seconds:.96*Math.sqrt(range) };
  }
  function raft(i, advanced, random = Math.random) {
    const sign = random() >= .5 ? 1 : -1;
    const wind = sign * [0,35,52,66,79][i];
    // Dejar margen para corregir del lado del viento incluso a máxima fuerza.
    const x = 180 + sign*pick([-35, -15, 20, 45, 80],random);
    const y = pick([99,118,145,167,194].slice(0, i < 2 ? 5 : 4),random);
    return { x, y, wind, width:41-3*i-(advanced?4:0) };
  }
  function accuracy(landing,target) {
    const d = Math.hypot(landing.x-target.x,(landing.y-target.y)*1.5) / target.width;
    return d <= .55 ? 1 : d <= 1 ? .85 : .55*unit((2.3-d)/1.3);
  }

  // Las pruebas del motor no necesitan montar una página ni cargar WebGL.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {trail,squall,caught,gates,shot,raft,accuracy};
    return;
  }

  const svg = (art, cls = '') => `<svg viewBox="0 0 360 320" class="${cls}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
  const place = ([x,y]) => `left:${x/3.6}%;top:${y/3.2}%`;
  const focus = el => el?.focus({preventScroll:true});
  const label = (button,text) => button.setAttribute('aria-label',text);

  // Un único reloj por disciplina. Las escenas tranquilas dejan de dibujar
  // tras cada reacción. El corredor sólo avanza durante el tramo en curso.
  function play(game, build, box, finish, c) {
    const species = c?.especie || 'lince';
    const record = clamp(Number(c?.marcas?.[game.id]) || 0, 0, 100);
    const clock = IB.trainingClock(), controller = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, {signal:controller.signal});
    box.innerHTML = `<section class="drill" data-drill="${game.id}" aria-labelledby="drill-title">
      <header>
        <div><small>${IB.STAT_NAMES[game.stat]} · ${IB.TYPES[IB.SPECIES[species].tipo].nombre}</small>
          <h2 id="drill-title">${game.nombre}</h2></div>
        <canvas aria-hidden="true" width="512" height="512"></canvas>
      </header>
      <div class="drill-stage"><div class="drill-board"></div></div>
      <footer>
        <div class="drill-info"><strong></strong><span></span></div>
        <div class="drill-meter" aria-hidden="true"><i></i></div>
        <p role="status" aria-atomic="true"></p>
        <div class="drill-controls"></div>
      </footer></section>`;
    // Al consumir la variable en CSS, una ruta relativa partiría de css/.
    const scene = new URL(IB.scene(species),document.baseURI).href;
    box.querySelector('.drill').style.setProperty('--drill-scene','url("'+scene+'")');
    const $ = sel => box.querySelector('.drill '+sel);
    const board = $('.drill-board'), buttons = $('.drill-controls'), canvas = $('canvas');
    const status = $('footer p'), left = $('.drill-info strong'), right = $('.drill-info span'), bar = $('.drill-meter i');
    const start = clock.now();
    let done = false, pointer = null, queued = false, last = start, until = start;
    let look = 0, hitAt = -Infinity, animate = null, gameUI, bounds;
    function frame(t) {
      queued = false;
      if (done || !clock.active()) return;
      const reduced = clock.reduced.matches;
      const dt = Math.min(.09,(t-last)/1000);
      if (!reduced && dt && dt < 1 / (animate ? 60 : 30) - .001) return request();
      last = t;
      if (animate && !animate(t,dt)) animate = null;
      const progress = unit((t-hitAt)/720);
      const joy = progress < 1 ? Math.sin(Math.PI * progress) : 0;
      if (window.drawCompanion) {
        window.drawCompanion(canvas, {companion:c, species, mode:'jugar', x:look, y:.33, turn:.85*look, tilt:look,
          lean:.38*look, t:(t-start)/1000, dt, fps:animate?60:30, progress, play:progress, joy, reduced, vigor:.47});
      }
      if (animate || (!reduced && t < until)) request();
    }
    function request() {
      if (!done && !queued) { queued = true; clock.frame(frame); }
    }
    function wake(dir, success = false) {
      look = clamp(dir,-1,1);
      until = clock.now() + 780;
      if (success) hitAt = clock.now();
      request();
    }
    function clearPointer() {
      const id = pointer;
      pointer = null;
      if (id !== null && board.hasPointerCapture(id)) board.releasePointerCapture(id);
    }
    function cancel() {
      if (pointer !== null) {
        clearPointer();
        gameUI?.cancel?.();
      }
    }
    function stop() {
      done = true;
      controller.abort();
      clearPointer();
      clock.stop();
    }
    const ui = {
      board,buttons,$,clock,on,record,wake,
      motion(fn) { animate = fn; request(); },
      hint(text) { status.textContent = text; },
      info(text,mark,progress) {
        left.textContent = text;
        right.textContent = mark;
        bar.style.transform = 'scaleX('+unit(progress)+')';
      },
      cue(ok, freq=520) {
        IB.beep(ok ? freq : 165, ok ? 92 : 136);
        IB.haptic?.(ok ? 'light' : 'medium');
      },
      finish(score,detail) {
        if (done) return;
        stop();
        finish(unit(score),detail);
      }
    };
    gameUI = build(ui);
    function point(e) {
      return [(e.clientX-bounds.left)*360/bounds.width,(e.clientY-bounds.top)*320/bounds.height];
    }
    if (gameUI.press) {
      on(board,'pointerdown',e=>{
        if (!clock.active() || e.button !== 0 || !e.isPrimary || pointer !== null) return;
        bounds = board.getBoundingClientRect();
        pointer = e.pointerId;
        board.setPointerCapture(pointer);
        gameUI.press(...point(e));
      });
      on(board,'pointermove',e=>{
        if (e.pointerId === pointer && clock.active()) gameUI.move?.(...point(e));
      });
      on(board,'pointerup',e=>{
        if (e.pointerId !== pointer) return;
        if (!clock.active()) return cancel();
        clearPointer();
        gameUI.up?.(...point(e));
      });
      for (const event of ['pointercancel','lostpointercapture']) {
        on(board,event,e=>{if (e.pointerId === pointer) cancel();});
      }
      for (const event of ['visibilitychange','iberis:cancel-gesture','iberis:pause']) on(document,event,cancel);
      for (const event of ['blur','resize']) on(window,event,cancel);
    }
    on(box,'keydown',e=>{
      if (e.repeat && (e.key===' ' || e.key==='Enter')) e.preventDefault();
      else if (clock.active() && gameUI.key?.(e.key)) e.preventDefault();
    });
    function activate(e) {
      if (!clock.active()) return;
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      if (buttons.contains(button)) gameUI.control(button.dataset.control);
      if (board.contains(button) && (!gameUI.press || (!e.detail && !e.pointerType))) {
        gameUI.choose?.(Number(button.dataset.cell));
      }
    }
    on(board,'click',activate);
    on(buttons,'click',activate);
    gameUI.start();
    wake(0);
    return stop;
  }

  // Paso de niebla · la persona elige cuánto estudiar el sendero. La
  // puntuación mide los pasos que recordó antes de recibir una corrección.
  function fog(ui) {
    const {board,buttons,clock} = ui;
    const pos = n => [60+(n%4)*80,40+Math.floor(n/4)*80];
    const at = (x,y) => {
      const col = Math.round((x-60)/80), row = Math.round((y-40)/80);
      return col>=0 && col<4 && row>=0 && row<4 ? row*4+col : -1;
    };
    const cells = Array.from({length:16}, (_,n) => {
      const [x,y] = pos(n);
      const stone = `<path d="M5 33 16 15 38 8 61 14 74 34 68 58 47 69 18 61 6 50Z" fill="#192d31"/>
        <path d="M6 28 16 11 39 5 61 10 74 30 68 53 47 62 18 56 6 45Z" fill="#516c64" stroke="#9eab86" stroke-width="1.5"/>
        <path d="M16 11 39 5 61 10 45 14 27 14 10 35 6 28Z" fill="#a5b594"/>
        <path d="M13 44 29 52 50 54 68 41 68 53 47 62 18 56Z" fill="#3c5958"/>
        <path d="M15 22 22 18 M54 47 65 37" stroke="#819681" stroke-width="2"/>`;
      return `<button data-cell="${n}" style="${place([x,y])}" tabindex="-1">
        <svg viewBox="0 0 80 80" aria-hidden="true" style="transform:rotate(${(n*127)%32-16}deg)">${stone}</svg><b></b>
      </button>`;
    }).join('');
    board.innerHTML = cells + svg('<path class="drill-route" stroke="#ffdc97" stroke-width="5"/>');
    buttons.innerHTML = '<button data-control="replay">Ver de nuevo</button><button data-control="cross">Cruzar</button>';
    const path = board.querySelector('path.drill-route');
    const stones = [...board.querySelectorAll('button')];
    const [replay,cross] = buttons.children;
    let round=0, route, showing, index, corrected, accurate=0, total=0, last;
    function trace(count) {
      // Los botones forman su propio contexto al centrarse con transform.
      // Recortar cada segmento mantiene legibles los números de las piedras.
      path.setAttribute('d', route.slice(1,count).map((n,i)=>{
        const [x,y] = pos(route[i]), [a,b] = pos(n);
        const dx = (a-x)*.28, dy = (b-y)*.28;
        return 'M'+(x+dx)+' '+(y+dy)+'L'+(a-dx)+' '+(b-dy);
      }).join(' '));
      for (let i=0;i<16;i++) {
        const step = route.indexOf(i), active = step>=0 && step<count;
        const text = active ? String(step+1) : '';
        const cell = stones[i];
        cell.className = active ? (step===count-1 ? 'current' : 'passed') : '';
        cell.lastElementChild.textContent = text;
        label(cell, 'Fila '+(1+Math.floor(i/4))+' · columna '+(1+i%4)+(active?', paso '+text:''));
      }
    }
    function info() {
      ui.info('Cruce '+(round+1)+' / 3',index+' de '+route.length+' pasos',(round+index/route.length)/3);
    }
    function preview() {
      showing = true;
      board.classList.remove('in-mist');
      trace(route.length);
      replay.disabled = true;
      cross.disabled = false;
      cross.textContent = 'Cruzar';
      const visible = route.map(n=>'ABCD'[n%4]+(1+Math.floor(n/4))).join(', ');
      ui.hint('Memoriza la ruta desde el 1. Al cruzar, desliza el dedo o toca las piedras en orden.');
      cross.setAttribute('aria-label','Cruzar. Ruta desde abajo, columnas A a D y filas 1 a 4. '+visible);
      focus(cross);
    }
    function start() {
      index = 0;
      corrected = false;
      route = trail(round + (ui.record>=85 ? 1 : 0));
      total += route.length-1;
      info();
      preview();
    }
    function control(action) {
      if (action==='replay' && !showing && index<route.length) {
        corrected = true;
        preview();
        return;
      }
      if (!showing || action!=='cross') return;
      showing = false;
      board.classList.add('in-mist');
      index = Math.max(1,index);
      trace(index);
      info();
      replay.disabled = false;
      cross.disabled = true;
      cross.textContent = 'En ruta';
      cross.removeAttribute('aria-label');
      const next = stones[route[index-1]];
      stones.forEach(b=>b.tabIndex=-1);
      next.tabIndex = 0;
      focus(next);
      ui.hint('Continúa desde la última piedra iluminada. Si necesitas otra mirada, te costará un paso.');
    }
    function choose(n) {
      if (showing || index>=route.length || n<0 || route.slice(0,index).includes(n)) return;
      const stone = stones[n];
      if (stone.classList.contains('error')) return;
      ui.wake((n%4-1.5)/1.5);
      if (n!==route[index]) {
        corrected = true;
        stone.classList.add('error');
        const next = route[index]-route[index-1];
        const direction = next< -1 ? 'arriba' : next<0 ? 'la izquierda' : 'la derecha';
        ui.hint('La niebla se abre hacia '+direction+'. Retoma la ruta desde el '+index+'.');
        ui.cue(false);
        return;
      }
      if (!corrected) accurate++;
      corrected = false;
      index++;
      trace(index);
      info();
      ui.cue(true,260+index*54);
      if (index!==route.length) {
        ui.hint('Paso '+index+' firme. Sigue hasta la otra orilla.');
        return;
      }
      ui.wake(0,true);
      replay.disabled = true;
      ui.hint('Orilla alcanzada. '+accurate+' pasos sin ayuda de '+total+'.');
      clock.later(()=>{
        if (++round<3) start();
        else ui.finish(accurate/total, accurate+' de '+total+' pasos sin ayuda. Recuerda dónde cambia de dirección la ruta.');
      },850);
    }
    function press(x,y) {
      last = at(x,y);
      choose(last);
    }
    function move(x,y) {
      const n = at(x,y);
      if (n!==last && n!==-1) {
        const [cx,cy] = pos(n);
        if (Math.hypot(x-cx,y-cy)<34) press(x,y);
      }
    }
    function key(k) {
      const step = {ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[k];
      const n = stones.indexOf(document.activeElement);
      if (step && n>=0) {
        const dest = stones[n+step];
        if (dest && (Math.abs(step)>1 || Math.floor(n/4)===Math.floor((n+step)/4))) {
          stones[n].tabIndex = -1;
          dest.tabIndex = 0;
          focus(dest);
        }
        return true;
      }
    }
    return {start,control,choose,press,move,key};
  }

  // Cortavientos · atacar dos frentes que se cruzan con un solo abrigo.
  function shelter(ui) {
    const {board,buttons,clock} = ui;
    const pos = n => gust.size===3 ? [88+92*(n%3),68+92*Math.floor(n/3)] :
      [69+74*(n%4),49+74*Math.floor(n/4)];
    buttons.innerHTML = '<button data-control="reset">Retirar</button><button data-control="test">Resistir</button>';
    const [reset,check] = buttons.children;
    let round=0, score=0, gust, posts, locked;
    function info() {
      ui.info('Frente '+(round+1)+' / 4',posts.length+' de '+gust.count+' barreras',(round+posts.length/gust.count)/4);
      check.disabled = posts.length!==gust.count;
      reset.disabled = !posts.length;
      ui.hint('Corta cada racha con una barrera. En un cruce puedes frenar varias a la vez.');
      board.querySelectorAll('button').forEach((el,i)=>{
        const set = posts.includes(i);
        el.setAttribute('aria-pressed',String(set));
        const affected = gust.lines.map((l,n)=>l.includes(i)?n+1:null).filter(Boolean);
        label(el,'Puesto '+(i+1)+(affected.length?' · rachas '+affected.join(', '):' · sin viento'));
      });
    }
    function start() {
      gust = squall(round);
      posts = [];
      locked = false;
      const paths = gust.lines.map((line,i)=>{
        const a = line[0], b = line.at(-1);
        const [x,y] = pos(a), [ex,ey] = pos(b);
        const angle = Math.atan2(ey-y,ex-x);
        const deg = angle*180/Math.PI;
        return `<g transform="translate(${x} ${y}) rotate(${deg})" data-line="${i}">
          <path stroke="#142c2b" stroke-width="9" d="M-42 0H${Math.hypot(ex-x,ey-y)+37}"/>
          <path stroke="currentColor" stroke-width="4" d="M-42 0H${Math.hypot(ex-x,ey-y)+37}"/>
          <path stroke="currentColor" stroke-width="4" d="M-47 -8 -37 0 -47 8 M-36 -8 -26 0 -36 8"/>
        </g>`;
      }).join('');
      board.innerHTML = svg(paths) + Array.from({length:gust.size*gust.size},(_,n)=>`
        <button data-cell="${n}" style="${place(pos(n))}">
          <svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="20" fill="#142d2e" stroke="currentColor" stroke-width="2"/>
          <path d="M28 11 42 17 41 30Q38 40 28 45 18 40 15 30L14 17Z" fill="currentColor"/>
          <path d="M28 15V40M18 20 28 27 38 20" fill="none" stroke="#13362f" stroke-width="3"/></svg>
        </button>`).join('');
      info();
      focus(board.querySelector('button'));
    }
    function choose(n) {
      if (locked) return;
      if (posts.includes(n)) posts.splice(posts.indexOf(n),1);
      else if (posts.length<gust.count) posts.push(n);
      else return ui.hint('Toca una barrera para retirarla antes de colocar otra.');
      ui.cue(true,270+posts.length*75);
      ui.wake((pos(n)[0]-180)/111);
      info();
    }
    function control(action) {
      if (locked) return;
      if (action==='reset') { posts=[]; info(); return; }
      if (posts.length!==gust.count) return;
      locked = true;
      reset.disabled = check.disabled = true;
      const closed = caught(gust.lines,posts), save = closed.length===gust.lines.length;
      score += Math.pow(closed.length/gust.lines.length,2);
      board.querySelectorAll('[data-line]').forEach((el,i)=>{
        el.classList.add(closed.includes(gust.lines[i])?'blocked':'open');
      });
      ui.wake(0,save);
      ui.cue(save);
      ui.hint(save?'El collado queda a salvo.':'Detuviste '+closed.length+' de '+gust.lines.length+'. Las líneas de puntos siguen abiertas.');
      clock.later(()=>{
        if (++round<4) start();
        else ui.finish(score/4, score===4 ? 'Cuatro frentes contenidos sin dejar huecos.' :
          'Lee primero las rachas que tienen menos cruces. Reserva para ellas una barrera.');
      },save?950:1750);
    }
    return {start,control,choose};
  }

  // Garganta · guiar el centro de masa frente al paso libre. El siguiente
  // desfiladero ya se ve en el horizonte al acercarse al actual.
  function gorge(ui) {
    const {board,buttons,clock} = ui;
    const course = gates(ui.record>=85 ? 1 : 0);
    const names = ['Izquierda','Centro','Derecha'];
    const rock = `<path d="M-50 0 -43 -39 -16 -68 28 -55 42 -26 50 0Z" fill="#554d42" stroke="#262f2c" stroke-width="2"/>
      <path d="M-50 -3 -43 -39 -16 -68 28 -55 6 -34 -13 -10Z" fill="#968c74"/>
      <path d="M-43 -39 -16 -68 28 -55 6 -49 -12 -51Z" fill="#cabb97"/>
      <path d="M8 -32 26 -51 34 -35 24 -14 18 -25 6 -12Z" fill="#77715f"/>
      <path d="M-42 -9 -28 -32 -8 -40 -18 -31 -16 -26Z" fill="#686350"/>
      <path d="M-51 -5 -33 -7 -36 -14 -25 -6 -16 -11 -8 -4 9 2 -52 2Z" fill="#749366"/>`;
    const arch = `<path d="M-35 0V-45M35 0V-45" stroke="#132f2a" stroke-width="7"/>
      <path d="M-35 0V-45M35 0V-45" stroke="#ffe0a2" stroke-width="3"/>
      <path d="M-35 -45H-9L-35 -30M35 -45H9L35 -30" fill="#f3c271" stroke="#43351c" stroke-width="2"/>
      <path d="M-14 -12 0 -23 14 -12" stroke="#ffedbc" stroke-width="5"/>`;
    function row() {
      return '<g>'+names.map((_,n)=>`<g transform="translate(${(n-1)*108},0)"><g>${rock}</g><g>${arch}</g></g>`).join('')+'</g>';
    }
    board.innerHTML = svg(`
      <path fill="#6d553c" opacity=".8" d="M128 85H232L370 320H-10Z"/>
      <path fill="#cca879" opacity=".8" d="M135 85H225L346 320H14Z"/>
      <path stroke="#e0bf85" stroke-width="3" stroke-dasharray="6 12" d="M165 87 126 320 M195 87 234 320"/>
      <path stroke="#d7bb79" stroke-width="3" d="M40 266H320"/>
      <g class="drill-course">${row()}${row()}</g>`);
    const canvas = ui.$('canvas');
    board.append(canvas);
    buttons.innerHTML = names.map((name,i)=>`<button data-control="${i}">${name}</button>`).join('') +
      '<button data-control="mode" class="drill-mode">Por tramos</button>';
    const mode = buttons.lastElementChild;
    const rows = [...board.querySelector('.drill-course').children].reverse();
    let turn=0, passed=0, running=false, slow=clock.reduced.matches, elapsed=0, target=1, x=1;
    function projection() {
      const t = elapsed/course[turn].duration;
      rows.forEach((g,i)=>{
        const travel = ((i===0?1:0) + t)*.5;
        const far = (.35*travel+.65*travel*travel);
        g.setAttribute('transform','translate(180 '+(85+181*far)+') scale('+(.27+.73*far)+')');
      });
      canvas.style.left = (20+x*30)+'%';
    }
    function setup() {
      const next = course[turn];
      rows.forEach((g,i)=>{
        const gate = course[turn+i];
        g.style.display = gate ? '' : 'none';
        if (!gate) return;
        [...g.children].forEach((el,j)=>{
          el.firstElementChild.style.display = gate.lane===j?'none':'';
          el.lastElementChild.style.display = gate.lane===j?'':'none';
        });
      });
      elapsed = 0;
      projection();
      mode.setAttribute('aria-pressed',String(slow));
      mode.textContent = slow?'Por tramos ✓':'Por tramos';
      mode.disabled = running || clock.reduced.matches;
      ui.info('Paso '+(turn+1)+' / 10',passed+' limpios',turn/10);
      ui.hint(!running ? 'Elige el carril entre banderas. '+(slow?'Cada toque avanza un tramo.':'Luego desliza para girar. Por tramos te deja pensar sin reloj.') :
        'Siguiente paso · '+names[next.lane]+'.');
    }
    function resolve() {
      const ok = Math.abs(x-course[turn].lane)<.43;
      ui.cue(ok,350+40*turn);
      ui.wake(x-1,ok);
      if (ok) passed++;
      board.dataset.gate = ok?'pass':'miss';
      clock.later(()=>delete board.dataset.gate,280);
      if (++turn<10) { setup(); return true; }
      ui.info('Meta',passed+' limpios',1);
      ui.hint(passed>=9?'Llegáis juntos al final de la garganta.':'Toma la siguiente curva al pasar entre las banderas.');
      ui.wake(0,passed>=8);
      clock.later(()=>ui.finish(passed/10,passed+' de 10 pasos limpios. Mira la abertura del fondo para anticipar la curva.'),850);
      return false;
    }
    function frame(_,dt) {
      if (clock.reduced.matches) slow = true;
      if (slow) { setup(); return false; }
      x += clamp(target-x,-dt*5.2,dt*5.2);
      elapsed += dt*1000;
      projection();
      return elapsed<course[turn].duration || resolve();
    }
    function steer(n) {
      if (turn===course.length) return;
      running = true;
      mode.disabled = true;
      target = n;
      ui.wake(n-1);
      names.forEach((_,i)=>buttons.children[i].setAttribute('aria-pressed',String(i===n)));
      if (slow) { x = n; projection(); resolve(); }
      else {
        ui.hint('Paso libre · '+names[course[turn].lane]+'. Sigue las banderas.');
        ui.motion(frame);
      }
    }
    function press(px) { steer(clamp(Math.floor(px/120),0,2)); }
    function move(px) {
      if (!slow && clamp(Math.floor(px/120),0,2)!==target) press(px);
    }
    function control(action) {
      if (action==='mode') { if (!running) { slow=!slow; setup(); } }
      else steer(Number(action));
    }
    function key(k) {
      const lane = {ArrowLeft:0,ArrowUp:1,ArrowRight:2,'1':0,'2':1,'3':2}[k];
      if (lane!==undefined) { steer(lane); return true; }
    }
    return {start(){setup();focus(buttons.firstElementChild);},control,press,move,key};
  }

  // Tiro de orilla · se marca el punto al que se lanzaría sin viento.
  // El penacho sobre el agua muestra el desvío de esa fuerza en la caída.
  function throwCone(ui) {
    const {board,buttons,clock} = ui;
    board.innerHTML = svg(`
      <g stroke="#c1dfce" opacity=".29" stroke-width="1.5">
        <path d="M29 79h18m5 0h8M141 111h35M194 194h67m7 0h6M61 215h32M40 166h19m13 0h4M302 89h43m-25 55h14M30 252h68M284 239h39"/>
      </g>
      <g class="drill-raft">
        <ellipse rx="39" ry="26" fill="#102c34" opacity=".76"/>
        <ellipse rx="39" ry="26" cy="-3" fill="#ad7239" stroke="#ecd48d" stroke-width="3"/>
        <path d="M-34 -11H34M-34 5H34M-27 13H27M-27 -19H27" stroke="#74462c" stroke-width="2"/>
        <ellipse rx="21" ry="14" cy="-3" fill="#284c3c" stroke="#fcf1c5" stroke-width="3"/>
        <ellipse rx="8" ry="5" cy="-3" fill="#f7c476"/>
      </g>
      <g transform="translate(180 40)" class="drill-wind"><path d="M0 -7V7M0 0H63M51 -8 63 0 51 8" stroke="#fce2a3" stroke-width="4"/></g>
      <g class="drill-aim">
        <path stroke="#cae3ce" stroke-dasharray="2 7" stroke-width="2.5"/>
        <path stroke="#f7ce8a" stroke-dasharray="4 7" stroke-width="3"/>
        <g stroke="#fff4dd" stroke-width="2.8">
          <circle r="13" stroke="#293e37" stroke-width="5"/>
          <circle r="13"/><path d="M-21 0H-8M21 0H8M0 -21V-8M0 21V8"/>
        </g>
      </g>
      <path d="M0 300Q122 265 217 287T360 277V320H0" fill="#5a7043"/>
      <path d="M0 315Q116 281 221 301T360 290V320H0" fill="#345636"/>
      <g class="drill-splash"><ellipse rx="21" ry="12" stroke="#c1eee0" stroke-width="2.5"/><ellipse rx="9" ry="5" stroke="#ffe8b6" stroke-width="2"/></g>
      <ellipse class="drill-shadow" rx="13" ry="5" fill="#071c1f" opacity=".65"/>
      <g class="drill-cone">
        <path d="M1 -20Q19 -4 10 12Q0 24 -10 12Q-19 -5 1 -20Z" fill="#ae6a38" stroke="#392c23" stroke-width="2"/>
        <path d="M-6 -9 0 -5 6 -10M-10 -2 0 4 10 -3M-8 7 0 13 9 6" stroke="#f0c07e" stroke-width="3"/>
      </g>`);
    const raftArt = ui.$('.drill-raft'), aim = ui.$('.drill-aim'), cone = ui.$('.drill-cone');
    const wind = ui.$('.drill-wind'), shadow = ui.$('.drill-shadow'), splash = ui.$('.drill-splash');
    buttons.innerHTML = [['left','←','Apuntar más a la izquierda'],['up','↑','Aumentar fuerza'],
      ['down','↓','Reducir fuerza'],['right','→','Apuntar más a la derecha'],['shoot','Lanzar','Lanzar']].map(([key,text,title])=>
        `<button data-control="${key}" aria-label="${title}">${text}</button>`).join('');
    let round=0,target,x,y,flight,score=0,landed=0;
    function pose(t) {
      const p=shot(x,y,target.wind,t);
      shadow.setAttribute('transform','translate('+p.x+' '+p.y+')');
      cone.setAttribute('transform','translate('+p.x+' '+(p.y-p.height)+') rotate('+(t*330)+')');
    }
    function adjust(px,py) {
      if (flight) return;
      x = clamp(px,22,338);
      y = clamp(py,65,247);
      const projected = shot(x,y,target.wind,1), shift = projected.x-x;
      const pct = Math.round((290-y)/2.25);
      ui.info('Tiro '+(round+1)+' / 5','Fuerza '+pct+' %',round/5);
      const direction = target.wind>0?'la derecha':'la izquierda';
      ui.hint(!target.wind?'Toca el centro de la balsa para fijar la fuerza y la dirección. Después lanza.':
        'Viento hacia '+direction+'. Corrige en sentido contrario la longitud de la flecha.');
      aim.firstElementChild.setAttribute('d','M180 290L'+x+' '+y);
      aim.children[1].setAttribute('d','M180 290Q'+((x+180)/2)+' '+((y+290)/2-96*(290-y)/180)+' '+x+' '+y);
      aim.lastElementChild.setAttribute('transform','translate('+x+' '+y+')');
      wind.setAttribute('transform','translate(180 35) scale('+shift/63+' 1)');
      label(buttons.lastElementChild,'Lanzar. Fuerza '+pct+' por ciento. Ajuste horizontal '+Math.round(x-180)+'. Objetivo '+Math.round((290-target.y)/2.25)+' por ciento, posición '+(target.x-180)+'. Desvío '+Math.round(shift)+'.');
      ui.wake((x-180)/144);
    }
    function start() {
      target = raft(round,ui.record>=85);
      splash.style.display = 'none';
      const size = target.width/39;
      raftArt.setAttribute('transform','translate('+target.x+' '+target.y+') scale('+size+')');
      for (const b of buttons.children) b.disabled=false;
      aim.style.display = '';
      wind.style.display = target.wind ? '' : 'none';
      flight = false;
      adjust(180,216);
      pose(0);
      focus(buttons.lastElementChild);
    }
    function land() {
      const p = shot(x,y,target.wind,1);
      const points = accuracy(p,target);
      score += points;
      const ok = points>=.85;
      splash.setAttribute('transform','translate('+p.x+' '+p.y+')');
      splash.style.display = '';
      if (ok) landed++;
      ui.cue(ok);
      ui.info('Tiro '+(round+1)+' / 5',landed+' en la balsa',(round+1)/5);
      const dx=p.x-target.x,dy=p.y-target.y;
      const tip = Math.abs(dx)>Math.abs(dy)*1.5 ? (dx>0?'Se desvió a la derecha.':'Se desvió a la izquierda.') :
        (dy>0?'Faltó impulso.':'Demasiado impulso.');
      ui.hint(points===1?'En el centro de la balsa.':ok?'Sobre el borde de la balsa.':tip);
      clock.later(()=>{
        if (++round<5) start();
        else ui.finish(score/5,landed+' de 5 en la balsa. Los tiros largos acumulan más desvío.');
      },1040);
    }
    function control(action) {
      if (flight) return;
      const step = {left:[-9,0],right:[9,0],up:[0,-9],down:[0,9]}[action];
      if (step) return adjust(x+step[0],y+step[1]);
      flight = true;
      for (const b of buttons.children) b.disabled=true;
      aim.style.display = 'none';
      ui.wake((x-180)/144,true);
      const start = clock.now(), duration = 1000*shot(x,y,target.wind,1).seconds;
      IB.beep(315);
      ui.motion(t=>{
        const progress = clock.reduced.matches ? 1 : unit((t-start)/duration);
        pose(progress);
        if (progress>=1) land();
        return progress<1;
      });
    }
    function key(k) {
      const arrow = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[k];
      if (arrow) { control(arrow); return true; }
    }
    return {start,control,press:adjust,move:adjust,key};
  }

  IB.disciplinas = [
    ['memoria', 'Paso de niebla', 'mente', 'Memoriza la senda y cruza el río.', fog],
    ['precision', 'Garganta', 'agilidad', 'Esquiva las rocas entre banderas.', gorge],
    ['logica', 'Cortavientos', 'defensa', 'Frena varias rachas en sus cruces.', shelter],
    ['fuerza', 'Tiro de orilla', 'fuerza', 'Compensa el viento al lanzar la piña.', throwCone]
  ].map(([id,nombre,stat,desc,build])=>{
    const game = {id,nombre,stat,icon:id,desc};
    game.play = (box,finish,c)=>play(game,build,box,finish,c);
    return game;
  });
})();
