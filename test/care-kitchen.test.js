const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const IB={};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/care-kitchen'),'utf8'),{IB});

function kitchen({species='lince',seed=22,level=0,variant=0,weather='brisa',half=false,bonus=false,simple=true}={}){
  const noop=()=>{},ui={},commits=[];
  const el=()=>{
    const props={},children=new Map();
    return {getAttribute:k=>props[k],setAttribute:(k,v)=>{props[k]=v;},style:{},
      classList:{add:noop,toggle:noop,remove:noop},
      querySelector(k){
        if(!children.has(k)) children.set(k,el());
        return children.get(k);
      },querySelectorAll:()=>[el(),el()]};
  };
  const layer=el(),tracks=[el(),el(),el()];
  layer.querySelector('.ck-strip').children=tracks;
  const api={
    challenge:{seed,level,variant,weather,bonus},species,pref:{half,halfKnown:false},
    simple,reduced:false,t:0,field:el(),layer,anchors:{mouth:[.5,.48]},
    sound:noop,pulse:noop,refresh:noop,
    title:x=>ui.title=x,hint:x=>ui.hint=x,phase:x=>ui.phase=x,meter:(_,x)=>ui.meter=x,
    commit:details=>{commits.push(details);return {ok:true};}
  };
  const game=IB.careKitchen(api);
  function click(label){
    const option=game.options().find(([name])=>name===label);
    assert.ok(option&&!option[2],label+' · '+ui.hint);
    option[1]();
  }
  const read=()=>tracks.map(f=>Number(f.querySelector('b').textContent));
  const frame=(dt=.016)=>game.frame(dt,api.t+=dt);
  function dose(stone,hot){
    for(let i=0;i<stone;i++) click('Piedra');
    for(let i=0;i<hot;i++) click('Brasa');
  }
  function both(stone,hot){
    dose(stone,hot);
    click('Voltear');
    dose(stone,hot);
    click('Catar');
  }
  return {api,game,ui,commits,read,frame,click,dose,both};
}

test('hay un tueste perfecto sin reloj para cada paladar, clima y nivel, con o sin la ayuda de descanso',()=>{
  const serves=[[3,1],[3,2],[1,2],[2,3],[0,4],[1,5]];
  const profiles=new Set();
  for(const species of ['lince','buho','toro']) for(let variant=0;variant<6;variant++)
    for(let level=0;level<3;level++) for(const weather of ['brisa','sol','lluvia']){
      const seed=42+variant,bonus=level===1,half=variant%2===0;
      const k=kitchen({species,variant,level,weather,seed,bonus,half});
      assert.equal(k.ui.meter==='Sin catar',!bonus);
      profiles.add(k.ui.title);
      const [m,f]=serves[(variant+{lince:0,buho:2,toro:4}[species])%6];
      k.dose(m+(level===2?1:0),f);
      k.click('Voltear');
      k.dose(m,f+(level&&seed%2?1:0));
      k.click('Catar');
      assert.match(k.ui.meter,/3\/3/);
      assert.equal(k.commits.length,0);
      if(half) k.click('Partir');
      const offer=k.game.options().at(-1)[1];
      offer();offer();
      assert.equal(k.commits.length,1);
      const [r]=k.commits;
      assert.deepEqual([r.points,r.technique,r.half],[100,'corte',half]);
    }
  assert.equal(profiles.size,6);
});

test('la misma receta admite varias estrategias y cocinar a ciegas solo con llama o piedra tiene coste',()=>{
  function points(stone,hot,rest=false){
    const k=kitchen({variant:3});
    k.both(stone,hot);
    if(rest) k.click('Paño');
    k.click('Ofrecer');
    return k.commits[0].points;
  }
  assert.equal(points(2,3),100);
  assert.ok(points(0,5,true)>points(0,5,false));
  assert.equal(points(0,5,true),100);
  assert.ok(points(0,8)<65);
  assert.ok(points(6,0)<65);
  assert.ok(points(3,3)>points(0,3));
  const raw=kitchen();
  assert.ok(raw.game.options().find(([s])=>s==='Catar')[2]);
});

test('la cata deja volver al fuego sin confirmar la ración y el paño se puede retirar',()=>{
  const k=kitchen({half:true});
  k.click('Brasa');
  k.click('Catar');
  const first=k.read();
  k.click('Paño');
  assert.ok(k.read()[2]>first[2]);
  assert.ok(k.read()[0]<first[0]);
  k.click('Destapar');
  assert.deepEqual(k.read(),first);
  k.click('Al fuego');
  k.click('Voltear');
  k.click('Piedra');
  k.click('Catar');
  k.click('Ofrecer');
  assert.equal(k.commits.length,0);
  assert.match(k.ui.hint,/partir/);
  k.click('Partir');
  k.click('Ofrecer');
  assert.equal(k.commits.length,1);
  assert.equal(k.commits[0].half,true);
});

test('rechazar la presentación no impide que coma, pero insistir no concede la técnica',()=>{
  const k=kitchen();
  k.both(3,1);
  k.click('Partir');
  k.click('Ofrecer');
  assert.equal(k.commits.length,0);
  k.click('Insistir');
  assert.equal(k.commits.length,1);
  assert.equal(k.commits[0].points,84);
  assert.equal(k.commits[0].technique,undefined);
});

test('calor independiente de fps, volteo al vuelo y cancelaciones sin residuos',()=>{
  function gesture(fps){
    const k=kitchen({simple:false});
    const {api,game,frame,read}=k;
    const fire=[.8,.66],stone=[.2,.65];
    game.begin(fire,api.t);
    for(let i=0;i<fps;i++) frame(1/fps);
    game.cancel();
    assert.deepEqual(read(),[0,0,0]);
    game.begin(stone,api.t);
    frame(.1);
    game.end([.3,.24],api.t);
    assert.deepEqual(read(),[0,0,0]);
    assert.match(k.ui.phase,/Cara B/);
    game.begin(fire,api.t);
    for(let i=0;i<fps;i++) frame(1/fps);
    game.end(fire,api.t);
    const after=read();
    for(let i=0;i<fps;i++) frame(1/fps);
    assert.deepEqual(read(),after);
    assert.ok(after[0]===0&&after[1]>15);
    k.click('Catar');
    const bread=[.5,.65],mouth=[.5,.3];
    game.begin(bread,api.t);
    game.move(mouth,api.t);
    game.cancel();
    game.end(mouth,api.t);
    assert.equal(k.commits.length,0);
    game.begin(bread,api.t);
    game.end(mouth,api.t);
    assert.equal(k.commits.length,1);
    return after;
  }
  assert.deepEqual(gesture(24),gesture(60));
});
