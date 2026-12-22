const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const glMatrix=require('gl-matrix');

const IB={};
const scope=vm.createContext({IB,glMatrix});
for(const name of ['papel-malla','papel-lince','papel-buho','papel-toro']) {
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),scope,{filename:name+'.js'});
}
const {cells,build,skeleton}=IB.papelMesh;
const idle={t:1.27,action:0,pulse:0,yaw:0,lookX:0,lookY:0,blink:0};
const near=(a,b)=>Math.abs(a-b)<1e-5;

test('el hijo gira sobre su pivote y hereda la transformación del padre',()=>{
  const rig=skeleton({bones:[['root',10,20,0],['tip',15,20,0,'root']]});
  const matrices=rig.update({root:[0,0,Math.PI/2,3,-4,5],tip:[Math.PI/2,0,0]});
  const tip=matrices.subarray(16);
  const position=p=>glMatrix.vec3.transformMat4([],p,tip);
  assert.ok(glMatrix.vec3.distance(position([15,20,0]),[13,21,5])<1e-5);
  assert.ok(glMatrix.vec3.distance(position([15,22,0]),[13,21,7])<1e-5);
  assert.deepEqual(Array.from(rig.update({})),[...glMatrix.mat4.create(),...glMatrix.mat4.create()]);
  assert.throws(()=>skeleton({bones:[['tip',0,0,0,'missing']]}),{name:'RangeError'});
  const tooMany=Array.from({length:33},(_,i)=>['b'+i,0,0,0]);
  assert.throws(()=>skeleton({bones:tooMany}),{name:'RangeError'});
});

for(const animal of ['lince','buho','toro']) {
  test(animal+' · las tres formas tienen huesos, pesos y poses válidos',()=>{
    const rigs=IB.papelRigs[animal];
    assert.equal(rigs.length,3);
    for(const [index,rig] of rigs.entries()) {
      const [x0,y0,w,h]=cells[animal][index];
      const {ids,update}=skeleton(rig);
      const n=rig.bones.length;
      assert.ok(n>1 && n<=32);
      assert.equal(Object.keys(ids).length,n);
      const active=new Set();
      // La malla filtra y normaliza al empaquetar los cuatro pesos para la GPU.
      // Aquí comprobamos el reparto de influencias antes de ese recorte.
      for(let y=y0+4;y<y0+h;y+=19) for(let x=x0+4;x<x0+w;x+=19) {
        const {weights,z=0,depth=1}=rig.skin(x,y);
        assert.ok(Number.isFinite(z) && Number.isFinite(depth) && depth>0);
        let sum=0;
        for(const [name,value] of Object.entries(weights)) {
          assert.ok(Object.hasOwn(ids,name) && Number.isFinite(value));
          assert.ok(value>=-1e-6 && value<=1+1e-6,`${animal} ${index} ${name} (${x}, ${y})`);
          if(value>1e-5) active.add(name);
          sum+=value;
        }
        assert.ok(near(sum,1));
      }
      assert.ok(active.size>=3);
      const rest=update(rig.pose(idle)).slice();
      assert.equal(rest.length,n*16);
      for(let j=0;j<=16;j++) {
        const action=j/16, yaw=Math.cos(j);
        const pose=rig.pose({...idle,t:j*.38,action,pulse:Math.sin(Math.PI*action),
          yaw,lookX:yaw,lookY:Math.sin(j)});
        const m=update(pose);
        assert.ok(m.every(Number.isFinite));
        for(let i=0;i<n;i++) {
          assert.ok(near(glMatrix.mat4.determinant(m.subarray(i*16,i*16+16)),1));
        }
      }
      for(const delta of [{t:2},{yaw:1,lookX:1},{action:.5,pulse:1}]) {
        const m=update(rig.pose({...idle,...delta}));
        assert.ok(m.some((v,i)=>!near(v,rest[i])),JSON.stringify(delta));
      }
      assert.deepEqual(update(rig.pose(idle)),rest);
    }
  });
}

test('la malla conserva hebras, cierra huecos de tinta y redondea las dos caras',()=>{
  const [x0,y0,w,h]=cells.lince[0];
  const pixels=new Uint8ClampedArray(w*h*4);
  const paper=[252,244,231,255],ink=[83,47,24,255];
  for(let i=0;i<pixels.length;i+=4) pixels.set(paper,i);
  const at=(x,y)=>x+y*w;
  for(let y=237;y<=279;y++) for(let x=180;x<=222;x++) pixels.set(ink,4*at(x,y));
  pixels.set(paper,4*at(201,258));
  pixels.set(ink,4*at(133,232)); // Un solo píxel entre nodos de la retícula.
  const mesh=build('lince',0,pixels);
  const {coverage,vertices:v,indices}=mesh;
  assert.equal(coverage[at(201,258)],255);
  assert.equal(coverage[at(133,232)],255);
  assert.equal(coverage[at(177,258)],0);
  assert.equal(coverage[at(134,232)],0);
  assert.ok(v.length>0 && v.length%22===0 && v.every(Number.isFinite));
  assert.ok(indices.length>0 && indices.length%6===0 && indices.every(i=>i<v.length/11));
  assert.equal(indices.BYTES_PER_ELEMENT,2);
  const thickness=new Map();
  let filament=false;
  for(let k=0;k<v.length;k+=22) {
    const x=v[k]-x0,y=v[k+1]-y0;
    assert.equal(v[k],v[k+11]);
    assert.equal(v[k+1],v[k+12]);
    assert.ok(v[k+2]>=v[k+13]);
    thickness.set(at(x,y),v[k+2]-v[k+13]);
    if(Math.abs(x-133)<3 && Math.abs(y-232)<3) filament=true;
    let sum=0;
    for(let i=0;i<4;i++) {
      const id=v[k+3+i],weight=v[k+7+i];
      assert.ok(Number.isInteger(id) && id>=0 && id<IB.papelRigs.lince[0].bones.length);
      assert.equal(id,v[k+14+i]);
      assert.equal(weight,v[k+18+i]);
      assert.ok(weight>=0 && weight<=1);
      sum+=weight;
    }
    assert.ok(near(sum,1));
  }
  assert.ok(filament);
  assert.equal(thickness.get(at(177,258)),0);
  const edge=thickness.get(at(180,258));
  assert.ok(edge>0 && edge<thickness.get(at(201,258)));
  // Los triángulos de cada cara deben recorrer el perímetro en sentido opuesto.
  let fronts=0;
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i]*11,b=indices[i+1]*11,c=indices[i+2]*11;
    const area=(v[b]-v[a])*(v[c+1]-v[a+1])-(v[b+1]-v[a+1])*(v[c]-v[a]);
    if(indices[i]%2===0) { assert.ok(area>0); fronts++; }
    else assert.ok(area<0);
  }
  assert.equal(fronts*6,indices.length);
  const original=mesh.pose(idle).slice();
  const adjusted=mesh.pose({...idle,adjust:pose=>{pose.body=[0,0,0,0,0,9];}});
  assert.ok(adjusted.some((v,i)=>!near(v,original[i])));
  assert.deepEqual(mesh.pose(idle),original);
});
