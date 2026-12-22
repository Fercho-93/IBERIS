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

test('la cámara mantiene todo el recorrido dentro del prado o de la repisa',()=>{
  for(const [w,h,base] of [[320,230,198],[393,532,456],[430,664,588],[337,305,246],
    [270,216,157],[500,860,784],[700,340,295]]) {
    for(const owl of [true,false]) {
      const {top,left,fullWidth,fullHeight}=IB.scenicView({w,h,base,owl});
      assert.ok(left<=-12 && left+fullWidth>=w+12);
      assert.ok(top<=0 && top+fullHeight>=h);
      const far=(base-.16*h-top)/fullHeight;
      const close=(base-top)/fullHeight;
      assert.ok(far>=(owl?.697:.582)-1e-6);
      assert.ok(close<=(owl?.82:.81));
    }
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
    assert.equal(pads.length,s.owl?2:4);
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
