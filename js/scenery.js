// Montañas, arbolado y suelo conservan el encuadre de la ilustración.
// Sólo la lejanía pierde detalle. El primer término permanece en el plano
// de apoyo y no se desliza bajo las patas al seguir al animal con la cámara.
(function () {
  const {sin,cos,abs,exp}=Math;
  const {glow,oval}=IB.sceneArt;
  const unit=x=>Math.max(0,Math.min(1,x));

  function surface(w,h) {
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w);
    canvas.height=Math.ceil(h);
    return canvas.getContext('2d');
  }

  function gradient(ctx,h,stops) {
    const g=ctx.createLinearGradient(0,0,0,h);
    for(const [p,color] of stops) g.addColorStop(p,color);
    return g;
  }

  // La meseta del búho empieza al 69 % de su paisaje. Incluso al fondo
  // del recorrido debe quedar piedra bajo las garras en pantallas altas.
  IB.scenicView=s=>{
    const {w,h,base,owl}=s;
    const floor=owl?.817:.784;
    const fullHeight=Math.max((w+28)*1280/720,(base+6)/floor,h*1.04,
      .16*h/(floor-(owl?.697:.582)));
    const fullWidth=fullHeight*720/1280;
    const anchor=Math.min(floor,(owl?.716:.577)+.302*h/fullHeight);
    const top=IB.clamp(base-fullHeight*anchor,h-fullHeight-1,0);
    return {left:(w-fullWidth)/2,top,fullWidth,fullHeight};
  };

  function focus(img,s,dpr) {
    const view=IB.scenicView(s);
    const {w,h,base,owl}=s;
    const {left,top,fullWidth,fullHeight}=view;
    const margin=12, iw=w+2*margin;
    // Un muestreo a baja resolución da el mismo desenfoque óptico en
    // WebKit y en Chromium, sin depender de filtros CSS por fotograma.
    function sample(scale) {
      const ctx=surface(iw*scale,h*scale);
      ctx.scale(ctx.canvas.width/iw,ctx.canvas.height/h);
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(img,left+margin,top,fullWidth,fullHeight);
      return ctx;
    }
    const hills=sample(.62);
    const field=sample(Math.min(dpr,2));
    const fade=gradient(field,h,[
      [0,'#0001'],[Math.max(0,base/h-.38),'#0001'],
      [Math.max(0,base/h-.235),'#0008'],[base/h-.156,'#000']]);
    // Despejar el centro del valle, manteniendo las copas cercanas enfocadas.
    field.globalCompositeOperation='destination-in';
    field.fillStyle=fade;
    field.fillRect(0,0,iw,h);
    field.globalCompositeOperation='destination-over';
    const sides=field.createLinearGradient(0,0,iw,0);
    sides.addColorStop(0,'#000f');
    sides.addColorStop(owl?.31:.265,'#0000');
    sides.addColorStop(owl?.73:.79,'#0000');
    sides.addColorStop(1,'#000a');
    const edge=sample(1);
    edge.globalCompositeOperation='destination-in';
    edge.fillStyle=sides;
    edge.fillRect(0,0,iw,h);
    field.drawImage(edge.canvas,0,0,iw,h);
    return {hills:hills.canvas,field:field.canvas,view,margin};
  }

  function atmosphere(ctx,w,h) {
    const shade=ctx.createRadialGradient(w*.52,h*.56,0,w*.5,h*.52,Math.hypot(w*.53,h*.55));
    shade.addColorStop(0,'#2d2b3600');
    shade.addColorStop(.58,'#29243800');
    shade.addColorStop(.86,'#17162733');
    shade.addColorStop(1,'#1513266e');
    return {
      shade,
      dusk:gradient(ctx,h,[[0,'#ae7792'],[.46,'#ffb772'],[.79,'#f1bc8a'],[1,'#b67c84']]),
      blue:gradient(ctx,h,[[0,'#213864'],[.32,'#335292'],[.73,'#476db2'],[1,'#324878']]),
      haze:gradient(ctx,h,[[0,'#0e214964'],[.51,'#1b38564a'],[1,'#07193576']]),
      sunset:gradient(ctx,h,[[0,'#cc637137'],[.49,'#ff994629'],[1,'#48264530']]),
      foreground:gradient(ctx,h,[[0,'#36364e00'],[.8,'#39334300'],[1,'#17162156']])
    };
  }

  // Penumbras anchas y finas entre las ramas, atenuadas al tocar el suelo.
  function shafts() {
    const ctx=surface(384,160);
    const g=ctx.createLinearGradient(0,0,384,0);
    for(const [where,alpha] of [[.28,0],[.325,0],[.353,.26],[.36,.1],[.372,.31],
      [.384,.07],[.39,.03],[.413,.63],[.42,.45],[.434,.12],[.45,.53],[.455,.14],
      [.464,0],[.48,.3],[.486,.17],[.494,.09],[.503,0],[.557,0],[.58,.15],[.59,.07],[.612,0]]) {
      g.addColorStop(where,'rgba(255,244,197,'+alpha+')');
    }
    ctx.fillStyle=g;
    ctx.fillRect(0,0,384,160);
    ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=gradient(ctx,160,[[0,'#000a'],[.54,'#000'],[1,'#0000']]);
    ctx.fillRect(0,0,384,160);
    return ctx.canvas;
  }

  function swifts(ctx,s,view,pan) {
    if(s.owl || s.environment.night>.7 || !view) return;
    const {w,h,t,bull}=s;
    const u=((t+2.7)%26)/15;
    if(u>1 || u<=0) return;
    const flightY=view.top+view.fullHeight*(bull?.301:.254);
    if(flightY<0) return;
    for(let i=0;i<5;i++) {
      const x=w*(.94-u*.64)+abs(i-2)*12+pan;
      const y=flightY+sin(t*.72+i*.32)*7+i*4.8;
      if(x<w*.37 || x>w*.93 || y>h*.55) continue;
      const wing=sin(9.4*t+i*.83)*2.1-.65;
      ctx.globalAlpha=.72*unit((x/w-.37)*10)*unit((.93-x/w)*11)*(1-s.environment.night);
      ctx.strokeStyle='#393744';
      ctx.lineWidth=.85;
      ctx.beginPath();
      ctx.moveTo(x-3.7,y+wing);
      ctx.quadraticCurveTo(x-1,y-1.6,x,y);
      ctx.quadraticCurveTo(x+1.6,y-1.6,x+4.4,y+wing);
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  function water(ctx,s,view,pan) {
    if(!view || !s.bull) return;
    const {t}=s;
    const {left,top,fullWidth:w,fullHeight:h}=view;
    for(let i=0;i<25;i++) {
      const x=left+w*(.561+(i*29%37)*.008)+pan;
      const y=top+h*(.512+(i*11%21)*.00096)+.7*sin(t*1.46+i);
      ctx.globalAlpha=(.14+.46*Math.max(0,sin(t*1.85+i*23))**6)*(1-.68*s.environment.night);
      oval(ctx,x,y,1.3+1.2*sin(t*2+i*14),.52,'#fffaca');
    }
    ctx.globalAlpha=1;
  }

  function stars(ctx,s,view,pan) {
    if(!view || s.owl) return;
    const {left,top,fullWidth:w,fullHeight:h}=view;
    for(let i=0;i<92;i++) {
      const u=(i*41%97)/96,v=((i*i*73+19*i+7)%113)/113;
      if(u<.36 && v>.46) continue;
      const y=top+h*(s.bull?.329:.277)*v;
      if(y<0) continue;
      ctx.globalAlpha=s.environment.night*(.53+.31*sin(s.t*1.3+i));
      oval(ctx,left+w*u+pan,y,i%7?.64:1,i%7?.64:1,'#f0fcff');
    }
    ctx.globalAlpha=1;
  }

  IB.scenery=(stage,species)=>{
    const embedded=stage.querySelector('img#'+species);
    const img=embedded||new Image();
    if(!embedded) img.src=IB.scene(species);
    const rays=shafts();
    let cache, colors, last, pan=0;
    function paint(ctx,s) {
      const {w,h,owl}=s;
      const {night,warm,day}=s.environment;
      ctx.clearRect(0,0,w,h);
      if(cache) {
        const {margin,hills,field}=cache;
        ctx.drawImage(hills,-margin+pan,0,w+2*margin,h);
        ctx.drawImage(field,-margin,0,w+2*margin,h);
      }
      if(night+warm>.001) {
        ctx.globalCompositeOperation='multiply';
        if(warm>.001) {
          ctx.globalAlpha=warm;
          ctx.fillStyle=colors.dusk;
          ctx.fillRect(0,0,w,h);
        }
        if(night>.001) {
          ctx.globalAlpha=night;
          ctx.fillStyle=colors.blue;
          ctx.fillRect(0,0,w,h);
        }
        ctx.globalCompositeOperation='source-over';
        ctx.globalAlpha=night;
        ctx.fillStyle=colors.haze;
        ctx.fillRect(0,0,w,h);
        ctx.globalAlpha=warm;
        ctx.fillStyle=colors.sunset;
        ctx.fillRect(0,0,w,h);
        ctx.globalAlpha=1;
      }
      if(night>.01) {
        ctx.globalAlpha=night;
        glow(ctx,.74*w,.12*h,.67*w,.71*h,'#91c7ff60');
        glow(ctx,.52*w,s.base-.08*h,.52*w,.24*h,'#538cf437');
        ctx.globalAlpha=1;
      }
      if(warm>.01) {
        ctx.globalAlpha=warm;
        glow(ctx,.23*w,.18*h,w*.88,h*.73,'#ffad4ca5');
        glow(ctx,.25*w,.16*h,w*.47,h*.39,'#fff0a55c');
        ctx.globalAlpha=1;
      }
      ctx.globalAlpha=day;
      glow(ctx,.27*w,.13*h,w*.7,h*.67,'#fff2bf6a');
      ctx.globalAlpha=1-night*.72;
      glow(ctx,.57*w,h*.47,w*.57,h*.32,owl?'#cedfeb42':'#ffe6b432');
      ctx.globalAlpha=1;
    }

    function prepare(plate,ctx,s,dpr,resize) {
      const {w,h,t,owl,bull}=s;
      const env=s.environment;
      const {night,warm,day}=env;
      if(resize || !colors) {
        cache=last=null;
        colors=atmosphere(plate,w,h);
      }
      if(!cache && img.complete && img.naturalWidth) {
        cache=focus(img,s,dpr);
        plate.canvas.dataset.painted='';
        last=null;
      }
      const motion=IB.clamp((s.u-.5)*27+sin(s.orbit||0)*6,-10,10);
      pan+=(motion-pan)*(1-exp(-s.dt*2.7));
      // No repetir la composición de alta resolución por un parpadeo o
      // una pisada. El agua, los pájaros y los haces de luz siguen animados.
      if(plate===ctx || !last || last.low!==env.low || abs(last.pan-pan)>.35 ||
         abs(last.night-night)+abs(last.warm-warm)>.009) {
        paint(plate,s);
        if(env.low) finish(plate,s);
        last={pan,warm,night,low:env.low};
      }
      if(env.low) ctx.drawImage(plate.canvas,0,0,w,h);
      swifts(ctx,s,cache?.view,last.pan);
      water(ctx,s,cache?.view,last.pan);
      if(night>.01) stars(ctx,s,cache?.view,last.pan);
      if(day+warm>.01) {
        ctx.save();
        ctx.globalAlpha=(owl?.59:bull?.26:.42)*(day+warm*.84);
        const dx=.031*sin(t*.31)+.009*sin(t*.62);
        ctx.transform(1,0,-env.sunX*.69*w/h,1,w*(dx-.76),0);
        ctx.drawImage(rays,0,0,w*2.15,h*.95);
        ctx.restore();
      }
    }

    function finish(ctx,s) {
      const {w,h}=s;
      ctx.fillStyle=colors.foreground;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle=colors.shade;
      ctx.fillRect(0,0,w,h);
    }
    return {prepare,finish,ready:()=>!cache && img.complete && img.naturalWidth>0};
  };
})();
