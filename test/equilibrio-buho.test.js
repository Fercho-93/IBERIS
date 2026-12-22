const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={clamp:require('../js/data').clamp};
const scope=vm.createContext({IB,glMatrix:require('gl-matrix')});
for(const name of ['animal-mesh','brizna-buho','brizna-movimiento']){
  const file=require.resolve('../js/'+name);
  vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
}
const owl=IB.briznas.buho();
const bones=Object.fromEntries(owl.bones.map(b=>[b.name,b]));
const idle={species:'buho',t:0,walk:0,phase:0,lookX:0,lookY:0,pet:0,rest:0,eat:0,blink:0,action:0};
const hand=d=>bones['palma '+d].at([101*d,58,27]);
const claw=d=>[...bones['apoyo '+d].at()];
const chest=()=>bones.pecho.at([0,120,0]);

test('Selene carga la garra de apoyo y adelanta el ala opuesta al paso en ambos giros',()=>{
  for(const d of [-1,1]){
    const steps=[-1,1].map(side=>({x:0,y:side===d?5:0,z:side*d*10,pitch:0,yaw:0}));
    owl.animate({...idle,steps,turn:d,walk:1,load:-.5*d,stride:.26*d});
    assert.ok(-d*chest()[0]>1);
    assert.ok(hand(-d)[2]>hand(d)[2]+5);
    assert.deepEqual(claw(-d),[-43*d,0,10]);

    // Al cruzarse las garras aún queda impulso en el antebrazo.
    steps.forEach(step=>{step.z=0;});
    owl.animate({...idle,steps,walk:1,stride:.16*d});
    assert.ok(hand(-d)[2]>hand(d)[2]+2);
    owl.animate(idle);
    assert.equal(hand(-d)[2],hand(d)[2]);
  }
});

function fly(action){
  const pose={...idle,kind:'vuelo',action};
  IB.miniGesture(pose);
  owl.animate(pose);
}

test('las remeras se elevan a los lados del disco facial en la salida y el frenado',()=>{
  for(const start of [.1,.7]){
    let peak=0;
    for(let i=0;i<=12;i++){
      fly(start+i/200);
      const [x,y]=bones.cabeza.at([0,207,10]);
      for(const d of [-1,1]){
        const [u,v]=bones['remera '+d+' 0'].at([153*d,92,-15]);
        if(v>y-35) assert.ok(d*(u-x)>110);
        peak=Math.max(peak,v-y);
      }
    }
    assert.ok(peak>0,'la batida debe superar la altura de los ojos');
  }
});

test('Selene recibe el peso sobre las garras antes de recoger las manos',()=>{
  fly(.885);
  const contact=chest();
  fly(.923);
  const low=chest(),reach=hand(1)[2];
  assert.ok(low[1]<contact[1]-5 && low[2]>contact[2]+6);
  for(const d of [-1,1]) assert.deepEqual(claw(d),[43*d,0,20]);
  fly(1);
  assert.ok(chest()[1]>low[1]+10 && hand(1)[2]<reach-10);
});
