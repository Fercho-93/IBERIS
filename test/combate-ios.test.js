// Reloj, botones y socket simulados. El motor y el cliente de turnos
// utilizan las mismas funciones que en la aplicación.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Engine=require('../js/engine');

const attack={t:'attack',i:0,name:'Mordisco',dmg:5,hp:40,mult:1};
const defend={t:'defend',i:1,hp:50};

test('el juego puede arrancar y elegir servidor sin acceso a localStorage',()=>{
  const IB={};
  const scope={IB,location:{hostname:'fercho-93.github.io',protocol:'https:'}};
  Object.defineProperty(scope,'localStorage',{get(){throw new Error('SecurityError');}});
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/online'),'utf8'),scope);
  assert.equal(IB.serverUrl(),'');
  IB.setServerUrl('https://iberis.test');
  assert.equal(IB.serverUrl(),'https://iberis.test');
  IB.setServerUrl('');
  assert.equal(IB.serverUrl(),'');
});

function setup(reduced=false){
  let time=0;
  const timers=new Set();
  const now=()=>time;
  // Entre dos tareas del reloj deben terminar las continuaciones de play().
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  async function advance(ms=0){
    const end=time+ms;
    await flush();
    while(true){
      const task=[...timers].sort((a,b)=>a.at-b.at)[0];
      if(!task || task.at>end) break;
      timers.delete(task);
      time=task.at;
      task.callback();
      await flush();
    }
    time=end;
  }
  const hits=[],sounds=[],haptics=[],moves=[],sent=[],results=[];
  const controls=['basico','especial','defender'].map((m,i)=>({
    dataset:{m},querySelector:()=>({}),
    getBoundingClientRect:()=>({left:100*i,right:100*i+94,top:200,bottom:275}),
    setPointerCapture(id){this.id=id;},
    hasPointerCapture(id){return this.id===id;},
    releasePointerCapture(){this.id=null;},
  }));
  function node(){
    const children=new Map();
    return {style:{},dataset:{},children:[],
      appendChild(p){this.children.push(p);},removeChild(){this.children.shift();},
      querySelector(key){
        if(!children.has(key)) children.set(key,node());
        return children.get(key);
      },
      querySelectorAll:()=>controls,
      animate(frames){hits.push(frames);return {cancel(){}};}
    };
  }
  const box=node(),document=new EventTarget();
  document.createElement=node;
  const socket={connected:true,on(type,fn){this[type]=fn;},io:{on(){}},
    emit(type,data){if(type==='move') sent.push([data.m,data.turn]);}};
  const IB={...require('../js/data'),Engine:{...Engine},stageOf:()=>1,
    scene(){},sprite(){},changeMood(){},animateSprite(){},
    haptic:kind=>haptics.push(kind),audio:{play:(type,opts)=>sounds.push([type,opts.pan])}};
  const scope=vm.createContext({IB,document,window:{io:()=>socket},
    location:{protocol:'http:',origin:'http://localhost'},localStorage:{getItem:()=>null},
    matchMedia:()=>Object.assign(new EventTarget(),{matches:reduced}),
    Date:{now},performance:{now},setTimeout(callback,ms){
      const timer={callback,at:time+ms};
      timers.add(timer);
      return timer;
    },clearTimeout:id=>timers.delete(id)});
  for(const name of ['battle','online']){
    const file=require.resolve('../js/'+name);
    vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
  }
  const pair=['lince','toro'].map(especie=>({especie,nivel:1,stats:IB.SPECIES[especie].base,nombre:especie}));
  const fighters=pair.map(c=>Engine.combatant(c,null));
  const result=win=>results.push(win);
  const local=(events=[attack],settle)=>{
    // Inyectar la misma secuencia para aislar las esperas, la cola y la
    // interrupción visual de las reglas tácticas probadas en duelo.test.js.
    IB.Engine.duel=(...args)=>{
      const match=Engine.duel(...args);
      match.play=move=>{
        moves.push(move);
        match.fighters[0].cd=2;
        return {events,over:moves.length>1,winner:0};
      };
      return match;
    };
    return IB.battle(box,pair[0],null,pair[1],result,null,settle);
  };
  const online=settle=>{
    const close=IB.onlineBattle(box,pair[0],'queue','',result,settle);
    socket.start({you:0,turn:1,token:'test',fighters,timeLimit:30});
    return close;
  };
  const pause=paused=>{
    IB.paused=paused;
    document.dispatchEvent(new Event(paused?'iberis:pause':'iberis:resume'));
  };
  return {IB,box,socket,fighters,advance,timers,hits,sounds,haptics,moves,sent,results,pause,local,online,controls,
    tap:i=>controls[i].onclick(),disabled:i=>controls[i].disabled};
}

