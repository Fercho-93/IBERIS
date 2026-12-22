// Las coordenadas de enlace y los ejes pertenecen a la lámina de 1254 px.
// Cada volumen se articula donde se une al tronco o en el apoyo del suelo.
(function(){
  const {sin,cos,PI,exp}=Math;
  const smooth=(a,b,x)=>{
    const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return u*u*(3-2*u);
  };
  function dome(x,y,a,b) {
    return exp(-((x/a)**2+(y/b)**2));
  }
  function beat(t,a,b,c) {
    return smooth(a,b,t)*(1-smooth(b,c,t));
  }
  // Sube y cae por gravedad. Solo hay velocidad vertical al despegar y tocar tierra.
  function ballistic(t,a,b) {
    const u=(t-a)/(b-a);
    return u>0 && u<1?4*u*(1-u):0;
  }
  function skin(weights,z,depth) {
    // Hasta cuatro influencias por vértice, también en las uniones
    // estrechas entre extremidades y crestas.
    const ids=Object.keys(weights).sort((a,b)=>weights[b]-weights[a]);
    let sum=0;
    ids.forEach((id,i)=>{
      if(i>=4 || weights[id]<=0) delete weights[id];
      else sum+=weights[id];
    });
    for(const id in weights) weights[id]/=sum;
    return {weights,z,depth};
  }

  // Bellotauro. Las puntas de las pezuñas se quedan ancladas mientras
  // desciende el centro de masa. El brote responde con más retraso que el asta.
  const nut={
    bones:[
      ['leap',1020,382,0],
      ['body',1025,256,0,'leap'],
      ['footL',949,381,-5,'leap'],['footR',1096,382,6,'leap'],
      ['hornL',957,201,-9,'body'],['hornR',1113,198,2,'body'],
      ['shoot',1063,166,-9,'body'],['leaf',1054,111,-14,'shoot']
    ],
    skin(x,y) {
      const left=x<1023;
      const foot=smooth(300,360,y)*smooth(8,40,Math.abs(x-1021));
      const outer=left?1-smooth(911,983,x):smooth(1117,1159,x);
      const horn=outer*(1-smooth(188,226,y));
      const stem=(1-horn)*(1-smooth(118,186,y))*smooth(948,975,x)*(1-smooth(1119,1136,x));
      const tip=1-smooth(75,144,y);
      const z=16*dome(x-1061,y-260,53,37)+.067*(x-1025)-7*horn-16*stem;
      return skin({body:1-foot-horn-stem,[left?'footL':'footR']:foot,
        [left?'hornL':'hornR']:horn,shoot:stem*(1-tip),leaf:stem*tip},
        z,1.05-.3*foot-.57*stem);
    },
    pose(s) {
      const {t,action:a,yaw,lookX,lookY}=s;
      const jump=ballistic(a,.247,.704);
      const dip=beat(a,0,.175,.273), land=beat(a,.677,.776,.974);
      const flex=dip+.87*land;
      const breath=sin(t*2.83), sway=sin(1.6*t+.26*sin(t*2.47));
      const nod=sin(3.13*t-.7);
      const curl=beat(a,.148,.31,.525)-beat(a,.63,.79,1);
      const spring=beat(a,.225,.441,.647)-beat(a,.71,.868,1);
      const turn=.19*yaw+.045*sway+.083*jump;
      const roll=.038*sway+.046*lookX+.087*jump-.062*flex;
      const tilt=.095*sin(t*2.3)+.074*lookX-.21*curl-.072*jump;
      return {
        leap:[0,0,0,7*jump,-38*jump,14*jump],
        body:[.042*nod-.085*lookY-.145*flex+.11*jump,turn,roll,
          3*sway+4*lookX-4*dip,3*breath+12*flex-3*jump,3*breath+4*flex],
        footL:[-.22*jump,.085*jump,-.22*jump,12*jump,4*jump,-4*jump],
        footR:[.16*jump,-.085*jump,.34*jump,-12*jump,10*jump,5*jump],
        hornL:[-.025*nod-.046*curl,-.026*flex,.018*breath+.043*curl],
        hornR:[-.025*nod-.046*curl,.026*flex,-.018*breath-.043*curl],
        shoot:[.07*cos(t*2.67)+.17*curl,.105*sin(1.92*t),tilt],
        leaf:[.092*cos(t*2.67-.72)+.24*spring,.12*sin(t*1.92-.46),
          .079*sin(t*2.3-.56)-.16*spring]
      };
    }
  };

  // Caldrón. El pie trasero, el puño lejano y los nudillos delanteros
  // forman tres apoyos. En el golpe solo despega el puño delantero.
  const basalt={
    bones:[
      ['body',1016,605,3],['head',989,589,21,'body'],
      ['hornL',937,595,9,'head'],['hornR',1017,589,24,'head'],
      ['mane',1023,531,-7,'body'],['crest',1098,524,-15,'mane'],
      ['lock',1161,551,-21,'crest'],
      ['leg',965,738,-18],
      ['fistL',847,751,-12],['armL',862,656,-8,'fistL'],
      ['fistR',1140,760,28],['armR',1136,657,26,'fistR']
    ],
    skin(x,y) {
      // Brazos de roca y pata. Situamos los codos por encima de las
      // placas macizas, que deben moverse como una pieza al cerrar el puño.
      const left=x<981;
      const knuckles=smooth(590,717,y);
      const arm=left?smooth(563,655,y)*(1-smooth(865+52*knuckles,933,x)):
        smooth(517+.56*Math.abs(x-1125),615+.56*Math.abs(x-1125),y)*
        smooth(1039+12*knuckles,1129-68*knuckles,x);
      const leg=smooth(652,734,y)*smooth(912,936,x)*(1-smooth(1024,1061,x));
      const z=16*dome(x-970,y-626,79,71)+.041*(x-989)-20*leg+arm*(left?-8:22)
        -24*smooth(982,1160,x)*(1-smooth(490,621,y));
      const mask=(1-smooth(506,591,y))*(left?1-smooth(901,955,x):smooth(978,1047,x));
      const horn=mask*(left?1:smooth(447,509,y)*(1-smooth(1066,1115,x)));
      const head=smooth(842,930,x)*(1-smooth(1014,1064,x))*
        smooth(471,582,y)*(1-smooth(648,713,y));
      const elbow=1-smooth(620,701,y);
      const mane=smooth(923,1007,x)*(1-smooth(483,581,y))*(1-horn);
      const plume=smooth(1109,1183,x);
      const end=smooth(1154,1226,x);
      const rest=1-mane-horn;
      const free=(1-arm)*(1-leg);
      return skin({body:free*rest*(1-head),head:free*rest*head,
        [left?'hornL':'hornR']:free*horn,
        [left?'armL':'armR']:arm*elbow,[left?'fistL':'fistR']:arm*(1-elbow),
        leg:(1-arm)*leg,mane:free*mane*(1-plume),
        crest:free*mane*plume*(1-end),lock:free*mane*plume*end},z+19*head,
        1+.08*horn-.27*mane-.61*head+.21*arm-.08*leg);
    },
    pose(s) {
      const {t,action:a,yaw,lookX,lookY}=s;
      const breath=sin(t*2.35), twist=sin(1.34*t+.2*sin(t*2.2));
      const nod=sin(2.17*t-.47);
      const load=beat(a,0,.235,.421);
      const lift=beat(a,.096,.339,.461);
      const hit=beat(a,.36,.484,.694);
      const back=beat(a,.492,.66,.94);
      const snap=hit-.61*back, fire=beat(a,.405,.57,.829);
      const rock=.025*twist+.028*yaw;
      return {
        body:[.031*breath-.023*snap,.122*yaw-.156*load+.044*hit,rock-.062*lift+.046*hit,
          4*twist-9*load+4*hit,4.2*breath-6*lift+6*snap,3*breath-5*load+11*hit],
        head:[.029*nod-.079*lookY+.048*lift-.011*hit,.075*yaw+.045*lookX,
          .033*nod+.03*lookX-.039*lift,1.3*lookX,1.7*nod+1.6*hit,2*nod],
        hornL:[-.021*nod-.06*snap,-.016*nod,.016*breath+.031*hit],
        hornR:[-.021*nod-.06*snap,.016*nod,-.016*breath-.031*hit],
        leg:[.032*breath-.069*hit,.02*yaw,rock-.037*load],
        fistL:[.011*nod-.025*hit,.032*yaw,rock-.025*load],
        armL:[.031*breath-.065*hit,.042*yaw,.024*twist-.052*load,0,2*breath+3*hit,0],
        fistR:[.016*nod+.095*lift-.032*hit,.043*yaw+.07*lift,rock-.042*lift,
          10*lift,-31*lift,29*lift],
        armR:[.02*breath-.071*lift,.045*yaw-.07*lift,.043*twist-.039*hit,
          0,1.25*breath+7*lift+4*hit,-4*lift],
        mane:[.049*nod+.104*hit,-.047*yaw,.043*sin(2.94*t)-.096*fire],
        crest:[.08*sin(2.74*t-.71),.055*cos(t*2.17),.064*sin(2.94*t-.97)-.106*fire+.054*back],
        lock:[.057*cos(t*2.32),.072*cos(t*2.17-1),.115*sin(2.94*t-1.68)-.155*back]
      };
    }
  };

  // Robledán. Dos ramas en arco con péndulos independientes para cada
  // bellota. Las raíces flotantes siguen desfasadas la subida del tronco.
  const fruits=[
    [829,957,984],[920,877,900],[964,851,873],
    [1079,837,864],[1180,922,953],[1201,903,926]
  ];
  const oak={
    bones:[
      ['trunk',995,1020,0],['head',969,961,23,'trunk'],
      ['armL',909,1022,-3,'trunk'],['clawL',872,1086,-6,'armL'],
      ['armR',1085,1014,12,'trunk'],['clawR',1128,1081,17,'armR'],
      ['rootL',916,1171,-6],['rootR',1046,1174,4],
      ['branchL',950,952,4,'head'],['twigL',856,920,1,'branchL'],
      ['branchR',1001,949,15,'head'],['twigR',1164,911,8,'branchR'],
      ...fruits.map(([x,y],i)=>['nut'+i,x,y,i<3?1:8,i<3?'twigL':'twigR'])
    ],
    skin(x,y) {
      const left=x<988+40*(1-smooth(866,900,y)), side=left?'L':'R';
      // El extremo de la garra izquierda pasa justo por detrás del brote.
      // El hueco entre ambos cambia de lado a lo largo de la diagonal.
      const gap=Math.max(875,Math.min(938,905-2.95*(y-1130)));
      if(y>(left?1116:1121) && x>gap && x<1090) {
        return skin({['root'+side]:1},left?-6:4,1);
      }
      // Tanto la copa como su fruto comparten la rama. El peso de la
      // bellota actúa solo como pivote adicional en el rabillo.
      let fruit=0;
      const nuts={};
      for(let f=0;f<fruits.length;f++) {
        const [u,v,w]=fruits[f];
        const weight=smooth(v-4,w-2,y)*(1-smooth(8,25,Math.abs(x-u)))*
          (1-smooth(w+9,w+24,y));
        if(weight>0) { nuts['nut'+f]=weight; fruit+=weight; }
      }
      const edge=left?1-smooth(855,948,x)*smooth(855,929,y):
        1-(1-smooth(1032,1145,x))*smooth(853,927,y);
      const base=left?966+69*(1-smooth(833,903,x)):935+81*smooth(1106,1166,x);
      const hinge=1-smooth(863,940,y)*(1-smooth(7,53,Math.abs(x-980)));
      const branch=(1-smooth(base-49,base+25,y))*
        (1-dome(x-970,y-981,28,37))*hinge;
      const limb=smooth(959,1035,y)*(left?1-smooth(878,958,x):smooth(1010,1100,x));
      const tip=smooth(1049,1129,y);
      const face=dome(x-970,y-976,64,59);
      const z=24*face+7*branch+(left?-7:14)*limb;
      const free=1-branch;
      for(const id in nuts) nuts[id]*=branch*edge/Math.max(1,fruit);
      return skin({head:free*(1-limb)*face,trunk:free*(1-limb)*(1-face),
        ['arm'+side]:free*limb*(1-tip),['claw'+side]:free*limb*tip,
        ['branch'+side]:branch*(1-edge),
        ['twig'+side]:Math.max(0,1-fruit)*branch*edge,...nuts},
        z,1.08-.23*branch);
    },
    pose(s) {
      const {t,action:a,yaw,lookX,lookY}=s;
      const hover=sin(t*2.15), tide=sin(1.34*t-.32), air=sin(2.07*t-.63);
      const dip=beat(a,0,.17,.346);
      const lift=beat(a,.156,.467,.885);
      const settle=beat(a,.62,.818,.999);
      const swing=beat(a,.274,.583,.96)-.66*beat(a,.07,.309,.555);
      const roll=.029*tide+.034*lookX-.037*lift;
      const pose={
        trunk:[.045*hover-.029*dip,.115*yaw+.018*tide,roll,
          6*tide,7*hover+11*dip-21*lift+6*settle,5*air+9*lift],
        head:[.038*air-.084*lookY+.108*lift,.071*yaw+.023*lookX,.021*air-.025*lift,
          1.7*lookX,2.2*air+1.6*lookY,0]
      };
      for(const d of [-1,1]) {
        const side=d<0?'L':'R';
        const curl=sin(t*2.26+d*.61);
        const sway=sin(1.92*t+d*.71);
        pose['arm'+side]=[.041*air+.172*lift,-d*(.031*curl+.165*lift),
          -d*(.049*hover+.195*lift-.091*dip-.052*settle)];
        pose['claw'+side]=[.09*curl+.16*swing,.071*sway,-d*(.085*air+.167*swing)];
        pose['root'+side]=[.13*cos(t*2.12+d)+.22*swing,.142*yaw-d*.097*curl,
          .108*sway-d*.178*swing,4*tide+d*(4*curl+10*lift),
          6*sin(t*2.15-.83+.52*d)-12*swing+4*dip,5*curl-8*lift];
        pose['branch'+side]=[.03*sway+.084*lift,-d*(.037*curl+.062*lift),
          d*(.029*air+.066*dip-.075*lift+.06*settle)];
        pose['twig'+side]=[.061*curl+.09*swing,.052*air,d*(.052*sway+.087*swing)];
      }
      for(let j=0;j<fruits.length;j++) {
        const pendulum=sin(4.5*t+.97*j);
        pose['nut'+j]=[.08*sin(4*t+.72*j)+.17*swing,.064*cos(3*t+j),
          .088*pendulum+.026*tide+.176*sin(a*7*PI+j*.74)*s.pulse];
      }
      return pose;
    }
  };

  IB.papelRigs=IB.papelRigs||{};
  IB.papelRigs.toro=[nut,basalt,oak];
})();
