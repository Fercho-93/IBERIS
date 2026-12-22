// Rasgos pintados sobre el volumen del cráneo en sus coordenadas de enlace.
// La forma de los párpados cambia sobre la misma superficie al cerrar los ojos.
IB.faceShader = `
  uniform vec4 expression; // parpadeo, alegría, tristeza, apertura de boca
  uniform float power;    // intensidad del ataque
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
    float slope=(cat?.44:bird?.34:.235)+focus.z*.12-.21*joy-.47*sad+.184*power;
    float arc=clamp(1.-side*side,0.,1.);
    float shape=mix(arc,sqrt(arc),bird?.87:.43);
    float seam=(.27*joy-.29)*arc+.18*side-.06-.16*sad*side;
    float lift=mix(side*slope,seam,blink);
    float upper=lift+shape*(1.-blink)*(.87-.15*power+.09*sad);
    float lower=lift-shape*(1.-blink)*(.97-.19*joy);
    float dist=max(abs(side)-1.,max(q.y-upper,lower-q.y));
    vec3 kohl=vec3(.074,.057,.086);
    float lineWidth=.118+.094*smoothstep(-.4,.51,q.y-lift);
    float border=ink(dist-lineWidth);
    float corner=blade(q,vec2(.8,.33+.8*slope),vec2(1.38,.36+1.12*slope),.151,.002);
    float lid=ink(length(vec2(max(0.,abs(q.x)-.94),q.y-seam))-.119);
    float closure=smoothstep(.72,1.,blink);
    coat=mix(coat,kohl,.27*haze(q,vec2(.02,.39),vec2(1.17,.89)));
    if(!cat) {
      float fold=ink(abs(q.y-seam+.23)-.086+.105*side*side);
      coat=mix(coat,irisColor,fold*blink*.73);
    }
    coat=mix(coat,kohl,mix(max(border,corner),lid,closure));

    vec2 gaze=q;
    gaze.x=(side+.066)*sign(p.x)*(cat?1.42:bird?1.17:1.35);
    gaze-=focus.xy*vec2(1.1,.95);
    float radial=length(gaze);
    float reflection=smoothstep(-.63,.93,-gaze.y+.12);
    vec3 iris=irisColor*mix(.37,1.21,reflection);
    iris+=vec3(.09,.12,.08)*smoothstep(.59,.83,radial);
    iris=mix(iris,kohl,smoothstep(.82,.969,radial));
    iris=mix(iris,vec3(.953,.885,.675),smoothstep(.97,1.045,radial));
    float pupil=length((gaze-vec2(0.,.04))/vec2(cat?.305:bird?.508:.448,cat?.742:bird?.563:.56));
    iris=mix(iris,kohl*.69,ink(pupil-1.));
    float shade=1.-.39*smoothstep(.08,.44,q.y-lift);
    iris*=shade;
    iris+=irisColor*.29*haze(gaze,vec2(.25,-.61),vec2(.47,.185));
    float glint=oval(gaze,vec2(-.244,.21),vec2(.154,.122));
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

  vec3 lynx(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y);
    float age=focus.z;
    vec3 tawny=mix(vec3(.974,.654,.289),vec3(.907,.521,.177),age);
    vec3 coat=mix(tawny,vec3(.721,.329,.122),.91*smoothstep(.03,.94,a.y));
    vec3 dark=vec3(.124,.115,.143);
    vec3 ivory=vec3(1.,.938,.77);
    float front=smoothstep(.015,.39,face.z);
    // Manto marfil, dos trazos de carbón y un lucero de jade.
    float cheek=-.399+.194*a.x+.24*abs(a.x-.475);
    float collar=ink(a.y-cheek);
    coat=mix(coat,ivory,collar);
    float streak=blade(a,vec2(.69,-.177),vec2(1.228,-.409),.047,.082);
    streak=max(streak,blade(a,vec2(.767,-.347),vec2(1.184,-.775),.008,.105));
    coat=mix(coat,dark,streak);
    float crown=blade(a,vec2(.228,.988),vec2(.07,.436),.114,0.);
    crown=max(crown,blade(a,vec2(.529,.851),vec2(.28,.519),.083,0.));
    crown=max(crown,kite(a,vec2(0.,.609),vec2(.181,.427)));
    coat=mix(coat,dark,crown*smoothstep(-.23,.37,face.z));
    if(face.z<=.015) return coat;
    float spark=kite(a,vec2(0.,.526),vec2(.087,.224+.048*age));
    vec3 jade=mix(vec3(.035,.519,.425),vec3(.507,1.,.779),smoothstep(.34,.657,p.y));
    float leaf=blade(a,vec2(.159,.745),vec2(.083,.412),.028,0.);
    coat=mix(coat,jade+power*.4,max(spark,leaf*age)*front);
    float mask=blade(a,vec2(.376,.035),vec2(1.021,.336),.09,.127);
    mask=max(mask,blade(a,vec2(.533,-.019),vec2(.989,.071),.064,.037));
    mask=max(mask,blade(a,vec2(.287,-.045),vec2(.498,-.387),.037,.018));
    coat=mix(coat,dark,mask*front);
    float dash=blade(a,vec2(.621,.078),vec2(.889,.278),.017,0.);
    coat=mix(coat,vec3(.436,.996,.773)+power*.3,dash*age*front);
    float arc=.293+.493*(a.x-.46)+expression.z*(.36-.61*a.x);
    float brow=ink(abs(a.y-arc)-.079+.71*pow(abs(a.x-.479),2.));
    coat=mix(coat,ivory,brow*front);
    float bridge=haze(a,vec2(0.,-.133),vec2(.249,.371));
    coat=mix(coat,vec3(1.,.753,.354),.49*bridge);
    vec2 center=vec2(.421,.061+.052*age);
    coat=eye(coat,p,center,vec2(.222,.172)*(1.-.092*age),vec3(.141,.976,.717));

    float muzzle=oval(a,vec2(.14,-.477),vec2(.29,.259));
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
    vec3 leather=mix(espresso,vec3(.324,.212,.211),smoothstep(-.054,.058,nose.y));
    coat=mix(coat,leather,ink(nasal));
    float highlight=blade(p,vec2(-.09,-.291),vec2(.048,-.284),.012,.003);
    return mix(coat,vec3(.896,.615,.431),highlight);
  }

  vec3 bull(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y);
    float age=focus.z;
    vec3 coal=vec3(.113,.098,.135);
    vec3 chestnut=mix(vec3(.413,.173,.113),vec3(.159,.141,.182),age);
    vec3 coat=chestnut*(.86+.25*smoothstep(-.71,.56,a.y));
    if(face.z<.02) return coat;
    float front=smoothstep(.02,.59,face.z);
    // Frente de pedernal y una estrella que se ramifica hacia los pitones.
    vec3 ember=mix(vec3(.851,.24,.065),vec3(1.,.693,.198),smoothstep(.26,.87,a.y));
    vec3 ochre=mix(vec3(.84,.376,.115),vec3(.607,.18,.087),age);
    float ridge=blade(a,vec2(.416,.137),vec2(.979,.423),.202,.078);
    ridge=max(ridge,blade(a,vec2(.449,.19),vec2(.832,-.45),.126,.015));
    coat=mix(coat,coal,ridge*front);
    float blaze=kite(a,vec2(0.,.528),vec2(.22,.529));
    blaze=max(blaze,blade(a,vec2(.106,.481),vec2(.543,.75),.084,0.));
    float inner=kite(a,vec2(0.,.502),vec2(.095,.315));
    inner=max(inner,blade(a,vec2(0.,.546),vec2(.235,.916),.047,.001)*age);
    coat=mix(coat,ember,blaze*front);
    coat=mix(coat,vec3(1.,.866,.442)+power*.45,inner*front);
    float cheek=blade(a,vec2(.506,-.043),vec2(1.055,.052),.046,.102);
    cheek=max(cheek,blade(a,vec2(.597,-.143),vec2(1.007,-.116),.021,.063));
    coat=mix(coat,ochre,cheek*front);
    float browY=a.y+(.46*expression.z+.24*expression.y-.19*power)*(a.x-.51);
    float archY=.37+.24*(a.x-.51)-.57*pow(abs(a.x-.556),2.);
    float brow=ink(abs(browY-archY)-.057+.93*pow(abs(a.x-.512),2.));
    coat=mix(coat,mix(ochre,ember,.39),brow*front);
    coat=eye(coat,p,vec2(.515,.103+.041*age),vec2(.193,.137)*(1.-.097*age),vec3(1.,.594,.092));
    // Labio superior ancho, con el borde de cuero sobre los ollares.
    vec2 muzzle=vec2(a.x,a.y+.569);
    float d=length(pow(abs(muzzle)/vec2(.689,.356),vec2(1.52,1.34)));
    coat=mix(coat,ochre,ink(d-1.11)*front);
    vec3 leather=mix(vec3(.222,.183,.21),vec3(.482,.393,.366),smoothstep(-.218,.258,muzzle.y));
    float arch=ink(abs(a.y+.29+.88*pow(abs(a.x-.227),2.))-.018+.296*pow(abs(a.x-.288),2.));
    leather+=vec3(.294,.235,.181)*arch;
    coat=mix(coat,leather,ink(d-1.)*front);
    vec2 nostril=vec2(a.x,muzzle.y-.39*(a.x-.337));
    float hole=oval(nostril,vec2(.337,.023),vec2(.118,.069));
    coat=mix(coat,coal,.37*haze(nostril,vec2(.34,.02),vec2(.164,.117)));
    coat=mix(coat,coal*.56,hole);
    return mouth(coat,vec2(a.x,a.y+.763),.361+.03*expression.y,0.);
  }

  vec3 owl(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y);
    float age=focus.z;
    vec3 night=vec3(.083,.092,.183), silver=vec3(.814,.895,1.);
    vec3 slate=mix(vec3(.337,.389,.576),vec3(.213,.231,.404),age);
    vec3 feathers=mix(night,slate,smoothstep(-.288,.857,a.y));
    float front=smoothstep(.03,.38,face.z);
    // Discos faciales, orla clara y puntas de pluma a ambos lados.
    vec2 disc=vec2(a.x-.424,a.y+.049-.32*(a.x-.44));
    float d=length(disc/vec2(.539,.621));
    float bend=.47-.42*expression.z-.112*expression.y+.11*power;
    float browY=.236+bend*(a.x-.415);
    float bib=ink(d-1.071)*ink(a.y-browY);
    feathers=mix(feathers,silver,front*bib);
    float shadow=ink(d-.813)*ink(a.y-browY);
    vec3 mask=mix(night,vec3(.32,.288,.418),smoothstep(.42,.86,d));
    feathers=mix(feathers,mask,shadow*front);
    float streak=blade(a,vec2(.32,-.288),vec2(1.151,-.089),.024,.065);
    streak=max(streak,blade(a,vec2(.458,-.456),vec2(1.126,-.341),.013,.071));
    feathers=mix(feathers,night,streak);
    if(face.z<=.03) return feathers;

    float arch=ink(abs(a.y-browY)-.113+.39*pow(abs(a.x-.49),2.));
    float crown=blade(a,vec2(.113,.083),vec2(.721,.28+.412*bend),.048,.002);
    feathers=mix(feathers,vanilla,max(arch,crown)*front);
    float bridge=kite(a,vec2(0.,-.136),vec2(.157,.468));
    feathers=mix(feathers,silver,bridge);
    // Luna sobre la frente. La constelación crece en las etapas siguientes.
    float crescent=oval(p,vec2(0.,.592),vec2(.163,.19))*(1.-oval(p,vec2(0.,.683),vec2(.137,.156)));
    float star=kite(a,vec2(.264,.61),vec2(.037,.068));
    star=max(star,kite(a,vec2(.429,.741),vec2(.027,.051)));
    star=max(star,kite(a,vec2(0.,.839),vec2(.041,.077)));
    vec3 moon=mix(vec3(.729,.887,1.),vec3(1.,.959,.719),smoothstep(.569,.72,p.y));
    feathers=mix(feathers,moon+power*.4,max(crescent,star*age)*front);
    float lining=blade(a,vec2(.127,-.119),vec2(.386,-.447),.017,.009);
    feathers=mix(feathers,night,lining*front);
    return eye(feathers,p,vec2(.419,.006+.042*age),vec2(.259,.229)*(1.-.109*age),vec3(1.,.688,.084));
  }
`;
