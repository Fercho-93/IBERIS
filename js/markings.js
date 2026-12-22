// Marcas de la piel en su postura de enlace. Los contornos se deforman
// con la malla, incluidos los cambios de dirección entre el pecho y el ala.
IB.markingShader = `
  const vec3 charcoal=vec3(.216,.178,.187);
  // Pelaje del lince en las coordenadas del animal sin deformar. Las
  // tres edades conservan sus motas al respirar o flexionar las patas.
  float lynxHeight() { return 170.+29.*focus.z; }
  vec3 bib(vec3 p) {
    float x=abs(p.x), y=p.y-lynxHeight();
    float depth=clamp((p.z-109.)*.019,0.,1.);
    float across=x+.24*y+.2*x*sin(y*.038);
    float ripple=sin(across*.29+.031*y)+.41*sin(across*.48+.013*y);
    float layer=y-.49*x+7.5*ripple;
    vec3 cream=mix(vec3(.902,.635,.408),parchment,.33+.63*depth);
    cream*=.9+.1*smoothstep(-7.,11.,layer);
    cream=mix(cream,parchment,.38*ink(layer+17.));
    return cream+.031*ripple+.05*paint.g;
  }

  // Los centros de las motas alternan entre filas. Cada una tiene sus
  // propios ejes y un borde de pelos cortos orientados en la misma dirección.
  float mottles(vec2 texel) {
    texel+=.126*sin(texel.yx*1.48+texel*.4);
    texel.x+=.51*mod(floor(texel.y),2.);
    vec2 pos=floor(texel);
    vec3 hash=fract(pos.xyx*vec3(.1831,.1477,.1862));
    hash+=dot(hash,hash.yzx+17.39);
    vec3 seed=fract((hash.xxy+hash.yzz)*hash.zyx);
    vec2 delta=fract(texel)-.5-(seed.xy-.5)*.381;
    delta.x+=delta.y*(seed.z*.606-.256);
    delta.y+=.24*abs(delta.x)-.034;
    float size=.59+seed.z*.487;
    float d=length(delta*vec2(4.11,3.82))+.135*paint.g+.089*paint.b;
    d+=.083*cos(delta.x*33.+1.8*seed.x)*delta.y*4.;
    return ink(d-size);
  }

  // Ramita de tinta en el hombro. La piel mantiene el dibujo al pasar
  // del tórax al brazo. Con cada etapa se abre una hoja más.
  float branch(vec2 p) {
    float twig=blade(p,vec2(-12.-9.*focus.z,-27.-16.*focus.z),vec2(-3.,-12.),.62,1.41);
    twig=max(twig,blade(p,vec2(-3.,-12.),vec2(13.,12.),1.53,.81));
    float stem=sprout(p,vec2(9.,6.),vec2(26.,29.),5.49,1.66);
    stem=max(stem,sprout(p,vec2(-1.,-9.),vec2(32.,6.),5.64,2.52));
    stem=max(stem,sprout(p,vec2(1.,-8.),vec2(1.,23.),6.05,3.42));
    stem=max(stem,sprout(p,vec2(-12.,-28.),vec2(18.,-15.),5.01,2.61)*step(.3,focus.z));
    stem=max(stem,sprout(p,vec2(-13.,-29.),vec2(-17.,-1.),4.88,2.2)*step(.8,focus.z));
    return max(stem,twig);
  }
  // Una misma coordenada recorre el espinazo, los flancos y los muslos.
  // Al bajar del vientre se abre sobre el contorno de cada extremidad.
  vec3 mottling(vec3 base,vec3 p) {
    float age=focus.z;
    float height=lynxHeight();
    float y=p.y-height, x=abs(p.x);
    bool fore=p.z>0.;
    float offset=x-(fore?45.:50.);
    float flex=clamp(-y/height,0.,1.);
    float knee=smoothstep(.04,.37,flex)*(1.-smoothstep(.37,.693,flex));
    float hock=smoothstep(.37,.69,flex)*(1.-smoothstep(.69,.85,flex));
    float axis=fore?72.-8.*knee+12.*smoothstep(.43,.88,flex) : -124.+27.*knee-16.*hock;
    float limb=smoothstep(.165,.447,flex);
    float arc=atan(p.z-axis,offset+4.)*mix(39.,27.,smoothstep(.29,.64,flex));
    float lengthwise=mix(p.z,axis+arc,limb);
    float crosswise=atan(x,max(.01,y-7.))*67.-min(0.,y-7.);
    vec2 weave=vec2(lengthwise-.194*crosswise,crosswise+.126*lengthwise);
    float spots=mottles(weave/vec2(33.,30.));
    spots*=smoothstep(41.,55.,p.y)*(1.-smoothstep(134.,153.,p.z));
    spots*=mix(1.,smoothstep(17.,36.,x),smoothstep(.04,.31,flex));
    vec2 shoulder=vec2(85.-rest.z,rest.y-height+4.);
    float reserve=1.-smoothstep(.95,1.09,length((shoulder-vec2(3.,-6.))/vec2(41.,44.+7.*age)));
    float mark=branch(shoulder)*smoothstep(38.,55.,x);
    vec3 inkColor=mix(vec3(.321,.177,.12),chocolate,.23+.58*age);
    base=mix(base,inkColor,.952*spots*(1.-reserve));
    base=mix(base,mix(chocolate,vec3(1.,.718,.16),.87*power),mark);
    if(y<0.) {
      vec3 down=mix(vec3(1.,.782,.512),parchment,smoothstep(.03,.62,flex));
      base=mix(base,down,(1.-smoothstep(17.,44.,x))*.54*limb);
      // La marca crema sigue el relieve de los dedos hasta la planta.
      float toe=rest.z-(fore?84.:-124.);
      float u=abs(rest.x)-(fore?45.:50.);
      float seam=abs(abs(u)-12.-.071*(toe-30.));
      float edging=rest.y-.185*toe+abs(u)*.139-1.42*cos(u*.264)+paint.g;
      vec3 paw=mix(vec3(.98,.724,.434),parchment,smoothstep(-26.,18.,toe));
      paw=mix(paw,chocolate,ink(seam-1.11)*smoothstep(17.,36.,toe));
      base=mix(base,paw,ink(edging-28.));
      if(rest.y<4.) {
        vec2 sole=vec2(abs(u),toe);
        float pad=oval(sole,vec2(0.,2.),vec2(16.,12.));
        pad=max(pad,oval(sole,vec2(0.,29.),vec2(7.,8.)));
        pad=max(pad,oval(sole,vec2(19.,23.),vec2(6.,7.)));
        base=mix(base,vec3(.501,.269,.244),pad);
      }
    }
    return base;
  }

  const vec3 bronze=vec3(.767,.382,.154);
  const vec3 amber=vec3(1.,.736,.311);
  vec3 horn(vec3 uv) {
    float t=uv.x+.021*uv.y+.004*paint.r, age=focus.z;
    vec3 ivory=mix(vec3(.546,.291,.147),vec3(.903,.691,.413),smoothstep(.067,.37,t));
    ivory=mix(ivory,vanilla,smoothstep(.33,.56,t));
    // Líneas de crecimiento cada vez más juntas en la base del asta.
    float ring=pow(.5+.5*cos(t*97.+16.*sin(t*3.1)),6.);
    ivory*=1.-(.118*ring+.039*paint.g)*(1.-smoothstep(.42,.694,t));
    float cap=smoothstep(.739-age*.119,.94-age*.065,t);
    float thread=ink(abs(t-.621+age*.076)-.012);
    ivory=mix(ivory,charcoal,cap);
    return mix(ivory,amber+.31*power,thread*age*.75);
  }

  vec3 mantle(vec3 base,vec3 p,bool leg) {
    float age=focus.z;
    vec2 side=vec2(p.z,p.y-166.-35.*age);
    float across=abs(p.x);
    vec3 bronzeLight=mix(bronze,amber,smoothstep(-74.,125.,side.y));
    float saddle=side.y+.23*side.x+9.*cos(side.x*.047);
    float cover=smoothstep(8.,44.,saddle)*smoothstep(-133.,-27.,side.x);
    float peak=side.x-52.;
    float groove=side.y-.0081*peak*peak+31.;
    float shield=smoothstep(-4.,5.,groove)*smoothstep(-55.,26.,side.x);
    base=mix(base,charcoal,.71*max(shield,cover));
    float shoulder=smoothstep(55.,83.,across);
    vec2 a=vec2(peak,groove);
    float sweep=blade(a,vec2(-58.,12.),vec2(-11.,3.),.4,6.);
    sweep=max(sweep,blade(a,vec2(-11.,3.),vec2(53.,11.),6.,.2));
    float flame=leaf(a,vec2(-5.+.185*groove,41.),vec2(11.,22.));
    float gold=max(flame,blade(a,vec2(-21.,25.),vec2(-47.,63.),3.,.2));
    gold=max(gold,blade(a,vec2(24.,29.),vec2(36.,61.),4.,.2));
    float flecks=oval(a,vec2(-37.,19.),vec2(4.,5.));
    flecks=max(flecks,oval(a,vec2(28.,18.),vec2(4.,4.)));
    base=mix(base,bronzeLight,max(sweep,flecks)*shoulder*(.6+.4*age));
    base=mix(base,amber+.28*power,gold*age*shoulder);
    if(leg) {
      float ankle=p.y-(p.z>0.?69.:62.)-.33*abs(across-47.)-6.*age;
      base=mix(base,charcoal,1.-smoothstep(-11.,35.,ankle));
      vec2 toe=vec2(abs(across-(p.z>0.?45.:50.)),p.z-(p.z>0.?84.:-101.));
      float split=ink(toe.x-2.8)*smoothstep(20.,28.,toe.y);
      vec3 hoof=mix(vec3(.398,.291,.226),charcoal,max(split,smoothstep(17.,29.,toe.x)));
      base=mix(base,hoof,ink(p.y-31.+.118*toe.y));
      base=mix(base,bronzeLight,age*.62*leaf(vec2(toe.x,p.y-.16*toe.y),vec2(0.,46.),vec2(7.,12.)));
    }
    return base;
  }

  const vec3 midnight=vec3(.174,.199,.294);
  const vec3 ice=vec3(.58,.764,.811);

  // Hileras contrapeadas de coberteras, con una punta crema y la sombra
  // que cada pluma recibe de la fila anterior.
  vec3 down(vec3 base,vec2 q,vec3 edge,vec3 barb) {
    float row=floor(q.y);
    float col=fract(q.x+.5*mod(row,2.))-.5;
    float y=fract(q.y)-.94*col*col;
    float shade=1.-smoothstep(.21,.57,y);
    base*=.98+.11*shade;
    float arc=ink(abs(y-.19)-.095+.274*col*col);
    float tip=blade(vec2(col,y),vec2(0.,.16),vec2(.023,.66),.011,.095);
    base=mix(base,edge,arc*.71);
    return mix(base,barb,tip*.88);
  }
  vec3 plumage(vec3 base,vec3 p) {
    float x=abs(p.x),y=p.y-157.-focus.z*20.;
    float collar=y-.41*x-8.*smoothstep(27.,52.,x)+6.*smoothstep(52.,76.,x);
    float front=smoothstep(21.,71.,p.z);
    vec2 breast=vec2(x/32.,(y-.19*x+84.)/29.);
    vec3 warm=down(base,breast,vanilla,vec3(.481,.317,.235));
    vec3 cool=down(base,vec2(p.x/31.,y/27.),ice,midnight);
    base=mix(base,cool,(1.-front)*.58);
    base=mix(base,warm,front*smoothstep(-102.,-42.,y));
    float fringe=collar+31.*pow(abs(fract(x*.034+.5)-.5),2.);
    vec3 bib=mix(vec3(.357,.487,.547),midnight,smoothstep(2.,62.,collar));
    base=mix(base,bib,ink(-fringe-6.)*front);
    base=mix(base,ice,.61*ink(abs(fringe-2.)-3.1)*front);
    float drop=leaf(vec2(x,y),vec2(0.,26.),vec2(10.,21.));
    float inner=leaf(vec2(x,y),vec2(0.,31.),vec2(5.,11.));
    base=mix(base,amber+power*.33,drop*front);
    return mix(base,vanilla,inner*front);
  }
  vec3 covert(vec3 base,vec3 p) {
    vec2 q=vec2(abs(p.x)-90.,p.z-21.);
    vec2 pattern=vec2(q.x-.24*q.y,q.y+.24*q.x);
    float v=pattern.x-.0047*pow(abs(pattern.y-9.),2.);
    base=mix(base,midnight,smoothstep(61.,94.,v));
    vec2 feathers=vec2(pattern.y/29.,(129.-v)/32.);
    base=down(base,feathers,ice,midnight);
    float tip=leaf(pattern,vec2(38.,9.),vec2(12.,9.));
    tip=max(tip,leaf(pattern,vec2(31.,-19.),vec2(7.,5.)));
    tip=max(tip,leaf(pattern,vec2(28.,37.),vec2(9.,6.)));
    return mix(base,vanilla+power*.35,tip);
  }
`;
