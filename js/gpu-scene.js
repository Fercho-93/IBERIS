// Los tres pases comparten una pose. El eje Y de la textura de profundidad
// baja desde la parte superior y su Z ya está en el intervalo [0,1].
IB.gpuScene=`
  struct Frame {
    view:vec4f, sun:vec4f, weather:vec4f, floorRect:vec4f,
    actor:vec4f, firefly:vec4f, bounce:vec4f, tint:vec4f,
    expression:vec4f, focus:vec4f, stage:vec4f, weight:vec4f, breeze:vec4f, raster:vec4f,
    pads:array<vec4f,8>, bones:array<mat4x4f,48>
  }
  @group(0) @binding(0) var<uniform> frame:Frame;
  @group(1) @binding(0) var depthMap:texture_depth_2d;
  @group(1) @binding(1) var comparison:sampler_comparison;
  @group(1) @binding(2) var leaves:texture_2d<f32>;
  @group(1) @binding(3) var brushes:texture_2d<f32>;
  @group(1) @binding(4) var repeatLinear:sampler;

  fn fromSun(p:vec3f)->vec3f {
    let light=normalize(frame.sun.xyz);
    let right=normalize(cross(vec3f(0,1,0),light));
    let local=p-vec3f(0,195,0);
    return vec3f(.5)+vec3f(dot(local,right),-dot(local,cross(light,right)),-dot(local,light))/760.;
  }

  fn shadowAt(p:vec3f)->f32 {
    return textureSampleCompareLevel(depthMap,comparison,p.xy,p.z);
  }

  fn glowAt(pos:vec3f,n:vec3f)->vec3f {
    let ray=frame.firefly.xyz-pos;
    let d=max(.001,length(ray));
    let power=frame.firefly.w*(1.-smoothstep(27.,192.,d));
    let lit=.23+.77*max(0.,dot(n,ray/d));
    return vec3f(.51,.32,.067)*lit*power;
  }

  fn canopy(pos:vec3f)->f32 {
    if(frame.weather.z==0.) { return 1.; }
    let p=pos.xz-frame.sun.xz*(pos.y+frame.view.w)/frame.sun.y;
    let screen=frame.actor.xy+p*frame.actor.z*(1.+p.y*.00026)*vec2f(1.,frame.view.z);
    let rect=frame.floorRect;
    var uv=vec2f(screen.x,2.1*(screen.y-rect.y-.53*rect.w))/rect.z;
    let phase=frame.weather.w;
    uv+=vec2f(.027*sin(phase+uv.y*4.),.013*cos(phase*1.52+uv.x*7.));
    let foliage=.56*textureSampleLevel(leaves,repeatLinear,uv,0.).r
      +.27*textureSampleLevel(leaves,repeatLinear,uv+vec2f(.009,.013),0.).r
      +.17*textureSampleLevel(leaves,repeatLinear,uv.yx*1.6+vec2f(.6,.026*sin(phase)),0.).r;
    return 1.-frame.weather.z*foliage;
  }

  // El radio de la sombra crece con la distancia entre el objeto y el suelo.
  fn floorShadow(soil:vec3f)->f32 {
    let q=fromSun(soil);
    if(any(abs(q.xy-vec2f(.5))>vec2f(.49))) {return 0.;}
    let blocked=1.-shadowAt(q-vec3f(0,0,.14));
    let radius=(2.6+8.7*blocked+min(21.,frame.view.w*.077))/1024.;
    let samples=select(12,24,frame.tint.w>0.);
    var lit=0.;
    var tap=vec2f(1,0);
    for(var i=0;i<samples;i++){
      tap=mat2x2f(-.737,.676,-.676,-.737)*tap;
      let offset=tap*radius*sqrt((f32(i)+.5)/f32(samples));
      lit+=shadowAt(vec3f(q.xy+offset,.9999));
    }
    return 1.-lit/f32(samples);
  }

  @vertex fn floorVertex(@builtin(vertex_index) id:u32)->@builtin(position) vec4f {
    return vec4f(select(-1.,3.,id==1u),select(-1.,3.,id==2u),0.,1.);
  }

  @fragment fn floorColor(@builtin(position) pixel:vec4f)->@location(0) vec4f {
    // De la franja del lienzo a las coordenadas del paisaje en píxeles CSS.
    let uv=(pixel.xy-frame.raster.xy)/frame.raster.zw;
    let screen=frame.floorRect.xy+uv*frame.floorRect.zw;
    let p=(screen-frame.actor.xy)/frame.actor.z;
    let depth=p.y/frame.view.z;
    let z=2.*depth/(1.+sqrt(max(.01,1.+.00104*depth)));
    let soil=vec3f(p.x/max(.1,1.+.00026*z),-frame.view.w,z);
    let shade=floorShadow(soil)*(.49-.075*frame.weather.x-.21*frame.weather.y)/(1.+.00185*frame.view.w);
    var a=1.-(1.-shade)*(1.-.54*(1.-canopy(soil)));
    a*=smoothstep(0.,.21,uv.y);
    if(frame.weather.z==0.) {a*=1.-smoothstep(226.,307.,abs(p.x));}
    let color=mix(vec3f(.166,.262,.312),vec3f(.035,.058,.162),frame.weather.y);
    return vec4f(color*a,a);
  }
`;

