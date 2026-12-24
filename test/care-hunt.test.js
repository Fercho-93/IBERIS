const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function node() {
  const ctx = new Proxy({}, {get:(target,key)=>target[key] || (()=>{})});
  return {style:{}, dataset:{}, classList:{toggle(){},add(){}}, append(){}, remove(){},
    querySelector:node, querySelectorAll:()=>[node(),node(),node()], getContext:()=>ctx};
}
let root;
const IB={scene:id=>id};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-hunt'),'utf8'),{
  IB,document:{createElement:()=>root}, Image:class {}, Path2D:class {}
});

function game(species,challenge={},overrides={}) {
  const results=[];
  const api={
    c:{nombre:'Senda'},species,simple:true,reduced:false,anchors:{head:[.5,.4]},
    challenge:{seed:71,level:0,variant:0,weather:'brisa',...challenge},
    layer:node(),animal:node(),sound(){},pulse(){},refresh(){},
    title(value){this.name=value;},phase(text){this.step=text;},hint(text){this.message=text;},
    meter(r,text){assert.ok(r>=0 && r<=1); this.info=text; this.percent=Math.round(r*100);},
    commit(details){results.push(details);return {ok:true};},
    ...overrides
  };
  const info=node();
  root=node();
  root.querySelector=sel=>sel==='.hunt-info'?info:node();
  const hunt=IB.careHunt(api);
  function press(name){
    const button=hunt.options().find(([label])=>name===label);
    assert.ok(button && !button[2],name+' en '+api.step+' '+api.message);
    button[1]();
  }

  const status=()=>info.textContent.split(' ')[0];
  const options=()=>hunt.options().map(([name])=>name);
  function waitUntil(posture){
    for(let i=0;i<12 && status()!==posture;i++) press('Esperar');
    assert.equal(status(),posture);
  }
  function focus(){
    for(let n=0;n<8;n++){
      const target=api.message.match(/Zorro (\d) · Visor (\d)/);
      if(target && target[1]===target[2]) return;
      press('Visor');
    }
    assert.fail('Sin encuadre '+api.message);
  }
  return {api,hunt,results,press,waitUntil,focus,options,status};
}
const skills={lince:['Olfatea','Acechar'],buho:['Vigila','Ulular'],toro:['Camina','Escarbar']};

test('retrato y salto perfectos en 162 escenarios, por toques y sin tiempo límite',()=>{
  for(const [species,[posture,action]] of Object.entries(skills)) {
    for(let variant=0;variant<6;variant++) for(const weather of ['lluvia','sol','brisa']) for(let level=0;level<3;level++){
      const f=game(species,{seed:4813+variant*257,weather,variant,level});
      f.waitUntil('Olfatea');
      f.press('Acercar');f.press('Acercar');
      f.waitUntil('Vigila');
      f.focus();
      f.press('Foto');
      assert.equal(f.api.name,'Retrato · 100');
      f.press('Seguir');
      // Bajar la alerta antes de intervenir, incluso con suelo seco.
      for(let i=0;i<32 && f.api.percent>20;i++) f.press('Esperar');
      f.waitUntil(posture);
      f.press(action);
      assert.equal(f.status(),'Salta');
      f.press('Esperar');f.press('Esperar');
      f.focus();
      f.press('Foto');
      assert.equal(f.api.name,'Salto · 100');
      assert.equal(f.results.length,0);
      const reveal=f.hunt.options().find(([label])=>label==='Revelar')[1];
      reveal();reveal();
      assert.equal(f.results.length,1);
      assert.equal(f.results[0].technique,'duo');
      assert.equal(f.results[0].points,100);
      assert.equal(f.options().length,0);
    }
  }
});

test('agotando el carrete sin intervenir se pierde el salto, incluso con la foto de reserva',()=>{
  for(const bonus of [false,true]) {
    const f=game('toro',{bonus});
    for(let n=0;n<(bonus?4:3);n++){
      if(n) f.press('Seguir');
      f.waitUntil('Vigila');
      f.focus();
      f.press('Foto');
      assert.ok(f.api.percent<85);
      if(n) assert.equal(f.api.info,'Descartada');
      assert.equal(f.results.length,0);
    }
    assert.deepEqual([...f.options()],['Revelar']);
    f.press('Revelar');
    assert.ok(f.results[0].points<=34);
    assert.equal(f.results[0].technique,undefined);
    assert.match(f.results[0].tip,/Salto 0/);
  }
});

test('avanzar a la vista dispara una huida. Se conserva la película y se recupera distancia',()=>{
  const f=game('buho',{weather:'sol'});
  f.waitUntil('Vigila');
  f.press('Acercar');
  f.press('Acercar');
  assert.equal(f.status(),'Huye');
  assert.match(f.api.message,/espantado/);
  f.waitUntil('Olfatea');
  assert.equal(f.api.step,'3 disparos');
  f.press('Ulular');
  assert.equal(f.status(),'Vigila');
  f.press('Ulular');
  assert.equal(f.status(),'Salta');
  f.press('Esperar');f.press('Esperar');f.focus();f.press('Foto');
  f.press('Seguir');
  f.waitUntil('Vigila');f.focus();f.press('Foto');f.press('Revelar');
  assert.match(f.results[0].tip,/−5/);
});

test('en tiempo real, mantener frena el salto, cancelar devuelve el visor y soltar dispara una sola vez',()=>{
  const f=game('lince',{},{simple:false});
  f.press('Acechar');
  f.hunt.begin([.9,.45]);
  for(let i=0;i<32;i++)f.hunt.frame(.1);
  assert.equal(f.status(),'Salta');
  f.hunt.cancel();
  f.hunt.end([.9,.45]);
  assert.equal(f.api.step,'3 disparos');
  f.api.reduced=true;
  f.hunt.frame(.1);
  for(let i=0;i<56;i++)f.hunt.frame(.1);
  assert.equal(f.status(),'Salta');
  assert.match(f.api.message,/Visor 4/);
  f.hunt.begin([.5,.87]);f.hunt.end([.5,.87]);
  assert.equal(f.api.step,'3 disparos');
  f.api.reduced=false;
  f.hunt.onSimple();
  f.hunt.begin([.45,.87]);f.hunt.end([.45,.87]);f.hunt.end([.45,.87]);
  assert.equal(f.api.step,'2 disparos');
  f.hunt.destroy();
  assert.equal(f.results.length,0);
});

test('la táctica de cada compañero cambia el acercamiento, el tiempo en el aire o el ruido',()=>{
  const leap=(species)=>{
    const f=game(species);
    const [posture,move]=skills[species];
    f.waitUntil(posture);
    f.press(move);
    assert.ok(f.hunt.options().find(([name])=>name===move)[2]);
    f.press('Esperar');f.press('Esperar');f.focus();f.press('Foto');
    const score=f.api.percent;
    f.press('Seguir');
    return [score,f.api.percent];
  };
  const [lynx]=leap('lince'), [owl,call]=leap('buho'), [bull,dust]=leap('toro');
  assert.ok(lynx>owl);
  assert.equal(owl,bull);
  assert.ok(call>dust);
  const a=game('lince'), b=game('buho');
  for(const [f,species] of [[a,'lince'],[b,'buho']]){
    const [posture,action]=skills[species];
    f.waitUntil(posture);
    f.press(action);
    f.api.simple=false;
    f.hunt.onSimple();
    for(let i=0;i<26;i++)f.hunt.frame(.1);
  }
  assert.notEqual(a.status(),'Salta');
  assert.equal(b.status(),'Salta');
});
