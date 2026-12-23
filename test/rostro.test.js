const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={clamp:require('../js/data').clamp};
const scope=vm.createContext({IB,glMatrix:require('gl-matrix'),EventTarget,Event});
for(const name of ['locomotion','movement','animal-mesh','brizna','brizna-lince','brizna-buho',
  'brizna-toro','brizna-atencion','brizna-movimiento','brizna-juego']){
  const file=require.resolve('../js/'+name);
  vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
}

function scene(species){
  const actor={species,pace:1,offset:0,mood:'normal',start:0,until:0};
  const s=Object.assign(IB.newMotion(actor),{mini:true,volume:true,w:393,h:506,width:232,
    base:448,ceiling:122,slope:.185,next:1e6});
  const frame=(dt=1/60)=>IB.advanceHabitat(s,actor,dt,(s.t+dt)*1000);
  frame(0);
  return {s,actor,frame};
}

for(const species of ['lince','buho','toro']){
  test(species+' mueve la mandíbula con cada bocado y deja de masticar tras la comida',()=>{
    const {s,actor,frame}=scene(species);
    actor.action='comer';
    actor.start++;
    const model=IB.briznas[species]();
    const jaw=model.bones.find(b=>b.name==='mandíbula');
    const tip=species==='buho'?[0,175,101]:[0,160,79];
    const pose={t:0,lookX:0,lookY:0,phase:0,walk:0,rest:0,pet:0,blink:0,action:0,eat:0};
    model.animate(pose);
    const original=jaw.at(tip)[1];
    // Observar la apertura en el sistema local de la cabeza, sin confundir
    // la rotación ni los desplazamientos del tronco con la masticación.
    let opens=0,open=false,drop=0;
    for(let i=0;i<150;i++){
      frame();
      const {expression}=s;
      assert.ok(expression.jaw>=0 && expression.jaw<=1);
      if(!open && expression.jaw>.24) { opens++; open=true; }
      if(expression.jaw<.1) open=false;
      model.animate({...pose,expression:{...expression,chew:0}});
      drop=Math.max(drop,original-jaw.at(tip)[1]);
    }
    assert.ok(opens>=1 && drop>2, 'debe abrir la mandíbula al recibir comida');
    assert.ok(s.expression.jaw<.001 && Math.abs(s.expression.chew)<.001);
    model.animate(pose);
    assert.equal(jaw.at(tip)[1],original);
  });

  test(species+' distingue un roce rápido de una caricia y adapta la pupila a la noche',()=>{
    const {s,actor,frame}=scene(species);
    Object.assign(actor,{touching:true,until:1e6,horizontal:1,gaze:0});
    s.contact={speed:0,body:0};
    for(let i=0;i<45;i++) frame();
    assert.equal(s.blink,1);
    const smile=s.expression.smile;
    s.contact.speed=1;
    frame();
    assert.ok(s.blink<.8 && s.expression.smile<smile && s.irisX>0);
    const day=s.expression.pupil;
    s.light='noche';
    frame();
    assert.ok(s.expression.pupil>day && s.expression.pupil<day+.04);
    for(let i=0;i<60;i++) frame();
    assert.ok(s.expression.pupil>day+.55);
    assert.equal(scene(species).s.expression.pupil,0);
  });
}

test('el mordisco y el picotazo del combate se cierran al aplicar el daño',t=>{
  const noop=()=>{};
  const ctx={canvas:{width:832},save:noop,restore:noop,setTransform:noop,
    clearRect:noop,translate:noop,scale:noop};
  let jaw;
  t.mock.method(IB.mini,'draw',(_,species,p)=>{
    jaw=p.expression?.jaw??p.eat;
    return true;
  });
  for(const species of ['lince','buho']){
    const actor={species,combat:true,pace:1,offset:0,mood:'normal',action:'basico',start:100};
    const s=Object.assign(IB.newMotion(actor),{stationary:true,volume:true,
      w:960,h:640,width:480,base:560,ceiling:0});
    for(const [ms,open] of [[0,0],[125,1],[250,0],[550,0]]){
      IB.advanceMotion(s,actor,.016,100+ms);
      IB.drawMiniGame(ctx,actor,s,0);
      assert.equal(jaw,open);
    }
  }
});

test('el ritmo de cada especie se mantiene a 15 y 60 imágenes por segundo',t=>{
  // Después de comer el animal elige adónde caminar. Comparar la misma
  // ruta en ambos relojes, ya que el rumbo y el esfuerzo cambian la cara.
  t.mock.method(vm.runInContext('Math',scope),'random',()=>.5);
  function samples(species,fps){
    const {s,actor,frame}=scene(species);
    const values=[];
    actor.action='comer';
    actor.start++;
    for(let i=1;i<=fps*3;i++){
      frame(1/fps);
      if(i%(fps/15)===0) values.push([s.blink,s.expression.jaw,s.expression.side]);
    }
    return values;
  }
  const mouths=[];
  for(const species of ['lince','buho','toro']){
    const values=samples(species,15);
    assert.deepEqual(values,samples(species,60));
    assert.ok(values.some(([blink])=>blink>.95));
    assert.equal(values.some(([,,side])=>Math.abs(side)>.1),species==='toro');
    mouths.push(values.map(([,jaw])=>jaw));
  }
  assert.notDeepEqual(mouths[0],mouths[1]);
  assert.notDeepEqual(mouths[1],mouths[2]);
});