// El mapa de sombras, el contorno y el color se calculan sobre la misma
// geometría articulada. No se transfieren vértices animados desde la CPU.
IB.gpuRig=`
  struct AnimalVertex {
    @location(0) point:vec3f,
    @location(1) normal:vec3f,
    @location(2) color:vec3f,
    @location(3) kind:f32,
    @location(4) joints:vec3f,
    @location(5) comb:vec2f
  }
  struct Surface {
    @builtin(position) clip:vec4f,
    @location(0) world:vec3f,
    @location(1) n:vec3f,
    @location(2) rest:vec3f,
    @location(3) pigment:vec3f,
    @location(4) fiber:vec3f,
    @location(5) @interpolate(flat) kind:f32,
    @location(6) light:vec3f
  }
  fn skin(j:vec3f)->mat4x4f {
    return frame.bones[u32(j.x)]*(1.-j.z)+frame.bones[u32(j.y)]*j.z;
  }
  fn facing()->mat3x3f {
    let c=cos(frame.view.x);
    let s=sin(frame.view.x);
    return mat3x3f(c,0.,-s, 0.,1.,0., s,0.,c);
  }
  fn posed(p:vec3f,m:mat4x4f,rotation:mat3x3f)->vec3f {
    let v=rotation*(m*vec4f(p,1.)).xyz*frame.view.y;
    return vec3f(v.x,max(-frame.view.w,v.y),v.z);
  }
  @vertex fn depthVertex(v:AnimalVertex)->@builtin(position) vec4f {
    let p=fromSun(posed(v.point,skin(v.joints),facing()));
    return vec4f(p.x*2.-1.,1.-p.y*2.,p.z,1.);
  }
  fn surface(v:AnimalVertex,outline:bool)->Surface {
    let m=skin(v.joints);
    let rotation=facing();
    let world=posed(v.point,m,rotation);
    let normals=mat3x3f(cross(m[1].xyz,m[2].xyz),cross(m[2].xyz,m[0].xyz),cross(m[0].xyz,m[1].xyz));
    let n=rotation*normals*v.normal;
    let slope=frame.view.z;
    let perspective=1.+world.z*.00026;
    var xy=vec2f(world.x,world.y-slope*world.z)*perspective-vec2f(0,240);
    var z=-(world.z+slope*world.y)*.69;
    if(outline){
      let axis=normalize(n);
      let weight=select(frame.sun.w*select(1.,.46,v.kind==2.)*(.96-.19*max(0.,axis.y)),.02,v.kind==10.);
      xy+=vec2f(axis.x,axis.y-slope*axis.z)*weight;
      z+=11.;
    }
    let uv=select(v.normal,vec3f(v.comb,0),v.kind==2.);
    return Surface(vec4f(xy/312.,z/624.+.5,1.),world,n,v.point,v.color,uv,v.kind,fromSun(world));
  }
  @vertex fn bodyVertex(v:AnimalVertex)->Surface {return surface(v,false);}
  @vertex fn lineVertex(v:AnimalVertex)->Surface {return surface(v,true);}
`;

