// Eventos del escenario, reloj de animación y pose reales. El lienzo
// simulado distingue un contacto opaco de un toque en el margen.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const noop=()=>{};

function node(props={}) {
  const events=new Map();
  return Object.assign({
    addEventListener:(type,fn)=>events.set(type,fn),
    removeEventListener:type=>events.delete(type),
    fire:(type,e={})=>events.get(type)?.(e),
    setPointerCapture(id){this.idHeld=id;},
    hasPointerCapture(id){return this.idHeld===id;},
    releasePointerCapture(){this.idHeld=null;},
  },props);
}

function scene(species='lince',home=true,explore=true) {
  let now=0,tick,actor,pose,motion,care=0,zone;
  const bounds=()=>({left:0,top:0,width:400,height:460});
  const stage=node({id:home?'stage':'',matches:()=>true,dataset:{explore:String(explore)},
    clientWidth:400,clientHeight:460,getBoundingClientRect:bounds});
  const holder=node({parentElement:stage,offsetWidth:220,offsetTop:180,offsetHeight:220,
    style:{removeProperty:noop},dataset:{},contains:el=>el===holder,
    click:event=>{care++;zone=event?.petZone || holder.dataset.stroke;},
    querySelector:()=>sprite});
  const sprite={parentElement:holder,isConnected:true,dataset:{species,mood:'normal',stage:'adulto'},
    closest:sel=>home?sel==='#sprite-holder':sel==='.album-scene',
    querySelector:()=>({dataset:{}}),style:{getPropertyValue:()=>1},removeAttribute:noop};
  const window=node();
  const document=node({defaultView:window,opaque:true,getElementById:()=>({classList:{contains:()=>true}}),
    createElement(){
      const canvas={setAttribute:noop,isConnected:true,dataset:{},getBoundingClientRect:bounds};
      canvas.getContext=()=>({canvas,clearRect:noop,drawImage:noop,save:noop,restore:noop,
        setTransform:noop,translate:noop,scale:noop,
        getImageData:()=>({data:[0,0,0,document.opaque?255:0]})});
      return canvas;
    }});
  const IB={clamp:require('../js/data').clamp,poseFor:noop,NATURES:{},daylight:()=>'dia',
    briznas:{[species]:true},miniChoice:()=>0,
    landscape:()=>({ceiling:()=>60,slope:.15,destroy:noop,
      prepare(s){s.environment={};},frame(s){motion=s;}})};
  const scope=vm.createContext({IB,window,document,matchMedia:()=>({matches:false}),
    performance:{now:()=>now},requestAnimationFrame:fn=>{tick=fn;}});
  for(const name of ['movement','brizna-atencion','brizna-movimiento','brizna-juego','render-budget','habitat','animation']){
    const path=require.resolve('../js/'+name);
    vm.runInContext(fs.readFileSync(path,'utf8'),scope,{filename:path});
  }
  const {feet,gaze}=IB.miniAnchors[species];
  const bones=[...feet,gaze[0]].map(name=>({name,at:p=>name===gaze[0]?[0,206,0]:p}));
  IB.mini={draw(ctx,id,p){pose=p;p.onPose(bones);return true;}};
  const create=IB.habitat;
  IB.habitat=(el,a)=>{actor=a;return create(el,a);};
  IB.animateSprite(holder);
  tick(now);
  function advance(n=1,fps=60){
    for(let i=0;i<n;i++) tick(now+=1000/fps);
  }
  function send(type,x=200,y=300,id=1,target=holder){
    const event={type,target,pointerId:id,isPrimary:id===1,button:0,clientX:x,clientY:y,
      detail:1,stopPropagation(){this.stopped=true;}};
    if(type==='pointermove') IB.lookAt(holder,event);
    stage.fire(type,event);
    if(type==='click' && !event.stopped && target===holder) holder.click(event);
  }
  return {actor,motion,advance,send,holder,stage,window,document,get pose(){return pose;},get care(){return care;},get zone(){return zone;}};
}

