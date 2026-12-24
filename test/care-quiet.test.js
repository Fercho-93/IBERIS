const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const IB={};
for(const name of ['care-quiet','care-shelter']){
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),{IB});
}

const noop=()=>{};
function setup(species,seed,level,simple=false,bonus=false) {
  function node() {
    return {
      classList:{toggle:noop,add:noop,remove:noop},setAttribute:noop,removeAttribute:noop,
      querySelector:node,querySelectorAll:()=>[]
    };
  }
  const api={
    c:{especie:species,caracter:['inquieto','curioso','afectuoso'][seed%3]},
    species,layer:node(),animal:node(),field:node(),simple,t:0,results:[],
    anchors:{head:[.5,.3],body:[.5,.63],cheek:[.6,.47],mouth:[.5,.5]},
    pref:{zone:{buho:'head',lince:'cheek',toro:'body'}[species],zoneName:'su zona favorita'},
    challenge:{seed:seed*2837,variant:seed%6,level,bonus},
    commit:d=>{api.results.push(d);return {ok:true};},
    title:v=>api.name=v,phase:noop,meter:(n,s)=>{api.reading=s;api.percent=n;},
    hint:v=>api.help=v,sound:noop,refresh:noop,pulse:noop
  };
  return api;
}
function press(game,label) {
  const b=game.options().find(([title])=>title===label);
  assert.ok(b&&!b[2],label);
  b[1]();
}
function stroke(api,game,decision,fps=60){
  const first=api.t, start=[.54,.48];
  let at=start, fake=false, locked=false;
  game.begin(start,api.t);
  for(let i=1;i<=fps*9;i++){
    api.t+=1/fps;
    const age=api.t-first;
    at=[.54+.115*Math.sin(age*7),.48+.034*Math.cos(age*7)];
    game.move(at,api.t);
    const pose=game.frame(1/fps,api.t);
    if(api.name==='Gira la cabeza') {
      fake=true;
      assert.equal(pose.poise,0);
    }
    if(pose.poise===1) locked=true;
    if(decision==='react' && pose.poise===1 && api.percent>.97 ||
      decision==='late' && api.reading==='Te pilló' ||
      decision==='early' && age>.81) break;
  }
  if(decision==='cancel') game.cancel();
  else game.end(at,api.t);
  api.t+=1;
  return {fake,locked};
}
test('Pulso · reconocer amagos y retirar durante la anticipación supera a soltar deprisa o apurar siempre',()=>{
  for(const species of ['lince','buho','toro']) for(const fps of [24,60]) for(let seed=0;seed<12;seed++){
    for(const action of ['react','early','late']) {
      const api=setup(species,seed,seed%3),game=IB.careTrust(api);
      for(let n=0;n<3;n++) {
        const {fake,locked}=stroke(api,game,action,fps);
        if(action==='react' && n>0) assert.ok(fake && locked);
      }
      assert.equal(api.results.length,1);
      const [{points,technique}]=api.results;
      if(action==='react'){
        assert.ok(points>=97);
        assert.equal(technique,'pulso');
      }else {
        assert.ok(points<55);
        assert.equal(technique,undefined);
      }
    }
  }
});
test('Pulso · apoyar sin moverse no puntúa, el rescate solo se usa una vez y cancelar el final conserva el intento',()=>{
  const api=setup('lince',3,1,false,true),game=IB.careTrust(api);
  game.begin([.53,.47],0);
  for(let i=0;i<100;i++) game.frame(.1,api.t+=.1);
  game.end([.53,.47],api.t);
  stroke(api,game,'late');
  stroke(api,game,'late');
  stroke(api,game,'react');
  stroke(api,game,'cancel');
  assert.equal(api.results.length,0);
  stroke(api,game,'react');
  assert.equal(api.results.length,1);
  assert.ok(api.results[0].points>=71 && api.results[0].points<=74);
});
test('Pulso · por toques tiene una solución informada en cada temperamento, sin reloj',()=>{
  const totals=new Set();
  for(let seed=0;seed<48;seed++){
    const api=setup('buho',seed,seed%3,true),game=IB.careTrust(api);
    for(let n=0;n<3;n++){
      for(let m=0;m<5 && api.name!=='Abre las alas';m++)
        press(game,api.name==='Fija la mirada'?'Roce +1':'Masaje +2');
      totals.add(api.reading);
      press(game,'Retirar');
    }
    assert.equal(api.results[0].points,100);
  }
  assert.equal(totals.size,4);
});

const {mapFor,flood}=IB.river;
function explore(map,limit) {
  const paths={};
  function tryDams(start,chosen) {
    const {safe,flowers}=flood(map,new Set(chosen));
    if(safe && (!paths[flowers] || paths[flowers].length>chosen.length)) paths[flowers]=chosen;
    if(chosen.length===limit) return;
    for(let i=start;i<25;i++) if(map[i]==='.') tryDams(i+1,chosen.concat(i));
  }
  tryDams(0,[]);
  return paths;
}
test('La crecida · los 24 planos tienen solución óptima, alternativas parciales y requieren más de un dique',()=>{
  const layouts=new Set();
  for(let level=0;level<3;level++) for(let key=0;key<8;key++) {
    const {map,limit}=mapFor({seed:key<<9,level});
    layouts.add(map.join(''));
    assert.equal(map[12],'H');
    const before=flood(map,new Set());
    assert.equal(before.safe,false);
    assert.equal(before.flowers,0);
    const solutions=explore(map,limit);
    assert.ok(Object.values(solutions).every(p=>p.length>1));
    assert.ok(Object.keys(solutions).length>=3);
    assert.equal(solutions[3].length,limit);
    for(let i=0;i<8;i++){
      const turned=mapFor({seed:(key<<9)+((i>>1)<<5)+i%2,level,bonus:true});
      const transform=j=>{
        let a=j%5,b=j/5|0;
        for(let r=0;r<(i>>1);r++) [a,b]=[b,4-a];
        return (i%2?4-a:a)+5*b;
      };
      assert.equal(turned.limit,limit+1);
      const winner=flood(turned.map,new Set(solutions[3].map(transform)));
      assert.ok(winner.safe && winner.flowers===3);
    }
  }
  assert.equal(layouts.size,24);
});
test('La crecida · cancelar, mover y deshacer no cobran. Se duerme una sola vez al decidirlo',()=>{
  const api=setup('toro',6,1);
  const game=IB.careShelter(api);
  const {map,limit}=mapFor(api.challenge);
  const steps=explore(map,limit)[3];
  const pos=i=>[(i%5+.5)/5,(Math.floor(i/5)+.5)/5];
  const drag=(i,j)=>{game.begin(pos(i));game.move(pos(j));game.end(pos(j));};
  game.begin(pos(steps[0]));game.cancel();game.end(pos(steps[0]));
  assert.equal(api.percent,0);
  drag(steps[0],steps[0]);drag(steps[0],steps[1]);
  press(game,'Deshacer');
  for(const i of steps.slice(1)) drag(i,i);
  assert.equal(api.percent,1);
  assert.equal(api.results.length,0);
  const sleep=game.options().find(([label])=>label==='Dejar dormir')[1];
  sleep();sleep();
  assert.equal(api.results.length,1);
  assert.equal(api.results[0].points,100);
  assert.equal(api.results[0].technique,'ocaso');
  game.destroy();
});
