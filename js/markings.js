// Marcas de la piel en su postura de enlace. Los contornos se deforman
// con la malla, incluidos los cambios de dirección entre el pecho y el ala.
IB.markingShader = `
  const vec3 charcoal=vec3(.216,.178,.187);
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

  vec3 hide(vec3 base,vec3 p,bool ox) {
    float x=abs(p.x);
    if(!ox) {
      // Manchas oblicuas de tamaño irregular. Conservar el claro del pecho.
      vec2 uv=vec2(x+.48*p.z+8.*sin(p.y*.026)+12.*sign(p.x),p.y-.34*x);
      float dark=mottles(uv/vec2(23.,26.));
      float side=smoothstep(13.,47.,x)+1.-smoothstep(-9.,24.,p.z);
      base=mix(base,charcoal*vec3(1.,.8,.72),.91*dark*min(1.,side)*smoothstep(41.,65.,p.y));
    }
    float dx=abs(x-(ox?68.:55.));
    float seam=ox?dx:abs(dx-11.-.063*(p.z-32.));
    float split=ink((seam-(ox?2.45:1.28))*.7)*smoothstep(18.,36.,p.z);
    vec3 toe=ox?mix(charcoal,vec3(.454,.358,.305),smoothstep(9.,44.,p.z)):
      mix(vec3(.89,.59,.312),vec3(1.,.868,.689),smoothstep(-13.,36.,p.z));
    toe=mix(toe,ox?charcoal*.5:vec3(.43,.231,.131),split);
    return mix(toe,base,smoothstep(24.,38.,p.y-.13*p.z));
  }

  const vec3 bronze=vec3(.767,.382,.154);
  const vec3 amber=vec3(1.,.736,.311);
  // Dos marcas bordadas en el faldón. La hoja del lince y las astas del toro.
  vec3 tabard(vec3 uv) {
    float x=abs(uv.x), h=uv.y;
    bool ox=uv.z>.5;
    float fold=.51+.23*cos(x*6.)+.16*uv.x;
    vec3 silk=ox?mix(vec3(.321,.111,.154),vec3(.817,.196,.138),fold):
      mix(vec3(.059,.157,.211),vec3(.067,.629,.598),fold);
    float v=h+x*.32;
    float hem=ink(abs(v-.886)-.024);
    float emblem=ox?blade(vec2(x,h),vec2(.0,.63),vec2(.59,.325),.085,.003):
      ink(abs(h-.48)*1.46+x-.246);
    float braid=max(hem,emblem);
    return mix(silk,mix(bronze,amber,.89-.53*x)+.29*power,braid);
  }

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
