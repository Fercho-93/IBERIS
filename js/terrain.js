// Luz y contacto con el suelo del claro. Las medidas del mapa se dan en
// píxeles CSS. El esqueleto conserva sus unidades propias al girar y volar.
(function () {
  const {sin,abs,exp,PI}=Math;
  const unit=x=>Math.max(0,Math.min(1,x));

  // La velocidad de la brisa y su integral comparten fase en el molino,
  // las flores y la hierba. La posición no depende del ritmo de fotogramas.
  IB.breeze=t=>({
    wind:.72+.25*Math.cos(.57*t)+.18*Math.cos(1.34*t),
    travel:.72*t+.25/.57*sin(.57*t)+.18/1.34*sin(1.34*t)
  });

  // La luciérnaga vuela junto a las flores más cercanas. Pasar su posición
  // del claro al espacio del modelo mantiene la luz en su sitio al caminar,
  // girar o volar. La altura del cuerpo se descuenta una sola vez.
  IB.firefly=(s,night)=>{
    const {w,t,width,base,size,slope}=s;
    const x=w*(.5+.343*sin(t*.58-.49)+.042*sin(2.07*t));
    const floor=base+width*(.091+.014*sin(1.78*t));
    const altitude=width*(.342+.119*sin(1.36*t-.7)+.043*sin(2.8*t));
    const y=floor-altitude;
    const power=night*(.66+.23*sin(2.92*t)+.11*sin(5.41*t));
    const d=(floor-s.ground)*480/(size*slope);
    const z=2*d/(1+Math.sqrt(1+.00104*d));
    const scale=size/480*(1+.00026*z);
    return {x,y,floor,power,point:[(x-s.x)/scale,(s.ground-s.flight-y)/scale+slope*z,z,power]};
  };

  IB.sceneLight=(s,last,sleeping=false)=>{
    const fade=last ? 1-exp(-s.dt*3.4) : 1;
    const change=(old,target)=>old+(Number(target)-old)*fade;
    const warm=change(last?.warm||0,!sleeping && s.light==='dorado');
    const night=change(last?.night||0,sleeping || s.light==='noche');
    const day=1-night-warm;
    const sunX=s.owl?-.35*day-.68*warm+.46*night:-.57*day-1.08*warm+.67*night;
    const sunZ=s.owl?-.208-.103*warm:.97+.12*warm-.14*night;
    const bounce=s.bull?[.236,.179,.063]:s.owl?[.149,.201,.102]:[.194,.197,.068];
    return {night,warm,day,sunX,sunZ,bounce,...IB.breeze(s.t||0),
      shade:(s.owl?.7:s.bull?.38:.47)*(1-.58*night),
      tint:[.992+warm*.046-night*.48,.994-warm*.126-night*.323,.978-warm*.242-night*.036],
      mist:.022+s.depth*(.098+.057*night)+.075*s.flight/s.h,
      top:Math.max(0,Math.floor(s.base-.16*s.h-.21*s.width))};
  };

  // En las fichas y la arena sólo hay espacio para una franja de terreno
  // dentro del lienzo. El rival está reflejado, la dirección del sol también.
  IB.smallScene=(s,sprite,ctx)=>{
    const arena=sprite.closest('.arena');
    if(!arena && !sprite.closest('.portrait')) return;
    const biome=arena?.dataset.biome||sprite.dataset.species;
    s.slope=.185;
    const env=IB.sceneLight({owl:biome==='buho',bull:biome==='toro',depth:s.depth,
      width:s.width,base:s.base,flight:s.flight,h:s.h,light:'dia'});
    env.target=ctx;
    env.compact=true;
    env.shade=0;
    env.sunX*=sprite.closest('.enemy')?-.68:.68;
    env.top=s.ground-.29*s.size;
    s.environment=env;
  };

  function oval(ctx,x,y,w,h,color,angle=0) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,angle,0,2*PI);
    ctx.fillStyle=color;
    ctx.fill();
  }

  // Los mismos gradientes se usan en la luz ambiental y la oclusión.
  // Se rasterizan una vez para que los destellos no creen texturas por paso.
  const stamps=new Map();
  function glow(ctx,x,y,w,h,color) {
    let stamp=stamps.get(color);
    if(!stamp) {
      stamp=document.createElement('canvas');
      stamp.width=stamp.height=128;
      const paint=stamp.getContext('2d');
      const gradient=paint.createRadialGradient(64,64,0,64,64,64);
      gradient.addColorStop(0,color);
      gradient.addColorStop(1,'transparent');
      paint.fillStyle=gradient;
      paint.fillRect(0,0,128,128);
      stamps.set(color,stamp);
    }
    ctx.drawImage(stamp,x-w,y-h,2*w,2*h);
  }
  IB.sceneArt={oval,glow};

  // Cada punto se calcula con el pie deformado por los huesos. Una garra
  // recogida o una pezuña levantada sigue proyectando sombra, pero no pisa.
  IB.groundPads=(s,volume=s.volume)=>{
    const pads=volume && s.owl ? s.talons : s.feet;
    return (pads||[]).map(foot=>{
      const anchor=s.owl?foot:foot.pad;
      if(volume && anchor) {
        const [x,y,z]=anchor;
        const p=IB.projectAnimal(s,[x,0,z]);
        p.y+=s.flight;
        p.height=Math.max(0,y*(s.owl?1-.19*s.spread:1)+s.flight*480/s.size);
        p.load=unit(1-p.height/13);
        return p;
      }
      return {x:foot.x,y:foot.y,height:foot.lift,load:s.flight?0:unit(1-foot.lift/13)};
    });
  };

  // La sombra bajo la pelvis y la hierba doblada siguen el mismo punto
  // durante la transición entre sentarse y dormir y al girar el álbum.
  IB.seatPoint=s=>IB.projectAnimal(s,[0,0,s.volume?-39-9*s.rest:-94]);

  function occlusion(ctx,s,pads) {
    const {size,x,ground,flight,owl,rest,sit}=s;
    const yaw=s.yaw+(s.orbit||0);
    const altitude=flight/size;
    const biped=s.volume && !owl;
    const center=x-(owl || biped?0:sin(yaw)*size*.038);
    const radius=owl?.36:biped?(s.bull?.352:.303):.325+.222*abs(sin(yaw));
    ctx.globalAlpha=exp(-6*altitude);
    glow(ctx,center,ground,size*radius,size*.094,'#2c2d26b3');
    // El búho duerme erguido.
    const fold=owl?0:Math.max(rest,sit*.78);
    if(fold>.01) {
      const hip=IB.seatPoint(s);
      ctx.globalAlpha=fold*.71;
      glow(ctx,hip.x,hip.y,size*.213,size*.048,'#1c130ec9');
      glow(ctx,center,ground+size*.011,size*radius*.84,size*.055,'#271a12b7');
    }
    // Las manos que sostienen la cabeza también oscurecen la hierba,
    // pero no deben dejar huellas ni levantar polvo como un paso.
    const supports=s.environment?.hands;
    for(const p of supports?pads.concat(supports):pads) {
      if(p.height>68) continue;
      ctx.globalAlpha=exp(-p.height*.035);
      glow(ctx,p.x,p.y,size*(owl?.117:.108),size*.031,'#140d09ee');
      ctx.globalAlpha=p.load;
      glow(ctx,p.x,p.y+size*.006,size*.073,size*.017,'#10090aff');
    }
    ctx.globalAlpha=1;
  }

  IB.smallShadow=(s,canvas,w,h)=>{
    const {target,top,pads}=s.environment;
    const scale=target.canvas.width/624;
    target.save();
    target.globalCompositeOperation='destination-over';
    target.setTransform(scale,0,0,scale,scale*(312-s.x),scale*(552-s.ground));
    occlusion(target,s,pads);
    target.drawImage(canvas,0,canvas.height-h,w,h,0,top,s.w,s.h-top);
    target.restore();
  };

  // El paso deja un hundimiento breve, orientado como la pisada. El toro
  // levanta tierra seca y el aleteo del búho empuja la hojarasca hacia fuera.
  function imprint(ctx,p,bull,fade) {
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.scale(p.size/480,p.size/480*.34);
    ctx.rotate(-p.angle);
    ctx.globalAlpha=.27*fade;
    if(bull) {
      for(const d of [-1,1]) oval(ctx,d*9,0,7.9,22,'#60421f',d*.16);
    } else {
      oval(ctx,0,-5,13,9.5,'#4c3919');
      for(const d of [-3,-1,1,3]) oval(ctx,d*4.9,13-abs(d)*1.8,4,5.5,'#48351b',d*-.14);
    }
    ctx.restore();
  }

  IB.soil=random=>{
    let tracks=[], debris=[], landed=true, frameW, frameH;
    function contact(s,p,wind) {
      const {t,bull,owl,size}=s;
      if(!p) return;
      if(!owl) tracks.push({x:p.x,y:p.y,angle:s.yaw,time:t,size});
      const n=wind?14:bull?7:3;
      for(let i=0;i<n;i++) {
        const dir=wind?(i%2?1:-1):-sin(s.yaw);
        const speed=(wind?65:bull?31:16)*size/240;
        debris.push({x:p.x,y:p.y,time:t,dx:(dir+random()*1.8-.9)*speed,
          dy:random()*speed+10,r:(.5+random()*1.2)*size/240,dust:!owl && i%3===0,
          duration:.38+random()*.42,roll:random()*PI});
      }
    }
    return (back,front,s)=>{
      if(s.w!==frameW || s.h!==frameH) {
        frameW=s.w; frameH=s.h;
        tracks=[]; debris=[];
      }
      const pads=s.environment.pads || IB.groundPads(s);
      for(const step of s.contacts) contact(s,pads[step.index]||step,false);
      if(!landed && s.flight===0 && pads.length) {
        for(const p of pads) contact(s,p,s.owl);
      }
      landed=s.flight===0;
      tracks=tracks.filter(p=>s.t-p.time<3.6);
      for(const p of tracks) imprint(back,p,s.bull,unit(1-(s.t-p.time)/3.6));
      occlusion(back,s,pads);
      debris=debris.filter(p=>s.t-p.time<p.duration);
      for(const p of debris) {
        const a=s.t-p.time, f=a/p.duration, x=p.x+p.dx*a, y=p.y-p.dy*a*(1-f);
        const ctx=p.y>=s.ground?front:back;
        ctx.globalAlpha=(1-f)*.75;
        if(p.dust) {
          const r=p.r*(5+f*10);
          glow(ctx,x,y-p.dy*a*.57,r,r*.75,s.bull?'#ffe5b6a4':'#f5deaa79');
        } else {
          oval(ctx,x,y,p.r*(s.owl?2.45:1.55),p.r*.61,s.owl?'#be9854':s.bull?'#e7c56e':'#919342',a*9+p.roll);
        }
        ctx.globalAlpha=1;
      }
      return pads;
    };
  };
})();
