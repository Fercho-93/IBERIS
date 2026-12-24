const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const IB={};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-kitchen'),'utf8'),{IB});

function kitchen({species='lince',seed=42,level=0,variant=0,weather='sol',half=false,bonus=false}={}) {
  const ui={},commits=[],noop=()=>{};
  const node=()=>({querySelector:node,setAttribute:noop});
  const api={
    challenge:{seed,level,variant,weather,bonus},species,pref:{half,halfKnown:false},
    simple:true,reduced:true,t:0,field:{classList:{toggle:noop,remove:noop}},
    layer:node(),anchors:{mouth:[.5,.48]},sound:noop,pulse:noop,refresh:noop,
    title:x=>ui.title=x,hint:x=>ui.hint=x,phase:x=>ui.phase=x,meter:(_,x)=>ui.meter=x,
    commit:details=>{commits.push(details);return {ok:true};}
  };
  const game=IB.careKitchen(api);
  function click(label) {
    const choice=game.options().find(([name])=>name===label);
    assert.ok(choice,'No existe '+label+' en '+ui.title);
    assert.ok(!choice[2],label+' no está disponible');
    choice[1]();
  }
  function wait(frames=40) {
    let pose;
    for(let i=0;i<frames;i++) pose=game.frame(1/60,api.t+=1/60);
    return pose;
  }
  const fruits=game.options().slice(0,3).map(([name])=>name);
  function fill(indices) {
    for(const i of indices) click(fruits[i]);
  }
  return {game,api,ui,commits,click,wait,fruits,fill};
}

// Resuelve únicamente a partir de las dos pistas visibles, sin consultar
// el generador del juego. En sentido horario hay 90 disposiciones posibles.
function arrange(hint) {
  const gaps=hint.split('.').slice(0,2).map(text=>text.includes('junt')?1:text.includes('opuest')?3:2);
  for(let a=0;a<6;a++) for(let b=0;b<6;b++) {
    const order=Array(6).fill(2);
    order[a]=order[(a+gaps[0])%6]=0;
    order[b]=order[(b+gaps[1])%6]=1;
    if(order.filter(v=>v===0).length===2) return order;
  }
  assert.fail('Sin combinación para '+hint);
}

// Con las seis lecturas iniciales, busca una secuencia exacta de pares
// sin volver a calentar una porción ya al punto.
function cook(k) {
  const goal=[];
  for(let i=0;i<6;i++) {
    goal.push(Number(k.ui.hint.match(/(\d) y (\d)/)[1]));
    k.click('Girar');
  }
  function solve() {
    if(goal.every(n=>n===0)) return [];
    for(let i=0;i<6;i++) {
      const j=(i+1)%6;
      if(!goal[i] || !goal[j]) continue;
      goal[i]--;goal[j]--;
      const rest=solve();
      if(rest) return [i,...rest];
      goal[i]++;goal[j]++;
    }
    return null;
  }
  const steps=solve();
  assert.ok(steps,'El horno no tiene solución');
  let at=0;
  for(const s of steps) {
    while(at!==s) { k.click('Girar');at=(at+1)%6; }
    k.click('Tostar');
  }
  assert.equal(k.ui.title,'6 de 6 al punto');
  return steps.length;
}

test('El horno tiene solución por toques en todas las especies, variantes, niveles y climas',()=>{
  const seen=new Set(),pantries=new Set();
  for(const species of ['lince','buho','toro']) for(let variant=0;variant<6;variant++) {
    for(let level=0;level<3;level++) for(const weather of ['brisa','lluvia','sol']) {
      const seed=197+variant,half=variant%2===0;
      const bonus=variant%2===0;
      const k=kitchen({species,variant,seed,level,weather,half,bonus});
      seen.add(k.ui.hint);
      pantries.add(k.fruits.slice().sort().join());
      k.fill(arrange(k.ui.hint));
      assert.match(k.ui.hint,/encanta/);
      k.click('A las brasas');
      assert.equal(k.ui.hint.includes('primer par'),bonus);
      assert.equal(cook(k),4+level);
      k.click('Compartir');
      if(half) k.click('Partir');
      k.click('Acercar');
      assert.equal(k.commits.length,0);
      const deliver=k.game.options()[1][1];
      deliver();deliver();
      assert.equal(k.commits.length,1);
      const [{points,technique,half:portion}]=k.commits;
      assert.deepEqual([points,technique,portion],[100,'corte',half]);
      assert.equal(k.game.options().length,0);
    }
  }
  assert.equal(pantries.size,3);
  assert.ok(seen.size>25);
});

