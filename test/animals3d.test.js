const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const IB = require('../js/data');
const glMatrix = require('gl-matrix');
for (const name of ['locomotion','movement','animal-mesh','mammals','owl']) {
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'), {IB,glMatrix});
}

// Proyección de los dos huesos del vértice, con margen para toda la
// órbita del álbum. Detecta orejas, alas y colas que salen del lienzo.
function checkSilhouette(model,s) {
  const {vertices:v,matrices:m}=model;
  const scale=s.owl?1-s.spread*.19:1;
  let radius=0,top=0;
  for(let k=0;k<v.length;k+=13) {
    const jointA=v[k+10]*16,jointB=v[k+11]*16,weight=v[k+12];
    function transform(j) {
      return v[k]*m[j]+v[k+1]*m[j+4]+v[k+2]*m[j+8]+m[j+12];
    }
    function coord(i) {
      return scale*((1-weight)*transform(jointA+i)+weight*transform(jointB+i));
    }
    const x=coord(0), y=coord(1), z=coord(2);
    const r=Math.hypot(x,z);
    radius=Math.max(radius,r);
    top=Math.max(top,y+.105*r);
  }
  assert.ok(radius<310 && top<550,'Contorno de '+s.mode+' fuera de campo');
}

for (const species of ['lince','toro','buho']) {
  for (const stage of ['cria','joven','adulto']) {
    test(species+' '+stage+' tiene una malla y un esqueleto válidos en movimiento', () => {
      const model=species==='buho' ? IB.owl3D(stage) : IB.mammal3D(species==='toro',stage);
      const {vertices,indices,coarse,bones,matrices}=model;
      const count=vertices.length/13;
      assert.ok(Number.isInteger(count) && count>0);
      assert.ok(indices.length%3===0 && indices.every(i=>i<count));
      assert.ok(coarse.length>0 && coarse.length<indices.length*.45 && coarse.length%3===0);
      assert.ok(coarse.every(i=>i<count));
      const materials=ids=>{
        const all=new Set();
        for(const i of ids) all.add(vertices[13*i+9]);
        return all;
      };
      assert.deepEqual(materials(coarse),materials(indices));
      // El pelaje se dibuja junto con la piel y conserva índices de 16 bits.
      assert.equal(indices.BYTES_PER_ELEMENT,2);
      if(species==='buho') assert.equal(model.comb,null);
      else {
        assert.equal(model.comb.byteLength,count*2);
        for(const level of [indices,coarse]) {
          const hair=new Set();
          for(const i of level) if(vertices[13*i+9]===2) hair.add(model.comb[2*i+1]);
          assert.ok(hair.has(0) && hair.has(255) && hair.size>2);
        }
      }
      assert.ok(indices.byteLength+coarse.byteLength<4*indices.length);
      assert.ok(vertices.every(Number.isFinite));
      assert.equal(new Set(bones.map(b=>b.name)).size,bones.length);
      assert.equal(bones.filter(b=>!b.parent).length,1);
      const skin=new Set();
      for (let k=0;k<vertices.length;k+=13) {
        const [a,b,w]=vertices.subarray(k+10,k+13);
        assert.ok(bones[a] && bones[b] && w>=0 && w<=1);
        if (w>0 && w<1) skin.add(a);
      }
      assert.ok(skin.size>=3);
      const actor={species,pace:1,offset:.12,until:0,start:1,mood:'normal'};
      const s=Object.assign(IB.newMotion(actor),{w:400,h:470,width:260,base:395,ceiling:50,volume:true,next:100});
      const head=bones.find(b=>b.name==='cráneo');
      const reference=head.at();
      let turnedAway=false;
      for(let i=0;i<260;i++) {
        if(i===5) s.goal={u:.72,depth:.91};
        if(i===100) { actor.mood='dormido'; actor.action='dormir'; actor.start++; }
        if(i===180) { actor.mood='normal'; actor.action='despertar'; actor.start++; }
        IB.advanceMotion(s,actor,1/30,i*1000/30);
        model.animate(s);
        if(Math.cos(s.yaw)<0) turnedAway=true;
        assert.ok(matrices.every(Number.isFinite));
        assert.ok(glMatrix.vec3.distance(head.at(),s.face)<.001);
        assert.ok(Math.abs(s.eyeX)<.35 && Math.abs(s.eyeY)<.35);
        if([0,24,44,74,112,148,174,208,250].includes(i)) checkSilhouette(model,s);
        if (i===172) {
          assert.equal(s.rest,1);
          assert.ok(head.at()[1]<reference[1]-30);
        }
        if(!s.owl) {
          assert.equal(s.feet.length,2);
          assert.equal(s.hands.length,2);
          // La articulación sigue conectada incluso al combinar el giro con el descanso.
          for(const b of bones) if(/^(antebrazo|mano) /.test(b.name)) {
            assert.ok(glMatrix.vec3.distance(b.at(),b.parent.at(b.pivot))<.002,b.name);
          }
        }
        // El extremo de cada cadena coincide con el origen del pie.
        for (const b of bones) if (b.name.startsWith('pie ')) {
          assert.ok(glMatrix.vec3.distance(b.at(),b.parent.at(b.pivot))<.002);
          assert.ok(b.at()[1]>=19.99);
        }
      }
      assert.ok(turnedAway);
      assert.equal(s.rest,0);
    });
  }
}

