const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={...require('../js/data'),Engine:require('../js/engine')};
for(const name of ['companion','state','training','disciplinas','reto-lince','reto-buho','reto-toro','circuito']){
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),{IB});
}
const tour=IB.circuit;
const report=(turns=4,ps=50)=>({turns,hp:[ps,0],hpMax:[100,100]});
const player=(species='lince')=>IB.newCreature(species,'Luz');

function run(c,id,score,practice=false){
  let result, count=0, finish;
  const game=IB.gamesFor(c.especie).find(g=>g.id===id);
  const close=IB.train(c,{...game,play(_,fn,actor){
    assert.equal(actor,c);
    finish=fn;
    return ()=>{};
  }},null,data=>{count++;result=data;},practice);
  finish(score,'Terminado');
  finish(1,'Duplicado');
  close();
  assert.equal(count,1);
  return result;
}

test('la marca personal y el refuerzo solo cambian en entrenamientos completos',()=>{
  const c=player();
  const before=structuredClone(c);
  assert.equal(run(c,'memoria',1,true).points,100);
  assert.deepEqual(structuredClone(c),before);
  const low=run(c,'memoria',.599);
  assert.equal(low.points,59);
  assert.equal(low.gain,1);
  assert.equal(tour.equipped(c),'');
  const high=run(c,'memoria',.6);
  assert.equal(high.gain,2);
  assert.ok(high.unlocked);
  assert.equal(tour.equipped(c),'mente');
  assert.equal(c.marcas.memoria,60);
  assert.equal(run(c,'memoria',.3).previous,60);
  assert.equal(c.marcas.memoria,60);
  assert.equal(run(c,'memoria',1,true).previous,60);
  assert.equal(c.marcas.memoria,60);
});

test('la especialidad y el ejercicio común permiten el mismo refuerzo sin acumularlo',()=>{
  for(const s of tour.order){
    const c=player(s), games=IB.gamesFor(s);
    const [special,...rest]=games;
    const attr=special.stat;
    const common=rest.find(g=>g.stat===attr);
    assert.ok(run(c,special.id,.85).unlocked);
    assert.equal(run(c,common.id,.75).unlocked,false);
    assert.equal(tour.options(c).length,1);
    const original=structuredClone(c);
    const prepared=tour.prepare(c);
    assert.deepEqual({...prepared.stats},{...c.stats,[attr]:c.stats[attr]+2});
    prepared.stats[attr]++;
    assert.deepEqual(structuredClone(c),original);
    c.preparacion='inexistente';
    assert.deepEqual({...tour.prepare(c).stats},{...c.stats});
  }
});

test('una partida anterior empieza en el valle y permite elegir un rival de cada especie',()=>{
  for(const species of tour.order){
    const c=player(species);
    assert.equal(tour.progress(c).count,0);
    const first=tour.next(c);
    const enemy=tour.rival(c,first.rank,first.species);
    assert.equal(IB.TYPE_ADV[IB.SPECIES[species].tipo],IB.SPECIES[enemy.especie].tipo);
    assert.equal(tour.rival(c,1,'toro'),null);
    assert.equal(tour.rival(c,0,'XX'),null);
    assert.equal(tour.rival(c,'constructor','lince'),null);
    assert.equal(c.circuito,undefined);
  }
});

test('una derrota fija la dificultad, mejorar el tiempo conserva el sello y no duplica el avance',()=>{
  const c=player(), enemy=tour.rival(c,0,'toro');
  tour.record(c,enemy,false,report(7,0));
  assert.equal(tour.progress(c).count,0);
  c.nivel=4;
  assert.equal(tour.rival(c,0,'toro').nivel,1);
  for(const turns of [7,5,8]) tour.record(c,enemy,true,report(turns));
  assert.equal(tour.progress(c).count,1);
  assert.equal(tour.progress(c).seals[2],5);
  assert.equal(tour.progress(c).unlocked,0);
});

test('cada una de las nueve pruebas exige su objetivo y guarda el mejor tiempo al recargar',()=>{
  let c=player('toro');
  for(const rank of [0,1,2]){
    assert.equal(tour.progress(c).unlocked,rank);
    for(const s of tour.order){
      const enemy=tour.rival(c,rank,s), before=tour.progress(c).count;
      if(rank===1) tour.record(c,enemy,true,report(6));
      if(rank===2) tour.record(c,enemy,true,report(3,29));
      assert.equal(tour.progress(c).count,before);
      tour.record(c,enemy,true,report(5,30));
      c=IB.initCompanion(JSON.parse(JSON.stringify(c)));
      assert.equal(tour.progress(c).count,before+1);
    }
  }
  assert.equal(tour.progress(c).count,9);
  assert.equal(tour.rival(c,3,'lince'),null);
});

test('las marcas extrañas y los sellos de rutas cerradas se ignoran',()=>{
  const c=player();
  c.marcas={rastro:101,logica:-1,memoria:'98',inventado:60};
  c.circuito={sellos:[null,0,-1,1,1,1,1,1,1],niveles:[NaN,-1,'4']};
  assert.equal(tour.options(c).length,0);
  assert.equal(tour.progress(c).count,0);
  assert.equal(tour.progress(c).unlocked,0);
  assert.equal(tour.rival(c,0,'buho').nivel,1);
});

test('un equipo entrenado de cada especie puede superar las nueve pruebas con decisiones legales',()=>{
  for(const s of tour.order){
    const c=player(s);
    for(const k of Object.keys(c.stats)) c.stats[k]+=5;
    for(const rank of [0,1,2]){
      for(const type of tour.order){
        const enemy=tour.rival(c,rank,type);
        const duel=IB.Engine.duel(tour.prepare(c),c.nec,enemy);
        let result;
        do{
          const me=duel.fighters[0];
          const answer=me.reply || duel.intent==='defender' ? 'basico' :
            duel.intent==='especial' ? 'defender' : me.cd ? 'basico' : 'especial';
          result=duel.play(answer);
        }while(!result.over);
        tour.record(c,enemy,result.winner===0,duel.report());
      }
      assert.equal(tour.progress(c).count,3*(rank+1),s+' en '+rank);
    }
  }
});
