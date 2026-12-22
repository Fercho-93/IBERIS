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
  @group(1) @binding(5) var daubs:texture_2d<f32>;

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
      var weight=select(frame.sun.w*select(1.,.46,v.kind==2.)*(.96-.19*max(0.,axis.y)),.02,v.kind==10.);
      if(frame.breeze.w>0. && v.kind!=10.) {
        let pressure=1.-.24*axis.y+.11*sin(.11*v.point.y+.071*v.point.x);
        weight=frame.sun.w*select(1.77,1.01,v.kind==2. || v.kind==9.)*pressure;
      }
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

  // Motivos en el propio manto, con el mismo trazo de la frente del lince.
  // Los centros de hombros y patas se desplazan durante el crecimiento.
  fn markings(p:vec3f,color:vec3f,kind:f32,grain:vec3f)->vec3f {
    let age=frame.focus.z;
    let x=abs(p.x);
    var hue=color;
    if(frame.breeze.w==1.) {
      let y=p.y-170.-20.*age;
      if(x>53. && y>55. && y<146. && p.z>7. && kind<4.) {
        let q=vec2f(x-75.+.16*(y-102.),y-100.)+grain.xy*1.7;
        let primary=sprout(q,vec2f(3,-21),vec2f(-10,22),4.9,1.7);
        let small=sprout(q,vec2f(5,-16),vec2f(11,14),3.7,-1.7);
        let spot=sprout(q,vec2f(7,-20),vec2f(21,-2),3.23,.5);
        let front=smoothstep(7.,20.,p.z);
        hue=mix(hue,vec3f(.199,.122,.114),max(primary,max(small,spot))*front*.89);
      }
      if(kind==1. || kind==3.) {
        let pale=smoothstep(.35,1.,color.r);
        let inner=1.-smoothstep(8.,39.,x+.05*(p.y-95.)+grain.x*8.);
        let bib=smoothstep(1.,23.,p.z)*smoothstep(94.,184.,p.y);
        hue=mix(hue,vec3f(1.,.844,.621),pale*inner*bib*.91);
      }
    } else if(frame.breeze.w==2.) {
      if(kind==9.) {
        let light=smoothstep(.37,.84,hue.r);
        let ice=smoothstep(.02,.23,hue.b-hue.r);
        hue=mix(hue,vec3f(.2,.48,.64),ice*.48);
        hue=mix(hue,vec3f(1.,.88,.659),light*.48);
      }
    } else {
      if(kind==2. || kind==9.) {
        let copper=smoothstep(.03,.24,hue.r-hue.b);
        hue=mix(hue,vec3f(.627,.282,.122),copper*.59);
      }
    }
    return hue;
  }

  // Coordenadas de pigmento antes de articular la malla. Los trazos rotan
  // alrededor de la cabeza y se ciñen al eje de cada mechón.
  fn tempera(v:Surface,N:vec3f,L:vec3f,V:vec3f,coat:vec3f,lit:f32,clear:f32)->vec4f {
    let p=v.rest;
    let hair=v.kind==2.;
    let head=v.kind>=11.;
    let bone=v.kind==5. || v.kind==7.;
    let mask=select(0.,smoothstep(.21,.89,v.pigment.z),head);
    let sweep=clamp(p.x*.024,-1.,1.)*(.23+.25*sin(p.y*.025));
    let flank=smoothstep(.35,.84,abs(v.fiber.x));
    let face=vec2f(p.x+sweep*p.y*.27+.18*p.z,p.y+.33*p.z);
    let side=vec2f(p.z-.47*p.y,p.y-.58*p.x);
    let comb=v.fiber.xy*vec2f(52.,78.)+p.xy*.34;
    let front=select(face,comb,hair);
    let wide=textureSample(daubs,repeatLinear,front/183.).rgb;
    let wrap=textureSample(daubs,repeatLinear,side/183.).rgb;
    let daub=mix(wide,wrap,select(flank,.14,hair))-vec3f(.5);
    let stroke=dot(daub,vec3f(.69,.73,.32))+.16*paint.g;
    // Agrupar las superficies en sombra, medio tono, luz y toques de sol.
    let up=.5+.5*N.y;
    let facing=clamp(dot(N,V),0.,1.);
    let incidence=dot(N,L);
    let tilt=mix(incidence,.51+.32*v.pigment.y-.24*v.pigment.x,mask*.89);
    let rough=stroke*select(.29,.41,hair);
    let value=.78*tilt+.67*(lit-.58)+.125*(up-.5)+rough;
    let light=smoothstep(.197,.278,value);
    let wash=smoothstep(-.375,.009,value);
    let shine=smoothstep(.714,.801,value);
    let base=markings(p,coat,v.kind,daub);
    let lum=dot(base,vec3f(.27,.63,.1));
    let blue=smoothstep(-.04,.22,base.b-base.r);
    let owl=frame.breeze.w==2.;
    let ochre=vec3f(.99,.74,.34);
    let sky=vec3f(.48,.72,.83);
    let hue=mix(vec3f(lum),base,1.226);
    let under=hue*vec3f(.501,.439,.548)+vec3f(.034,.026,.057);
    let shadow=select(under,hue*vec3f(.564,.614,.704)+vec3f(.024,.055,.092),owl);
    let halfTone=hue*vec3f(.79,.653,.57)+vec3f(.065,.033,.055);
    let middle=select(halfTone,hue*vec3f(.907,.892,.932)+vec3f(.041,.045,.045),owl);
    let bright=hue*vec3f(1.038,.97,.898)+vec3f(.033,.022,.008);
    let yellow=mix(vec3f(1.,.844,.535),vec3f(.78,.93,.91),blue);
    var rgb=mix(mix(shadow,middle,wash),bright,light);
    rgb=mix(rgb,yellow,shine*(.052+.27*lum));
    let cool=vec3f(.17,.295,.418)*smoothstep(.39,.92,up);
    rgb+=cool*(1.-light)*.33;
    // Los ojos conservan su esmalte y su contorno incluso a contraluz.
    rgb=mix(rgb,base*(.87+.13*light),mask*.79);
    let paper=(1.-.86*mask)*select(1.,.29,bone);
    rgb+=(rgb+vec3f(.21))*stroke*.165*paper;
    let dry=smoothstep(.32,.44,daub.y+.34*daub.z+.16*paint.b);
    rgb=mix(rgb,yellow,dry*(.106+.1*light)*paper);
    let edge=1.-facing;
    let ink=smoothstep(.7,.91,edge+.14*daub.y);
    rgb*=1.-ink*(.26-.17*light);
    let rim=smoothstep(.48,.685,edge+.18*daub.y)*smoothstep(-.05,.42,incidence)*clear;
    let glint=smoothstep(.865,.955,incidence+.092*daub.r)*lit;
    let reflected=mix(ochre,sky,blue);
    rgb+=reflected*glint*select(.063,.22,bone);
    let band=smoothstep(.551,.734,value-.37*facing+.23*stroke);
    let sunstroke=mix(vec3f(1.07,.75,.34),vec3f(1.08,.985,.79),smoothstep(.36,.86,lum));
    rgb=mix(rgb,sunstroke,(.086+.481*lum)*band*paper);
    rgb=mix(rgb,sunstroke,rim*.79);
    let reflectedSky=smoothstep(.43,.64,edge+.28*daub.x)*(1.-light)*smoothstep(.28,.65,up);
    rgb=mix(rgb,sky,.31*reflectedSky*paper);
    // El pigmento marfil de la gorguera recoge la luz de la pradera.
    let ivory=(1.-mask)*smoothstep(.59,.86,lum)*smoothstep(.35,.68,base.b);
    let shade=smoothstep(-.4,.51,value+.22*daub.g);
    let linen=mix(vec3f(.51,.477,.514),vec3f(1.,.876,.678),shade);
    let tuft=mix(linen,vec3f(1.,.968,.854),smoothstep(.35,.69,value));
    rgb=mix(rgb,tuft,ivory*.53);
    let cut=smoothstep(.66,.82,edge+daub.g*.21);
    rgb=mix(rgb,mix(vec3f(.325,.157,.133),vec3f(.106,.182,.238),blue),cut*paper*.21*(1.-rim));
    // Las hojas dejan pequeñas islas de luz que atraviesan el dibujo.
    let fleck=smoothstep(.81,.928,clear-.119*daub.x+.088*daub.g);
    let pollen=mix(vec3f(1.05,.829,.466),vec3f(.963,.967,.738),blue);
    rgb=mix(rgb,pollen,fleck*paper*light*.09*lit);
    let key=vec3f(1.,.81,.445);
    let top=smoothstep(.7,.82,up+.174*daub.g);
    let honey=smoothstep(.19,.62,incidence)*top;
    rgb+=key*(.087+.04*lum)*honey*clear*(1.-.84*mask);
    let height=max(0.,v.world.y+frame.view.w);
    let ground=1.-smoothstep(1.,39.,height);
    rgb+=frame.bounce.rgb*(1.-up)*(.56-.23*ground)*exp(-height*.005);
    rgb*=1.-.36*ground;
    rgb*=mix(vec3f(.78,.838,.915),vec3f(1.),clear);
    let lamp=glowAt(v.world,N)*(vec3f(.5)+base*.84);
    return atmospheric(rgb*frame.tint.rgb+lamp);
  }

  @fragment fn lineColor(v:Surface)->@location(0) vec4f {
    let glint=smoothstep(.04,.8,dot(normalize(v.n),normalize(frame.sun.xyz)))*canopy(v.world);
    if(frame.breeze.w>0.) {
      let ink=select(mix(vec3f(.197,.106,.114),vec3f(.48,.195,.079),glint),
        mix(vec3f(.102,.144,.212),vec3f(.41,.536,.591),glint),frame.breeze.w==2.);
      let dry=smoothstep(.19,.68,glint)*smoothstep(-.4,.51,normalize(v.n).y);
      return atmospheric(mix(ink,vec3f(1.,.727,.319),dry*.96)*frame.tint.rgb);
    }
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
    if(frame.breeze.w>0.) {return tempera(v,N,L,V,base,lit,clear);}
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
