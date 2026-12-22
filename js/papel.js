// Tinta sobre relieve. Una cámara ortográfica evita que se agranden
// los hocicos. Matrices, profundidad y oclusión se resuelven en la GPU.
(function(){
  const vertex=`#version 300 es
    layout(location=0) in vec3 rest;
    layout(location=1) in vec4 joints;
    layout(location=2) in vec4 weights;
    uniform mat4 bone[32];
    uniform vec4 projection;
    out vec2 atlas;
    out vec3 world;
    void main() {
      mat4 m=bone[int(joints.x)]*weights.x+bone[int(joints.y)]*weights.y+
             bone[int(joints.z)]*weights.z+bone[int(joints.w)]*weights.w;
      world=(m*vec4(rest,1.)).xyz;
      atlas=rest.xy;
      gl_Position=vec4((world.xy-projection.xy)*projection.zw,-world.z/500.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D ink;
    uniform sampler2D mask;
    uniform vec4 cell;
    uniform vec4 eye[2];
    uniform vec2 angle;
    uniform vec3 gaze;
    uniform vec3 lid;
    uniform float night;
    uniform vec3 light;
    in vec2 atlas;
    in vec3 world;
    out vec4 paint;
    void main() {
      vec2 uv=(atlas-cell.xy+.5)/cell.zw;
      float opacity=texture(mask,uv).r;
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      if(opacity<.22) discard;
      // Luz difusa muy tenue sobre el pigmento. El valor y el trazo
      // originales de los ojos se conservan al girar.
      float key=dot(n,vec3(-.44,-.7,.56));
      float shade=.947+.046*smoothstep(-.4,.51,key)+.024*smoothstep(.55,1.,key);
      vec3 color=texture(ink,uv).rgb*shade;
      // Evitar la orla de papel del filtrado bilineal al salir a la hierba.
      vec2 texel=1./cell.zw;
      float left=texture(mask,uv-vec2(texel.x,0.)).r;
      float right=texture(mask,uv+vec2(texel.x,0.)).r;
      float top=texture(mask,uv-vec2(0.,texel.y)).r;
      float bottom=texture(mask,uv+vec2(0.,texel.y)).r;
      float edge=1.-min(min(left,right),min(top,bottom));
      vec3 inner=texture(ink,uv+.92*vec2(right-left,bottom-top)*texel).rgb;
      color=mix(color,min(inner,color)*.84,edge);
      opacity=smoothstep(.22,.96,opacity);
      for(int i=0;i<2;i++){
        vec2 d=atlas-eye[i].xy;
        float a=angle[i],c=cos(a),s=sin(a);
        vec2 p=mat2(c,-s,s,c)*d/eye[i].zw;
        float r=length(p);
        if(r<1.17) {
          vec2 offset=gaze.xy*eye[i].zw*.101*(1.-smoothstep(.3,1.,r));
          color=texture(ink,uv-offset/cell.zw).rgb;
          if(gaze.z>.001){
            float arc=.2-.36*p.x*p.x;
            float rim=1.-smoothstep(.96,1.15,r);
            float pen=1.-smoothstep(.06,.22,abs(p.y-arc));
            vec3 closed=mix(lid*(.94+.08*p.y),vec3(.16,.095,.105),pen);
            float closure=smoothstep(.0,.11,gaze.z)*smoothstep(1.-gaze.z,1.1-gaze.z,abs(p.y-arc)+.1);
            color=mix(color,closed,closure*rim);
          }
        }
      }
      // Los puntos de luz pertenecen al material y se mueven con él.
      float gold=smoothstep(.33,.64,color.r-color.b);
      float ivory=smoothstep(.64,.95,min(color.r,color.g));
      color+=light.x*gold*vec3(.21,.17,.045);
      color+=light.y*ivory*vec3(.16,.18,.26);
      color+=light.z*gold*vec3(.46,.29,.12);
      color*=mix(vec3(1.),vec3(.68,.74,.94),night);
      paint=vec4(color*opacity,opacity);
    }`;
  const eyes={
    lince:[
      [[191,276,24,11,.75],[244,288,16,6.6,-.84]],
      [[44.5,667,12,4,.93],[85,658,18,8,-.81]],
      [[87,949,7.3,2.4,.93],[115,944,13,4.7,-.69]]],
    buho:[
      [[607,159,22,18,.59],[669,158,20,13,-1]],
      [[651,574,22,10,.52],[699,566,19,7,-.98]],
      [[545,900,17,12,.46],[590,898,16,12,-.75]]],
    toro:[
      [[1020,239.5,30,12.5,.57],[1099,245,22,8.5,-.88]],
      [[947,634,13.5,4,.79],[995,633,18.5,5.25,-.52]],
      [[953,982,10,3,.72],[989,972,16,5.1,-.58]]]
  };
  const lids={lince:[1,.875,.655],buho:[1,.89,.73],toro:[.95,.76,.53]};

  function create(surface) {
    const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:true,powerPreference:'low-power'});
    if(!gl) return null;
    const program=gl.createProgram();
    function attach(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc={};
    for(const key of ['projection','bone','cell','mask','ink','eye','angle','lid','gaze','night','light'])
      loc[key]=gl.getUniformLocation(program,key);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.uniform1i(loc.mask,1);
    gl.uniform1i(loc.ink,0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    const vbo=gl.createBuffer(),ibo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===0?3:4,gl.FLOAT,false,44,[0,12,28][i]);
    }
    for(let i=0;i<2;i++) {
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const field of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,field,gl.CLAMP_TO_EDGE);
      for(const field of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D,field,gl.LINEAR);
    }

    // Subir solo la celda visible y compartir los buffers con Cuidar.
    const sample=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const cache=new Map();
    let current=null;
    function load(name,form) {
      const id=name+form;
      if(current?.id===id) return;
      const [x,y,w,h,base]=IB.papelMesh.cells[name][form];
      let data=cache.get(id);
      if(!data) {
        sample.canvas.width=w;
        sample.canvas.height=h;
        sample.drawImage(sheet,x,y,w,h,0,0,w,h);
        const pixels=sample.getImageData(0,0,w,h).data;
        data={id,pixels,...IB.papelMesh.build(name,form,pixels)};
        if(cache.size>=3) cache.delete(cache.keys().next().value);
        cache.set(id,data);
      }
      gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(data.pixels.buffer));
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,data.coverage);
      const k=392/Math.max(w,h);
      gl.uniform4f(loc.projection,x+w*.5,base-166/k,k/230,-k/230);
      gl.uniform4f(loc.cell,x,y,w,h);
      const [left,right]=eyes[name][form];
      gl.uniform4fv(loc.eye,[...left.slice(0,4),...right.slice(0,4)]);
      gl.uniform2f(loc.angle,left[4],right[4]);
      gl.uniform3fv(loc.lid,lids[name]);
      current=data;
    }
    return (name,form,s)=>{
      if(gl.isContextLost()) return false;
      gl.viewport(0,0,surface.width,surface.height);
      load(name,form);
      gl.uniformMatrix4fv(loc.bone,false,current.pose(s));
      gl.uniform3f(loc.gaze,s.lookX,s.lookY,s.blink);
      gl.uniform1f(loc.night,s.night||0);
      const {action:a,pulse}=s;
      const heat=a>.37 && a<.81?Math.sin((a-.37)/.44*Math.PI)**2:0;
      gl.uniform3f(loc.light,name==='lince'?pulse*pulse:0,name==='buho'?pulse*pulse:0,
        name==='toro' && form===1?heat:0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,current.indices.length,gl.UNSIGNED_SHORT,0);
      return true;
    };
  }

  // El punto de apoyo se expresa en la misma cámara que la silueta.
  // Durante el salto desaparece primero la sombra bajo los dedos.
  const feet={
    lince1:[[61,52],[280,41]],
    buho2:[[150,32],[215,32]],
    toro0:[[108,45],[241,48]],
    toro1:[[68,63],[163,34,-13],[322,83]]
  };
  function ground(ctx,name,i,s) {
    const id=name+i;
    const flying=id==='lince1' || id==='toro0';
    const u=(s.action-.2)/.56;
    const height=flying?(u>0&&u<1?Math.sin(Math.PI*u)**2:0):s.pulse*.26;
    const width=name==='buho'?98:name==='toro'?149:135;
    const d=IB.dreams.kit(ctx);
    d.shadow(195,366,width-36*height,11-3*height,.34-.16*height);
    for(const [x,r,dy=0] of feet[id]||[]){
      const strike=id==='toro1' && x>300 && s.action<.46;
      const weight=strike?1-Math.sin(s.action/.46*Math.PI):1;
      d.shadow(x,366+dy,r,6,.45*weight*Math.max(0,1-height*5));
    }
  }

  let sheet,surface,render,unavailable=false,lost=false;
  const events=new EventTarget();
  function changeContext(value) {
    lost=value;
    render=null;
    events.dispatchEvent(new Event('change'));
  }
  function preload(){
    if(!sheet) {
      sheet=new Image();
      sheet.onerror=()=>{ unavailable=true; };
      sheet.src=IB.sheet||'img/bocetos.png';
    }
  }
  function draw(ctx,name,form,s) {
    if(unavailable || lost || !IB.papelRigs?.[name]?.[form]) return false;
    preload();
    if(!sheet.naturalWidth || !sheet.complete) return false;
    try {
      if(!surface){
        surface=document.createElement('canvas');
        surface.addEventListener('webglcontextlost',event=>{
          event.preventDefault();
          changeContext(true);
        });
        surface.addEventListener('webglcontextrestored',()=>changeContext(false));
      }
      const resolution=ctx.canvas.width<=448?448:800;
      if(surface.width!==resolution) surface.width=surface.height=resolution;
      render??=create(surface);
      if(!render) { unavailable=true; return false; }
      if(!render(name,form,s)) return false;
    } catch(error) {
      unavailable=true;
      console.warn('Relieve no disponible',error);
      return false;
    }
    if(!s.noShadow) ground(ctx,name,form,s);
    ctx.drawImage(surface,-30,-30,460,460);
    return true;
  }
  IB.papel={draw,preload,events,get ready(){return !!(sheet?.complete && sheet.naturalWidth);},get unavailable(){return unavailable||lost;}};
})();
