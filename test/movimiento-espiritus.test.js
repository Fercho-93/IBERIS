// Seguimos la trayectoria completa, desde el reloj del hábitat hasta los
// apoyos que proyectan los huesos. Se sustituye únicamente la GPU.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={clamp:require('../js/data').clamp};
const scope=vm.createContext({IB,glMatrix:require('gl-matrix'),EventTarget,Event});
for(const f of ['locomotion','movement','animal-mesh','brizna','brizna-lince','brizna-buho',
  'brizna-toro','brizna-atencion','brizna-movimiento','brizna-juego']){
  const path=require.resolve('../js/'+f);
  vm.runInContext(fs.readFileSync(path,'utf8'),scope,{filename:path});
}
const noop=()=>{};
const ctx={canvas:{width:832},save:noop,restore:noop,setTransform:noop,
  clearRect:noop,translate:noop,scale:noop};
const models={};
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.001,actual+' ≠ '+expected);
function scene(species,fps=30){
  const actor={species,pace:1,offset:1.75,until:0,start:0,mood:'normal'};
  const s=Object.assign(IB.newMotion(actor),{w:393,h:506,width:232,base:448,
    ceiling:122,volume:true,slope:.185,mini:true,next:1e6});
  const model=models[species]??=IB.briznas[species]();
  const joints=Object.fromEntries(model.bones.map(b=>[b.name,b]));
  const act=(action,mood='normal')=>Object.assign(actor,{action,mood,start:actor.start+1});
  function frame(dt=1/fps){
    IB.advanceHabitat(s,actor,dt,1000+(s.t+dt)*1000);
    s.environment={};
    const focus=IB.drawMiniGame(ctx,actor,s,0);
    assert.ok(Number.isFinite(focus.x+focus.y));
    return s.environment.pads;
  }
  frame(0);
  return {s,actor,frame,act,joints};
}
IB.mini.draw=(_,species,pose)=>{
  const model=models[species];
  model.animate(pose);
  pose.onPose(model.bones);
  return true;
};

for(const species of ['lince','toro','buho']){
  test(species+' mira el nuevo destino antes de girar y anticipa el giro con las pupilas',()=>{
    const {s,actor,frame}=scene(species,60);
    const {yaw,irisX,lookX}=s;
    const side=species==='lince'?1:-1;
    s.goal={u:.5+side*.27,depth:.11};
    for(let i=0;i<4;i++) frame();
    assert.ok(Math.abs(s.yaw-yaw)<.01);
    assert.ok(side*(s.lookX-lookX)>.06);
    assert.ok(side*(s.irisX-irisX)>side*(s.lookX-lookX)+.1);
    for(let i=0;i<15;i++) frame();
    assert.ok(side*(s.yaw-yaw)>.08);
    s.goal=null;
    s.stationary=true;
    s.heading=s.yaw;
    actor.until=1e6;
    actor.horizontal=-1;
    actor.gaze=-.6;
    for(let i=0;i<39;i++) frame();
    actor.horizontal=1;
    for(let i=0;i<4;i++) frame();
    assert.ok(s.irisX>.45 && s.lookX<0,'el cuello debe llegar después de la pupila');
    assert.ok(s.lookY<-.5);
  });

  test(species+' conserva la postura al interrumpir una comida y relaja los brazos paulatinamente',()=>{
    const {s,frame,act}=scene(species,60);
    act('comer');
    for(let i=0;i<55;i++) frame();
    assert.ok(s.chew>.93);
    act('pet');
    frame();
    assert.ok(s.chew>.85);
    for(let i=0;i<44;i++) frame();
    assert.ok(s.chew<.001 && s.pet>.9);
    assert.equal(s.blink,1);
  });

  test(species+' mantiene las plantas en el suelo al caminar o pivotar, a 15, 30 y 60 Hz',()=>{
    for(const fps of [15,30,60]){
      const {s,frame}=scene(species,fps);
      s.goal={u:.75,depth:.39};
      let locks=0,lift=0,steps=new Set();
      for(let i=0;i<fps*6;i++){
        if(i===2*fps) s.goal={u:.31,depth:.27};
        const pads=frame();
        if(s.flight>0){
          lift=Math.max(lift,s.flight);
          assert.equal(s.contacts.length,0);
          if(s.flight>10) assert.ok(pads.every(p=>p.load===0));
        }else{
          assert.ok(pads.some(p=>p.height<.001),'falta apoyo');
          for(const [j,foot] of s.gait.feet.entries()){
            if(foot.swing || s.paw>.001) continue;
            close(pads[j].x,foot.x);
            close(pads[j].y,foot.y);
            locks++;
          }
          for(const step of s.contacts) steps.add(step.index);
        }
      }
      assert.ok(locks>fps);
      if(species==='buho') assert.ok(lift>50);
      else {
        assert.equal(lift,0);
        assert.equal(steps.size,2);
      }
    }
  });

  test(species+' termina el salto antes de dormir y revierte una bajada sin saltos de postura',()=>{
    const {s,frame,act,joints}=scene(species);
    const [head,origin]=IB.miniAnchors[species].gaze;
    const height=()=>joints[head].at(origin)[1];
    const awake=height();
    act('jugar');
    for(let i=0;i<13;i++) frame();
    assert.ok(s.flight>0 && s.jump>.5);
    act('dormir','dormido');
    for(let i=0;i<24;i++){
      frame();
      if(s.flight>0) assert.equal(s.rest,0);
    }
    assert.equal(s.flight,0);
    for(let i=0;i<15;i++) frame();
    const before=height(),progress=s.rest;
    assert.ok(progress>0 && progress<1);
    act('despertar');
    frame();
    assert.ok(Math.abs(height()-before)<12);
    assert.ok(s.rest<progress);
    act('dormir','dormido');
    for(let i=0;i<60;i++) frame();
    assert.equal(s.rest,1);
    assert.equal(s.blink,1);
    assert.ok(height()<awake-38,'la cabeza debe bajar al recogerse');
    const sleeping=height();
    for(let i=0;i<24;i++) frame();
    assert.notEqual(height(),sleeping,'la respiración continúa en reposo');
    act('despertar');
    for(let i=0;i<89;i++) frame();
    assert.equal(s.rest,0);
    assert.equal(s.mode,'rest');
    assert.ok(height()>sleeping+35);
    close(s.u,.5);
    close(s.depth,0);
  });
}

