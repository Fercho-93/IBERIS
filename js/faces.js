// Rasgos pintados sobre el volumen del cráneo en sus coordenadas de enlace.
// La forma de los párpados cambia sobre la misma superficie al cerrar los ojos.
IB.faceShader = `
  uniform vec4 expression; // parpadeo, alegría, tristeza, apertura de boca
  uniform vec3 focus;      // dirección de las pupilas y crecimiento
  const vec3 espresso=vec3(.183,.092,.096);
  const vec3 vanilla=vec3(1.,.934,.773);

  float ink(float d) {
    float w=max(.001,.57*fwidth(d));
    return 1.-smoothstep(-w,w,d);
  }
  float oval(vec2 p,vec2 origin,vec2 radius) {
    return ink(length((p-origin)/radius)-1.);
  }
  float haze(vec2 p,vec2 origin,vec2 radius) {
    vec2 v=(p-origin)/radius;
    return exp(-dot(v,v));
  }
  float line(vec2 p,vec2 a,vec2 b,float radius) {
    vec2 q=p-a, axis=b-a;
    return ink(length(q-axis*clamp(dot(q,axis)/dot(axis,axis),0.,1.))-radius);
  }

  // Los dos reflejos reciben la luz del mismo lado. Los párpados recortan
  // el iris y se encuentran en una curva distinta al sonreír y al dormir.
  vec3 eye(vec3 coat,vec2 p,vec2 center,vec2 radius,vec3 amber) {
    vec2 q=(p-vec2(sign(p.x)*center.x,center.y))/radius;
    float side=q.x*sign(p.x);
    float blink=expression.x, joy=expression.y, sad=expression.z;
    float arc=clamp(1.-side*side,0.,1.);
    float seam=(.54*joy-.34)*arc-.04-.07*side*sad;
    float lift=mix(-.087*side*sad+.064*joy,seam,blink);
    float height=max(.035,(1.-.077*sad-.075*joy)*(1.-blink));
    float contour=(length(vec2(q.x,(q.y-lift)/height))-1.)*sqrt(height);
    vec2 gaze=q-focus.xy;
    float r=length(gaze);
    vec3 iris=mix(vec3(.23,.105,.065),amber,smoothstep(.04,1.,-gaze.y+.1));
    float pupil=1.-smoothstep(.65,.71,length((gaze-vec2(0.,.115))*vec2(1.09,.93)));
    vec3 glass=mix(iris,vec3(.077,.046,.069),pupil);
    glass=mix(glass,vec3(.036,.024,.044),.7*smoothstep(.8,1.,r));
    glass=mix(glass,vec3(.43,.34,.39),.52*haze(gaze,vec2(-.12,.42),vec2(.73,.38)));
    glass+=amber*.23*haze(gaze,vec2(.18,-.71),vec2(.5,.13));
    glass=mix(glass,vec3(1.,1.,.99),oval(gaze,vec2(-.275,.32),vec2(.214,.198)));
    glass=mix(glass,vec3(1.,.96,.79),oval(gaze,vec2(.27,.094),vec2(.077,.074)));
    glass=mix(glass,vec3(1.,.86,.52),.92*oval(gaze,vec2(.48,-.52),vec2(.063,.075)));
    float lash=.08+.054*smoothstep(-.1,.65,q.y)+.035*blink;
    float outline=contour-lash;
    float lid=ink(length(vec2(max(0.,abs(q.x)-.88),q.y-seam))-.096);
    float border=mix(ink(outline),lid,smoothstep(.7,1.,blink));
    coat=mix(coat,espresso,.22*(1.-blink)*haze(q,vec2(0.,.39),vec2(1.2,.95)));
    coat=mix(coat,espresso,border);
    return mix(coat,glass,ink(contour+.012)*(1.-smoothstep(.82,1.,blink)));
  }

  vec3 mouth(vec3 coat,vec2 p,float width,float curve) {
    float joy=expression.y, sad=expression.z, open=expression.w;
    float u=clamp(p.x/width,0.,1.);
    float lip=(.045+.038*joy-.099*sad)*u*u-curve*sin(u*3.14159);
    float space=sqrt(max(0.,1.-u*u))*.138*open;
    float d=length(vec2(max(0.,p.x-width),p.y-lip));
    float inner=max(p.y-lip,lip-p.y-space);
    float dist=min(d,max(inner,p.x-width));
    vec3 color=mix(espresso,vec3(.445,.121,.129),ink(inner+.022));
    float tongue=oval(p,vec2(0.,-.13*open),vec2(width*.71,.066*open+.001));
    color=mix(color,vec3(1.,.5,.457),tongue*ink(inner+.015));
    return mix(coat,color,ink(dist-.016));
  }

  vec3 lynx(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y);
    float age=focus.z;
    vec3 gold=mix(vec3(1.,.71,.361),vec3(.927,.582,.283),age);
    vec3 coat=mix(gold,vec3(.797,.395,.168),.88*smoothstep(.17,1.,a.y));
    vec3 cinnamon=vec3(.473,.199,.112);
    // El dibujo de la frente se prolonga por la coronilla.
    float stripe=oval(a,vec2(0.,.834),vec2(.074,.41));
    stripe=max(stripe,oval(vec2(a.x-.22*(a.y-.55),a.y),vec2(.177,.81),vec2(.058,.271)));
    stripe=max(stripe,oval(a,vec2(.33,.56),vec2(.048,.066)));
    stripe=max(stripe,oval(a,vec2(.61,.45),vec2(.052,.073)));
    stripe=max(stripe,oval(a,vec2(.72,.34),vec2(.036,.043)));
    coat=mix(coat,cinnamon,stripe*smoothstep(-.37,.1,face.z));
    float cheek=-.558+.328*pow(a.x,1.86)+.26*haze(a,vec2(.12,-.49),vec2(.228,.51));
    coat=mix(coat,vanilla,smoothstep(-.025,.022,cheek-a.y));
    if(face.z<=.06) return coat;
    float joy=expression.y,sad=expression.z;
    float blush=haze(a,vec2(.681,-.344),vec2(.181,.106));
    coat=mix(coat,vec3(1.,.422,.32),(.47+.25*joy)*blush);
    float ruff=line(a,vec2(.792,-.056),vec2(1.,.065),.049);
    ruff=max(ruff,line(a,vec2(.852,-.187),vec2(1.,-.131),.032));
    coat=mix(coat,cinnamon,ruff*smoothstep(.14,.37,face.z));
    float freckles=oval(a,vec2(.692,-.338),vec2(.023,.026));
    freckles=max(freckles,oval(a,vec2(.761,-.312),vec2(.018,.021)));
    freckles=max(freckles,oval(a,vec2(.733,-.397),vec2(.016,.02)));
    coat=mix(coat,cinnamon,freckles*.81);

    // Almohadillas del bigote y trufa.
    coat=mix(coat,vec3(1.,.969,.846),.91*haze(a,vec2(.128,-.456),vec2(.241,.184)));
    coat=mix(coat,vanilla,.76*haze(a,vec2(.427,.124),vec2(.26,.26)));
    float browY=.273+.085*joy+.055*sad-.54*sad*(a.x-.392);
    vec2 brow=vec2(a.x,a.y-browY+1.6*pow(abs(a.x-.415),2.));
    coat=mix(coat,vanilla,oval(brow,vec2(.413,0.),vec2(.112,.044)));
    float browInk=oval(brow,vec2(.398,.023),vec2(.112,.034));
    coat=mix(coat,cinnamon,browInk*sad);
    coat=eye(coat,p,vec2(.412,-.061+.035*age),vec2(.201,.242)*(1.-.14*age),vec3(1.,.59,.102));
    coat=mouth(coat,vec2(a.x,a.y+.483),.18+.021*joy,.041);
    coat=mix(coat,espresso,line(a,vec2(0.,-.445),vec2(0.,-.49),.012));
    vec2 nose=vec2(a.x,a.y+.356);
    float d=length(vec2(nose.x*.78+max(0.,-.73*nose.y),nose.y*.65))-.076;
    float nd=length(vec2(max(0.,nose.x-.074),nose.y-.019))-.045;
    float nasal=ink(min(max(d,nose.y-.046+.54*nose.x*nose.x),nd));
    vec3 leather=mix(espresso,vec3(.578,.253,.22),smoothstep(-.047,.048,nose.y));
    coat=mix(coat,leather,nasal);
    coat=mix(coat,vec3(.991,.7,.56),.82*oval(p,vec2(-.039,-.327),vec2(.027,.011)));
    return coat;
  }

  vec3 calf(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y);
    float age=focus.z;
    vec3 chestnut=mix(vec3(.606,.316,.203),vec3(.291,.205,.187),age);
    vec3 coat=chestnut*(.86+.25*smoothstep(-.71,.56,a.y));
    if(face.z<.02) return coat;
    float front=smoothstep(.02,.59,face.z);
    vec3 caramel=mix(vec3(.932,.57,.327),vec3(.624,.371,.244),age);
    // Lucero claro en la frente, con un borde que afina hacia la nariz.
    float blaze=.064+.159*haze(a,vec2(.036,.559),vec2(.35,.211));
    float crest=ink(a.x-blaze)*smoothstep(.004,.31,a.y);
    coat=mix(coat,vanilla,crest*front);
    coat=mix(coat,caramel,.9*haze(a,vec2(.55,.024),vec2(.344,.297))*front);
    coat=mix(coat,vec3(1.,.51,.381),(.62+.23*expression.y)*haze(a,vec2(.743,-.231),vec2(.141,.122))*front);
    vec2 mark=vec2(.726,-.182);
    float dotting=oval(a,mark,vec2(.023,.026));
    dotting=max(dotting,oval(a,mark+vec2(.047,-.076),vec2(.016,.022)));
    dotting=max(dotting,oval(a,mark+vec2(.077,.006),vec2(.017,.021)));
    coat=mix(coat,vanilla,.69*dotting);
    vec2 brow=vec2(a.x,a.y+.55*(a.x-.44)*expression.z);
    coat=mix(coat,caramel,oval(brow,vec2(.469,.34+.074*expression.y),vec2(.114,.047)));
    coat=eye(coat,p,vec2(.486,.018+.035*age),vec2(.193,.221)*(1.-.134*age),vec3(.985,.582,.239));
    // Morro aterciopelado. El borde sigue el relieve de los dos ollares.
    vec2 muzzle=vec2(a.x,a.y+.568);
    float d=length(vec2(pow(a.x/.63,1.34),pow(abs(muzzle.y)/.378,1.13)));
    float edge=1.-smoothstep(.96,1.04,d);
    vec3 peach=mix(vec3(1.,.704,.512),vec3(.811,.583,.484),age);
    coat=mix(coat,peach*(.93+.18*smoothstep(-.38,.26,muzzle.y)),edge*front);
    coat=mix(coat,vec3(.984,.83,.654),.54*haze(a,vec2(.246,-.348),vec2(.17,.089)));
    vec2 nostril=vec2(a.x,muzzle.y-.37*(a.x-.262));
    float hole=oval(nostril,vec2(.27,.095),vec2(.084,.065));
    coat=mix(coat,espresso,.26*haze(nostril,vec2(.273,.088),vec2(.132,.12)));
    coat=mix(coat,espresso,hole);
    return mouth(coat,vec2(a.x,a.y+.723),.225+.062*expression.y,0.);
  }

  vec3 owl(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y);
    float age=focus.z;
    vec3 brown=mix(vec3(.613,.421,.311),vec3(.363,.287,.285),age);
    vec3 plumage=mix(brown*.68,brown,smoothstep(-.05,.7,a.y));
    float front=smoothstep(.04,.44,face.z);
    // Pequeñas puntas de pluma sobre la coronilla.
    vec2 spot=vec2(.105,.663);
    float fleck=oval(vec2(a.x-.35*(a.y-.663),a.y),spot,vec2(.034,.079));
    fleck=max(fleck,oval(a,vec2(.254,.794),vec2(.04,.067)));
    fleck=max(fleck,oval(a,vec2(.477,.71),vec2(.038,.052)));
    float band=oval(a,vec2(0.,.9),vec2(.051,.402));
    plumage=mix(plumage,vanilla,.79*fleck*front);
    plumage=mix(plumage,espresso,band*.56);
    // La frontera de los dos discos continúa bajo la barbilla.
    vec2 disc=vec2(a.x-.396,a.y+.041-.19*(a.x-.44));
    float d=length(disc/vec2(.535,.628));
    d=min(d,length((a-vec2(0.,-.475))/vec2(.611,.416)));
    plumage=mix(plumage,espresso,.81*front*(1.-smoothstep(1.02,1.14,d)));
    vec3 milk=mix(vec3(1.,.927,.752),vec3(.947,.674,.382),smoothstep(.76,1.04,d));
    plumage=mix(plumage,milk,front*(1.-smoothstep(.982,1.01,d)));
    if(face.z<=.04) return plumage;
    float blush=haze(a,vec2(.621,-.385),vec2(.171,.09));
    plumage=mix(plumage,vec3(1.,.462,.308),(.55+.26*expression.y)*blush);
    float eyebrow=a.y+.47*(a.x-.38)*expression.z;
    float brow=oval(vec2(a.x,eyebrow),vec2(.411,.37+.038*expression.y),vec2(.13,.04));
    plumage=mix(plumage,brown,brow*(.42+.47*expression.z));
    plumage=eye(plumage,p,vec2(.414,-.035),vec2(.264,.305)*(1.-.077*age),vec3(1.,.633,.102));
    return plumage;
  }

  vec3 plumage(vec3 base,vec3 p) {
    // Filas alternas de pequeñas plumas en forma de gota sobre el peto.
    float y=(p.y-76.)/(32.+focus.z*4.)+.18*pow(p.x/41.,2.);
    float x=abs(p.x)/44.;
    float row=floor(y+.5);
    float q=abs(fract(x+mod(row,2.)*.5+.5)-.5);
    float v=y-row;
    float mark=ink(length(vec2(q*3.65,(v-.48*q)*3.76))-1.);
    float coverage=smoothstep(42.,74.,p.z)*(1.-smoothstep(1.64,2.,x));
    float shade=clamp(.23+.119*row,.13,.69);
    return mix(base,vec3(.614,.331,.173),mark*coverage*shade*step(0.,row));
  }
`;