test('cerrar durante el último impacto conserva la victoria sin abrir un informe tardío',async()=>{
  const c=setup(), commits=[], close=c.local([attack],win=>commits.push(win));
  c.tap(0);
  await c.advance(1100);
  assert.deepEqual(commits,[]);
  c.tap(0);
  assert.deepEqual(commits,[true]);
  close();
  await c.advance(4000);
  assert.deepEqual(c.results,[]);
  assert.deepEqual(commits,[true]);
});

test('una derrota online se confirma una vez aunque se cierre antes de la animación',async()=>{
  const c=setup(), commits=[], close=c.online(win=>commits.push(win));
  const last={events:[attack],turn:2,over:true,winner:1,timeLimit:30};
  c.socket.round(last);
  c.socket.round(last);
  c.socket.opponentLeft({reason:'inactividad'});
  assert.deepEqual(commits,[false]);
  close();
  await c.advance(4000);
  assert.deepEqual(c.results,[]);
  assert.deepEqual(commits,[false]);
});

test('volver al turno decisivo recuerda la jugada anterior y enseña la réplica disponible',()=>{
  const c=setup(), hero=c.fighters[0], rival=c.fighters[1];
  const match=Engine.duel(hero,null,rival);
  match.play('defender');
  match.play('basico');
  const point=match.report().checkpoint;
  const close=c.IB.battle(c.box,hero,null,rival,()=>{},point);
  const text=c.box.querySelector('.b-log').children.at(-1).innerHTML;
  assert.match(text,/Antes elegiste/);
  assert.match(text,point.turn===1?/Guardia/:/Réplica/);
  close();
});

test('comparar con un dedo permite cambiar de acción o cancelar sin consumir el turno',()=>{
  const c=setup(),close=c.local(),button=c.controls[0],bar=c.box.querySelector('.b-clue');
  const pointer=(x,y=220)=>({pointerId:5,isPrimary:true,button:0,preventDefault(){},clientX:x,clientY:y});
  button.onpointerdown(pointer(20));
  assert.ok(c.controls[0].dataset.preview==='');
  button.onpointermove(pointer(252));
  assert.match(bar.textContent,/réplica/);
  assert.equal(c.controls[0].dataset.preview,undefined);
  assert.equal(c.controls[2].dataset.preview,'');
  button.onpointerup(pointer(250,40));
  assert.deepEqual(c.moves,[]);
  assert.equal(button.id,null);
  button.onpointerdown(pointer(20));
  c.pause(true);
  button.onpointerup(pointer(50));
  c.pause(false);
  assert.deepEqual(c.moves,[]);
  button.onpointerdown(pointer(10));
  button.onpointermove(pointer(250));
  button.onpointerup(pointer(250));
  button.onclick({detail:1,pointerType:'touch'});
  assert.deepEqual(c.moves,['defender']);
  close();
});

