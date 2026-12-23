// Medir los extremos del esqueleto tras aplicar la pose del claro. Las
// pruebas no necesitan un contexto WebGL ni un reloj de pantalla real.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={clamp:require('../js/data').clamp};
const scope=vm.createContext({IB,glMatrix:require('gl-matrix'),EventTarget,Event});
for(const name of ['movement','animal-mesh','brizna','brizna-lince','brizna-toro',
  'brizna-buho','brizna-movimiento','brizna-atencion','brizna-juego']){
  const file=require.resolve('../js/'+name);
  vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
}
const noop=()=>{};
const ctx={canvas:{width:832},save:noop,restore:noop,setTransform:noop,
  clearRect:noop,translate:noop,scale:noop};
const models={};
IB.mini.draw=(_,species,pose)=>{
  const model=models[species];
  model.animate(pose);
  pose.onPose(model.bones);
  return true;
};

function walk(species,hz,initial={}){
  const model=models[species]??=IB.briznas[species]();
  const joints=Object.fromEntries(model.bones.map(b=>[b.name,b]));
  const actor={species,pace:1,offset:1.75,until:0,start:0,mood:'normal'};
  const s=Object.assign(IB.newMotion(actor),{w:393,h:506,width:232,base:448,
    ceiling:122,volume:true,slope:.185,mini:true,next:1e6,...initial});
  IB.advanceHabitat(s,actor,0,1000);
  s.goal={u:.5,depth:.91};
  function frame(){
    IB.advanceHabitat(s,actor,1/hz,1000+(s.t+1/hz)*1000);
    s.environment={};
    IB.drawMiniGame(ctx,actor,s,0);
  }
  return {actor,s,frame,joints};
}

for(const [species,chest] of Object.entries({lince:'chest',toro:'tronco',buho:'pecho'})){
  test(species+' gira hacia el toque sin cruzar las patas y llega al otro lado del claro',()=>{
    const [quarter,half,cross]={
      lince:[.58,.84,1.95],toro:[.7,1.06,2.85],buho:[.54,.76,1.63]
    }[species];
    for(const hz of [15,60,120]) for(const turn of [0,Math.PI/2,Math.PI]){
      const yaw=Math.PI/2-turn,depth=.55;
      const {s,frame}=walk(species,hz,{u:.3,depth,yaw,head:yaw});
      s.goal={u:.7,depth};
      const deadline=turn===Math.PI?half:turn?quarter:0;
      const {x}=IB.miniAnchors[species];
      let aligned=false;
      for(let i=0;i<5*hz && (s.goal || s.air);i++){
        frame();
        if(Math.abs(Math.PI/2-s.yaw)<Math.PI/18) aligned=true;
        if(s.t>=deadline+1/hz) assert.ok(aligned,'el giro tarda demasiado');
        if(!s.flight){
          const [left,right]=s.gait.steps;
          assert.ok(2*x+right.x-left.x>40,'la pata de apoyo invade la otra');
        }
      }
      assert.ok(aligned && !s.goal && !s.air);
      assert.ok(Math.abs(s.u-.7)*s.w<1 && Math.abs(s.depth-depth)*s.h<1);
      if(!turn) assert.ok(s.t<cross+1/hz,'el cruce en recta tarda demasiado');
    }
  });

  test(species+' acompaña la mano de frente y de perfil sin deslizar las plantas',()=>{
    const {actor,s,joints}=walk(species,60);
    s.goal=null;
    for(const yaw of [0,Math.PI/2,Math.PI]){
      s.orbit=yaw-s.yaw;
      function touch(side,dy=0){
        s.environment={};
        s.contact={crown:0,cheek:0,body:1,side,dx:side,dy,speed:1};
        IB.drawMiniGame(ctx,actor,s,0);
        const [x,y,z]=joints[chest].at([0,151,0]);
        return {x:x*Math.cos(yaw)+z*Math.sin(yaw),y,pads:s.environment.pads};
      }
      const left=touch(-1),right=touch(1),down=touch(0,1);
      assert.ok(right.x-left.x>2,'el pecho se inclina hacia la mano');
      assert.ok(down.y<touch(0,-1).y-1,'la altura responde al sentido de la caricia');
      assert.deepEqual(left.pads,right.pads);
      assert.deepEqual(left.pads,down.pads);
    }
  });
}

