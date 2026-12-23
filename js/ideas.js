// Dibujos articulados del cuaderno. Coordenadas de 400 × 400, con el
// suelo en y=366. La vista se encarga de la resolución de cada pantalla.
(function(){
  const dreams=IB.dreams={};
  dreams.kit=ctx=>{
    function paint(shape,fill,stroke,width) {
      if(fill) {
        ctx.fillStyle=fill;
        ctx.fill(shape);
      }
      if(stroke && width>0) {
        ctx.strokeStyle=stroke;
        ctx.lineWidth=width;
        ctx.stroke(shape);
      }
    }
    function path(svg,fill,stroke='#38212a',width=1.6) {
      paint(typeof svg==='string'?new Path2D(svg):svg,fill,stroke,width);
    }
    function line(svg,color,width=1) {
      path(svg,null,color,width);
    }
    function oval(cx,cy,rx,ry,fill,stroke=null,width=1.5,angle=0) {
      const curve=new Path2D();
      curve.ellipse(cx,cy,rx,ry,angle,0,Math.PI*2);
      paint(curve,fill,stroke,width);
    }
    function group(x,y,angle,sx,sy,draw) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(sx,sy);
      draw();
      ctx.restore();
    }
    function linear(x1,y1,x2,y2,...colors) {
      const g=ctx.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function shadow(x,y,rx,ry,opacity=.28) {
      group(x,y,0,rx,ry,()=>{
        ctx.globalAlpha*=opacity;
        const g=ctx.createRadialGradient(0,0,0,0,0,1.04);
        g.addColorStop(0,'#2d1f24');
        g.addColorStop(.52,'#392323b5');
        g.addColorStop(1,'#482a2000');
        oval(0,0,1.04,1.04,g);
      });
    }
    ctx.lineJoin=ctx.lineCap='round';
    return {ctx,path,line,oval,group,linear,shadow};
  };
})();

