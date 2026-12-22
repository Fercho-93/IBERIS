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

test('cada especie tiene un gesto propio al hacer una pausa', () => {
  for(const species of ['lince','toro','buho']) {
    const {s,advance}=scene(species);
    Object.assign(s,{stationary:true,heading:.76,volume:true});
    let lifted=0,ruffled=0,sat=false;
    for(let i=0;i<145;i++) {
      advance();
      lifted=Math.max(lifted,...s.feet.filter(f=>f.front).map(f=>f.lift));
      ruffled=Math.max(ruffled,s.ruffle);
      sat ||= s.mode==='sit';
    }
    assert.equal(sat,species==='lince');
    if(species==='buho') assert.ok(ruffled>.86);
    if(species==='lince') assert.ok(lifted>49);
    if(species==='toro') assert.ok(lifted>15 && lifted<28);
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

test('el lince saluda sobre tres apoyos y vuelve a apoyar la mano antes de salir',()=>{
  for(const fps of [20,30,60]) {
    const {s,advance}=scene('lince',fps);
    Object.assign(s,{volume:true,slope:.185,feet:[]});
    advance(Math.round(.73*fps));
    assert.ok(s.greet>.98);
    const hand=s.feet.find(f=>f.greet>.98);
    assert.ok(hand.front && hand.sign===s.dir && hand.lift>60);
    assert.equal(s.feet.filter(f=>f.lift===0).length,3);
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

test('la marcha del lince alterna cuatro huellas sin repetir una pata ni arrastrarla',()=>{
  for(const fps of [20,30,60]) for(const pace of [.86,1.24]) {
    const {s,actor,advance}=scene('lince',fps);
    actor.pace=pace;
    Object.assign(s,{w:3200,width:276,volume:true,slope:.185,feet:[],u:.15,
      yaw:Math.PI/2,head:Math.PI/2,goal:{u:.87,depth:0}});
    const contacts=[];
    let separation=0;
    for(let i=0;i<fps*3;i++) {
      const previous=s.feet.map(f=>({...f}));
      advance();
      if(s.phase<1.1) continue;
      assert.ok(s.feet.filter(f=>f.lift>.01).length<=2);
      separation=Math.max(separation,Math.abs(s.shoulders-s.hips));
      for(const [k,f] of s.feet.entries()) if(!previous[k].step && !f.step) {
        assert.equal(previous[k].x,f.x);
        assert.equal(previous[k].y,f.y);
      }
      for(const {index} of s.contacts) {
        if(contacts.length) assert.equal(index,(contacts.at(-1)+1)%4);
        contacts.push(index);
      }
    }
    assert.ok(contacts.length>=9 && separation>.08);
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
