// Un contexto WebGL compartido por los actores. El resultado se compone
// con el paisaje y los efectos del juego en el mismo fotograma.
(function () {
  // El relieve, el pelo y el suelo usan la misma dirección de luz y el
  // mismo origen. Una unidad de avance en z acerca el objeto a la cámara.
  const projection=`
    uniform vec3 lightDir;
    uniform float slope, clearance;
    uniform bool groundPass;
    uniform float illustration;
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
    uniform vec4 firefly;
    vec3 glowAt(vec3 pos,vec3 normal) {
      if(firefly.w<=.001) return vec3(0.);
      vec3 ray=firefly.xyz-pos;
      float d=max(.001,length(ray));
      float power=firefly.w*(1.-smoothstep(27.,192.,d));
      float lit=.23+.77*max(0.,dot(normal,ray/d));
      return vec3(.51,.32,.067)*lit*power;
    }
    // Intersección del rayo con la copa. El moteado queda anclado al claro
    // cuando el animal lo atraviesa y se desplaza suavemente con las ramas.
    float canopy(vec3 pos) {
      if(weather.z==0.) return 1.;
      vec2 p=pos.xz-lightDir.xz*(pos.y+clearance)/lightDir.y;
      vec2 screen=actor.xy+p*actor.z*(1.+p.y*.00026)*vec2(1.,slope);
      vec2 uv=vec2(screen.x,2.1*(screen.y-floorRect.y-.53*floorRect.w))/floorRect.z;
      uv+=vec2(.027*sin(weather.w+uv.y*4.),.013*cos(weather.w*1.52+uv.x*7.));
      float foliage=.56*texture(leaves,uv).r+.27*texture(leaves,uv+vec2(.009,.013)).r
        +.17*texture(leaves,uv.yx*1.6+vec2(.6,.026*sin(weather.w))).r;
      return 1.-weather.z*foliage;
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
    layout(location=5) in vec2 comb;
    uniform mat4 bones[48];
    uniform float yaw;
    uniform float zoom;
    uniform float lineWidth;
    uniform bool depthPass, contour;
    out vec3 n,rest,furNormal,color,world,lightPos;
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
      // La pasada desde el sol solo necesita la posición de la piel.
      if(depthPass) {
        gl_Position=vec4(fromSun(world),1.);
        return;
      }
      // Inversa traspuesta salvo el determinante, que desaparece al
      // normalizar. Conserva el relieve al flexionar una articulación.
      mat3 normals=mat3(cross(skin[1].xyz,skin[2].xyz),
        cross(skin[2].xyz,skin[0].xyz),cross(skin[0].xyz,skin[1].xyz));
      n=rotation*normals*normal;
      // Los mechones tienen su propio sentido de crecimiento.
      furNormal=kind==2. ? vec3(comb,0.) : normal;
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
        float weight=kind==10.?.02:lineWidth*(kind==2.?.49:1.)*(.96-.19*max(0.,axis.y));
        if(illustration>0. && kind!=10.) {
          float pressure=1.-.24*axis.y+.11*sin(.11*point.y+.071*point.x);
          weight=lineWidth*(kind==2.||kind==9.?1.01:1.77)*pressure;
        }
        camera.xy+=vec2(axis.x,axis.y-slope*axis.z)*weight;
        camera.z+=11.;
      }
      gl_Position=vec4(camera/312.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    ${projection}
    in vec3 n,rest,furNormal,color,world,lightPos;
    flat in float material;
    uniform highp sampler2DShadow shadowMap;
    ${canopy}
    uniform vec3 bounce;
    uniform float mist;
    uniform vec3 tint;
    uniform bool depthPass, contour;
    out vec4 pixel;
    // Variaciones de carga y dirección de la pincelada. La posición de
    // enlace hace que el trazo permanezca en la piel al girar y respirar.
    uniform sampler2D brushes,daubs;
    vec3 paint;
    ${IB.faceShader}
    ${IB.markingShader}
    ${IB.gouacheShader}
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
      float shade=castShadow(soil)*(.49-.075*weather.x-.21*weather.y)/(1.+.00185*clearance);
      float a=1.-(1.-shade)*(1.-.54*(1.-leaf));
      a*=smoothstep(0.,.21,world.y);
      if(weather.z==0.) a*=1.-smoothstep(226.,307.,abs(p.x));
      vec3 tintSoil=mix(vec3(.166,.262,.312),vec3(.035,.058,.162),weather.y);
      return vec4(tintSoil*a,a);
    }
    vec3 strokes() {
      vec3 p=rest;
      vec2 front,side,scale=vec2(.0058,.0029);
      float flank;
      if(material==2.) {
        // El trazo se estrecha al llegar a la punta de cada mechón. Se
        // mezclan dos tamaños de fibra en la misma tesela con mipmaps.
        vec2 uv=furNormal.xy;
        uv.x+=.037*uv.y*uv.y+.0014*(p.x+p.z);
        front=uv*vec2(34.,52.);
        side=uv*vec2(71.,83.)+vec2(42.,19.);
        flank=.4;
      } else {
        float tilt=(material>=11.?-.34:-.19)*clamp(p.x*.035,-1.,1.);
        tilt+=.079*sin(.06*p.x+.02*p.y);
        front=vec2(p.x+tilt*p.y,p.y+.27*p.z);
        side=vec2(p.z-.44*p.y,p.y-.41*p.x);
        flank=smoothstep(.22,.88,abs(furNormal.x)+.33*abs(furNormal.y));
      }
      vec3 a=texture(brushes,front*scale).rgb-.5;
      vec3 b=texture(brushes,side*scale).rgb-.5;
      return mix(a,b,flank)*(1.-2.*mist);
    }
    void main() {
      if(depthPass){ pixel=vec4(1);return; }
      if(groundPass){ pixel=ground();return; }
      vec3 N=normalize(n), L=normalize(lightDir), V=normalize(vec3(0,slope,1));
      float clear=canopy(world);
      vec3 haze=mix(vec3(.77,.807,.699),vec3(.22,.38,.54),weather.y);
      if(contour){
        float glint=smoothstep(.04,.8,dot(N,L))*clear;
        if(illustration>0.) {
          vec3 tone=illustration==2.?mix(vec3(.102,.144,.212),vec3(.41,.536,.591),glint):
            mix(vec3(.197,.106,.114),vec3(.48,.195,.079),glint);
          float dry=smoothstep(.19,.68,glint)*smoothstep(-.4,.51,N.y);
          pixel=vec4(mix(mix(tone,vec3(1.,.727,.319),dry*.96)*tint,haze,mist),1.);
          return;
        }
        vec3 line=mix(vec3(.70,.56,.27),vec3(.42,.58,.72),weather.y);
        vec3 ink=mix(vec3(.205,.159,.177),vec3(.13,.21,.258),weather.y)+line*glint;
        pixel=vec4(mix(ink*tint,haze,mist),1.);return;
      }
      paint=strokes();
      vec3 fur=rest+paint.bgr*vec3(2.6,4.2,3.6);
      vec3 base=color;
      if(material==11.) base=lynx(color);
      if(material==12.) base=bull(color);
      if(material==13.) base=owl(color);
      if(material==4.) base=plumage(color,fur);
      if(material==5.) base=horn(color);
      if(material==6.) base=hide(color,fur,true);
      if(material==8.) base=covert(color,fur);
      if(material==1. || material==3.) base=hide(color,fur,false);
      // Agrupar medios tonos, sombra fría y sol en tres valores pintados.
      float diffuse=dot(N,L), lit=visibility(diffuse)*clear;
      if(illustration>0.) {
        pixel=vec4(mix(tempera(N,L,V,base,lit,clear),haze,mist),1.);
        return;
      }
      float bend=clamp(.5+.5*N.y,0.,1.);
      float longHair=material==2.?1.:0.;
      float fiber=dot(paint,vec3(.31,.9,.52));
      float d=diffuse+.128*paint.r+.034*paint.g+fiber*(.046+.12*longHair);
      float sunlight=mix(smoothstep(-.14,.11,d),smoothstep(-.52,.83,d),.38);
      sunlight*=mix(smoothstep(.24,.68,lit),lit,.52);
      float gold=smoothstep(.53,.87,d)*lit;
      vec3 sky=mix(vec3(1.,.876,.63),vec3(.49,.72,1.),weather.y);
      vec3 ambient=mix(vec3(.641,.533,.523),vec3(.765,.797,.907),bend);
      vec3 light=mix(ambient,vec3(1.026,.96,.85),sunlight)+gold*vec3(.066,.075,.052);
      float elevation=max(0.,world.y+clearance);
      float contact=1.-smoothstep(1.,54.,elevation);
      light+=bounce*(1.-bend)*exp(-elevation*.004);
      light*=1.-.33*contact;
      light*=mix(vec3(.85,.886,.955),vec3(1.),lit);
      float edge=1.-clamp(dot(N,V),0.,1.);
      float rim=smoothstep(.57,.91,edge+.09*paint.r)*smoothstep(-.29,.68,d)*clear;
      float spec=pow(max(0.,dot(N,normalize(L+V))),16.)*lit;
      float gloss=material==5.?.16:material==7.?.09:.015;
      vec3 rgb=base*light+sky*(.052*gold+gloss*(.42*spec+.58*smoothstep(.75,.92,spec)));
      rgb+=vec3(.039,.071,.114)*(.51+.49*bend)*(1.-sunlight);
      float details=0.;
      if(material>=11. && color.z>.3) {
        details=(1.-smoothstep(.52,.98,abs(color.x)))*smoothstep(.32,.85,color.z);
        rgb=mix(rgb,base*(.39+.61*light),details*.9);
      }
      float pigment=(1.-details*.77)*(material==5.||material==7.?.38:1.);
      rgb+=(.19+rgb)*(.068*paint.r+fiber*(.162+.176*longHair))*pigment;
      // Luz rasante sobre el pelo. Las puntas atrapan el color del cielo.
      float nap=smoothstep(.29,.92,edge+fiber*.34)*(.56+.44*bend);
      rgb+=sky*nap*(.052+.099*longHair)*(.45+.55*lit)*pigment;
      rgb+=sky*(.37+.12*weather.y)*rim;
      rgb+=bounce*((1.-bend)*.26+.064)*(1.-contact*.55)*(1.-details);
      rgb*=mix(vec3(.871,.931,.975),vec3(1.),clear);
      float gray=dot(rgb,vec3(.267,.641,.092));
      rgb=mix(rgb,vec3(gray),.033+.139*weather.y);
      vec3 glow=glowAt(world,N)*(.53+.81*base);
      pixel=vec4(mix(rgb*tint+glow,haze,mist),1.);
    }`;
  IB.wildlifeShaders={vertex,fragment};

  // Tres escalas de pincel en una tesela: manchas, mechones y rayas
  // finas de pincel seco. Se prepara sólo al crear o recuperar el contexto.
  IB.brushTexture=()=>{
    const data=new Uint8Array(128*128*3);
    data.fill(128);
    let seed=6097;
    const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    for(const [channel,count,width,height] of [[0,842,5,8],[1,2980,1.85,8.7],[2,5942,.98,7.3]]) {
      for(let i=0;i<count;i++) {
        const x=rand()*128,y=rand()*128, amount=rand()*254;
        const w=width*(.49+.76*rand()),h=height*(.45+.84*rand());
        const tilt=(rand()-.5)*(channel===0?.73:.257);
        for(let v=Math.floor(y-h);v<=y+h;v++) {
          const a=(v-y)/h;
          if(Math.abs(a)>=1) continue;
          const span=w*Math.sqrt(1-a*a)*(.9+.16*a);
          const mid=x+tilt*(a+.28*a*a)*h;
          for(let u=Math.ceil(mid-span);u<mid+span;u++) {
            const k=((v&127)*128+(u&127))*3+channel;
            const edge=Math.min(1,(span-Math.abs(u-mid))*1.6);
            data[k]+=(amount-data[k])*edge*(.57+rand()*.41);
          }
        }
      }
    }
    return data;
  };

  // Copa vista desde arriba. Las copas solapadas se agrupan en los bordes
  // dejando un claro central. Los óvalos se repiten al otro lado de la
  // tesela para que no se vea un corte en el límite de la proyección.
  IB.canopyTexture=()=>{
    const data=new Uint8Array(256*256);
    let seed=2179;
    const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<82;i++) {
      const arc=rand()*Math.PI*2;
      const x=128+(rand()-.5)*(i%4?460:256), y=rand()*256;
      const size=i%4?1:.62;
      for(let j=0;j<12;j++) {
        const a=arc+rand()*2.2-1.1,dx=Math.cos(a),dy=Math.sin(a);
        const cx=x+(rand()-.5)*43, cy=y+(rand()-.5)*38;
        const r=(7+rand()*8)*size, width=r*(.33+.21*rand());
        const dark=135+rand()*118;
        for(let v=Math.floor(cy-r);v<=cy+r;v++) for(let u=Math.floor(cx-r);u<=cx+r;u++) {
          const along=((u-cx)*dx+(v-cy)*dy)/r;
          const across=((v-cy)*dx-(u-cx)*dy)/width;
          const k=(v&255)*256+(u&255);
          const coverage=Math.min(1,1.3-along*along-across*across);
          data[k]=Math.max(data[k],coverage*dark);
        }
      }
    }
    return data;
  };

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
    const illustration=uniform('illustration');
    const bones=uniform('bones[0]'), yaw=uniform('yaw'), zoom=uniform('zoom'), pass=uniform('depthPass');
    const clearance=uniform('clearance'), slope=uniform('slope'), line=uniform('lineWidth');
    const groundPass=uniform('groundPass'), floorRect=uniform('floorRect'), actor=uniform('actor');
    const lightDir=uniform('lightDir'), weather=uniform('weather'), bounce=uniform('bounce'), mist=uniform('mist');
    const tint=uniform('tint'), expression=uniform('expression'), focus=uniform('focus');
    const power=uniform('power'), contour=uniform('contour'), firefly=uniform('firefly');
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
    // Los mapas son locales, sin descargas ni lecturas de píxeles.
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,IB.canopyTexture());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(uniform('leaves'),1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,128,128,0,gl.RGB,gl.UNSIGNED_BYTE,IB.brushTexture());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(uniform('brushes'),2);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,256,256,0,gl.RGB,gl.UNSIGNED_BYTE,IB.daubTexture());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(uniform('daubs'),3);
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
      const {comb}=model;
      const tips=IB.brushTips(model);
      const {vertices}=tips;
      const verts=buffer(gl.ARRAY_BUFFER,comb?vertices.byteLength+2*(tips.start+tips.count):vertices);
      if(comb) {
        gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
        gl.bufferSubData(gl.ARRAY_BUFFER,vertices.byteLength,comb);
        gl.enableVertexAttribArray(5);
        gl.vertexAttribPointer(5,2,gl.UNSIGNED_BYTE,true,2,vertices.byteLength);
      }
      const {indices,coarse}=model;
      const idx=gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength+coarse.byteLength,gl.STATIC_DRAW);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,coarse);
      let offset=0;
      [3,3,3,1,3].forEach((size,i)=>{
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,size,gl.FLOAT,false,52,offset);
        offset+=size*4;
      });
      const {animate,matrices}=model;
      const type=indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
      const item={vao,animate,matrices,type,tipStart:tips.start,tipCount:tips.count,count:indices.length,offset:indices.byteLength,reduced:coarse.length,dispose(){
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
      const simple=env?.low || env?.compact;
      const count=simple?model.reduced:model.count;
      const offset=simple?model.offset:0;
      gl.uniform1f(line,env?1.32:1.75);
      gl.uniform1f(illustration,IB.paintMode(s));
      gl.uniform4f(actor,s.x,s.ground,s.size/480,env?1:0);
      if(env?.firefly) gl.uniform4fv(firefly,env.firefly.point);
      else gl.uniform4f(firefly,0,0,0,0);
      if(env) {
        env.pads=IB.groundPads(s,true);
        gl.uniform3f(lightDir,env.sunX,1,env.sunZ);
        gl.uniform4f(weather,env.warm,env.night,env.shade,env.travel*.76);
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
      gl.drawElements(gl.TRIANGLES,count,model.type,offset);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,shadow);
      // Acotar también la superficie de intercambio. Reducir sólo el área
      // de dibujo sigue obligando a algunos equipos a copiar 640 × 640.
      const side=env?.low?448:640;
      if(canvas.width!==side) canvas.width=canvas.height=side;
      const resolution=env?.compact?416:side;
      gl.viewport(0,0,resolution,resolution);
      gl.uniform1i(pass,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,count,model.type,offset);
      if(IB.painted && !simple) gl.drawArrays(gl.TRIANGLES,model.tipStart,model.tipCount);
      gl.uniform1i(contour,1);
      gl.drawElements(gl.TRIANGLES,count,model.type,offset);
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
        const density=env.compact?.34:env.low?1:1.76;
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
  IB.canDrawAnimal3D=()=>!!IB.gpu?.draw || !disabled && !gl?.isContextLost();
  IB.animalRenderer=()=>IB.gpu?.draw?'webgpu':IB.canDrawAnimal3D()?'webgl':'canvas';
  IB.drawAnimal3D=(ctx,species,stage,s)=>{
    IB.gpu?.prepare();
    if(IB.gpu?.draw) {
      try {
        IB.gpu.draw(ctx,species,stage,s);
        return true;
      } catch(error) {
        IB.gpu.stop(error);
      }
    }
    if (disabled) return false;
    try {
      if (!canvas) {
        canvas=document.createElement('canvas');
        canvas.width=canvas.height=640;
        gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
        if (!gl) { disabled=true; return false; }
        canvas.addEventListener('webglcontextlost',event=>{
          event.preventDefault();
          render=null;
        });
        canvas.addEventListener('webglcontextrestored',()=>{
          render=null;
          disabled=false;
        });
      }
      if (gl.isContextLost()) return false;
      render ??= pipeline(canvas,gl);
      render(ctx,species,stage,s);
      return !gl.isContextLost();
    } catch (error) {
      // Si se interrumpe durante la compilación o al cargar otra especie,
      // permitir que la restauración reconstruya también sus materiales.
      if(gl?.isContextLost()) return false;
      console.warn('Se usará el dibujo articulado.',error);
      disabled=true;
      return false;
    }
  };
})();
