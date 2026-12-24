const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function node() {
  const ctx = new Proxy({}, {get:(target,key)=>target[key] || (()=>{})});
  return {style:{}, dataset:{}, classList:{toggle(){}}, append(){}, remove(){},
    querySelector:node, querySelectorAll:()=>[node(),node(),node()], getContext:()=>ctx};
}
const IB={scene:id=>id};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-hunt'),'utf8'),{
  IB,document:{createElement:node}, Image:class {}
});

function game(species,challenge={},overrides={}) {
  const results=[];
  const api={
    c:{nombre:'Senda'},species,simple:true,reduced:false,anchors:{head:[.5,.4]},
    challenge:{seed:71,level:0,variant:0,weather:'brisa',...challenge},
    layer:node(),animal:node(),sound(){},pulse(){},refresh(){},
    title(){},phase(text){this.step=text;},hint(text){this.message=text;},
    meter(r,text){assert.ok(r>=0 && r<=1); this.info=text; this.percent=Math.round(r*100);},
    commit(details){results.push(details);return {ok:true};},
    ...overrides
  };
  const hunt=IB.careHunt(api);
  function press(name){
    const button=hunt.options().find(([label])=>name===label);
    assert.ok(button,name+' en '+api.step);
    button[1]();
  }
  function direct(){
    for(let i=0;i<30;i++) {
      const both=api.info.includes('izq.') && api.info.includes('der.');
      const right=api.info.endsWith('der.');
      if (species==='lince' && !both) press('Esperar');
      else {
        const second=species==='buho' ? both : right;
        hunt.options()[second ? 1:0][1]();
        assert.equal(hunt.options().at(-1)[0],'Foto');
        return;
      }
    }
    assert.fail('Sin oportunidad de amago');
  }
  return {api,hunt,results,press,direct};
}

test('el encuadre y los tres comportamientos se pueden dominar sin reflejos',()=>{
  for (const species of ['lince','buho','toro']) {
    for(let variant=0;variant<6;variant++) {
      for (const weather of ['lluvia','sol','brisa']) {
        const f=game(species,{seed:4813+variant,weather,variant,level:variant%3});
        for (let n=0;n<3;n++){
          f.direct();
          for(let step=0;step<40 && f.api.percent<95;step++) {
            f.press('Avanzar');
            if (f.api.info.includes('Mueve')) f.press('Mover');
          }
          assert.ok(f.api.percent>=95, [species,variant,weather,n,f.api.info].join(' '));
          f.press('Foto');
          assert.equal(f.results.length,0);
          f.press(n===2?'Revelar serie':'Guardar foto');
        }
        assert.equal(f.results.length,1);
        assert.equal(f.results[0].technique,'duo');
        assert.ok(f.results[0].points>=95 && f.results[0].points<=100);
      }
    }
  }
});

test('la repetición descarta una toma y revelar no puede duplicar el cuidado',()=>{
  const f=game('toro',{},{simple:false,reduced:true});
  f.direct();
  f.press('Foto');
  f.press('Repetir');
  for(let n=0;n<3;n++) {
    f.direct();
    f.press('Foto');
    assert.ok(!f.hunt.options().some(([name])=>name==='Repetir'));
    if(n<2) f.press('Guardar foto');
  }
  const reveal=f.hunt.options()[0][1];
  reveal();reveal();
  assert.equal(f.results.length,1);
  assert.ok(f.results[0].points<85);
  assert.equal(f.results[0].technique,undefined);
  assert.equal(f.hunt.options().length,0);
});

test('un gesto cancelado no consume película y el modo por toques detiene el vuelo',()=>{
  const f=game('buho',{},{simple:false});
  f.direct();
  f.hunt.begin([.8,.36]);
  f.hunt.move([.4,.74]);
  f.hunt.cancel();
  f.hunt.end([.4,.74]);
  assert.ok(f.hunt.options().some(([label])=>label==='Foto'));
  const early=f.api.info;
  for(let i=0;i<26;i++) f.hunt.frame(.05);
  assert.notEqual(f.api.info,early);
  f.api.simple=true;
  f.hunt.onSimple();
  const frozen=f.api.info;
  for(let i=0;i<100;i++) f.hunt.frame(.05);
  assert.equal(f.api.info,frozen);
  f.hunt.begin([.32,.81]);
  f.hunt.end([.32,.81]);
  assert.ok(f.hunt.options().some(([label])=>label==='Foto'));
  f.api.simple=false;
  f.hunt.onSimple();
  f.hunt.begin([.45,.76]);
  f.hunt.end([.42,.77]);
  assert.ok(f.hunt.options().some(([label])=>label==='Guardar foto'));
  f.hunt.destroy();
  assert.equal(f.results.length,0);
});

test('el toro no posa al ofrecer el cuerno de salida y se puede corregir con un toque',()=>{
  const f=game('toro',{},{simple:false});
  const tap=x=>{
    f.hunt.begin([x,.65]);
    f.hunt.end([x,.65]);
  };
  tap(f.api.info.endsWith('der.') ? .25 : .75);
  assert.equal(f.api.step,'Toma 1/3');
  tap(f.api.info.endsWith('der.') ? .75 : .25);
  assert.equal(f.api.step,'Inclinación');
  f.api.reduced=true;
  f.hunt.frame(.05);
  f.press('Avanzar');
  const score=f.api.percent;
  for(let n=0;n<60;n++) f.hunt.frame(.05);
  assert.equal(f.api.percent,score);
  assert.equal(f.results.length,0);
});

test('tras la merienda se dispone de dos tomas de repuesto para la serie',()=>{
  const f=game('lince',{bonus:true});
  for(let n=0;n<3;n++) {
    f.direct();
    f.press('Foto');
    if(n<2) f.press('Repetir');
    else assert.ok(!f.hunt.options().some(([name])=>name==='Repetir'));
  }
  assert.equal(f.results.length,0);
});
