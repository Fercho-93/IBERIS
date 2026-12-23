const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const glMatrix = require('gl-matrix');

const source = name => fs.readFileSync(require.resolve('../js/'+name), 'utf8');
const IB = {clamp: require('../js/data').clamp};
const scope = vm.createContext({IB, glMatrix, EventTarget, Event});
for (const name of ['animal-mesh','materiales','brizna','brizna-lince','brizna-buho','brizna-toro','brizna-movimiento','brizna-juego']) {
  vm.runInContext(source(name), scope, {filename: name+'.js'});
}

const idle = {t:1.26, yaw:-.31, lookX:0, lookY:0, walk:0, phase:0,
  pet:0, rest:0, eat:0, blink:0, action:0, pulse:0};
const gestures = {
  respirar:{t:2.5}, mirar:{lookX:.8,lookY:.5}, andar:{walk:1,phase:.37},
  atacar:{action:.47,pulse:Math.sin(Math.PI*.47)}, dormir:{rest:1,blink:1},
  acariciar:{pet:1}, comer:{eat:1}
};

// Reproduce la mezcla de huesos del shader. El radio acota las dos
// coordenadas horizontales para cualquier giro en el visor de 435 unidades.
function checkFrame({vertices:v, matrices:m}, pose) {
  let extent=0;
  for (let k=0;k<v.length;k+=13) {
    const a=16*v[k+10], b=16*v[k+11], w=v[k+12];
    const transform=i=>v[k]*m[i]+v[k+1]*m[i+4]+v[k+2]*m[i+8]+m[i+12];
    const coord=i=>(1-w)*transform(a+i)+w*transform(b+i);
    const r=Math.hypot(coord(0),coord(2));
    const h=Math.abs(coord(1)-170)+.12*r;
    extent=Math.max(extent, Math.max(r,h)*(1+.00021*r));
  }
  assert.ok(extent<217.5, 'Contorno fuera de campo al '+pose);
}

