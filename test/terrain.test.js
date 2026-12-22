const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB=require('../js/data');
const glMatrix=require('gl-matrix');
for(const name of ['locomotion','movement','animal-mesh','mammals','owl','terrain',
  'scenery','grass','faces','markings','wildlife']) {
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),{IB,glMatrix});
}
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);

function state(species='lince') {
  const actor={species,mood:'normal',pace:1,offset:.12,start:0,until:0};
  const s=Object.assign(IB.newMotion(actor),{w:393,h:532,width:258,base:456,
    slope:.185,ceiling:103,volume:true,stationary:true,heading:.76,light:'dia'});
  IB.advanceMotion(s,actor,0,0);
  s.environment=IB.sceneLight(s);
  return {s,actor};
}

test('la cámara deja el recorrido en la hierba a cualquier distancia y tamaño de pantalla',()=>{
  for(const [w,h,base] of [[320,230,198],[393,532,456],[430,664,588],[337,305,246],
    [270,216,157],[500,860,784],[700,340,295],[393,803,658],[430,932,764],[320,736,603]]) {
    for(const species of ['lince','toro','buho']) {
      const {top,left,fullWidth,fullHeight,meadow}=IB.scenicView({w,h,base,
        owl:species==='buho',bull:species==='toro'});
      assert.ok(left<=-12 && left+fullWidth>=w+12);
      assert.ok(top<=0 && top+fullHeight+meadow>=h);
      near(fullHeight/fullWidth,1.5);
      const horizon=top+.47*fullHeight;
      const foreground=top+.79*fullHeight+meadow;
      assert.ok(base-.16*h>=horizon+10);
      assert.ok(base<=foreground+1e-6);
      if(h>=w) {
        // Quedan en cuadro hasta el extremo de la vela y el agua del salto.
        const [start,end]=species==='toro'?[.143,.321]:species==='buho'?[.749,.91]:[.176,.879];
        assert.ok(left+start*fullWidth>=8 && left+end*fullWidth<=w-8);
      }
    }
  }
});

test('la luna queda entre la botonera y el horizonte o sólo se conserva su resplandor',()=>{
  for(const species of ['lince','toro','buho']) {
    for(const [w,h] of [[320,568],[393,803],[430,932]]) {
      const s={w,h,base:h*.82,owl:species==='buho',bull:species==='toro'};
      const view=IB.scenicView(s);
      for(const inset of [0,20,47,59]) {
        s.ceiling=59+inset;
        const moon=IB.moonPosition(s,view,8);
        if(inset===0) assert.ok(moon);
        if(!moon) continue;
        assert.ok(moon.y-moon.r>=s.ceiling+3.99);
        assert.ok(moon.y+moon.r<=view.top+view.fullHeight*(s.owl?.149:s.bull?.233:.182)+1e-6);
      }
      assert.equal(IB.moonPosition({...s,ceiling:200},view,-8),null);
    }
  }
});

test('la velocidad compartida por los tallos y las aspas es la derivada de su recorrido',()=>{
  const dt=1e-4;
  for(let t=0;t<310;t+=.237) {
    const flow=IB.breeze(t);
    assert.ok(flow.wind>0 && flow.wind<=1.16);
    near(flow.wind,(IB.breeze(t+dt).travel-IB.breeze(t-dt).travel)/(2*dt));
  }
});

test('el reflejo de la luciérnaga coincide con su posición incluso durante un vuelo',()=>{
  const {s}=state('buho');
  for(let t=0;t<27;t+=.37) {
    s.t=t;
    const ref=IB.firefly(s,1);
    for(const depth of [0,.5,1]) {
      s.size=s.width*(1-.41*depth);
      s.x=91+177*depth;
      s.ground=s.base-depth*.16*s.h;
      s.flight=s.size*.4*Math.abs(Math.sin(t));
      const {x,y,floor,point:[px,py,z,power]}=IB.firefly(s,.7);
      const scale=s.size/480*(1+z*.00026);
      near(s.x+px*scale,x);
      near(s.ground-s.flight-(py-s.slope*z)*scale,y);
      near(s.ground+s.slope*z*scale,floor);
      near(x,ref.x);
      near(y,ref.y);
      near(power,.7*ref.power);
      assert.ok(power>0 && power<=.7 && x>0 && x<s.w && y<floor);
    }
  }
});

test('el pincel del pelaje se reconstruye al recuperar el contexto sin variar de dibujo',()=>{
  const brush=IB.brushTexture();
  assert.equal(brush.length,128*128*3);
  assert.deepEqual(brush,IB.brushTexture());
  for(let channel=0;channel<3;channel++) {
    const values=brush.filter((v,k)=>k%3===channel);
    const avg=values.reduce((sum,v)=>sum+v,0)/values.length;
    assert.ok(avg>110 && avg<145);
    assert.ok(Math.max(...values)-Math.min(...values)>160);
  }
});

test('la transición de luz y el sueño usan el mismo reloj que la criatura',()=>{
  const {s}=state();
  const day=IB.sceneLight(s);
  s.light='dorado';
  const sunset=IB.sceneLight(s);
  assert.ok(sunset.sunX<day.sunX && sunset.tint[2]<day.tint[2]);
  const frozen=IB.sceneLight({...s,dt:0},day,true);
  near(frozen.day,1);
  const simulate=fps=>{
    let env=day;
    for(let i=0;i<fps;i++) env=IB.sceneLight({...s,dt:1/fps},env,true);
    return env;
  };
  const n=simulate(30);
  assert.ok(n.night>.95 && n.sunX>0 && n.tint[2]>n.tint[0]);
  near(n.night,simulate(120).night);
  near(IB.sceneLight({...s,light:'dia'},null,true).night,1);
  assert.ok(IB.sceneLight({...s,depth:1}).mist>day.mist);
});

