// Las tres direcciones de arte comparten geometría, pose y cámara.
// Se conserva el pigmento en coordenadas de enlace para que la pincelada
// se mueva con el pelaje al girar y para que no se deslice sobre la piel.
(function(){
  IB.briznas=IB.briznas||{};
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 pigment;
    layout(location=3) in float kind;
    layout(location=4) in vec3 joints;
    uniform mat4 bones[48];
    uniform vec3 camera;
    out vec3 rest,world,n,color;
    flat out float material;
    void main() {
      float weight=joints.z/255.;
      mat4 m=bones[int(joints.x)]*(1.-weight)+bones[int(joints.y)]*weight;
      float c=cos(camera.x),s=sin(camera.x);
      mat3 spin=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
      world=spin*(m*vec4(point,1.)).xyz;
      n=spin*(mat3(m)*normal);
      rest=point;
      color=pigment;
      material=kind;
      float y=world.y-camera.y*world.z-170.;
      gl_Position=vec4(vec2(world.x,y)*(1.+world.z*.00021)/camera.z,
        -(world.z+camera.y*world.y)/380.,1.);
    }`;

  const paint=`#version 300 es
    precision highp float;
    uniform sampler2D stroke;
    uniform sampler2D habitat;
    uniform vec3 field;
    uniform vec3 sun,weather,bounce;
    uniform int style;
    in vec3 rest,world,n,color;
    flat in float material;
    out vec4 paint;
    uniform vec3 gaze;
    uniform vec4 expression;
    float inside(float x){ return 1.-smoothstep(-.68,.68,x); }
    float disc(vec2 p,float r){return inside(length(p)-r);}
    // La malla recorta el iris al bajar el párpado. Evaluar la pupila
    // en ese espacio ya comprimido evita aplastarla junto con el brillo.
    vec3 pupilColor(vec3 iris){
      bool owl=expression.w>.5;
      float side=sign(rest.x);
      vec2 p=vec2(abs(rest.x)-38.,rest.y-(owl?204.:209.));
      float shut=clamp(gaze.z,0.,1.);
      if(owl){
        p.x-=side*.83*gaze.x;
        p.y=p.y*(1.-.909*shut)+.58*gaze.y;
      }else{
        p.y=mix(p.y,.48*p.x,.96*shut)-.12*p.x;
      }
      float dim=expression.z;
      vec2 radii=owl?vec2(10.3,11.1)+2.*dim:vec2(7.5+.4*dim,4.7+1.6*dim);
      vec3 ink=owl?vec3(.118,.09,.173):vec3(.196,.102,.133);
      vec3 col=mix(iris,ink,inside((length(p/radii)-1.)*radii.y));
      float spark=disc(p-vec2((owl?-4.:-3.)*side,owl?6.:4.),owl?3.5:2.6);
      float fleck=disc(p-vec2(owl?8.7:4.,owl?-5.7:-4.),owl?1.7:1.15);
      return mix(col,vec3(1.,.98,.87),max(spark,fleck));
    }
    float mark(vec2 v,vec2 a,vec2 b,float w){
      vec2 d=b-a;
      float t=clamp(dot(v-a,d)/dot(d,d),0.,1.);
      return inside(length(v-a-t*d)-w*sin(3.141593*t));
    }
    vec3 lynx(vec3 base,vec3 tone,float tooth){
      float x=abs(rest.x),y=rest.y,z=rest.z;
      vec2 p=vec2(x,y);
      vec3 ink=vec3(.175,.082,.107), honey=vec3(1.,.674,.179);
      vec3 cocoa=vec3(.45,.183,.098),milk=vec3(1.,.928,.748);
      float fore=smoothstep(18.,50.,z);
      vec3 coat=mix(base,honey,.46*smoothstep(151.,241.,y));
      // El moteado recorre también la nuca.
      float angle=atan(x,z);
      vec2 spots=vec2(angle*3.79+.41*sin(y*.13+angle*4.),y*.049+sin(angle*4.3+y*.023)*.38);
      spots.x+=.45*floor(spots.y);
      vec2 st=fract(spots)-.5;
      float blot=length(vec2(st.x+.46*st.y,st.y*1.14));
      float seed=fract(sin(dot(floor(spots),vec2(12.,61.)))*41.);
      float stripe=sin(y*.17+.06*x);
      float dotMask=(1.-smoothstep(.13+.12*seed,.2+.12*seed,blot))*smoothstep(20.,82.,x-z*.67)*smoothstep(.1,.45,seed);
      coat=mix(coat,mix(cocoa,ink,seed),dotMask*(.57+.39*seed));
      if(z<0.) coat=mix(coat,cocoa,.57*smoothstep(.28,.99,stripe)*(1.-smoothstep(0.,49.,x)));
      float chin=inside(y-(188.-.35*x+.0022*x*x+2.6*sin(.27*x)));
      float whisker=inside(length((p-vec2(16.,178.5))*vec2(.55,.95))-16.);
      coat=mix(coat,milk,max(chin*smoothstep(-12.,42.,z),whisker*fore));
      float halo=inside(length((p-vec2(39.,206.+.22*(x-39.)))*vec2(.72,1.))-19.3);
      coat=mix(coat,milk,.96*halo*fore);
      float crown=max(mark(p,vec2(0.,227.),vec2(0.,269.),8.7),
        mark(p,vec2(4.,231.),vec2(26.,259.),5.3));
      crown=max(crown,mark(p,vec2(16.,233.),vec2(38.,246.),4.1));
      coat=mix(coat,ink,fore*crown);
      coat=mix(coat,honey,fore*mark(p,vec2(0.,235.),vec2(0.,262.),4.2));
      float brow=mark(p,vec2(21.,218.),vec2(64.,234.),4.1);
      coat=mix(coat,ink,fore*brow);
      coat=mix(coat,milk,fore*mark(p,vec2(26.,223.),vec2(52.,241.),3.8));
      float filaments=max(mark(p,vec2(15.,190.),vec2(69.,179.),3.2),
        mark(p,vec2(39.,185.),vec2(73.,190.),1.8));
      coat=mix(coat,ink,filaments*fore);
      vec3 col=coat*mix(tone,vec3(1.),.29)*(1.+tooth*.079);
      if(z<32.)return col;
      // El ojo se abre en una almendra. El iris queda siempre bajo el
      // párpado superior y el brillo no se mueve al seguir al jugador.
      vec2 q=vec2(x-36.,y-206.-.255*(x-36.));
      float u=q.x/21.4;
      float open=1.-clamp(gaze.z,0.,1.);
      float arch=max(0.,1.-u*u);
      float lid=(2.8+2.7*expression.y)*arch*(1.-open)-1.4*gaze.y*arch;
      float top=lid+12.*arch*open;
      float bottom=lid-15.5*pow(arch,.72)*open;
      float rim=max(max(q.y-top-3.1,bottom-q.y-1.6),abs(q.x)-22.3);
      float lash=mark(p,vec2(46.,218.),vec2(69.,223.),3.5);
      col=mix(col,ink,max(inside(rim),lash));
      float lens=inside(max(max(q.y-top,bottom-q.y),abs(q.x)-21.3))*smoothstep(.0,.13,open);
      vec2 pupil=vec2(x-34.-sign(rest.x)*gaze.x*4.,y-205.5+gaze.y*3.);
      vec3 iris=mix(vec3(1.,.81,.22),vec3(.52,.153,.031),smoothstep(-13.,7.,pupil.y));
      iris=mix(iris,vec3(1.,.92,.52),.67*disc(pupil-vec2(2.,-9.),4.4));
      // La pupila gana diámetro en penumbra sin arrastrar el brillo.
      iris=mix(iris,ink,inside(length(pupil*vec2(1.29-.22*expression.z,1.))-(9.5+2.2*expression.z)));
      vec3 eye=mix(vec3(1.,.911,.697),ink,disc(pupil,16.3));
      eye=mix(eye,iris,disc(pupil,14.7));
      eye=mix(eye,vec3(1.,.998,.908),disc(pupil-vec2(-4.3*sign(rest.x),5.2),3.22));
      eye=mix(eye,vec3(1.,.925,.67),disc(pupil-vec2(5.1*sign(rest.x),-4.1),1.5));
      col=mix(col,eye,lens);
      float nose=max(y-186.7+.019*x*x,177.1-y+.8*x);
      col=mix(col,ink,inside(nose));
      col=mix(col,vec3(.62,.27,.206),inside(nose+1.6)*smoothstep(177.,186.,y));
      // La línea de los labios sigue la barbilla articulada. Mantener
      // las comisuras juntas al abrir y conservar la unión con la nariz.
      float smile=174.8-3.4*sin(x*.164)+2.9*expression.y*smoothstep(4.,16.,x);
      float jaw=mix(smile,165.+.032*x*x,expression.x*(1.-smoothstep(8.,16.,x)));
      float lips=max(max(y-smile,jaw-y)-1.,x-16.);
      col=mix(col,ink,max(inside(lips),inside(max(x-.8,abs(y-176.)-2.8))));
      float tongue=max(jaw+1.-y,y-169.1+.043*x*x);
      col=mix(col,vec3(.84,.375,.31),inside(tongue)*smoothstep(.59,.98,expression.x));
      float fleck=max(disc(p-vec2(24.,180.),1.7),max(disc(p-vec2(32.,177.),1.1),disc(p-vec2(27.,174.),1.3)));
      return mix(col,cocoa,fleck);
    }

    void main(){
      vec3 N=normalize(n),L=normalize(sun),V=normalize(vec3(0.,.12,1.));
      vec3 halfWay=normalize(L+V);
      bool eye=material==1.,lock=material==2.,horn=material==4.,mask=material==6.;
      float warmth=weather.x, night=weather.y;
      // Dos proyecciones de pincel y mipmaps. El canal fino modela
      // pequeñas irregularidades, el grueso cambia el tono de la base.
      vec3 g=texture(stroke,vec2(rest.x*.009+rest.z*.004,rest.y*.005)).rgb-.5;
      vec3 h=texture(stroke,vec2(rest.z*.011-rest.y*.002,rest.y*.008+rest.x*.004)).rgb-.5;
      vec3 grain=mix(g,h,abs(N.x)*.58);
      float tooth=dot(grain,vec3(.32,.54,.27));
      float relief=(lock||material==7.)?1.4:(mask?.68:1.);
      if(style==0) N=normalize(N+vec3(grain.y,grain.r,grain.b)*.17*relief);
      float up=clamp(N.y*.5+.5,0.,1.);
      float cosL=dot(N,L);
      float facing=max(0.,dot(N,V));
      float edge=pow(1.-min(1.,facing),3.);
      float light=.55*cosL+.45;
      vec3 key=vec3(1.,.945,.84)+warmth*vec3(.08,-.04,-.13);
      vec3 sky=mix(vec3(.82,.77,.84),vec3(.89,.94,1.),up);
      // La sombra bajo los árboles y la luz que rebota en el prado
      // acompañan al personaje sin capturar el entorno en cada giro.
      vec3 ground=texture(habitat,field.xy).rgb;
      vec3 floorLight=bounce*(.25+.75*max(0.,-N.y))*(.5+.72*ground);
      float spec=max(0.,dot(N,halfWay));
      vec3 base=color;
      float sheen=0.;
      float rim=0.;
      if(style==0){
        light+=tooth*.16*relief;
        base*=1.+tooth*.21*relief;
        light=.16*light+.48*smoothstep(.22,.51,light)+.36*smoothstep(.52,.94,light);
        rim=edge*.27+.15*smoothstep(.53,1.,cosL)*smoothstep(.72,1.,1.-facing);
        sheen=pow(spec,12.)*.038;
      } else if(style==1){
        light=.79*smoothstep(.46,.484,light)+.21*smoothstep(.78,.81,light);
        base=mix(vec3(dot(base,vec3(.27,.59,.14))),base,1.16);
        rim=.28*smoothstep(.58,.68,edge);
      } else {
        light=smoothstep(-.19,1.13,light);
        rim=.25*edge;
        sheen=.119*pow(spec,16.)+.035*pow(spec,3.);
      }
      vec3 shade=mix(vec3(.57,.48,.56),sky,.41)+floorLight*.59;
      if(style==1) shade*=vec3(.87,.75,.81);
      if(style==2) shade=shade*.68+vec3(.215,.15,.19);
      vec3 tone=mix(shade,key*1.10,light);
      if(mask) tone=mix(tone,vec3(1.),.38);
      if(horn) sheen+=.19*pow(spec,29.)+.074*edge;
      if(eye) { tone=vec3(.96+.12*light); sheen=.24*pow(spec,83.); rim*=.32; }
      vec3 col=base*tone+key*sheen;
      if(eye || horn || style==2){
        vec3 R=reflect(-V,N);
        vec3 skyProbe=texture(habitat,vec2(.5+.39*R.x,field.z)).rgb;
        vec3 reflection=mix(ground,skyProbe,smoothstep(-.4,.32,R.y));
        col+=reflection*(.025+.055*edge)*(1.-.6*night);
      }
      col+=mix(vec3(1.,.61,.3),vec3(1.,.88,.59),up)*rim*max(.0,dot(N,normalize(vec3(sun.x,.76,-.38))));
      if(material==8.) col=lynx(base,tone,style==0?tooth:0.);
      if(eye) col=pupilColor(col);
      if(material==3.||material==5.) col=base;
      if(material!=5.) {
        col*=vec3(1.,1.-.048*warmth,1.-.11*warmth);
        col*=mix(vec3(1.),vec3(.62,.735,.96),night);
        col+=vec3(.12,.21,.38)*edge*night*up;
        col=mix(col,vec3(.86,.82,.71),weather.z*.5);
      }
      paint=vec4(col,1.);
    }`;

  // Silueta a resolución de pantalla. El límite de profundidad evita
  // delinear cada mechón, y oscurece los encuentros de brazo y tronco.
  const quad=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const finish=`#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D pigment;
    uniform highp sampler2D depth;
    uniform highp sampler3D grade;
    uniform bool economy;
    uniform int style;
    uniform float px;
    out vec4 paint;
    void main(){
      vec4 value=texture(pigment,uv);
      if(value.a==0.){ paint=vec4(0.);return; }
      float z=texture(depth,uv).r;
      float crease=0.,outline=0.,occlusion=0.;
      vec3 bloom=vec3(0.);
      float span=style==1?3.05:1.5;
      for(int i=0;i<4;i++){
        vec2 v=vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.)*px;
        float nearZ=texture(depth,uv+v*span).r;
        outline+=step(.9999,nearZ);
        crease+=smoothstep(.033,.07,nearZ-z);
        float dz=z-(economy?nearZ:texture(depth,uv+v*5.).r);
        occlusion+=smoothstep(.009,.049,dz)*(1.-smoothstep(.095,.21,dz));
        if(!economy && style!=1){
          vec3 adjacent=texture(pigment,uv+v*3.).rgb;
          bloom+=adjacent*smoothstep(.79,.99,dot(adjacent,vec3(.21,.72,.07)));
        }
      }
      vec3 col=value.rgb;
      float mixInk=style==1?.97:style==0?.57:.055;
      col*=1.-min(occlusion,2.)*(style==1?.047:.114);
      col=mix(col,col*.23+vec3(.064,.029,.041),mixInk*min(1.,max(outline,crease*.67)));
      col=texture(grade,(clamp(col,0.,1.)*15.+.5)/16.).rgb;
      paint=vec4(col+bloom*.022,1.);
    }`;

  function program(gl,vert,frag,uniforms) {
    const handle=gl.createProgram();
    const shaders=[];
    function attach(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(handle,shader);
      shaders.push(shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vert);
    attach(gl.FRAGMENT_SHADER,frag);
    gl.linkProgram(handle);
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle)+shaders.map(shader=>gl.getShaderInfoLog(shader)).join(" "));
    return Object.fromEntries([['handle',handle],...uniforms.map(k=>[k,gl.getUniformLocation(handle,k)])]);
  }

  function renderer(surface) {
    const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
    if(!gl) return null;
    const pass=program(gl,vertex,paint,['bones','camera','style','sun','bounce','weather','stroke','gaze','expression','habitat','field']);
    const post=program(gl,quad,finish,['px','depth','pigment','style','grade','economy']);
    const fb=gl.createFramebuffer();
    // Al restaurar el contexto el lienzo mantiene sus dimensiones, pero
    // los nuevos búferes de color y profundidad todavía no tienen espacio.
    let allocated=0;
    const cache=new Map();
    function texture(i,filter) {
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?gl.NEAREST:gl.LINEAR);
      return tex;
    }
    const ink=texture(0,gl.NEAREST),depth=texture(1,gl.NEAREST);
    IB.loadBrush(gl,texture(2,gl.LINEAR_MIPMAP_LINEAR));
    texture(3,gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,5,15,0,gl.RGB,gl.UNSIGNED_BYTE,IB.habitatAtlas);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,16,16,16,0,gl.RGB,gl.UNSIGNED_BYTE,IB.gradeTable());
    function size(n) {
      surface.width=surface.height=n;
      gl.viewport(0,0,n,n);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      for(const [unit,tex,point,format,layout] of [
        [0,ink,gl.COLOR_ATTACHMENT0,gl.RGBA8,gl.RGBA],
        [1,depth,gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT]]){
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.texImage2D(gl.TEXTURE_2D,0,format,n,n,0,layout,unit?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,point,gl.TEXTURE_2D,tex,0);
      }
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Superficie 3D incompleta');
      allocated=n;
    }
    function upload(name) {
      const {vertices,indices,coarse,matrices,animate,bones}=IB.briznas[name]();
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,IB.packSkin(vertices),gl.STATIC_DRAW);
      // Los dos niveles comparten vértices, huesos y materiales. Cambiar
      // el rango de índices no interrumpe la pose ni vuelve a subir la malla.
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength+coarse.byteLength,gl.STATIC_DRAW);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,coarse);
      const formats=[gl.FLOAT,gl.BYTE,gl.UNSIGNED_BYTE,gl.UNSIGNED_BYTE,gl.UNSIGNED_BYTE];
      for(let i=0;i<5;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===3?1:3,formats[i],i===1||i===2,24,[0,12,16,19,20][i]);
      }
      const entry={vao,count:indices.length,offset:indices.byteLength,reduced:coarse.length,
        type:indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,
        matrices:matrices.subarray(0,bones.length*16),animate,bones};
      cache.set(name,entry);
      return entry;
    }
    return (name,s,style,resolution)=>{
      if(gl.isContextLost()) return false;
      if(allocated!==resolution) size(resolution);
      const model=cache.get(name)||upload(name);
      model.animate(s);
      s.onPose?.(model.bones);
      const env=s.env||{};
      gl.bindVertexArray(model.vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pass.handle);
      gl.uniform1i(pass.stroke,2);
      gl.uniform1i(pass.habitat,3);
      const row=name==='buho'?5:name==='toro'?10:0;
      gl.uniform3f(pass.field,.1+.8*(env.u??.5),(row+4.5-3*(env.depth??0))/15,(row+.5)/15);
      gl.uniform1i(pass.style,style);
      const blink=name==='buho'?Math.max(s.blink,s.tuck||0,.65*(s.ruffle||0)):s.blink;
      gl.uniform3f(pass.gaze,s.irisX??s.lookX,s.irisY??s.lookY,blink);
      gl.uniform4f(pass.expression,s.expression?.jaw??s.eat,s.expression?.smile??s.pet,
        s.expression?.pupil??env.night??0,name==='buho'?1:0);
      gl.uniform3f(pass.camera,s.yaw,s.slope??.12,217.5);
      gl.uniform3f(pass.sun,env.sunX??-.59,.94,Math.max(.38,env.sunZ??.67));
      gl.uniform3fv(pass.bounce,env.bounce||[.21,.19,.09]);
      gl.uniform3f(pass.weather,env.warm||0,env.night||0,env.mist||0);
      gl.uniformMatrix4fv(pass.bones,false,model.matrices);
      const coarse=env.coarse || env.low || resolution<=448;
      gl.drawElements(gl.TRIANGLES,coarse?model.reduced:model.count,model.type,coarse?model.offset:0);

      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(post.handle);
      gl.uniform1f(post.px,1/resolution);
      gl.uniform1i(post.style,style);
      gl.uniform1i(post.pigment,0);
      gl.uniform1i(post.depth,1);
      gl.uniform1i(post.grade,4);
      gl.uniform1i(post.economy,resolution<=544);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    };
  }

  let surface,render,failed=false,lost=false;
  const events=new EventTarget();
  function draw(ctx,name,state,style=0) {
    if(failed||lost||!IB.briznas[name]) return false;
    try {
      if(!surface){
        surface=document.createElement('canvas');
        surface.addEventListener('webglcontextlost',event=>{
          event.preventDefault();
          lost=true;
          render=null;
          events.dispatchEvent(new Event('change'));
        });
        surface.addEventListener('webglcontextrestored',()=>{
          lost=false;
          events.dispatchEvent(new Event('change'));
        });
      }
      render??=renderer(surface);
      if(!render){ failed=true;return false; }
      const quality=state.env?.quality;
      const resolution=quality?.model??(state.env?.compact ? Math.min(512,ctx.canvas.width) :
        state.env?.low||ctx.canvas.width<=448?448:704);
      if(!render(name,state,style,resolution)) return false;
    } catch(error) {
      console.warn('Modelo pequeño no disponible',error);
      failed=true;
      return false;
    }
    ctx.drawImage(surface,0,0,435,435);
    return true;
  }
  IB.mini={draw,events,finishes:['Témpera','Tinta','Arcilla'],get unavailable(){return failed||lost;}};
})();
