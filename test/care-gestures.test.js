// Probar el ciclo de puntero y el reloj de la escena sin navegador ni WebGL.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function scene(mode, especie = 'lince') {
  const noop = () => {};
  const elements = new Map(), commits = [];
  let tick, time = 0;
  function element() {
    return {
      children: [], style: {setProperty:noop}, classList: { add:noop, remove:noop, toggle:noop }, ownerDocument:doc,
      querySelector:()=>element(), querySelectorAll:()=>[element(),element()],remove:noop,
      get firstElementChild(){return this.children[0] || element();},
      getContext(){
        const gradient=()=>({addColorStop:noop});
        return new Proxy({canvas:this,createLinearGradient:gradient,createRadialGradient:gradient},
          {get(target,key){return target[key] ?? noop;}});
      },
      replaceChildren(...nodes){ this.children = nodes; },
      append(node){ this.children.push(node); },
      contains:()=>false, setAttribute:noop,
      getBoundingClientRect:()=>({left:0,top:0,width:300,height:300}),
      setPointerCapture(id){ this.capture = id; },
      hasPointerCapture(id){ return this.capture === id; },
      releasePointerCapture(){ this.capture = null; }
    };
  }
  const box = {
    closest:()=>null,
    querySelector(sel){
      if (!elements.has(sel)) elements.set(sel,element());
      return elements.get(sel);
    }
  };
  const doc = Object.assign(new EventTarget(), { createElement:element });
  const IB = {
    mini:{events:new EventTarget()}, frameRate:()=>60, hasDusk:()=>false, haptic:noop,clamp:require('../js/data').clamp,
    carePreferences:()=>({zone:'cheek',half:false}), icon:noop, scene:noop, esc:String, audio:{play:noop}
  };
  const ctx = vm.createContext({
    IB, AbortController, window:new EventTarget(), document:doc,
    matchMedia:()=>Object.assign(new EventTarget(),{matches:true}),
    requestAnimationFrame(fn){ tick=fn; return 1; }, cancelAnimationFrame(){ tick=null; },
    setTimeout:noop, clearTimeout:noop, careArt:noop,
    drawCompanion:()=>({mouth:[.5,.5],body:[.5,.7],cheek:[.62,.52],head:[.5,.34]})
  });
  for (const name of ['care','care-meal','care-contact','care-play','care-treatment']) {
    vm.runInContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),ctx);
  }
  const close=IB.careScene(box,{especie,nombre:'Luz',durmiendo:false,nec:{salud:80}},mode,data=>{
    commits.push(data);
    return {ok:true,message:'Listo'};
  },noop);
  const field=elements.get('#care-field');
  function send(type,x,y,id=1) {
    field['onpointer'+type]({pointerId:id, isPrimary:id===1, button:0, clientX:x*300, clientY:y*300, timeStamp:time});
  }
  function advance(ms) {
    const end=time+ms;
    while (tick && time<end) tick(time+=20);
  }
  return {send,advance,close,commits,doc,field,IB,elements};
}

test('la merienda se guarda al aceptar, nunca al arrastrar, cancelar o soltar fuera',()=>{
  const {send,commits,doc,field,advance}=scene('comer');
  for(const abort of ['blur','fuera','cancel','secundario']){
    send('down',.16,.81);
    send('move',.5,.5);
    if(abort==='blur') doc.dispatchEvent(new Event('iberis:cancel-gesture'));
    if(abort==='fuera') send('up',.5,1.1);
    if(abort==='cancel') send('cancel',.5,.5);
    if(abort==='secundario') {send('up',.5,.5,2);send('up',.1,.2);}
    send('up',.5,.5);
    assert.equal(commits.length,0);
    assert.equal(field.capture,null);
  }
  send('down',.16,.81);
  send('up',.5,.5);
  assert.equal(commits.length,0);
  send('down',.16,.81);
  send('move',.5,.5);
  advance(800);
  send('up',.5,.5);
  send('up',.5,.5);
  assert.equal(commits[0].technique,'corte');
  assert.equal(commits.length,1);
});

test('el aclarado solo cuenta tras enjabonar el manto y se puede interrumpir',()=>{
  const {send,commits}=scene('lavar');
  const stroke=(x,y,y2,event='up')=>{
    send('down',x,y);
    send('move',x,y2);
    send(event,x,y2);
  };
  stroke(.43,.48,.21);
  stroke(.56,.84,.56);
  stroke(.43,.21,.49);
  stroke(.56,.56,.84,'cancel');
  assert.equal(commits.length,0);
  stroke(.56,.56,.84);
  assert.equal(commits.length,1);
});

test('una caricia pausada sobre la zona preferida aprende el ritmo. Un toque breve no cuenta',()=>{
  const {send,advance,commits}=scene('pet');
  send('down',.62,.52);
  send('up',.62,.52);
  assert.equal(commits.length,0);
  send('down',.62,.52);
  advance(1900);
  send('up',.62,.52);
  assert.equal(commits[0].technique,'pulso');
});

test('una interrupción al exhalar quita la indicación de soltar y permite volver a intentarlo',()=>{
  const {send,advance,commits,doc,elements}=scene('pet');
  const hint = elements.get('#care-hint'), start = hint.textContent;
  send('down',.62,.52);
  advance(1900);
  assert.notEqual(hint.textContent,start);
  doc.dispatchEvent(new Event('iberis:cancel-gesture'));
  assert.equal(hint.textContent,start);
  send('up',.62,.52);
  assert.equal(commits.length,0);
  send('down',.62,.52);
  advance(2700);
  send('up',.62,.52);
  assert.equal(commits[0].technique,'pulso');
});

test('bajar la luz en dos exhalaciones solo confirma el sueño al soltar la segunda',()=>{
  const {send,advance,commits}=scene('dormir');
  advance(1350);
  send('down',.35,.20);
  send('up',.35,.50);
  assert.equal(commits.length,0);
  advance(2550);
  send('down',.35,.20);
  send('move',.35,.62);
  assert.equal(commits.length,0);
  send('up',.35,.62);
  assert.equal(commits[0].technique,'ocaso');
});

for (const species of ['lince','buho','toro']) {
  test(species+' espera a la devolución, incluso al pausar, y permite salir antes',()=>{
    for (const cancel of [true,false]){
      const {send,advance,commits,close,IB}=scene('jugar',species);
      if (species==='buho') {
        for(const x of [.2,.8]){
          send('down',x,.82);
          send('up',x,.82);
        }
      } else {
        send('down',.16,.81);
        send('up',.64,.52);
      }
      advance(200);
      IB.paused=true;
      advance(3000);
      assert.equal(commits.length,0);
      if(cancel) close();
      IB.paused=false;
      advance(3000);
      assert.equal(commits.length,cancel?0:1);
    }
  });
}
