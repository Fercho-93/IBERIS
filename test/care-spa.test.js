const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const IB={};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-spa'),'utf8'),{IB});

function scene(mode,{species='lince',seed=372,level=1,simple=false,reduced=false,clean=false,bonus=false}={}) {
  const ui={commits:[],meter:0};
  const noop=()=>{};
  let points=[];
  const canvas={remove:()=>ui.removed=true};
  const g=new Proxy({
    canvas,createLinearGradient:()=>({addColorStop:noop}),
    beginPath(){points=[];},
    lineTo(x,y){points.push([x/400,y/400]);},
    stroke(){if(this.lineWidth===13) ui.path=points;},
    fillText(label,x,y){
      if(/^\d · \d$/.test(label)) (ui.echoes??=[]).push(label);
    }
  },{get:(target,key)=>target[key]??noop});
  canvas.getContext=()=>g;
  const api={
    mode,species,simple,reduced,t:0,c:{},pref:{brush:clean,checkup:clean},
    challenge:{seed,level,bonus,variant:seed%6,weather:['brisa','sol','lluvia'][seed%3]},
    anchors:{head:[.5,.4],cheek:[.62,.55],body:[.5,.74]},
    layer:{ownerDocument:{createElement:()=>canvas},append:noop},
    title:x=>ui.title=x,hint:x=>ui.hint=x,phase:x=>ui.phase=x,
    meter:(v,s)=>{ui.meter=v;ui.caption=s;},
    refresh:noop,sound:noop,pulse:noop,
    commit:details=>{ui.commits.push(details);return {ok:true};}
  };
  const game=IB.careSpa(api);
  function click(name) {
    const option=game.options().find(([label])=>label.toLowerCase()===name.toLowerCase());
    assert.ok(option && !option[2],name+' en '+ui.title+' · '+ui.hint);
    option[1]();
  }
  function tap(p) {game.begin(p);game.end(p);}
  function frame() {api.t+=.02;return game.frame(.02,api.t);}
  return {api,game,ui,click,tap,frame};
}

const toolFor={Espiga:'Pinzas',Barro:'Paño',Rocío:'Paño',Nudo:'Peine'};
function finishCoat(config) {
  const {ui,game,click,frame}=scene('lavar',config);
  const materials=[];
  for(const area of ['Pecho','Frente','Mejilla']) {
    click(area);
    while(toolFor[ui.title]) {
      materials.push(ui.title);
      click(toolFor[ui.title]);
      if(config.simple) {
        for(let i=0;i<8 && ui.title.includes(' · ');i++) click(ui.hint.match(/Ahora, (\w+)/)[1]);
      } else {
        frame();
        const path=ui.path;
        game.begin(path[0]);
        for(let i=1;i<path.length;i+=config.every) game.move(path[i]);
        game.end(path.at(-1));
      }
      assert.ok(materials.length<=6);
    }
  }
  assert.equal(ui.meter,1);
  assert.equal(ui.commits.length,1);
  assert.equal(ui.commits[0].technique,'manto');
  assert.equal(ui.commits[0].points,100);
  assert.equal(materials.length,4+config.level);
  assert.equal(new Set(materials).size,3);
  assert.ok(materials.includes(config.clean?'Rocío':'Barro'));
  game.end([.5,.5]);
  game.destroy();
  assert.ok(ui.removed);
  assert.equal(ui.commits.length,1);
  return materials.join(',');
}

test('manto · de cuatro a seis capas, solvibles por gestos y por toques con la misma puntuación',()=>{
  const results=new Set();
  for(const species of ['lince','buho','toro']) for(let seed=1;seed<=12;seed++) {
    const config={species,seed,level:seed%3,clean:seed%2===0,every:seed};
    const result=finishCoat(config);
    assert.equal(result,finishCoat({...config,simple:true,reduced:true}));
    results.add(result);
  }
  assert.ok(results.size>8);
});

