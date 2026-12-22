// Ocho vértices por brizna. La capa del suelo y la que se recorta contra
// el animal proyectan la misma raíz y reciben el mismo viento y pisadas.
IB.gpuGrass=`
  struct GrassBlade {
    @location(0) root:vec4f,
    @location(1) growth:vec3f,
    @location(2) hue:vec3f,
    @builtin(vertex_index) index:u32,
  }
  struct GrassVertex {
    @builtin(position) position:vec4f,
    @location(0) paint:vec4f,
  }

  fn grassVertex(blade:GrassBlade,ground:bool)->GrassVertex {
    let u=f32(blade.index/2u)/3.;
    let side=f32(blade.index%2u)*2.-1.;
    let root=blade.root;
    let growth=blade.growth;
    let slope=frame.view.z;
    let clearance=frame.view.w;
    let foot=vec2f(root.x*frame.floorRect.z,frame.stage.x+root.y*frame.stage.y);
    let local=(foot-frame.actor.xy)/frame.actor.z;
    let v=local.y/slope;
    let z=2.*v/(1.+sqrt(max(.01,1.+v*.00104)));
    let perspective=max(.31,1.+z*.00026);
    let origin=vec3f(local.x/perspective,-clearance,z);

    var bend=0.;
    var push=0.;
    for(var i=0u;i<8u;i++) {
      let pad=frame.pads[i];
      let d=(foot-pad.xy)*vec2f(1.,2.85)/max(1.,pad.z);
      let contact=(1.-smoothstep(.06,1.,dot(d,d)))*pad.w;
      push+=contact*d.x;
      bend=max(bend,contact);
    }
    let bed=(foot-frame.weight.xy)*vec2f(1.,3.16)/frame.weight.z;
    bend=max(bend,frame.weight.w*(1.-smoothstep(.05,1.,dot(bed,bed))));
    let wing=local/vec2f(257.,65.);
    let blast=frame.breeze.z*(1.-smoothstep(.1,1.26,dot(wing,wing)));
    let wave=.29*sin(frame.breeze.y*2.7-root.x*7.+root.y*13.)
      +.126*sin(frame.stage.z*3.87-root.x*14.+growth.z*2.8);
    let tilt=(.17+wave)*frame.breeze.x+push*.76+blast*wing.x*2.1;
    let h=root.z*frame.stage.w;
    let arc=u*u;
    let broad=smoothstep(.57,.74,growth.z);
    let width=root.w*frame.stage.w*(1.-.97*arc)*(.71+u*1.88*broad);
    let leaf=vec3f((growth.x*(.43*u+.57*arc)+tilt*arc)*h+side*width*.5,
      h*u*(1.-.21*abs(growth.x)*u-.17*abs(wave)-.71*bend-.24*blast),
      growth.y*h*arc);
    let xy=foot+vec2f(leaf.x,slope*leaf.z-leaf.y);
    let pos=origin+leaf/(frame.actor.z*perspective);

    var out:GrassVertex;
    if(ground) {
      let uv=(xy-frame.floorRect.xy)/frame.floorRect.zw;
      out.position=vec4f(uv.x*2.-1.,1.-uv.y*2.,.5,1.);
    } else {
      let camera=(xy-frame.actor.xy)/frame.actor.z;
      let depth=.5-(pos.z+slope*pos.y)*.69/624.;
      out.position=vec4f(vec2f(camera.x,-camera.y-clearance-240.)/312.,depth,1.);
    }

    let q=fromSun(pos);
    var sun=canopy(pos);
    if(all(abs(q.xy-vec2f(.5))<=vec2f(.49))) {
      sun*=shadowAt(vec3f(q.xy,min(.9999,q.z-.003)));
    }
    var color=blade.hue*(.87+.202*u+.064*side);
    color=mix(color*vec3f(.57,.7,.76)+vec3f(.01,.027,.093),color,sun);
    color+=vec3f(.159,.113,.067)*arc*sun;
    color*=frame.tint.rgb*(1.-.19*bend);
    color*=mix(vec3f(1.),vec3f(.37,.49,.92),frame.weather.y)*(1.-.18*frame.weather.x);
    color+=frame.weather.y*vec3f(.025,.056,.094);
    color+=glowAt(pos,vec3f(0.,1.,0.))*(.62+.38*u);
    let alpha=(.3+.64*smoothstep(0.,.5,u)-.21*bend)*smoothstep(0.,2.9,h);
    out.paint=vec4f(color*alpha,alpha);
    return out;
  }

  @vertex fn overGrass(blade:GrassBlade)->GrassVertex {
    return grassVertex(blade,false);
  }
  @vertex fn groundGrass(blade:GrassBlade)->GrassVertex {
    return grassVertex(blade,true);
  }
  @fragment fn grassColor(@location(0) paint:vec4f)->@location(0) vec4f {
    return paint;
  }
`;
