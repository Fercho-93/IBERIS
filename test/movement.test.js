const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const IB = require('../js/data');
for (const name of ['locomotion','movement']) {
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),{ IB });
}

function scene(species, fps=30, mood='normal') {
  const actor={ species, mood, pace:1, offset:1, until:0, start:1 };
  const s=Object.assign(IB.newMotion(actor),{ w:420, h:450, base:382, width:246, ceiling:64, next:100 });
  function advance(frames=1) {
    for (let i=0; i<frames; i++) IB.advanceMotion(s,actor,1/fps,s.t*1000);
  }
  function act(action,mood) {
    actor.start++;
    actor.action=action;
    actor.mood=mood;
  }
  advance();
  return { s, actor, advance, act };
}

for (const species of ['lince','toro','buho']) {
  test(species+' descansa, puede interrumpir el descenso y despierta en el mismo sitio', () => {
    const {s,advance,act}=scene(species);
    s.u=.63;
    s.depth=.25;
    act('dormir','dormido');
    advance(18);
    assert.equal(s.mode,'lie');
    if (species==='lince') assert.ok(s.hipFold>s.chestFold);
    if (species==='toro') assert.ok(s.hipFold<s.chestFold);
    const before=s.rest;
    act('despertar','normal');
    advance();
    assert.equal(s.mode,'rise');
    assert.ok(s.rest<before && before-s.rest<.03);
    act('dormir','dormido');
    advance(100);
    assert.equal(s.mode,'sleep');
    assert.equal(s.blink,1);
    assert.equal(s.tuck,1);
    const breath=s.breath;
    advance(24);
    assert.notEqual(s.breath,breath);
    act('despertar','normal');
    advance(60);
    assert.equal(s.rest,0);
    assert.equal(s.u,.63);
    assert.equal(s.depth,.25);
  });

  test(species+' gira con continuidad, se acerca al punto y aterriza a distintas frecuencias', () => {
    for (const fps of [20,30,60]) {
      const {s,advance}=scene(species,fps);
      s.goal={u:.24,depth:.8};
      let airborne=false, contacts=0, planted=0;
      for (let i=0;i<fps*3.1;i++) {
        const yaw=s.yaw;
        const previous=s.feet.map(f=>({...f}));
        advance();
        assert.ok(Math.abs(yaw-s.yaw)<9/fps);
        assert.ok(s.ground>s.flight && s.flight>=0);
        if (s.flight>.1) airborne=true;
        contacts+=s.contacts.length;
        for (const [k,f] of s.feet.entries()) {
          if (!previous[k].step && !f.step) {
            assert.equal(f.x,previous[k].x);
            assert.equal(f.y,previous[k].y);
            planted++;
          }
          assert.ok(Number.isFinite(f.localX+f.localY));
        }
      }
      assert.ok(!s.air);
      assert.equal(airborne,species==='buho');
      assert.ok(Math.abs(s.u-.24)<.005);
      assert.ok(Math.abs(s.depth-.8)<.025);
      assert.ok(s.flight<.001);
      if (species!=='buho') assert.ok(contacts>0 && planted>0);
    }
  });
}

test('la orden de dormir en pleno vuelo espera al aterrizaje', () => {
  const {s,advance,act}=scene('buho');
  s.goal={u:.74,depth:.7};
  advance(26);
  assert.ok(s.flight>0);
  act('dormir','dormido');
  advance();
  assert.ok(s.flight>0 && s.rest===0);
  advance(120);
  assert.equal(s.mode,'sleep');
  assert.equal(s.spread,0);
});

test('una caricia no interrumpe el salto y la atención sigue el puntero', () => {
  const {s,advance,act,actor}=scene('lince');
  act('jugar','feliz');
  advance(13);
  assert.ok(s.jump>.8);
  act('pet','feliz');
  advance();
  assert.ok(s.jump>.8);
  actor.horizontal=-1;
  actor.gaze=-.8;
  actor.until=2500;
  advance(20);
  assert.equal(s.flight,0);
  assert.ok(s.head<0 && s.pitch<-.7 && s.pet>.9);
});

test('una partida cargada con el animal dormido no repite la transición al sueño', () => {
  const {s}=scene('toro',30,'dormido');
  assert.equal(s.rest,1);
  assert.equal(s.mode,'sleep');
});

