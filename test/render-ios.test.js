const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function load(name,scope={}){
  const IB={};
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name),'utf8'),{IB,...scope});
  return IB;
}

test('la escala cae por carga sostenida y vuelve gradualmente sin contar las pausas',()=>{
  const IB=load('render-budget'), quality=IB.frameBudget();
  function run(dt,n,fps=60){
    let result;
    for(let i=0;i<n;i++) result=quality(dt,fps);
    return result.model;
  }
  assert.equal(run(1/60,60),704);
  assert.equal(run(.7,12),704);
  assert.equal(run(1/30,4),704);
  assert.equal(run(1/30,4),544);
  assert.equal(run(1/30,34),416);
  assert.equal(run(1/30,180,30),416);
  assert.equal(run(1/60,180),416);
  assert.equal(run(1/60,90),544);
  assert.equal(run(1/60,250),704);
});

test('la temperatura limita el detalle desde el primer aviso',()=>{
  const IB=load('render-budget'), quality=IB.frameBudget();
  assert.equal(IB.frameRate(true),60);
  assert.equal(IB.frameRate(false),30);
  assert.equal(IB.frameRate(true,true),20);
  IB.power={lowPower:true,thermal:'nominal'};
  assert.equal(IB.frameRate(true),30);
  assert.equal(quality(0).model,544);
  IB.power={thermal:'serious'};
  assert.equal(quality(.016).model,416);
  assert.equal(IB.frameRate(true),30);
  IB.power.thermal='critical';
  assert.equal(IB.frameRate(true),20);
});

test('el contador opcional mide los intervalos reales y separa los cambios de cadencia',()=>{
  assert.equal(load('render-budget').frameMeter,undefined);
  const badge={setAttribute(){},remove(){this.destroyed=true;}};
  const IB=load('render-budget',{location:{search:'?v=1&perf=1'},document:{createElement:()=>badge}});
  const meter=IB.frameMeter({append(){}});
  meter.sample(0,60,704);
  for(let i=0;i<121;i++) meter.sample(1/60,60,704);
  assert.match(badge.textContent,/60\/60 fps · p95 16\.7 ms · 704 px/);
  meter.sample(1/30,30,544);
  assert.equal(badge.textContent,'');
  meter.remove();
  assert.ok(badge.destroyed);
});

test('el nivel bajo conserva los apoyos y actualiza el fondo al tocar o girar',()=>{
  const layers=[];
  const document={createElement(){
    const canvas={style:{},hidden:false,classList:{toggle(){}},removeAttribute(){this.style={};},setAttribute(){}};
    const ctx={canvas,clears:0,clearRect(){this.clears++;},setTransform(){}};
    canvas.getContext=()=>ctx;
    layers.push(ctx);
    return canvas;
  }};
  const IB=load('landscape',{document,window:{devicePixelRatio:3}});
  let low=true;
  const calls=[];
  Object.assign(IB,{
    sceneLight:()=>({night:0}),soil:()=>()=>{},wildflowers:()=>()=>{},
    scenery:()=>({ready:()=>false,prepare:(_,ctx,s,dpr,resize,dt)=>calls.push({resize,dt})}),
    frameBudget:()=>()=>({background:low?1:2,layers:low?1:1.75})
  });
  const world=IB.landscape({append(){},querySelector(){},classList:{contains:()=>false}},'lince');
  const [plate,back,front]=layers;
  const s={w:393,h:852,width:290,base:699,size:278,t:0,dt:0,mini:true};
  world.prepare(s);
  assert.ok(plate.canvas.hidden && !front.canvas.hidden);
  assert.ok(front.canvas.height<300);
  s.dt=1/60;
  for(let i=1;i<=4;i++) world.prepare(Object.assign(s,{t:i/60}));
  assert.equal(front.clears,5);
  assert.equal(back.clears,2);
  assert.equal(calls[1].dt,4/60);
  world.prepare(Object.assign(s,{t:5/60,marker:{}}));
  assert.equal(back.clears,3);
  world.prepare(Object.assign(s,{t:6/60,w:852,h:393,base:300}));
  assert.equal(back.clears,4);
  assert.ok(calls.at(-1).resize);
  low=false;
  world.prepare(Object.assign(s,{t:7/60}));
  assert.equal(front.canvas.style.top,undefined);
  assert.equal(front.canvas.height,Math.round(393*1.75));
  assert.ok(!plate.canvas.hidden && !front.canvas.hidden);
});