test('manto · ni saltar a la salida ni cancelar el gesto completa el trazo',()=>{
  const {game,api,click,ui,frame,tap}=scene('lavar');
  tap(api.anchors.head);
  const name=ui.title;
  click(toolFor[name]==='Pinzas'?'Peine':'Pinzas');
  assert.equal(ui.title,name);
  click(toolFor[name]);
  frame();
  const path=ui.path;
  game.begin(path[0]);
  path.forEach(p=>game.move(p));
  assert.ok(ui.meter>0);
  game.cancel();
  game.end(path.at(-1));
  assert.equal(ui.meter,0);
  game.begin(path[0]);game.end(path.at(-1));
  assert.ok(ui.meter<1/5);
  assert.equal(ui.commits.length,0);
  assert.ok(ui.title.includes(' · '));
  api.simple=true;game.onSimple();
  assert.ok(ui.hint.includes('Ahora,'));
});

function compare(config) {
  const state=scene('curar',config);
  const {frame,game,tap,api,ui,click}=state;
  game.begin(api.anchors.head);game.cancel();game.end(api.anchors.head);
  assert.equal(ui.meter,0);
  if(config.simple) ['Frente','Mejilla','Pecho'].forEach(click);
  else Object.values(api.anchors).forEach(tap);
  assert.equal(ui.phase,'Comparación');
  frame();
  const echoes=ui.echoes;
  assert.equal(echoes.length,3);
  const odd=echoes.findIndex(x=>echoes.indexOf(x)===echoes.lastIndexOf(x));
  assert.ok(odd>=0);
  const which=['Frente','Mejilla','Pecho'][odd];
  if(config.bonus) click(['Frente','Mejilla','Pecho'][(odd+1)%3]);
  click(which);
  const target=echoes[(odd+1)%3].split(' · ').map(Number);
  return {...state,target,which};
}

const shapeOf=hint=>hint.includes('arco')?'Redonda':hint.includes('cimas')?'Doble':'En punta';

test('ecos · la anomalía siempre es única y se afina por toques sin audio ni reloj',()=>{
  const seen=new Set();
  for(const species of ['lince','buho','toro']) for(let seed=1;seed<22;seed++) {
    const {ui,click,which,target,game}=compare({species,seed,bonus:seed%2===0,level:seed%3,clean:seed%2===0,simple:true,reduced:true});
    seen.add(which);
    for(let i=0;i<15 && ui.phase==='Resonancia';i++) {
      const current=ui.hint.match(/\d/g).slice(0,2).map(Number);
      const j=current[0]===target[0]?1:0;
      click((j?'Fuerza ':'Ritmo ')+(current[j]<target[j]?'+':'−'));
    }
    assert.equal(ui.phase,'Timbre');
    click(shapeOf(ui.hint));
    assert.equal(ui.commits.length,1);
    assert.equal(ui.commits[0].points,100);
    assert.equal(ui.commits[0].technique,'alivio');
    assert.equal(game.options().length,0);
  }
  assert.equal(seen.size,3);
});

test('ecos · al perder el dedo se restaura el mando y al soltar se aplica su último valor',()=>{
  const {game,api,ui,target,click}=compare({level:2});
  const pos=i=>[(122+238*(target[i]-1)/6)/400,(320+49*i)/400];
  const before=ui.meter;
  game.begin(pos(0));assert.ok(ui.meter>before);
  game.cancel();assert.equal(ui.meter,before);
  for(const i of [0,1]) {
    game.begin([.53,pos(i)[1]]);game.move([.72,pos(i)[1]]);game.end(pos(i));
  }
  assert.equal(ui.phase,'Timbre');
  assert.equal(ui.commits.length,0);
  api.simple=true;game.onSimple();
  const shape=shapeOf(ui.hint);
  const stale=game.options().find(([name])=>name===shape)[1];
  click(shape==='Doble'?'Redonda':'Doble');
  assert.equal(ui.commits.length,0);
  click(shape);stale();
  assert.equal(ui.commits.length,1);
  assert.equal(ui.commits[0].points,90);
});

test('la sesión de fotos permite anticipar la primera herramienta del manto',()=>{
  const {ui,click}=scene('lavar',{bonus:true});
  click('Mejilla');
  assert.match(ui.hint,new RegExp(toolFor[ui.title],'i'));
});
