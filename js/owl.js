(function () {
  const {sin,cos,abs,PI}=Math;
  const {quat:q}=glMatrix;
  const sides=[-1,1];
  const walnut=[43,50,73],cream=[255,233,188],ice=[142,188,198];
  const sand=[197,129,66],ivory=[255,243,210],night=[32,41,62];

  // El raquis nace oscuro y se estrecha entre las barbas claras. El color
  // pertenece a los vértices para conservar la marca al plegarse el ala.
  function plume(mesh,attach,guide,path,base,tip,streak=.45) {
    const {tube,smooth,blend}=mesh;
    tube(path.map(([x,y,z,w])=>[x,y,z,w,w*.42]),guide,attach,(_,u,a)=>{
      const x=abs(cos(2*PI*a)), t=u+.11*x;
      const barb=blend(base,tip,smooth(t,.23,.88));
      const shaft=smooth(x,.46,.04)*smooth(u,.21,.56)*smooth(u,.96,.58);
      return blend(barb,walnut,shaft*streak);
    },9,16,3);
  }

  function ruff(mesh,body,y,age,coat) {
    const {bone,blend,smooth}=mesh;
    const fluff=bone('plumón',body,[0,y+77,0]);
    const roots=t=>[body,fluff,smooth(t,.4,2.6)];
    const reach=age*10;
    const down=blend(cream,sand,.48);
    // Las plumas de la espalda resbalan por los lados de la cola.
    for(let i=-2;i<=2;i++) {
      const n=abs(i), z=-95+n*n*5;
      plume(mesh,roots,[0,0,1],[
        [i*17,y+102,-59,12],[i*26,y+58,z+2,28],
        [i*31,y-2+n*5,z-5,24],[i*40,y-66+n*17,z-24,.3]
      ],coat,blend(ice,coat,.54));
    }

    // Los flancos azules enmarcan el pecho cálido. Las puntas libres
    // se separan de la pechuga al final de cada hilera.
    for(const d of sides) {
      const row=(x,h,z,w)=>[d*x,y+h,z,w];
      plume(mesh,roots,[d*.81,0,.59],[
        row(43,105,24,9),row(76,82,67,30),row(94,59,61,24),row(119,28,43,.3)
      ],walnut,ice);
      plume(mesh,roots,[d*.57,0,.82],[
        row(48,98,40,14),row(62,75,92,25),row(84,46,87,24),row(111,22,72,.3)
      ],coat,ice);
      plume(mesh,roots,[d*.39,0,.92],[
        row(28,91,49,12),row(54,63,94,30),row(65,24,90,25),row(84,-9-reach*.54,77,.3)
      ],walnut,blend(ice,cream,.46));
      plume(mesh,roots,[0,0,1],[
        row(4,84,59,16),row(28,38,103,23),row(40,5,100,23),row(57,-19-reach,84,.3)
      ],down,ivory,.52);
    }
    plume(mesh,roots,[0,0,1],[
      [0,y+69,81,15],[0,y+36,109,29],[0,y-4,106,26],[0,y-35-reach,81,.3]
    ],down,ivory,.52);
    for(let i=-2;i<=2;i++) {
      const n=abs(i);
      plume(mesh,roots,[0,0,1],[
        [10*i,y+110,61,10],[22*i,y+76+n*3,111-n*n*2,29],
        [29*i,y+52+n*4,117-n*n*4,20],[42*i,y+8+n*14,123-n*n*6,.3]
      ],n<2?down:coat,n<2?ivory:ice,n<2?.58:.43);
    }
    // La raíz queda fija mientras la parte libre se ahueca al respirar.
    return s=>{
      const lift=.018*s.breath+.048*s.ruffle+.032*s.listen-.026*s.spread;
      fluff.rotate(0,0,0,undefined,[1+lift,1,1+lift]);
    };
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
      p=>blend(leading,walnut,smooth(abs(p[0]),118,217)*.74),8,32,4);
    // Dos hileras de coberteras siguen la curvatura del borde del ala.
    // El mismo reparto de pesos une plumas, húmero y cúbito en vuelo.
    for(let i=-2;i<=2;i++) {
      const n=abs(i), z=i*27, h=39-4*n*n;
      const quill=(x,v,b,w)=>pos(x,h+v,z+b).concat(w);
      plume(mesh,attach,[0,1,0],[
        quill(3,-23,0,12),quill(28,2,2,24),quill(59,3,-3,23),
        quill(109+age*12-n*9,-3,-11,.3)
      ],leading,blend(ice,coat,.39),.52);
      plume(mesh,attach,[0,1,0],[
        quill(-31,-36,0,7),quill(-4,-7,7,23),quill(26,12,8,21),
        quill(63-n*4,7,-4,.3)
      ],walnut,n===1?blend(cream,ice,.48):ice,.55);
    }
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
      },0,16,3);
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
    return (s,pitch,perched,shift)=>{
      const u=s.spread, fold=1-u, wave=sin(s.flap);
      const clearance=smooth(s.flight/s.size,.008,.126);
      // Las puntas se acomodan después del hombro. El ala del lado
      // opuesto a la mirada se abre ligeramente para hacer contrapeso.
      const shoulder=.036*s.breath-.031*d*shift;
      const settle=perched*sin(s.breathPhase-.71-.15*d);
      const r=q.create();
      q.rotateX(r,r,.583*fold-pitch-.148*u);
      q.rotateZ(r,r,d*((-1.459+shoulder+.076*s.listen+.105*s.pet+.285*s.stretch+.42*s.ruffle)*fold+u*(.57*wave*clearance+.54*(1-clearance))));
      const length=(.778+.107*age)*fold+u;
      arm.pose(r,[d*fold*7,9*u,0],[length,1,.818+.182*u]);
      elbow.rotate(0,-d*.074*fold,d*(.011*fold+.16*u*sin(s.flap-.31)));
      wrist.rotate(0,d*.12*fold,d*(-.246*fold+.034*settle+u*(.34*sin(s.flap-.84)-.102)));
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
      },0,24,4);
    tube([row(-36,108,11,7),row(-42,124,11,11),row(-49,132,11,9),row(-61,139,.18,.18)],
      [1,0,0],lower,[61,43,59],0,16,3);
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
        },0,16,3);
      for(let i=0;i<2;i++) {
        const shift=i*22, depth=i*16;
        const arc=(x,h,b,a)=>pos(x*d,h+shift,b-depth).concat(a*scale);
        plume(mesh,head,[.59*d,0,.81],[
          arc(70,-24,67,10),arc(113,-48,66,21),arc(137,-76,53,19),
          arc(157+i*12,-115+i*11,25,.2)
        ],walnut,i?ice:blend(cream,ice,.59),.31);
      }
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
          },0,20,4);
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
    // Plumón del tarso y tres dedos prensiles. Las puntas de las plumas
    // dejan visibles los nudillos también al recoger los pies en vuelo.
    loft('y',[[x,15,12,10,9],[x,25,11,16,18],[x,46,3,21,19],[x,58,1,29,25],
      [x,75,-5,32,31],[x,91,-12,28,21],[x,115,-13,.1,.1]],ankle,
      (_,u)=>blend(ochre,cream,smooth(u,.22,.33)),0,20,3);
    for(let i=-1;i<=1;i++) {
      const z=24-abs(i)*7;
      plume(mesh,ankle,[i*.44,0,1],[
        [x+i*10,93,0,7],[x+i*16,73,z,15],[x+i*19,54,z+4,12],
        [x+i*25,33+abs(i)*6,z+7,.2]
      ],[193,150,99],cream,.57);
    }
    for(let i=-1;i<=1;i++) {
      const row=(z,y,a,b)=>[x+i*(13+.224*z),y,z+3-i*i*8,a,b];
      loft('z',[row(-19,16,1,1),row(-7,15,11,13.5),row(15,14.4,13,14),
        row(38,13.4,11,13),row(48,13,9,10),row(55,15,.2,.2)],toes,
        (_,u)=>blend(ochre,[153,70,23],u**3),0,16,3);
      tube([row(41,15,6,6),row(51,16,9,9),row(61,14,7,6),
        row(69,10,4,4),row(74,1,.1,.1)],[1,0,0],toes,(_,u)=>blend(walnut,night,u),0,16,3);
    }
    return s=>{
      const u=s.spread*(1-.96*s.guard);
      // Al replegar los dedos, las uñas despegan antes de girar bajo el vientre.
      ankle.rotate(1.279*u,0,0,[0,38*u+35*sin(u*PI),-33*u]);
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
      [0,119,-15,83,75],[0,y,4,97,97],[0,y+54,9,105,100],
      [0,h-30,18,79,73],[0,h+21,25,1,1]],t=>[body,neck,smooth(t,5,7)],
      p=>{
        const pale=smooth(p[2],-18,39)*smooth(abs(p[0])+.41*(p[1]-y),102,56);
        return blend(coat,cream,pale);
      },4,44,4);
    const animateRuff=ruff(mesh,body,y,age,coat);
    for(let i=-2;i<=2;i++) {
      const z=abs(i)*9;
      tube([[i*9,151,-47,22,10],[i*16,119,-93,25,11],[i*20,89,-146+z,24,10],
        [i*24,57+z,-178+z,19,9],[i*27,31+z,-205+z,.17,.17]],
        [0,1,0],(_,p)=>[body,tail,smooth(p[2],-61,-132)],(_,u)=>{
          const band=smooth(u,.39,.5)*smooth(u,.66,.54);
          return blend(walnut,ice,band);
        },0,16,3);
    }
    const animateHead=owlFace(mesh,head,age,coat);
    const wings=sides.map(d=>wing(mesh,body,d,y+59,age,coat));
    const feet=sides.map(d=>foot(mesh,root,d));
    return mesh.finish(s=>{
      const u=s.spread;
      const sink=23*s.tuck+16*s.compression+7*s.pet+7*s.concern-9*s.stretch-6*s.prick+9*s.guard;
      const peck=s.special?0:s.drive;
      const pitch=.948*u+.12*s.investigate+.164*peck-.27*s.strike-.112*s.hit;
      const turn=IB.clamp(s.head-s.yaw,-2.36,2.36);
      // Posado, desplaza la cabeza para observar desde otro ángulo.
      // El cuello absorbe parte de la respiración y las garras no se mueven.
      const busy=Math.max(u,s.rest,s.investigate,s.pet,s.stretch,s.ruffle,s.guard,s.strike,
        s.hit,s.dodge,s.compression);
      const perched=smooth(s.t,0,.42)*smooth(busy,1,0);
      const shift=perched*sin(turn);
      body.rotate(pitch,.146*s.dodge,.03*sin(2*s.t)*u+.139*s.hit-.018*shift,
        [3*shift,-sink+3*s.breath+5*u*sin(s.flap),0],[1+.02*s.breath,1,1]);
      neck.rotate(-pitch+.08*s.tuck,0,.018*shift,[7*shift,-s.tuck*23-2*s.breath*perched,0]);
      const gaze=.2*s.guard-.137*s.strike+.334*peck+.21*s.pitch+.342*s.investigate+.095*s.tuck-
        .12*s.pet-.11*s.stretch+.121*s.ruffle*cos(12*s.t)+.115*s.chew*sin(s.actionTime*19);
      const tilt=.119*s.listen+1.47*s.tilt-.142*s.pet-.122*s.lean*s.pet+.022*sin(s.t*1.65);
      head.rotate(gaze-.067,turn+.117*s.strike+s.shake*.2,tilt,[0,0,18*peck]);
      s.face=head.at();
      animateHead(s);
      animateRuff(s);
      tail.rotate(-.43*u+.036*sin(3*s.t)+.384*s.tuck,0,.083*sin(s.t)+.18*s.ruffle);
      feet.forEach(fn=>fn(s));
      wings.forEach(fn=>fn(s,pitch,perched,shift));
    });
  };
})();