test('el impacto retiene sólo la pose y una pulsación anticipada respeta la recarga y el turno',async()=>{
  const c=setup(),close=c.local();
  c.tap(0);
  await c.advance(249);
  assert.equal(c.hits.length,0);
  await c.advance(1);
  assert.equal(c.hits.length,1);
  assert.deepEqual(c.sounds,[['hit',.45]]);
  const sprite=c.box.querySelector('.enemy').querySelector('.sprite');
  assert.equal(c.IB.impactTime(sprite,280),250);
  assert.equal(c.IB.impactTime({},280),280);
  assert.equal(c.IB.impactTime(sprite,500),500);
  await c.advance(489);
  c.tap(2);
  await c.advance(1);
  assert.ok(c.disabled(1) && !c.disabled(2));
  c.tap(1); c.tap(2); c.tap(0);
  await c.advance(159);
  assert.deepEqual(c.moves,['basico']);
  await c.advance(1);
  assert.deepEqual(c.moves,['basico','defender']);
  await c.advance(810);
  assert.ok(c.disabled(0));
  await c.advance(1390);
  assert.deepEqual(c.results,[true]);
  close();
  assert.equal(c.timers.size,0);
});

test('reducir movimiento evita la sacudida y la pausa visual, esquivar evita el impacto',async()=>{
  const c=setup(true),close=c.local([{...attack,i:1,crit:true},{...attack,miss:true}]);
  c.tap(0);
  await c.advance(250);
  const sprite=c.box.querySelector('.player').querySelector('.sprite');
  assert.equal(c.IB.impactTime(sprite,280),280);
  await c.advance(1200);
  assert.equal(c.hits.length,0);
  assert.deepEqual(c.sounds,[['hit',-.45]]);
  assert.deepEqual(c.haptics,['light','heavy']);
  close();
  assert.equal(c.timers.size,0);
});

test('salir durante la preparación descarta la acción sin reproducirla al volver',async()=>{
  const c=setup(),close=c.local();
  c.tap(0);
  await c.advance(800);
  c.tap(2);
  c.pause(true);
  assert.equal(c.timers.size,0);
  await c.advance(10000);
  c.pause(false);
  assert.deepEqual(c.moves,['basico']);
  assert.ok(!c.disabled(0));
  c.tap(0);
  close();
  await c.advance(1500);
  assert.equal(c.sounds.length,1);
  assert.equal(c.results.length,0);
});

test('online envía una acción por turno, descarta la cola al desconectar y conserva el plazo del servidor',async()=>{
  const c=setup(),close=c.online();
  c.tap(0);
  const round={events:[defend,attack],state:{cd:[0,0]},timeLimit:30};
  c.socket.round({...round,turn:2});
  await c.advance(1400);
  c.tap(1);c.tap(0);
  assert.deepEqual(c.sent,[['basico',1]]);
  await c.advance(150);
  assert.deepEqual(c.sent,[['basico',1],['especial',2]]);
  const timer=c.box.querySelector('.b-timer');
  assert.equal(timer.textContent,'29 s');
  c.pause(true);
  assert.equal(c.timers.size,0);
  await c.advance(12500);
  c.pause(false);
  assert.equal(timer.textContent,'16 s');
  c.socket.round({...round,turn:3});
  await c.advance(1400);
  c.tap(2);
  c.socket.disconnect();
  assert.equal(c.timers.size,0);
  c.socket.resume({fighters:c.fighters,chosen:false,turn:3,timeLimit:5});
  await c.advance();
  assert.equal(c.sent.length,2);
  assert.ok(!c.disabled(2));
  await c.advance(5000);
  assert.ok(c.disabled(2));
  close();
  assert.equal(c.timers.size,0);
});

test('dos resultados seguidos actualizan la vida sin habilitar un turno ya vencido',async()=>{
  const c=setup(),close=c.online();
  c.socket.round({turn:2,events:[attack],state:{hp:[54,40],cd:[0,0]},timeLimit:1});
  c.socket.round({turn:3,events:[{...attack,miss:true}],state:{hp:[54,40],cd:[0,0]},timeLimit:1});
  await c.advance(800);
  assert.match(c.box.querySelector('.enemy').querySelector('.hp-txt').textContent,/^40 /);
  assert.equal(c.sounds.length,0);
  c.tap(2);
  await c.advance(100);
  assert.deepEqual(c.sent,[['defender',3]]);
  close();
});
