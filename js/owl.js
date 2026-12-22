(function () {
  const {sin,cos,abs,PI}=Math;
  const {quat:q}=glMatrix;
  const sides=[-1,1];
  const walnut=[43,50,73],cream=[255,233,188],ice=[142,188,198];
  const deep=[20,56,69], teal=[34,85,101], bronze=[149,84,38], gold=[235,184,93];
  const sky=[89,204,241], midnight=[24,34,56];

  // La gola queda anclada al esternón. La abertura alta deja girar
  // el disco facial sin arrastrar la capa ni el broche de la garganta.
  function mantle(mesh,body,y,age) {
    const {loft,tube,smooth,blend}=mesh;
    const row=(dy,z,w,r)=>[0,y+dy,z,w,r];
    function drape([x,h,z]) {
      const drop=smooth(z,12,107)*(1-abs(x)/152)*smooth(h-y,114,42);
      const back=smooth(z,-12,-81);
      const point=back*(1-abs(x)/126)*smooth(h-y,74,23);
      return [x,h-47*drop-9*back-(28+24*age)*point,z-11*point];
    }
    loft('y',[row(-19,0,66,59),row(13,0,101,95),row(21,3,111,105),row(28,5,112,109),
      row(50,5,114,114),row(66,4,116,112),row(76,4,113,109),row(93,4,105,104),
      row(100+15*age,6,96,98),row(120+20*age,9,50,54)],body,(p,u,a)=>{
        const fold=cos(a*PI*8+u*2);
        const fabric=blend(deep,teal,.54+.31*fold-.36*cos(u*PI*9));
        const edge=smooth(u,.138,.212)*smooth(u,.308,.248);
        return blend(fabric,blend(bronze,gold,smooth(u,.152,.236)),edge);
      },0,48,4,drape);

    // La insignia de la espalda sigue la caída de la tela en las tres tallas.
    loft('y',[row(41,-108,.1,.1),row(54,-109,12,4),row(68,-108,10,4),
      row(85,-104,.1,.1)],body,(_,u)=>blend(teal,ice,u),0,8,3,drape);
    for(const d of sides) {
      const wing=(x,h,z,w,t)=>[x*d,y+h,z,w,t];
      loft('y',[wing(3,34,-106,.1,.1),wing(19,43,-107,8,4),
        wing(32,54,-105,10,4),wing(48,68,-98,.1,.1)],body,
        (_,u)=>blend(bronze,gold,smooth(u,.1,.8)),0,8,3,drape);
    }

    // Dos hojas de metal reúnen los pliegues en una piedra azul tallada.
    for(const d of sides) {
      const curve=(x,h,z,w,t)=>[x*d,y+h,z,w,t];
      tube([curve(7,3,116,3,3),curve(22,9,117,7,6),curve(47,22,108,9,7),
        curve(72,42,94,7,5),curve(87,58,77,.18,.18)],[0,0,1],body,
        (_,u,a)=>blend(bronze,gold,.5+.51*d*cos(2*PI*a)+.24*sin(PI*u)),7,16,3);
      if(age>.3) tube([curve(11,12,115,3,2),curve(24,22,116,7,4),
        curve(38,35,111,6,4),curve(46,53,102,.14,.14)],[0,0,1],body,
        (_,u)=>blend(cream,gold,u),7,16,3);
    }
    const size=.84+.16*age;
    const cut=(h,z,w,r)=>row(h*size,z,w*size,r);
    loft('y',[cut(-36,100,.12,.12),cut(-9,114,19,12),cut(5,117,24,13),
      cut(25,116,14,11),cut(42,109,.12,.12)],body,
      (p,u)=>blend(bronze,[255,210,120],.33+.36*u-.026*p[0]),7,12,3);
    loft('y',[cut(-25,116,.12,.12),cut(4,131,15,10),cut(32,120,.12,.12)],body,
      (p,u)=>blend([14,71,150],sky,.12+.95*u-p[0]*.034),7,8,1);
  }

  // El eje local X recorre el ala desplegada. En reposo el hombro la lleva
  // al costado, el codo hacia la cola y la muñeca recoge las primarias.
  function wing(mesh,body,d,y,age,coat) {
    const {loft,bone,blend,smooth,tube}=mesh;
    const pos=(x,h,z)=>[d*(90+x),y+h,z+21];
    const arm=bone('húmero '+d,body,pos(0,0,0));
    const elbow=bone('cúbito '+d,arm,pos(79,6,0));
    const wrist=bone('carpo '+d,elbow,pos(152,5,0));
    const fan=bone('primarias '+d,wrist,pos(171,5,0));
    function attach(_,p) {
      const along=abs(p[0])-90;
      if(along<115) return [arm,elbow,smooth(along,33,115)];
      if(along<172) return [elbow,wrist,smooth(along,115,172)];
      return [wrist,fan,smooth(along,172,211)];
    }
    const leading=blend(coat,ice,.13);
    const row=(x,h,z,depth,thick)=>pos(x,h,z).concat(depth,thick);
    loft('x',[row(-31,0,0,.2,.2),row(-15,0,-1,48,25),row(23,9,-3,75,31),
      row(63,13,-2,79,31),row(101,14,2,68,30),row(145,9,10,52,22),
      row(187,3,16,30,13),row(212,1,18,.2,.2)],attach,
      p=>blend(leading,walnut,smooth(abs(p[0]),118,217)*.74),8,36,5);
    // La hombrera gira con la raíz del ala. Su borde libre termina antes
    // del codo y sigue la dirección de las coberteras al abrir el abanico.
    const span=age*19;
    function guard(offset,raise,layer) {
      loft('x',[row(-39,9,-2,8,5),row(-18,10,-1,60,27),row(4,12,1,80,31),
        row(20+offset*.77,15,0,84,33),row(32+offset,18,-2,86,35),
        row(40+offset,19,-4,87,37),row(43+offset,16,-4,82,29),row(46+offset,11,-4,57,15)],
        attach,(_,u,a)=>{
          const ridge=.5+.5*cos(a*PI*8);
          const lacquer=blend(midnight,teal,.27+.45*ridge+.18*layer);
          const rim=blend(bronze,gold,.52+.31*ridge+.18*sin(a*PI*2));
          const band=smooth(u,.552,.624)*smooth(u,.81,.76);
          return blend(lacquer,rim,band);
        },7,24,3,([x,h,z],t)=>{
          const point=smooth(t,1.8,5)*smooth(abs(z-26),81,0);
          return [x+d*point*(22+age*7),h+raise,z];
        });
    }
    guard(span,0,0);
    if(age===1) guard(-9,10,1);
    // Hoja esmaltada, sobre la placa exterior, visible incluso de perfil.
    const rise=age===1?10:0, edge=age===1?39:45+span;
    loft('x',[row(-5,39+rise,5,.3,.3),row(10,45+rise,5,16,5),
      row(22,47+rise,5,14,5),row(edge,50+rise,5,.2,.2)],attach,
      (p,u,a)=>blend(teal,ice,.28+.44*cos(a*PI*2)+u*.28),7,8,3);
    function feather(start,end,width,base,tip,stripe) {
      const rows=[0,.24,.55,.819,.947,1].map((u,i)=>{
        const x=start[0]+u*(end[0]-start[0]);
        const h=start[1]+u*(end[1]-start[1])+6*sin(u*PI);
        const z=start[2]+u*(end[2]-start[2]);
        const w=width*[.5,.952,1,.841,.395,.01][i];
        return pos(x,h,z).concat(w,w*.32);
      });
      tube(rows,[0,1,0],attach,(_,u,a)=>{
        const t=u-.055*sin(a*2*PI)+.028*cos(a*6*PI);
        let shade=blend(base,tip,smooth(t,.54,.91));
        if(stripe) shade=blend(shade,ice,.68*smooth(t,.545,.649)*smooth(t,.75,.698));
        const shaft=smooth(abs(cos(a*2*PI)),.21,.04);
        return blend(shade,cream,.19*shaft+.28*smooth(u,.874,.937));
      },0,14,3);
    }
    // El borde de las coberteras cubre las raíces de las primarias.
    for(let i=0;i<8;i++) {
      const f=i/7, length=126+111*sin(1.88*f)+age*9;
      feather([22+f*62,1,-37+64*f],[length,1+6*f,-121+163*f],20,coat,walnut,true);
    }
    // Coberteras secundarias. Las puntas protegen la unión con el abanico.
    for(let i=0;i<5;i++) {
      const f=i/4;
      feather([44+f*62,10,-22+21*f],[92+67*f,8,-101+61*f],19,coat,walnut,false);
    }
    return (s,pitch)=>{
      const u=s.spread, fold=1-u, wave=sin(s.flap);
      const clearance=smooth(s.flight/s.size,.008,.126);
      const r=q.create();
      q.rotateX(r,r,.583*fold-pitch-.148*u);
      q.rotateZ(r,r,d*((-1.459+.036*s.breath+.076*s.listen+.105*s.pet+.285*s.stretch+.42*s.ruffle)*fold+u*(.57*wave*clearance+.54*(1-clearance))));
      const length=(.778+.107*age)*fold+u;
      arm.pose(r,[d*fold*7,9*u,0],[length,1,.818+.182*u]);
      elbow.rotate(0,-d*.074*fold,d*(.011*fold+.16*u*sin(s.flap-.31)));
      wrist.rotate(0,d*.12*fold,d*(-.246*fold+u*(.34*sin(s.flap-.84)-.102)));
      fan.rotate(-.16*cos(s.flap)*u,0,d*.15*u*sin(s.flap-1.2));
    };
  }

  function owlFace(mesh,head,age,coat) {
    const {bone,portrait,mound,blend,smooth,tube}=mesh;
    const [,y,z]=head.pivot;
    const scale=.79-.079*age;
    const pos=(a,b,c)=>[scale*a,y+scale*b,z+scale*c];
    portrait(head,head.pivot,[151*scale,126*scale,118*scale],13,[
      [-1,0,0,.096],[-.936,.368,.37,.09],[-.819,.612,.612,.046],[-.631,.778,.813,.02],
      [-.47,.895,.913],[-.295,.967,.986],[-.138,.996,.996],[.071,1,.985],[.321,.969,.932],
      [.56,.89,.836],[.797,.693,.644],[.936,.428,.396],[1,0,0]
    ],(x,h)=>.113*mound(x-.413,h+.092,.471,.551)-.139*mound(x-.42,h-.02,.34,.312)
      +.117*mound(x-.42,h-.025,.22,.196)+.071*mound(x,h+.21,.16,.37)
      +.069*mound(x-.419,h-.293-.31*(x-.42),.521,.129),(x,h,b)=>{
        const side=abs(x)/(Math.hypot(x,b)||1);
        const tuft=side**5*(.075*mound(h+.188,0,.118,1)+.109*mound(h+.408,0,.124,1));
        return [x+Math.sign(x)*tuft,h-tuft*.64,b-tuft*.52];
      });
    const beak=bone('pico',head,pos(0,-29,116));
    const lower=bone('mandíbula',beak,pos(0,-45,122));
    function row(h,b,a,r) {return pos(0,h,b).concat(a*scale,r*scale);}
    // Pico ganchudo. La mandíbula se abre bajo la punta y no la atraviesa.
    tube([row(-11,106,10,9),row(-23,126,19,21),row(-34,142,17,17),
      row(-54,152,12,10),row(-77,143,.15,.15)],[1,0,0],beak,
      (_,t,a)=>{
        const hue=blend([255,191,67],[217,128,34],smooth(t,.18,.51));
        const edge=blend(walnut,[98,103,143],smooth(cos(a*2*PI),.45,.95));
        return blend(hue,edge,smooth(t,.444,.586));
      },7,25,5);
    tube([row(-36,108,11,7),row(-42,124,11,11),row(-49,132,11,9),row(-61,139,.18,.18)],
      [1,0,0],lower,[61,43,59],7,18,4);
    const crests=sides.map(d=>{
      const crest=bone('penacho '+d,head,pos(d*88,65,21));
      const tuft=(x,h,b,a,r)=>pos(x*d,h,b).concat(a*scale,r*scale);
      // La ceja nace sobre el lagrimal y se prolonga en una pluma de vuelo.
      // El penacho se mueve por detrás, sin descubrir el nacimiento del arco.
      tube([tuft(12,21,111,5,4),tuft(37,34,112,10,9),tuft(77,47,98,15,12),
        tuft(108,61,72,13,11),tuft(135,80,40,9,7),tuft(159,108,11,.2,.2)],
        [0,0,1],head,(_,u,a)=>{
          const base=blend([189,119,63],cream,.66+.35*cos(a*PI*2)*d);
          return blend(base,[255,246,209],smooth(u,.52,.83));
        },0,16,4);
      tube([tuft(86,-26,64,10,11),tuft(114,-43,59,20,24),tuft(132,-65,38,19,21),
        tuft(167,-104,-11,.16,.16)],[0,0,1],head,
        (_,u)=>blend(walnut,ice,smooth(u,.29,.86)),0,16,4);
      for(let i=0;i<(age===1?3:2);i++) {
        const rise=34*age-36*i;
        const span=age*26+i*15;
        tube([tuft(52+7*i,54-15*i,36-11*i,27,26),tuft(87+10*i,72-21*i,28-23*i,33,38),
          tuft(121+span*.47,98+rise*.69,9-21*i,31,24),
          tuft(153+span*.8,134+rise*.88,-27-i*26,15,12),
          tuft(174+span,166+rise,-76-i*29,.15,.15)],[0,0,1],crest,(_,u,a)=>{
            const down=blend(coat,walnut,smooth(u,.14,.53));
            const edge=u+.036*sin(a*8*PI);
            const band=smooth(sin(a*PI*2),.52+u*.36,.76+u*.22)*smooth(edge,.873,.69);
            const gold=blend(cream,[198,112,54],smooth(u,.34,.71));
            return blend(down,i?ice:gold,band);
          },0,22,5);
      }
      return s=>crest.rotate(-s.listen*.15,0,-d*(.023+.26*s.tuck+.16*s.pet+.144*s.listen));
    });
    return s=>{
      crests.forEach(fn=>fn(s));
      beak.rotate(.067*s.chew*sin(s.actionTime*19));
      if(s.special) s.attackPoint=beak.at(pos(0,-54,152));
      lower.rotate(.26*s.chew*(1+sin(s.actionTime*19))+.084*s.pet+.137*s.jump+.468*s.strike);
    };
  }

  function foot(mesh,root,d) {
    const {loft,bone,blend,smooth,tube}=mesh;
    const x=d*52, ankle=bone('tarso '+d,root,[x,88,-2]);
    const toes=bone('garra '+d,ankle,[x,19,15]);
    const ochre=[224,138,39];
    // Calzas de pluma sobre el tarso. Los dedos cierran hacia dentro en vuelo.
    loft('y',[[x,15,12,10,9],[x,25,11,16,18],[x,48,3,19,18],[x,58,1,29,25],
      [x,75,-5,32,31],[x,91,-12,28,21],[x,115,-13,.1,.1]],ankle,
      (_,u)=>blend(ochre,cream,smooth(u,.291,.37)),0,22,4);
    loft('y',[[x,32,8,16,16],[x,36,8,21,22],[x,50,4,25,24],
      [x,58,1,31,27],[x,66,-2,31,30]],ankle,
      (p,u)=>blend(deep,gold,Math.max(smooth(u,.43,.21),smooth(u,.58,.74))),7,16,3);
    for(let i=-1;i<=1;i++) {
      const row=(z,y,a,b)=>[x+i*(13+.224*z),y,z+3-i*i*8,a,b];
      loft('z',[row(-19,16,1,1),row(-7,15,11,14),row(15,14,13,14),
        row(38,13,11,13),row(48,13,9,10),row(55,15,.2,.2)],toes,
        (_,u)=>blend(ochre,[153,70,23],u**3),0,16,4);
      tube([row(41,15,6,6),row(51,16,9,9),row(61,14,7,6),
        row(69,10,4,4),row(74,1,.1,.1)],[1,0,0],toes,walnut,7,14,4);
    }
    return s=>{
      const u=s.spread*(1-.96*s.guard);
      ankle.rotate(1.279*u,0,0,[0,38*u+31*sin(u*PI),-33*u]);
      toes.rotate(1.055*u);
      if(s.environment) (s.talons??=[])[d===-1?0:1]=toes.at([x,0,23]);
    };
  }

  IB.owl3D=stage=>{
    const mesh=IB.animalMesh(),{bone,loft,tube,smooth,blend}=mesh;
    const age={cria:0,joven:.55,adulto:1}[stage];
    const y=157+20*age, h=299+age*40;
    const root=bone('raíz',null,[0,0,0]);
    const body=bone('esternón',root,[0,y,0]);
    const neck=bone('cuello',body,[0,h-66,9]);
    const head=bone('cráneo',neck,[0,h,36]);
    const tail=bone('rectrices',body,[0,124,-77]);
    const coat=blend([95,123,150],[58,78,107],age);
    loft('y',[[0,56,-28,1,1],[0,69,-27,47,43],[0,85,-22,68,64],
      [0,119,-15,83,75],[0,y,1,97,96],[0,y+54,9,105,98],
      [0,h-30,18,79,73],[0,h+21,25,1,1]],t=>[body,neck,smooth(t,5,7)],
      p=>{
        const pale=smooth(p[2],-18,39)*smooth(abs(p[0]),106,76);
        return blend(coat,cream,pale);
      },4,48,5);
    mantle(mesh,body,y,age);
    for(let i=-2;i<=2;i++) {
      const z=abs(i)*9;
      tube([[i*9,151,-47,22,10],[i*16,119,-93,25,11],[i*20,89,-146+z,24,10],
        [i*24,57+z,-178+z,19,9],[i*27,31+z,-205+z,.17,.17]],
        [0,1,0],(_,p)=>[body,tail,smooth(p[2],-61,-132)],(_,u)=>{
          const band=smooth(u,.39,.5)*smooth(u,.66,.54);
          return blend(walnut,ice,band);
        },0,14,3);
    }
    const animateHead=owlFace(mesh,head,age,coat);
    const wings=sides.map(d=>wing(mesh,body,d,y+59,age,coat));
    const feet=sides.map(d=>foot(mesh,root,d));
    return mesh.finish(s=>{
      const u=s.spread;
      const sink=23*s.tuck+16*s.compression+7*s.pet+7*s.concern-9*s.stretch-6*s.prick+9*s.guard;
      const peck=s.special?0:s.drive;
      const pitch=.948*u+.12*s.investigate+.164*peck-.27*s.strike-.112*s.hit;
      body.rotate(pitch,.146*s.dodge,.03*sin(2*s.t)*u+.139*s.hit,
        [0,-sink+3*s.breath+5*u*sin(s.flap),0],[1+.02*s.breath,1,1]);
      const turn=IB.clamp(s.head-s.yaw,-2.36,2.36);
      neck.rotate(-pitch+.08*s.tuck,0,0,[0,-s.tuck*23,0]);
      const gaze=.2*s.guard-.137*s.strike+.334*peck+.21*s.pitch+.342*s.investigate+.095*s.tuck-
        .12*s.pet-.11*s.stretch+.121*s.ruffle*cos(12*s.t)+.115*s.chew*sin(s.actionTime*19);
      const tilt=.119*s.listen+1.47*s.tilt-.142*s.pet-.122*s.lean*s.pet+.022*sin(s.t*1.65);
      head.rotate(gaze-.067,turn+.117*s.strike+s.shake*.2,tilt,[0,0,18*peck]);
      s.face=head.at();
      animateHead(s);
      tail.rotate(-.43*u+.036*sin(3*s.t)+.384*s.tuck,0,.083*sin(s.t)+.18*s.ruffle);
      feet.forEach(fn=>fn(s));
      wings.forEach(fn=>fn(s,pitch));
    });
  };
})();
