const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Registra la geometría y los colores antes de rasterizar. Permite probar
// las poses en Node, sin depender de un controlador gráfico en el servidor.
function drawing() {
  const commands=[];
  const finite=(...args)=>{for(const n of args) assert.ok(Number.isFinite(n),String(n));};
  class Path2D {
    constructor(svg='') {
      assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
      commands.push(svg);
    }
    ellipse(x,y,rx,ry,...args) {
      finite(x,y,rx,ry,...args);
      assert.ok(rx>=0 && ry>=0);
      commands.push(x,y,rx,ry,...args);
    }
  }
  function transform(...args) {
    finite(...args);
    commands.push(...args);
  }
  function gradient(...args) {
    finite(...args);
    return {addColorStop(at,color) {
      assert.ok(at>=0 && at<=1);
      commands.push(at,color);
    }};
  }
  const stack=[];
  const ctx={
    globalAlpha:1,translate:transform,scale:transform,rotate:transform,
    createRadialGradient:gradient,createLinearGradient:gradient,
    save() {stack.push(this.globalAlpha);},
    restore() {assert.ok(stack.length); this.globalAlpha=stack.pop();},
    clip() {}, fill() {commands.push(this.fillStyle);}, stroke() {commands.push(this.strokeStyle);}
  };
  const IB={};
  const scope=vm.createContext({IB,Path2D});
  for(const name of ['ideas','ideas-lince','ideas-buho','ideas-toro']){
    vm.runInContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),scope,{filename:name+'.js'});
  }
  const kit=IB.dreams.kit(ctx);
  return (animal,form,pose)=>{
    commands.length=0;
    IB.dreams[animal](kit,form,Object.freeze(pose));
    assert.equal(stack.length,0);
    assert.equal(ctx.globalAlpha,1);
    assert.ok(commands.length);
    return JSON.stringify(commands);
  };
}

for(const animal of ['lince','buho','toro']) {
  test('Bocetos de '+animal+' · tres anatomías, mirada y gestos independientes',()=>{
    const draw=drawing();
    const poses=new Set();
    const base={t:1,blink:0,yaw:0,lookX:0,lookY:0,action:0,pulse:0,still:false};
    for(let i=0;i<3;i++) {
      const idle=draw(animal,i,base);
      poses.add(idle);
      for(const delta of [{t:2},{blink:1},{yaw:-.8,lookX:-1},{action:.5,pulse:1}]) {
        assert.ok(draw(animal,i,{...base,...delta})!==idle,JSON.stringify(delta));
      }
      for(let j=0;j<=16;j++){
        const action=j/16, yaw=Math.cos(j);
        draw(animal,i,{...base,t:j*.34,action,pulse:Math.sin(Math.PI*action),
          yaw,lookX:yaw,lookY:Math.sin(j),blink:j%3===0?1:0});
      }
      assert.equal(draw(animal,i,base)===idle,true);
    }
    assert.equal(poses.size,3);
  });
}
