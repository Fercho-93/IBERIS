const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const IB={};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-spa'),'utf8'),{IB});

function scene(mode,{species='lince',seed=372,level=1,simple=false,reduced=false,clean=false,bonus=false}={}) {
  const ui={commits:[],meter:0};
  const noop=()=>{};
  const canvas={remove:()=>ui.removed=true};
  const g=new Proxy({
    canvas,createLinearGradient:()=>({addColorStop:noop}),
    fillText(label,x,y){
      if(/^[-+]\d$/.test(label)) ui.echoes.push(Number(label));
      if(/^(Tierra|Polen)/.test(label)) ui.report=label;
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
    const option=game.options().find(([label])=>label.startsWith(name));
    assert.ok(option && !option[2],name+' en '+ui.title+' · '+ui.hint);
    option[1]();
  }
  function tap(p) {game.begin(p);game.end(p);}
  function frame() {
    ui.echoes=[];
    ui.report='';
    api.t+=.02;
    return game.frame(.02,api.t);
  }
  return {api,game,ui,click,tap,frame};
}

const zones=['Frente','Mejilla','Pecho'];
const body=[[.5,.38],[.64,.58],[.5,.75]];
function groom(config,policy='wet'){
  const {ui,api,click,tap,frame,game}=scene('lavar',config);
  for(const [i,name] of zones.entries()) {
    const [x,y]=body[i];
    if(api.simple) click(name);
    else tap(body[i]);
    for(let n=0;n<18;n++) {
      frame();
      if(!ui.report) break;
      const [soil,wet,mat]=ui.report.match(/\d/g).map(Number);
      let tool=wet?'Paño':mat?'Peine':'Paño';
      if(policy==='wet' && !wet && soil>2) tool='Bruma';
      if(policy==='pull' && n===0 && !i) tool=wet>1?'Peine':'Bruma';
      if(policy==='pull' && n===1 && !i && wet>1) tool='Peine';
      click(tool);
      if(!api.simple) {
        if(tool==='Bruma') tap(body[i]);
        else {
          game.begin([x,y-.068]);
          // El móvil puede entregar el último tramo únicamente al soltar.
          if(config.fine) for(let j=0;j<20;j++) {
            game.move([x,y-.068+j*.007]);
            if(j===10) frame();
          }
          game.end([x,y+.072]);
        }
      }
    }
  }
  assert.equal(ui.commits.length,1,JSON.stringify(config));
  game.begin(body[0]);game.end(body[0]);frame();
  assert.equal(ui.commits.length,1);
  game.destroy();
  assert.equal(ui.removed,true);
  return ui.commits[0];
}

test('manto · la humedad controlada y las pasadas en seco son rutas completas sin reloj',()=>{
  let savings=0;
  for(const species of ['lince','buho','toro']) for(let seed=1;seed<=18;seed++){
    const config={species,seed,level:seed%3,bonus:seed%4===0,clean:seed%5===0};
    const wet=groom({...config,simple:true,reduced:true});
    const dry=groom(config,'dry');
    const fine=groom({...config,fine:true});
    assert.equal(wet.points,100);
    assert.equal(fine.points,wet.points);
    assert.equal(wet.technique,'manto');
    assert.equal(dry.technique,'manto');
    if(dry.points<wet.points) savings++;
  }
  assert.ok(savings>0);
});

test('manto · empapar y tirar penaliza pero se puede recuperar el acabado',()=>{
  for(const seed of [5,18,19]){
    const config={seed,simple:true};
    const normal=groom(config);
    const rough=groom(config,'pull');
    assert.ok(rough.points<normal.points);
    assert.match(rough.tip,/tirones/);
    const initial=groom({...config,bonus:true});
    assert.ok(parseInt(initial.tip)<parseInt(normal.tip));
  }
});

test('manto · ni agitar el paño en vacío ni cancelar soluciona una zona',()=>{
  const {ui,game,tap,frame,click,api}=scene('lavar');
  const at=body[2];
  tap(at);frame();
  const report=ui.report;
  game.begin([0,0]);game.move(at);game.end(at);
  click('Paño');
  game.begin(at);game.move([.5,.88]);frame();game.cancel();
  game.end([.5,.88]);frame();
  assert.equal(ui.report,report);
  assert.equal(ui.commits.length,0);
  api.simple=true;game.onSimple();
  for(let i=0;i<12 && game.options().some(([s])=>s==='Paño');i++)click('Paño');
  assert.equal(ui.commits.length,0);
});

function compare(config,wrong=false) {
  const state=scene('curar',config);
  const {frame,game,tap,api,ui,click}=state;
  game.begin(api.anchors.head);game.cancel();game.end(api.anchors.head);
  assert.equal(ui.meter,0);
  if(config.simple) zones.forEach(click);
  else Object.values(api.anchors).forEach(tap);
  frame();
  assert.equal(ui.echoes.length,9);
  const echo=ui.echoes;
  const candidates=[0,1,2].filter(k=>[0,1,2].every(j=>
    echo[j]+echo[3+j]+echo[6+j]===2*echo[k*3+j]));
  assert.equal(candidates.length,1);
  const [odd]=candidates;
  if(wrong) click(zones[(odd+1)%3]);
  click(zones[odd]);
  assert.equal(ui.phase,'Resonancia');
  return {...state,odd};
}

function tune(config,wrong=false) {
  const {ui,frame,click,game,odd}=compare(config,wrong);
  const [a,b]=ui.caption.match(/[+-]?\d+/g).map(Number);
  const delta=[(a+b)/2*(ui.hint.includes('A baja')?1:-1),(b-a)/2];
  for(let j=0;j<2;j++) {
    if(config.simple) {
      for(let i=0;i<Math.abs(delta[j]);i++) click((j?'B ':'A ')+(delta[j]>0?'+':'−'));
    }else{
      const r=2+config.level, y=(320+49*j)/400;
      game.begin([.59,y]);
      game.end([(114+(r+delta[j])*245/(2*r))/400,y]);
    }
    frame();
  }
  assert.equal(ui.commits.length,1);
  assert.equal(game.options().length,0);
  return {...ui.commits[0],odd};
}
test('contrafase · inversión única y dos mandos acoplados resolubles por gestos o sin arrastrar',()=>{
  const seen=new Set();
  for(const species of ['lince','buho','toro']) for(let seed=1;seed<=24;seed++){
    const config={species,seed,level:seed%3,clean:seed%2===0};
    const result=tune(config);
    seen.add(result.odd);
    assert.equal(result.points,100);
    assert.equal(result.technique,'alivio');
    assert.deepEqual(tune({...config,simple:true,reduced:true}),result);
  }
  assert.equal(seen.size,3);
});

test('contrafase · las caricias compensan una inversión errónea y cancelar restaura el resonador',()=>{
  const normal=tune({level:2},true);
  const calm=tune({level:2,bonus:true},true);
  assert.ok(normal.points<calm.points);
  assert.equal(calm.points,100);
  const {game,ui}=compare({level:1});
  const old=ui.caption;
  game.begin([.28,.8]);
  game.move([.79,.8]);
  assert.notEqual(ui.caption,old);
  game.cancel();
  game.end([.82,.8]);
  assert.equal(ui.caption,old);
  assert.equal(ui.commits.length,0);
});

test('contrafase · mantener una señal anticipa la inversión y apartar el dedo la revierte gratis',()=>{
  const {ui,game,frame,click}=scene('curar');
  zones.forEach(click);
  frame();
  const old=ui.echoes;
  game.begin([.5,.61]);frame();
  assert.deepEqual(ui.echoes,old.map((v,i)=>i<3?-v:v));
  game.move([.5,.22]);
  game.end([.5,.22]);frame();
  assert.deepEqual(ui.echoes,old);
  assert.equal(ui.phase,'Polaridad');
  assert.equal(ui.commits.length,0);
});
