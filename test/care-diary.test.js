const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const IB = require('../js/data');
const values = new Map();
const localStorage = {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
for(const name of ['companion','state','care-state','care-diary']) {
  const file=require.resolve('../js/'+name+'.js');
  vm.runInNewContext(fs.readFileSync(file,'utf8'), {IB,localStorage}, {filename:file});
}

const date = (d,h=12) => new Date(2026,2,27+d,h).getTime();
const animal = (sp='lince') => {
  const c=IB.newCreature(sp,'Luz');
  c.ultimo=date(0);
  return c;
};

test('el día es local, las seis estampas vuelven y abrir o cambiar el reloj no paga nada',()=>{
  const c=animal();
  const ids=new Set();
  for(let i=0;i<6;i++) {
    const plan=IB.dayPlan(c,date(i,0));
    ids.add(plan.id);
    assert.deepEqual(IB.careChallenge(c,'comer',date(i,0)), IB.careChallenge(c,'comer',date(i,23)));
    assert.notEqual(plan.weather,IB.dayPlan(c,date(i+1,0)).weather);
    assert.equal(plan.day+1,IB.dayPlan(c,date(i+1,0)).day);
    assert.equal(plan.id,IB.dayPlan(c,date(i+6)).id);
  }
  assert.equal(ids.size,6);
  assert.equal(c.diario,undefined);
  assert.notEqual(IB.dayPlan(c,date(1)).id,IB.dayPlan(animal('toro'),date(1)).id);
});

test('dos talleres diferentes dan una estampa, se conserva la edad y cabe una sola por paisaje',()=>{
  const c=animal();
  const before=IB.careChallenge(c,'jugar',date(0));
  const first=IB.noteCare(c,'jugar',55,date(0));
  assert.equal(first.count,1);
  assert.equal(first.earned,false);
  const next=IB.careChallenge(c,'jugar',date(0));
  assert.notEqual(next.variant,before.variant);
  const retry=IB.noteCare(c,'jugar',96,date(0),true);
  assert.equal(retry.count,1);
  assert.equal(retry.record,true);
  assert.equal(IB.careChallenge(c,'jugar',date(0)).level,2);
  assert.equal(c.diario.visits.jugar,1);
  const {earned,id}=IB.noteCare(c,'pet',100,date(0));
  assert.equal(earned,true);
  assert.equal(c.diario.pin,id);
  assert.equal(IB.noteCare(c,'lavar',87,date(0)).earned,false);
  c.nivel=10;
  delete c.diario.pin;
  for(let d=2;d<=7;d++) {
    assert.equal(IB.dayPlan(c,date(d)).played.length,0);
    if(d===3) assert.equal(c.diario.cards[id].stage,'cria');
    IB.noteCare(c,'pet',80,date(d));
    IB.noteCare(c,'lavar',78,date(d));
  }
  assert.equal(c.diario.pin,undefined);
  assert.equal(c.diario.cards[id].stage,'adulto');
  assert.equal(Object.keys(c.diario.cards).length,6);
  assert.equal(c.diario.best.jugar,96);
  IB.save(c);
  assert.equal(JSON.stringify(IB.load().diario),JSON.stringify(c.diario));
});

test('repetir una receta puede enseñar una técnica sin volver a dar comida ni vínculo',()=>{
  const c=animal(),now=date(0);
  const apply=IB.careSession(c,'comer');
  const visit=IB.careVisit(c,'comer',data=>apply(data,now));
  const half=c.gustos.panPartido;
  visit({points:75,half:!half},now);
  const after=[c.vinculo,c.nec.hambre,c.nec.higiene];
  const result=visit({points:100,half,technique:'corte'},now);
  assert.ok(result.learned && result.replayed);
  assert.deepEqual([c.vinculo,c.nec.hambre,c.nec.higiene],after);
  assert.equal(c.diario.best.comer,100);
  const trial=IB.careVisit(c,'comer',()=>assert.fail('estómago lleno'),true);
  assert.equal(trial({points:65,half},now).replayed,true);
  assert.deepEqual([c.vinculo,c.nec.hambre,c.nec.higiene],after);
  assert.equal(c.diario.marks.comer,100);
});

test('cruzar el umbral de salud o energía durante la sesión conserva la marca en modo libre',()=>{
  for(const action of ['curar','jugar']) {
    const c=animal(),now=date(0)+30000;
    if(action==='curar') c.nec.salud=59.96;
    else c.nec.energia=10.1;
    const apply=IB.careSession(c,action);
    const visit=IB.careVisit(c,action,data=>apply(data,now));
    const r=visit({points:87},now);
    assert.ok(r.ok && r.replayed);
    assert.equal(c.xp,0);
    assert.equal(c.diario.marks[action],87);
    assert.equal(c.vinculo,0);
  }
});

test('acariciar en el claro, despertar o usar el modo breve no escribe en el diario',()=>{
  const c=animal();
  for(const mode of ['pet','jugar','dormir','dormir']) {
    const apply=IB.careSession(c,mode);
    const result=IB.careVisit(c,mode,data=>apply(data,date(0)))({},date(0));
    assert.ok(result.ok);
  }
  assert.equal(c.diario,undefined);
  assert.equal(c.durmiendo,false);
});

test('un cuidado prepara el siguiente del mismo día, sin imponer el orden ni acumular ventajas',()=>{
  const chain=['comer','jugar','lavar','pet','curar','dormir'];
  for(const [i,mode] of chain.entries()){
    const c=animal();
    const next=chain[(i+1)%chain.length];
    assert.equal(IB.careChallenge(c,next,date(0)).bonus,false);
    assert.equal(IB.noteCare(c,mode,60,date(0)).next,next);
    assert.equal(IB.careChallenge(c,next,date(0)).bonus,true);
    assert.equal(IB.careChallenge(c,mode,date(0)).bonus,false);
    assert.equal(IB.careChallenge(c,next,date(1)).bonus,false);
  }
});

test('Experto sube el nivel desde el inicio, separa récords y no utiliza ventajas',()=>{
  const c=animal();
  IB.noteCare(c,'comer',52,date(0));
  const normal=IB.careChallenge(c,'jugar',date(0));
  assert.equal(normal.level,0);
  assert.ok(normal.bonus);
  c.expertoCuidados=true;
  const difficult=IB.careChallenge(c,'jugar',date(0));
  assert.equal(difficult.level,2);
  assert.equal(difficult.bonus,false);
  assert.ok(IB.noteCare(c,'jugar',96,date(0)).earned);
  IB.save(c);
  const loaded=IB.load();
  assert.equal(loaded.expertoCuidados,true);
  assert.equal(loaded.diario.expertBest.jugar,96);
  loaded.expertoCuidados=false;
  assert.equal(IB.careChallenge(loaded,'jugar',date(0)).level,0);
  const retry=IB.noteCare(loaded,'jugar',66,date(0));
  assert.equal(retry.best,66);
  assert.equal(loaded.diario.expertBest.jugar,96);
  assert.equal(retry.earned,false);
});

test('variar una prueba temporal equivale a otra visita sin fabricar marcas',()=>{
  const c=animal('buho');
  const a=IB.careChallenge(c,'jugar',date(0));
  const b=IB.careChallenge(c,'jugar',date(0),1);
  assert.notEqual(a.seed,b.seed);
  assert.notEqual(a.variant,b.variant);
  assert.equal(c.diario,undefined);
  IB.noteCare(c,'jugar',50,date(0));
  assert.deepEqual(IB.careChallenge(c,'jugar',date(0)),b);
});
