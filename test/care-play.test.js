const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../js/care-play'), 'utf8');

function game(species, custom={}) {
  const elements=[], commits=[], notes=[];
  function element() {
    return {style:{setProperty(){}}, append(){}, classList:{add(){},remove(){}}};
  }
  const IB={};
  vm.runInNewContext(source,{IB,document:{createElement:element},careArt:key=>key});
  const api={
    species, c:{cuaderno:[]}, t:0, simple:false, reduced:false, dusk:false,
    anchors:{mouth:[.5,.54]}, layer:{append(el){elements.push(el);}},
    sound(kind,hz){if(kind==='tap')notes.push(hz);},
    title(){},phase(text){this.step=text;},hint(text){this.message=text;},
    meter(){},refresh(){},pulse(){},
    commit(details){commits.push(details.technique||'free');return {ok:true};},
    ...custom
  };
  const play=IB.carePlay(api);
  function time(dt, rate=60) {
    const n=Math.max(1,Math.round(dt*rate));
    let pose;
    for(let i=0;i<n;++i) {
      api.t+=dt/n;
      pose=play.frame(dt/n,api.t);
      for(const value of Object.values(pose)) assert.ok(Number.isFinite(value));
    }
    return pose;
  }
  const send=(kind,x,y)=>play[kind]([x,y],api.t);
  function press(label){
    const button=play.options().find(([name])=>name.includes(label));
    assert.ok(button && !button[2],label);
    button[1]();
  }
  return {api,play,commits,notes,time,press,
    at:name=>elements.find(el=>el.className.split(' ')[0]==='duet-'+name),
    start:(...xy)=>send('begin',...xy),move:(...xy)=>send('move',...xy),
    end:(...xy)=>send('end',...xy),key:n=>send('end',.2+.3*n,.82)};
}

test('la hoja fuera de alcance y una finta cancelada no dan cuidado',()=>{
  const f=game('lince');
  f.start(.18,.81); f.end(.08,.14); f.time(2);
  f.start(.18,.81); f.move(.5,.74);
  assert.equal(f.time(.52).stalk,1);
  f.play.cancel(); f.end(.25,.68); f.time(2);
  assert.equal(f.commits.length,0);
  f.start(.18,.81); f.end(.74,.67);
  f.time(.6);
  assert.equal(f.commits.length,0);
  f.time(1);
  assert.deepEqual(f.commits,['free']);
});

test('la técnica del lince exige detenerse antes de revertir y el ocaso pide altura',()=>{
  for(const fps of [20,30,60]){
    for (const [dusk,x,y,skill] of [[false,.23,.7,true],[false,.73,.7,false],[true,.52,.33,true],[true,.24,.71,false]]){
      const f=game('lince',{dusk,c:{cuaderno:['duo']}});
      f.start(dusk?.82:.18,.81); f.move(.49,.74); f.time(.48,fps);
      f.end(x,y); f.time(2,fps);
      assert.deepEqual(f.commits,[skill?'duo':'free']);
    }
  }
});

test('el corcho cruza en función del ángulo y conserva la trayectoria a distintas frecuencias',()=>{
  const landings=[];
  for(const fps of [20,30,60]){
    const f=game('toro');
    f.start(.16,.81); f.time(.23,fps); f.end(.35,.52);
    f.time(.4,fps);
    const landing=parseFloat(f.at('target').style.left)/100;
    assert.ok(landing>.6 && landing<.9);
    landings.push(landing);
    f.start(landing,.8); f.end(landing,.8);
    assert.equal(f.commits.length,0);
    f.time(2,fps);
    assert.deepEqual(f.commits,['duo']);
    f.start(landing,.84); f.end(.67,.46); f.time(.46,fps);
    assert.ok(parseFloat(f.at('target').style.left)<40);
    f.time(2,fps);
    assert.deepEqual(f.commits,['duo','free']);
  }
  assert.ok(Math.max(...landings)-Math.min(...landings)<1e-6);
});

test('una devolución sin recepción da cuidado, un agarre cancelado no acredita dominio',()=>{
  const f=game('toro');
  f.start(.16,.81); f.end(.25,.85); f.time(2);
  assert.equal(f.commits.length,0);
  f.start(.16,.81); f.end(.32,.54); f.time(.42);
  f.start(.78,.85); f.play.cancel(); f.end(.78,.85);
  f.time(3);
  assert.deepEqual(f.commits,['free']);
});

test('el contracanto conserva la melodía y distingue el ritmo relativo del tempo absoluto',()=>{
  const f=game('buho');
  f.key(0); f.time(.34); f.key(2); f.time(2.4);
  assert.deepEqual(f.notes,[330,494,330,494,415]);
  assert.deepEqual(f.commits,['free']);
  f.press('Oír'); f.time(2.6);
  assert.equal(f.commits.length,1);
  for (const [a,b] of [[.72,.24],[.51,1.02]]) {
    f.key(0); f.time(a); f.key(2); f.time(b); f.key(1); f.time(3.2);
  }
  assert.deepEqual(f.commits,['free','free','duo']);
});

test('las tres técnicas admiten decisiones por toques sin reloj',()=>{
  const f=game('lince',{simple:true});
  f.press('Frenar'); f.time(9); f.press('Invertir'); f.time(2);
  assert.deepEqual(f.commits,['duo']);
  const b=game('toro',{simple:true,dusk:true});
  b.press('Derecha'); b.time(10);
  assert.equal(b.commits.length,0);
  b.press('Derecha');
  assert.deepEqual(b.commits,['duo']);
  const o=game('buho',{simple:true,c:{cuaderno:['duo']}});
  o.time(4);
  assert.equal(o.commits.length,0);
  o.press('Grave'); o.time(6); o.press('Aguda'); o.time(12); o.press('Media'); o.time(4);
  assert.deepEqual(o.commits,['duo']);
});

test('las visitas y la ruta del último encargo varían la apertura sin ocultar el primer aprendizaje',()=>{
  for (const id of ['lince','buho','toro']) for (const dusk of [false,true]) {
    const scenes=new Set();
    let previous;
    for(let i=0;i<12;i++){
      const c={cuaderno:['duo'], apertura:(i+1)%12, encargos:{ultimo:i%2}};
      const timing=[];
      const f=game(id,{c,dusk,sound(kind,hz){timing.push([hz,Math.round(this.t*10)]);}});
      f.time(3.2);
      const opening=JSON.stringify([f.api.message, timing, f.at('leaf')?.style.left]);
      assert.notEqual(opening,previous,id+' '+i);
      previous=opening;
      scenes.add(opening);
    }
    assert.ok(scenes.size>=3,id+' '+dusk+' '+scenes.size);
  }
});