// El brillo cambia con la dirección de la fibra, no con el giro de la
// pantalla. La cara conserva los colores de su dibujo al quedar a contraluz.
IB.gpuCoat=`
  var<private> paint:vec3f;
  var<private> material:f32;

  fn strokes(v:Surface)->vec3f {
    let p=v.rest;
    var front:vec2f;
    var side:vec2f;
    var flank:f32;
    if(v.kind==2.) {
      var uv=v.fiber.xy;
      uv.x+=.037*uv.y*uv.y+.0014*(p.x+p.z);
      front=uv*vec2f(34.,52.);
      side=uv*vec2f(71.,83.)+vec2f(42.,19.);
      flank=.4;
    } else {
      let tilt=select(-.19,-.34,v.kind>=11.)*clamp(p.x*.035,-1.,1.)+.079*sin(.06*p.x+.02*p.y);
      front=vec2f(p.x+tilt*p.y,p.y+.27*p.z);
      side=vec2f(p.z-.44*p.y,p.y-.41*p.x);
      flank=smoothstep(.22,.88,abs(v.fiber.x)+.33*abs(v.fiber.y));
    }
    let scale=vec2f(.0058,.0029);
    let a=textureSample(brushes,repeatLinear,front*scale).rgb;
    let b=textureSample(brushes,repeatLinear,side*scale).rgb;
    return (mix(a,b,flank)-vec3f(.5))*(1.-2.*frame.bounce.w);
  }

  fn surfaceColor(v:Surface)->vec3f {
    let fur=v.rest+paint.bgr*vec3f(2.6,4.2,3.6);
    let color=v.pigment;
    switch i32(v.kind) {
      case 1,3: {return hide(color,fur,false);}
      case 4: {return plumage(color,fur);}
      case 5: {return horn(color);}
      case 6: {return hide(color,fur,true);}
      case 8: {return covert(color,fur);}
      case 11: {return lynx(color);}
      case 12: {return bull(color);}
      case 13: {return owl(color);}
      default: {return color;}
    }
  }

  fn visibility(q:vec3f,diffuse:f32)->f32 {
    let z=q.z-.0033-.004*(1.-max(0.,diffuse));
    let samples=select(5,12,frame.tint.w>0.);
    var lit=0.;
    var tap=vec2f(1,0);
    for(var i=0;i<samples;i++){
      tap=mat2x2f(-.737,.676,-.676,-.737)*tap;
      let offset=tap*sqrt((f32(i)+.5)/f32(samples))*(3.25/1024.);
      lit+=shadowAt(vec3f(q.xy+offset,z));
    }
    return lit/f32(samples);
  }

  fn atmospheric(rgb:vec3f)->vec4f {
    let hazeColor=mix(vec3f(.77,.807,.699),vec3f(.22,.38,.54),frame.weather.y);
    return vec4f(mix(rgb,hazeColor,frame.bounce.w),1.);
  }

  @fragment fn lineColor(v:Surface)->@location(0) vec4f {
    let glint=smoothstep(.04,.8,dot(normalize(v.n),normalize(frame.sun.xyz)))*canopy(v.world);
    let edge=mix(vec3f(.70,.56,.27),vec3f(.42,.58,.72),frame.weather.y);
    let shade=mix(vec3f(.205,.159,.177),vec3f(.13,.21,.258),frame.weather.y);
    return atmospheric((shade+edge*glint)*frame.tint.rgb);
  }

  @fragment fn bodyColor(v:Surface)->@location(0) vec4f {
    let N=normalize(v.n);
    let L=normalize(frame.sun.xyz);
    let V=normalize(vec3f(0,frame.view.z,1));
    let H=normalize(L+V);
    let clear=canopy(v.world);
    material=v.kind;
    paint=strokes(v);
    let base=surfaceColor(v);
    let diffuse=dot(N,L);
    let lit=visibility(v.light,diffuse)*clear;
    let bend=clamp(.5+.5*N.y,0.,1.);
    let longHair=select(0.,1.,v.kind==2.);
    let feather=v.kind==4. || v.kind==8.;
    let fiber=dot(paint,vec3f(.31,.9,.52));
    let d=diffuse+.128*paint.r+.034*paint.g+fiber*(.046+.12*longHair);
    let sunlit=mix(smoothstep(-.14,.11,d),smoothstep(-.52,.83,d),.38)
      *mix(smoothstep(.24,.68,lit),lit,.52);
    let gold=smoothstep(.53,.87,d)*lit;
    let sky=mix(vec3f(1.,.876,.63),vec3f(.49,.72,1.),frame.weather.y);
    let ambient=mix(vec3f(.626,.529,.527),vec3f(.778,.811,.94),bend);
    var light=mix(ambient,vec3f(1.026,.96,.85),sunlit)+gold*vec3f(.066,.075,.052);
    let elevation=max(0.,v.world.y+frame.view.w);
    let contact=1.-smoothstep(1.,54.,elevation);
    light+=frame.bounce.rgb*(1.-bend)*exp(-elevation*.004);
    light*=(1.-.33*contact)*mix(vec3f(.85,.886,.955),vec3f(1.),lit);
    let edge=1.-clamp(dot(N,V),0.,1.);
    let rim=smoothstep(.57,.91,edge+.09*paint.r)*smoothstep(-.29,.68,d)*clear;
    let spec=pow(max(0.,dot(N,H)),16.)*lit;
    let gloss=select(select(.015,.09,v.kind==7.),.16,v.kind==5.);
    var rgb=base*light+sky*(.052*gold+gloss*(.42*spec+.58*smoothstep(.75,.92,spec)));
    rgb+=vec3f(.039,.071,.114)*(.51+.49*bend)*(1.-sunlit);

    var details=0.;
    if(v.kind>=11. && v.pigment.z>.3) {
      details=(1.-smoothstep(.52,.98,abs(v.pigment.x)))*smoothstep(.32,.85,v.pigment.z);
      rgb=mix(rgb,base*(vec3f(.39)+.61*light),details*.9);
    }
    let pigment=(1.-details*.77)*select(1.,.38,v.kind==5. || v.kind==7.);
    rgb+=(vec3f(.19)+rgb)*(.068*paint.r+fiber*(.162+.176*longHair))*pigment;
    let nap=smoothstep(.29,.92,edge+fiber*.34)*(.56+.44*bend);
    rgb+=sky*nap*(.052+.099*longHair)*(.45+.55*lit)*pigment;

    // Reconstruir la tangente de cada mechón con la curvatura de la piel.
    // Una banda de reflejo alargada recorre el pelo y las barbas de las alas.
    let strand=select(v.fiber.x,v.rest.x-.24*v.rest.z,feather);
    let tangent=dpdx(v.world)*dpdy(strand)-dpdy(v.world)*dpdx(strand);
    if(longHair>0. || feather) {
      let T=tangent*inverseSqrt(max(.0000001,dot(tangent,tangent)));
      let sine=clamp(1.-pow(abs(dot(T,H)),2.),0.,1.);
      let silk=pow(sine,9.)*smoothstep(-.24,.78,d)*lit;
      let tint=select(sky,vec3f(.58,.83,1.),feather);
      rgb+=tint*silk*(.097+.135*fiber);
      rgb+=sky*(.13+.16*fiber)*smoothstep(.45,1.,edge)*clear*(.36+.64*bend);
    }
    rgb+=sky*(.36+.12*frame.weather.y)*rim;
    rgb+=frame.bounce.rgb*((1.-bend)*.26+.064)*(1.-contact*.55)*(1.-details);
    rgb*=mix(vec3f(.871,.931,.975),vec3f(1.),clear);
    let gray=dot(rgb,vec3f(.267,.641,.092));
    rgb=mix(rgb,vec3f(gray),.021+.139*frame.weather.y);
    let glow=glowAt(v.world,N)*(vec3f(.53)+.81*base);
    return atmospheric(rgb*frame.tint.rgb+glow);
  }
`;

