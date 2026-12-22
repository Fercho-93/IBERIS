// WebGPU dibuja las dos capas de cada actor en la misma entrega a la cola.
// Se mantienen los lienzos 2D de composición y de detección de caricias.
(function () {
  const full=768, small=448, shadowSize=1024, frameVectors=14+8;
  const frameSize=(frameVectors*4+48*16)*4;

  // Sólo se envían la pose y los parámetros de escena en cada fotograma.
  // El orden de los vectores coincide con Frame en gpu-scene.js.
  function writeFrame(data,forces,s,age,matrices,w,h,resolution) {
    const env=s.environment;
    const day=env?.warm||0, night=env?.night||0;
    const height=480*s.flight/s.size;
    data.set([s.yaw+(s.orbit||0),s.owl?1-.19*s.spread:1,s.slope||.105,height],0);
    data.set([env?.sunX??-.54,env?1:.81,env?.sunZ??.54,env?1.31:1.75],4);
    data.set([day,night,env?.shade||0,(env?.travel||0)*.76],8);
    const top=env?.top||0;
    data.set([0,top,s.w,s.h-top],12);
    data.set([s.x,s.ground,s.size/480,env?1:0],16);
    data.set(env?.firefly?.point||[0,0,0,0],20);
    data.set(env?.bounce||[.194,.197,.068],24);
    data[27]=env?.mist||0;
    data.set(env?.tint||[1,1,1],28);
    data[31]=env?.compact||env?.low?0:1;
    const joy=Math.max(s.joy*(1-s.tuck),s.pet,s.jump*.72,s.prick*.83);
    const sad=s.concern*(1-s.pet)*(1-s.tuck);
    const open=Math.max(s.strike*.5,s.chew*(.52+.48*Math.sin(s.actionTime*19)));
    data.set([s.blink,joy,sad,open],32);
    data.set([s.eyeX||0,s.eyeY||0,age==='cria'?0:age==='joven'?.55:1,s.strike*(s.special?1:.48)],36);
    data[48]=0;
    if(env?.target && !env.compact) {
      data.set([s.base,s.h,s.t,IB.clamp(Math.min(s.w/383,s.h/367),.57,1.4)],40);
      const bed=s.owl?IB.projectAnimal(s,[0,0,0]):IB.seatPoint(s);
      const radius=s.owl?(s.rest?.386:.22):s.bull?.26:.22;
      data.set([bed.x,bed.y,s.size*radius,Math.max(s.rest,s.sit)],44);
      const blast=s.spread*(.71+.29*Math.sin(s.flap))/(1+5*s.flight/s.size);
      data.set([env.wind,env.travel,blast,0],48);
      IB.grassForces(s,forces);
    }
    data[51]=IB.paintMode(s);
    data.set([0,resolution-h,w,h],52);
    data.set(matrices,frameVectors*4);
  }

  // Los niveles pequeños evitan que las fibras parpadeen en la distancia.
  // Se preparan una vez y se liberan las copias de CPU al terminar la carga.
  function uploadTexture(device,pixels,width,channels) {
    const count=channels===1?1:4;
    const levels=Math.log2(width)+1;
    const tex=device.createTexture({
      size:[width,width],format:count===1?'r8unorm':'rgba8unorm',mipLevelCount:levels,
      usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING
    });
    let image=pixels;
    if(channels===3) {
      image=new Uint8Array(width*width*4);
      for(let i=0,j=0;i<pixels.length;i+=3,j+=4) {
        image[j]=pixels[i]; image[j+1]=pixels[i+1]; image[j+2]=pixels[i+2]; image[j+3]=255;
      }
    }
    for(let mipLevel=0;mipLevel<levels;mipLevel++) {
      const row=width*count;
      device.queue.writeTexture({texture:tex,mipLevel},image,{bytesPerRow:row},[width,width]);
      if(width===1) break;
      const next=new Uint8Array(image.length/4);
      for(let y=0;y<width;y+=2) for(let x=0;x<width;x+=2) {
        const a=y*row+x*count, b=y*row/4+x*count/2;
        for(let i=a;i<a+count;i++) {
          next[b+i-a]=(image[i]+image[i+count]+image[i+row]+image[i+row+count]+2)>>2;
        }
      }
      width/=2;
      image=next;
    }
    return tex.createView();
  }

  function staticBuffer(device,source,usage) {
    const buffer=device.createBuffer({size:Math.ceil(source.byteLength/4)*4,usage,mappedAtCreation:true});
    new Uint8Array(buffer.getMappedRange()).set(new Uint8Array(source.buffer,source.byteOffset,source.byteLength));
    buffer.unmap();
    return buffer;
  }

  // Elegir raíces en los anillos reales del pelo. Un mechón pequeño
  // produce pocas fibras. El patrón no cambia de un fotograma al siguiente.
  function filaments(mesh) {
    if(!mesh.comb) return null;
    const values=[],v=mesh.vertices;
    let seed=3819;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    for(const {start,rings,steps} of mesh.locks) {
      for(let j=1;j<rings;j++) for(let i=0;i<steps;i++){
        if(random()>.29) continue;
        const k=(start+j*steps+i)*13;
        const q=(start+j*steps+(i+1)%steps)*13;
        const width=random();
        for(let c=0;c<9;c++) values.push(v[k+c]+(v[q+c]-v[k+c])*width);
        values.push(v[k+10],v[k+11],v[k+12]);
        const jump=steps*13;
        const x=v[k+jump]-v[k-jump],y=v[k+jump+1]-v[k-jump+1],z=v[k+jump+2]-v[k-jump+2];
        const length=Math.hypot(x,y,z);
        const scale=Math.min(1,13/Math.max(.01,length))*(.52+.63*random());
        values.push(x*scale,y*scale,z*scale,random());
      }
    }
    return new Float32Array(values);
  }

  function uploadAnimal(device,species,age) {
    const m=species==='buho'?IB.owl3D(age):IB.mammal3D(species==='toro',age);
    const {comb,indices,coarse,matrices,animate}=m;
    const tips=IB.brushTips(m);
    const vertices=tips.vertices;
    // Un único búfer intercalado. WebGPU alinea el paso de vértice a 4 bytes.
    const count=vertices.length/13;
    const packed=new Float32Array(count*14);
    const bytes=new Uint8Array(packed.buffer);
    for(let i=0;i<count;i++) {
      packed.set(vertices.subarray(i*13,i*13+13),i*14);
      if(comb && i<tips.start) {
        bytes[i*56+52]=comb[i*2];
        bytes[i*56+53]=comb[i*2+1];
      }
    }
    const all=new indices.constructor(indices.length+coarse.length);
    all.set(indices);
    all.set(coarse,indices.length);
    const verts=staticBuffer(device,packed,GPUBufferUsage.VERTEX);
    const faces=staticBuffer(device,all,GPUBufferUsage.INDEX);
    const strands=filaments(m);
    const hairs=strands?staticBuffer(device,strands,GPUBufferUsage.VERTEX):null;
    return {verts,faces,matrices,animate,hairs,tipStart:tips.start,tipCount:tips.count,strands:strands?strands.length/16:0,full:indices.length,low:coarse.length,
      format:indices.BYTES_PER_ELEMENT===2?'uint16':'uint32'};
  }

  // El mapa de luz sólo usa el grupo 0. No se puede escribir sobre una
  // textura de profundidad mientras se usa como recurso de lectura.
  async function pipelines(device,format) {
    const both=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;
    const pose=device.createBindGroupLayout({entries:[
      {binding:0,visibility:both,buffer:{type:'uniform',minBindingSize:frameSize}}
    ]});
    const maps=device.createBindGroupLayout({entries:[
      {binding:0,visibility:both,texture:{sampleType:'depth'}},
      {binding:1,visibility:both,sampler:{type:'comparison'}},
      {binding:2,visibility:both,texture:{}},
      {binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{}},
      {binding:4,visibility:both,sampler:{}},
      {binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{}}
    ]});
    const layout=device.createPipelineLayout({bindGroupLayouts:[pose,maps]});
    const lightLayout=device.createPipelineLayout({bindGroupLayouts:[pose]});
    const scene=device.createShaderModule({label:'Pradera',code:IB.gpuScene+IB.gpuGrass});
    const rig=device.createShaderModule({label:'Esqueleto',code:IB.gpuScene+IB.gpuRig+IB.gpuFibers});
    const coat=device.createShaderModule({label:'Piel y expresiones',code:[
      'diagnostic(off, derivative_uniformity);',IB.gpuScene,IB.gpuRig,IB.gpuCoat,
      IB.gpuFaces,IB.gpuMarkings].join('\n')});
    function attributes(formats,offsets) {
      return formats.map((format,shaderLocation)=>({shaderLocation,offset:offsets[shaderLocation],format}));
    }
    const animal=[{arrayStride:56,attributes:attributes(
      ['float32x3','float32x3','float32x3','float32','float32x3','unorm8x2'],[0,12,24,36,40,52])}];
    const strands=[{arrayStride:64,stepMode:'instance',attributes:attributes(
      ['float32x3','float32x3','float32x3','float32x3','float32x4'],[0,12,24,36,48])}];
    const grass=[{arrayStride:40,stepMode:'instance',
      attributes:attributes(['float32x4','float32x3','float32x3'],[0,16,28])}];
    const depthStencil={format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'};
    const depth=device.createRenderPipelineAsync({
      label:'Mapa de profundidad',layout:lightLayout,
      vertex:{module:rig,entryPoint:'depthVertex',buffers:animal},depthStencil
    });
    const pass=(module,vert,frag,buffers,over,blend)=>device.createRenderPipelineAsync({
      label:vert,layout,
      vertex:{module,entryPoint:vert,buffers},
      fragment:{module,entryPoint:frag,targets:[{format,blend}]},
      primitive:{topology:buffers===grass||buffers===strands?'triangle-strip':'triangle-list'},
      multisample:{count:over?4:1},depthStencil:over?depthStencil:undefined
    });
    const alpha={srcFactor:'one',dstFactor:'one-minus-src-alpha'};
    const [shadow,body,outline,hair,meadow,behind,front]=await Promise.all([depth,
      pass(coat,'bodyVertex','bodyColor',animal,true),
      pass(coat,'lineVertex','lineColor',animal,true),
      pass(rig,'fiberVertex','fiberColor',strands,true),
      pass(scene,'floorVertex','floorColor',[],false),
      pass(scene,'groundGrass','grassColor',grass,false,{color:alpha,alpha}),
      pass(scene,'overGrass','grassColor',grass,true,{
        color:{srcFactor:'dst-alpha',dstFactor:'one-minus-src-alpha'},
        alpha:{srcFactor:'zero',dstFactor:'one'}
      })
    ]);
    return {pose,maps,shadow,body,outline,hair,meadow,behind,front};
  }

  function surface(device,format) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=small;
    const context=canvas.getContext('webgpu');
    if(!context) throw Error('Este navegador no dispone de lienzo WebGPU');
    context.configure({device,format,alphaMode:'premultiplied'});
    return {canvas,view:()=>context.getCurrentTexture().createView()};
  }

  function renderer(device,format,pipeline) {
    const figure=surface(device,format);
    const floor=surface(device,format);
    const data=new Float32Array(frameSize/4);
    const pads=data.subarray(14*4,frameVectors*4);
    const uniforms=device.createBuffer({size:frameSize,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
    const pose=device.createBindGroup({layout:pipeline.pose,entries:[{binding:0,resource:{buffer:uniforms}}]});
    const shadow=device.createTexture({
      size:[shadowSize,shadowSize],format:'depth24plus',
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
    }).createView();
    const linear={minFilter:'linear',magFilter:'linear'};
    const resources=[
      shadow,device.createSampler({...linear,compare:'less-equal'}),
      uploadTexture(device,IB.canopyTexture(),256,1),
      uploadTexture(device,IB.brushTexture(),128,3),
      device.createSampler({...linear,addressModeU:'repeat',addressModeV:'repeat',mipmapFilter:'linear'}),
      uploadTexture(device,IB.daubTexture(),256,3)
    ];
    const maps=device.createBindGroup({layout:pipeline.maps,entries:resources.map((resource,binding)=>({binding,resource}))});
    // El antialiasing reserva cuatro muestras de color y profundidad por píxel.
    // Al pasar a combate o a calidad reducida basta con superficies de 448 px.
    let color,depth;
    function resize(size) {
      if(color?.width===size) return;
      color?.destroy();
      depth?.destroy();
      for(const {canvas} of [figure,floor]) {
        if(canvas.width!==size) canvas.width=canvas.height=size;
      }
      const layer=fmt=>device.createTexture({size:[size,size],format:fmt,sampleCount:4,
        usage:GPUTextureUsage.RENDER_ATTACHMENT});
      color=layer(format);
      depth=layer('depth24plus');
    }
    const animals=new Map(),meadows=new Map();
    function model(species,age) {
      const key=species+age;
      if(!animals.has(key)) {
        if(animals.size===4) {
          const first=animals.keys().next().value;
          const old=animals.get(first);
          old.verts.destroy();
          old.faces.destroy();
          old.hairs?.destroy();
          animals.delete(first);
        }
        animals.set(key,uploadAnimal(device,species,age));
      }
      return animals.get(key);
    }
    function blades(species) {
      if(!meadows.has(species)) {
        const field=IB.grassField(species);
        meadows.set(species,{buffer:staticBuffer(device,field,GPUBufferUsage.VERTEX),count:field.length/10});
      }
      return meadows.get(species);
    }
    const clear={loadOp:'clear',clearValue:[0,0,0,0]};
    const depthClear={depthLoadOp:'clear',depthClearValue:1};

    return (ctx,species,age,s)=>{
      const m=model(species,age);
      m.animate(s);
      const env=s.environment;
      if(env) env.pads=IB.groundPads(s,true);
      const low=env?.low||env?.compact;
      const resolution=low?small:full;
      resize(resolution);
      const count=low?m.low:m.full;
      const first=low?m.full:0;
      const density=env?.compact?.34:env?.low?1:1.88;
      const w=Math.min(resolution,Math.max(1,Math.ceil(s.w*density)));
      const h=Math.min(resolution,Math.max(1,Math.ceil((s.h-(env?.top||0))*density)));
      const field=env?.target&&!env.compact?blades(species):null;
      writeFrame(data,pads,s,age,m.matrices,w,h,resolution);
      device.queue.writeBuffer(uniforms,0,data);

      const encoder=device.createCommandEncoder();
      function drawAnimal(pass,mode) {
        pass.setPipeline(mode);
        pass.setBindGroup(0,pose);
        pass.setVertexBuffer(0,m.verts);
        pass.setIndexBuffer(m.faces,m.format);
        pass.drawIndexed(count,1,first);
      }
      function drawGrass(pass,mode) {
        if(!field) return;
        pass.setPipeline(mode);
        pass.setVertexBuffer(0,field.buffer);
        pass.draw(8,field.count);
      }
      const light=encoder.beginRenderPass({label:'Sombra',colorAttachments:[],
        depthStencilAttachment:{view:shadow,...depthClear,depthStoreOp:'store'}});
      drawAnimal(light,pipeline.shadow);
      light.end();

      const actor=encoder.beginRenderPass({label:'Criatura',
        colorAttachments:[{view:color.createView(),resolveTarget:figure.view(),...clear,storeOp:'discard'}],
        depthStencilAttachment:{view:depth.createView(),...depthClear,depthStoreOp:'discard'}});
      actor.setBindGroup(1,maps);
      drawAnimal(actor,pipeline.body);
      if(!low && IB.painted) actor.draw(m.tipCount,1,m.tipStart);
      actor.setPipeline(pipeline.outline);
      actor.drawIndexed(count,1,first);
      if(!low && m.hairs && !IB.painted) {
        actor.setPipeline(pipeline.hair);
        actor.setVertexBuffer(0,m.hairs);
        actor.draw(6,m.strands);
      }
      drawGrass(actor,pipeline.front);
      actor.end();

      if(env?.target) {
        const ground=encoder.beginRenderPass({label:'Terreno',
          colorAttachments:[{view:floor.view(),...clear,storeOp:'store'}]});
        ground.setViewport(0,resolution-h,w,h,0,1);
        ground.setBindGroup(0,pose);
        ground.setBindGroup(1,maps);
        ground.setPipeline(pipeline.meadow);
        ground.draw(3);
        drawGrass(ground,pipeline.behind);
        ground.end();
      }
      device.queue.submit([encoder.finish()]);

      // Separar el terreno conserva la máscara alfa que detecta las caricias.
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(figure.canvas,0,0,ctx.canvas.width,ctx.canvas.height);
      if(env?.target) {
        if(env.compact) IB.smallShadow(s,floor.canvas,w,h);
        else env.target.drawImage(floor.canvas,0,resolution-h,w,h,0,env.top,s.w,s.h-env.top);
      }
    };
  }

  IB.createWildlifeGPU=async device=>{
    const format=navigator.gpu.getPreferredCanvasFormat();
    const pipeline=await pipelines(device,format);
    return renderer(device,format,pipeline);
  };
})();

// Compilar sin bloquear la partida. Si el dispositivo se pierde o rechaza
// algún recurso, el próximo fotograma conserva el estado y usa WebGL 2.
(function(){
  // Solo los modelos clásicos usan WebGPU. Los espíritus y
  // los bocetos pueden usar WebGL 2 sin reservar un segundo dispositivo.
  let device,render,ready;
  function prepare() {
    return ready ??= start().catch(error=>{stop(error);return false;});
  }
  const gpu=IB.gpu={
    draw:null,stop,prepare,
    get ready(){return prepare();},
    get available(){return !!render;},
    toggle(){
      if(!render) return;
      gpu.draw=gpu.draw?null:render;
      gpu.onChange?.();
    }
  };
  function stop(reason) {
    const old=device;
    device=render=gpu.draw=null;
    old?.destroy();
    if(reason) console.warn('Se usará el motor compatible.',reason);
    gpu.onChange?.();
  }
  async function start() {
    const choice=new URLSearchParams(location.search).get('gpu');
    if(!navigator.gpu || choice==='webgl') return false;
    const adapter=await navigator.gpu.requestAdapter();
    if(!adapter) return false;
    // Evitar la rasterización de pelo y sombras en CPU salvo en pruebas.
    if(choice!=='webgpu' && (adapter.info?.isFallbackAdapter || adapter.isFallbackAdapter)) return false;
    const active=device=await adapter.requestDevice();
    active.lost.then(info=>{
      if(device===active) stop(info.message);
    });
    active.addEventListener('uncapturederror',event=>{
      if(device===active) stop(event.error.message);
    });
    active.pushErrorScope('validation');
    const draw=await IB.createWildlifeGPU(active);
    const error=await active.popErrorScope();
    if(error) throw error;
    if(device!==active) return false;
    gpu.draw=render=draw;
    gpu.onChange?.();
    return true;
  }
})();
