const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const IB = {};
class Image {
  set src(file) {
    this.complete = fs.existsSync(path.join(__dirname,'..',file));
    this.naturalWidth = this.complete ? 480 : 0;
  }
}
for (const name of ['locomotion','landscape']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'), { IB, Image });
}

test('hay perfiles o alas para cada especie y edad', () => {
  for (const species of ['lince','toro','buho']) {
    for (const age of ['cria','joven','adulto']) {
      assert.ok(IB.locomotion(species,age).ready(),species+' '+age);
    }
  }
  assert.equal(IB.locomotion('buho','desconocido').ready(),false);
});

test('la pata apoyada compensa el avance y vuelve al mismo punto al terminar el ciclo', () => {
  for (const stride of [132,166]) {
    const foot = p => IB.footfall(p,stride,32);
    for (let i=0;i<60;i++) {
      const phase=i/100, step=foot(phase);
      assert.equal(step.planted,true);
      assert.equal(Math.abs(step.y),0);
      assert.ok(Math.abs(step.x+phase*stride-foot(0).x)<1e-8);
    }
    assert.equal(foot(.8).planted,false);
    assert.ok(foot(.8).y < -31);
    assert.deepEqual(foot(1),foot(0));
    assert.ok(Math.abs(foot(.99999).x-foot(0).x)<.01);
  }
});

test('la luz cambia con la hora local y vuelve a la noche al final del día', () => {
  assert.deepEqual([0,5,6,8,9,12,17,18,20,21,23].map(IB.daylight),
    ['noche','noche','dorado','dorado','dia','dia','dia','dorado','dorado','noche','noche']);
});