test('Se puede corregir la receta, intercambiar fruta y deshacer un fuego sin cobrar la ración',()=>{
  const k=kitchen();
  const tap=(x,y)=>{k.game.begin([x,y]);k.game.end([x,y],0);};
  tap(.85,.42);tap(.85,.42);
  assert.equal(k.game.options()[0][2],true);
  k.click('Deshacer');
  assert.equal(k.game.options()[0][2],false);
  k.fill([1,0,1,2,2]);
  assert.doesNotMatch(k.ui.hint,/encanta/);
  k.game.begin([.47,.49]);k.game.move([.55,.635]);k.game.end([.55,.635],0);
  assert.match(k.ui.hint,/encanta/);
  k.click('A las brasas');
  const first=k.ui.hint;
  tap(.9,.625);
  k.click('Deshacer');
  assert.equal(k.ui.hint,first);
  assert.equal(cook(k),4);
  assert.equal(k.commits.length,0);
});

test('Una mala mezcla o un tostado excesivo afecta a la nota, la criatura sí come',()=>{
  const k=kitchen({half:true});
  k.fill([0,1,2,0,1,2]);
  k.click('A las brasas');
  for(let i=0;i<4;i++) k.click('Tostar');
  k.click('Compartir');k.click('Acercar');
  assert.match(k.ui.hint,/mitad/);
  k.click('Entregar');
  const [result]=k.commits;
  assert.ok(result.points>=0 && result.points<60);
  assert.equal(result.technique,undefined);
  assert.equal(result.half,false);
  assert.ok(result.tip.length>0);
});

test('Cancelar un arrastre, giro, corte o entrega conserva la receta. El gesto completo alimenta una vez',()=>{
  const k=kitchen({half:true});
  const {game,api}=k;
  api.simple=false;
  game.onSimple();
  game.begin([.85,.42]);game.move([.30,.49]);game.cancel();
  assert.match(k.ui.meter,/^0 /);
  game.begin([.85,.42]);game.end([.30,.49],0);
  assert.match(k.ui.meter,/^1 /);
  k.fill([0,1,1,2,2]);
  k.click('A las brasas');
  const start=k.ui.hint;
  game.begin([.75,.625]);game.move([.625,.41]);game.cancel();
  assert.equal(k.ui.hint,start);
  game.begin([.75,.625]);game.end([.625,.41],0);
  for(let i=0;i<5;i++) k.click('Girar');
  assert.equal(k.ui.hint,start);
  cook(k);
  k.click('Compartir');
  const cut=[.275,.65],loaf=[.275,.8],mouth=api.anchors.mouth;
  game.begin(cut);game.move([.275,.93]);game.cancel();
  assert.equal(k.ui.meter,'Torta entera');
  game.begin(cut);game.end([.275,.93],0);
  assert.equal(k.ui.meter,'En porciones');
  game.begin(loaf);game.end(mouth,0);
  assert.equal(k.commits.length,0);
  game.begin(loaf);game.move(mouth);
  assert.ok(k.wait().jaw>.7);
  game.cancel();
  assert.equal(k.commits.length,0);
  game.begin(loaf);game.move(mouth);k.wait();game.end(mouth,api.t);
  assert.equal(k.commits[0].points,100);
  assert.equal(k.commits[0].half,true);
  assert.ok(k.wait().eat>0);
  game.destroy();
  assert.equal(k.commits.length,1);
});
