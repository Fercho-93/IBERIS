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
    out float wrap;
    flat out float material;
    void main() {
      mat4 skin=bones[int(joints.x)]*(1.-joints.z)+bones[int(joints.y)]*joints.z;
      float c=cos(yaw), s=sin(yaw);
      mat3 rotation=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
      world=rotation*(skin*vec4(point,1.)).xyz*zoom;
      world.y=max(-clearance,world.y);
      n=rotation*mat3(skin)*normal;
      wrap=smoothstep(.22,.75,abs(normal.z));
      rest=point;
      color=pigment;
      material=kind;
      vec3 sun=normalize(vec3(-.54,.81,.54));
      vec3 right=normalize(cross(vec3(0,1,0),sun));
      vec3 p=world-vec3(0.,195.,0.);
      lightPos=vec3(dot(p,right),dot(p,cross(sun,right)),-dot(p,sun))/380.;
      float perspective=1.+world.z*.00026;
      vec3 camera=vec3(world.x*perspective,(world.y-.105*world.z)*perspective-240.,-world.z*.69);
      gl_Position=vec4(depthPass ? lightPos : camera/312.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 n,rest,color,world,lightPos;
    in float wrap;
    flat in float material;
    uniform highp sampler2DShadow shadowMap;
    uniform vec3 tint;
    uniform bool depthPass;
    out vec4 pixel;
    float hash(vec3 p) {
      p=fract(p*vec3(.1031,.11369,.13787));
      p+=dot(p,p.yzx+19.19);
      return fract((p.x+p.y)*p.z);
    }
    float noise(vec3 p) {
      vec3 f=fract(p); f=f*f*(3.-2.*f);
      vec3 a=floor(p);
      vec3 u=vec3(1,0,0),v=u.zxy,w=u.yzx;
      return mix(mix(mix(hash(a),hash(a+u),f.x),mix(hash(a+v),hash(a+u+v),f.x),f.y),
        mix(mix(hash(a+w),hash(a+w+u),f.x),mix(hash(a+w+v),hash(a+1.),f.x),f.y),f.z);
    }
    float spots(vec2 p) {
      vec2 cell=floor(p);
      vec2 jitter=vec2(hash(vec3(cell,1)),hash(vec3(cell,6)))-.5;
      float r=length(fract(p)-.5-jitter*.54);
      return (1.-smoothstep(.15,.26,r)) * smoothstep(.08,.27,hash(vec3(cell,9)));
    }
    void main() {
      if(depthPass){ pixel=vec4(1);return; }
      vec3 N=normalize(n), L=normalize(vec3(-.54,.81,.54)), V=normalize(vec3(0,.105,1));
      vec3 p=rest, base=color;
      float fuzz=noise(p*vec3(.88,.16,.64)+.9*noise(p*.27));
      float mottle=noise(p*.094);
      if(material==1.) {
        vec2 uv=vec2(p.z+.38*abs(p.x),p.y+.15*abs(p.x))/vec2(19,23);
        float mark=spots(uv+.26*mottle+.14*fuzz);
        float front=spots(p.xy/vec2(16,21)+.18*mottle+.14*fuzz);
        mark=mix(mark,front,wrap);
        float belly=(1.-smoothstep(149.,196.,p.y))*smoothstep(90.,148.,p.y);
        belly=max(belly,(1.-smoothstep(12.,38.,abs(p.x)))*smoothstep(109.,148.,p.z));
        base=mix(base,vec3(.98,.86,.67),belly*.88);
        base=mix(base,vec3(.115,.073,.047),mark*.95);
      }
      if(material==9.) {
        float stripes=sin(abs(p.x)*.52+p.y*.095+4.4*mottle+1.6*fuzz);
        base*=1.-.7*smoothstep(.34,.91,stripes)*smoothstep(306.,350.,p.y);
      }
      if(material==3.) base*=.74+.44*noise(p*.16+1.6*mottle);
      if(material==4.) {
        float lines=sin(p.y*.55+p.z*.17+6.*mottle+1.1*fuzz);
        base*=.64+.5*mottle+.18*lines;
      }
      if(material==8.) {
        float r=length(vec2(abs(p.x)-42.,p.y-302.));
        base*=.84+.23*sin(.46*r+3.*mottle+fuzz);
        base*=1.-.41*smoothstep(42.,66.,r);
      }
      if(material==5.) base*=.68+.55*noise(p*.56);
      float glossy=float(material==5. || material==6. || material==7.);
      float tuft=1.-glossy;
      base*=1.+tuft*(.48*(fuzz-.5)+.28*(mottle-.5));
      float ndl=dot(N,L);
      vec3 uvw=lightPos*.5+.5;
      uvw.z-=.0028+.002*(1.-max(0.,ndl));
      float lit=0.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++)
        lit+=texture(shadowMap,uvw+vec3(float(x),float(y),0.)/768.)/9.;
      vec3 light=mix(vec3(.44,.35,.32),vec3(.71,.76,.83),.5+.5*N.y);
      light+=vec3(.57,.53,.45)*max(0.,ndl*.78+.22)*lit;
      light*=mix(.67,1.,smoothstep(0.,68.,world.y));
      float rim=pow(1.-max(0.,dot(N,V)),3.)*max(0.,dot(N,normalize(vec3(.7,.55,-.7))));
      float shine=pow(max(0.,dot(N,normalize(L+V))),mix(14.,42.,glossy));
      vec3 rgb=base*light+vec3(1.,.86,.63)*rim*.34+shine*lit*mix(.032,.24,glossy);
      pixel=vec4(material==10. ? base : rgb*tint,1.);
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
    const tint=uniform('tint');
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
      ctx.clearRect(0,0,832,832);
      ctx.drawImage(canvas,0,0,832,832);
    };
  }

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