// Cerdas finas que prolongan la curva de los mechones en la silueta.
// Se dibujan como cintas estrechas, con la misma profundidad que la piel.
IB.gpuFibers=`
  struct Strand {
    @location(0) root:vec3f,
    @location(1) normal:vec3f,
    @location(2) pigment:vec3f,
    @location(3) joints:vec3f,
    @location(4) growth:vec4f
  }
  struct FiberPoint {
    @builtin(position) clip:vec4f,
    @location(0) color:vec3f
  }
  @vertex fn fiberVertex(v:Strand,@builtin(vertex_index) id:u32)->FiberPoint {
    let t=f32(id/2u)*.5;
    let side=f32(id%2u)*2.-1.;
    let phase=v.growth.w;
    let slope=frame.view.z;
    let m=skin(v.joints);
    let r=facing();
    let n=normalize(r*(m*vec4f(v.normal,0.)).xyz);
    let root=posed(v.root,m,r);
    let axis=r*(m*vec4f(v.growth.xyz,0.)).xyz;
    let curve=n*(t*(5.+4.*phase)-t*t*3.-.96);
    let wind=frame.breeze.x*sin(frame.stage.z*2.7+.033*root.y+.043*root.x);
    let p=root+t*axis+curve+vec3f(wind,-1.7*phase,0.)*t*t;
    let tangent=vec2f(axis.x,axis.y-slope*axis.z)+vec2f(.001);
    let across=normalize(vec2f(-tangent.y,tangent.x));
    let offset=side*(.66+.77*phase)*(1.-.98*t)*across;
    let xy=vec2f(p.x,p.y-slope*p.z)*(1.+p.z*.00026)+offset-vec2f(0,240);
    let clip=vec4f(xy/312.,.5-(p.z+slope*p.y)*.69/624.,1.);
    let q=fromSun(root);
    let facingLight=dot(n,normalize(frame.sun.xyz));
    let sun=shadowAt(q-vec3f(0,0,.006))*smoothstep(-.24,.72,facingLight)*canopy(p);
    let light=mix(vec3f(.645,.56,.58)+.09*n.y*vec3f(1.),vec3f(1.05,.988,.88),sun);
    let glow=vec3f(1.,.84,.62)*(.085+.155*sun)*t;
    let color=(v.pigment*light*(.91+.18*phase)+glow)*frame.tint.rgb;
    return FiberPoint(clip,mix(color,vec3f(.57,.63,.61),frame.bounce.w));
  }
  @fragment fn fiberColor(@location(0) color:vec3f)->@location(0) vec4f {
    return vec4f(color,1.);
  }
`;