test('el pelo conserva sus dos bordes y la dirección de la raíz a la punta al reducir detalle',()=>{
  const mesh=IB.animalMesh();
  const bone=mesh.bone('raíz',null,[0,0,0]);
  mesh.tube([[0,40,0,4,3],[0,20,3,8,4],[0,5,8,4,2],[0,0,13,.1,.1]],
    [0,0,1],bone,[233,180,126],2,10,2);
  const {indices,coarse,comb}=mesh.finish(()=>{});
  for(const level of [indices,coarse]) {
    const rows=new Map();
    for(const i of level) {
      const row=comb[2*i+1];
      if(!rows.has(row)) rows.set(row,new Set());
      rows.get(row).add(comb[2*i]);
    }
    assert.ok(rows.has(0) && rows.has(255));
    for(const across of rows.values()) {
      assert.ok(Math.max(...across)>225 && Math.min(...across)<30);
    }
  }
  assert.ok(coarse.length<indices.length/2);
});

test('el mechón de la cola del toro descansa a ras de la hierba al dormir',()=>{
  for(const age of ['cria','joven','adulto']) {
    const model=IB.mammal3D(true,age);
    const actor={species:'toro',mood:'dormido',pace:1,offset:.12,start:0,until:0};
    const state=Object.assign(IB.newMotion(actor),{w:393,h:532,width:258,base:456,
      slope:.185,ceiling:103,volume:true,stationary:true,heading:.76});
    const bone=model.bones.find(b=>b.name==='punta');
    const tips=[], {vertices}=model;
    for(let i=0;i<vertices.length;i+=13) {
      if(vertices[i+10]===bone.index) tips.push(vertices.subarray(i,i+3));
    }
    assert.ok(tips.length>0);
    for(let i=0;i<=120;i++) {
      IB.advanceMotion(state,actor,1/30,i*1000/30);
      model.animate(state);
      const height=Math.min(...tips.map(p=>bone.at(p)[1]));
      assert.ok(height>=-1 && height<8,'Altura de la cola en reposo '+height);
    }
  }
});

test('la melena del lince se pliega sobre los hombros sin separarse del tórax',()=>{
  const actor={species:'lince',mood:'normal',pace:1,offset:.12,start:0,until:0};
  for(const age of ['joven','adulto']) {
    const cat=IB.mammal3D(false,age);
    const state=Object.assign(IB.newMotion(actor),{w:393,h:532,width:258,base:456,
      slope:.185,ceiling:103,volume:true,stationary:true,heading:.76});
    IB.advanceMotion(state,actor,0,0);
    const tufts=cat.bones.filter(b=>b.name.startsWith('melena '));
    assert.equal(tufts.length,2);
    const drop=tuck=>{
      cat.animate(Object.assign(state,{tuck,chestFold:tuck,hipFold:tuck}));
      return tufts.map(b=>{
        assert.equal(b.parent.name,'tórax');
        assert.ok(glMatrix.vec3.distance(b.at(),b.parent.at(b.pivot))<.001);
        const [x,y,z]=b.pivot;
        return b.at([x,y,z-86])[1]-b.at()[1];
      });
    };
    const up=drop(0), down=drop(1);
    for(let i=0;i<2;i++) assert.ok(down[i]<up[i]-11);
  }
});

