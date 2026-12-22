// IBERIS — locomoción de perfil. El paso se mide en distancia recorrida,
// de modo que la pata apoyada no retroceda por el suelo al cambiar de ritmo.
(function () {
  const tau = 2 * Math.PI;
  const mod = x => x - Math.floor(x);
  const rad = Math.PI / 180;
  const limit = x => Math.max(-1, Math.min(1, x));

  // Coordenadas de la lámina de 480 px. Cada pata define la articulación
  // de origen, el codo/corvejón, la muñeca y el contorno del lado visible.
  const skeletons = {
    lince: {
      cria: {
        back: [114,219,57,351,65,404,'M24 229L60 188Q114 148 169 213L157 277L87 353L84 385L103 409V440H8Z'],
        front:[314,217,286,320,299,402,'M245 207L339 170L361 236L321 286L315 380L349 408V440H263L255 289Z'],
        belly:'M33 176L60 226L125 267Q222 314 345 272L427 182L316 72L65 117Z',
        head:[374,143,'M268 0H480V225L393 225Q316 164 299 83Z'], eye:[431,121],
        tail:[65,218,'M0 148H53L71 216L54 271H0Z'],
      },
      joven: {
        back:[93,180,40,300,46,360,'M7 210L53 125Q125 90 158 178L140 243L81 294L67 339L84 363V410H0Z'],
        front:[321,184,288,277,293,360,'M244 166L348 115L354 203L316 252L312 350L345 373V410H258Z'],
        belly:'M39 130L75 188L123 221Q193 252 309 236L392 154L350 45L33 72Z',
        head:[387,113,'M285 0H480V188L387 172L329 65Z'], eye:[439,87],
        tail:[59,166,'M0 119H44L67 160L44 214H0Z'],
      },
      adulto: {
        back:[94,203,32,331,34,401,'M8 220L60 146Q118 126 158 187L134 251L67 344L60 402L71 440H0Z'],
        front:[331,208,295,312,300,409,'M247 186L345 137L368 224L330 271L324 386L352 419V440H260Z'],
        belly:'M48 154L68 216L130 249Q204 294 318 268L410 167L358 52L58 89Z',
        head:[392,132,'M281 0H480V225L401 217L337 132L342 65Z'], eye:[441,99],
        tail:[55,201,'M0 158H41L60 203L44 247H0Z'],
      },
    },
    toro: {
      cria: {
        back:[93,148,63,255,48,350,'M43 149L76 93Q145 72 163 160L133 207L80 267L72 340L83 380H24L38 239Z'],
        front:[294,156,278,269,277,349,'M230 136L309 89L349 154L310 213L294 285L294 340L313 380H229Z'],
        belly:'M46 111L74 166L142 205Q199 236 246 221L328 219L382 135L312 37L53 56Z',
        head:[367,91,'M256 0H480V154L378 133L303 66Z'], eye:[410,60],
        tail:[57,116,'M0 65L86 77L54 138L34 230L32 310H0Z'],
      },
      joven: {
        back:[89,126,56,237,46,336,'M44 115L80 78Q140 67 149 146L128 193L77 256L67 330L77 366H15L28 238Z'],
        front:[293,143,276,244,276,336,'M237 111L324 77L341 150L303 207L293 261L297 331L312 369H227Z'],
        belly:'M43 94L72 155L131 189Q211 223 255 214L330 210L394 122L312 27L53 28Z',
        head:[376,92,'M286 0H480V164L378 131L306 69Z'], eye:[421,64],
        tail:[50,98,'M0 46L78 62L44 121L29 254H0Z'],
      },
      adulto: {
        back:[88,143,50,251,45,338,'M38 129L69 85Q132 70 145 146L118 191L70 258L66 333L72 364H22L31 239Z'],
        front:[284,150,271,255,268,336,'M225 116L314 87L340 151L300 228L290 281L293 338L305 369H225Z'],
        belly:'M43 106L65 160L124 208Q218 240 254 229L330 231L391 130L345 24L60 35Z',
        head:[386,95,'M313 0H480V170L367 132L340 57Z'], eye:[415,73],
        tail:[48,122,'M0 57L79 80L40 144L28 330H0Z'],
      },
    },
  };

  function cut(img, path) {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const c = canvas.getContext('2d');
    c.clip(new Path2D(path));
    c.drawImage(img, 0, 0);
    return canvas;
  }

  function build(img, spec) {
    const part = joint => cut(img, joint[2]);
    function leg(joint) {
      const [x,y,kx,ky,fx,fy,d] = joint;
      const shape = cut(img, d);
      // Redondear el solape para mantener la unión al flexionar.
      function segment(start, end, joints) {
        const path = new Path2D();
        path.rect(0,start,480,end-start);
        for (const [px,py,r] of joints) {
          path.moveTo(px+r,py);
          path.arc(px,py,r,0,tau);
        }
        return cut(shape,path);
      }
      const r = spec === skeletons.lince.cria ? 28 : Object.values(skeletons.lince).includes(spec) ? 22 : 16;
      return { x,y,kx,ky,fx,fy,
        upper:segment(0,ky-3,[[kx,ky-3,r]]),
        lower:segment(ky+3,fy-3,[[kx,ky+3,r],[fx,fy-3,r*.8]]),
        foot:segment(fy+2,460,[[fx,fy+2,r*.8]]),
        a:Math.hypot(kx-x,ky-y), b:Math.hypot(fx-kx,fy-ky),
        hip:Math.atan2(ky-y,kx-x), knee:Math.atan2(fy-ky,fx-kx) };
    }
    return { spec, head:part(spec.head), tail:part(spec.tail), torso:cut(img,spec.belly),
      back:leg(spec.back), front:leg(spec.front) };
  }

  // Ciclo de cuatro apoyos. El pie sigue el suelo durante el 60 % del ciclo,
  // luego recoge los dedos y describe un arco hasta el próximo contacto.
  IB.footfall = (phase, stride, lift) => {
    const f = mod(phase);
    const u = Math.max(0, (f - .6) / .4);
    return { x: stride * (.3 - f + u*u*(3 - 2*u)), y: -lift * Math.sin(Math.PI*u) ** 2,
      curl: .31 * Math.sin(tau*u), planted: f < .6 };
  };

  function drawLeg(ctx, leg, step, bob, front, far, weight) {
    const {x,y,kx,ky,fx,fy,a,b} = leg;
    const dx = (fx-x)*.64 + step.x*weight + (far ? 10 : -6);
    const dy = fy - y - bob + step.y*weight;
    const span = Math.hypot(dx,dy);
    const bend = Math.acos(limit((a*a+span*span-b*b)/(2*a*span)));
    const hip = Math.atan2(dy,dx) + (front ? -bend : bend);
    const X = x + a*Math.cos(hip), Y = y + a*Math.sin(hip);
    const knee = Math.atan2(y+dy-Y,x+dx-X);
    ctx.save();
    ctx.translate(0, bob - (far ? 6 : 0));
    const draw = (image, px, py, angle, ox, oy) => {
      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(angle);
      if (far && !image.shaded) {
        const dark = document.createElement('canvas');
        dark.width = image.width;
        dark.height = image.height;
        const c = dark.getContext('2d');
        c.drawImage(image,0,0);
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = '#28190847';
        c.fillRect(0,0,dark.width,dark.height);
        image.shaded = dark;
      }
      ctx.drawImage(far ? image.shaded : image,-ox,-oy);
      ctx.restore();
    };
    draw(leg.upper, x,y, hip-leg.hip, x,y);
    draw(leg.lower, X,Y, knee-leg.knee, kx,ky);
    draw(leg.foot, X+b*Math.cos(knee),Y+b*Math.sin(knee), step.curl*weight, fx,fy);
    ctx.restore();
  }

  function walk(ctx, rig, state) {
    const { spec, back, front } = rig;
    const { phase, t, weight, bull, investigate } = state;
    const bob = 3 + weight * (3*Math.cos(tau*2*phase) + 2);
    const step = offset => IB.footfall(phase + offset, state.stride, bull ? 23 : 32);
    const swivel = (img, joint, angle) => {
      ctx.translate(joint[0],joint[1]);
      ctx.rotate(angle*rad);
      ctx.translate(-joint[0],-joint[1]);
      ctx.drawImage(img,0,0);
    };
    ctx.save();
    ctx.translate(-240,-rig.torso.height);
    ctx.save();
    ctx.translate(0,bob);
    swivel(rig.tail,spec.tail,(bull ? 6 : 14) * Math.sin(4*t) + (bull ? 4 : 0));
    ctx.restore();
    drawLeg(ctx, back, step(.5), bob, false,true,weight);
    drawLeg(ctx, front, step(.25), bob,true,true,weight);
    ctx.drawImage(rig.torso,0,bob);
    drawLeg(ctx, back, step(0), bob,false,false,weight);
    drawLeg(ctx, front,step(.75), bob,true,false,weight);
    ctx.translate(0,bob);
    swivel(rig.head,spec.head, 2*Math.sin(t*3) + weight*4*Math.sin(tau*2*phase) +
      investigate*(bull ? 22 : 16) * (.88 + .12*Math.sin(t*9)));
    if (t%3.8 < .12) {
      const [ex,ey] = spec.eye;
      ctx.fillStyle = bull ? '#493931' : '#cda373';
      ctx.beginPath(); ctx.ellipse(ex,ey,10,7,0,0,tau); ctx.fill();
      ctx.strokeStyle = '#281c18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ex-10,ey); ctx.quadraticCurveTo(ex,ey+5,ex+9,ey); ctx.stroke();
    }
    ctx.restore();
  }

  // Las tres exposiciones de vuelo se registran por el ojo, no por el borde
  // del ala. La recuperación es más lenta que el golpe descendente.
  const eyes = {
    cria:[[334,183],[345,53],[286,40]],
    joven:[[346,188],[357,47],[289,47]],
    adulto:[[373,206],[389,60],[310,65]],
  };
  // Los contornos de las dos alas están en coordenadas normalizadas
  // de la lámina de cría. Girarlas en torno al hombro entre poses.
  function wings(img, i) {
    const shapes = [
      [[219,178,'M0 0H147L238 139Q272 185 178 215L0 222Z'],
       [259,147,'M173 0H392V129L312 120L254 156L215 143Z']],
      [[213,64,'M0 0H190L261 47Q240 110 0 96Z'],
       [382,62,'M382 0H530V155H380Q368 53 382 0Z']],
      [[142,76,'M50 86Q92 20 191 35L177 215H0V103Z'],
       [270,96,'M216 109L316 53L396 64V215H210Z']],
    ];
    const base=img.width/[392,530,396][i];
    const parts=shapes[i].map(([x,y,d])=>{
      const path=new Path2D();
      path.addPath(new Path2D(d),new DOMMatrix().scale(base));
      return {x:x*base,y:y*base,img:cut(img,path),path};
    });
    const body=cut(img,'M0 0H700V450H0Z');
    const c=body.getContext('2d');
    c.globalCompositeOperation='destination-out';
    // El solape en el hombro mantiene las plumas unidas al subir el ala.
    parts.forEach(part=>{
      c.save();
      c.clip(part.path);
      c.beginPath();
      c.rect(0,0,img.width,img.height);
      c.moveTo(part.x+base*58,part.y);
      c.arc(part.x,part.y,base*58,0,tau,true);
      c.fill('evenodd');
      c.restore();
    });
    return {body,parts};
  }

  function fly(ctx, poses, age, progress) {
    const angle=tau*progress*3;
    const wing=Math.cos(angle);
    const i=wing>.45 ? 0 : wing<-.45 ? 2 : 1;
    const [ex,ey]=eyes[age][i];
    const scale=455/poses[1].body.width;
    const {body,parts}=poses[i];
    const delta=wing-[.95,0,-.95][i];
    function sweep(part,sign) {
      ctx.save();
      ctx.translate(part.x,part.y);
      ctx.rotate(delta*sign*.46);
      ctx.drawImage(part.img,-part.x,-part.y);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(102,-89 + Math.sin(angle)*7);
    ctx.rotate(.05*Math.sin(angle) + .13*Math.sin((progress-.5)*Math.PI));
    ctx.scale(scale,scale);
    ctx.translate(-ex,-ey);
    sweep(parts[1],-1);
    ctx.drawImage(body,0,0);
    sweep(parts[0],1);
    ctx.restore();
  }

  IB.locomotion = (species, stage) => {
    const bird = species === 'buho';
    const images = (bird ? ['alto','planeo','bajo'] : ['paso']).map(name => {
      const img = new Image();
      img.src = `img/${species}-${stage}-${name}.webp`;
      return img;
    });
    let rig;
    return {
      ready: () => images.every(img => img.complete && img.naturalWidth),
      draw(ctx, state) {
        if (bird) {
          if (!rig) rig=images.map(wings);
          return fly(ctx, rig, stage, state.progress);
        }
        if (!rig) rig = build(images[0],skeletons[species][stage]);
        walk(ctx,rig,state);
      },
    };
  };
})();