test('la mirada anticipa a la cabeza y una caricia sostenida mantiene los ojos cerrados', () => {
  const {s,actor,advance,act}=scene('lince',60);
  actor.horizontal=-1;
  actor.gaze=-.8;
  actor.until=2500;
  const start=s.head;
  advance(4);
  assert.ok(s.eyeX<-.1 && s.eyeY>.05);
  assert.ok(s.head<start && s.head>-.4);
  actor.touching=true;
  advance(70);
  assert.ok(s.stroke>.99 && s.lean<-.95);
  assert.equal(s.blink,1);
  actor.touching=false;
  act('pet','feliz');
  advance(3);
  assert.ok(s.pet>.9);
  advance(70);
  assert.ok(s.pet<.01);
});

test('cada especie tiene un gesto propio al hacer una pausa sin marcar el suelo con las manos', () => {
  for(const species of ['lince','toro','buho']) {
    const {s,advance}=scene(species);
    Object.assign(s,{stationary:true,heading:s.yaw,volume:true});
    let paw=0,ruffled=0,sat=false;
    for(let i=0;i<145;i++) {
      advance();
      paw=Math.max(paw,s.paw);
      if(s.paw>.4) assert.ok(s.feet.every(f=>!f.front && f.lift===0));
      assert.equal(s.contacts.length,0);
      ruffled=Math.max(ruffled,s.ruffle);
      sat ||= s.mode==='sit';
    }
    assert.equal(sat,species==='lince');
    if(species==='buho') assert.ok(ruffled>.86);
    if(species==='lince') assert.ok(paw>.94);
    if(species==='toro') assert.ok(paw>.77 && paw<.93);
  }
});

test('sentado, el lince pasa de la caricia al sueño sin levantar la grupa', () => {
  const {s,actor,advance,act}=scene('lince',60,'triste');
  advance(160);
  assert.equal(s.sit,1);
  actor.touching=true;
  advance(48);
  assert.equal(s.sit,1);
  actor.touching=false;
  act('dormir','dormido');
  for(let i=0;i<110;i++) {
    advance();
    assert.equal(Math.max(s.hipFold,s.sit),1);
  }
  assert.equal(s.mode,'sleep');
});

test('enfermo puede responder a las caricias sin levantarse', () => {
  const {s,actor,advance}=scene('toro',30,'enfermo');
  assert.equal(s.rest,1);
  assert.ok(s.blink<.6);
  actor.horizontal=.25;
  actor.touching=true;
  advance(26);
  assert.equal(s.blink,1);
  assert.equal(s.rest,1);
  assert.ok(s.pet>.98 && !s.goal);
});

test('los ataques no acumulan ángulo en los muelles de mirada', () => {
  for(const species of ['lince','toro','buho']) {
    for(const fps of [20,30,60,120]) {
      const {s,advance,act}=scene(species,fps);
      act('especial','normal');
      advance(fps/4);
      assert.ok(s.strike>.95);
      assert.ok(Math.abs(s.pitch)<.6 && Math.abs(s.head)<1.4);
      advance(fps);
      assert.equal(s.strike,0);
    }
  }
});

test('la exploración enlaza paseos, descanso y vuelta a la actividad sin órdenes', () => {
  for (const species of ['lince','toro','buho']) {
    const {s,advance}=scene(species);
    s.next=0;
    let slept=false, resumed=false;
    for (let frame=0;frame<30*90;frame++) {
      advance();
      assert.ok(s.x>=s.size*.5 && s.x<=s.w-s.size*.5);
      if (s.mode==='sleep') slept=true;
      if (slept && s.moving) { resumed=true; break; }
    }
    assert.ok(resumed,species);
  }
});

test('la demostración del álbum espera a que el animal se levante o aterrice', () => {
  for(const species of ['lince','toro','buho']) {
    for(const start of ['dormido','sentado','salto']) {
      const {s,advance,act}=scene(species,30,start==='dormido'?start:'normal');
      Object.assign(s,{stationary:true,heading:.76,volume:true});
      if(start==='salto') {
        act('jugar','feliz');
        advance(12);
        assert.ok(s.jump>.4);
      } else if(start==='sentado') {
        advance(80);
        if(species==='lince') assert.equal(s.sit,1);
      }
      act('especial','normal');
      advance();
      assert.equal(s.mode,'special');
      assert.equal(s.drive,0);
      let peak=0;
      for(let i=0;i<118;i++) {
        advance();
        if(s.drive>0) {
          assert.equal(s.sit+s.jump+s.rest,0);
          assert.equal(s.mode,'special');
        }
        peak=Math.max(peak,s.drive);
      }
      assert.ok(peak>.98);
      assert.equal(s.showcase+s.drive,0);
      assert.notEqual(s.mode,'special');
    }
  }
});

function localFoot(s,f) {
  const c=Math.cos(s.yaw), d=Math.sin(s.yaw);
  return {x:c*f.lateral-d*f.depth,z:d*f.lateral+c*f.depth};
}

