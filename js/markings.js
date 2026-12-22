// Marcas de la piel en su postura de enlace. Los contornos se deforman
// con la malla, incluidos los cambios de dirección entre el pecho y el ala.
IB.markingShader = `
  const vec3 charcoal=vec3(.216,.178,.187);
  const vec3 mint=vec3(.288,.689,.528);

  // Motas de formas distintas. En el flanco algunas se abren en roseta.
  float fleck(vec2 p,vec2 origin,vec2 radius) {
    vec2 d=(p-origin)/radius;
    d.x+=.21*d.y*d.y*sign(origin.x);
    float spot=ink(length(d)-.88);
    float gap=ink(length(d-vec2(.24,-.26))-.43);
    return spot*(1.-gap*.76*smoothstep(8.,13.,radius.x)*(.5+.5*focus.z));
  }

  vec3 bib(vec3 p) {
    float x=abs(p.x), y=p.y-169.-35.*focus.z;
    float height=y-.53*x+.12*x*sin(.16*x);
    vec3 ivory=mix(vec3(.935,.753,.484),vanilla,smoothstep(-63.,-21.,height));
    vec3 collar=mix(charcoal,ivory,ink(-height-35.));
    float stem=leaf(vec2(x,y),vec2(0.,-23.),vec2(7.,15.));
    float vein=blade(vec2(x,y),vec2(12.,-19.),vec2(22.,-2.),2.3,.21);
    return mix(collar,mint+.35*power,max(stem,vein)*focus.z);
  }

  vec3 mottling(vec3 base,vec3 p,bool leg) {
    float age=focus.z;
    vec2 side=vec2(p.z,p.y-169.-35.*age);
    float across=abs(p.x);
    float mark=0.;
    if(leg) {
      bool fore=p.z>0.;
      float along=side.x+(fore?-72.:92.);
      vec2 a=vec2(along+.225*side.y,side.y);
      mark=fleck(a,vec2(-13.,-15.),vec2(9.,13.));
      mark=max(mark,fleck(a,vec2(13.,-23.),vec2(7.,9.)));
      mark=max(mark,fleck(a,vec2(-5.,-45.),vec2(6.,8.)));
      mark=max(mark,fleck(a,vec2(15.,-56.),vec2(4.,6.)));
      mark=max(mark,fleck(a,vec2(-9.,-72.),vec2(5.,7.)));
      mark*=smoothstep(54.,68.,across);
      // El pelo se oscurece en la muñeca y vuelve a aclarar en los dedos.
      float u=p.y-(fore?64.:59.)-age*9.+.17*along;
      u-=16.*smoothstep(58.,72.,across)+5.*sin(.093*along);
      float toe=p.z-(fore?84.:-101.);
      float offset=abs(across-(fore?45.:50.));
      float groove=abs(offset-10.)-.136*max(0.,25.-p.y);
      vec3 paw=mix(vec3(.451,.289,.199),charcoal,smoothstep(15.,56.,p.y));
      float socks=p.y-.22*toe+offset*.13+3.*cos(offset*.35);
      paw=mix(paw,vanilla,ink(socks-22.));
      paw=mix(paw,charcoal,ink(groove)*smoothstep(27.,36.,toe));
      base=mix(base,vec3(.725,.373,.161),.73*(1.-smoothstep(-2.,28.,u)));
      base=mix(base,paw,ink(u));
      if(p.y<4.) {
        vec2 sole=vec2(offset,toe);
        float pad=oval(sole,vec2(0.,2.),vec2(14.,11.));
        pad=max(pad,oval(sole,vec2(0.,23.),vec2(4.5,6.)));
        pad=max(pad,oval(sole,vec2(12.,20.),vec2(4.5,5.5)));
        base=mix(base,vec3(.501,.269,.244),pad);
      }
    } else {
      vec2 a=vec2(side.x+.33*side.y,side.y);
      mark=fleck(a,vec2(-128.,38.),vec2(11.,14.));
      mark=max(mark,fleck(a,vec2(-104.,59.),vec2(8.,10.)));
      mark=max(mark,fleck(a,vec2(-88.,34.),vec2(14.,16.)));
      mark=max(mark,fleck(a,vec2(-62.,11.),vec2(7.,9.)));
      mark=max(mark,fleck(a,vec2(-52.,39.),vec2(8.,10.)));
      mark=max(mark,fleck(a,vec2(-24.,49.),vec2(7.,10.)));
      mark=max(mark,fleck(a,vec2(-14.,13.),vec2(13.,16.)));
      mark=max(mark,fleck(a,vec2(-39.,-13.),vec2(8.,9.)));
      mark=max(mark,fleck(a,vec2(-3.,-17.),vec2(6.,8.)));
      mark=max(mark,fleck(a,vec2(21.,32.),vec2(8.,12.)));
      mark=max(mark,fleck(a,vec2(14.,61.),vec2(7.,8.)));
      mark=max(mark,fleck(a,vec2(42.,48.),vec2(9.,12.)));
      vec2 back=vec2(across,p.z);
      float streak=ink(across-9.-age*7.+.038*abs(p.z)+4.*sin(.122*p.z));
      streak=max(streak,leaf(back,vec2(0.,-92.),vec2(32.,26.)));
      streak=max(streak,leaf(back,vec2(0.,-28.),vec2(24.,25.)));
      mark=max(mark,streak*smoothstep(35.,65.,side.y));
      mark=max(mark,leaf(vec2(across,side.y),vec2(23.,17.),vec2(10.,14.))*(1.-smoothstep(-170.,-158.,side.x)));
    }
    // El dibujo de la escápula continúa de la espalda al brazo.
    vec2 shoulder=side-vec2(.17*side.y-6.*sin(.065*side.y),0.);
    float fold=blade(shoulder,vec2(57.,18.),vec2(71.,99.),1.,17.);
    fold=max(fold,blade(shoulder,vec2(69.,2.),vec2(98.,84.),.5,10.));
    float flash=blade(shoulder,vec2(61.,38.),vec2(72.,92.),.2,6.)*age*smoothstep(15.,69.,across);
    vec3 spots=mix(vec3(.421,.222,.144),charcoal,age*.86);
    base=mix(base,spots,.97*mark);
    base=mix(base,spots,fold);
    return mix(base,mint+power*.4,flash);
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
