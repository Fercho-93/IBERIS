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
    const count=s.environment.quality?.motes??flecks.length;
    for(let i=0;i<count;i++) {
      const p=flecks[i];
      const phase=t*p.speed+p.phase;
      const x=w*(.5+.49*sin(phase*.17)+.075*cos(phase*.95));
      const y=h*(.53+.33*cos(phase*.27+p.phase)+.047*sin(phase*1.67));
      if(x< -18 || x>w+18 || y< -18 || y>h+18) continue;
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

  // Semillas, hojas o pétalos. Cada pieza cae hacia un punto fijo del
  // terreno. Si el animal pasa por detrás, la pieza le cruza por delante.
  function drift(back,front,s,i) {
    const {w,h,t,owl,bull,base}=s;
    const {oval}=IB.sceneArt;
    const {warm,night,travel}=s.environment;
    const period=10.4+i*1.83;
    const f=(t/period+i*.279+.172)%1;
    const rise=unit(f/.78), fall=.87*rise+.13*rise*rise;
    const end=base+(.058-.059*i)*h;
    const z=1.08-.137*i;
    const sway=sin(14*rise+i)*.047+cos(23*rise)*.009;
    const dx=(.19+.108*z)*fall+.039*sin(travel*1.9+i)*sin(PI*rise);
    const start=bull?.45+i*.14:.036+i*.133;
    const x=w*(start+sway+dx);
    const y=end*fall+.061*h*(1-fall)+5*sin(26*rise)*sin(PI*rise);
    const wave=s.spread*unit(1-abs(s.x-x)/s.size);
    const step=s.weight*unit(1-abs(s.x-x)/(.5*s.size))*unit(1-abs(end-s.ground)/(.16*s.size));
    const air=wave*unit(1-abs(y-s.ground+s.flight)/s.size)+step*fall;
    const ctx=end>s.ground?front:back;
    const opacity=(1-.54*night)*unit(f*9)*unit((1-f)*9);
    const v=x+air*(x-s.x)*.46, u=y-air*(12+7*sin(t*4.1));
    if(fall>.66) {
      back.globalAlpha=.31*opacity*unit((fall-.66)*3.);
      oval(back,v-(end-u)*s.environment.sunX,end,5*z,1.3*z,'#3b4634');
      back.globalAlpha=1;
    }
    ctx.save();
    ctx.translate(v,u);
    ctx.rotate((1-.87*rise**5)*sin(t*2.39+i)*1.76-i*.29);
    const turn=.24+.76*abs(cos(t*2.14+i));
    ctx.scale(z,z*(rise===1?.4:turn));
    ctx.globalAlpha=opacity;
    if(bull) {
      oval(ctx,0,0,1.2,5.2,night>.5?'#9fa0a8':'#e7bd53',.53);
      oval(ctx,3,-4,.71,6,night>.5?'#c6c1bd':'#ffeaba',.63);
    } else if(owl) {
      ctx.beginPath();ctx.moveTo(-5.4,0);
      ctx.quadraticCurveTo(-.41,-5.4,6.4,.31);
      ctx.quadraticCurveTo(1.21,4.76,-5.4,0);
      ctx.fillStyle=night>.5?'#8f9365':'#b9bc51';
      ctx.fill();
      ctx.beginPath();ctx.moveTo(-7.3,.16);ctx.lineTo(5,0);
      ctx.lineWidth=.64;ctx.strokeStyle='#ffdc7f';ctx.stroke();
    } else {
      ctx.beginPath();ctx.moveTo(-5,.61);
      ctx.quadraticCurveTo(1.3,-5.8,5.1,-1.7);
      ctx.lineTo(4.44,-.13);ctx.lineTo(5.5,.4);
      ctx.quadraticCurveTo(3.21,4.47,-5,.61);
      ctx.fillStyle=night>.5?'#9cafd1':warm>.5?'#ffd3ac':'#ffdfd3';
      ctx.fill();
      oval(ctx,-.7,1.23,3.8,.85,night>.5?'#81689a':'#efa0a2',.11);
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
    const meter=still?null:IB.frameMeter?.(stage);
    let spark;
    const destroy=()=>{
      meter?.remove();
      spark?.remove();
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
    const banner=stage.id==='stage' && document.getElementById('companion');
    const expand=stage.querySelector('.scene-expand');
    function ceiling() {
      const bar=banner || (expand?.getAttribute('aria-expanded')==='true' && expand);
      return bar ? bar.offsetTop+bar.offsetHeight+3 : 0;
    }
    const budget=IB.frameBudget();
    let lastSize,last,dimensions,low=false,strip=false,redraw=true;
    let paintedAt,lastMarker,stripKey;
    function clearGround(s,key){
      // El terreno jugable recorre el 16 % de la altura. Dejar holgura
      // para el radio de la sombra, las pezuñas y la tierra levantada.
      const {w,h,base,width}=s;
      const margin=Math.ceil(width*.17+10);
      const top=Math.max(0,Math.floor(base-.16*h)-margin);
      const height=Math.min(h,base+margin)-top;
      if(stripKey!==key){
        resizeLayer(front,w,height,1);
        front.canvas.style.top=top+'px';
        front.canvas.style.height=height+'px';
        front.setTransform(1,0,0,1,0,-top);
        stripKey=key;
      }
      front.clearRect(0,top,w,height);
    }
    const changed=()=>!dimensions || dimensions.w!==stage.clientWidth ||
      dimensions.h!==stage.clientHeight || dimensions.ceiling!==ceiling() || scenery.ready();
    function prepare(s) {
      const {w,h}=s;
      const quality=budget(still?0:s.dt,s.frameRate);
      const dpr=Math.min(window.devicePixelRatio || 1,quality.background);
      meter?.sample(s.elapsed,s.frameRate,s.mini?quality.model:Math.round(w*dpr));
      const key=[w,h,dpr,s.base,s.width].join('/');
      if(!still) {
        low=quality.layers===1;
        const useStrip=low && !!s.mini;
        // En el nivel bajo sólo la franja de pisadas necesita seguir al
        // personaje en cada cuadro. Un toque siempre actualiza el indicador.
        redraw=!useStrip || !strip || key!==lastSize || s.marker!==lastMarker ||
          s.t-paintedAt>=1/15-.001 || scenery.ready();
        if(strip!==useStrip){
          strip=useStrip;
          front.canvas.classList.toggle('ground-strip',strip);
          front.canvas.removeAttribute('style');
          stripKey=null;
        }
        if(plate.canvas.hidden!==low) plate.canvas.hidden=low;
        if(front.canvas.hidden!==(low && !strip)) front.canvas.hidden=low && !strip;
        const density=Math.min(dpr,quality.layers);
        if(redraw){
          resizeLayer(back,w,h,density);
          back.clearRect(0,0,w,h);
        }
        if(strip) clearGround(s,key);
        else if(!low){
          resizeLayer(front,w,h,density);
          front.clearRect(0,0,w,h);
        }
      }
      resizeLayer(plate,w,h,dpr);
      const env=s.environment=IB.sceneLight(s,still?null:last,stage.classList.contains('night'));
      env.target=back;
      env.low=low;
      env.quality=quality;
      env.coarse=low || s.size*dpr<260 || s.depth>.76;
      if(!still && env.night>.01) env.firefly=IB.firefly(s,env.night);
      last=env;
      if(still) dimensions={w,h,ceiling:s.ceiling};
      if(!redraw) return;
      const elapsed=paintedAt===undefined?s.dt:Math.min(.16,s.t-paintedAt);
      scenery.prepare(plate,back,s,dpr,key!==lastSize,elapsed);
      paintedAt=s.t;
      lastMarker=s.marker;
      lastSize=key;
    }
    function frame(s) {
      if(strip) soil(front,front,s);
      else soil(back,low?back:front,s);
      if(redraw) compose(s,low?back:front);
    }
    function compose(s,front) {
      const perches=flowers(front,s);
      if(!still) {
        const count=low?1:s.bull?2:s.owl?3:5;
        for(let i=0;i<count;i++) drift(back,front,s,i);
        visitor(back,front,s,perches);
        motes(back,front,s,flecks);
        const fly=s.environment.firefly;
        if(fly) {
          // Un punto en primer plano incluso si el dispositivo compone
          // la pradera en una única capa detrás del animal.
          if(!spark) {
            spark=document.createElement('span');
            spark.className='habitat-firefly';
            spark.setAttribute('aria-hidden','true');
            stage.append(spark);
          }
          spark.style.transform='translate('+fly.x+'px,'+fly.y+'px)';
          spark.style.opacity=fly.power;
          back.globalAlpha=fly.power*unit(1.25-(fly.floor-fly.y)*2.7/s.width);
          IB.sceneArt.glow(back,fly.x,fly.floor,s.width*.189,s.width*.038,'#ffb32a9a');
          back.globalAlpha=1;
        } else if(spark) {
          spark.remove();
          spark=null;
        }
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
    return {prepare,frame,destroy,slope,ceiling,changed};
  };
})();