test('en tres cuartos adelantan el pie más alejado y abren la guardia en combate',()=>{
  for(const species of ['lince','toro']) for(const combat of [false,true]) {
    const {s,advance}=scene(species);
    const span=s.bull?68:55;
    assert.ok(Math.abs(s.head)<.01);
    assert.equal(s.yaw,s.bull?.46:-.48);
    Object.assign(s,{volume:true,combat,slope:.185});
    advance();
    assert.deepEqual(Array.from(s.feet,f=>f.sign),[-1,1]);
    for(const f of s.feet) {
      const {x,z}=localFoot(s,f);
      assert.ok(Math.abs(x-f.sign*(span+(combat?8:0)))<1e-6);
      assert.ok(Math.abs(z-f.sign*s.dir*(combat?42:34))<1e-6);
      assert.equal(f.lift,0);
      assert.equal(f.curl,0);
    }
  }
});

test('al sentarse y dormir los pies quedan por delante de la cadera y vuelven al despertar',()=>{
  for(const species of ['lince','toro']) {
    const {s,advance,act}=scene(species);
    Object.assign(s,{volume:true,slope:.185,stationary:true,heading:s.yaw});
    advance(91);
    if(!s.bull) {
      assert.equal(s.sit,1);
      assert.ok(s.feet.every(f=>!f.step && Math.abs(localFoot(s,f).z-65)<8.1));
    }
    act('dormir','dormido');
    advance(90);
    assert.equal(s.rest,1);
    assert.ok(s.feet.every(f=>!f.step && Math.abs(localFoot(s,f).z-94)<8.1));
    act('despertar','normal');
    advance(70);
    assert.equal(s.rest,0);
    assert.ok(s.feet.every(f=>!f.step && Math.abs(localFoot(s,f).z-34*f.sign*s.dir)<8.1));
  }
});

test('el hábitat usa los pies correctos desde el primer fotograma al perder y recuperar WebGL',()=>{
  for(const species of ['lince','toro']) {
    const {actor}=scene(species);
    const stage={id:'stage',dataset:{light:'dia'},clientWidth:420,clientHeight:450,addEventListener(){}};
    const holder={parentElement:stage,offsetWidth:246,offsetHeight:246,offsetTop:136,style:{},dataset:{}};
    const sprite={parentElement:holder,style:{getPropertyValue:()=>1},dataset:{stage:'adulto'}};
    const ctx={canvas:{width:832},setTransform(){}};
    const document={createElement:()=>({getContext:()=>null})};
    let active=true,success=true,renderer='webgl';
    const frames=[];
    const mock={...IB,
      landscape:()=>({slope:.185,ceiling:()=>64,prepare:s=>{s.environment={};},
        frame:s=>frames.push([s.volume,s.feet.length,s.t])}),
      canDrawAnimal3D:()=>active,
      animalRenderer:()=>renderer,
      drawAnimal3D:(ctx,species,stage,s)=>{
        assert.deepEqual(Array.from(s.feet,f=>f.sign),[-1,1]);
        return success;
      },
      locomotion:()=>({ready:()=>true,draw:(ctx,s)=>{
        assert.deepEqual(Array.from(s.feet,f=>f.front),[false,true,false,true]);
        assert.ok(s.feet.every(f=>Number.isFinite(f.localX+f.localY)));
      }})
    };
    vm.runInNewContext(fs.readFileSync(require.resolve('../js/habitat'),'utf8'),{IB:mock,document});
    const habitat=mock.habitat(sprite,actor);
    const frame=ms=>habitat.frame(ctx,ms,assert.fail,()=>{});
    frame(0);
    success=false;
    frame(25);
    active=false;
    frame(50);
    active=success=true;
    frame(75);
    assert.equal(stage.dataset.renderer,'webgl');
    renderer='webgpu';
    frame(100);
    assert.equal(stage.dataset.renderer,'webgpu');
    renderer='webgl';
    frame(125);
    assert.equal(stage.dataset.renderer,'webgl');
    assert.deepEqual(frames.map(([v,n,t])=>[v,n,Math.round(t*1000)]),[
      [true,2,0],[false,4,25],[false,4,50],[true,2,75],[true,2,100],[true,2,125]
    ]);
  }
});

test('en una caricia sostenida cambia la mirada sin girar los pies',()=>{
  for(const species of ['lince','toro']) {
    const {s,actor,advance}=scene(species);
    Object.assign(s,{volume:true,slope:.185});
    advance(38);
    const heading=s.yaw;
    const feet=s.feet.map(f=>[f.x,f.y]);
    Object.assign(actor,{touching:true,until:5000,horizontal:s.bull?-1:1,gaze:0});
    advance(48);
    assert.equal(s.yaw,heading);
    assert.ok(Math.abs(s.head-heading)>.84);
    assert.deepEqual(s.feet.map(f=>[f.x,f.y]),feet);
  }
});