for(const name of ['lince','buho','toro']) {
  test(name+' distingue coronilla, cara y cuerpo y suelta la postura gradualmente',()=>{
    const f=scene(name), {send,advance,motion:s,actor}=f;
    const {x,y}=actor.focus;
    send('pointerdown',x+26,y-25);
    advance(36);
    assert.ok(s.contact.crown>.99 && s.contact.side>0);
    assert.ok(f.pose.lookY>s.lookY && f.pose.earAim>s.earAim);
    send('pointermove',x-24,y+3);
    advance(2);
    assert.ok(s.contact.dx<0 && s.contact.dy>0 && s.contact.speed>0);
    advance(34);
    assert.ok(s.contact.cheek>.99 && f.pose.lookY<s.lookY);
    send('pointermove',x,y+51);
    advance(36);
    assert.ok(s.contact.body>.99 && s.contact.speed<.001);
    send('pointerup',x,y+51);
    send('click',x,y+51);
    assert.equal(f.care,1);
    assert.equal(f.zone,'body');
    assert.equal(f.holder.dataset.stroke,undefined);
    assert.equal(actor.touching,false);
    advance();
    assert.ok(s.contact.body>.9);
    advance(60);
    assert.equal(s.contact,null);
  });
}

test('el segundo dedo no cambia la mirada, el contacto ni la recompensa',()=>{
  const f=scene(), {send,actor,advance,holder}=f;
  send('pointerdown',176,285);
  const initial=actor.horizontal;
  send('pointerdown',240,295,2);
  send('pointermove',255,300,2);
  send('pointerup',255,300,2);
  send('click',255,300,2);
  assert.equal(f.care,0);
  assert.equal(actor.horizontal,initial);
  advance(70);
  assert.equal(holder.idHeld,1);
  assert.ok(actor.touching && actor.until>2000);
  assert.equal(actor.horizontal,initial);
});

test('un toque breve conserva su zona y la velocidad se mide por tiempo, no por fotograma',()=>{
  const f=scene();
  f.send('pointerdown',200,260);
  f.send('pointerup',200,260);
  f.send('click',200,260);
  f.advance(1,15);
  assert.equal(f.care,1);
  assert.ok(f.motion.contact.crown>.3);
  assert.equal(f.zone,'head');
  const speeds=[15,30,60].map(fps=>{
    const {send,advance,motion}=scene();
    send('pointerdown',175,280);
    for(let i=1;i<=fps/5;i++){
      send('pointermove',175+i*220/fps,280);
      advance(1,fps);
    }
    return motion.contact.dx;
  });
  assert.ok(speeds[0]>.5 && Math.max(...speeds)-Math.min(...speeds)<.001);
});

test('cancelar, perder la captura o salir del animal no activa la caricia ni el camino',()=>{
  for(const reason of ['pointercancel','lostpointercapture','blur','visibilitychange',
    'iberis:cancel-gesture','fuera','margen']){
    const f=scene();
    f.send('pointerdown');
    f.advance(7);
    if(reason==='blur') f.window.fire(reason);
    else if(reason==='visibilitychange' || reason==='iberis:cancel-gesture') f.document.fire(reason);
    else if(reason==='fuera') f.send('pointermove',395,10);
    else if(reason==='margen') f.document.opaque=false;
    else f.send(reason);
    f.send('pointerup',273,302);
    f.send('click',273,302);
    assert.equal(f.actor.touching,false,reason);
    assert.equal(f.care,0,reason);
    assert.ok(!f.motion.goal,reason);
    assert.ok(!f.holder.hasPointerCapture(1),reason);
  }
});

test('un toque en la hierba ordena caminar y el giro del álbum no es una caricia',()=>{
  const f=scene();
  f.document.opaque=false;
  for(const type of ['pointerdown','pointerup','click']) f.send(type,60,359,1,f.stage);
  assert.equal(f.motion.goal.u,.15);
  assert.equal(f.care,0);
  const album=scene('toro',false,false);
  album.send('pointerdown');
  album.send('pointermove',300);
  album.send('pointerup',300);
  assert.ok(album.motion.orbit>1);
  assert.ok(!album.actor.action && !album.actor.touching && !album.motion.goal);
});

test('en Explorar la caricia se ensaya sin dar recompensa ni mover la cámara',()=>{
  const album=scene('buho',false,true);
  album.send('pointerdown',180,285);
  album.send('pointermove',226,288);
  album.advance(6);
  assert.ok(album.motion.contact.dx>0 && !album.motion.orbit);
  album.send('pointerup',226,288);
  album.send('click',226,288);
  assert.equal(album.actor.action,'pet');
  assert.equal(album.care,0);
  assert.ok(!album.motion.goal);
});
