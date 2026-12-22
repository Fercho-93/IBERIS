const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const glMatrix = require('gl-matrix');

function load(search='') {
  const IB={clamp:require('../js/data').clamp};
  const scope=vm.createContext({IB,glMatrix,Math,location:{search},URLSearchParams});
  for(const name of ['animal-mesh','mammals','owl','illustration']) {
    vm.runInContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),scope);
  }
  return IB;
}
const IB=load();

test('la misma tesela de pintura se conserva entre especies, cuadros y motores',()=>{
  const pigment=IB.daubTexture();
  assert.equal(pigment.length,256*256*3);
  assert.equal(IB.daubTexture(),pigment);
  assert.deepEqual(Buffer.from(load().daubTexture()),Buffer.from(pigment));
  for(let i=0;i<3;i++) {
    assert.ok(pigment.some((n,k)=>k%3===i && n<80));
    assert.ok(pigment.some((n,k)=>k%3===i && n>172));
  }
});

test('la paleta pertenece a la especie y puede desactivarse en la misma pose',()=>{
  const classic=load('?style=classic');
  const actors=[{}, {owl:true}, {bull:true}];
  assert.deepEqual(actors.map(IB.paintMode),[1,2,3]);
  assert.deepEqual(actors.map(classic.paintMode),[0,0,0]);
  classic.painted=true;
  assert.deepEqual(actors.map(classic.paintMode),[1,2,3]);
});

for(const animal of ['lince','buho','toro']) {
  test('los trazos de '+animal+' siguen a sus huesos sin cambiar la malla base',()=>{
    for(const age of ['cria','joven','adulto']) {
      const mesh=animal==='buho'?IB.owl3D(age):IB.mammal3D(animal==='toro',age);
      const {vertices:v,start,count}=IB.brushTips(mesh);
      assert.equal(start*13,mesh.vertices.length);
      assert.equal(v.length,(start+count)*13);
      assert.ok(count>0 && count%3===0);
      assert.deepEqual(v.subarray(0,start*13),mesh.vertices);
      assert.deepEqual(IB.brushTips(mesh).vertices,v);
      for(let k=start*13;k<v.length;k+=39) {
        const a=v[k+10],b=v[k+11],weight=v[k+12];
        assert.ok(mesh.bones[a] && mesh.bones[b] && weight>=0 && weight<=1);
        for(let i=k;i<k+39;i+=13) {
          assert.equal(v[i+9],9);
          assert.equal(v[i+10],a);
          assert.equal(v[i+11],b);
          assert.equal(v[i+12],weight);
          assert.ok(Math.hypot(v[i]-v[k],v[i+1]-v[k+1],v[i+2]-v[k+2])<30);
        }
      }
    }
  });
}
