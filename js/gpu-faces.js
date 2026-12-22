// Equivalente WGSL de faces.js. La mirada y las manchas usan las mismas
// coordenadas del cráneo en ambos motores. frame.focus.w mide el ataque.
IB.gpuFaces = `
  const espresso=vec3f(.251,.148,.143);
  const vanilla=vec3f(1.,.93,.783);

  fn ink(d: f32) -> f32 {
    let w=max(.001,.57*fwidth(d));
    return 1.-smoothstep(-w,w,d);
  }
  fn oval(p: vec2f, origin: vec2f, radius: vec2f) -> f32 {
    return ink(length((p-origin)/radius)-1.);
  }
  fn haze(p: vec2f, origin: vec2f, radius: vec2f) -> f32 {
    let v=(p-origin)/radius;
    return exp(-dot(v,v));
  }
  fn line(p: vec2f, a: vec2f, b: vec2f, radius: f32) -> f32 {
    let q=p-a;
    let axis=b-a;
    return ink(length(q-axis*clamp(dot(q,axis)/dot(axis,axis),0.,1.))-radius);
  }

  // Marcas de punta fina. Se trazan en coordenadas del cráneo para que el
  // dibujo continúe sobre las mejillas y conserve su forma de perfil.
  fn blade(p: vec2f, a: vec2f, b: vec2f, start: f32, end: f32) -> f32 {
    let axis=b-a;
    let q=p-a;
    let t=clamp(dot(q,axis)/dot(axis,axis),0.,1.);
    return ink(length(q-axis*t)-mix(start,end,t));
  }
  fn kite(p: vec2f, center: vec2f, r: vec2f) -> f32 {
    let a=abs((p-center)/r);
    return ink(a.x+a.y-1.);
  }

  // El reflejo corneal se orienta hacia el cielo y se mueve menos que la
  // pupila cuando el animal sigue con la mirada una caricia.
  fn catchlight()->vec2f {
    let light=normalize(frame.sun.xyz);
    let offset=vec2f(.54*light.x-.10*sin(frame.view.x),.16+.2*light.y);
    return offset-.32*frame.focus.xy;
  }

  // Los párpados definen el ojo almendrado. La pupila se desplaza detrás
  // de ambos y las comisuras permanecen fijas durante el parpadeo.
  fn eye(base: vec3f, p: vec2f, center: vec2f, radius: vec2f, irisColor: vec3f) -> vec3f {
    var coat=base;
    let power=frame.focus.w;
    let bird=material==13.;
    let q=vec2f(abs(p.x)-center.x,p.y-center.y)/radius;
    let side=q.x;
    let blink=frame.expression.x;
    let joy=frame.expression.y;
    let sad=frame.expression.z;
    let slope=select(.358,.24,bird)+frame.focus.z*.092-.157*joy-.33*sad+.39*power;
    let arc=clamp(1.-side*side,0.,1.);
    let shape=mix(arc,sqrt(arc),select(.47,.69,bird));
    let seam=(.39*joy-.27)*arc+.11*side-.06-.16*sad*side;
    let lift=mix(side*slope,seam,blink);
    let upper=lift+shape*(1.-blink)*(.87-.15*power+.09*sad);
    let lower=lift-shape*(1.-blink)*(.97-.19*joy);
    let dist=max(abs(side)-1.,max(q.y-upper,lower-q.y));
    let kohl=vec3f(.122,.102,.136);
    let lineWidth=.084+.118*smoothstep(-.41,.4,q.y-lift);
    let border=ink(dist-lineWidth);
    let corner=blade(q,vec2f(.8,.32+.8*slope),vec2f(1.26,.28+1.1*slope),.132,.002);
    let lid=ink(length(vec2f(max(0.,abs(q.x)-.94),q.y-seam))-.119);
    let closure=smoothstep(.72,1.,blink);
    coat=mix(coat,kohl,.27*haze(q,vec2f(.02,.39),vec2f(1.17,.89)));
    let fold=ink(abs(q.y-seam+.23)-.086+.105*side*side);
    coat=mix(coat,irisColor,fold*blink*.73);
    coat=mix(coat,kohl,mix(max(border,corner),lid,closure));

    var gaze=q;
    gaze.x=(side+.046)*sign(p.x)*select(1.28,1.16,bird);
    gaze-=frame.focus.xy*vec2f(1.1,.95);
    let radial=length(gaze);
    let reflection=smoothstep(-.63,.93,-gaze.y+.12);
    var iris=irisColor*mix(.4,1.2,reflection);
    iris+=vec3f(.164,.093,.027)*smoothstep(.61,.79,radial);
    iris=mix(iris,kohl,smoothstep(.82,.969,radial));
    iris=mix(iris,vec3f(.953,.885,.675),smoothstep(.97,1.045,radial));
    let width=select(.575,.572,bird);
    let pupil=length((gaze-vec2f(0.,.04))/vec2f(width+.09*frame.weather.y,select(.535,.584,bird)));
    iris=mix(iris,kohl*.73,ink(pupil-1.));
    let shade=1.-.39*smoothstep(.08,.44,q.y-lift);
    iris*=shade;
    iris+=irisColor*.29*haze(gaze,vec2f(.25,-.61),vec2f(.47,.185));
    let glint=oval(gaze,catchlight(),vec2f(.148,.133));
    iris=mix(iris,vec3f(1.,.992,.918),glint);
    iris+=vec3f(.498,.491,.412)*oval(gaze,vec2f(.333,-.492),vec2f(.062));
    return mix(coat,iris,ink(dist+.035)*(1.-closure));
  }

  fn mouth(coat: vec3f, p: vec2f, width: f32, curve: f32) -> vec3f {
    let joy=frame.expression.y;
    let sad=frame.expression.z;
    let open=frame.expression.w;
    let u=clamp(p.x/width,0.,1.);
    let lip=(.012+.072*joy-.058*sad)*u*u-curve*sin(u*3.14159);
    let space=sqrt(max(0.,1.-u*u))*.132*open;
    let d=length(vec2f(max(0.,p.x-width),p.y-lip));
    let inner=max(p.y-lip,lip-p.y-space);
    let dist=min(d,max(inner,p.x-width));
    let color=mix(espresso,vec3f(.395,.115,.127),ink(inner+.024));
    return mix(coat,color,ink(dist-.019+.011*u*u));
  }

  // Pelo corto a ambos lados de la cabeza. No se perturban las pupilas,
  // el hocico ni las líneas de expresión.
  fn furrow(p: vec2f) -> vec2f {
    return p+vec2f(.018,.029)*paint.bg;
  }
  fn leaf(p: vec2f, origin: vec2f, r: vec2f) -> f32 {
    let a=abs((p-origin)/r);
    return ink(a.x+.58*a.y+.42*a.y*a.y-1.);
  }

  // Hoja de limbo curvo. La misma pincelada se repite en la frente y
  // en la paleta. Los extremos se cierran aunque se acorte la nervadura.
  fn sprout(p: vec2f, a: vec2f, b: vec2f, width: f32, curve: f32) -> f32 {
    let axis=b-a;
    let q=p-a;
    let uv=vec2f(dot(q,axis),dot(q,vec2f(-axis.y,axis.x)))/length(axis);
    let t=uv.x/length(axis);
    let body=4.*t*(1.-t);
    return ink(abs(uv.y-curve*body)-width*body);
  }

  // Los bordes de las pintas se rompen a favor del pelo. Se usa el color
  // del pincel ligado al cráneo, que se conserva al girar y al parpadear.
  fn whiskerSpot(p: vec2f, center: vec2f, r: vec2f, tilt: f32) -> f32 {
    var v=(p-center)/r;
    v.x+=tilt*v.y+.17*v.y*v.y;
    return ink(length(v)-.93+.18*paint.g+.18*paint.b);
  }
  const chocolate=vec3f(.203,.129,.124);
  const parchment=vec3f(1.,.945,.84);

  // Iris dorado, pupila de punta fina y doble trazo sobre el lagrimal.
  // Los párpados se encuentran sobre la misma curva al cerrar el ojo.
  fn lynxEye(base: vec3f, p: vec2f) -> vec3f {
    var fur=base;
    let power=frame.focus.w;
    let joy=frame.expression.y;
    let sad=frame.expression.z;
    let blink=frame.expression.x;
    let radius=vec2f(.266,.18)*(1.-.058*frame.focus.z);
    let center=vec2f(.415,.014+.02*frame.focus.z);
    let q=(vec2f(abs(p.x),p.y)-center)/radius;
    let x=q.x;
    let slope=.58+.145*frame.focus.z-.23*joy-.59*sad+.31*power;
    let span=clamp(1.-x*x,0.,1.);
    let arch=mix(span,sqrt(span),.3);
    let seam=(.45*joy-.246)*span+.14*x-.22*sad*x-.04;
    let mid=mix(x*slope,seam,blink);
    let upper=mid+(1.-blink)*(.924-.175*power+.043*sad)*arch;
    let lower=mid-(1.-blink)*(.881-.16*joy)*arch;
    let liner=vec3f(.129,.076,.073);
    let edge=max(abs(x)-1.,max(q.y-upper,lower-q.y));
    let lashes=.078+.133*smoothstep(-.44,.45,q.y-mid);
    let outline=ink(edge-lashes);
    let wing=blade(q,vec2f(.57,.646+.57*slope),vec2f(1.398,.265+slope),.127,.001);
    let tear=blade(q,vec2f(-.84,-.352-.84*slope),vec2f(-1.045,-.753-slope),.114,.002);
    let closed=smoothstep(.71,1.,blink);
    let lid=ink(abs(q.y-seam)-.139+.095*x*x)*ink(abs(x)-1.09);
    let contour=max(outline,max(wing,tear)*(1.-blink));
    fur=mix(fur,espresso,haze(q,vec2f(.0,.42),vec2f(1.15,.84))*.29);
    fur=mix(fur,liner,mix(contour,lid,closed));

    let g=vec2f((x+.036)*sign(p.x)*1.285,q.y)-frame.focus.xy*vec2f(1.28,.97);
    let radial=length(g);
    let light=smoothstep(-.55,.873,-g.y+.1);
    var iris=mix(vec3f(.678,.293,.059),vec3f(1.21,.917,.137),light);
    iris+=vec3f(.18,.139,.04)*haze(g,vec2f(-.33,-.51),vec2f(.67,.25));
    let sunburst=sin(36.*atan2(g.y,g.x)+sin(radial*8.));
    iris+=vec3f(.056,.067,.028)*sunburst*smoothstep(.37,.84,radial);
    iris=mix(iris,vec3f(.446,.177,.034),smoothstep(.72,.925,radial)*.8);
    iris=mix(iris,liner,smoothstep(.893,.986,radial));
    iris=mix(iris,parchment,ink(1.065-radial));
    let pupil=g-vec2f(0.,.16);
    let pupilWidth=.332+.108*frame.weather.y+.037*joy-.095*power;
    let shape=length(pupil/vec2f(pupilWidth,.716))+.12*abs(pupil.x/pupilWidth);
    iris=mix(iris,liner,ink(shape-1.));
    iris*=1.-.38*smoothstep(.027,.47,q.y-mid);
    iris+=vec3f(.039,.032,.029)*haze(g,vec2f(-.21,.52),vec2f(.61,.46));
    let gleam=oval(g,catchlight()+vec2f(0,.04),vec2f(.147,.14));
    iris=mix(iris,vec3f(1.2,1.15,1.074),gleam);
    iris+=vec3f(.268,.199,.101)*haze(g,vec2f(.07,-.623),vec2f(.28,.11));
    return mix(fur,iris,ink(edge+.027)*(1.-closed));
  }

  fn lynx(face: vec3f) -> vec3f {
    let power=frame.focus.w;
    let p=face.xy;
    let a=vec2f(abs(p.x),p.y);
    let tuft=furrow(a);
    let age=frame.focus.z;
    let tawny=mix(vec3f(.932,.637,.319),vec3f(.864,.509,.209),age);
    var coat=mix(tawny,vec3f(.707,.336,.167),.71*smoothstep(-.25,.95,a.y));
    let front=smoothstep(.011,.39,face.z);
    let cheek=-.42+.208*tuft.x-.16*sin(3.35*tuft.x);
    coat=mix(coat,vec3f(1.,.809,.546),.83*ink(tuft.y-cheek-.157));
    coat=mix(coat,parchment,ink(tuft.y-cheek));
    // Pintas alrededor de la corona y tras las sienes.
    var spots=whiskerSpot(tuft,vec2f(.124,.912),vec2f(.043,.061),.31);
    spots=max(spots,whiskerSpot(tuft,vec2f(.228,.817),vec2f(.071,.064),.72));
    spots=max(spots,whiskerSpot(tuft,vec2f(.374,.727),vec2f(.046,.054),.51));
    spots=max(spots,whiskerSpot(tuft,vec2f(.435,.612),vec2f(.03,.036),.3));
    spots=max(spots,whiskerSpot(tuft,vec2f(.558,.552),vec2f(.057,.044),.7));
    spots=max(spots,whiskerSpot(tuft,vec2f(.696,.438),vec2f(.084,.048),.64));
    spots=max(spots,whiskerSpot(tuft,vec2f(.766,.247),vec2f(.045,.037),.56));
    spots=max(spots,whiskerSpot(tuft,vec2f(.885,.159),vec2f(.057,.053),.6));
    spots=max(spots,whiskerSpot(tuft,vec2f(.789,.004),vec2f(.064,.046),.75));
    spots=max(spots,whiskerSpot(tuft,vec2f(.929,-.049),vec2f(.082,.053),1.));
    spots=max(spots,whiskerSpot(tuft,vec2f(.831,-.187),vec2f(.066,.06),.75));
    spots=max(spots,whiskerSpot(tuft,vec2f(.679,-.213),vec2f(.031,.039),.53));
    spots=max(spots,whiskerSpot(tuft,vec2f(.57,-.291),vec2f(.047,.036),.61));
    spots=max(spots,whiskerSpot(tuft,vec2f(.71,-.357),vec2f(.069,.05),.86));
    spots=max(spots,whiskerSpot(tuft,vec2f(.892,-.356),vec2f(.076,.056),.79));
    coat=mix(coat,chocolate,.955*spots*smoothstep(-.7,.1,face.z));
    if(face.z<=.01) { return coat; }

    // Tres hojas oscuras y un centro de ámbar.
    let middle=sprout(p,vec2f(0.,.311),vec2f(0.,.876),.103,0.);
    let pair=sprout(a,vec2f(.012,.335),vec2f(.337,.671),.072,.022);
    let seed=sprout(p,vec2f(0.,.385),vec2f(0.,.779),.066,0.);
    let gold=mix(vec3f(1.,.864,.277),vec3f(1.,.657,.137),smoothstep(.41,.736,a.y));
    coat=mix(coat,chocolate,max(middle,pair)*front);
    coat=mix(coat,gold+vec3f(power*.49),seed*front);
    var speck=whiskerSpot(tuft,vec2f(.061,.24),vec2f(.027,.041),.34);
    speck=max(speck,whiskerSpot(tuft,vec2f(.203,.387),vec2f(.036,.041),-.21));
    speck=max(speck,whiskerSpot(tuft,vec2f(.349,.465),vec2f(.027,.034),.22));
    coat=mix(coat,chocolate,.94*speck*front);
    // Ceja blanca en punta y contorno crema bajo el párpado inferior.
    let brow=vec2f(tuft.x,tuft.y+(.58*frame.expression.z-.21*power)*(a.x-.45));
    let arch=sprout(brow,vec2f(.126,-.035),vec2f(.749,.263),.141,.089);
    let lining=sprout(brow,vec2f(.157,-.269),vec2f(.693,.068),.12,-.092);
    coat=mix(coat,parchment,max(arch,lining)*front);
    var dark=sprout(brow,vec2f(.156,.051),vec2f(.273,.372),.034,.021);
    dark=max(dark,sprout(brow,vec2f(.433,.32),vec2f(.68,.364),.025,.031));
    coat=mix(coat,chocolate,dark*front);
    coat=mix(coat,vec3f(.992,.684,.337),.61*haze(a,vec2f(0.,-.227),vec2f(.149,.253)));
    coat=lynxEye(coat,p);

    // Morro crema, folículos y trufa con dos ollares oscuros.
    let pad=oval(tuft,vec2f(.165,-.539),vec2f(.251,.181));
    coat=mix(coat,vec3f(1.,.959,.86),.83*pad);
    var holes=oval(a,vec2f(.246,-.488),vec2f(.018,.016));
    holes=max(holes,oval(a,vec2f(.298,-.457),vec2f(.022,.016)));
    holes=max(holes,oval(a,vec2f(.368,-.49),vec2f(.018,.014)));
    holes=max(holes,oval(a,vec2f(.252,-.557),vec2f(.022,.017)));
    holes=max(holes,oval(a,vec2f(.327,-.533),vec2f(.023,.016)));
    holes=max(holes,oval(a,vec2f(.296,-.597),vec2f(.017,.014)));
    coat=mix(coat,chocolate,holes);
    coat=mouth(coat,vec2f(a.x,a.y+.586),.315,.036);
    coat=mix(coat,chocolate,line(a,vec2f(0.,-.462),vec2f(0.,-.592),.012));
    let snout=vec2f(a.x,a.y+.425);
    var nose=max(snout.y-.077+1.12*snout.x*snout.x,.844*snout.x-.82*snout.y-.089);
    nose=max(nose,length(vec2f(snout.x*.746,snout.y))-.119);
    let nostril=oval(vec2f(snout.x,snout.y-.58*snout.x),vec2f(.107,-.057),vec2f(.039,.023));
    let shine=haze(p,vec2f(-.045,-.381),vec2f(.071,.024));
    var truffle=mix(vec3f(.303,.143,.119),vec3f(.633,.336,.231),smoothstep(-.046,.072,snout.y));
    truffle+=vec3f(.296,.22,.141)*shine;
    coat=mix(coat,chocolate,ink(nose-.012));
    return mix(coat,truffle,ink(nose)*(1.-nostril));
  }

  fn bull(face: vec3f) -> vec3f {
    let power=frame.focus.w;
    let p=face.xy;
    let a=vec2f(abs(p.x),p.y);
    let tuft=furrow(a);
    let age=frame.focus.z;
    let coal=vec3f(.183,.148,.166);
    let chestnut=mix(vec3f(.555,.286,.166),vec3f(.265,.221,.245),age);
    var coat=chestnut*(.86+.25*smoothstep(-.71,.56,a.y));
    if(face.z<.02) { return coat; }
    let front=smoothstep(.02,.49,face.z);
    // Máscara rojiza sobre la cuenca del ojo y lucero de ámbar.
    let ember=mix(vec3f(.85,.436,.165),vec3f(1.,.809,.369),smoothstep(.06,.68,a.y));
    let ochre=mix(vec3f(.862,.481,.244),vec3f(.685,.327,.15),age);
    let ridge=haze(a,vec2f(.553,.049),vec2f(.388,.318));
    coat=mix(coat,coal,.91*ridge*front);
    let cheek=haze(a,vec2f(.741,-.124),vec2f(.219,.238));
    coat=mix(coat,ochre,.29*cheek*front);
    let blaze=vec2f(tuft.x,tuft.y-.28*tuft.x);
    var flare=leaf(blaze,vec2f(0.,.528),vec2f(.178,.591));
    flare=max(flare,blade(tuft,vec2f(.105,.397),vec2f(.382,.708),.074,.001));
    var inner=leaf(blaze,vec2f(0.,.411),vec2f(.081,.302));
    inner=max(inner,blade(tuft,vec2f(0.,.484),vec2f(.236,.749),.036,.001)*age);
    coat=mix(coat,ember,flare*front);
    coat=mix(coat,vanilla+vec3f(power*.4),inner*front);
    var spots=oval(tuft,vec2f(.756,-.056),vec2f(.043,.029));
    spots=max(spots,oval(tuft,vec2f(.626,-.147),vec2f(.034,.023)));
    spots=max(spots,oval(tuft,vec2f(.835,.014),vec2f(.021,.017)));
    coat=mix(coat,ember,.88*spots*front);
    let browY=tuft.y+(.46*frame.expression.z+.24*frame.expression.y-.38*power)*(a.x-.51);
    let archY=.348+.123*(a.x-.51)-1.04*pow(abs(a.x-.556),2.);
    let brow=ink(abs(browY-archY)-.057+1.12*pow(abs(tuft.x-.512),2.));
    coat=mix(coat,mix(ochre,ember,.37),brow*front);
    coat=eye(coat,p,vec2f(.502,.106+.036*age),vec2f(.193,.143)*(1.-.091*age),vec3f(.964,.643,.191));
    // Labio superior ancho, con el borde de cuero sobre los ollares.
    let muzzle=vec2f(a.x,a.y+.569);
    let d=length(pow(abs(muzzle)/vec2f(.696,.361),vec2f(1.47,1.31)));
    let rim=1.-smoothstep(1.04,1.25,d+.061*paint.b);
    coat=mix(coat,mix(ochre,vanilla,.54),rim*front);
    var leather=mix(vec3f(.307,.229,.241),vec3f(.605,.462,.389),smoothstep(-.239,.231,muzzle.y));
    let arch=ink(abs(a.y+.283+.88*pow(abs(a.x-.227),2.))-.018+.296*pow(abs(a.x-.288),2.));
    leather+=vec3f(.256,.225,.196)*arch;
    coat=mix(coat,leather,ink(d-1.)*front);
    let nostril=vec2f(a.x,muzzle.y-.39*(a.x-.337));
    let hole=oval(nostril,vec2f(.337,.023),vec2f(.121,.083));
    coat=mix(coat,coal,.54*haze(nostril,vec2f(.34,.02),vec2f(.164,.117)));
    coat=mix(coat,coal*.56,hole);
    return mouth(coat,vec2f(a.x,a.y+.774),.361+.03*frame.expression.y,.012);
  }

  fn owl(face: vec3f) -> vec3f {
    let power=frame.focus.w;
    let p=face.xy;
    let a=vec2f(abs(p.x),p.y);
    let tuft=furrow(a);
    let age=frame.focus.z;
    let night=vec3f(.141,.176,.242);
    let slate=mix(vec3f(.384,.479,.592),vec3f(.238,.308,.426),age);
    var feathers=mix(night,slate,smoothstep(-.496,.793,a.y));
    let front=smoothstep(.018,.48,face.z);
    // Discos de plumas con borde ocre y trazos radiales.
    let disc=vec2f(tuft.x-.414,tuft.y+.048-.184*(tuft.x-.414));
    let d=length(disc/vec2f(.529,.604));
    let bend=.29-.31*frame.expression.z-.112*frame.expression.y+.257*power;
    let delta=a.x-.427;
    let browY=.286+bend*delta-.55*delta*delta;
    let fan=ink(tuft.y-browY-.103)*front;
    let honey=vec3f(.807,.529,.268);
    let ruff=ink(d-1.11)*fan;
    feathers=mix(feathers,honey,ruff);
    feathers=mix(feathers,vanilla,ink(d-1.023)*fan);
    let mask=mix(night,vec3f(.46,.371,.342),smoothstep(.405,.79,d));
    feathers=mix(feathers,mask,ink(d-.719)*fan);
    var streak=blade(tuft,vec2f(.642,-.204),vec2f(1.05,-.062),.01,.046);
    streak=max(streak,blade(tuft,vec2f(.713,-.319),vec2f(1.063,-.287),.013,.051));
    var linework=blade(tuft,vec2f(.415,-.442),vec2f(.476,-.602),.009,.025);
    linework=max(linework,blade(tuft,vec2f(.64,-.317),vec2f(.779,-.472),.01,.023));
    feathers=mix(feathers,honey,linework*ruff*.75);
    feathers=mix(feathers,night,streak*front);
    if(face.z<=.018) { return feathers; }
    let brow=ink(abs(tuft.y-browY)-.112+.355*pow(abs(tuft.x-.423),2.));
    let crown=blade(tuft,vec2f(.158,.157),vec2f(.773,.412+.41*bend),.061,.012);
    feathers=mix(feathers,vanilla,max(brow,crown)*front);
    let bridge=leaf(tuft,vec2f(0.,-.145),vec2f(.166,.419));
    feathers=mix(feathers,vanilla,bridge*front);
    // La luna y los puntos de luz se ven también durante el parpadeo.
    let crescent=oval(p,vec2f(0.,.585),vec2f(.14,.163))*(1.-oval(p,vec2f(0.,.664),vec2f(.117,.139)));
    var star=leaf(a,vec2f(.234,.568),vec2f(.027,.059));
    star=max(star,oval(a,vec2f(.396,.709),vec2f(.028,.036)));
    star=max(star,kite(a,vec2f(0.,.837),vec2f(.031,.052)));
    let moon=mix(vec3f(.718,.939,.917),vec3f(1.,.913,.515),smoothstep(.531,.695,p.y));
    feathers=mix(feathers,moon+vec3f(power*.4),max(crescent,star*age)*front);
    return eye(feathers,p,vec2f(.413,.004+.032*age),vec2f(.244,.224)*(1.-.107*age),vec3f(1.,.697,.147));
  }
`;