for (const species of ['lince','buho','toro']) {
  test(species+' conserva los materiales y los pesos de la malla en ambos niveles', () => {
    const {vertices:v, indices, coarse, bones, matrices}=IB.briznas[species]();
    const count=v.length/13;
    assert.ok(count>0 && Number.isInteger(count) && v.every(Number.isFinite));
    assert.ok(bones.length>0 && bones.length<=48 && matrices.length===48*16);
    assert.equal(new Set(bones.map(b=>b.name)).size, bones.length);
    for (const [i,bone] of bones.entries()) {
      assert.equal(bone.index,i);
      if (bone.parent) assert.equal(bones[bone.parent.index],bone.parent);
    }
    const bytes=IB.packSkin(v), normals=new Int8Array(bytes.buffer), coords=new Float32Array(bytes.buffer);
    assert.equal(bytes.length,count*24);
    for (let k=0,offset=0;k<v.length;k+=13,offset+=24) {
      for(let j=0;j<3;j++){
        assert.equal(coords[offset/4+j],v[k+j]);
        assert.ok(Math.abs(normals[offset+12+j]/127-v[k+3+j])<=.5/127);
        assert.ok(Math.abs(bytes[offset+16+j]/255-v[k+6+j])<=.5/255+1e-8);
        assert.equal(bytes[offset+19+j],v[k+9+j]);
      }
      assert.ok(Math.abs(bytes[offset+22]/255-v[k+12])<=.5/255+1e-8);
      for (const i of [6,7,8,12]) assert.ok(v[k+i]>=0 && v[k+i]<=1);
      const material=v[k+9];
      assert.ok(Number.isInteger(material) && material>=0 && material<=8);
      for (const i of [10,11]) assert.ok(bones[v[k+i]]);
    }
    function materials(level) {
      assert.ok(level.length>0 && level.length%3===0 && level.every(i=>i<count));
      const ids=new Set();
      for (const i of level) ids.add(v[13*i+9]);
      return ids;
    }
    const ids=materials(indices);
    assert.ok(ids.size>1 && coarse.length<indices.length);
    assert.deepEqual(materials(coarse),ids);
  });

  test(species+' responde a los gestos sin recortes ni deformación acumulada', () => {
    const model=IB.briznas[species]();
    model.animate(idle);
    const first=model.matrices.slice();
    checkFrame(model,'reposar');
    for (const [name,params] of Object.entries(gestures)) {
      model.animate({...idle,...params});
      assert.ok(model.matrices.every(Number.isFinite), name);
      assert.ok(model.matrices.some((n,i)=>Math.abs(n-first[i])>1e-4), name);
      for (const bone of model.bones) {
        assert.ok(glMatrix.mat4.determinant(bone.skin)>1e-6, name+' / '+bone.name);
      }
      checkFrame(model,name);
    }
    model.animate(idle);
    assert.deepEqual(model.matrices,first);
  });

  test(species+' proyecta los dos apoyos, la mirada y el ataque en el terreno', t => {
    const model=IB.briznas[species]();
    // Sustituimos solo la llamada a WebGL, conservando el esqueleto y los anclajes reales.
    t.mock.method(IB.mini,'draw',(ctx,id,pose)=>{
      assert.equal(id,species);
      model.animate(pose);
      pose.onPose(model.bones);
      return true;
    });
    const noop=()=>{};
    const ctx={canvas:{width:832}, save:noop, restore:noop, translate:noop, scale:noop,
      clearRect:noop, setTransform:noop};
    const s={...idle, x:195, ground:410, size:196, slope:.12, environment:{},
      head:.12, eyeX:0, eyeY:0, pitch:0, lean:0, investigate:0, stretch:0, prick:0,
      sit:0, guard:0, shake:0, windup:0, drive:0, dodge:0, hit:0, chew:0, flight:0,
      weight:0, owl:species==='buho', bull:species==='toro', lynx:species==='lince',
      combat:true, special:true, actionTime:.25};
    const focus=IB.drawMiniGame(ctx,{species,action:'especial'},s,0);
    const pads=s.environment.pads;
    assert.equal(pads.length,2);
    assert.ok(pads[0].x<pads[1].x && focus.y<s.ground && focus.size>0);
    for (const point of [focus,s.miniStrike,...pads]) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    }
    for (const pad of pads) assert.ok(pad.height>=0 && pad.load>=0 && pad.load<=1);

    s.combat=s.special=false;
    if (s.owl) {
      s.flight=48;
      IB.drawMiniGame(ctx,{species},s,0);
      assert.ok(s.environment.pads.every(p=>p.load===0));
    } else {
      s.weight=1;
      const contacts=new Set();
      for (let i=0;i<=16;i++) {
        s.phase=i/16;
        s.t+=1/30;
        IB.drawMiniGame(ctx,{species},s,0);
        assert.ok(s.environment.pads.some(p=>p.load>.85), 'Debe quedar una pata apoyada');
        for (const step of s.contacts) contacts.add(step.index);
      }
      assert.deepEqual(contacts,new Set([0,1]));
    }
  });
}

function reload(localStorage) {
  const IB={};
  vm.runInNewContext(source('ideas'),{IB,localStorage});
  return IB;
}

test('la elección de estilo persiste por especie y respeta los bocetos guardados', () => {
  const data=new Map([['iberis_arte_v1','{"buho":1,"toro":0}']]);
  const storage={getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,v)};
  let app=reload(storage);
  assert.equal(app.miniChoice('lince'),0);
  assert.equal(app.papelChoice('lince'),null);
  assert.equal(app.papelChoice('buho'),1);
  assert.equal(app.miniChoice('buho'),null);
  for (const style of [2,1,-1,0]) {
    app.setMini('buho',style);
    app=reload(storage);
    assert.equal(app.miniChoice('buho'),style<0?null:style);
    assert.equal(app.papelChoice('buho'),null);
    assert.equal(app.papelChoice('toro'),0);
    assert.equal(app.miniChoice('toro'),null);
  }
  const saved=data.get('iberis_arte_v1');
  app.setMini('toro',3);
  app.setMini('desconocido',1);
  assert.equal(data.get('iberis_arte_v1'),saved);
});

test('la selección sigue disponible en memoria si el almacenamiento está bloqueado', () => {
  const blocked=()=>{throw new Error('Acceso denegado');};
  const app=reload({getItem:blocked,setItem:blocked});
  assert.equal(app.miniChoice('toro'),0);
  app.setMini('toro',2);
  assert.equal(app.miniChoice('toro'),2);
});
