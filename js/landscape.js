// Cada hábitat se pinta en dos planos. El suelo y su sombra quedan detrás
// del animal. Las plantas más próximas pueden tapar parte de las patas.
(function () {
  const { sin, cos, abs, PI } = Math;
  const palettes = {
    lince: ['#556035','#798139','#bec46a','#e1bf63','#9573ae'],
    toro: ['#82713a','#a58a43','#d4b14e','#f6d884','#d94b2a'],
    buho: ['#293e25','#456639','#85a753','#aabf65','#efdeb8'],
  };

  IB.daylight = hour => hour < 6 || hour >= 21 ? 'noche' :
    hour < 9 || hour >= 18 ? 'dorado' : 'dia';

  function layer(stage, side) {
    const canvas = document.createElement('canvas');
    canvas.className = 'habitat-' + side;
    canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d');
    if (ctx) stage.append(canvas);
    return ctx;
  }

  function glow(ctx,x,y,w,h,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  function oval(ctx,x,y,w,h,color,angle=0) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,angle,0,2*PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Los tallos de una misma mata comparten el viento y se apartan al pisar.
  function plants(ctx, palette, tufts, state) {
    const { w,h,t,x,ground,size,flight,base,owl,bull } = state;
    for (const [u,v,r] of tufts) {
      const edge = abs(2*u-1)**3;
      // Algunas matas cortas crecen dentro del claro. El plano depende de
      // su profundidad y cambia al cruzar el animal por delante o detrás.
      const distance=base-v*.16*h-ground;
      if (distance>=-2 && distance<=15) {
        const px=u*w, py=ground+distance;
        const contact=flight===0 && abs(px-x)<size*.42;
        const sway=2*sin(t*2-u*9) + (contact ? 5*Math.sign(px-x) : 0);
        ctx.globalAlpha=.72*Math.min(1,(py-ground+2)/4,(ground+15-py)/6)*(contact?.14:1);
        for(let j=-1;j<2;j++) {
          const len=4+r*(contact ? 4 : 9);
          ctx.beginPath();ctx.moveTo(px-1,py);
          ctx.lineTo(px+sway+j*4,py-len);ctx.lineTo(px+1,py);
          ctx.fillStyle=palette[j+2];ctx.fill();
        }
      }
      const px = u*w, py = base - 20 + v*(h-base+25);
      const height = (8 + r*19 + edge*39) * (v+.26);
      const dx = (px-x)/size;
      const pressure = flight ? 0 : Math.max(0,1-abs(dx)*2.1)*Math.max(0,1-abs(ground-py)/20);
      const wind = .19*sin(2*t-7*u) + .08*cos(4*t+v*8) + .07 + pressure*dx*3;
      const len = height*(1-pressure*.45);
      ctx.globalAlpha = (.46+v*.54)*IB.clamp((py-ground+7+abs(dx)*14)/12,0,1);
      glow(ctx,px,py,9+edge*6,3+edge*2,'#36351682');
      for (let j=-2;j<=2;j++) {
        const a = j*.25 + wind;
        const tip = px + len*sin(a), top = py-len*cos(a);
        ctx.beginPath();
        ctx.moveTo(px-1.6,py);
        ctx.quadraticCurveTo(px+len*a*.2,py-len*.6,tip,top);
        ctx.quadraticCurveTo(px+len*a*.41,py-len*.54,px+1.6,py);
        ctx.fillStyle = palette[(j+2)%4];
        ctx.fill();
        if (j === 0 && r > .68) {
          if (owl) {
            for(let k=1;k<6;k++) {
              const f=k/6;
              for(const d of [-1,1]) oval(ctx,px+(tip-px)*f*f+d*3,py+(top-py)*f,
                8-5*f,1.8,palette[k%3],-d*.52);
            }
          } else if (bull && r < .93) {
            oval(ctx,tip,top,1.4,6,palette[3],a);
          } else {
            for(let k=0;k<5;k++) {
              const rot = 2*PI*k/5;
              oval(ctx,tip+cos(rot)*2,top+sin(rot)*2,2.6,1.6,r>.85 ? palette[4] : '#fff6db',rot);
            }
            oval(ctx,tip,top,1.7,1.7,'#ffb937');
          }
        }
      }
    }
    ctx.globalAlpha=1;
  }

  function sky(ctx, state, night, warm) {
    const { w,h,t } = state;
    if (night) {
      const blue = ctx.createLinearGradient(0,0,0,h);
      blue.addColorStop(0,'#061b42df');
      blue.addColorStop(.64,'#152c58ab');
      blue.addColorStop(1,'#0c1e39a6');
      ctx.fillStyle=blue;
      ctx.fillRect(0,0,w,h);
      glow(ctx,w*.67,h*.16,w*.53,h*.42,'#b4d7ff54');
      for (let i=0;i<34;i++) {
        ctx.globalAlpha=.5+.38*sin(i*3+t);
        oval(ctx,(i*137.53)%w,h*(i*17%34 + i%13)/140,.85,.85,'#efffff');
      }
      ctx.globalAlpha=1;
      return;
    }
    if (warm) {
      ctx.fillStyle='#d875342e';
      ctx.fillRect(0,0,w,h);
    }
    // Haces de sol y sombra de las nubes sobre la pradera.
    glow(ctx,.72*w,0,w*.7,h*.85,warm ? '#ffb657a0' : '#ffedb648');
    glow(ctx,w*((t/24)%2-.5),h*.83,w*.55,h*.29,'#2534283b');
    for(let i=0;i<4;i++) {
      const x=w*(.6+i*.09+.06*sin(t*.4+i));
      const ray = ctx.createLinearGradient(x,0,x-w*.45,h*.92);
      ray.addColorStop(0,warm ? '#ffedaa3e' : '#fffadd27');
      ray.addColorStop(1,'#fffada00');
      ctx.fillStyle=ray;
      ctx.beginPath();
      ctx.moveTo(x,0);ctx.lineTo(x+w*.04,0);
      ctx.lineTo(x-w*.4,h);ctx.lineTo(x-w*.58,h);
      ctx.fill();
    }
    for(let i=0;i<4;i++) {
      const x=(t*.052%1.35-.13)*w + 13*i;
      const y=h*(.22+.045*sin(t*.61)) + abs(i-2)*7;
      const wing=sin(9*t+i)*3;
      ctx.strokeStyle='#313021ac';
      ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(x-5,y-wing);
      ctx.quadraticCurveTo(x-1,y-2,x,y);
      ctx.quadraticCurveTo(x+2,y-2,x+5,y-wing);ctx.stroke();
    }
  }

  function butterfly(ctx, x, y, t, dir) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(.27*sin(t*5));
    ctx.scale(dir*(.2+.8*abs(sin(t*16))),1);
    for(const d of [-1,1]) {
      oval(ctx,5*d,-4,4,8,'#482b21',d*.83);
      oval(ctx,4*d,3,4,5,'#482b21',-d*.62);
      oval(ctx,5*d,-4,3,6,'#ffac29',d*.83);
      oval(ctx,4*d,3,3,4,'#e56a26',-d*.62);
      oval(ctx,9*d,-8,1,1,'#fff6de');
    }
    oval(ctx,0,0,1.4,5,'#31221c');
    ctx.restore();
  }

  IB.landscape = (stage,species) => {
    const back=layer(stage,'back'), front=layer(stage,'front');
    const destroy=()=>{ back?.canvas.remove(); front?.canvas.remove(); };
    if (!back || !front) { destroy(); return null; }
    let seed=339;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const tufts=Array.from({length:86},()=>[random(),random(),random()]).sort((a,b)=>a[1]-b[1]);
    let dust=[], insect;
    // Hojas que cruzan el claro a distintas distancias de la cámara.
    function drift(ctx,w,h,t,i) {
      const f=(t/(9+i*2)+i*.37)%1;
      const x=w*(.12+i*.22+f*.23)+29*sin(f*12+i);
      const y=f*h*.95;
      const a=sin(t*3+i);
      ctx.globalAlpha=.78*Math.min(1,f*7,(1-f)*9);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(a*1.3);
      ctx.scale(1,.26+.74*abs(cos(t*2+i)));
      ctx.beginPath();
      ctx.moveTo(-7,0);ctx.quadraticCurveTo(0,-6,8,1);
      ctx.quadraticCurveTo(-1,6,-7,0);
      ctx.fillStyle=palettes[species][i+1];
      ctx.fill();
      ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(6,1);
      ctx.lineWidth=.85;ctx.strokeStyle='#f8d478';ctx.stroke();
      ctx.restore();
      ctx.globalAlpha=1;
    }
    function frame(state) {
      const { w,h,t,x,size,ground,dir,flight,owl,bull,moving,investigate,feet,rest }=state;
      const yaw=state.yaw+(state.orbit||0);
      const dpr=Math.min(window.devicePixelRatio || 1,2);
      for (const ctx of [back,front]) {
        if (ctx.canvas.width!==Math.round(w*dpr) || ctx.canvas.height!==Math.round(h*dpr)) {
          ctx.canvas.width=Math.round(w*dpr);
          ctx.canvas.height=Math.round(h*dpr);
        }
        ctx.setTransform(dpr,0,0,dpr,0,0);
        ctx.clearRect(0,0,w,h);
      }
      const light=stage.dataset.light || IB.daylight(new Date().getHours());
      const night=light==='noche', warm=light==='dorado';
      sky(back,state,night,warm);
      const altitude=flight/h;
      const center=x-(owl ? 0 : sin(yaw)*size*.06);
      const radius=owl ? .39 : .29+.29*abs(sin(yaw));
      back.globalAlpha=Math.max(.15,1-2*altitude);
      glow(back,center,ground-1,size*(radius+altitude),size*(.073+altitude*.15),'#21190b9e');
      if (!flight) {
        glow(back,center,ground-2,size*radius*.8,size*(.03+.032*rest),'#1a120a85');
        for (const foot of feet) {
          back.globalAlpha=Math.max(0,1-foot.lift/35);
          let px=foot.x,py=foot.y;
          if (state.volume && foot.anchor) {
            const [a,,b]=foot.anchor;
            const contact=IB.projectAnimal(state,[a,0,b]);
            px=contact.x;
            py=contact.y;
          }
          glow(back,px,py,size*.087,size*.021,'#190e09cb');
        }
      }
      back.globalAlpha=1;
      if (bull && moving) for (const contact of state.contacts) {
        for(let i=0;i<7;i++) dust.push({x:contact.x,y:contact.y,
          time:t,dx:random()*40-20-dir*12,dy:6+random()*27,r:random()*6});
      }
      dust=dust.filter(p=>t-p.time<.76);
      for(const p of dust) {
        const age=t-p.time, r=1+p.r*(.5+age*2);
        front.globalAlpha=.55*(1-age/.76);
        glow(front,p.x+p.dx*age,p.y-p.dy*age,r,r,'#fee2a8');
      }
      front.globalAlpha=1;
      drift(back,w,h,t,0);
      drift(back,w,h,t,1);
      drift(back,w,h,t,2);
      plants(front,palettes[species],tufts,state);
      if (night || warm) {
        front.fillStyle=night ? '#182f603e' : '#ff992411';
        front.fillRect(0,0,w,h);
      }
      for(let i=0;i<22;i++) {
        const u=(.5+.43*sin(t*.18+i*19)+.05*cos(t+i))*w;
        const v=(.48+.38*cos(t*.27+i*15)+.04*sin(2*t+i))*h;
        const firefly=night || owl;
        const ctx=i%4 ? back : front;
        ctx.globalAlpha=.47+.42*sin(t*2.7+i);
        if (firefly) glow(ctx,u,v,10,10,'#edff78c4');
        oval(ctx,u,v,firefly ? 1.65 : 1.2,1.4,'#fffcca');
        ctx.globalAlpha=1;
      }
      if (!owl && !bull) {
        const arc=sin(t*1.13-1.12);
        const bx=moving ? x+dir*size*.55 : w*(.5+.39*arc);
        const by=moving ? ground-size*(.54-.25*investigate) : Math.max(58,ground-size*(.98-.48*arc*arc));
        if (!insect) insect={x:bx,y:by};
        const follow=1-Math.exp(-state.dt*(moving ? 8 : 3.5));
        insect.x+=(bx-insect.x)*follow;
        insect.y+=(by-insect.y)*follow;
        state.butterfly={x:IB.clamp(insect.x+9*cos(t*4),12,w-12),y:insect.y+9*sin(t*5)};
        butterfly(back,state.butterfly.x,state.butterfly.y,t,dir);
      }
      if (state.marker) {
        const f=t-state.marker.time;
        if(f<.8) {
          front.lineWidth=2*(1-f);
          front.strokeStyle='#fff9d6ce';
          front.beginPath();
          front.ellipse(state.marker.x,state.marker.y,6+f*35,3+f*13,0,0,2*PI);
          front.stroke();
        }
      }
    }
    return {frame,destroy};
  };
})();
