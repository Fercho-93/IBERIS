// Esqueleto en el espacio del animal. Las texturas proceden de las láminas
// de la misma edad. Las piezas se preparan una vez, fuera del bucle de dibujo.
(function () {
  const { sin, cos, abs, PI, hypot, atan2 } = Math;
  const tau = 2*PI;
  const mix = (a,b,f) => a+(b-a)*f;

  IB.footfall = (phase, stride, lift) => {
    const f = phase-Math.floor(phase);
    const u = Math.max(0,(f-.6)/.4);
    return { x:stride*(.3-f+u*u*(3-2*u)), y:-lift*sin(PI*u)**2,
      curl:.31*sin(tau*u), planted:f<.6 };
  };

  function canvas(w,h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  }

  // Los retratos se miden sobre 320 unidades. La línea central pasa por
  // el hocico o pico. Los dos lados se proyectan por separado al mirar de frente.
  const faces = {
    lince: [
      [225,92,137,156,199,92,10,7,'M137 0H196L218 53H270V124L231 136L217 137L183 155L151 127Z'],
      [251,85,158,150,226,86,9,7,'M158 0H211L229 49H285V123L245 124L219 147L167 119Z'],
      [233,89,140,175,206,89,9,6,'M140 0H188L210 53H270V124L221 134L199 173L148 139Z'],
    ],
    toro: [
      [270,57,168,104,235,52,8,5,'M168 0H320V104H232L201 62H168Z'],
      [274,62,182,107,240,54,7,4,'M182 0H235L252 16H320V107H253L218 83L183 51Z'],
      [278,72,183,120,244,69,6,4,'M183 0H320V120H246L214 79L183 62Z'],
    ],
    buho: [
      [231,85,137,139,202,84,11,11,'M137 0H280V121Q201 157 137 113Z'],
      [233,76,138,129,205,74,11,10,'M138 0H202L211 42H285V111Q208 147 138 103Z'],
      [241,71,143,127,209,68,11,10,'M143 0H209L217 36H290V112Q210 142 143 99Z'],
    ],
  };

  function portrait(img,species,index) {
    const [mid,cy,left,bottom,ex,ey,rx,ry,path] = faces[species][index];
    const c = canvas(640,640);
    c.scale(2,2);
    c.clip(new Path2D(path));
    c.drawImage(img,0,0,320,320);
    const half = mid-left;
    const farEye = {
      lince:[[235,88,6,7],[258,82,5,7],[241,88,5,7]],
      buho:[[236,82,6,9],[239,72,5,8],[244,69,5,8]],
      toro:[null,null,null]
    };
    return { img:c.canvas, mid,cy,half,bottom,ex,ey,rx,ry, farEye:farEye[species][index] };
  }

  function face(ctx,rig,s,x,y,scale,tilt) {
    const { img,mid,cy,half,bottom,ex,ey,rx,ry } = rig.face;
    const turn = sin(s.head+.12*s.shake);
    const extent = scale/half;
    // Cambiar el contorno visible al pasar el hocico por delante del ojo
    // lejano. Conservar la opacidad del pelo en todos los ángulos.
    const profile = rig.profile && abs(turn)>.86;
    const oblique = abs(turn)>.46;

    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(tilt*turn+.078*s.shake+.046*s.pitch);
    if (s.chew) {
      ctx.fillStyle='#edbb66';
      for (let i=0;i<5;i++) {
        const f=(s.actionTime*2+i*.2)%1;
        ctx.beginPath();
        ctx.arc(turn*scale*.59+(i%2 ? 1 : -1)*f*26,scale*.46+f*f*84,
          5*(1-f)*s.chew,0,tau);
        ctx.fill();
      }
    }
    if (profile) {
      ctx.save();
      ctx.scale(turn<0 ? -1 : 1,1);
      ctx.scale(.96+.04*abs(turn),1);
      const { image, x, y, eye }=rig.profile;
      ctx.drawImage(image,-x,-y);
      if (s.blink>.05) eyelid(ctx,image,eye[0]-x,eye[1]-y,eye[0],eye[1],9,6,s,1);
      ctx.restore();
    }
    if (profile) { ctx.restore(); return; }
    ctx.scale(extent,extent);
    ctx.translate(turn*half*.52,-cy);
    for (const sign of [-1,1]) {
      const far = sign*turn>0;
      const width = far ? 1-abs(turn)*.85 : 1+abs(turn)*.23;
      ctx.save();
      ctx.scale(-sign*width,1);
      const ear = (1-s.tuck*.73)*s.listen*(sign<0 ? 1 : .45);
      ctx.transform(1,0,ear*.073,1, -ear*cy*.073,0);
      if (!far || !oblique) {
        ctx.drawImage(img,(mid-half)*2,0,half*2,bottom*2,-half,0,half+.4/width,bottom);
        eyelid(ctx,img,ex-mid,ey,ex,ey,rx,ry,s,2);
      } else {
        ctx.scale(-(1.55-.61*abs(turn))/width,1);
        ctx.drawImage(img,mid*2,0,(320-mid)*2,bottom*2,-.55,0,320-mid,bottom);
        const eye=rig.face.farEye;
        if (eye) eyelid(ctx,img,eye[0]-mid,eye[1],...eye,s,2);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function eyelid(ctx,img,x,y,ex,ey,rx,ry,s,resolution) {
    if (s.blink<.01) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath();
    ctx.ellipse(0,0,rx+1,ry+1,0,0,tau);
    ctx.clip();
    const edge=(ry+1)*(2*s.blink-1);
    ctx.fillStyle=s.bull ? '#392c25' : '#bf986f';
    ctx.fillRect(-rx-1,-ry-1,2*rx+2,edge+ry+1);
    ctx.drawImage(img,resolution*(ex-rx),resolution*(ey+ry+1),resolution*2*rx,
      resolution*ry*.8,-rx,-ry,2*rx,edge+ry+1);
    ctx.strokeStyle='#211a17';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(-rx,0);
    ctx.quadraticCurveTo(0,ry*.65,rx,0);
    ctx.stroke();
    ctx.restore();
  }

  // Secciones de pelo tomadas del flanco, hombro y patas. Al redondear
  // los extremos el codo sigue cubierto durante toda la flexión.
  function muscle(img,rect,top,bottom) {
    const c = canvas(144,240);
    const p = new Path2D();
    p.moveTo(72-top,63);
    p.bezierCurveTo(72-top,1,72+top,1,72+top,63);
    p.bezierCurveTo(72+top,111,72+bottom,142,72+bottom,184);
    p.bezierCurveTo(72+bottom,244,72-bottom,244,72-bottom,184);
    p.bezierCurveTo(72-bottom,142,72-top,111,72-top,63);
    c.clip(p);
    c.drawImage(img,...rect,0,0,144,240);
    const light = c.createLinearGradient(4,0,140,0);
    light.addColorStop(0,'#1c0c0587');
    light.addColorStop(.38,'#ffe7ca0a');
    light.addColorStop(.7,'#29170c0a');
    light.addColorStop(1,'#180b0559');
    c.fillStyle = light;
    c.fillRect(0,0,144,240);
    return c.canvas;
  }

  function bone(c,img,a,b,r,tip=r) {
    const dx=b.x-a.x, dy=b.y-a.y, len=hypot(dx,dy);
    c.save();
    c.translate(a.x,a.y);
    c.rotate(-atan2(dx,dy));
    // Casquetes y caña por separado: la articulación conserva su volumen
    // incluso si el hueso apunta casi directamente a la cámara.
    const w=2.24*r;
    c.drawImage(img,0,0,144,63,-w/2,-1.23*r,w,1.23*r+.5);
    c.drawImage(img,0,63,144,121,-w/2,0,w,len+.5);
    c.drawImage(img,0,184,144,56,-w/2,len,w,1.22*tip);
    c.restore();
  }

  function mammal(img,bull,index) {
    const h=img.height, y=[145,110,135][index];
    const fur=bull ? [125,91,142,107] : [146,y+10,139,92];
    const side=canvas(480,h);
    const head=bull ? [
      [380,65,[410,60],'M267 0H480V150L367 135L339 67L281 80Z'],
      [392,72,[421,64],'M302 0H480V158L356 116L340 77L309 79Z'],
      [393,75,[415,73],'M309 0H480V168L375 132L348 84L363 55Z']
    ] : [
      [393,123,[431,121],'M304 0H480V225L380 205L336 128Z'],
      [407,94,[439,87],'M326 0H480V179L377 166L341 106Z'],
      [411,108,[441,99],'M344 0H480V208L394 204L347 120Z']
    ];
    const [x,cy,eye,path]=head[index];
    side.clip(new Path2D(path));
    side.drawImage(img,0,0);
    const torso=canvas(480,h);
    const contours=bull ? [
      'M47 148Q47 67 119 61H307L358 143Q335 240 240 221L145 202Q56 231 47 148',
      'M41 128Q45 57 115 56H305L353 138Q341 229 242 215L132 195Q43 207 41 128',
      'M41 138Q45 60 127 62Q321 33 352 145Q324 244 244 226L128 208Q49 219 41 138'
    ] : [
      'M53 210Q70 120 155 127Q361 136 366 223Q357 301 263 290L153 277Q55 300 53 210',
      'M48 174Q52 80 126 80Q345 88 359 161Q329 256 229 246L136 232Q51 246 48 174',
      'M44 197Q52 112 125 110Q346 112 361 193Q344 288 236 282L145 260Q49 273 44 197'
    ];
    torso.clip(new Path2D(contours[index]));
    torso.drawImage(img,0,0);
    const legs=bull ? [234,108,76,151] : [246,y+6,88,137];
    const c=canvas(90,60);
    const fx=bull ? [287,283,278][index] : [309,305,311][index];
    const fw=bull ? 42 : 62;
    c.clip(new Path2D(bull ? 'M6 3H28L42 34V37H1Z' : 'M1 3H40L63 19V37H2Z'));
    c.drawImage(img,fx-fw/2,h-37,fw,37,0,0,fw,37);
    const tail=canvas(80,260);
    if (bull) {
      tail.clip(new Path2D('M0 0H80V39L42 69L27 182L28 245H0Z'));
      tail.drawImage(img,0,-68);
    } else {
      tail.clip(new Path2D('M0 0H80L65 67H0Z'));
      tail.drawImage(img,0,-[185,154,181][index]);
    }
    return { profile:{image:side.canvas, x, y:cy, eye}, torso:torso.canvas, spine:bull ? [145,134,148][index] : [217,170,200][index],
      flank:muscle(img,fur,65,58), shoulder:muscle(img,legs,65,37),
      shin:muscle(img,bull ? [250,152,34,120] : [269,y+39,44,124],64,54), foot:c.canvas,fw,tail:tail.canvas };
  }

  // La articulación intermedia pertenece al círculo de intersección de
  // dos huesos. Proyectar el plano de flexión según el rumbo del animal.
  function hinge(a,b,l1,l2,side) {
    const dx=b.x-a.x, dy=b.y-a.y, d=Math.max(.001,hypot(dx,dy));
    const u=IB.clamp((l1*l1-l2*l2+d*d)/(2*d),0,l1);
    const v=Math.sqrt(Math.max(0,l1*l1-u*u))*side;
    return { x:a.x+(dx*u+dy*v)/d, y:a.y+(dy*u-dx*v)/d };
  }

  function quadruped(c,rig,s) {
    const { bull,yaw,t,weight,phase,hipFold,chestFold,tuck,breath,feet }=s;
    const side=sin(yaw), forward=cos(yaw);
    const cycle=tau*phase;
    const bob=weight*(bull ? 4 : 7)*cos(2*cycle);
    const shift=weight*8*sin(cycle)+4*sin(t*1.7)*(1-tuck);
    const crouch=s.compression*31+s.pet*10+(s.weak ? 13 : 0);
    const hipHeight=mix((bull ? 216 : 231)+bob-crouch,86+breath,hipFold);
    const chestHeight=mix((bull ? 219 : 225)-bob*.53-crouch-23*s.investigate,84+3*breath,chestFold);
    function project(along,across,height) {
      return { x:along*side+(across+shift)*forward, y:-height+(along*forward-across*side)*.105-5 };
    }
    const hip=project(-123,0,hipHeight), chest=project(69,0,chestHeight);
    const sorted=feet.slice().sort((a,b)=>a.depth-b.depth);
    function leg(foot) {
      const { front,sign,localX,localY }=foot;
      const fold=front ? chestFold : hipFold;
      const root=project(front ? 72 : -125,sign*(front ? 38 : 40),
        (front ? chestHeight : hipHeight)+weight*sign*5*sin(cycle));
      const paw={ x:localX, y:localY-22 };
      const bend=side*(front ? -.63 : .79);
      const ankle={ x:paw.x+(front ? 1 : -1)*side*(9+fold*38),
        y:paw.y-mix(front ? 46 : 61,7,fold) };
      const joint=hinge(root,ankle,front ? 84 : 88,front ? 75 : 81,bend);
      joint.y=Math.min(joint.y,localY-25);
      const width=bull ? 17 : 20;
      const r=front ? bull ? 47 : 40 : 54;
      bone(c,rig.shin,ankle,paw,width);
      bone(c,rig.shin,joint,ankle,width+3,width);
      bone(c,rig.shoulder,root,joint,r,27);
      c.save();
      c.translate(paw.x,paw.y);
      c.scale((side<0 ? -1 : 1)*(.87+.13*abs(side)),1);
      c.rotate(foot.curl || 0);
      c.drawImage(rig.foot,-rig.fw/2,-15);
      c.restore();
    }
    c.save();
    c.translate(hip.x,hip.y);
    c.scale(side,1);
    const swish=(sin(3*t)+.53*sin(5.1*t)+s.pet*sin(12*t))*(1-.91*tuck)*(s.happy ? 1.3 : s.weak ? .4 : 1);
    c.translate(-67,bull ? -21+28*hipFold : 0);
    c.rotate(bull ? .16*swish-1.34*hipFold : .42*swish);
    if (bull) {
      c.beginPath();
      c.rect(-64,-14,98,244);
      c.clip();
    }
    c.drawImage(rig.tail,-44,bull ? -58 : -32);
    c.restore();
    for (const foot of sorted) if (foot.depth<0) leg(foot);
    c.save();
    c.translate(hip.x,hip.y);
    const length=.41+.59*abs(side);
    c.transform(side<0 ? -length : length,(chest.y-hip.y)/192,0,1+.024*breath,-(side<0 ? -1 : 1)*89*(1-abs(side)),0);
    c.drawImage(rig.torso,-121,-rig.spine);
    c.restore();
    for (const foot of sorted) if (foot.depth>=0) leg(foot);

    const lower=s.investigate*(bull ? 143 : 122)+s.pitch*14+s.chew*5*sin(18*s.actionTime);
    const neckHeight=mix((bull ? 67 : 94)-lower+(s.weak ? -21 : 0)+3*breath,8,tuck);
    const head=project(151+20*s.investigate-25*tuck,0,chestHeight+neckHeight);
    head.x+=9*sin(s.head)+s.shake*8;
    bone(c,rig.flank,{ x:chest.x-14*side,y:chest.y-13 },head,bull ? 73 : 58,41);
    face(c,rig,s,head.x,head.y,(bull ? 103 : 81)*(rig.juvenile ? 1.18 : 1),
      .19*s.pitch+.32*s.investigate-.16*s.pet+.15*tuck+.035*weight*sin(2*cycle));
  }

  function bird(img,flight) {
    const c=canvas(640,640);
    c.scale(2,2);
    c.clip(new Path2D('M0 130L142 111Q198 88 228 121L286 320H0Z'));
    c.drawImage(img,0,0,320,320);
    const wing=canvas(260,240);
    wing.clip(new Path2D('M0 0H158Q195 55 206 115L252 175Q208 213 155 216H0Z'));
    wing.drawImage(flight,0,0,392,280);
    const air=canvas(392,280);
    // Cola, vientre y garras recogidas. El borde superior queda cubierto
    // por el nacimiento del ala y la gorguera.
    air.clip(new Path2D('M53 236L143 216Q205 200 232 173L289 161L302 222L262 280H48Z'));
    air.drawImage(flight,0,0,392,280);
    return { body:c.canvas, air:air.canvas, wing:wing.canvas };
  }

  function owl(c,rig,s) {
    const { yaw,t,spread,breath,tuck,compression }=s;
    const side=sin(yaw);
    const height=1.39-.23*tuck-.13*compression-.48*spread+.014*breath;
    const cx=side*mix(40,106,spread);
    const cy=-height*212+10*s.pitch+13*s.pet+22*s.investigate+22*tuck+spread*21+(s.weak ? 14 : 0);
    const airborne=IB.clamp((spread-.23)*1.6,0,1);
    function wing(sign) {
      if (!spread) return;
      const angle=sin(s.flap)+.15*sin(2*s.flap);
      c.save();
      c.translate(cx*.14+sign*25,cy+22);
      c.scale(-sign,1);
      c.rotate(-.62+angle*.87*spread-1.37*(1-spread));
      c.scale((.11+.87*spread)*(.99-.16*abs(side)),.21+.65*spread);
      // Las rémiges se retrasan respecto al húmero al invertir el batido.
      c.drawImage(rig.wing,116,0,144,240,-96,-179,144,240);
      c.translate(-95,-74);
      c.transform(1,.21*cos(s.flap)*spread,0,1,0,0);
      c.drawImage(rig.wing,0,0,119,240,-117,-105,119,240);
      c.restore();
    }
    const near=side<0 ? 1 : -1;
    wing(-near);
    if (airborne) {
      c.save();
      c.translate(cx,cy);
      c.scale((side<0 ? -1 : 1)*(.57+.65*abs(side)),1.12);
      c.rotate(-.8*(1-airborne));
      c.scale(.55+.45*airborne,1);
      c.drawImage(rig.air,-308,-182);
      c.restore();
    }
    if (airborne<1) for (const sign of [-1,1]) {
      c.save();
      // Recoger el cuerpo posado hacia los hombros y extender las garras
      // en el último tramo de la aproximación.
      c.translate(cx*airborne,cy*airborne);
      c.scale(1-airborne*.63,1-airborne);
      const direction=sign*side;
      c.scale(-sign*(1-.19*direction),1);
      const shear=direction*(.22+.42*spread);
      c.transform(1.22,0,shear,height,-1.22*185-shear*317,-height*317);
      c.drawImage(rig.body,0,0,370,640,0,0,185.4,320);
      c.restore();
    }
    wing(near);
    face(c,rig,s,cx,cy,109+breath*1.5-31*spread,.15*s.pitch+.07*sin(t*2.4)-.21*s.pet+.25*tuck);
  }

  IB.locomotion = (species,stage) => {
    const index=['cria','joven','adulto'].indexOf(stage);
    const birdOfPrey=species==='buho';
    const images=['normal',birdOfPrey ? 'alto' : 'paso'].map(name=>{
      const img=new Image();
      img.src=`img/${species}-${stage}-${name}.webp`;
      return img;
    });
    let rig;
    return {
      ready:()=>images.every(img=>img.complete && img.naturalWidth),
      draw(ctx,s) {
        if (!rig) {
          rig=birdOfPrey ? bird(...images) : mammal(images[1],s.bull,index);
          rig.face=portrait(images[0],species,index);
          rig.juvenile=index===0;
        }
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
        ctx.translate(416,736);
        ctx.scale(640/480,640/480);
        if (birdOfPrey) owl(ctx,rig,s);
        else quadruped(ctx,rig,s);
      },
    };
  };
})();