// Estudios de silueta. Se pueden probar sin una partida y no se guardan
// como evoluciones. Cada rectángulo identifica un dibujo de la lámina.
(function(){
  const speciesNames={lince:'Lince',buho:'Búho',toro:'Toro'};
  const sketches={
    lince:[
      ['Alisca','Revolotear','Atrapa las corrientes de aire con sus orejas de hoja.',[15,9,408,389]],
      ['Foscal','Saltar','Sus dos colas se encienden al tomar impulso.',[11,416,395,355]],
      ['Siroco','Ondular','Teje remolinos entre los riscos con su cola de abanico.',[16,789,375,444]]
    ],
    buho:[
      ['Campanela','Aletear','Sus plumas de campana repican al caer la noche.',[432,15,365,383]],
      ['Veluria','Planear','Se desliza entre las encinas sin rozar una sola hoja.',[410,413,407,358,'0 0,100% 0,100% 47%,81% 100%,0 100%']],
      ['Altaira','Iluminar','Cada pluma de su corona guarda la luz de una estrella.',[416,783,332,449]]
    ],
    toro:[
      ['Bellotauro','Brincar','Esconde una encina entera bajo su pequeña cresta.',[834,16,402,384]],
      ['Caldrón','Golpear','Cuando golpea el suelo, el basalto deja ver la lava.',[780,418,472,362,'13% 0,100% 0,100% 100%,0 100%,0 56%']],
      ['Robledán','Despertar','Sus astas de roble agitan las hojas de toda la dehesa.',[752,788,491,446]]
    ]
  };
  // Apariencia local independiente de la partida y de la evolución.
  const key='iberis_arte_v1';
  let chosen={};
  try {
    const data=JSON.parse(localStorage.getItem(key));
    for(const id of Object.keys(sketches)) if([-1,0,1,2,3,4,5].includes(data?.[id])) chosen[id]=data[id];
  } catch { /* En navegación privada se puede elegir durante la sesión. */ }
  // -1 conserva el modelo clásico, 0..2 el relieve y 3..5 el nuevo 3D.
  IB.papelChoice=id=>chosen[id]>=0 && chosen[id]<3?chosen[id]:null;
  IB.miniChoice=id=>chosen[id]===undefined?0:chosen[id]>=3?chosen[id]-3:null;
  IB.setMini=(id,style)=>{
    if(!Object.hasOwn(sketches,id) || ![-1,0,1,2].includes(style)) return;
    saveStyle(id,style===-1?-1:3+style);
  };
  function choose(id,index) {
    saveStyle(id,chosen[id]===index?-1:index);
  }
  function saveStyle(id,index) {
    chosen[id]=index;
    try { localStorage.setItem(key,JSON.stringify(chosen)); }
    catch { /* La selección sigue en memoria. */ }
  }
  const pageSize=1254;
  function paper([x,y,w,h,clip]) {
    const k=100/Math.max(w,h);
    const crop=clip?'clip-path:polygon('+clip+');':'';
    return `<span class="idea-paper"><span style="width:${w*k}%;height:${h*k}%;${crop}">
      <img alt="" draggable="false" src="${IB.sheet||'img/bocetos.png'}"
        style="width:${pageSize*100/w}%;left:${-100*x/w}%;top:${-100*y/h}%"></span></span>`;
  }
  const glyph=path=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const pen=glyph('M4 15L16 3Q17 2 18 3L21 6Q22 7 21 8L9 20L3 21Z M14 5L19 10 M4 15L9 20');
  const spark=glyph('M10 4Q10 13 2 14Q10 15 10 22Q11 15 18 14Q11 13 10 4Z M19 2V8M16 5H22');
  const play=glyph('M6 4L20 12L6 20Z');

  IB.ideas=(box,initial,back,companion)=>{
    let animal=Object.hasOwn(sketches,initial)?initial:'lince', variant=IB.papelChoice(animal)??1, onPaper=false, previous=false;
    box.innerHTML=`<section class="ideas" aria-label="Bocetos vivos">
      ${back?'<button class="idea-back" aria-label="Volver a evoluciones">'+glyph('M20 12H4 M11 5L4 12L11 19')+'</button>':''}
      <h2>Bocetos vivos</h2>
      <div class="idea-tabs" role="group" aria-label="Animal de origen">
        ${Object.entries(speciesNames).map(([id,name])=>`<button data-base="${id}">${name}</button>`).join('')}
      </div>
      <div class="idea-stage">
        <button class="idea-actor"><canvas width="840" height="840"></canvas><span class="idea-plate"></span></button>
        <button class="idea-mode"></button>
        <button class="idea-compare"></button>
      </div>
      <div class="idea-info">
        <h3 aria-live="polite"></h3>
        <button class="idea-action"></button>
        <p></p>
      </div>
      <div class="idea-forms" role="group" aria-label="Elegir criatura">
        ${[0,1,2].map(i=>`<button data-form="${i}"></button>`).join('')}
      </div>
      <button class="idea-choose" hidden></button>
      <p class="idea-notice" hidden>Este dispositivo muestra la animación anterior. El relieve necesita WebGL 2.</p>
    </section>`;
    const find=selector=>box.querySelector(selector);
    const root=find('.ideas'), scene=find('.idea-stage'), actor=find('.idea-actor');
    const mode=find('.idea-mode'), trigger=find('.idea-action'), plate=find('.idea-plate');
    const forms=box.querySelectorAll('[data-form]'), tabs=box.querySelectorAll('[data-base]');
    const compare=find('.idea-compare'), use=find('.idea-choose'), notice=find('.idea-notice');
    IB.papel?.preload();
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=find('canvas'), ctx=canvas.getContext('2d'), d=IB.dreams.kit(ctx);
    const k=canvas.width/460;
    ctx.setTransform(k,0,0,k,k*30,k*30);
    let frame=0, last=0, clock=0, start=null, nextBlink=2.1;
    let lookX=0, lookY=0, px=0, py=0, focusUntil=-1;
    function choiceLabel() {
      const current=IB.papelChoice(animal)===variant;
      const label=companion===animal?'Usar a '+sketches[animal][variant][0]+' en Cuidar':
        'Guardar para Cuidar · '+speciesNames[animal];
      use.textContent=current?'Volver al modelo original':label;
      use.setAttribute('aria-pressed',String(current));
      use.hidden=!back || !current && (!IB.papel || IB.papel.unavailable);
      use.disabled=previous && !onPaper && !current;
      if(use.disabled) use.textContent='Solo se puede guardar el relieve';
    }
    function frameAt(now) {
      frame=0;
      if(onPaper || document.hidden || IB.paused) return;
      const still=motion.matches && start===null;
      // Limitar el dibujo continuo en pantallas de alta frecuencia. Los
      // movimientos se calculan en segundos, incluso al perder fotogramas.
      const fps=IB.frameRate(start!==null || clock<focusUntil);
      if(last && now-last<1000/fps-1 && !still) {
        frame=requestAnimationFrame(frameAt);
        return;
      }
      const dt=last?Math.min(.075,(now-last)/1000):0;
      last=now;
      clock+=dt;
      let action=0;
      if(start!==null) {
        action=(clock-start)/1.65;
        if(action>=1) { action=0; start=null; }
      }
      const t=motion.matches?0:clock, following=clock<focusUntil;
      const gaze=.46*Math.sin(t*1.17)+.25*Math.sin(t*.51);
      const ease=1-Math.exp(-dt*7);
      lookX+=((following?px:gaze)-lookX)*ease;
      lookY+=((following?py:.27*Math.sin(t*1.63))-lookY)*ease;
      if(t>nextBlink+.2) nextBlink=t+2.35+Math.random()*3;
      const blink=Math.max(0,1-Math.abs(t-nextBlink)/.113);
      const yaw=.68*lookX+.155*Math.sin(t*1.26-.6);
      ctx.clearRect(-30,-30,460,460);
      const pose={t,lookX,lookY,yaw,blink,action,pulse:Math.sin(Math.PI*action),still};
      const volume=!previous && IB.papel?.draw(ctx,animal,variant,pose);
      const waiting=IB.papel && !IB.papel.ready && !IB.papel.unavailable;
      if(!volume) IB.dreams[animal](d,variant,pose);
      const style=volume?'relieve':'trazo';
      const fallback=!!IB.papel?.unavailable;
      if(actor.dataset.paint!==style || notice.hidden===fallback) {
        actor.dataset.paint=style;
        notice.hidden=!fallback;
        compare.hidden=!notice.hidden || !IB.papel;
        choiceLabel();
      }
      if(!motion.matches || start!==null || waiting) frame=requestAnimationFrame(frameAt);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      last=0;
      if(!document.hidden && !onPaper) frame=requestAnimationFrame(frameAt);
    }
    function show() {
      const [name,verb,story,bounds]=sketches[animal][variant];
      start=null;
      focusUntil=-1;
      lookX=lookY=0;
      root.dataset.origin=animal;
      find('h3').textContent=name;
      find('p').textContent=story;
      trigger.innerHTML=spark+verb;
      scene.style.backgroundImage=onPaper?'none':`url("${IB.scene(animal)}")`;
      mode.innerHTML=onPaper?play+'Animar':pen+'Boceto';
      compare.hidden=onPaper || !IB.papel || IB.papel.unavailable;
      compare.textContent=previous?'Ver relieve':'Ver anterior';
      compare.setAttribute('aria-pressed',String(previous));
      notice.hidden=onPaper || !IB.papel?.unavailable;
      choiceLabel();
      actor.setAttribute('aria-label',onPaper?'Animar a '+name:name+' · '+verb);
      canvas.hidden=onPaper;
      plate.hidden=!onPaper;
      plate.innerHTML=onPaper?paper(bounds):'';
      for(const b of tabs) b.setAttribute('aria-pressed',b.dataset.base===animal);
      for(const b of forms) b.setAttribute('aria-pressed',Number(b.dataset.form)===variant);
      refresh();
    }
    function select(id) {
      animal=id;
      forms.forEach((b,i)=>{
        const [name,,,bounds]=sketches[id][i];
        b.innerHTML=paper(bounds)+'<span>'+name+'</span>';
      });
      show();
    }
    function gesture() {
      if(onPaper) { onPaper=false; show(); }
      if(start===null) start=clock;
      refresh();
    }
    actor.onpointermove=actor.onpointerdown=e=>{
      if(onPaper || motion.matches) return;
      const rect=actor.getBoundingClientRect();
      px=Math.max(-1,Math.min(1,2*(e.clientX-rect.left)/rect.width-1));
      py=Math.max(-1,Math.min(1,2*(e.clientY-rect.top)/rect.height-1));
      focusUntil=clock+1.5;
    };
    actor.onclick=trigger.onclick=gesture;
    use.onclick=()=>{ choose(animal,variant); IB.refreshPortraits(); previous=onPaper=false; show(); };
    compare.onclick=()=>{ previous=!previous; show(); };
    mode.onclick=()=>{ onPaper=!onPaper; show(); };
    forms.forEach((b,i)=>b.onclick=()=>{ variant=i; show(); });
    tabs.forEach(b=>b.onclick=()=>select(b.dataset.base));
    if(back) find('.idea-back').onclick=()=>back(animal);
    document.addEventListener('visibilitychange',refresh);
    document.addEventListener('iberis:resume',refresh);
    motion.addEventListener('change',refresh);
    IB.papel?.events.addEventListener('change',refresh);
    select(animal);
    return ()=>{
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',refresh);
      document.removeEventListener('iberis:resume',refresh);
      motion.removeEventListener('change',refresh);
      IB.papel?.events.removeEventListener('change',refresh);
    };
  };
})();
