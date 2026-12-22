// Un contexto WebGL compartido por los actores. El resultado se compone
// con el paisaje y los efectos del juego en el mismo fotograma.
(function () {
  // El relieve, el pelo y el suelo usan la misma dirección de luz y el
  // mismo origen. Una unidad de avance en z acerca el objeto a la cámara.
  const projection=`
    uniform vec3 lightDir;
    uniform float slope, clearance;
    uniform bool groundPass;
    vec3 fromSun(vec3 pos) {
      vec3 sun=normalize(lightDir);
      vec3 right=normalize(cross(vec3(0,1,0),sun));
      vec3 p=pos-vec3(0.,195.,0.);
      return vec3(dot(p,right),dot(p,cross(sun,right)),-dot(p,sun))/380.;
    }`;
  const canopy=`
    uniform sampler2D leaves;
    uniform vec4 floorRect, actor;
    uniform vec4 weather; // hora de oro, noche, frondosidad, brisa
    // Intersección del rayo con la copa. El moteado queda anclado al claro
    // cuando el animal lo atraviesa y se desplaza suavemente con las ramas.
    float canopy(vec3 pos) {
      if(weather.z==0.) return 1.;
      vec2 p=pos.xz-lightDir.xz*(pos.y+clearance)/lightDir.y;
      vec2 uv=(actor.xy+p*actor.z*(1.+p.y*.00026)*vec2(1.,slope))/floorRect.z;
      uv*=vec2(.107,.231);
      uv+=vec2(.021*sin(weather.w+uv.y*13.),.005*cos(weather.w*1.52));
      float penumbra=.53*texture(leaves,uv).r+.32*texture(leaves,uv*2.83).r
        +.15*texture(leaves,uv*7.14+weather.w*.002).r;
      return 1.-weather.z*(1.-smoothstep(.21,.57,penumbra));
    }
  `;
  const vertex=`#version 300 es
    precision highp float;
    ${projection}
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 pigment;
    layout(location=3) in float kind;
    layout(location=4) in vec3 joints;
    uniform mat4 bones[48];
    uniform float yaw;
    uniform float zoom;
    uniform float lineWidth;
    uniform bool depthPass, contour;
    out vec3 n,rest,color,world,lightPos;
    flat out float material;
    void main() {
      if(groundPass) {
        vec2 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
        gl_Position=vec4(uv*2.-1.,0.,1.);
        world=vec3(uv.x,1.-uv.y,0.);
        return;
      }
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
      lightPos=fromSun(world);
      float perspective=1.+world.z*.00026;
      vec3 camera=vec3(world.x*perspective,(world.y-slope*world.z)*perspective-240.,-(world.z+slope*world.y)*.69);
      // Trazo exterior según la normal proyectada. El sesgo de profundidad
      // oculta el trazo dentro de la propia superficie y entre pieles unidas.
      if(contour) {
        vec3 axis=normalize(n);
        camera.xy+=vec2(axis.x,axis.y-slope*axis.z)*lineWidth;
        camera.z+=11.;
      }
      gl_Position=vec4(depthPass ? lightPos : camera/312.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    ${projection}
    in vec3 n,rest,color,world,lightPos;
    flat in float material;
    uniform highp sampler2DShadow shadowMap;
    ${canopy}
    uniform vec3 bounce;
    uniform float mist;
    uniform vec3 tint;
    uniform bool depthPass, contour;
    out vec4 pixel;
    ${IB.faceShader}
    ${IB.markingShader}
    // Sombras con borde suave y luz rebotada desde el suelo.
    float visibility(float diffuse) {
      vec3 uvw=lightPos*.5+.5;
      uvw.z-=.0038+.004*(1.-max(0.,diffuse));
      float lit=0.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++)
        lit+=texture(shadowMap,uvw+vec3(float(x),float(y),0.)*1.6/768.)/9.;
      return lit;
    }
    float castShadow(vec3 p) {
      vec2 q=fromSun(p).xy*.5+.5;
      if(any(greaterThan(abs(q-.5),vec2(.49)))) return 0.;
      // Dispersión de la penumbra con la altura. La distancia a la primera
      // superficie en el mapa distingue las patas de las orejas y las alas.
      float d=fromSun(p).z*.5+.5;
      float farSide=1.-texture(shadowMap,vec3(q,d-.14));
      float radius=(2.1+6.6*farSide+min(16.,clearance*.058))/768.;
      float lit=0.;
      vec2 tap=vec2(1.,0.);
      for(int i=0;i<16;i++) {
        tap=mat2(-.737,.676,-.676,-.737)*tap;
        lit+=texture(shadowMap,vec3(q+tap*radius*sqrt((float(i)+.5)/16.),.9999));
      }
      return 1.-lit/16.;
    }
    vec4 ground() {
      vec2 screen=floorRect.xy+world.xy*floorRect.zw;
      vec2 p=(screen-actor.xy)/actor.z;
      // Inversa de la proyección en y=0, con perspectiva idéntica al pie.
      float depth=p.y/slope;
      float z=2.*depth/(1.+sqrt(max(.01,1.+.00104*depth)));
      vec3 soil=vec3(p.x/max(.1,1.+.00026*z),-clearance,z);
      float leaf=canopy(soil);
      float shade=castShadow(soil)*(.41-.07*weather.x-.16*weather.y)/(1.+.00185*clearance);
      float a=1.-(1.-shade)*(1.-.52*(1.-leaf));
      a*=smoothstep(0.,.21,world.y);
      if(weather.z==0.) a*=1.-smoothstep(226.,307.,abs(p.x));
      vec3 tintSoil=mix(vec3(.103,.087,.134),vec3(.025,.046,.128),weather.y);
      return vec4(tintSoil*a,a);
    }
    // Pinceladas cortas en la postura de enlace. El grano se mueve con
    // la piel y se desvanece en los detalles de la mirada y en la distancia.
    float grain() {
      vec2 uv=vec2(rest.x*.351+sin(rest.y*.064)*.41,rest.y*.17+rest.z*.094);
      float fibers=texture(leaves,uv/64.).r+texture(leaves,vec2(rest.z*.368,rest.y*.14-rest.x*.051)/64.).r-1.;
      float wash=texture(leaves,rest.xy*.00094+rest.zy*.00051).r-.5;
      float strength=material>=11.?.43:material==7.||material==5.?.12:1.;
      return (fibers*.073+wash*.046)*strength*(1.-mist*4.4);
    }
    void main() {
      if(depthPass){ pixel=vec4(1);return; }
      if(groundPass){ pixel=ground();return; }
      vec3 N=normalize(n), L=normalize(lightDir), V=normalize(vec3(0,slope,1));
      float clear=canopy(world);
      vec3 haze=mix(vec3(.75,.741,.663),vec3(.25,.36,.53),weather.y);
      if(contour){
        float glint=smoothstep(.03,.81,dot(N,L))*clear;
        vec3 line=mix(vec3(.55,.404,.22),vec3(.37,.59,.82),weather.y);
        vec3 ink=vec3(.111,.071,.104)+actor.w*line*glint;
        pixel=vec4(mix(ink*tint,haze,mist),1.);return;
      }
      vec3 base=color;
      if(material==11.) base=lynx(color);
      if(material==12.) base=bull(color);
      if(material==13.) base=owl(color);
      if(material==3.) base=bib(rest);
      if(material==4.) base=plumage(color,rest);
      if(material==5.) base=horn(color);
      if(material==6. || material==9.) base=mantle(color,rest,material==9.);
      if(material==8.) base=covert(color,rest);
      if(material==1. || material==2.) base=mottling(color,rest,material==2.);
      // Dos zonas de luz con transición corta y un rebote frío en sombra.
      float diffuse=dot(N,L), lit=visibility(diffuse)*clear;
      float bend=clamp(.5+.5*N.y,0.,1.);
      float sunlight=smoothstep(.04,.18,diffuse)*smoothstep(.26,.65,lit);
      sunlight=mix(sunlight,smoothstep(-.13,.53,diffuse)*lit,actor.w*.67);
      float soft=smoothstep(-.55,.91,diffuse)*(.41+.59*lit);
      vec3 ambient=mix(vec3(.632,.467,.485),vec3(.837,.802,.915),bend);
      vec3 light=ambient+vec3(.17,.14,.08)*soft+vec3(.205,.198,.124)*sunlight;
      float elevation=max(0.,world.y+clearance);
      float contact=1.-smoothstep(1.,66.,elevation);
      light+=bounce*(1.-bend)*exp(-elevation*.004);
      light*=1.-(.24+actor.w*.14)*contact;
      light*=mix(vec3(.894,.835,.883),vec3(1.),lit);
      float edge=1.-clamp(dot(N,V),0.,1.);
      float rim=smoothstep(.62,.95,edge)*smoothstep(-.29,.68,mix(N.y+.41*N.x,diffuse,actor.w))*clear;
      float spec=pow(max(0.,dot(N,normalize(L+V))),16.)*lit;
      float gloss=material==5. || material==7.? .25 : .068;
      vec3 rgb=base*light+vec3(1.,.853,.637)*(rim*.47+gloss*(.47*spec+.53*smoothstep(.79,.89,spec)));
      if(material>=11. && color.z>.3) {
        float mask=(1.-smoothstep(.56,1.04,abs(color.x)))*smoothstep(.32,.85,color.z);
        rgb=mix(rgb,base*(.53+.47*light),mask*.88);
      }
      // Luz ambiente, contraluz y reflejos difusos del prado sobre el pelo.
      vec3 sky=mix(vec3(1.,.876,.63),vec3(.49,.72,1.),weather.y);
      float grazing=smoothstep(.38,.93,edge)*smoothstep(.18,.79,diffuse)*clear;
      rgb+=actor.w*(sky*grazing*.18+bounce*(1.-bend)*.34*(1.-contact));
      if(actor.w>0.) {
        rgb*=mix(vec3(.845,.902,.98),vec3(1.),clear);
        rgb+=(rgb+.18)*grain();
        rgb+=bounce*contact*.106;
        rgb+=sky*weather.y*rim*.23;
      }
      float gray=dot(rgb,vec3(.267,.641,.092));
      rgb=mix(rgb,vec3(gray),actor.w*(.085+.15*weather.y));
      pixel=vec4(mix(rgb*tint,haze,mist),1.);
    }`;
  IB.wildlifeShaders={vertex,fragment};

  function link(gl,vertex,fragment) {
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
    return program;
  }

  function pipeline(canvas,gl) {
    const program=link(gl,vertex,fragment);
    gl.useProgram(program);
    let vegetation;
    const uniform=name=>gl.getUniformLocation(program,name);
    const bones=uniform('bones[0]'), yaw=uniform('yaw'), zoom=uniform('zoom'), pass=uniform('depthPass');
    const clearance=uniform('clearance'), slope=uniform('slope'), line=uniform('lineWidth');
    const groundPass=uniform('groundPass'), floorRect=uniform('floorRect'), actor=uniform('actor');
    const lightDir=uniform('lightDir'), weather=uniform('weather'), bounce=uniform('bounce'), mist=uniform('mist');
    const tint=uniform('tint'), expression=uniform('expression'), focus=uniform('focus');
    const power=uniform('power'), contour=uniform('contour');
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
    // Textura de ruido repetible de 4 KiB, sin descargas ni lecturas de píxeles.
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    let seed=127;
    const noise=Uint8Array.from({length:64*64},()=>((seed=seed*16807%2147483647)>>>8)&255);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,64,64,0,gl.RED,gl.UNSIGNED_BYTE,noise);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(uniform('leaves'),1);
    gl.activeTexture(gl.TEXTURE0);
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
      const open=Math.max(s.strike*.5,s.chew*(.52+.48*Math.sin(s.actionTime*19)));
      gl.uniform1f(power,s.strike*(s.special?1:.48));
      gl.uniform4f(expression,s.blink,joy,sad,open);
      gl.uniform3f(focus,s.eyeX||0,s.eyeY||0,stage==='cria'?0:stage==='joven'?.55:1);
      gl.uniform1f(yaw,s.yaw+(s.orbit||0));
      gl.uniform1f(zoom,s.owl?1-.19*s.spread:1);
      gl.uniform1f(clearance,480*s.flight/s.size);
      gl.uniform1f(slope,s.slope||.105);
      const env=s.environment;
      gl.uniform1f(line,env?1.54:2.65);
      gl.uniform4f(actor,s.x,s.ground,s.size/480,env?1:0);
      if(env) {
        env.pads=IB.groundPads(s,true);
        gl.uniform3f(lightDir,env.sunX,1,env.sunZ);
        gl.uniform4f(weather,env.warm,env.night,env.shade,s.t*.53);
        gl.uniform4f(floorRect,0,env.top,s.w,s.h-env.top);
        gl.uniform3fv(tint,env.tint);
        gl.uniform3fv(bounce,env.bounce);
        gl.uniform1f(mist,env.mist);
      } else {
        gl.uniform3f(lightDir,-.54,.81,.54);
        gl.uniform4f(weather,0,0,0,0);
        gl.uniform3f(tint,1,1,1);
        gl.uniform3f(bounce,0,0,0);
        gl.uniform1f(mist,0);
      }
      gl.bindTexture(gl.TEXTURE_2D,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.viewport(0,0,768,768);
      gl.uniform1i(pass,1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,shadow);
      const resolution=env?.compact?416:env?.low?480:canvas.width;
      gl.viewport(0,0,resolution,resolution);
      gl.uniform1i(pass,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
      gl.uniform1i(contour,1);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
      gl.uniform1i(contour,0);
      if(env?.target && !env.compact) {
        vegetation??=IB.grassRenderer(gl,link,projection,canopy);
        vegetation.draw(s,species,true);
        gl.useProgram(program);
      }
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(canvas,0,canvas.height-resolution,resolution,resolution,
        0,0,ctx.canvas.width,ctx.canvas.height);
      if(env?.target) {
        // El suelo va al lienzo inferior. La silueta que se usa en las
        // caricias conserva la transparencia, incluso bajo las alas.
        const density=env.compact?.34:env.low?1.17:1.76;
        const w=Math.min(canvas.width,Math.ceil(s.w*density));
        const h=Math.min(canvas.height,Math.ceil((s.h-env.top)*density));
        gl.bindVertexArray(null);
        gl.viewport(0,0,w,h);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform1i(groundPass,1);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.uniform1i(groundPass,0);
        if(env.compact) IB.smallShadow(s,canvas,w,h);
        else {
          vegetation.draw(s,species,false);
          gl.useProgram(program);
          env.target.drawImage(canvas,0,canvas.height-h,w,h,0,env.top,s.w,s.h-env.top);
        }
      }
    };
  }

  // Misma transformación que en el sombreador. Se usa para dirigir la
  // mirada desde el centro de la cara y situar las sombras de las pisadas.
  IB.projectAnimal=(s,[x,y,z])=>{
    const a=s.yaw+(s.orbit||0), c=Math.cos(a), b=Math.sin(a);
    const zoom=s.owl?1-.19*s.spread:1;
    const depth=(z*c-x*b)*zoom;
    const scale=s.size/480*zoom*(1+.00026*depth);
    return {x:s.x+scale*(x*c+z*b),y:s.ground-s.flight-scale*(y-(s.slope||.105)*(z*c-x*b))};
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