for(const species of ['lince','toro']){
  test(species+' frena antes de cambiar de dirección y termina en el destino sin oscilar',()=>{
    for(const fps of [15,30,60]){
      const {s,frame}=scene(species,fps);
      s.goal={u:.5,depth:.67};
      for(let i=0;i<fps*2.1;i++) frame();
      const speed=s.speed;
      assert.ok(speed>.2);
      const previousZ=s.vz;
      s.goal={u:.57,depth:.015};
      frame();
      assert.ok(s.vz*previousZ>0 && s.speed<speed);
      let forward=false,catchUp=false;
      for(let i=0;i<fps*6;i++){
        frame();
        if(s.brake>.48) forward=true;
        if(s.vz>0 && s.brake<-.36) catchUp=true;
        assert.ok(Math.abs(s.brake)<=1.001);
      }
      assert.ok(forward && catchUp);
      assert.equal(s.goal,null);
      close(s.speed,0);
      close(s.brake,0);
      assert.ok(Math.abs(s.u-.57)*s.w<1 && Math.abs(s.depth-.015)*.16*s.h<1);
    }
  });
}

test('el último gesto de aterrizaje del búho termina antes de volver a la pose de reposo',()=>{
  const {s,frame,act}=scene('buho',60);
  act('jugar');
  for(let i=0;i<71;i++) frame();
  assert.ok(s.compression>.9);
  for(let i=0;i<6;i++) frame();
  assert.ok(s.compression<.06);
  frame();
  close(s.compression,0);
});

test('el búho completa su recorrido antes de atender una orden de juego',()=>{
  const {s,act,frame}=scene('buho');
  s.goal={u:.72,depth:.58};
  for(let i=0;i<150 && s.flight<35;i++) frame();
  assert.ok(s.air);
  act('jugar');
  for(let i=0;i<150 && s.air;i++){
    frame();
    assert.equal(s.jump,0);
  }
  assert.equal(s.air,null);
  assert.equal(s.flight,0);
  for(let i=0;i<15;i++) frame();
  assert.ok(s.jump>.5);
});

test('la pisada de ataque se apoya al impactar y el visor no arrastra el impulso a la pose siguiente',()=>{
  for(const species of ['lince','toro']){
    const pose={species,kind:'especial',action:.29,rest:0,pet:0,t:0,blink:0};
    IB.miniGesture(pose);
    assert.ok(pose.steps[1].y>5);
    pose.action=.25/.52;
    IB.miniGesture(pose);
    assert.equal(pose.steps[1].y,0);
    assert.ok(pose.steps[1].z>=25);
    pose.kind='jugar';
    pose.action=.42;
    IB.miniGesture(pose);
    assert.equal(pose.steps,undefined);
    assert.ok(pose.lift>35);
    pose.action=0;
    pose.kind='';
    IB.miniGesture(pose);
    assert.equal(pose.lift,0);
    assert.equal(pose.jump,0);
  }
});
