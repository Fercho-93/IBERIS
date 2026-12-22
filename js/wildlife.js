// Un contexto WebGL compartido por los actores. El resultado se compone
// con el paisaje y los efectos del juego en el mismo fotograma.
(function () {
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 pigment;
    layout(location=3) in float kind;
    layout(location=4) in vec3 joints;
    uniform mat4 bones[48];
    uniform float yaw;
    uniform float zoom;
    uniform float clearance;
    uniform bool depthPass;
    out vec3 n,rest,color,world,lightPos;
    flat out float material;
    void main() {
      mat4 skin=bones[int(joints.x)]*(1.-joints.z)+bones[int(joints.y)]*joints.z;
      float c=cos(yaw), s=sin(yaw);
      mat3 rotation=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
      world=rotation*(skin*vec4(point,1.)).xyz*zoom;
      world.y=max(-clearance,world.y);
      // Inversa traspuesta salvo el determinante, que desaparece al
      // normalizar. Conserva el relieve al flexionar una articulación.
      mat3 normals=mat3(cross(skin[1].xyz,skin[2].xyz),
        cross(skin[2].xyz,skin[0].xyz),cross(skin[0].xyz,skin[1].xyz));
      n=rotation*normals*normal;
      rest=point;
      color=pigment;
      material=kind;
      vec3 sun=normalize(vec3(-.54,.81,.54));
      vec3 right=normalize(cross(vec3(0,1,0),sun));
      vec3 p=world-vec3(0.,195.,0.);
      lightPos=vec3(dot(p,right),dot(p,cross(sun,right)),-dot(p,sun))/380.;
      float perspective=1.+world.z*.00026;
      vec3 camera=vec3(world.x*perspective,(world.y-.105*world.z)*perspective-240.,-(world.z+.105*world.y)*.69);
      gl_Position=vec4(depthPass ? lightPos : camera/312.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 n,rest,color,world,lightPos;
    flat in float material;
    uniform highp sampler2DShadow shadowMap;
    uniform vec3 tint;
    uniform highp sampler3D fiber;
    uniform bool depthPass;
    out vec4 pixel;
    ${IB.faceShader}
    // Sombras con borde suave y luz rebotada desde el suelo.
    float visibility(float diffuse) {
      vec3 uvw=lightPos*.5+.5;
      uvw.z-=.0038+.004*(1.-max(0.,diffuse));
      float lit=0.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++)
        lit+=texture(shadowMap,uvw+vec3(float(x),float(y),0.)*1.6/768.)/9.;
      return lit;
    }
    void main() {
      if(depthPass){ pixel=vec4(1);return; }
      vec3 N=normalize(n), L=normalize(vec3(-.54,.81,.54)), V=normalize(vec3(0,.105,1));
      vec3 base=color;
      // Grano muy corto en el espacio del pelo. Con mipmaps desaparece
      // en los retratos pequeños en lugar de parpadear al caminar.
      vec3 hair=rest*vec3(.007,.0022,.0061);
      hair.y+=.07*length(hair.xz);
      float grain=texture(fiber,hair).r-.5;
      float velvet=texture(fiber,hair*.39).r-.5;
      if(material==11.) base=lynx(color);
      if(material==12.) base=calf(color);
      if(material==13.) base=owl(color);
      if(material==4.) base=plumage(color,rest);
      if(material==8.) {
        vec2 p=vec2(abs(rest.x)-90.,rest.z-21.);
        float dots=oval(p,vec2(36.,-26.),vec2(10.,10.));
        dots=max(dots,oval(p,vec2(51.,7.),vec2(10.,11.)));
        dots=max(dots,oval(p,vec2(34.,38.),vec2(8.,8.)));
        float scallop=p.x-.33*p.y-8.*cos((p.y+.24*p.x)*.158);
        float band=smoothstep(69.,76.,scallop)*(1.-smoothstep(87.,95.,scallop));
        float tips=smoothstep(121.,142.,scallop);
        base=mix(base,vec3(.785,.491,.254),tips*.76);
        base=mix(base,vec3(.967,.719,.435),band*.9);
        base=mix(base,vanilla,dots*.91);
      }
      if(material==1. || material==2.) {
        vec2 p=vec2(rest.z,rest.y-158.-34.*focus.z);
        vec2 a=vec2(abs(rest.x),p.y);
        float mark;
        if(material==1.) {
          // Grupos separados en la grupa y en los flancos.
          mark=oval(p,vec2(-127.,40.),vec2(12.,10.));
          mark=max(mark,oval(p,vec2(-104.,59.),vec2(8.,7.)));
          mark=max(mark,oval(p,vec2(-82.,42.),vec2(10.,11.)));
          mark=max(mark,oval(p,vec2(-52.,25.),vec2(9.,10.)));
          mark=max(mark,oval(p,vec2(-33.,48.),vec2(9.,8.)));
          mark=max(mark,oval(p,vec2(-14.,19.),vec2(13.,12.)));
          mark=max(mark,oval(p,vec2(-35.,-9.),vec2(7.,7.)));
          mark=max(mark,oval(p,vec2(-2.,-17.),vec2(9.,8.)));
          mark=max(mark,oval(p,vec2(11.,52.),vec2(11.,10.)));
          mark=max(mark,oval(p,vec2(37.,27.),vec2(7.,8.)));
          mark=max(mark,oval(p,vec2(69.,47.),vec2(12.,10.)));
          mark=max(mark,oval(vec2(abs(rest.x),rest.z),vec2(26.,-84.),vec2(9.,13.))*smoothstep(45.,61.,p.y));
          mark=max(mark,oval(vec2(abs(rest.x),rest.z),vec2(17.,-21.),vec2(7.,11.))*smoothstep(45.,61.,p.y));
          mark=max(mark,oval(a,vec2(23.,17.),vec2(8.,9.))*(1.-smoothstep(-170.,-158.,p.x)));
        } else {
          p.x+=p.x<0.?92.:-72.;
          mark=oval(p,vec2(-15.,2.),vec2(9.,10.));
          mark=max(mark,oval(p,vec2(14.,10.),vec2(8.,8.)));
          mark=max(mark,oval(p,vec2(8.,-20.),vec2(7.,7.)));
          mark=max(mark,oval(p,vec2(-11.,-41.),vec2(6.,6.)));
          mark*=smoothstep(53.,69.,a.x);
        }
        base=mix(base,vec3(.503,.209,.101),.95*mark);
        if(material==2. && rest.y<4.) {
          bool fore=rest.z>0.;
          vec2 paw=vec2(abs(abs(rest.x)-(fore?45.:50.)),rest.z-(fore?84.:-101.));
          float pad=oval(paw,vec2(0.,2.),vec2(14.,11.));
          pad=max(pad,oval(paw,vec2(0.,24.),vec2(4.5,6.)));
          pad=max(pad,oval(paw,vec2(12.,20.),vec2(4.5,5.5)));
          base=mix(base,vec3(.736,.327,.246),pad);
        }
      }
      float diffuse=dot(N,L), lit=visibility(diffuse);
      float bounce=.5+.5*N.y;
      vec3 light=mix(vec3(.666,.486,.486),vec3(.872,.836,.88),bounce);
      float softness=smoothstep(-.44,1.,diffuse);
      light+=vec3(.344,.329,.265)*softness*(.35+.65*lit);
      light*=mix(.722,1.,smoothstep(0.,55.,world.y));
      light*=mix(vec3(.869,.807,.784),vec3(1.),lit);
      float rim=pow(1.-clamp(dot(N,V),0.,1.),2.7)*smoothstep(-.55,.65,N.y+.33*N.x);
      float sheen=pow(max(0.,dot(N,normalize(L+V))),12.);
      float edge=pow(1.-clamp(dot(N,V),0.,1.),4.);
      vec3 rgb=base*light+vec3(1.,.839,.587)*(rim*.41+sheen*lit*.078)+vec3(.086,.048,.03)*edge;
      if(material>=11. && color.z>.3) {
        float mask=(1.-smoothstep(.53,1.04,abs(color.x)))*smoothstep(.32,.85,color.z);
        rgb=mix(rgb,base*(.4+.6*light)+vec3(.018,.012,.008)*sheen,mask*.89);
      }
      float textureWeight=material>=11. ? .62 : 1.;
      rgb*=1.+textureWeight*(.111*grain+.084*velvet);
      pixel=vec4(rgb*tint,1.);
    }`;
  IB.wildlifeShaders={vertex,fragment};

  function pipeline(canvas,gl) {
    const program=gl.createProgram();
    function compile(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,vertex);
    compile(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform=name=>gl.getUniformLocation(program,name);
    const bones=uniform('bones[0]'), yaw=uniform('yaw'), zoom=uniform('zoom'), pass=uniform('depthPass');
    const clearance=uniform('clearance');
    const tint=uniform('tint'), expression=uniform('expression'), focus=uniform('focus');
    const fibers=new Uint8Array(64**3);
    let seed=329;
    for(let i=0;i<fibers.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      fibers[i]=seed>>>24;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,fibers);
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(uniform('fiber'),1);
    gl.activeTexture(gl.TEXTURE0);
    const shadow=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,shadow);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,768,768);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Sombra 3D no disponible');
    gl.enable(gl.DEPTH_TEST);
    const models=new Map();
    function upload(key,species,stage) {
      const model=species==='buho'?IB.owl3D(stage):IB.mammal3D(species==='toro',stage);
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      function buffer(target,data) {
        const buf=gl.createBuffer();
        gl.bindBuffer(target,buf);
        gl.bufferData(target,data,gl.STATIC_DRAW);
        return buf;
      }
      const verts=buffer(gl.ARRAY_BUFFER,model.vertices), idx=buffer(gl.ELEMENT_ARRAY_BUFFER,model.indices);
      let offset=0;
      [3,3,3,1,3].forEach((size,i)=>{
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,size,gl.FLOAT,false,52,offset);
        offset+=size*4;
      });
      const {animate,matrices}=model;
      const item={vao,animate,matrices,count:model.indices.length,dispose(){
        gl.deleteVertexArray(vao);
        gl.deleteBuffer(verts);
        gl.deleteBuffer(idx);
      }};
      if (models.size>=4) {
        const oldest=models.keys().next().value;
        models.get(oldest).dispose();
        models.delete(oldest);
      }
      models.set(key,item);
      return item;
    }
    return (ctx,species,stage,s)=>{
      const key=species+stage;
      const model=models.get(key) || upload(key,species,stage);
      model.animate(s);
      gl.bindVertexArray(model.vao);
      gl.uniformMatrix4fv(bones,false,model.matrices);
      const joy=Math.max(s.joy*(1-s.tuck),s.pet,s.jump*.72,s.prick*.83);
      const sad=s.concern*(1-s.pet)*(1-s.tuck);
      const open=Math.max(joy*.64,s.chew*(.52+.48*Math.sin(s.actionTime*19)));
      gl.uniform4f(expression,s.blink,joy,sad,open);
      gl.uniform3f(focus,s.eyeX||0,s.eyeY||0,stage==='cria'?0:stage==='joven'?.55:1);
      gl.uniform1f(yaw,s.yaw+(s.orbit||0));
      gl.uniform1f(zoom,s.owl?1-.19*s.spread:1);
      gl.uniform1f(clearance,480*s.flight/s.size);
      if (s.light==='noche') gl.uniform3f(tint,.71,.79,.97);
      else if (s.light==='dorado') gl.uniform3f(tint,1.08,.94,.81);
      else gl.uniform3f(tint,1,1,1);
      gl.bindTexture(gl.TEXTURE_2D,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.viewport(0,0,768,768);
      gl.uniform1i(pass,1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,shadow);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1i(pass,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(canvas,0,0,ctx.canvas.width,ctx.canvas.height);
    };
  }

  // Misma transformación que en el sombreador. Se usa para dirigir la
  // mirada desde el centro de la cara y situar las sombras de las pisadas.
  IB.projectAnimal=(s,[x,y,z])=>{
    const a=s.yaw+(s.orbit||0), c=Math.cos(a), b=Math.sin(a);
    const zoom=s.owl?1-.19*s.spread:1;
    const depth=(z*c-x*b)*zoom;
    const scale=s.size/480*zoom*(1+.00026*depth);
    return {x:s.x+scale*(x*c+z*b),y:s.ground-s.flight-scale*(y-.105*(z*c-x*b))};
  };

  let canvas,gl,render,disabled=false;
  IB.drawAnimal3D=(ctx,species,stage,s)=>{
    if (disabled) return false;
    try {
      if (!canvas) {
        canvas=document.createElement('canvas');
        canvas.width=canvas.height=640;
        gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
        if (!gl) { disabled=true; return false; }
        canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
        canvas.addEventListener('webglcontextrestored',()=>{ render=null; });
      }
      if (gl.isContextLost()) return false;
      render ??= pipeline(canvas,gl);
      render(ctx,species,stage,s);
      return true;
    } catch (error) {
      console.warn('Se usará el dibujo articulado.',error);
      disabled=true;
      return false;
    }
  };
})();
