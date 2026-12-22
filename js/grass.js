// Una sola malla instanciada por paisaje. La raíz vive en el terreno y la
// punta tiene libertad para ceder al viento, la huella o el batir de alas.
(function () {
  const tones={
    lince:[[127,152,59],[159,183,71],[198,193,79],[224,208,91],[148,166,70],[201,201,101]],
    toro:[[161,163,61],[192,181,64],[210,182,71],[225,195,94],[221,189,86],[172,177,70]],
    buho:[[98,140,67],[137,167,63],[175,184,78],[128,164,82],[190,196,89],[104,146,69]]
  };

  // Coordenadas relativas al ancho y a la banda transitable. La semilla
  // permite recuperar las mismas matas al volver al álbum o restaurar WebGL.
  IB.grassField=species=>{
    const owl=species==='buho', bull=species==='toro';
    const colors=tones[species], rows=[];
    let seed=owl?931:bull?532:115;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    function tuft(x,z,height,n) {
      const hue=Math.floor(random()*colors.length);
      const lean=(random()-.5)*.8;
      for(let j=0;j<n;j++) {
        const u=x+(random()-.5)*height*.00172;
        const v=z+(random()-.5)*height*.00039;
        const a=random()*Math.PI*2;
        const pitch=.2+random()*.86, tint=.92+random()*.19;
        const h=height*(.35+random()*.86);
        const w=Math.min(h*.4,1.02+random()*1.34+height*.076)*(bull?.83:1);
        const c=colors[random()<.53?hue:Math.floor(random()*colors.length)];
        rows.push([u,v,h,w,lean+Math.sin(a)*pitch,Math.cos(a)*pitch,random(),
          c[0]*tint/255,c[1]*tint/255,c[2]*tint/255]);
      }
    }
    for(let i=0;i<165;i++) {
      const x=random(), v=random()*.268-.182;
      const side=Math.abs(x-.5)*2;
      const height=(4.9+random()*8.9+side**5*10.6)*(bull?1.17:owl?.9:1);
      tuft(x,v,height*(1+v*2.35),5+Math.floor(random()*8));
    }
    // Orillas más densas y surcos discontinuos en torno a las patas.
    for(let i=0;i<48;i++) {
      const u=random()**1.7*.26, v=random()*.202-.049;
      tuft(i%2?u:1-u,v,(15+random()*27)*(1-u*2.81)*(owl?.73:1),9+Math.floor(random()*9));
    }
    for(let i=0;i<36;i++) {
      const x=.19+.62*random();
      tuft(x,random()*.057-.011,(8+random()*9)*(bull?1.21:owl?.84:1),8);
    }
    rows.sort((a,b)=>a[1]-b[1]);
    return new Float32Array(rows.flat());
  };

  // Cuatro apoyos actuales y cuatro zonas de recuperación. Las briznas se
  // levantan de forma continua tras despegar el pie, a cualquier frecuencia.
  IB.grassForces=(s,buffer)=>{
    const memory=s.bladeMemory??=[];
    buffer.fill(0);
    s.environment.pads.forEach((p,i)=>{
      const offset=4*i;
      const old=memory[i];
      if(p.load>.55) {
        memory[i]={x:p.x,y:p.y,size:s.size,load:p.load,time:s.t};
      } else if(old) {
        const age=s.t-old.time;
        const force=old.load*Math.exp(-age*3.6);
        buffer.set([old.x,old.y,old.size*.108,force],16+offset);
      }
      buffer.set([p.x,p.y,s.size*(s.owl?.13:.118),p.load],offset);
    });
  };

  const blades=`
    layout(location=0) in vec4 root;
    layout(location=1) in vec3 growth;
    layout(location=2) in vec3 hue;
    uniform highp sampler2DShadow shadowMap;
    uniform vec4 pads[8];
    uniform vec4 stage;
    uniform vec4 weight;
    uniform vec3 tint;
    uniform vec3 breeze;
    out vec4 paint;

    void main() {
      float u=float(gl_VertexID/2)/3.;
      float side=float(gl_VertexID%2)*2.-1.;
      vec2 foot=vec2(root.x*floorRect.z,stage.x+root.y*stage.y);
      vec2 local=(foot-actor.xy)/actor.z;
      float v=local.y/slope;
      float z=2.*v/(1.+sqrt(max(.01,1.+v*.00104)));
      float perspective=max(.31,1.+z*.00026);
      vec3 origin=vec3(local.x/perspective,-clearance,z);
      float bend=0.,push=0.;
      for(int i=0;i<8;i++) {
        vec2 d=(foot-pads[i].xy)*vec2(1.,2.85)/max(1.,pads[i].z);
        float contact=(1.-smoothstep(.06,1.,dot(d,d)))*pads[i].w;
        push+=contact*d.x;
        bend=max(bend,contact);
      }
      vec2 bed=(foot-weight.xy)*vec2(1.,3.16)/weight.z;
      bend=max(bend,weight.w*(1.-smoothstep(.05,1.,dot(bed,bed))));
      vec2 wing=local/vec2(257.,65.);
      float blast=breeze.z*(1.-smoothstep(.1,1.26,dot(wing,wing)));
      float wave=.29*sin(breeze.y*2.7-root.x*7.+root.y*13.);
      wave+=.126*sin(stage.z*3.87-root.x*14.+growth.z*2.8);
      float tilt=(.17+wave)*breeze.x+push*.76+blast*wing.x*2.1;
      float h=root.z*stage.w;
      float arc=u*u;
      float broad=smoothstep(.57,.74,growth.z);
      float width=root.w*stage.w*(1.-.97*arc)*(.71+u*1.88*broad);
      vec3 leaf=vec3((growth.x*(.43*u+.57*arc)+tilt*arc)*h+side*width*.5,
        h*u*(1.-.21*abs(growth.x)*u-.17*abs(wave)-.71*bend-.24*blast),
        growth.y*h*arc);
      vec2 xy=foot+vec2(leaf.x,slope*leaf.z-leaf.y);
      vec3 pos=origin+leaf/(actor.z*perspective);
      if(groundPass) {
        vec2 uv=(xy-floorRect.xy)/floorRect.zw;
        gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);
      } else {
        vec2 camera=(xy-actor.xy)/actor.z;
        gl_Position=vec4(vec3(camera.x,-camera.y-clearance-240.,-(pos.z+slope*pos.y)*.69)/312.,1.);
      }
      vec3 q=fromSun(pos)*.5+.5;
      float sun=canopy(pos);
      if(!any(greaterThan(abs(q.xy-.5),vec2(.49)))) {
        sun*=texture(shadowMap,vec3(q.xy,min(.9999,q.z-.003)));
      }
      vec3 color=hue*(.87+.202*u+.064*side);
      color=mix(color*vec3(.57,.7,.76)+vec3(.01,.027,.093),color,sun);
      color+=vec3(.159,.113,.067)*arc*sun;
      color*=tint*(1.-.19*bend);
      color*=mix(vec3(1.),vec3(.37,.49,.92),weather.y)*(1.-.18*weather.x);
      color+=weather.y*vec3(.025,.056,.094);
      color+=glowAt(pos,vec3(0,1,0))*(.62+.38*u);
      float alpha=(.3+.64*smoothstep(0.,.5,u)-.21*bend)*smoothstep(0.,2.9,h);
      paint=vec4(color*alpha,alpha);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec4 paint;
    out vec4 pixel;
    void main() { pixel=paint; }`;

  IB.grassRenderer=(gl,link,projection,canopy)=>{
    const source='#version 300 es\nprecision highp float;\n'+projection+canopy+blades;
    const program=link(gl,source,fragment);
    const uniforms={};
    for(const name of ['lightDir','slope','clearance','groundPass','floorRect','actor','weather',
      'stage','weight','breeze','tint','pads[0]','leaves','firefly']) uniforms[name]=gl.getUniformLocation(program,name);
    const data=new Map(), force=new Float32Array(32);
    function upload(species) {
      const field=IB.grassField(species);
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,field,gl.STATIC_DRAW);
      for(const [slot,n,offset] of [[0,4,0],[1,3,16],[2,3,28]]) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot,n,gl.FLOAT,false,40,offset);
        gl.vertexAttribDivisor(slot,1);
      }
      const mesh={vao,count:field.length/10};
      data.set(species,mesh);
      return mesh;
    }
    function draw(s,species,over) {
      const mesh=data.get(species)||upload(species);
      const env=s.environment;
      gl.useProgram(program);
      gl.bindVertexArray(mesh.vao);
      gl.enable(gl.BLEND);
      gl.uniform1i(uniforms.groundPass,over?0:1);
      if(over) {
        // La prueba de profundidad del animal sigue intacta. Sólo se mezcla
        // sobre píxeles de la silueta y se preserva el alfa para las caricias.
        gl.blendFuncSeparate(gl.DST_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
        IB.grassForces(s,force);
        gl.uniform4fv(uniforms['pads[0]'],force);
        gl.uniform1i(uniforms.leaves,1);
        gl.uniform3f(uniforms.lightDir,env.sunX,1,env.sunZ);
        gl.uniform1f(uniforms.slope,s.slope);
        gl.uniform1f(uniforms.clearance,480*s.flight/s.size);
        gl.uniform4f(uniforms.floorRect,0,env.top,s.w,s.h-env.top);
        gl.uniform4f(uniforms.actor,s.x,s.ground,s.size/480,1);
        gl.uniform4f(uniforms.weather,env.warm,env.night,env.shade,env.travel*.76);
        gl.uniform4f(uniforms.stage,s.base,s.h,s.t,IB.clamp(Math.min(s.w/383,s.h/367),.57,1.4));
        gl.uniform3fv(uniforms.tint,env.tint);
        if(env.firefly) gl.uniform4fv(uniforms.firefly,env.firefly.point);
        else gl.uniform4f(uniforms.firefly,0,0,0,0);
        const bed=s.owl?IB.projectAnimal(s,[0,0,0]):IB.seatPoint(s);
        const radius=s.owl?(s.rest?.386:.22):s.bull?.26:.22;
        gl.uniform4f(uniforms.weight,bed.x,bed.y,s.size*radius,Math.max(s.rest,s.sit));
        const wind=s.spread*(.71+.29*Math.sin(s.flap))/(1+5*s.flight/s.size);
        gl.uniform3f(uniforms.breeze,env.wind,env.travel,wind);
      } else {
        // El resto de la pradera se compone con la sombra del terreno.
        gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,mesh.count);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }
    return {draw};
  };
})();
