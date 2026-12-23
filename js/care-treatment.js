// El gesto se acumula en coordenadas del animal. Las manchas se mueven con él.
// Durante un contacto sólo se toca la copia de trabajo, nunca la partida.
(function () {
  const tau = 2 * Math.PI;
  const unit = n => Math.max(0, Math.min(1, n));
  const span = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  const paper = '#fff6db', brass = '#ffc76a', jade = '#8ff4d1';

  function sheet(api, size) {
    const canvas = api.layer.ownerDocument.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.scale(size,size);
    ctx.lineCap = 'round';
    return ctx;
  }
  function dot(ctx,x,y,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }
  function line(ctx,x,y,xx,yy,width,color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(xx,yy);
    ctx.stroke();
  }
  // Una hoja, una brizna o una punta de pelo nacen de la misma curva.
  function blade(ctx,x,y,dx,dy,w,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+dx*.6-w,y+dy*.35,x+dx,y+dy);
    ctx.quadraticCurveTo(x+dx*.6+w,y+dy*.55,x,y);
    ctx.fill();
  }
  function patch(api, part, side) {
    const head = part==='head', texture = sheet(api,128);
    // Muestreo de área por ángulo áureo. Las fibras exteriores siguen el
    // contorno, las centrales se entrecruzan. No se leen píxeles de la GPU.
    const hairs = Array.from({length:48}, (_,i)=>{
      const r = Math.sqrt((i+.5)/48), angle = i*2.39996;
      return { x:r*Math.cos(angle)*.070, y:r*Math.sin(angle)*.052,
        size:.016+.007*Math.cos(angle*2.7), turn:Math.sin(angle*5.2) };
    });
    const data = new Float32Array(hairs.length);
    return { part, side, head, texture, hairs, data, preview:data.slice(),
      tint:head?{lince:'#a85714',buho:'#4b4778',toro:'#892e13'}[api.species]:'#b4875f',
      label:head?'Frente':'Pecho', dirty:true, covered:0,
      center(){
        const [x,y] = api.anchors[part];
        return [x+side*(head?.069:.056), y-(head?.028:.014)];
      }
    };
  }

  // Precálculo de la superficie húmeda. Sólo se repinta la placa de 128 px
  // que cambia al frotar. En reposo se reutilizan las dos texturas.
  function paint(area, brush, washing, debris) {
    const ctx = area.texture;
    ctx.clearRect(0,0,1,1);
    ctx.save();
    ctx.translate(.5,.5);
    ctx.scale(4.5,4.5);
    area.hairs.forEach(({x,y,size:r,turn},i)=>{
      const dose = area.preview[i];
      if (brush) {
        const wind = (1-dose)*(.021*turn+area.side*.024)+dose*area.side*.01;
        const tip = (2*dose-1)*r*1.7;
        ctx.globalAlpha = .9-.7*dose;
        blade(ctx,x,y,wind,tip,.016,'#261e20a1');
        blade(ctx,x-.002,y-.003,wind,tip,.014,area.tint);
        blade(ctx,x-.004,y-.004,wind,tip,.006,'#fff0c4c9');
        return;
      }
      if (washing && dose<1) {
        ctx.globalAlpha = 1-dose;
        // Dejar asomar el color original entre los restos de la excursión.
        if (debris==='lince') {
          const a = turn*.011+area.side*.006;
          dot(ctx,x,y,r*.84,'#64532875');
          if (i%2) {
            blade(ctx,x-a,y+r,2*a,-2*r,.016,'#313e19');
            blade(ctx,x-a,y+r-.002,2*a,-2*r,.011,i%3?'#acbd59':'#ebc264');
          }
        } else if (debris==='buho') {
          dot(ctx,x,y,r,'#c7731873');
          dot(ctx,x,y,r*.39,i%3?'#ffcd57':'#fff09c');
          dot(ctx,x*1.15,y*1.22,r*.15,'#ffefa5');
        } else {
          ctx.fillStyle=i%3?'#51341cc0':'#754d2eb8';
          ctx.beginPath();
          ctx.ellipse(x,y,r*1.2,r*.57,area.side*-.65,0,tau);
          ctx.fill();
          dot(ctx,x*1.25,y*1.28,r*.33,'#483022b0');
          if (i%3===0) line(ctx,x-r*.3,y-r*.5,x+r*.02,y-r*.69,.004,'#d7ad7694');
        }
      }
      // El jabón crece donde se levantó la suciedad. Al aclarar disminuye
      // el radio de cada pompa hasta dejar a la vista el pelaje.
      const wet = washing?dose:1-dose;
      if (wet>.02) {
        const radius = r*Math.sqrt(wet);
        ctx.globalAlpha = Math.min(1,wet*2);
        dot(ctx,x,y,radius,'#5396a599');
        dot(ctx,x,y-.001,radius*.92,'#ddf4f2dc');
        dot(ctx,x-radius*.32,y-radius*.45,radius*.27,'#fff');
      }
    });
    ctx.restore();
    area.dirty = false;
  }

  // Longitud del segmento bajo un cepillo circular. Dos muestras separadas
  // dan la misma cobertura que muchos eventos intermedios en la misma recta.
  function sweep(area, a, b, washing) {
    if (area.covered===1) return;
    const len = span(a,b);
    if (len<.00001) return;
    const [x,y] = area.center();
    const dx = (b[0]-a[0])/len, dy = (b[1]-a[1])/len;
    const alignment = dy*.95 + area.side*dx*.30;
    const weight = washing ? 1-.24*alignment : unit((alignment+.23)/1.1);
    if (!weight) return;
    let total = 0;
    for (let i=0;i<area.hairs.length;i++) {
      const hair = area.hairs[i];
      const px = x+hair.x-a[0], py = y+hair.y-a[1];
      const offset = px*dy - py*dx;
      const chord = .074**2 - offset**2;
      if (chord>0 && area.preview[i]<1) {
        const along = px*dx + py*dy, half = Math.sqrt(chord);
        const length = Math.min(len,along+half)-Math.max(0,along-half);
        if (length>0) {
          area.preview[i] = unit(area.preview[i]+weight*length/.109);
          area.dirty = true;
        }
      }
      total += area.preview[i];
    }
    area.covered = unit(total/(area.hairs.length*.79));
  }

  function wash(api,ctx,side) {
    const brush = api.pref.brush;
    const debris = api.c.ultimaAventura ? api.species : 'barro';
    const areas = [patch(api,'head',side),patch(api,'body',-side)];
    let washing = !brush, cleared, done, hand, lastMeter, lastZones;
    const drops=[];
    const down = api.species==='buho' ? 'las plumas' : 'el pelo';
    api.title(brush?'Cepillado':'Aseo de campo');

    function meter() {
      const progress = (areas[0].covered+areas[1].covered)/2;
      const value = Math.floor((brush ? progress : ((washing?0:1)+progress)/2)*100);
      const n = Number(areas[0].covered===1)+Number(areas[1].covered===1);
      if (lastMeter!==value || lastZones!==n) {
        lastMeter=value;
        lastZones=n;
        api.meter(value/100,n+' / 2 zonas');
        if (n===2 && hand) api.phase(washing?'Suelta para aclarar':'Suelta para terminar');
      }
    }
    function describe() {
      api.phase(brush?'Cepillar':washing?'Enjabonar':'Aclarar');
      const left = areas.filter(area=>area.covered<1);
      const where = left.length===1 ? (left[0].head?'la frente':'el pecho') : 'las dos zonas';
      if (api.simple) api.hint(washing?'Enjabona '+where+'.':(brush?'Peina ':'Aclara ')+where+'.');
      else api.hint(washing?'Frota '+where+' hasta que aparezca espuma.':
        (brush?'Peina ':'Aclara ')+where+' hacia abajo, siguiendo '+down+'.');
    }
    describe();
    meter();
    function finishStroke(t) {
      if (areas.some(area=>area.covered===1 && area.before<1)) api.pulse('light');
      for (const area of areas) {
        if (area.covered===1) { area.preview.fill(1); area.dirty=true; }
        area.data.set(area.preview);
      }
      if (areas.every(area=>area.covered===1)) {
        if (washing) {
          washing = false;
          for (const area of areas) {
            area.covered=0;
            area.data.fill(0);
            area.preview.fill(0);
          }
          api.sound('tap',525,0);
        } else {
          meter();
          if (api.commit({technique:'manto'}).ok) {
            done=t;
            api.phase(brush?'Manto peinado':'Manto limpio');
            api.hint(api.species==='buho'?'Vuelve a ahuecar las plumas.':'El manto recupera su brillo.');
          }
          return;
        }
      }
      meter();
      describe();
      api.refresh();
    }
    function move(at,t) {
      if (!hand) return;
      areas.forEach(area=>sweep(area,hand,at,washing));
      if (!brush && !api.reduced && areas.some(area=>area.dirty) &&
          span(at,hand)>.002 && (!drops.length || t-drops[drops.length-1].t>.045)) {
        drops.push({x:at[0],y:at[1],t,dx:Math.sin(t*17)*.055});
      }
      hand=at;
      meter();
    }
    function cancel() {
      if (!hand) return;
      for (const area of areas) {
        area.preview.set(area.data);
        area.covered=area.before;
        area.dirty=true;
      }
      hand=null;
      drops.length=0;
      describe();
      meter();
    }
    return {
      onSimple:describe,
      begin(at) {
        hand=at;
        for (const area of areas) area.before=area.covered;
      },
      move, cancel,
      end(at,t) {
        if (!hand) return;
        move(at,t);
        hand=null;
        const changed = areas.some(area=>area.covered>area.before);
        finishStroke(t);
        if (!changed && done==null) api.hint(washing?'Arrastra el dedo por las manchas.':
          'Desliza de arriba abajo sobre '+(brush?'los mechones.':'la espuma.'));
      },
      options() {
        if (!api.simple) return [];
        const verb = brush?'Peinar':washing?'Enjabonar':'Aclarar';
        return areas.filter(area=>area.covered<1).map(area=>[verb+' '+area.label.toLowerCase(),()=>{
          area.covered=1;
          finishStroke(api.t);
        }]);
      },
      frame(dt,t) {
        if (done!=null) {
          const f=unit((t-done)/1.25);
          if (!cleared) { ctx.clearRect(0,0,1,1); cleared=true; }
          return { progress:f, joy:Math.sin(Math.PI*f) };
        }
        ctx.clearRect(0,0,1,1);
        let contact = 0;
        for (const area of areas) {
          const [x,y] = area.center();
          if (area.dirty) paint(area,brush,washing,debris);
          ctx.drawImage(area.texture.canvas,x-1/9,y-1/9,2/9,2/9);
          if (hand) contact = Math.max(contact,unit(1-span(hand,[x,y])/.155));
        }
        if (api.animal) {
          ctx.globalCompositeOperation='destination-in';
          ctx.drawImage(api.animal,0,0,1,1);
          ctx.globalCompositeOperation='source-over';
        }
        while (drops.length && t-drops[0].t>.5) drops.shift();
        for (const drop of drops) {
          const age=unit((t-drop.t)*2), x=drop.x+age*drop.dx, y=drop.y+age*age*.19;
          dot(ctx,x,y,(1-age)*.010,'#99cad0d9');
          dot(ctx,x,y-.002,(1-age)*.005,'#fff');
        }
        if (!washing) for (const area of areas) {
          if (area.covered===1) continue;
          const [x,y] = area.center(), s=area.side;
          const u = api.reduced ? .5 : (t*.65)%1;
          const tx=x+s*(.088+u*.026), ty=y-.04+u*.075;
          // La guía sigue la caída de las plumas o del pelo.
          ctx.globalAlpha=.68+.3*Math.sin(u*Math.PI);
          for (const [w,c] of [[.013,'#32261199'],[.006,paper]]) {
            line(ctx,tx,ty,tx+s*.013,ty+.04,w,c);
            line(ctx,tx+s*.013,ty+.04,tx-.007+s*.007,ty+.023,w,c);
            line(ctx,tx+s*.013,ty+.04,tx+.015+s*.013,ty+.026,w,c);
          }
          ctx.globalAlpha=1;
        }
        return { x:hand?hand[0]*2-1:0, y:hand?hand[1]*2-1:0,
          pet:.42*contact, tilt:hand?(hand[0]-.5)*contact:0 };
      }
    };
  }

  // La vibración se siente bajo la mano y se lee en una onda. La primera
  // exploración localiza la señal. Después, una mano estable la suaviza.
  function examine(api,ctx,side) {
    const check = api.c.nec.salud>=60;
    const head = (side===1)!==(api.species==='buho');
    const where = head?'la frente':'el pecho';
    const period = {lince:1.04,buho:1.24,toro:1.45}[api.species];
    const center = () => api.anchors[head?'head':'body'];
    const near = at => span(at,center())<=.146;
    let located=false, held, last, position, previous, travel=0, calm=0, done, lastMeter;
    api.title(check?'Revisión de campo':'Pulso y alivio');

    function meter() {
      const value = Math.floor((located ? .28+.72*calm : 0)*100);
      if (value!==lastMeter) {
        api.meter(value/100,located?(head?'Frente':'Pecho'):'Buscar pulso');
        lastMeter=value;
      }
    }
    function describe() {
      if (!located) {
        api.phase(check?'Revisión preventiva':'Explorar');
        api.hint(api.simple?(head?'La señal vibra entre las orejas.':'La señal sigue el movimiento de las costillas.'):
          'Toca la zona donde se marca el pulso.');
      } else {
        api.phase(check?'Tomar el pulso':'Calmar');
        api.hint(api.simple?'Acompaña el pulso en '+where+'.':
          'Mantén la mano en '+where+' hasta que la onda se calme.');
      }
      meter();
    }
    describe();

    function locate(correct) {
      if (!correct) {
        api.phase(check?'Revisión preventiva':'Explorar');
        api.hint('La señal está en '+where+'.');
        return;
      }
      located=true;
      api.pulse('light');
      api.sound('pulse');
      describe();
      api.refresh();
    }
    function settle(t) {
      if (done!=null) return;
      calm=1;
      meter();
      if (api.commit({technique:'alivio',check}).ok) {
        done=t;
        api.phase(check?'Revisión completa':'Pulso estable');
        api.hint(check?'El pulso es regular.':'La tensión cede y se relaja.');
      }
    }

    // Medir tiempo válido y desplazamiento real. Los eventos más frecuentes
    // del lápiz o de una pantalla de 120 Hz no aceleran la recuperación.
    function sample(at,t) {
      if (!held) return;
      // Varios pointermove pueden preceder a un mismo fotograma.
      travel+=span(held,at);
      const duration = Math.max(0,t-last);
      if (duration && located && calm<1 && near(held) && near(at)) {
        const still = Math.max(0,duration-.9*travel);
        calm = unit(calm+still/period);
        if (calm===1) {
          api.pulse('light');
          api.sound('settle');
          api.hint('Pulso estable. Retira la mano.');
        }
        meter();
      }
      if (duration) travel=0;
      last=t;
      held=at;
    }
    function cancel() {
      if (!held) return;
      held=null;
      calm=previous;
      describe();
    }

    // Todo el trazo queda a la vista por encima del pulgar. La amplitud
    // baja con el contacto. La opción de movimiento reducido usa una
    // silueta estática que sigue mostrando el grado de estabilización.
    function trace(x,y,t,k) {
      const u = api.reduced?.25:(t/period)%1;
      const beat = Math.sin(Math.PI*u)**6;
      const color = calm>.9?jade:brass;
      const radius=.082+.024*beat*(1-calm);
      const halo=ctx.createRadialGradient(x,y,0,x,y,radius);
      halo.addColorStop(0,color+'c4');
      halo.addColorStop(1,color+'00');
      ctx.globalAlpha=k;
      dot(ctx,x,y,radius,halo);
      const yy=y-(head?.094:.079), w=.168;
      const glow=ctx.createLinearGradient(x-w,yy,x+w,yy);
      glow.addColorStop(0,'#1d261700');
      glow.addColorStop(.24,'#1d2617bb');
      glow.addColorStop(.76,'#1d2617bb');
      glow.addColorStop(1,'#1d261700');
      line(ctx,x-w,yy,x+w,yy,.046,glow);
      ctx.beginPath();
      for (let i=0;i<=64;i++) {
        const a=i/64;
        const ripple=Math.sin((a-u)*tau*4)*Math.sin(Math.PI*a)**3;
        const v=yy+.022*(1-calm)*ripple+.005*Math.sin(tau*(a-u))*Math.sin(Math.PI*a);
        ctx.lineTo(x+(2*a-1)*w,v);
      }
      ctx.strokeStyle='#2d281c99';
      ctx.lineWidth=.010;
      ctx.stroke();
      ctx.strokeStyle=calm>.9?jade:paper;
      ctx.lineWidth=.005;
      ctx.stroke();
      dot(ctx,x,y,.007+.004*beat,color);
      ctx.globalAlpha=1;
      return beat;
    }

    return {
      onSimple:describe,
      begin(at,t) {
        previous=calm;
        travel=0;
        last=t;
        held=at;
        position=near(at);
      },
      move:sample, cancel,
      end(at,t) {
        if (!held) return;
        sample(at,t);
        held=null;
        if (!located) return locate(near(at));
        if (calm===1 && near(at)) return settle(t);
        if (!near(at) && calm===1) calm=previous;
        api.hint('Deja la mano quieta en '+where+' hasta que se estabilice.');
        meter();
      },
      options() {
        if (!api.simple) return [];
        if (!located) return [['Frente',()=>locate(head)],['Pecho',()=>locate(!head)]];
        return [['Estabilizar el pulso',()=>settle(api.t)]];
      },
      frame(dt,t) {
        ctx.clearRect(0,0,1,1);
        if (held) sample(held,t);
        const [x,y]=center();
        const f=done==null?0:unit((t-done)/1.2);
        const beat=f<.5?trace(x,y,t,1-2*f):0;
        const touch=held && near(held);
        if (touch && !position) api.pulse('light');
        if (!located && held) api.phase(touch?'Pulso localizado':check?'Revisión preventiva':'Explorar');
        position=touch;
        return { progress:f, healed:check||done!=null, approach:touch ? .6+.4*calm : calm,
          shiver:api.reduced?0:beat*(1-calm)*(check ? .15 : .85),
          pet:touch ? .35 : 0, relief:touch ? .7*calm : Math.sin(Math.PI*f),
          joy:Math.sin(Math.PI*f),
          x:held?held[0]*2-1:0, y:held?held[1]*2-1:.17 };
      }
    };
  }

  IB.careTreatment = api => {
    const ctx = sheet(api,480);
    ctx.canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
    api.layer.append(ctx.canvas);
    const side = ['jugar','combatir'].includes(api.c.ultimaAventura)?1:-1;
    const scene = api.mode==='curar' ? examine(api,ctx,side) : wash(api,ctx,side);
    scene.destroy=()=>ctx.canvas.remove();
    return scene;
  };
})();