test('las vibrisas acompañan al hocico y se repliegan en el descanso',()=>{
  const cat=IB.mammal3D(false,'adulto');
  const actor={species:'lince',mood:'normal',pace:1,offset:.12,start:0,until:0};
  const state=Object.assign(IB.newMotion(actor),{w:393,h:532,width:258,base:456,
    slope:.185,ceiling:103,volume:true,stationary:true,heading:.76});
  IB.advanceMotion(state,actor,0,0);
  const whiskers=cat.bones.filter(b=>b.name.startsWith('bigotes '));
  assert.equal(whiskers.length,2);
  for(const gesture of [{investigate:0},{investigate:1},{investigate:0,tuck:1}]) {
    cat.animate(Object.assign(state,gesture));
    for(const bone of whiskers) {
      assert.equal(bone.parent.name,'cráneo');
      assert.ok(glMatrix.vec3.distance(bone.at(),bone.parent.at(bone.pivot))<.001);
      const local=glMatrix.mat4.invert(glMatrix.mat4.create(),bone.parent.skin);
      glMatrix.mat4.multiply(local,local,bone.skin);
      const yaw=Math.abs(local[8]);
      if(gesture.investigate || gesture.tuck) assert.ok(yaw>.18);
      else assert.ok(yaw<.01);
    }
  }
});

// El reloj del combate es el de la resolución del turno. Una pausa entre
// fotogramas no puede dejar la mano o los cuernos a medio camino del impacto.
for (const species of ['lince','toro','buho']) {
  test(species+' se mantiene en guardia con poca salud y articula su especial', () => {
    const model=species==='buho'?IB.owl3D('adulto'):IB.mammal3D(species==='toro','adulto');
    const actor={species,pace:1,offset:.12,until:0,start:0,mood:'enfermo',combat:true};
    const heading=species==='buho'?.68:.946;
    const s=Object.assign(IB.newMotion(actor),{
      stationary:true,heading,yaw:heading,head:heading-.16,volume:true,
      w:960,h:640,width:480,base:560,ceiling:0
    });
    function tick(now) {
      IB.advanceMotion(s,actor,1/30,now);
      model.animate(s);
      assert.ok(model.matrices.every(Number.isFinite));
    }
    for(let i=0;i<165;i++) tick(i*1000/30);
    assert.equal(s.sit+s.paw+s.rest+s.ruffle,0);
    const normalY=s.face[1];
    actor.start=5600;
    actor.action='especial';
    tick(5696);
    assert.ok(s.windup>.98 && s.drive<.02);
    tick(5850);
    assert.ok(s.drive>.99 && s.strike>.99);
    assert.ok(s.attackPoint.every(Number.isFinite));
    if(species==='lince') {
      assert.ok(s.hands[1][2]>210 && s.hands[1][1]>115);
      assert.ok(s.attackPoint[2]>s.hands[1][2]);
    } else if(species==='toro') {
      assert.ok(s.face[1]<normalY-24);
    } else {
      assert.equal(s.spread,1);
    }
    if(!s.owl) {
      assert.equal(s.hands.length,2);
      assert.equal(s.feet.length,2);
      assert.ok(s.hands.every(point=>point.every(Number.isFinite)));
      assert.ok(s.feet.every(f=>Math.abs(f.anchor[1]-20)<.001));
    }
    checkSilhouette(model,s);
    tick(6300);
    assert.equal(s.drive+s.strike+s.windup+s.spread,0);
    if(!s.owl) assert.ok(s.feet.every(f=>Math.abs(f.anchor[1]-20)<.001));

    actor.start=6310;
    actor.action='hit';
    actor.mood='dormido';
    tick(6470);
    assert.ok(s.rest>0 && s.rest<.05 && s.hit>.9);
    for(let i=0;i<72;i++) tick(6500+i*1000/30);
    assert.equal(s.mode,'sleep');
    checkSilhouette(model,s);
  });
}

