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
