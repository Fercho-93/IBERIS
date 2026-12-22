const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = name => fs.readFileSync(require.resolve('../js/'+name),'utf8');
const wildlife = source('wildlife');
const webgpu = source('webgpu');

// El adaptador es asíncrono. Se puede jugar con WebGL mientras se prepara
// el dispositivo o si falla cualquiera de las fases de inicialización.
function engine({search='',supported=true,software=false,valid=true,compile,draw=()=>{}}={}) {
  const loss=Promise.withResolvers();
  let requests=0,devices=0,destroyed=0;
  const device={
    lost:loss.promise,
    addEventListener(type,fn){ this[type]=fn; },
    pushErrorScope(type){ assert.equal(type,'validation'); },
    async popErrorScope(){ return valid?null:new Error('validation'); },
    destroy(){ destroyed++; loss.resolve({}); }
  };
  const navigator=supported?{gpu:{
    async requestAdapter(){
      requests++;
      return {info:{isFallbackAdapter:software},async requestDevice(){devices++;return device;}};
    }
  }}:{};
  const IB={};
  const scope=vm.createContext({IB,navigator,location:{search},URLSearchParams,console:{warn(){}}});
  vm.runInContext(wildlife,scope);
  vm.runInContext(webgpu,scope);
  IB.createWildlifeGPU=compile || (async()=>draw);
  return {IB,gpu:IB.gpu,device,loss,stats:()=>[requests,devices,destroyed]};
}

test('consultar el motor no reserva WebGPU hasta pedir un modelo clásico',async()=>{
  const {IB,gpu,stats}=engine();
  assert.equal(IB.animalRenderer(),'webgl');
  assert.equal(gpu.available,false);
  assert.deepEqual(stats(),[0,0,0]);
  const request=gpu.prepare();
  assert.equal(gpu.prepare(),request);
  assert.equal(gpu.ready,request);
  assert.equal(await request,true);
  assert.deepEqual(stats(),[1,1,0]);
});

test('El motor anterior permanece activo sin WebGPU, por elección o al detectar software',async()=>{
  for(const options of [{supported:false},{search:'?gpu=webgl'},{software:true}]) {
    const {IB,gpu,stats}=engine(options);
    assert.equal(await gpu.ready,false);
    assert.equal(IB.animalRenderer(),'webgl');
    assert.deepEqual(stats(),[options.software?1:0,0,0]);
  }
});

test('WebGPU conserva la pose y permite alternar sin recrear el dispositivo',async()=>{
  let frame;
  const {IB,gpu,stats}=engine({software:true,search:'?gpu=webgpu',draw:(...args)=>{frame=args;}});
  assert.equal(IB.animalRenderer(),'webgl');
  assert.equal(await gpu.ready,true);
  const pose={yaw:.25};
  assert.ok(IB.drawAnimal3D(null,'lince','adulto',pose));
  assert.equal(frame[3],pose);
  gpu.toggle();
  assert.equal(IB.animalRenderer(),'webgl');
  gpu.toggle();
  assert.equal(IB.animalRenderer(),'webgpu');
  assert.deepEqual(stats(),[1,1,0]);
});

test('Un fallo de compilación o validación descarta el motor incompleto',async()=>{
  for(const options of [{valid:false},{compile:async()=>{throw new Error('pipeline');}}]) {
    const {IB,gpu,stats}=engine(options);
    assert.equal(await gpu.ready,false);
    assert.equal(gpu.available,false);
    assert.equal(IB.animalRenderer(),'webgl');
    assert.deepEqual(stats(),[1,1,1]);
  }
});

test('Una pérdida durante la compilación no reactiva el dispositivo al terminar',async()=>{
  const compiling=Promise.withResolvers(),result=Promise.withResolvers();
  const {IB,gpu,loss}=engine({compile:()=>{compiling.resolve();return result.promise;}});
  const ready=gpu.prepare();
  await compiling.promise;
  loss.resolve({message:'lost'});
  result.resolve(()=>{});
  assert.equal(await ready,false);
  assert.equal(IB.animalRenderer(),'webgl');
});

test('Perder el dispositivo o recibir un error invalida también el selector',async()=>{
  for(const failure of ['lost','uncaptured']) {
    const {IB,gpu,device,loss,stats}=engine();
    assert.equal(await gpu.ready,true);
    if(failure==='lost') loss.resolve({message:'lost'});
    else device.uncapturederror({error:new Error('invalid')});
    await device.lost;
    gpu.toggle();
    assert.equal(gpu.available,false);
    assert.equal(IB.animalRenderer(),'webgl');
    assert.deepEqual(stats(),[1,1,1]);
  }
});
