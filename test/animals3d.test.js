const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const IB = require('../js/data');
const glMatrix = require('gl-matrix');
for (const name of ['locomotion','movement','animal-mesh','mammals','owl']) {
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'), {IB,glMatrix});
}

for (const species of ['lince','toro','buho']) {
  for (const stage of ['cria','joven','adulto']) {
    test(species+' '+stage+' tiene una malla y un esqueleto válidos en movimiento', () => {
      const model=species==='buho' ? IB.owl3D(stage) : IB.mammal3D(species==='toro',stage);
      const {vertices,indices,bones,matrices}=model;
      const count=vertices.length/13;
      assert.ok(Number.isInteger(count) && count>0);
      assert.ok(indices.length%3===0 && indices.every(i=>i<count));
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
        if (i===172) {
          assert.equal(s.rest,1);
          assert.ok(head.at()[1]<reference[1]-30);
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
