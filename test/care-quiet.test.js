const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const IB={};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-quiet.js'),'utf8'),{IB});

function setup(species,variant,level,simple=true) {
  function node(){
    const state=new Set();
    return {
      classList:{toggle:(k,on)=>on?state.add(k):state.delete(k),contains:k=>state.has(k)},
      children:[],style:{},setAttribute(){},querySelector:node,querySelectorAll:()=>[],
      set innerHTML(content){
        this.children=Array.from(content.matchAll(/<i>/g),()=>node());
      }
    };
  }
  const staff=node(), layer=node(), results=[];
  layer.querySelector=sel=>sel==='.trust-score'?staff:node();
  let hint;
  const noop=()=>{};
  const api={
    species,layer,simple,t:0,results,staff,anchors:{head:[.5,.3],body:[.5,.63],cheek:[.6,.47]},
    pref:{zone:{buho:'head',lince:'cheek',toro:'body'}[species],zoneName:'su zona favorita'},
    challenge:{seed:65539+variant*1723,variant,level}, get info(){return hint;},
    hint:t=>{hint=t;},commit:data=>{results.push(data);return {ok:true};},
    title:noop,phase:noop,meter:noop,sound:noop,pulse:noop,refresh:noop,
  };
  return api;
}

function press(game,label) {
  const b=game.options().find(([title])=>title===label);
  assert.ok(b&&!b[2],label);
  b[1]();
}
const ordered=['Izquierda','Abajo','Derecha'];
const current=api=>['←','↓','→'].indexOf(api.staff.children.find(el=>el.classList.contains('now')).textContent);

test('las tres frases de cada especie se pueden contestar sin reloj ni arrastre',()=>{
  for(const species of ['lince','buho','toro']) for(let variant=0;variant<6;variant++) for(let level=0;level<3;level++){
    const api=setup(species,variant,level);
    api.challenge.bonus=variant%2===1;
    const game=IB.careTrust(api);
    if(api.challenge.bonus) press(game,ordered[(current(api)+1)%3]);
    const length=level===2?12:9;
    for(let i=0;i<length;i++){
      assert.equal(api.results.length,0);
      press(game,ordered[current(api)]);
    }
    game.frame(.1,10);
    assert.equal(api.results.length,1);
    assert.equal(api.results[0].zone,api.pref.zone);
    assert.equal(api.results[0].points,100);
    assert.equal(api.results[0].technique,'pulso');
  }
});

test('la última caricia cancelada no gasta nada y permite repetir el gesto',()=>{
  const api=setup('toro',1,0,false), game=IB.careTrust(api);
  let t=0;
  for(let n=0;n<9;n++){
    t+=6;
    game.frame(.05,t);
    if(game.options().some(([s])=>s==='Ver la frase')) press(game,'Ver la frase');
    game.frame(.01,t);
    const d=current(api);
    const zone=n<2?'body':n<5?'cheek':'head';
    const from=api.anchors[zone],to=[from[0]+(d-1)*.12,from[1]+(d===1?.12:0)];
    game.begin(from,t);
    game.move(to,t+.2);
    if(n===8) {
      game.cancel();
      assert.equal(api.results.length,0);
      game.begin(from,t+.3);
    }
    game.end(to,t+.5);
  }
  assert.equal(api.results.length,1);
  assert.equal(api.results[0].points,100);
});

test('las órbitas encadenadas admiten solución óptima en cada variante y nivel, incluso en sentido inverso',()=>{
  for(let variant=0;variant<6;variant++) for(let level=0;level<3;level++){
    const api=setup('buho',variant,level);
    api.challenge.bonus=variant%2===1;
    const game=IB.careShelter(api);
    const intro=api.info;
    press(game,'Der. ↷');
    if(game.options().length>1) {
      press(game,'Deshacer');
      assert.equal(api.info,intro);
    }
    let skies=0;
    for(let n=0;n<32&&!api.results.length;n++){
      if(game.options().length===1) {
        skies++;
        press(game,skies===1?'Siguiente cielo':'Dejar dormir');
      }else {
        assert.match(api.info,/izquierda|derecha/);
        press(game,api.info.includes('izquierda')?'↶ Izq.':'Der. ↷');
      }
    }
    assert.equal(skies,2);
    assert.equal(api.results.length,1);
    assert.equal(api.results[0].points,100);
    assert.equal(api.results[0].technique,'ocaso');
  }
});

test('girar el cielo, cancelar y volver al modo por toques conserva las ruedas',()=>{
  const api=setup('buho',4,0), game=IB.careShelter(api);
  const old=api.info;
  api.simple=false;
  game.onSimple();
  game.begin([.5,.045]);
  game.move([.79,.335]);
  game.cancel();
  api.simple=true;
  game.onSimple();
  assert.equal(api.info,old);
  assert.equal(game.options().find(([s])=>s==='Deshacer')[2],true);
  assert.equal(api.results.length,0);
});
