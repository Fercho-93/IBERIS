// Las dificultades dependen del récord personal. Se cubren ambas aperturas.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {trail,squall,caught,gates,shot,raft,accuracy} = require('../js/disciplinas.js');

function source(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
}

test('Paso de niebla siempre une las orillas con saltos ortogonales sin volver a una piedra',()=>{
  const rng = source(22);
  for (let level=0;level<4;level++) {
    const routes = new Set();
    for(let i=0;i<200;i++) {
      const path=trail(level,rng);
      assert.equal(path.length,[5,6,8,9][level]);
      assert.equal(new Set(path).size,path.length);
      assert.ok(path[0]>=12 && path.at(-1)<4);
      assert.ok(path.every(n=>n>=0 && n<=15));
      for(let j=1;j<path.length;j++) {
        const a=path[j-1], b=path[j];
        const dy=Math.floor(a/4)-Math.floor(b/4);
        assert.ok(dy>=0 && dy+Math.abs(a%4-b%4)===1);
      }
      routes.add(path.join());
    }
    assert.ok(routes.size>=20);
  }
});

test('Cortavientos ofrece exactamente las barreras necesarias para salvar cada collado',()=>{
  for (let level=0;level<4;level++) {
    const seen=new Set();
    const size = level<2 ? 3 : 4;
    const subsets = [[]];
    for(let n=0;n<size*size;n++) subsets.push(...subsets.filter(p=>p.length<3).map(p=>p.concat(n)));
    // Como máximo hay 210 subconjuntos de seis de las diez direcciones.
    for(let i=0;i<=210;i++) {
      const {count,lines} = squall(level,()=>i/211);
      if(seen.has(lines)) continue;
      seen.add(lines);
      assert.equal(lines.length,[2,3,4,6][level]);
      assert.ok(lines.every(l=>l.length===size && new Set(l).size===size));
      const safe = posts => caught(lines,posts).length===lines.length;
      assert.equal(subsets.some(p=>p.length<count && safe(p)),false);
      assert.ok(subsets.some(p=>p.length===count && safe(p)));
    }
    assert.ok(seen.size>2);
  }
});

test('Garganta no permite superar pasos consecutivos sin cambiar de carril y deja tiempo para cruzar de lado',()=>{
  for (let level=0;level<=1;level++) {
    const route = gates(level, source(18));
    assert.equal(route.length,10);
    for(const [i,{lane,duration}] of route.entries()) {
      assert.ok(lane>=0 && lane<=2);
      assert.ok(duration>=750+2000/5.2);
      if (i===0) continue;
      assert.notEqual(route[i-1].lane,lane);
      assert.ok(duration<=route[i-1].duration);
    }
  }
});

test('Tiro de orilla tiene una solución a toques para cualquier viento y la sombra coincide al caer',()=>{
  const rng=source(94);
  for(const advanced of [true,false]) {
    for(let i=0;i<150;i++) {
      const target = raft(i%5,advanced,rng);
      const {x,y,wind}=target;
      const correction = shot(x,y,wind,1).x-x;
      const targetX=x-correction;
      assert.ok(targetX>=22 && targetX<=338);
      const launch = shot(targetX,y,wind,0);
      assert.deepEqual([launch.x,launch.y,launch.height],[180,290,0]);
      const halfway = shot(targetX,y,wind,.5);
      assert.ok(halfway.height>0);
      const landing = shot(targetX,y,wind,1);
      assert.equal(landing.height,0);
      assert.equal(accuracy(landing,target),1);
      const nearest = (value,origin)=>origin+9*Math.round((value-origin)/9);
      assert.equal(accuracy(shot(nearest(targetX,180),nearest(y,216),wind,1),target),1);
    }
  }
});

test('el viento desvía más los tiros largos y se distingue centro, borde y agua',()=>{
  const target={x:170,y:100,width:40};
  assert.ok(shot(170,100,35,1).x>shot(170,172,35,1).x);
  assert.equal(accuracy(target,target),1);
  assert.equal(accuracy({x:210,y:100},target),.85);
  assert.equal(accuracy({x:307,y:100},target),0);
});

test('repetir el mismo gesto sin leer la escena queda de media por debajo de la preparación',()=>{
  const rng=source(398);
  const samples=250;
  let lane=0, wind=0, shelter=0;
  for(let n=0;n<samples;n++) {
    const course=gates(0,rng);
    lane+=course.filter(step=>step.lane===course[0].lane).length/course.length;
    for(let i=0;i<5;i++){
      const target=raft(i,false,rng);
      wind+=accuracy(shot(target.x,target.y,target.wind,1),target)/5;
    }
    for(let i=0;i<4;i++){
      const {count,lines}=squall(i,rng);
      const posts=[4,0,8].slice(0,count);
      shelter+=(caught(lines,posts).length/lines.length)**2/4;
    }
  }
  assert.ok(lane/samples<.6);
  assert.ok(wind/samples<.6);
  assert.ok(shelter/samples<.6);
});