test('la cornamenta adulta y el mechón de la cola caben durante un giro y una sacudida', () => {
  const model=IB.mammal3D(true,'adulto');
  const actor={species:'toro',pace:1,offset:.12,mood:'normal',action:'lavar',start:1,
    horizontal:-1.4,gaze:1,until:3600};
  const s=Object.assign(IB.newMotion(actor),{
    w:390,h:480,width:285,base:412,ceiling:64,volume:true,stationary:true,heading:.76
  });
  for(let i=0;i<110;i++) {
    if(i===46) Object.assign(actor,{action:'dormir',start:2,mood:'dormido'});
    IB.advanceMotion(s,actor,1/30,i*1000/30);
    model.animate(s);
    if(i%3===0) checkSilhouette(model,s);
  }
  assert.equal(s.rest,1);
});

for(const bull of [false,true]) test((bull?'toro':'lince')+' tiene el tronco y las piernas en una piel cerrada a ambos niveles de detalle',()=>{
  const {vertices,bones,indices,coarse}=IB.mammal3D(bull,'adulto');
  const hide=bull?6:1;
  const count=vertices.length/13;
  for(const faces of [indices,coarse]) {
    const edges=new Set(), links=new Set(), used=new Set();
    let triangles=0;
    for(let i=0;i<faces.length;i+=3) {
      if(vertices[faces[i]*13+9]!==hide) continue;
      triangles++;
      for(let j=0;j<3;j++) {
        const a=faces[i+j], b=faces[i+(j+1)%3];
        assert.equal(vertices[b*13+9],hide);
        assert.notEqual(a,b);
        const key=a*count+b;
        assert.ok(!edges.has(key));
        edges.add(key);
        used.add(a);
        links.add(bones[vertices[a*13+10]].name);
        links.add(bones[vertices[a*13+11]].name);
      }
    }
    // Dos triángulos por arista, con sentidos opuestos y sin costuras.
    for(const edge of edges) assert.ok(edges.has((edge%count)*count+Math.floor(edge/count)));
    assert.equal(used.size-edges.size/2+triangles,2);
    for(const name of ['pelvis','lomo','tórax','pie 1','pie -1']) assert.ok(links.has(name));
  }
});

for(const species of ['lince','toro']) test(species+' mantiene el pelaje y los pies en el plano del suelo al dormir',()=>{
  for(const age of ['cria','joven','adulto']) {
    const actor={species,mood:'dormido',pace:1,offset:.12,start:0,until:0};
    const s=Object.assign(IB.newMotion(actor),{w:393,h:532,width:258,base:456,
      slope:.185,ceiling:103,volume:true,next:100});
    const model=IB.mammal3D(species==='toro',age);
    const {vertices:v,matrices:m}=model;
    const back=model.bones.find(b=>b.name==='lomo');
    let lowest=Infinity, highest=0;
    for(let frame=0;frame<145;frame++) {
      IB.advanceMotion(s,actor,1/30,frame*1000/30);
      model.animate(s);
      const h=back.at()[1];
      lowest=Math.min(h,lowest);
      highest=Math.max(h,highest);
      if(frame%6) continue;
      let min=Infinity;
      for(let k=0;k<v.length;k+=13) {
        const height=i=>v[k]*m[i+1]+v[k+1]*m[i+5]+v[k+2]*m[i+9]+m[i+13];
        const w=v[k+12];
        min=Math.min(min,(1-w)*height(16*v[k+10])+w*height(16*v[k+11]));
      }
      assert.ok(min>=-1 && min<1,age+' · altura mínima '+min);
    }
    assert.ok(highest-lowest>4);
  }
});
