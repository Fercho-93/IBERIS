// Las señas de cada especie se dibujan en su postura de enlace. Conservan
// el borde durante el giro y siguen los pesos de la piel al flexionarse.
IB.markingShader = `
  const vec3 charcoal=vec3(.132,.12,.157);
  const vec3 mint=vec3(.17,.855,.636);

  // Lunares ocres que se afilan con la edad.
  float fleck(vec2 p,vec2 origin,vec2 radius) {
    vec2 d=(p-origin)/radius;
    d.x+=.23*d.y*d.y*sign(origin.x);
    return ink(mix(length(d),abs(d.x)+abs(d.y),.08+.54*focus.z)-.83);
  }

  vec3 bib(vec3 p) {
    float x=abs(p.x), y=p.y-169.-35.*focus.z;
    float height=y-.78*x;
    vec3 collar=mix(charcoal,vanilla,ink(-height-21.));
    float stem=ink(abs(height+30.)-3.1);
    stem=max(stem,kite(vec2(x,y),vec2(0.,-33.),vec2(9.,19.)));
    return mix(collar,mint+.35*power,stem*focus.z);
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
      mark=fleck(a,vec2(-13.,-15.),vec2(10.,15.));
      mark=max(mark,fleck(a,vec2(13.,-23.),vec2(8.,11.)));
      mark=max(mark,fleck(a,vec2(-5.,-45.),vec2(6.,9.)));
      mark*=smoothstep(54.,68.,across);
      // El puño oscuro acaba en un espolón hacia el codo.
      float u=p.y-(fore?73.:63.)-age*13.+.37*along;
      u-=16.*smoothstep(58.,72.,across);
      vec3 paw=mix(vec3(.267,.205,.211),charcoal,smoothstep(22.,56.,p.y));
      float toe=p.z-(fore?84.:-101.);
      float offset=abs(across-(fore?45.:50.));
      float groove=abs(offset-10.)-.136*max(0.,25.-p.y);
      paw=mix(paw,charcoal,ink(groove)*smoothstep(27.,36.,toe));
      base=mix(base,paw,ink(u));
      base=mix(base,vec3(.997,.753,.295),ink(abs(u-8.)-3.));
      if(p.y<4.) {
        vec2 sole=vec2(offset,toe);
        float pad=oval(sole,vec2(0.,2.),vec2(14.,11.));
        pad=max(pad,oval(sole,vec2(0.,23.),vec2(4.5,6.)));
        pad=max(pad,oval(sole,vec2(12.,20.),vec2(4.5,5.5)));
        base=mix(base,vec3(.501,.269,.244),pad);
      }
    } else {
      vec2 a=vec2(side.x+.33*side.y,side.y);
      mark=fleck(a,vec2(-128.,38.),vec2(14.,14.));
      mark=max(mark,fleck(a,vec2(-104.,59.),vec2(9.,10.)));
      mark=max(mark,fleck(a,vec2(-82.,42.),vec2(12.,16.)));
      mark=max(mark,fleck(a,vec2(-50.,25.),vec2(10.,12.)));
      mark=max(mark,fleck(a,vec2(-26.,48.),vec2(9.,12.)));
      mark=max(mark,fleck(a,vec2(-9.,11.),vec2(12.,15.)));
      mark=max(mark,fleck(a,vec2(-35.,-9.),vec2(8.,10.)));
      mark=max(mark,fleck(a,vec2(11.,-19.),vec2(7.,10.)));
      mark=max(mark,fleck(a,vec2(18.,42.),vec2(12.,17.)));
      vec2 back=vec2(across,p.z);
      float mantle=ink(across-17.-age*14.+.1*min(p.z,0.));
      mantle=max(mantle,kite(back,vec2(0.,-91.),vec2(42.,29.)));
      mantle=max(mantle,kite(back,vec2(0.,-25.),vec2(39.,33.)));
      mark=max(mark,mantle*smoothstep(35.,65.,side.y));
      mark=max(mark,kite(vec2(across,side.y),vec2(23.,17.),vec2(10.,14.))*(1.-smoothstep(-170.,-158.,side.x)));
    }
    // El dibujo de la escápula continúa de la espalda al brazo.
    float mantle=blade(side,vec2(53.,9.),vec2(69.,97.),2.,24.);
    mantle=max(mantle,blade(side,vec2(54.,12.),vec2(25.,70.),.5,14.));
    float accent=blade(side,vec2(55.,28.),vec2(65.,94.),0.,9.);
    float flash=accent*age*smoothstep(15.,69.,across);
    vec3 spots=mix(vec3(.305,.14,.121),charcoal,age);
    base=mix(base,spots,.97*mark);
    base=mix(base,charcoal,mantle);
    return mix(base,mint+power*.4,flash);
  }

  const vec3 bronze=vec3(.791,.259,.095);
  const vec3 amber=vec3(1.,.649,.192);
  vec3 horn(vec3 uv) {
    float t=uv.x+.017*uv.y, age=focus.z;
    vec3 ivory=mix(vec3(.436,.174,.059),vec3(.951,.549,.182),smoothstep(.07,.31,t));
    ivory=mix(ivory,vec3(1.,.903,.668),smoothstep(.34,.58,t));
    float trim=ink(abs(t-.29)-.045);
    float dark=ink(.736-age*.176-t);
    float band=ink(abs(t-.834+age*.166)-.024);
    ivory=mix(ivory,charcoal,max(trim,dark));
    return mix(ivory,amber+.31*power,band*age);
  }

  vec3 mantle(vec3 base,vec3 p,bool leg) {
    float age=focus.z;
    vec2 side=vec2(p.z,p.y-166.-35.*age);
    float across=abs(p.x);
    vec3 bronzeLight=mix(bronze,amber,smoothstep(-74.,125.,side.y));
    // Una horquilla en la paleta. El trazo sigue el lomo hasta la cruz.
    float height=side.y+.46*side.x;
    float cover=ink(22.-height-.31*age*abs(side.x))*smoothstep(-128.,-56.,side.x);
    float peak=side.x-52.;
    float groove=side.y-.79*abs(peak)+23.;
    float shield=ink(-groove)*smoothstep(-42.,35.,side.x);
    base=mix(base,charcoal,.79*max(shield,cover));
    float outer=ink(abs(groove)-8.)*smoothstep(-46.,14.,side.x);
    float inner=ink(abs(groove-28.)-5.)*smoothstep(-11.,24.,side.x);
    float blaze=kite(side,vec2(52.,43.),vec2(13.,31.));
    float gold=max(inner,blaze)*age;
    float shoulder=smoothstep(55.,83.,across);
    float trail=blade(side,vec2(9.,28.),vec2(-122.,71.),7.,.09);
    base=mix(base,bronzeLight,max(outer,trail)*shoulder);
    base=mix(base,amber+.28*power,gold*shoulder);
    if(leg) {
      float ankle=p.y-(p.z>0.?69.:62.)-.33*abs(across-47.)-6.*age;
      base=mix(base,charcoal,ink(ankle));
      base=mix(base,bronzeLight,ink(abs(ankle)-4.));
      base=mix(base,amber,ink(abs(ankle+14.)-2.6)*age);
      vec2 toe=vec2(abs(across-(p.z>0.?45.:50.)),p.z-(p.z>0.?84.:-101.));
      float split=ink(toe.x-2.8)*smoothstep(20.,28.,toe.y);
      vec3 hoof=mix(vec3(.347,.227,.211),charcoal,max(split,smoothstep(17.,29.,toe.x)));
      base=mix(base,hoof,ink(p.y-31.));
    }
    return base;
  }

  const vec3 midnight=vec3(.11,.119,.228);
  const vec3 ice=vec3(.586,.801,1.);

  vec3 plumage(vec3 base,vec3 p) {
    float x=abs(p.x), y=p.y-157.-focus.z*20.;
    float collar=y-.57*x-8.*smoothstep(27.,52.,x)+6.*smoothstep(52.,76.,x);
    float front=smoothstep(29.,81.,p.z);
    // El manto de la nuca cubre los hombros y acaba en un pico sobre el peto.
    vec3 bib=mix(vec3(.413,.455,.651),midnight,smoothstep(14.,55.,collar));
    float fringe=collar+14.*abs(fract(x*.025+.5)-.5);
    base=mix(base,bib,ink(6.-fringe)*front);
    float edge=ink(abs(collar-17.)-4.);
    base=mix(base,ice,edge*front);
    float star=kite(vec2(x,y),vec2(0.,39.),vec2(14.,27.));
    float inner=kite(vec2(x,y),vec2(0.,41.),vec2(6.,14.));
    base=mix(base,vanilla+power*.3,star*front);
    base=mix(base,midnight,inner*front);
    // Plumas del pecho en hileras contrapeadas, cada una con una nervadura.
    vec2 a=vec2(x/39.,(y-.29*x+23.)/37.);
    float row=floor(a.y+.5);
    float col=fract(a.x+.5*mod(row,2.)+.5)-.5;
    float h=a.y-row;
    // Barbas curvas y una punta alargada.
    float stem=blade(vec2(col,h),vec2(0.,-.355),vec2(.036,.16),.005,.086);
    float barb=ink(abs(h+.096-1.09*abs(col)+.89*col*col)-.113+.32*abs(col));
    float coverage=front*ink(collar+5.)*smoothstep(-93.,-35.,y);
    return mix(base,vec3(.222,.207,.346),max(stem,barb)*coverage*.91);
  }

  vec3 covert(vec3 base,vec3 p) {
    // El mismo dibujo continúa al extender la muñeca.
    vec2 q=vec2(abs(p.x)-90.,p.z-21.);
    vec2 pattern=vec2(q.x-.24*q.y,q.y+.24*q.x);
    float v=pattern.x-.38*abs(pattern.y-9.);
    float edge=ink(abs(v-63.)-7.);
    float bar=ink(abs(v-83.)-3.1);
    base=mix(base,midnight,ink(48.-v));
    base=mix(base,ice,edge);
    base=mix(base,vanilla,bar);
    float trio=kite(pattern,vec2(41.,9.),vec2(18.,12.));
    trio=max(trio,kite(pattern,vec2(32.,-19.),vec2(9.,6.)));
    trio=max(trio,kite(pattern,vec2(32.,37.),vec2(9.,6.)));
    base=mix(base,vanilla+power*.35,trio);
    float d=1.-cos(pattern.y*.173);
    float vein=ink(abs(v-124.+d*4.3)-4.5);
    return mix(base,ice,vein*.91);
  }
`;