test('el lince saluda sobre sus dos pies y recoge la mano antes de salir',()=>{
  for(const fps of [20,30,60]) {
    const {s,advance}=scene('lince',fps);
    Object.assign(s,{volume:true,slope:.185,feet:[]});
    advance(Math.round(.73*fps));
    assert.ok(s.greet>.98);
    assert.equal(s.feet.length,2);
    assert.ok(s.feet.every(f=>!f.front && !f.greet && f.lift===0));
    assert.equal(s.contacts.length,0);
    const x=s.x;
    s.goal={u:.33,depth:.48};
    advance();
    assert.equal(s.x,x);
    assert.ok(s.greet>0 && s.greet<1);
    advance(fps*3);
    assert.ok(s.greet<.001 && !s.goal);
    assert.ok(Math.abs(s.u-.33)*s.w<1.5);
  }
  for(const mood of ['enfermo','triste','dormido']) {
    const {s,advance}=scene('lince',30,mood);
    s.volume=true;
    advance(24);
    assert.equal(s.greet,0);
  }
});

test('los dos bípedos alternan sus pisadas sin repetir, arrastrar ni despegar ambos pies',()=>{
  for(const species of ['lince','toro']) for(const fps of [20,30,60]) for(const pace of [.86,1.24]) {
    const {s,actor,advance}=scene(species,fps);
    actor.pace=pace;
    Object.assign(s,{w:3200,width:276,volume:true,slope:.185,feet:[],u:.15,
      yaw:Math.PI/2,head:Math.PI/2,goal:{u:.87,depth:0}});
    const contacts=[];
    let separation=0,weightShift=0;
    for(let i=0;i<fps*3;i++) {
      const previous=s.feet.map(f=>({...f}));
      advance();
      if(s.phase<1.1) continue;
      assert.equal(s.feet.length,2);
      assert.ok(s.feet.some(f=>!f.step && f.lift===0));
      separation=Math.max(separation,Math.abs(s.shoulders-s.hips));
      weightShift=Math.max(weightShift,Math.abs(s.hindLoad-s.foreLoad));
      for(const [k,f] of s.feet.entries()) if(!previous[k].step && !f.step) {
        assert.equal(previous[k].x,f.x);
        assert.equal(previous[k].y,f.y);
      }
      for(const {index} of s.contacts) {
        assert.ok(index===0 || index===1);
        if(contacts.length) assert.notEqual(index,contacts.at(-1));
        contacts.push(index);
      }
    }
    assert.ok(contacts.length>=Math.floor((s.phase-1.1)*2));
    assert.ok(separation>.08 && weightShift>.6);
  }
});

test('al invertir el rumbo en profundidad, mantienen los pies separados y recuperan el atrasado',()=>{
  for(const species of ['lince','toro']) for(const fps of [20,30,60]) {
    const {s,actor,advance}=scene(species,fps);
    Object.assign(s,{volume:true,slope:.185});
    actor.pace=1.24;
    for(const [u,depth] of [[.27,.92],[.91,.54],[.1,0],[.15,1],[.85,.02],[.95,.99],[.33,.1]]) {
      s.goal={u,depth};
      for(let i=0;s.goal && i<6*fps;i++) {
        advance();
        assert.ok(s.feet.some(f=>!f.step));
        for(const f of s.feet) {
          const {x,z}=localFoot(s,f);
          assert.ok(x*f.sign>0);
          assert.ok(z>-(s.bull?98:130));
        }
      }
      assert.equal(s.goal,null);
    }
  }
});

test('solo acecha una mariposa que se acerca de frente y cede ante el tacto y el sueño',()=>{
  const {s,actor,advance,act}=scene('lince');
  Object.assign(s,{volume:true,slope:.185,feet:[]});
  s.butterfly={x:s.x+s.size*.56,y:s.ground-s.size*.31};
  advance(71);
  assert.equal(s.stalk,0);
  s.butterfly.x=s.x-s.size*.56;
  advance(28);
  assert.ok(s.stalk>.9);
  actor.touching=true;
  actor.horizontal=.2;
  actor.gaze=0;
  advance(24);
  assert.ok(s.pet>.98 && s.stalk<.03);
  actor.touching=false;
  act('dormir','dormido');
  advance(50);
  assert.ok(s.greet+s.pet+s.stalk<.001);
  assert.equal(s.tuck,1);
});
