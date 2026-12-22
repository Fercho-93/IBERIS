// El hábitat se compone a ambos lados de la criatura. El terreno recibe
// la proyección 3D entre prepare() y frame(), con un único reloj de escena.
(function () {
  const {sin,cos,abs,exp,PI}=Math;
  const unit=x=>Math.max(0,Math.min(1,x));

  IB.daylight=hour=>hour<6 || hour>=21?'noche':hour<9 || hour>=18?'dorado':'dia';

  function layer(stage,side) {
    const canvas=document.createElement('canvas');
    canvas.className='habitat-'+side;
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(ctx) stage.append(canvas);
    return ctx;
  }

  function resizeLayer(ctx,w,h,dpr) {
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
    if(ctx.canvas.width===cw && ctx.canvas.height===ch) return;
    ctx.canvas.width=cw;
    ctx.canvas.height=ch;
    ctx.setTransform(cw/w,0,0,ch/h,0,0);
  }

  function wings(ctx,p,s,rest) {
    const {oval}=IB.sceneArt;
    const {t,bull}=s;
    const dusk=s.environment.night>.48;
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.rotate(.17*sin(t*4.3)-.19*s.dir);
    ctx.scale(.77,.77);
    const beat=abs(sin(t*(bull?38:14.6)+.76*cos(4.4*t)));
    const open=(1-rest)*(.21+.79*beat)+rest*(.67+.27*sin(t*3));
    if(bull && !dusk) {
      oval(ctx,0,0,2.1,4.4,'#56361e');
      oval(ctx,0,1.3,1.98,1.12,'#ffc752');
      oval(ctx,0,-1.47,1.91,.73,'#ffd164');
      for(const d of [-1,1]) oval(ctx,d*3.51*open,-1.83,1.81,5.04,'#fffada97',d*.94*open);
    } else {
      ctx.save();
      ctx.scale(open,1);
      for(const d of [-1,1]) {
        oval(ctx,d*4.9,3.55,4.74,5.08,dusk?'#b4b1b1':'#492524',-d*.71);
        oval(ctx,d*4.4,3.53,3.78,4.08,dusk?'#ede2c2':'#cd5827',-d*.71);
        ctx.beginPath(); ctx.moveTo(0,2);
        ctx.bezierCurveTo(d*2,-6,d*11,-14,d*13,-11);
        ctx.bezierCurveTo(d*14,-2,d*8,6,0,2);
        ctx.fillStyle=dusk?'#bbb5c9':'#40242a';
        ctx.fill();
        oval(ctx,d*5.56,-3.14,3.12,6.45,dusk?'#fff5d8':'#f39c29',d*.77);
        for(let i=0;i<3;i++) oval(ctx,d*(10.3+i*.72),-9.86+i*2.63,.67,.91,'#fff5d3');
        oval(ctx,d*5.34,-3.92,.36,5.8,'#5b332b73',d*.72);
      }
      ctx.restore();
      oval(ctx,0,0,1.14,5.36,dusk?'#bdb3b5':'#3e2e29');
    }
    ctx.restore();
  }

  // El insecto visita dos flores, se posa y levanta el vuelo al acercarse
  // el animal. La mirada usa la posición visible del fotograma anterior.
  function visitor(back,front,s,perches) {
    const {w,h,t,owl,bull,ground,size,moving}=s;
    const {night}=s.environment;
    const {glow,oval}=IB.sceneArt;
    const cycle=(t+1.96)/(bull?6.6:8.42);
    const dir=Math.floor(cycle)%2;
    const a=perches[dir]||{x:w*(dir?.9:.1),y:ground-h*.14};
    const b=perches[1-dir]||{x:w*(dir?.1:.9),y:ground-h*.15};
    const approach=unit((cycle%1-.1)/.8);
    const f=approach*approach*(3-2*approach);
    const arc=sin(f*PI);
    const summit=Math.max(s.ceiling+19,ground-size*(bull?.77:1.04));
    const bx=a.x+(b.x-a.x)*f+arc*(16*sin(t*3.4)+7*cos(t*5));
    const by=a.y+(b.y-a.y)*f;
    const lift=moving?unit(1-abs(bx-s.x)/(.61*size)):0;
    const rest=(1-unit(arc*6))*(1-lift);
    const y=by+(summit-by)*arc+arc*(14*sin(4.3*t)+17*cos(t*1.54))-lift*(1-arc)*size*.47;
    const p=s.butterfly??={x:bx,y};
    const lag=1-exp(-s.dt*6.8);
    p.x=IB.clamp(p.x+(bx-p.x)*lag,11,w-11);
    p.y=IB.clamp(p.y+(y-p.y)*lag,9,h-9);
    const ctx=rest>.27?front:back;
    if(owl) {
      ctx.globalAlpha=.61+.34*sin(t*3.65);
      glow(ctx,p.x,p.y,11,11,'#ffec80');
      oval(ctx,p.x,p.y,1.43,1.46,'#fff5c3');
    } else {
      ctx.globalAlpha=.95-.29*night;
      wings(ctx,p,s,rest);
    }
    ctx.globalAlpha=1;
  }

  function motes(back,front,s,flecks) {
    const {t,w,h,owl}=s;
    const {night,warm}=s.environment;
    const {glow,oval}=IB.sceneArt;
    for(const p of flecks) {
      const phase=t*p.speed+p.phase;
      const x=w*(.5+.49*sin(phase*.17)+.075*cos(phase*.95));
      const y=h*(.53+.33*cos(phase*.27+p.phase)+.047*sin(phase*1.67));
      const fire=p.bright*(owl?.41+.59*night:night+.37*warm);
      const ctx=p.near?front:back;
      ctx.globalAlpha=(.16+.75*Math.max(0,sin(phase*1.95))**2)*(.61+fire*.39);
      if(fire>.1) {
        const r=fire*9.4*p.size;
        glow(ctx,x,y,r,r,'#d0ed76de');
      }
      oval(ctx,x,y,p.size*(.87+.49*fire),p.size,'#fffacc');
      ctx.globalAlpha=1;
    }
  }

  function drift(ctx,s,i) {
    const {w,h,t,owl,bull}=s;
    const {oval}=IB.sceneArt;
    const f=(t/(12+i*4.3)+i*.37)%1;
    const x=w*(.053+i*.28+f*.24)+26*sin(f*12+i);
    const y=h*(.13+.73*f);
    const air=s.spread*Math.max(0,1-abs(s.x-x)/s.size);
    ctx.save();
    ctx.translate(x+air*(x-s.x)*.34,y-air*15);
    ctx.rotate(1.34*sin(t*2.21+i));
    ctx.globalAlpha=(.64-.48*s.environment.night)*Math.min(1,f*9,(1-f)*12);
    if(bull) {
      oval(ctx,0,0,.81,4.9,'#edc576',.53);
      oval(ctx,3,-4,.56,6,'#ffeaba',.63);
    } else {
      ctx.scale(1,.21+.79*abs(cos(t*2.14+i)));
      ctx.beginPath();ctx.moveTo(-5.4,0);
      ctx.quadraticCurveTo(-.41,-5.4,6.4,.31);
      ctx.quadraticCurveTo(1.21,4.76,-5.4,0);
      ctx.fillStyle=owl?'#beb859':'#a7a339';
      ctx.fill();
      ctx.beginPath();ctx.moveTo(-7.3,.16);ctx.lineTo(5,0);
      ctx.lineWidth=.64;ctx.strokeStyle='#ffdc7f';ctx.stroke();
    }
    ctx.restore();
  }

  function marker(front,s) {
    if(!s.marker) return;
    const f=s.t-s.marker.time;
    if(f>=.8) return;
    front.lineWidth=2*(1-f);
    front.strokeStyle='#fff9d6ce';
    front.beginPath();
    front.ellipse(s.marker.x,s.marker.y,6+f*35,3+f*13,0,0,2*PI);
    front.stroke();
  }

  IB.landscape=(stage,species,still=false)=>{
    // Con movimiento reducido se hornea un único fondo estático. No hay
    // reloj de vegetación ni eventos de exploración en esa modalidad.
    const plate=layer(stage,still?'still':'base');
    const back=still?plate:layer(stage,'back'), front=still?plate:layer(stage,'front');
    const destroy=()=>{
      plate?.canvas.remove();
      if(!still) { back?.canvas.remove(); front?.canvas.remove(); }
    };
    if(!plate || !back || !front) { destroy(); return null; }
    let seed=species==='buho'?338:species==='toro'?197:113;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    const soil=IB.soil(random), scenery=IB.scenery(stage,species);
    const flowers=IB.wildflowers(species,random);
    const flecks=Array.from({length:26},(_,i)=>({phase:random()*360,
      speed:.67+random()*.72,bright:i%3===0,near:i%6===0,size:.55+random()*.93}));
    const slope=.185;
    let lastSize,last,dimensions,slow=0,fast=0,low=false;
    const changed=()=>!dimensions || dimensions.w!==stage.clientWidth ||
      dimensions.h!==stage.clientHeight || scenery.ready();
    function prepare(s) {
      const {w,h}=s;
      const dpr=Math.min(window.devicePixelRatio || 1,2);
      resizeLayer(plate,w,h,dpr);
      if(!still) {
        // Adaptar sólo los efectos si hay varios fotogramas lentos. Un
        // cambio de pestaña (dt=0) o una pausa aislada no baja la calidad.
        slow=IB.clamp(slow+(s.dt>.044?1:-1),0,9);
        fast=s.dt>0 && s.dt<.024 ? fast+1 : 0;
        if(slow===9) low=true;
        if(fast>120) low=false;
        if(plate.canvas.hidden!==low) plate.canvas.hidden=front.canvas.hidden=low;
        for(const ctx of low?[back]:[back,front]) {
          resizeLayer(ctx,w,h,Math.min(dpr,low?1:1.75));
          ctx.clearRect(0,0,w,h);
        }
      }
      const env=s.environment=IB.sceneLight(s,still?null:last,stage.classList.contains('night'));
      env.target=back;
      env.low=low;
      last=env;
      if(still) dimensions={w,h};
      const key=[w,h,dpr,s.base].join('/');
      scenery.prepare(plate,back,s,dpr,key!==lastSize);
      lastSize=key;
    }
    function frame(s) {
      // Cuando el compositor va justo se presenta una sola capa de entorno.
      // La hierba que cruza la silueta se sigue resolviendo en profundidad.
      compose(s,low?back:front);
    }
    function compose(s,front) {
      soil(back,front,s);
      const perches=flowers(front,s);
      if(!still) {
        drift(back,s,0);
        drift(back,s,1);
        visitor(back,front,s,perches);
        motes(back,front,s,flecks);
      }
      if(!s.volume && s.environment.night>.01) {
        front.globalAlpha=s.environment.night*.28;
        front.fillStyle='#132858';
        front.fillRect(0,0,s.w,s.h);
        front.globalAlpha=1;
      }
      if(still) scenery.finish(front,s);
      marker(front,s);
    }
    return {prepare,frame,destroy,slope,changed};
  };
})();
