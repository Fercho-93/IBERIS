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
      children: [], style: {}, classList: { add:noop, remove:noop, toggle:noop },
      replaceChildren(){ this.children.length = 0; },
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
    mini:{events:new EventTarget()}, frameRate:()=>60,
    carePreferences:()=>({zone:'cheek'}), icon:noop, scene:noop, esc:String, audio:{play:noop}
  };
  const ctx = vm.createContext({
    IB, AbortController, window:new EventTarget(), document:doc,
    matchMedia:()=>Object.assign(new EventTarget(),{matches:true}),
    requestAnimationFrame(fn){ tick=fn; return 1; }, cancelAnimationFrame(){ tick=null; },
    setTimeout:noop, clearTimeout:noop, careArt:noop,
    drawCompanion:()=>({mouth:[.5,.5],body:[.5,.7],cheek:[.62,.52],head:[.5,.34]})
  });
  vm.runInContext(fs.readFileSync(require.resolve('../js/care'),'utf8'),ctx);
  const close=IB.careScene(box,{especie,nombre:'Luz',durmiendo:false},mode,data=>{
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
  return {send,advance,close,commits,doc,field,IB};
}

test('la merienda se guarda al aceptar, nunca al arrastrar, cancelar o soltar fuera',()=>{
  const {send,commits,doc,field}=scene('comer');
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
  send('up',.5,.5);
  assert.equal(commits.length,1);
});

test('una pasada rápida puede cubrir ambas manchas, una cancelada no cambia la espuma',()=>{
  const {send,commits}=scene('lavar');
  for(const action of ['cancel','up']){
    send('down',.41,.37);
    send('move',.58,.7);
    send(action,.58,.7);
    assert.equal(commits.length,0);
  }
  send('down',.58,.7);
  send('up',.41,.37);
  assert.equal(commits.length,1);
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