test('el atlas contiene tres hábitats y la LUT preserva el orden de los grises',()=>{
  const IB=load('materiales'),lut=IB.gradeTable();
  assert.equal(IB.habitatAtlas.length,5*15*3);
  assert.equal(lut.length,16**3*3);
  for(let i=1;i<=15;i++) for(let c=0;c<3;c++){
    const step=(16**2+16+1)*3;
    assert.ok(lut[i*step+c]>lut[(i-1)*step+c]);
  }
});

async function brush(ext,buffer,lost=false){
  const levels=[],plain=[];
  let requests=0,mips=0;
  const IB=load('materiales',{fetch:async()=>{requests++;return {ok:true,arrayBuffer:()=>buffer};}});
  IB.daubTexture=()=>new Uint8Array(256*256*3);
  const gl={getExtension:()=>ext,isTexture:()=>true,isContextLost:()=>lost,
    activeTexture(){},bindTexture(){},texImage2D(...args){plain.push(args[3]);},
    generateMipmap(){mips++;},compressedTexImage2D(_,level,format,w,h,border,data){
      assert.equal(format,11);
      assert.equal(level,levels.length);
      assert.equal(w,h);
      assert.equal(data.byteLength,16*Math.ceil(w/5)**2);
      levels.push(w);
    }};
  await IB.loadBrush(gl,{});
  return {levels,plain,requests,mips};
}

test('la textura publicada lleva la cadena de nueve mipmaps ASTC, con respaldo RGB',async()=>{
  const ext={COMPRESSED_RGBA_ASTC_5x5_KHR:11};
  const data=fs.readFileSync(require.resolve('../img/pincel-5x5.bin'));
  const all=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
  assert.deepEqual(await brush(ext,all),{levels:[256,128,64,32,16,8,4,2,1],plain:[1],requests:1,mips:0});
  assert.deepEqual(await brush(null),{levels:[],plain:[256],requests:0,mips:1});
  assert.deepEqual(await brush(ext,all.slice(0,500)),{levels:[],plain:[1,256],requests:1,mips:1});
  assert.deepEqual(await brush(ext,all,true),{levels:[],plain:[1],requests:1,mips:0});
});

test('las hojas rebotan sin atravesar el suelo y se reciclan al superar el límite',()=>{
  const paint={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}};
  const IB=load('terrain',{document:{createElement:()=>({getContext:()=>paint})}});
  const soil=IB.soil(()=>.5),particles=[];
  const ctx={drawImage(){},beginPath(){},fill(){},ellipse(x,y){particles.push([x,y]);}};
  const s={w:375,h:600,yaw:1,size:240,t:0,ground:350,x:150,flight:0,owl:true,
    environment:{pads:[]},contacts:Array.from({length:40},()=>({x:150,y:350}))};
  function draw(t){
    s.t=t;
    particles.length=0;
    soil(ctx,ctx,s);
    return particles[0]?.[1];
  }
  assert.equal(draw(0),350);
  assert.equal(particles.length,64);
  s.contacts=[];
  const rise=draw(.15),bounce=draw(.401),after=draw(.47);
  assert.ok(rise<after && after<bounce && bounce<=350);
  assert.equal(draw(.81),undefined);
  s.contacts=[{x:150,y:350}];
  draw(1);
  assert.equal(particles.length,3);
  s.contacts=[];
  s.w=667;
  assert.equal(draw(1.02),undefined);
});