for(const species of ['lince','toro']){
  test(species+' conserva la amplitud y la alternancia de los pasos al avanzar más rápido',()=>{
    const bull=species==='toro';
    const {span}=IB.miniAnchors[species];
    for(const hz of [15,60,120]){
      const {s,frame}=walk(species,hz,{w:1200,u:.16,depth:.35,yaw:Math.PI/2,head:Math.PI/2});
      s.goal={u:.88,depth:s.depth};
      const contacts=[];
      let extension=0;
      for(let i=0;i<5*hz;i++){
        frame();
        for(const step of s.gait.steps) extension=Math.max(extension,Math.hypot(step.x,step.z));
        if(s.t<.8) continue;
        assert.ok(Math.abs(s.speed-(bull?.345:.52))<.001);
        for(const {index,x} of s.contacts){
          const last=contacts.at(-1);
          if(last) assert.notEqual(index,last.index,'dos huellas consecutivas del mismo pie');
          contacts.push({index,x,t:s.t});
        }
      }
      const first=contacts[0],last=contacts.at(-1);
      const cadence=(contacts.length-1)/(last.t-first.t);
      const length=(last.x-first.x)*span/(s.size*(contacts.length-1));
      assert.ok(Math.abs(cadence-(bull?2.8:3.75))<.16,'cadencia '+cadence);
      assert.ok(Math.abs(length-(bull?55:65))<3,'avance por apoyo '+length);
      assert.ok(extension<(bull?55:65),'la primera zancada estira demasiado la pierna');
    }
  });

  test(species+' pivota sin bombear los brazos y tiene espacio para caminar en un móvil',()=>{
    const {s,frame}=walk(species,60,{width:290});
    let turns=0;
    for(let i=0;i<80;i++){
      frame();
      if(Math.abs(s.turn)>.4 && s.speed<.01){
        assert.ok(Math.abs(s.gait.arm)<.05 && s.gait.walk<.05);
        turns++;
      }
    }
    assert.ok(turns>4);
    s.goal={u:1,depth:0};
    for(let i=0;i<360 && s.goal;i++) frame();
    assert.equal(s.goal,null);
    assert.ok(s.x-s.w/2>55 && s.w-s.x>.41*s.size);
  });

  test(species+' transfiere el peso antes del despegue y adelanta el brazo opuesto al pie',()=>{
    const {hands,palm:[x,y,z]}=IB.miniAnchors[species];
    for(const hz of [15,60,120]){
      const {actor,s,joints,frame}=walk(species,hz);
      let leads=0,lag=0;
      const planted=[true,true];
      // Tras el giro inicial hay que observar al menos ocho apoyos de
      // crucero. Brezal tarda más en transferir el peso entre pezuñas.
      for(let i=0;i<(species==='toro'?6.5:5)*hz;i++){
        frame();
        const {steps,load,arm,stride}=s.gait;
        for(const [j,step] of steps.entries()){
          if(planted[j] && step.y>.05) assert.ok((j?-1:1)*load>0,'falta carga en el apoyo');
          planted[j]=step.y<=.05;
        }
        if(s.speed<.24 || Math.abs(s.turn)>.07) continue;
        lag=Math.max(lag,Math.abs(arm-stride));
        if(!s.contacts.length) continue;
        const left=joints[hands[0]].at([-x,y,z]);
        const right=joints[hands[1]].at([x,y,z]);
        const side=Math.sign(steps[1].z-steps[0].z);
        assert.ok(side*(left[2]-right[2])>5,'la mano del lado contrario debe ir delante');
        leads++;
      }
      assert.ok(leads>=8 && lag>.1,'la muñeca debe seguir al hombro con retraso');
      actor.touching=true;
      actor.horizontal=actor.gaze=0;
      for(let i=0;i<2*hz;i++) frame();
      assert.ok(Math.abs(s.gait.arm)<.001 && Math.abs(s.gait.stride)<.001);
    }
  });
}

test('Selene vira hacia el segundo toque sin volver a despegar ni cortar el planeo',()=>{
  for(const hz of [15,60,120]){
    const {s,frame}=walk('buho',hz,{u:.3,depth:.55,yaw:Math.PI/2});
    s.goal={u:.7,depth:.55};
    for(let i=0;i<hz*2 && !(s.airTime>.42);i++) frame();
    assert.ok(s.air && s.flight>0);
    const {x,flight,airTime}=s;
    s.goal={u:.29,depth:.68};
    frame();
    assert.equal(s.goal,null);
    assert.ok(s.airTime>airTime && Math.abs(s.flight-flight)<12);
    assert.ok(s.x>x && s.x-x<260/hz,'la velocidad debe ser continua al virar');
    let returned=false;
    for(let i=0;i<3*hz && s.air;i++){
      const previous=s.airTime;
      frame();
      assert.ok(s.airTime>previous);
      if(s.x<x && s.flight>0) returned=true;
    }
    assert.ok(returned && !s.air);
    assert.ok(Math.abs(s.u-.29)<.001 && Math.abs(s.depth-.68)<.001);
  }
});

test('Selene termina la frenada y después atiende el último toque',()=>{
  const {s,frame}=walk('buho',60,{u:.3,depth:.55,yaw:Math.PI/2});
  s.goal={u:.7,depth:.55};
  for(let i=0;i<120 && !(s.airTime>.7);i++) frame();
  const landing=s.air;
  assert.ok(landing && s.flight>0);
  s.goal={u:.4,depth:.65};
  frame();
  assert.equal(s.air,landing);
  s.goal={u:.28,depth:.75};
  for(let i=0;i<60 && s.air;i++) frame();
  assert.equal(s.air,null);
  assert.ok(Math.abs(s.u-.7)<.001);
  for(let i=0;i<240 && (s.air || s.goal);i++) frame();
  assert.ok(!s.air && !s.goal);
  assert.ok(Math.abs(s.u-.28)<.001 && Math.abs(s.depth-.75)<.001);
});

test('el búho recoge las alas para subirlas y mantiene las garras fijas al amortiguar',()=>{
  for(const hz of [15,60,120]){
    const {s,joints,frame}=walk('buho',hz);
    let folded=Infinity,glide=0,landed;
    for(let i=0;i<hz*3;i++){
      frame();
      if(!s.air) continue;
      const tip=joints['remera 1 0'].at([153,92,-15]);
      const shoulder=joints['brazo 1'].at();
      const span=Math.hypot(...tip.map((value,j)=>value-shoulder[j]));
      if(s.airTime>.24 && s.airTime<.32) folded=Math.min(folded,span);
      if(s.airTime>.51 && s.airTime<.62) glide=Math.max(glide,span);
      if(s.airTime<.88 || s.flight) continue;
      assert.ok(s.gait.steps[1].z-s.gait.steps[0].z>8);
      const pads=s.environment.pads;
      landed??=pads;
      for(const [j,pad] of pads.entries()){
        assert.ok(pad.load>.999);
        assert.ok(Math.hypot(pad.x-landed[j].x,pad.y-landed[j].y)<.001);
      }
    }
    assert.ok(landed && glide-folded>5);
  }
});
