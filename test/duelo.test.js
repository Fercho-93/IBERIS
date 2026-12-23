const {test}=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../js/engine');
const {SPECIES}=require('../js/data');
const species=Object.keys(SPECIES);
const needs={hambre:80,energia:90,alegria:80,higiene:90};
const creature=(especie,rank=0)=>({especie,nivel:1,rank,nombre:especie,stats:{...SPECIES[especie].base}});
const duel=(a,b,rank=0)=>engine.duel(creature(a),needs,creature(b,rank));
const attack=(r,i=0)=>r.events.find(e=>e.t==='attack' && e.i===i);

test('el ritmo de apertura y la defensa de cada rival dependen de la especie',()=>{
  assert.equal(duel('toro','lince').intent,'basico');
  assert.equal(duel('toro','toro').intent,'especial');
  const owl=duel('toro','buho');
  assert.equal(owl.intent,'defender');
  assert.ok(attack(owl.forecast('basico')).broken);
  assert.ok(attack(owl.play('especial')).parry);
  assert.equal(owl.intent,'basico');
  assert.equal(owl.fighters[1].reply,true);
  assert.ok(attack(owl.play('basico'),1).reply);
});

test('la guardia prepara una réplica prioritaria de un solo turno que aprovecha la mente',()=>{
  const results=[0,5].map(bonus=>{
    const a=creature('lince');
    a.stats.mente+=bonus;
    const foe=creature('toro');
    foe.stats.agilidad=20;
    const match=engine.duel(a,needs,foe);
    const exposed=attack(match.forecast('basico'),1);
    const ward=attack(match.play('defender'),1);
    assert.ok(ward.parry && ward.dmg<exposed.dmg/3);
    const next=match.play('basico');
    assert.equal(next.events[0].i,0);
    assert.equal(match.fighters[0].reply,false);
    return attack(next).dmg;
  });
  assert.equal(results[1]-results[0],5);
});

test('repetir guardia reduce su eficacia. La guardia cede ante el básico',()=>{
  const m=duel('lince','buho');
  m.play('defender');
  assert.equal(m.fighters[0].guarded,true);
  const event=attack(m.play('defender'),1);
  assert.equal(event.parry,false);
  assert.equal(m.fighters[0].reply,false);
  assert.ok(attack(m.forecast('defender'),1).broken);
});

test('nadie puede gastar la recarga ni cambiar de turno al consultar opciones',()=>{
  const m=duel('lince','toro');
  m.play('especial');
  assert.equal(m.fighters[0].cd,2);
  const before=structuredClone(m.fighters);
  assert.equal(m.play('especial'),null);
  assert.equal(m.play('desconocido'),null);
  for(const move of engine.MOVES) m.forecast(move);
  assert.equal(m.turn,2);
  assert.deepEqual(m.fighters,before);
});

test('los 27 duelos cumplen todas las previsiones y repiten un turno sin modificar su origen',()=>{
  for(const hero of species) for(const foe of species) for(const rank of [0,1,2]){
    const m=duel(hero,foe,rank), trace=[];
    let r;
    do{
      const move=m.turn===1?'basico':m.intent==='especial'?'defender':
        m.intent==='defender'||m.fighters[0].cd||m.fighters[0].reply?'basico':'especial';
      const forecast=m.forecast(move);
      trace.push({move,forecast,intent:m.intent});
      r=m.play(move);
      assert.deepEqual(r,forecast);
      assert.ok(m.turn<=engine.turnLimit);
    }while(!r.over);
    assert.equal(m.play('basico'),null);
    const report=m.report();
    assert.deepEqual(report.hp,m.fighters.map(f=>f.hp));
    assert.deepEqual(report.hpMax,m.fighters.map(f=>f.hpMax));
    assert.equal(report.turns,trace.length);
    const point=report.checkpoint,before=structuredClone(point);
    assert.equal(point.rank,rank);
    for(let i=0;i<2;i++){
      const retry=engine.duel(creature('toro'),null,creature('buho'),point);
      for(const round of trace.slice(point.turn-1)){
        assert.equal(retry.intent,round.intent);
        assert.deepEqual(retry.play(round.move),round.forecast);
      }
      assert.deepEqual(point,before);
    }
  }
});

test('leer la intención supera repetir el básico y los duelos terminan por puntos si se estancan',()=>{
  let read=0, repeat=0;
  for(const hero of species) for(const foe of species){
    for(const style of ['read','repeat']){
      const m=duel(hero,foe);
      let result;
      do{
        result=m.play(style==='repeat'?'basico':m.intent==='especial'?'defender':
          m.fighters[0].reply||m.intent==='defender'||m.fighters[0].cd?'basico':'especial');
      }while(!result.over);
      if(!result.winner) style==='read'?read++:repeat++;
    }
  }
  assert.equal(read,9);
  assert.equal(repeat,0);
  const match=duel('lince','buho');
  for(const f of match.fighters) f.hp=f.hpMax=999;
  let result;
  for(let turn=1;turn<=engine.turnLimit;turn++) result=match.play('defender');
  assert.ok(result.limit && result.over);
  assert.equal(result.winner,1);
});

test('la partida online mantiene el protocolo de siempre y no utiliza intenciones locales',()=>{
  const f=['buho','toro'].map(s=>engine.combatant(creature(s)));
  f[1].hp-=10;
  const before=f[1].hp;
  const r=engine.resolveRound(f,['especial','defender'],()=>.5);
  assert.equal(r.events[0].hp,before+Math.round(.05*f[1].hpMax));
  assert.equal(f[0].cd,2);
  assert.equal('reply' in f[1],false);
  assert.equal('parry' in attack(r),false);
  assert.equal('limit' in r,false);
});
