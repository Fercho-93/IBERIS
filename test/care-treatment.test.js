const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function scene(mode='lavar', options={}) {
  const IB={};
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-treatment'),'utf8'),{IB});
  const noop=()=>{};
  const canvas = () => {
    const element = { style:{}, remove:noop };
    const gradient = () => ({addColorStop:noop});
    const ctx = new Proxy({canvas:element,createLinearGradient:gradient,createRadialGradient:gradient},
      {get(target,key){return target[key] ?? noop;}});
    element.getContext=()=>ctx;
    return element;
  };
  const ui={ meter:0, commits:[], anchors:{ head:[.5,.42], body:[.5,.72] } };
  const api={
    c:{nec:{salud:options.health??40}, ultimaAventura:options.last},
    mode, species:options.species||'lince', pref:{brush:options.brush},
    simple:options.simple, reduced:options.reduced, anchors:ui.anchors,
    layer:{ownerDocument:{createElement:canvas},append:noop}, t:0,
    title:x=>ui.title=x, hint:x=>ui.hint=x, phase:x=>ui.phase=x, meter:x=>ui.meter=x,
    refresh:noop, pulse:noop, sound:noop,
    commit:details=>{ ui.commits.push(details); return {ok:true}; }
  };
  const game=IB.careTreatment(api);
  function stroke(x,y,dy,steps=1,cancel=false) {
    game.begin([x,y],0);
    for(let i=1;i<steps;i++) game.move([x,y+dy*i/steps],i/steps);
    if(cancel) game.cancel(); else game.end([x,y+dy],1);
  }
  return {game,ui,stroke};
}

test('la suciedad desaparece sólo bajo el cepillo, a cualquier frecuencia de muestreo',()=>{
  const results=[1,4,50,180].map(steps=>{
    const {ui,stroke}=scene();
    stroke(.84,.5,.3,steps);
    assert.equal(ui.meter,0);
    stroke(.43,.48,-.085,steps);
    const partial=ui.meter;
    assert.ok(partial>0 && partial<.25);
    stroke(.43,.48,-.16,steps);
    assert.equal(ui.meter,.25);
    assert.equal(ui.phase,'Enjabonar');
    return partial;
  });
  assert.ok(results.every(x=>x===results[0]));
});

test('la pasada cancelada restaura cada área y el aclarado sigue la dirección del manto',()=>{
  const {game,ui,stroke}=scene();
  stroke(.43,.50,-.22);
  stroke(.56,.82,-.26,20,true);
  assert.equal(ui.meter,.25);
  stroke(.56,.82,-.26);
  assert.equal(ui.phase,'Aclarar');
  stroke(.43,.50,-.22);
  assert.equal(ui.meter,.5);
  stroke(.43,.27,.25);
  stroke(.56,.56,.27,20,true);
  assert.equal(ui.meter,.75);
  assert.equal(ui.commits.length,0);
  stroke(.56,.56,.27);
  assert.equal(ui.meter,1);
  assert.equal(ui.commits[0].technique,'manto');
  game.destroy();
});

test('el cepillado se adapta a la postura y una pulsación sin recorrido no cuenta',()=>{
  const {game,ui,stroke}=scene('lavar',{brush:true,last:'jugar'});
  ui.anchors.head=[.61,.37];
  stroke(.68,.35,0);
  assert.equal(ui.meter,0);
  stroke(.68,.20,.27);
  assert.equal(ui.meter,.5);
  stroke(.44,.55,.3);
  assert.equal(ui.commits.length,1);
  assert.ok(game.frame(.02,1.5).joy>0);
});

test('la exploración, la estabilización y la confirmación son tres momentos distintos',()=>{
  const {game,ui}=scene('curar');
  const {head,body}=ui.anchors;
  game.begin(head,0);
  game.end(head,.1);
  assert.equal(ui.meter,0);
  game.begin(body,.3);
  game.end(body,.4);
  const detected=ui.meter;
  assert.ok(detected>0);
  game.begin(body,.5);
  game.frame(.1,2);
  assert.equal(ui.meter,1);
  assert.equal(ui.commits.length,0);
  game.cancel();
  assert.equal(ui.meter,detected);
  game.begin(body,3);
  game.move(body,3.3);
  game.end(body,3.4);
  assert.ok(ui.meter>detected);
  game.begin(body,4);
  game.end(body,5);
  assert.equal(ui.commits[0].technique,'alivio');
  assert.equal(ui.commits[0].check,false);
  assert.ok(game.frame(.02,5.1).healed);
});

test('la revisión preventiva cambia la zona y no presenta malestar',()=>{
  const {game,ui}=scene('curar',{health:60,last:'combatir',reduced:true});
  assert.equal(ui.title,'Revisión de campo');
  const pose=game.frame(.01,.4);
  assert.equal(pose.healed,true);
  assert.equal(pose.shiver,0);
  game.begin(ui.anchors.head,0);
  game.end(ui.anchors.head,.1);
  assert.ok(ui.meter>0);
  game.begin(ui.anchors.head,.2);
  game.end(ui.anchors.head,2);
  assert.equal(ui.commits[0].check,true);
});

test('moverse sin parar entre fotogramas no equivale a mantener la mano quieta',()=>{
  const {game,ui}=scene('curar');
  const [x,y]=ui.anchors.body;
  game.begin([x,y],0);
  game.end([x,y],0);
  const detected=ui.meter;
  game.begin([x,y],0);
  for(let i=0;i<60;i++) {
    game.move([x-.05,y],i/30);
    game.move([x+.05,y],i/30);
    game.frame(1/30,(i+1)/30);
  }
  game.end([x,y],2);
  assert.equal(ui.meter,detected);
  assert.equal(ui.commits.length,0);
});

test('con toques y teclado se descubren ambas técnicas sin esperar el reloj',()=>{
  for (const species of ['lince','buho','toro']) {
    for (const [mode,brush,count] of [['lavar',true,2],['lavar',false,4],['curar',false,2]]) {
      const {game,ui}=scene(mode,{brush,species,simple:true,reduced:true});
      for (let n=0;n<count;n++) {
        const choices=game.options();
        const i=mode==='curar' && n===0 && species!=='buho'?1:0;
        choices[i][1]();
      }
      assert.equal(ui.commits.length,1);
      assert.equal(ui.commits[0].technique,mode==='curar'?'alivio':'manto');
    }
  }
});
