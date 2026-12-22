// Rasgos pintados sobre el volumen del cráneo en sus coordenadas de enlace.
// La forma de los párpados cambia sobre la misma superficie al cerrar los ojos.
IB.faceShader = `
  uniform vec4 expression; // parpadeo, alegría, tristeza, apertura de boca
  uniform float power;    // intensidad del ataque
  uniform vec3 focus;      // dirección de las pupilas y crecimiento
  const vec3 espresso=vec3(.251,.148,.143);
  const vec3 vanilla=vec3(1.,.93,.783);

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

  // Marcas de punta fina. Se trazan en coordenadas del cráneo para que el
  // dibujo continúe sobre las mejillas y conserve su forma de perfil.
  float blade(vec2 p,vec2 a,vec2 b,float start,float end) {
    vec2 axis=b-a, q=p-a;
    float t=clamp(dot(q,axis)/dot(axis,axis),0.,1.);
    return ink(length(q-axis*t)-mix(start,end,t));
  }
  float kite(vec2 p,vec2 center,vec2 r) {
    vec2 a=abs((p-center)/r);
    return ink(a.x+a.y-1.);
  }

  // Los párpados definen el ojo almendrado. La pupila se desplaza detrás
  // de ambos y las comisuras permanecen fijas durante el parpadeo.
  vec3 eye(vec3 coat,vec2 p,vec2 center,vec2 radius,vec3 irisColor) {
    bool cat=material==11., bird=material==13.;
    vec2 q=vec2(abs(p.x)-center.x,p.y-center.y)/radius;
    float side=q.x, blink=expression.x, joy=expression.y, sad=expression.z;
    float slope=(cat?.235:bird?.14:.093)+focus.z*.092-.157*joy-.33*sad+.39*power;
    float arc=clamp(1.-side*side,0.,1.);
    float shape=mix(arc,sqrt(arc),bird?.92:.57);
    float seam=(.39*joy-.27)*arc+.11*side-.06-.16*sad*side;
    float lift=mix(side*slope,seam,blink);
    float upper=lift+shape*(1.-blink)*(.87-.15*power+.09*sad);
    float lower=lift-shape*(1.-blink)*(.97-.19*joy);
    float dist=max(abs(side)-1.,max(q.y-upper,lower-q.y));
    vec3 kohl=vec3(.122,.102,.136);
    float lineWidth=.084+.118*smoothstep(-.41,.4,q.y-lift);
    float border=ink(dist-lineWidth);
    float corner=blade(q,vec2(.8,.32+.8*slope),vec2(1.26,.28+1.1*slope),.132,.002);
    float lid=ink(length(vec2(max(0.,abs(q.x)-.94),q.y-seam))-.119);
    float closure=smoothstep(.72,1.,blink);
    coat=mix(coat,kohl,.27*haze(q,vec2(.02,.39),vec2(1.17,.89)));
    if(!cat) {
      float fold=ink(abs(q.y-seam+.23)-.086+.105*side*side);
      coat=mix(coat,irisColor,fold*blink*.73);
    }
    coat=mix(coat,kohl,mix(max(border,corner),lid,closure));

    vec2 gaze=q;
    gaze.x=(side+.046)*sign(p.x)*(cat?1.29:bird?1.16:1.28);
    gaze-=focus.xy*vec2(1.1,.95);
    float radial=length(gaze);
    float reflection=smoothstep(-.63,.93,-gaze.y+.12);
    vec3 iris=irisColor*mix(.4,1.2,reflection);
    iris+=vec3(.164,.093,.027)*smoothstep(.61,.79,radial);
    iris=mix(iris,kohl,smoothstep(.82,.969,radial));
    iris=mix(iris,vec3(.953,.885,.675),smoothstep(.97,1.045,radial));
    float width=cat?.438-.107*power:bird?.572:.575;
    float pupil=length((gaze-vec2(0.,.04))/vec2(width+.09*weather.y,cat?.727:bird?.584:.535));
    iris=mix(iris,kohl*.73,ink(pupil-1.));
    float shade=1.-.39*smoothstep(.08,.44,q.y-lift);
    iris*=shade;
    iris+=irisColor*.29*haze(gaze,vec2(.25,-.61),vec2(.47,.185));
    float glint=oval(gaze,vec2(-.282,.246),vec2(.148,.133));
    iris=mix(iris,vec3(1.,.992,.918),glint);
    iris+=vec3(.498,.491,.412)*oval(gaze,vec2(.333,-.492),vec2(.062));
    return mix(coat,iris,ink(dist+.035)*(1.-closure));
  }

  vec3 mouth(vec3 coat,vec2 p,float width,float curve) {
    float joy=expression.y, sad=expression.z, open=expression.w;
    float u=clamp(p.x/width,0.,1.);
    float lip=(.012+.072*joy-.058*sad)*u*u-curve*sin(u*3.14159);
    float space=sqrt(max(0.,1.-u*u))*.132*open;
    float d=length(vec2(max(0.,p.x-width),p.y-lip));
    float inner=max(p.y-lip,lip-p.y-space);
    float dist=min(d,max(inner,p.x-width));
    vec3 color=mix(espresso,vec3(.395,.115,.127),ink(inner+.024));
    return mix(coat,color,ink(dist-.019+.011*u*u));
  }

  // Pelo corto a ambos lados de la cabeza. No se perturban las pupilas,
  // el hocico ni las líneas de expresión.
  vec2 furrow(vec2 p) {
    return p+vec2(.018,.029)*paint.bg;
  }
  float leaf(vec2 p,vec2 origin,vec2 r) {
    vec2 a=abs((p-origin)/r);
    return ink(a.x+.58*a.y+.42*a.y*a.y-1.);
  }

  vec3 lynx(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y), tuft=furrow(a);
    float age=focus.z;
    vec3 tawny=mix(vec3(.945,.687,.341),vec3(.887,.543,.225),age);
    vec3 coat=mix(tawny,vec3(.715,.347,.154),.87*smoothstep(.03,.94,a.y));
    vec3 dark=vec3(.259,.177,.169);
    float front=smoothstep(.01,.38,face.z);
    // Patillas con una orla de color miel y pinceladas hacia el mentón.
    float cheek=-.229+.063*tuft.x-.163*sin(3.35*tuft.x);
    coat=mix(coat,vec3(1.,.823,.485),.87*ink(tuft.y-cheek-.12));
    coat=mix(coat,vanilla,ink(tuft.y-cheek));
    float blush=haze(a,vec2(.68,-.294),vec2(.231,.187));
    coat=mix(coat,vec3(.902,.523,.278),blush*.33);
    vec2 side=vec2(tuft.x,tuft.y+.46*pow(max(0.,tuft.x-.59),2.));
    float stripe=blade(side,vec2(.661,-.112),vec2(1.13,-.218),.021,.064);
    stripe=max(stripe,blade(side,vec2(.809,-.325),vec2(1.13,-.457),.034,.046));
    stripe=max(stripe,oval(side,vec2(.694,-.31),vec2(.039,.032)));
    coat=mix(coat,dark,stripe*smoothstep(-.36,.41,face.z));
    vec2 brow=vec2(tuft.x-.042*sin(6.6*tuft.y),tuft.y);
    float crown=blade(brow,vec2(.221,.98),vec2(.103,.524),.071,.006);
    crown=max(crown,blade(brow,vec2(.506,.873),vec2(.268,.488),.078,.009));
    crown=max(crown,blade(brow,vec2(.726,.661),vec2(.567,.431),.071,.014));
    coat=mix(coat,dark,crown*smoothstep(-.13,.37,face.z));
    if(face.z<=.01) return coat;

    // Una hoja de jade y dos brotes que aparecen al crecer.
    vec2 jewel=vec2(a.x,a.y-.12*a.x);
    float halo=leaf(jewel,vec2(0.,.584),vec2(.127,.29));
    float heart=leaf(jewel,vec2(0.,.57),vec2(.087,.208+.023*age));
    float sprig=blade(a,vec2(.152,.575),vec2(.057,.398),.028,.002);
    vec3 jade=mix(vec3(.051,.416,.344),vec3(.648,.924,.625),smoothstep(.39,.685,p.y));
    coat=mix(coat,dark,halo*front);
    coat=mix(coat,jade+power*.4,max(heart,sprig*age)*front);
    float glow=blade(p,vec2(-.037,.591),vec2(-.004,.688),.013,.002);
    coat+=vec3(.28,.29,.19)*glow*front;
    float arc=.288+.271*(a.x-.46)-.61*pow(abs(a.x-.478),2.)+expression.z*(.298-.514*a.x);
    float browLight=ink(abs(tuft.y-arc)-.079+.73*pow(abs(tuft.x-.454),2.));
    coat=mix(coat,vanilla,browLight*front);
    float mask=blade(tuft,vec2(.435,.054),vec2(.948,.284),.105,.056);
    mask=max(mask,blade(tuft,vec2(.544,-.045),vec2(.98,.096),.045,.011));
    float tear=blade(tuft,vec2(.276,-.035),vec2(.426,-.323),.043,.009);
    coat=mix(coat,dark,max(mask,tear)*front);
    float lining=blade(a,vec2(.395,-.149),vec2(.694,-.027),.031,.001);
    coat=mix(coat,vanilla,lining*front);
    float bridge=haze(a,vec2(0.,-.133),vec2(.205,.325));
    coat=mix(coat,vec3(1.,.784,.391),.52*bridge);
    vec2 center=vec2(.413,.054+.041*age);
    coat=eye(coat,p,center,vec2(.216,.165)*(1.-.079*age),vec3(.264,.844,.597));
    float muzzle=oval(tuft,vec2(.14,-.477),vec2(.296,.239));
    coat=mix(coat,vec3(1.,.968,.855),.788*muzzle);
    float pores=oval(a,vec2(.289,-.428),vec2(.023,.021));
    pores=max(pores,oval(a,vec2(.37,-.473),vec2(.021,.02)));
    pores=max(pores,oval(a,vec2(.298,-.523),vec2(.019,.017)));
    coat=mix(coat,dark,pores*.82);
    coat=mouth(coat,vec2(a.x,a.y+.548),.268,.021);
    coat=mix(coat,dark,line(a,vec2(0.,-.415),vec2(0.,-.549),.014));
    vec2 nose=vec2(a.x,a.y+.324);
    float nasal=max(nose.y-.064+.77*nose.x*nose.x,.97*nose.x-.87*nose.y-.097);
    nasal=max(nasal,length(vec2(nose.x*.72,nose.y))-.119);
    vec3 leather=mix(espresso,vec3(.439,.25,.219),smoothstep(-.054,.058,nose.y));
    coat=mix(coat,leather,ink(nasal));
    float highlight=blade(p,vec2(-.09,-.291),vec2(.048,-.284),.012,.003);
    return mix(coat,vec3(.915,.681,.512),highlight);
  }

  vec3 bull(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y), tuft=furrow(a);
    float age=focus.z;
    vec3 coal=vec3(.183,.148,.166);
    vec3 chestnut=mix(vec3(.555,.286,.166),vec3(.265,.221,.245),age);
    vec3 coat=chestnut*(.86+.25*smoothstep(-.71,.56,a.y));
    if(face.z<.02) return coat;
    float front=smoothstep(.02,.49,face.z);
    // Máscara rojiza sobre la cuenca del ojo y lucero de ámbar.
    vec3 ember=mix(vec3(.85,.436,.165),vec3(1.,.809,.369),smoothstep(.06,.68,a.y));
    vec3 ochre=mix(vec3(.862,.481,.244),vec3(.685,.327,.15),age);
    float ridge=haze(a,vec2(.553,.049),vec2(.388,.318));
    coat=mix(coat,coal,.91*ridge*front);
    float cheek=haze(a,vec2(.741,-.124),vec2(.219,.238));
    coat=mix(coat,ochre,.29*cheek*front);
    vec2 blaze=vec2(tuft.x,tuft.y-.28*tuft.x);
    float flare=leaf(blaze,vec2(0.,.528),vec2(.178,.591));
    flare=max(flare,blade(tuft,vec2(.105,.397),vec2(.382,.708),.074,.001));
    float inner=leaf(blaze,vec2(0.,.411),vec2(.081,.302));
    inner=max(inner,blade(tuft,vec2(0.,.484),vec2(.236,.749),.036,.001)*age);
    coat=mix(coat,ember,flare*front);
    coat=mix(coat,vanilla+power*.4,inner*front);
    float spots=oval(tuft,vec2(.756,-.056),vec2(.043,.029));
    spots=max(spots,oval(tuft,vec2(.626,-.147),vec2(.034,.023)));
    spots=max(spots,oval(tuft,vec2(.835,.014),vec2(.021,.017)));
    coat=mix(coat,ember,.88*spots*front);
    float browY=tuft.y+(.46*expression.z+.24*expression.y-.38*power)*(a.x-.51);
    float archY=.348+.123*(a.x-.51)-1.04*pow(abs(a.x-.556),2.);
    float brow=ink(abs(browY-archY)-.057+1.12*pow(abs(tuft.x-.512),2.));
    coat=mix(coat,mix(ochre,ember,.37),brow*front);
    coat=eye(coat,p,vec2(.502,.106+.036*age),vec2(.193,.143)*(1.-.091*age),vec3(.964,.643,.191));
    // Labio superior ancho, con el borde de cuero sobre los ollares.
    vec2 muzzle=vec2(a.x,a.y+.569);
    float d=length(pow(abs(muzzle)/vec2(.696,.361),vec2(1.47,1.31)));
    float rim=1.-smoothstep(1.04,1.25,d+.061*paint.b);
    coat=mix(coat,mix(ochre,vanilla,.54),rim*front);
    vec3 leather=mix(vec3(.307,.229,.241),vec3(.605,.462,.389),smoothstep(-.239,.231,muzzle.y));
    float arch=ink(abs(a.y+.283+.88*pow(abs(a.x-.227),2.))-.018+.296*pow(abs(a.x-.288),2.));
    leather+=vec3(.256,.225,.196)*arch;
    coat=mix(coat,leather,ink(d-1.)*front);
    vec2 nostril=vec2(a.x,muzzle.y-.39*(a.x-.337));
    float hole=oval(nostril,vec2(.337,.023),vec2(.121,.083));
    coat=mix(coat,coal,.54*haze(nostril,vec2(.34,.02),vec2(.164,.117)));
    coat=mix(coat,coal*.56,hole);
    return mouth(coat,vec2(a.x,a.y+.774),.361+.03*expression.y,.012);
  }

  vec3 owl(vec3 face) {
    vec2 p=face.xy,a=vec2(abs(p.x),p.y),tuft=furrow(a);
    float age=focus.z;
    vec3 night=vec3(.141,.176,.242);
    vec3 slate=mix(vec3(.384,.479,.592),vec3(.238,.308,.426),age);
    vec3 feathers=mix(night,slate,smoothstep(-.496,.793,a.y));
    float front=smoothstep(.018,.48,face.z);
    // Discos de plumas con borde ocre y trazos radiales.
    vec2 disc=vec2(tuft.x-.414,tuft.y+.048-.184*(tuft.x-.414));
    float d=length(disc/vec2(.529,.604));
    float bend=.29-.31*expression.z-.112*expression.y+.257*power;
    float delta=a.x-.427;
    float browY=.286+bend*delta-.55*delta*delta;
    float fan=ink(tuft.y-browY-.103)*front;
    vec3 honey=vec3(.807,.529,.268);
    float ruff=ink(d-1.11)*fan;
    feathers=mix(feathers,honey,ruff);
    feathers=mix(feathers,vanilla,ink(d-1.023)*fan);
    vec3 mask=mix(night,vec3(.46,.371,.342),smoothstep(.405,.79,d));
    feathers=mix(feathers,mask,ink(d-.719)*fan);
    float streak=blade(tuft,vec2(.642,-.204),vec2(1.05,-.062),.01,.046);
    streak=max(streak,blade(tuft,vec2(.713,-.319),vec2(1.063,-.287),.013,.051));
    float linework=blade(tuft,vec2(.415,-.442),vec2(.476,-.602),.009,.025);
    linework=max(linework,blade(tuft,vec2(.64,-.317),vec2(.779,-.472),.01,.023));
    feathers=mix(feathers,honey,linework*ruff*.75);
    feathers=mix(feathers,night,streak*front);
    if(face.z<=.018) return feathers;
    float brow=ink(abs(tuft.y-browY)-.112+.355*pow(abs(tuft.x-.423),2.));
    float crown=blade(tuft,vec2(.158,.157),vec2(.773,.412+.41*bend),.061,.012);
    feathers=mix(feathers,vanilla,max(brow,crown)*front);
    float bridge=leaf(tuft,vec2(0.,-.145),vec2(.166,.419));
    feathers=mix(feathers,vanilla,bridge*front);
    // La luna y los puntos de luz se ven también durante el parpadeo.
    float crescent=oval(p,vec2(0.,.585),vec2(.14,.163))*(1.-oval(p,vec2(0.,.664),vec2(.117,.139)));
    float star=leaf(a,vec2(.234,.568),vec2(.027,.059));
    star=max(star,oval(a,vec2(.396,.709),vec2(.028,.036)));
    star=max(star,kite(a,vec2(0.,.837),vec2(.031,.052)));
    vec3 moon=mix(vec3(.718,.939,.917),vec3(1.,.913,.515),smoothstep(.531,.695,p.y));
    feathers=mix(feathers,moon+power*.4,max(crescent,star*age)*front);
    return eye(feathers,p,vec2(.413,.004+.032*age),vec2(.244,.224)*(1.-.107*age),vec3(1.,.697,.147));
  }
`;
