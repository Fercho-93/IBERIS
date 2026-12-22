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
    bool bird=material==13.;
    vec2 q=vec2(abs(p.x)-center.x,p.y-center.y)/radius;
    float side=q.x, blink=expression.x, joy=expression.y, sad=expression.z;
    float slope=(bird?.14:.093)+focus.z*.092-.157*joy-.33*sad+.39*power;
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
    float fold=ink(abs(q.y-seam+.23)-.086+.105*side*side);
    coat=mix(coat,irisColor,fold*blink*.73);
    coat=mix(coat,kohl,mix(max(border,corner),lid,closure));

    vec2 gaze=q;
    gaze.x=(side+.046)*sign(p.x)*(bird?1.16:1.28);
    gaze-=focus.xy*vec2(1.1,.95);
    float radial=length(gaze);
    float reflection=smoothstep(-.63,.93,-gaze.y+.12);
    vec3 iris=irisColor*mix(.4,1.2,reflection);
    iris+=vec3(.164,.093,.027)*smoothstep(.61,.79,radial);
    iris=mix(iris,kohl,smoothstep(.82,.969,radial));
    iris=mix(iris,vec3(.953,.885,.675),smoothstep(.97,1.045,radial));
    float width=bird?.572:.575;
    float pupil=length((gaze-vec2(0.,.04))/vec2(width+.09*weather.y,bird?.584:.535));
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

  // Hoja de limbo curvo. La misma pincelada se repite en la frente y
  // en la paleta. Los extremos se cierran aunque se acorte la nervadura.
  float sprout(vec2 p,vec2 a,vec2 b,float width,float curve) {
    vec2 axis=b-a,q=p-a;
    vec2 uv=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)))/length(axis);
    float t=uv.x/length(axis);
    float body=4.*t*(1.-t);
    return ink(abs(uv.y-curve*body)-width*body);
  }

  // Los bordes de las pintas se rompen a favor del pelo. Se usa el color
  // del pincel ligado al cráneo, que se conserva al girar y al parpadear.
  float whiskerSpot(vec2 p,vec2 center,vec2 r,float tilt) {
    vec2 v=(p-center)/r;
    v.x+=tilt*v.y+.17*v.y*v.y;
    return ink(length(v)-.93+.18*paint.g+.18*paint.b);
  }
  const vec3 chocolate=vec3(.203,.129,.124);
  const vec3 parchment=vec3(1.,.945,.84);

  // Iris dorado, pupila de punta fina y doble trazo sobre el lagrimal.
  // Los párpados se encuentran sobre la misma curva al cerrar el ojo.
  vec3 lynxEye(vec3 fur,vec2 p) {
    float joy=expression.y,sad=expression.z,blink=expression.x;
    vec2 radius=vec2(.266,.203)*(1.-.058*focus.z);
    vec2 center=vec2(.415,.014+.02*focus.z);
    vec2 q=(vec2(abs(p.x),p.y)-center)/radius;
    float x=q.x;
    float slope=.49+.131*focus.z-.23*joy-.59*sad+.31*power;
    float span=clamp(1.-x*x,0.,1.);
    float arch=mix(span,sqrt(span),.3);
    float seam=(.45*joy-.246)*span+.14*x-.22*sad*x-.04;
    float mid=mix(x*slope,seam,blink);
    float upper=mid+(1.-blink)*(.924-.175*power+.043*sad)*arch;
    float lower=mid-(1.-blink)*(.881-.16*joy)*arch;
    vec3 liner=vec3(.129,.076,.073);
    float edge=max(abs(x)-1.,max(q.y-upper,lower-q.y));
    float lashes=.078+.133*smoothstep(-.44,.45,q.y-mid);
    float outline=ink(edge-lashes);
    float wing=blade(q,vec2(.57,.646+.57*slope),vec2(1.398,.265+slope),.127,.001);
    float tear=blade(q,vec2(-.84,-.352-.84*slope),vec2(-1.045,-.753-slope),.114,.002);
    float closed=smoothstep(.71,1.,blink);
    float lid=ink(abs(q.y-seam)-.139+.095*x*x)*ink(abs(x)-1.09);
    float contour=max(outline,max(wing,tear)*(1.-blink));
    fur=mix(fur,espresso,haze(q,vec2(.0,.42),vec2(1.15,.84))*.29);
    fur=mix(fur,liner,mix(contour,lid,closed));

    vec2 g=vec2((x+.036)*sign(p.x)*1.285,q.y)-focus.xy*vec2(1.28,.97);
    float radial=length(g);
    float light=smoothstep(-.55,.873,-g.y+.1);
    vec3 iris=mix(vec3(.678,.293,.059),vec3(1.21,.917,.137),light);
    iris+=vec3(.18,.139,.04)*haze(g,vec2(-.33,-.51),vec2(.67,.25));
    float sunburst=sin(36.*atan(g.y,g.x)+sin(radial*8.));
    iris+=vec3(.056,.067,.028)*sunburst*smoothstep(.37,.84,radial);
    iris=mix(iris,vec3(.446,.177,.034),smoothstep(.72,.925,radial)*.8);
    iris=mix(iris,liner,smoothstep(.893,.986,radial));
    iris=mix(iris,parchment,ink(1.065-radial));
    vec2 pupil=g-vec2(0.,.16);
    float pupilWidth=.332+.108*weather.y+.037*joy-.095*power;
    float shape=length(pupil/vec2(pupilWidth,.716))+.12*abs(pupil.x/pupilWidth);
    iris=mix(iris,liner,ink(shape-1.));
    iris*=1.-.38*smoothstep(.027,.47,q.y-mid);
    iris+=vec3(.039,.032,.029)*haze(g,vec2(-.21,.52),vec2(.61,.46));
    float gleam=oval(g,vec2(-.248,.327),vec2(.147,.14));
    iris=mix(iris,vec3(1.2,1.15,1.074),gleam);
    iris+=vec3(.268,.199,.101)*haze(g,vec2(.07,-.623),vec2(.28,.11));
    return mix(fur,iris,ink(edge+.027)*(1.-closed));
  }

  vec3 lynx(vec3 face) {
    vec2 p=face.xy, a=vec2(abs(p.x),p.y), tuft=furrow(a);
    float age=focus.z;
    vec3 tawny=mix(vec3(.932,.637,.319),vec3(.864,.509,.209),age);
    vec3 coat=mix(tawny,vec3(.707,.336,.167),.71*smoothstep(-.25,.95,a.y));
    float front=smoothstep(.011,.39,face.z);
    float cheek=-.42+.208*tuft.x-.16*sin(3.35*tuft.x);
    coat=mix(coat,vec3(1.,.809,.546),.83*ink(tuft.y-cheek-.157));
    coat=mix(coat,parchment,ink(tuft.y-cheek));
    // Pintas alrededor de la corona y tras las sienes.
    float spots=whiskerSpot(tuft,vec2(.124,.912),vec2(.043,.061),.31);
    spots=max(spots,whiskerSpot(tuft,vec2(.228,.817),vec2(.071,.064),.72));
    spots=max(spots,whiskerSpot(tuft,vec2(.374,.727),vec2(.046,.054),.51));
    spots=max(spots,whiskerSpot(tuft,vec2(.435,.612),vec2(.03,.036),.3));
    spots=max(spots,whiskerSpot(tuft,vec2(.558,.552),vec2(.057,.044),.7));
    spots=max(spots,whiskerSpot(tuft,vec2(.696,.438),vec2(.084,.048),.64));
    spots=max(spots,whiskerSpot(tuft,vec2(.766,.247),vec2(.045,.037),.56));
    spots=max(spots,whiskerSpot(tuft,vec2(.885,.159),vec2(.057,.053),.6));
    spots=max(spots,whiskerSpot(tuft,vec2(.789,.004),vec2(.064,.046),.75));
    spots=max(spots,whiskerSpot(tuft,vec2(.929,-.049),vec2(.082,.053),1.));
    spots=max(spots,whiskerSpot(tuft,vec2(.831,-.187),vec2(.066,.06),.75));
    spots=max(spots,whiskerSpot(tuft,vec2(.679,-.213),vec2(.031,.039),.53));
    spots=max(spots,whiskerSpot(tuft,vec2(.57,-.291),vec2(.047,.036),.61));
    spots=max(spots,whiskerSpot(tuft,vec2(.71,-.357),vec2(.069,.05),.86));
    spots=max(spots,whiskerSpot(tuft,vec2(.892,-.356),vec2(.076,.056),.79));
    coat=mix(coat,chocolate,.955*spots*smoothstep(-.7,.1,face.z));
    if(face.z<=.01) return coat;

    // Tres hojas oscuras y un centro de ámbar.
    float middle=sprout(p,vec2(0.,.311),vec2(0.,.876),.103,0.);
    float pair=sprout(a,vec2(.012,.335),vec2(.337,.671),.072,.022);
    float seed=sprout(p,vec2(0.,.385),vec2(0.,.779),.066,0.);
    vec3 gold=mix(vec3(1.,.864,.277),vec3(1.,.657,.137),smoothstep(.41,.736,a.y));
    coat=mix(coat,chocolate,max(middle,pair)*front);
    coat=mix(coat,gold+power*.49,seed*front);
    float speck=whiskerSpot(tuft,vec2(.061,.24),vec2(.027,.041),.34);
    speck=max(speck,whiskerSpot(tuft,vec2(.203,.387),vec2(.036,.041),-.21));
    speck=max(speck,whiskerSpot(tuft,vec2(.349,.465),vec2(.027,.034),.22));
    coat=mix(coat,chocolate,.94*speck*front);
    // Ceja blanca en punta y contorno crema bajo el párpado inferior.
    vec2 brow=vec2(tuft.x,tuft.y+(.58*expression.z-.21*power)*(a.x-.45));
    float arch=sprout(brow,vec2(.126,-.035),vec2(.749,.263),.141,.089);
    float lining=sprout(brow,vec2(.157,-.269),vec2(.693,.068),.12,-.092);
    coat=mix(coat,parchment,max(arch,lining)*front);
    float dark=sprout(brow,vec2(.156,.051),vec2(.273,.372),.034,.021);
    dark=max(dark,sprout(brow,vec2(.433,.32),vec2(.68,.364),.025,.031));
    coat=mix(coat,chocolate,dark*front);
    coat=mix(coat,vec3(.992,.684,.337),.61*haze(a,vec2(0.,-.227),vec2(.149,.253)));
    coat=lynxEye(coat,p);

    // Morro crema, folículos y trufa con dos ollares oscuros.
    float pad=oval(tuft,vec2(.165,-.539),vec2(.251,.181));
    coat=mix(coat,vec3(1.,.959,.86),.83*pad);
    float holes=oval(a,vec2(.246,-.488),vec2(.018,.016));
    holes=max(holes,oval(a,vec2(.298,-.457),vec2(.022,.016)));
    holes=max(holes,oval(a,vec2(.368,-.49),vec2(.018,.014)));
    holes=max(holes,oval(a,vec2(.252,-.557),vec2(.022,.017)));
    holes=max(holes,oval(a,vec2(.327,-.533),vec2(.023,.016)));
    holes=max(holes,oval(a,vec2(.296,-.597),vec2(.017,.014)));
    coat=mix(coat,chocolate,holes);
    coat=mouth(coat,vec2(a.x,a.y+.586),.315,.036);
    coat=mix(coat,chocolate,line(a,vec2(0.,-.462),vec2(0.,-.592),.012));
    vec2 snout=vec2(a.x,a.y+.425);
    float nose=max(snout.y-.077+1.12*snout.x*snout.x,.844*snout.x-.82*snout.y-.089);
    nose=max(nose,length(vec2(snout.x*.746,snout.y))-.119);
    float nostril=oval(vec2(snout.x,snout.y-.58*snout.x),vec2(.107,-.057),vec2(.039,.023));
    float shine=haze(p,vec2(-.045,-.381),vec2(.071,.024));
    vec3 truffle=mix(vec3(.303,.143,.119),vec3(.633,.336,.231),smoothstep(-.046,.072,snout.y));
    truffle+=vec3(.296,.22,.141)*shine;
    coat=mix(coat,chocolate,ink(nose-.012));
    return mix(coat,truffle,ink(nose)*(1.-nostril));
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
