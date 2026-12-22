// Medir las articulaciones de la malla, tanto en el ciclo del visor
// como al recibir la inercia del actor en el claro.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={clamp:require('../js/data').clamp};
const scope=vm.createContext({IB,glMatrix:require('gl-matrix')});
for(const name of ['animal-mesh','brizna-lince','brizna-toro','brizna-movimiento']){
  const file=require.resolve('../js/'+name);
  vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
}

const walk={t:0,walk:1,phase:0,breath:0,rest:0,blink:0,pet:0,action:0,eat:0,lookX:0,lookY:0};
const pitch=(a,b)=>Math.atan2(b[2]-a[2],a[1]-b[1]);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

for(const species of ['lince','toro']){
  const model=IB.briznas[species]();
  const joints=Object.fromEntries(model.bones.map(b=>[b.name,b]));
  const {hands,palm:[x,y,z]}=IB.miniAnchors[species];
  const bull=species==='toro';
  function sample(side,pose){
    model.animate(pose);
    const hand=joints[hands[side<0?0:1]], elbow=hand.parent;
    const knee=joints[bull?'rodilla '+side:side<0?'kneeL':'kneeR'].at();
    const thumb=hand.at(bull?[84*side,76,40]:[80*side,88,56]);
    const palm=hand.at([x*side,y,z]), shoulder=elbow.parent.at();
    return {palm,knee,thumb,shoulder,elbow:elbow.at(),wrist:hand.at(),
      reach:palm[2]-shoulder[2],drop:shoulder[1]-palm[1]};
  }

  test(species+' deja pasar la mano bajo el hombro y recoge el codo al adelantarla',()=>{
    for(const side of [-1,1]){
      const cycle=Array.from({length:60},(_,i)=>sample(side,{...walk,phase:i/60}));
      const front=cycle.reduce((a,b)=>a.reach>b.reach?a:b);
      const back=cycle.reduce((a,b)=>a.reach<b.reach?a:b);
      const bend=p=>pitch(p.elbow,p.palm)-pitch(p.shoulder,p.elbow);
      assert.ok(front.reach>35 && back.reach< -12,'la mano cruza la vertical del hombro');
      assert.ok(Math.max(...cycle.map(p=>p.drop))-front.drop>10,'la palma sube al avanzar');
      assert.ok(bend(front)>bend(back)+.25,'el codo se dobla al recoger la mano');
      for(const {knee,palm,thumb} of cycle){
        // Radios aproximados de la rodilla (24), la mano y el pulgar.
        assert.ok(distance(palm,knee)>24+(bull?25:22));
        assert.ok(distance(thumb,knee)>24+11);
      }
    }
  });

  test(species+' transmite el retraso del antebrazo a la muñeca sin arrastrar el hombro',()=>{
    for(const side of [-1,1]){
      const pose=arm=>sample(side,{...walk,load:0,stride:0,arm:side*arm});
      const a=pose(-.42), b=pose(.42);
      assert.ok(distance(a.shoulder,b.shoulder)<.001);
      assert.ok(distance(a.elbow,b.elbow)<.001);
      const forearm=pitch(a.elbow,a.wrist)-pitch(b.elbow,b.wrist);
      const palm=pitch(a.wrist,a.palm)-pitch(b.wrist,b.palm);
      assert.ok(forearm>.1 && palm>forearm+.05,'la muñeca gira respecto al antebrazo');
    }
  });
}
