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

  // El marco del álbum es casi cuadrado y los móviles pueden superar 2:1.
  // El horizonte y las flores conservan su proporción. En el formato largo
  // sólo varía la extensión de la hierba baja entre ambos, sin estirar árboles,
  // edificios ni piedras. Los accesorios lejanos siguen la cámara superior.
  IB.scenicView=({w,h,base,owl,bull})=>{
    const fullWidth=Math.max(w+26,Math.min(w*1.18,h*2/3));
    const fullHeight=fullWidth*1.5;
    const top=Math.min(0,base-.16*h-.497*fullHeight);
    const left=IB.clamp((w-fullWidth)*(bull?.39:owl?.68:.58),w-fullWidth+12,-12);
    const meadow=Math.max(0,h-fullHeight-top,base-top-fullHeight*.79);
    return {left,top,fullWidth,fullHeight,meadow};
  };

  function focus(img,s,dpr) {
    const view=IB.scenicView(s);
    const {w,h}=s;
    const {left,top,fullWidth,fullHeight,meadow}=view;
    const margin=12, iw=w+2*margin;
    // Un muestreo a baja resolución da el mismo desenfoque óptico en
    // WebKit y en Chromium, sin depender de filtros CSS por fotograma.
    function sample(scale) {
      const ctx=surface(iw*scale,h*scale);
      ctx.scale(ctx.canvas.width/iw,ctx.canvas.height/h);
      ctx.imageSmoothingQuality='high';
      if(meadow>0) {
        const a=.47,b=.78,sw=img.naturalWidth,sh=img.naturalHeight;
        // Las bandas se solapan un píxel para evitar costuras al redondear.
        ctx.drawImage(img,left+margin,top+meadow,fullWidth,fullHeight);
        ctx.drawImage(img,0,sh*a,sw,sh*(b-a),left+margin,top+a*fullHeight,
          fullWidth,(b-a)*fullHeight+meadow+1);
        ctx.drawImage(img,0,0,sw,sh*a,left+margin,top,fullWidth,a*fullHeight+1);
      } else ctx.drawImage(img,left+margin,top,fullWidth,fullHeight);
      return ctx;
    }
    const hills=sample(Math.min(1.37,dpr));
    const field=sample(Math.min(dpr,2));
    // La transición pasa por la banda de hierba, por debajo de las tres
    // orillas. Así el agua y las aspas nunca se ven dobles al caminar.
    const at=v=>unit((top+fullHeight*v)/h);
    field.globalCompositeOperation='destination-in';
    field.fillStyle=gradient(field,h,[[at(.423),'#0000'],[at(.478),'#000']]);
    field.fillRect(0,0,iw,h);
    return {hills:hills.canvas,field:field.canvas,view,margin};
  }

  function atmosphere(ctx,s) {
    const {w,h,owl,bull}=s;
    const shade=ctx.createRadialGradient(w*.52,h*.56,0,w*.5,h*.52,Math.hypot(w*.53,h*.55));
    shade.addColorStop(0,'#2d2b3600');
    shade.addColorStop(.58,'#29243800');
    shade.addColorStop(.86,'#17162733');
    shade.addColorStop(1,'#1513266e');
    // El último sol recorta la sierra. Su altura depende de la pintura,
    // no del centro de la pantalla ni del panel de controles.
    const view=IB.scenicView(s);
    const ridge=view.top+view.fullHeight*(owl?.136:bull?.242:.191);
    const sky=ctx.createLinearGradient(0,ridge-view.fullHeight*.18,0,ridge+view.fullHeight*.24);
    sky.addColorStop(0,'#77458655');
    sky.addColorStop(.24,'#ff778054');
    sky.addColorStop(.4,'#ffbe6fa6');
    sky.addColorStop(.62,'#cd716839');
    sky.addColorStop(1,'#a16a9300');
    return {
      shade,sky,ridge,
      dusk:gradient(ctx,h,[[0,'#bc93b9'],[.39,'#ffb689'],[.76,'#ffc471'],[1,'#ba8095']]),
      blue:gradient(ctx,h,[[0,'#1a3175'],[.31,'#334f9d'],[.73,'#477bc5'],[1,'#2b4484']]),
      haze:gradient(ctx,h,[[0,'#10174046'],[.51,'#184f7252'],[1,'#0a1a4274']]),
      sunset:gradient(ctx,h,[[0,'#99437b2d'],[.49,'#ea744527'],[1,'#43204f4e']]),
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
    const flightY=view.top+view.fullHeight*(bull?.198:.139);
    if(flightY<0) return;
    for(let i=0;i<5;i++) {
      const x=w*(.94-u*.64)+abs(i-2)*12+pan;
      const y=flightY+sin(t*.72+i*.32)*7+i*4.8;
      if(x<w*.37 || x>w*.93 || y>h*.55 || bull && x>w*.649) continue;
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

  // El borde inferior de los controles ya incluye la zona segura del móvil.
  // Si el claro entre el menú y la sierra es muy estrecho se conserva la
  // luz lunar de la atmósfera sin dibujar un disco cortado por la interfaz.
  IB.moonPosition=(s,view,pan)=>{
    const {left,top,fullWidth:w,fullHeight:h}=view;
    const x=left+pan+w*(s.bull?.36:.734);
    const upper=(s.ceiling||0)+4;
    const lower=top+h*(s.owl?.149:s.bull?.233:.182);
    const r=Math.min(w*.024,(lower-upper)/2);
    if(r<6) return null;
    const y=Math.max(upper+r,top+h*(s.owl?.091:s.bull?.176:.117));
    return {x,y,r};
  };

  function stars(ctx,s,view,pan) {
    if(!view) return;
    const {left,top,fullWidth:w,fullHeight:h}=view;
    const moon=IB.moonPosition(s,view,pan);
    if(moon) {
      const {x:mx,y:my,r:size}=moon;
      ctx.globalAlpha=s.environment.night;
      glow(ctx,mx,my,size*4.8,size*4.8,'#b7eeff9c');
      oval(ctx,mx,my,size,size,'#fff5ce');
      ctx.globalAlpha*=.43;
      oval(ctx,mx+size*.39,my-size*.27,size*.23,size*.17,'#e7d8b2');
      oval(ctx,mx-size*.41,my+size*.48,size*.28,size*.13,'#d7dbc5');
    }
    if(!s.owl) for(let i=0;i<92;i++) {
      const u=(i*41%97)/96,v=((i*i*73+19*i+7)%113)/113;
      if(s.bull ? u>.51 || u>.135 && (u<.308 || v<.75) : u<.42 || u>.89 || u<.66 && v<.67) continue;
      const y=top+h*(s.bull?.216:.162)*v;
      if(y<0) continue;
      ctx.globalAlpha=s.environment.night*(.53+.31*sin(s.t*1.3+i));
      oval(ctx,left+w*u+pan,y,i%7?.64:1,i%7?.64:1,'#f0fcff');
    }
    ctx.globalAlpha=1;
  }

  IB.scenery=(stage,species)=>{
    const embedded=stage.querySelector('img#'+species);
    const img=embedded||new Image();
    if(!embedded) {
      img.decoding='async';
      img.src=IB.scene(species);
    }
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
        glow(ctx,(s.bull?.36:.74)*w,colors.ridge-.037*h,.6*w,.48*h,'#75adf786');
        glow(ctx,.52*w,s.base-.09*h,.61*w,.29*h,'#71baf846');
        if(owl) glow(ctx,.83*w,colors.ridge+h*.22,.28*w,.24*h,'#5bf1e345');
        ctx.globalAlpha=1;
      }
      if(warm>.01) {
        ctx.globalAlpha=warm;
        ctx.fillStyle=colors.sky;
        ctx.fillRect(0,0,w,h);
        const x=s.bull?.386*w:owl?.29*w:.47*w;
        glow(ctx,x,colors.ridge,w*.63,h*.41,'#ff9b477c');
        glow(ctx,x,colors.ridge-h*.022,w*.28,h*.17,'#fff3a49b');
        glow(ctx,w*.15,h*.41,w*.36,h*.51,'#ff8b4146');
        ctx.globalAlpha=1;
      }
      ctx.globalAlpha=day;
      glow(ctx,.27*w,.13*h,w*.7,h*.67,'#fff2bf6a');
      ctx.globalAlpha=1-night*.72;
      glow(ctx,.57*w,h*.47,w*.57,h*.32,owl?'#cedfeb42':'#ffe6b432');
      ctx.globalAlpha=1;
    }

    function prepare(plate,ctx,s,dpr,resize,elapsed=s.dt) {
      const {w,h,t,owl,bull}=s;
      const env=s.environment;
      const {night,warm,day}=env;
      if(resize || !colors) {
        cache=last=null;
        colors=atmosphere(plate,s);
      }
      if(!cache && img.complete && img.naturalWidth) {
        cache=focus(img,s,dpr);
        plate.canvas.dataset.painted='';
        last=null;
      }
      const motion=IB.clamp((s.u-.5)*18+sin(s.orbit||0)*4,-8,8);
      pan+=(motion-pan)*(1-exp(-elapsed*2.7));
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
      IB.landmarks(ctx,s,cache?.view,last.pan);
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