test('un pie plantado conserva el punto de contacto al variar distancia y rumbo',()=>{
  const {s}=state();
  for(const depth of [0,.28,.59,1]) {
    s.size=s.width*(1-.41*depth);
    s.x=171+depth*61;
    s.ground=s.base-depth*.16*s.h;
    for(const z of [-182,-42,0,80,219]) {
      const foot={x:212,y:s.ground+z*s.size/480*s.slope};
      IB.plantFoot(s,foot);
      for(const yaw of [-2.7,-.49,0,1.56,2.1]) {
        s.yaw=yaw;
        const {lateral:x,depth:d}=foot;
        const p=IB.projectAnimal(s,[x*Math.cos(yaw)-d*Math.sin(yaw),0,
          x*Math.sin(yaw)+d*Math.cos(yaw)]);
        near(p.x,foot.x);
        near(p.y,foot.y);
      }
    }
  }
});

test('un equipo lento conserva el ritmo sin simular el tiempo en segundo plano',()=>{
  const {s,actor}=state();
  const {s:fast}=state();
  for(let i=1;i<=15;i++) IB.advanceHabitat(s,actor,.1,i*100);
  for(let i=1;i<=90;i++) IB.advanceHabitat(fast,actor,1/60,i*1000/60);
  near(s.t,fast.t);
  near(s.dt,.1);
  IB.advanceHabitat(s,actor,120,121500);
  near(s.t,fast.t);
  IB.advanceHabitat(s,actor,.29,121790);
  assert.ok(s.t>fast.t && s.t<fast.t+.2);
  assert.ok(s.feet.every(f=>Number.isFinite(f.x) && Number.isFinite(f.y)));
});

test('los apoyos reales giran con la malla y dejan de comprimir al despegar',()=>{
  for(const species of ['lince','toro','buho']) {
    const {s}=state(species);
    const model=s.owl?IB.owl3D('adulto'):IB.mammal3D(s.bull,'adulto');
    model.animate(s);
    const pads=IB.groundPads(s);
    assert.equal(pads.length,2);
    assert.ok(pads.every(p=>p.load>.99));
    s.orbit=Math.PI;
    const turned=IB.groundPads(s);
    pads.forEach((p,i)=>{
      assert.ok((p.x-s.x)*(turned[i].x-s.x)<=0);
      assert.ok((p.y-s.ground)*(turned[i].y-s.ground)<=0);
    });
    s.flight=87;
    if(s.owl) s.spread=1;
    model.animate(s);
    assert.ok(IB.groundPads(s).every(p=>p.load===0 && p.height>0));
  }
});

test('el suelo ignora las manos y conserva las dos pisadas al saludar y levantar un pie',()=>{
  for(const species of ['lince','toro']) {
    const {s}=state(species);
    s.hands=[[45,0,81],[-75,0,88]];
    s.greet=1;
    s.feet[0].pad=[-63,0,36];
    s.feet[1].pad=[63,24,-36];
    const pads=IB.groundPads(s);
    assert.equal(pads.length,2);
    assert.equal(pads[0].load,1);
    assert.equal(pads[1].load,0);
    const force=new Float32Array(32);
    s.environment.pads=pads;
    IB.grassForces(s,force);
    assert.equal(force[3],1);
    assert.equal(force[7],0);
    assert.ok(force.subarray(8).every(v=>v===0));
  }
});

test('la marca bajo la pelvis coincide al sentarse y dormir incluso en el giro del álbum',()=>{
  for(const species of ['lince','toro']) for(const orbit of [0,.49,Math.PI]) {
    const {s}=state(species);
    s.orbit=orbit;
    s.sit=1;
    for(const [rest,z] of [[0,-39],[1,-48]]) {
      s.rest=rest;
      const actual=IB.seatPoint(s);
      const expected=IB.projectAnimal(s,[0,0,z]);
      near(actual.x,expected.x);
      near(actual.y,expected.y);
    }
  }
});

test('las briznas se recuperan gradualmente y la hierba reaparece en el mismo sitio',()=>{
  const {s}=state();
  const force=new Float32Array(32);
  s.environment.pads=[{x:102,y:320,load:1}];
  IB.grassForces(s,force);
  assert.equal(force[3],1);
  s.t+=.1;
  s.environment.pads=[{x:128,y:338,load:0}];
  IB.grassForces(s,force);
  assert.equal(force[3],0);
  assert.equal(force[16],102);
  assert.ok(force[19]>.5 && force[19]<1);
  s.t+=2;
  IB.grassForces(s,force);
  assert.ok(force[19]<.001);
  for(const species of ['lince','toro','buho']) {
    const field=IB.grassField(species);
    assert.deepEqual(field,IB.grassField(species));
    assert.ok(field.every(Number.isFinite));
    assert.equal(field.length%10,0);
    assert.ok(field.length>0 && field.length<30000);
    for(let i=10;i<field.length;i+=10) assert.ok(field[i+1]>=field[i-9]);
  }
});
