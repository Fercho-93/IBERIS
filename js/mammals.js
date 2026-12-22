(function () {
  const {vec3:v,mat4:m,quat:q}=glMatrix;
  const {sin,cos,abs,PI}=Math;
  const sides=[-1,1];
  const cream=[255,238,197], ink=[63,50,53];

  const seal=[51,36,35], sable=[80,46,36], sand=[246,187,115], pearl=[255,240,211];

  function lynx(mesh,head,age,coat) {
    const {loft,bone,portrait,blend,smooth,mound,tube}=mesh;
    const [,y,z]=head.pivot;
    const scale=.8-.082*age;
    const pos=(a,b,c)=>[scale*a,y+scale*b,z+scale*c];
    const ruff=bone('patillas',head,pos(0,-29,-5));
    const skin=(_,p)=>[head,ruff,.55*smooth(abs(p[0])/scale,61,101)*smooth((p[1]-y)/scale,1,-37)];
    // La frente se estrecha entre las orejas. Los pómulos recogen el
    // hocico y el mentón remata en punta bajo las dos almohadillas.
    portrait(skin,head.pivot,[110*scale,98*scale,99*scale],11,[
      [-1,0,0,.49],[-.954,.239,.242,.472],[-.89,.365,.424,.388],
      [-.81,.499,.651,.261],[-.711,.648,.749,.207],[-.536,.807,.843,.133],
      [-.381,.961,.933,.066],[-.213,1.024,.946,.027],[-.055,1.008,.972,.012],
      [.105,.946,.98],[.294,.888,.924],[.51,.815,.817],[.698,.684,.696],
      [.878,.468,.49],[.964,.274,.261],[1,0,0]
    ],(x,h)=>.279*mound(x,h+.525,.327,.302)+.147*mound(x-.166,h+.568,.18,.165)
      +.151*mound(x,h+.392,.144,.132)+.101*mound(x,h+.134,.137,.343)
      -.126*mound(x-.408,h-.046,.289,.246)+.125*mound(x-.404,h-.016,.213,.184)
      +.071*mound(x-.479,h-.307,.29,.138)+.052*mound(x-.692,h+.274,.253,.227));

    // Los mechones de las patillas se superponen desde la sien hacia la
    // mandíbula. Son también visibles de perfil y desde la nuca.
    const whiskers=sides.map(d=>{
      const cheek=bone('bigotes '+d,head,pos(d*31,-52,118));
      const row=(x,h,b,w,r=w)=>pos(d*x,h,b).concat(w*scale,r*scale);
      function lock(path,root,mid,tip) {
        const color=(_,u,a)=>{
          const ridge=.5+.5*cos(a*PI*2);
          const base=blend(root,mid,smooth(u+.17*ridge,.09,.63));
          return blend(base,tip,smooth(u+.19*ridge,.57,1.03));
        };
        tube(path.map(p=>row(...p)),[0,0,1],ruff,color,0,16,3);
      }
      const reach=age*11;
      lock([[69,27,-4,9],[96,10,-10,28,30],[125,-6,-12,22,18],
        [146,-31,-13,11,8],[154,-51,-18,.1]],coat,sable,seal);
      lock([[69,6,6,18],[101,-19,-2,31,34],[125,-47,-9,24,24],
        [134,-78,-17,13,16],[138,-103-reach,-21,.1]],coat,seal,seal);
      lock([[57,24,41,12],[95,8,31,25,22],[121,-9,20,19,16],
        [143,-26,14,9,7],[156,-45,10,.1]],coat,coat,sand);
      lock([[68,-4,25,14],[97,-26,24,26,23],[119,-45,16,18,16],
        [132,-59,13,9,8],[144,-82,5,.1]],coat,coat,seal);
      lock([[66,-21,23,11],[96,-46,17,28,23],[115,-68,12,23,22],
        [122,-88,3,13,14],[122,-117-reach,-6,.1]],sand,pearl,[224,167,113]);
      lock([[55,-25,19,14],[85,-52,17,25,26],[94,-82,23,21,17],
        [91,-105,18,11,9],[83,-126-reach,12,.1]],coat,seal,seal);
      lock([[53,-17,47,14],[82,-41,49,26,22],[94,-68,46,19,14],
        [94,-98,38,12,9],[89,-129-reach,34,.1]],sand,pearl,pearl);
      lock([[52,-26,57,9],[75,-41,62,18,12],[90,-55,58,11,7],
        [100,-78,58,.1]],coat,sand,pearl);

      for(let i=0;i<3;i++) {
        const root=-48-i*5, drop=8-i*13;
        tube([row(24,root,103,1.28),row(43,root+drop*.34,128,1.27),
          row(76,root+drop*.74,133-i*4,1.03),row(121+age*9-i*6,root+drop-10-i*5,111-i*7,.08)],
          [0,1,0],cheek,(_,u)=>blend([105,68,48],pearl,smooth(u,.12,.32)),10,7,3);
      }
      return s=>cheek.rotate(.04*sin(2.4*s.t)+.122*s.chew,d*(.06*s.pet-.25*s.investigate+.29*s.tuck),
        d*(.032*sin(s.t*3.1)+.07*s.chew-.21*s.tuck));
    });

    const ears=sides.map(d=>{
      const ear=bone('oreja '+d,head,pos(d*76,55,-12));
      const brush=bone('pincel '+d,ear,pos(d*124,141,-23));
      const section=rows=>rows.map(([x,h,b,w,r])=>pos(d*x,h,b).concat(w*scale,r*scale));
      // El interior retrocede hacia el cráneo. El borde negro se estrecha
      // en la base y continúa hacia el pincel de la punta.
      loft('y',section([[77,16,-7,31,29],[80,46,-7,56,35],[90,78,-11,48,30],
        [102,108,-16,34,22],[116,133,-20,18,14],[125,147,-23,6,6],[126,149,-25,.5,.5]]),
        ear,(_,u,a)=>{
          const opening=sin(a*2*PI), side=cos(a*2*PI)*d;
          const rim=blend(coat,seal,smooth(u+.11*opening,.23,.55));
          const edge=blend(rim,sand,smooth(side,.81,.98)*smooth(u,.82,.39));
          const cup=blend([91,51,39],[181,103,65],smooth(side,-.11,.74));
          const fold=blend(edge,cup,smooth(opening,.5,.69)*smooth(u,.78,.62));
          return blend(fold,pearl,smooth(opening,-.72,-.96)*smooth(u,.14,.29)*smooth(u,.58,.47));
        },0,36,4,p=>{
          const x=p[0]/scale*d,h=(p[1]-y)/scale;
          const ridge=x-(65+.34*h);
          return [p[0],p[1],p[2]-scale*(ridge*.208+19*mound(ridge,h-81,28,44)*smooth(p[2]-z,-9,5))];
        });
      // Grupos de pelo claro en abanico. Las raíces quedan bajo la pared interior.
      const feathers=[
        [[55,23,4,4,6],[70,48,20,13,9],[88,62,20,9,6],[104,63,14,4,3],[117,51,10,.1,.1]],
        [[70,35,3,7,5],[84,65,13,14,8],[100,77,12,10,6],[113,79,6,6,4],[126,72,2,.1,.1]],
        [[76,58,-14,8,7],[89,79,6,11,7],[104,91,5,8,5],[119,95,0,3,3],[126,94,-3,.1,.1]],
        [[87,75,-19,8,6],[100,98,-2,9,6],[110,107,-3,6,4],[120,116,-8,.1,.1]]
      ];
      for(const path of feathers) {
        tube(section(path),[0,0,1],ear,
          (_,u,a)=>blend([153,91,53],pearl,.18+.74*smooth(u,.06,.65)+.16*cos(PI*a*2)*d),0,16,3);
      }
      // Un único hueso flexible para cada pincel. Los tres extremos
      // describen arcos distintos, como las cerdas de un pincel de tinta.
      const rise=19*age-9;
      const bristle=(path,shade)=>{
        const rows=path.map(([x,h,b,w,r])=>[x,h+rise*smooth(h,145,206),b,w,r]);
        tube(section(rows),[0,0,1],t=>[ear,brush,smooth(t,.69,2.44)],
          (_,u,a)=>blend([34,26,30],[87,58,51],shade*(.51+.26*cos(a*6*PI)+.17*sin(u*PI))),
          0,16,3);
      };
      bristle([[116,124,-20,8,7],[125,143,-23,10,9],[134,163,-26,13,9],
        [130,188,-28,11,8],[108,205,-34,8,6],[83,212,-43,4,3],[53,200,-61,.12,.12]],.77);
      bristle([[122,134,-27,6,6],[132,150,-30,10,6],[142,168,-36,8,6],
        [143,189,-42,6,5],[128,210,-60,3,3],[102,216,-77,.12,.12]],.55);
      bristle([[123,139,-20,6,5],[129,156,-18,8,6],[124,178,-18,7,5],
        [110,193,-21,6,4],[91,197,-23,4,3],[65,187,-27,.1,.1]],.46);
      return s=>{
        const flick=s.listen*(d<0?.224:.089)+s.shake*.14+d*.068*s.greet;
        const fold=s.tuck*.38+s.pet*.37+s.concern*.184+.26*s.strike-.106*s.stalk;
        ear.rotate(-fold*.42+s.stretch*.14+s.weight*.055*sin(s.phase*PI*2+d),d*(.08+flick),-d*(fold+flick));
        const breeze=s.environment?.wind||0;
        brush.rotate(.054*sin(s.t*3.1+d)+.18*s.jump,0,d*flick*.9+.046*breeze*sin(s.t*2.7+d));
      };
    });
    return s=>{
      ears.forEach(fn=>fn(s));
      whiskers.forEach(fn=>fn(s));
      ruff.rotate(.06*s.shake+.046*s.weight*cos(s.phase*PI*2)+.018*sin(s.t*3.1),0,-.045*s.pet);
    };
  }

  // El peto sigue al cuello en la parte alta y se ancla al esternón por
  // debajo. Los mechones laterales se pliegan al recoger las patas.
  function lynxRuff(mesh,chest,neck,y,age,coat) {
    const {loft,tube,smooth,blend}=mesh;
    const mantle=[];
    const attach=(_,p)=>[chest,neck,smooth(p[1]-y,2,111)];
    const section=(dy,z,w,r)=>[0,y+dy,z,w,r];
    loft('y',[section(-62,122,.24,.24),section(-38,125,28,21),section(-5,133,44,28),
      section(37,115,58,50),section(84,108,57,51),section(126,110,1,1)],attach,pearl,3,36,4);
    for(const d of sides) {
      const row=(x,dy,z,w,r)=>[d*x,y+dy,z,w,r];
      const mane=mesh.bone('melena '+d,chest,[d*43,y+52,65]);
      mantle.push({mane,d});
      const locks=[
        [row(25,82,117,6,7),row(39,53,117,20,19),row(51,32,118,15,12),
          row(61,18,119,8,6),row(70,13-age*8,115,.1,.1)],
        [row(18,64,126,6,8),row(29,29,139,19,14),row(42,8,138,15,11),
          row(50,-6,133,8,7),row(59,-12-age*9,132,.12,.12)],
        [row(17,36,111,8,9),row(27,4,141,16,14),row(23,-22,146,14,11),
          row(31,-35,141,7,6),row(38,-46-age*4,136,.1,.1)],
        [row(9,44,138,5,7),row(12,9,153,16,9),row(7,-14,155,15,9),
          row(10,-30,151,9,7),row(4,-58-age*6,151,.1,.1)]
      ];
      for(const lock of locks) tube(lock,[0,0,1],attach,pearl,3,16,4);
      // Pelo corto en la cruz. La marca oscura queda libre en la paleta.
      for(let i=0;i<3;i++) {
        const x=33+10*i;
        const rise=76-13*i;
        tube([row(x-4,rise-28,83,9,10),row(x,rise-6,64,19,17),
          row(x+7,rise+4,40,13,13),row(x+14,rise,19,8,7),
          row(x+13,rise-14,4-11*age,.12,.12)],[1,0,0],
          t=>[chest,mane,smooth(t,.31,2.4)],(_,u,a)=>blend(coat,sand,.27+.21*cos(a*PI*2)-.18*u),
          0,16,3);
      }
    }
    return s=>{
      const step=.064*s.weight*sin(s.phase*PI*2);
      for(const {mane,d} of mantle) {
        const lift=.034*s.breath+d*step+.122*s.jump+.091*s.prick-.19*s.tuck;
        mane.rotate(lift,.08*d*s.tuck,d*(.07*s.shake+.046*s.stretch));
      }
    };
  }

  function bullHead(mesh,head,age,coat) {
    const {loft,bone,portrait,tube,blend,smooth,mound}=mesh;
    const [,y,z]=head.pivot;
    const size=.851-.057*age;
    const pos=(a,b,c)=>[a*size,y+b*size,z+c*size];
    portrait(head,head.pivot,[120*size,119*size,95*size],12,[
      [-1,0,0,.487],[-.965,.342,.328,.476],[-.87,.569,.565,.427],
      [-.743,.683,.743,.344],[-.548,.737,.817,.218],[-.349,.763,.873,.12],
      [-.19,.891,.968,.022],[.093,.986,.989,-.026],[.283,1.015,.976,-.039],
      [.513,.963,.863,-.062],[.724,.883,.746,-.077],[.874,.711,.556,-.076],
      [.958,.465,.34,-.069],[1,0,0,-.061]
    ],(x,h)=>.375*mound(x,h+.541,.562,.312)+.234*mound(x-.383,h+.54,.262,.241)
      -.121*mound(x-.341,h+.546,.109,.089)+.13*mound(x,h+.207,.294,.476)
      -.111*mound(x-.524,h-.112,.238,.209)+.109*mound(x-.529,h-.105,.153,.127)
      +.091*mound(x-.527,h-.335,.24,.14));

    // Los rizos nacen entre las astas. El remolino frontal cae sobre la
    // frente y el resto del pelo se peina hacia la cruz.
    const hair=bone('testuz',head,pos(0,83,-4));
    const russet=blend([189,91,47],[117,63,45],age);
    for(let i=-2;i<=2;i++) {
      const shift=i*26, gap=abs(i)*9;
      const row=(x,h,b,a,r)=>pos(shift+x,h-gap,b-gap*.57).concat(a*size,r*size);
      const rise=age*17-gap*.72;
      tube([row(-6,83,31,15,16),row(1,111,12,29,25),row(8,124+rise,-15,28,25),
        row(10,125+rise,-49,17,14),row(8,109+rise,-72,.1,.1)],[1,0,0],hair,
        (_,u,a)=>{
          const sheen=.18*sin(a*6*PI)+.37*smooth(u,.35,.76);
          return blend(ink,russet,.42+sheen);
        },0,17,4);
      if(abs(i)<2) tube([row(4,88,-2,14,17),row(9,113+rise,23,24,25),
        row(-2,111+rise*.59,52,22,22),row(-14,95,66,15,13),
        row(-8,77+i*7,74,.1,.1)],[1,0,0],hair,
        (_,u,a)=>blend(ink,russet,.53+.26*sin(a*6*PI)+.12*sin(PI*u)),0,20,4);
    }
    const ears=sides.map(d=>{
      const ear=bone('oreja '+d,head,pos(d*88,30,-15));
      const row=(x,h,b,a,r)=>pos(d*x,h,b).concat(a*size,r*size);
      loft('x',[row(71,26,-9,9,16),row(107,26,-16,18,21),row(135,22,-22,19,29),
        row(157,19,-27,14,24),row(183,22,-27,8,13),row(196,28,-24,.2,.2)],
        ear,(_,u,a)=>{
          const rim=blend(coat,ink,smooth(u,.09,.75));
          const inner=blend([145,69,55],[216,146,91],u);
          const opening=cos(a*PI*2);
          const pad=blend([231,162,100],inner,smooth(opening,.68,.82));
          return blend(rim,pad,smooth(opening,.56,.67)*smooth(u,.96,.8));
        },0,36,6,p=>{
          const x=p[0]*d/size;
          const cup=15*mound(x-132,(p[1]-y)/size-24,39,20)*smooth(p[2]-z,-17,-3);
          p[2]-=cup;
          return p;
        });
      // El pitón crece primero hacia fuera, luego arriba y hacia delante.
      const horn=(x,h,b,w)=>row(72+x*(1+age*.57),69+h*(1+1.01*age),b*(1+.21*age)-20,
        w*(1+.37*age),w*(1+.28*age));
      tube([horn(-15,-4,1,19),horn(7,-2,0,27),horn(31,2,1,27),
        horn(53,12,3,23),horn(68,31,9,17),horn(72,52,22,11),
        horn(64,71,34,6),horn(50,84,45,.1)],[0,0,1],head,
        (_,u,a)=>[u*255,255*sin(2*PI*a),0],5,30,5);
      return s=>{
        const flick=s.listen*(d<0?.39:.19)+s.shake*.14;
        const droop=.089+(.16*s.tuck+.24*s.pet+s.concern*.25);
        ear.rotate(.07*sin(s.t*1.5+d),d*(.08+flick),d*(flick-droop+.071*sin(s.phase*PI*4+d)*s.weight));
      };
    });
    return s=>{
      ears.forEach(fn=>fn(s));
      hair.rotate(.043*s.breath+.112*s.jump+.064*s.weight*sin(s.phase*PI*4),0,.117*s.shake);
    };
  }

  // El morrillo se apoya en la cruz. La papada se estira al bajar la cabeza.
  function bullMane(mesh,chest,neck,y,age,coat) {
    const {loft,tube,smooth,blend}=mesh;
    const row=(dy,z,w,r)=>[0,y+dy,z,w,r];
    loft('y',[row(-78,103,.1,.1),row(-51,106,38,28),row(-19,101,55,46),
      row(24,99,66,54),row(54,91,63,59),row(85,75,.1,.1)],
      (_,p)=>[chest,neck,smooth(p[1]-y,-23,86)],p=>{
        const local=p[1]-y-abs(p[0])*.79;
        return blend(ink,coat,smooth(local,-29,26));
      },0,38,5);
    if(!age) return;
    for(const d of [-1,1,0]) {
      const row=(x,dy,z,w,r)=>[d*x,y+dy-abs(d)*25,z,w,r];
      const rise=age*45;
      tube([row(39,81,81,26,21),row(42,98+rise*.43,56,36,37),
        row(43,115+rise*.54,16,33,32),row(47,113+rise*.57,-21,23,20),
        row(51,86+rise*.69,-59-age*22,.16,.16)],[1,0,0],chest,(_,u,a)=>{
          const amber=blend([103,56,40],[173,90,42],smooth(u,.38,.86));
          const edge=smooth(cos(a*2*PI),.35,.93)*smooth(u,.32,.71);
          return blend(ink,amber,.12+.5*edge+.09*sin(a*12*PI));
        },0,22,5);
    }
  }

  function bullTail(mesh,hip,y,coat,age) {
    const {tube,bone,smooth,blend}=mesh;
    const tail=bone('cola',hip,[0,y+23,-159]);
    const tip=bone('punta',tail,[0,y-57,-202]);
    tube([[0,y+21,-143,13,16],[0,y+18,-177,11,12],[0,y-14,-196,8,8],
      [0,y-52,-201,7,7],[0,y-86,-206,9,9],[0,y-102,-211,6,6]],
      [1,0,0],t=>[tail,tip,smooth(t,2,4)],coat,0,16,5);
    tube([[0,y-77,-205,6,6],[0,y-90,-208,14,15],[0,y-111,-217,21,19],
      [0,y-127,-233,13,13],[0,y-128,-249,.2,.2]],
      [1,0,0],tip,(_,u,a)=>{
        const glow=blend([156,73,43],[224,139,61],smooth(u,.56,.94));
        return blend(ink,glow,smooth(u+.17*sin(a*2*PI),.78-.24*age,.932-.24*age));
      },0,20,5);
    return (s,swing)=>{
      // Al descender la grupa, la punta se abre de lado y el suelo frena
      // su oscilación. La articulación superior sigue a la pelvis.
      const down=s.hipFold, free=.034+.966*(1-down)**2;
      tail.rotate(.064+.06*sin(s.t*2)*free-.163*down,-.51*down,
        down*(.611-age*.057+.72*(1-down))+swing*free);
      tip.rotate(.14*sin(s.t*3)*free,0,down*.55+.29*sin(s.t*3-.73)*free);
    };
  }

  function lynxTail(mesh,hip,y,coat,age) {
    const {tube,bone,smooth,blend}=mesh;
    const tail=bone('cola',hip,[0,y+29,-178]);
    const tip=bone('punta',tail,[0,y+51,-231]);
    const attach=t=>[tail,tip,smooth(t,1.51,4.35)];
    tube([[0,y+16,-158,14,14],[0,y+25,-190,21,21],[0,y+34,-215,26,26],
      [0,y+47,-238,30,30],[0,y+69,-255,28,26],[0,y+88,-262,22,19],
      [0,y+101,-265,12,10],[0,y+113,-271,.12,.12]],
      [1,0,0],attach,(_,u,a)=>{
        const underside=smooth(cos(a*2*PI),.08,-.78);
        const v=u+.044*sin(a*12*PI)+.019*sin(a*22*PI)-.12*underside;
        const pale=blend(coat,pearl,underside*smooth(u,.094,.391));
        return blend(pale,seal,smooth(v,.44,.495));
      },0,28,5);
    for(const d of sides) {
      tube([[d*9,y+51,-244,8,7],[d*18,y+68,-251,11,8],[d*22,y+84,-259,7,5],
        [d*26,y+93+age*5+d*3,-267,.1,.1]],[1,0,0],tip,seal,0,12,4);
    }
    return (s,swing)=>{
      const sit=s.sit*(1-s.hipFold), down=s.hipFold, free=1-.93*down;
      const flick=(.5+.5*cos(s.t*1.04))**5;
      tail.rotate(.07+.21*swing-1.56*down-1.31*sit+.11*s.greet+.23*s.pet+.16*s.stalk,
        swing+.79*down+.68*sit*s.dir-.26*s.weight*cos(s.phase*PI*2-.55),0);
      tip.rotate((.144*sin(s.t*2.88-.62)+(.19*flick+.13*s.stalk)*sin(s.t*7.1)+.27*s.pet)*free,
        .8*swing+.6*down+.17*flick*sin(s.t*5-.58),0);
    };
  }

  // El lomo, la grupa y las cuatro extremidades forman una misma piel.
  // Se abren dos huecos en cada flanco del tronco para continuar sus
  // anillos hasta los dedos sin añadir volúmenes superpuestos.
  function lynxBody(mesh,hip,spine,chest,y,coat,limbs) {
    const {smooth,blend}=mesh;
    const points=[], faces=[];
    const vertex=(x,h,z,j=0)=>points.push([x,h,z,j])-1;
    // Profundidad, altura dorsal y ventral sobre la pelvis, semiancho.
    const sections=[
      [-205,27,-3,19],[-195,54,-27,44],
      [-182,69,-37,58],[-155,81,-45,72],[-124,84,-48,77],
      [-94,78,-42,70],[-62,66,-34,55],[-33,62,-37,51],
      [-7,65,-48,55],[19,74,-58,61],
      [44,85,-65,69],[72,93,-65,73],[102,97,-56,66],
      [128,89,-35,48],[140,66,-3,26]
    ];
    const angles=[0,.107,.211,.32,.418,.543,.675,.813,.917,.964,1];
    const openings=[2,9];
    const half=sides.map(d=>sections.map(([z,hi,lo,w],i)=>angles.map((a,k)=>{
      if(k>4 && k<8 && openings.some(start=>i>start && i<start+4)) return null;
      if(d>0 && (k===0 || k===10)) return null;
      return vertex(d*w*sin(a*PI),y+.5*(hi+lo+(hi-lo)*cos(a*PI)),z);
    })));
    const outline=i=>[...half[0][i]].reverse().concat(half[1][i].slice(1,-1));
    faces.push(outline(0),outline(sections.length-1).reverse());
    sides.forEach((d,side)=>{
      const at=(i,k)=>half[side][i][k]??half[0][i][k];
      const face=ids=>faces.push(d<0?ids.reverse():ids);
      for(let i=0;i<sections.length-1;i++) for(let k=0;k<10;k++) {
        if(k>=4 && k<8 && openings.some(start=>i>=start && i<start+4)) continue;
        face([at(i,k),at(i+1,k),at(i+1,k+1),at(i,k+1)]);
      }
      openings.forEach((start,fore)=>{
        const {a,b,c,p}=limbs[side*2+fore];
        let previous=[];
        for(let i=0;i<4;i++) previous.push(at(start+i,4));
        for(let k=4;k<8;k++) previous.push(at(start+4,k));
        for(let i=4;i>0;i--) previous.push(at(start+i,8));
        for(let k=8;k>4;k--) previous.push(at(start,k));
        // Las secciones oblicuas envuelven el muslo y la escápula.
        // Las inferiores se estrechan antes de ensancharse en la mano.
        const ring=(j,h,z,width,depth,slant=0)=>{
          const next=previous.map((_,i)=>{
            const theta=(i-2)*PI/8, across=cos(theta);
            return vertex(a[0]+d*width*across,h+slant*across,z+depth*sin(theta),j);
          });
          previous.forEach((u,i)=>face([u,previous[(i+1)%16],next[(i+1)%16],next[i]]));
          previous=next;
        };
        ring(1,y-(fore?32:24),a[2],fore?37:42,fore?52:60,fore?42:36);
        ring(2,y*.704,a[2]+(fore?-5:12),fore?34:39,fore?43:48,y*(fore?.161:.101));
        ring(3,y*.611,b[2],fore?27:32,fore?34:37,y*(fore?.106:.084));
        ring(4,y*.448,(b[2]+c[2])*.5,fore?25:26,fore?27:29);
        ring(5,c[1],c[2],24,24);
        ring(6,42,p[2]-4,24,26);
        ring(7,32,p[2]+5,32,36);
        ring(8,22,p[2]+11,38,43);
        ring(9,11,p[2]+12,40,44);
        ring(10,3,p[2]+11,35,40);
        ring(11,0,p[2]+9,26,32);
        ring(12,0,p[2]+9,12,16);
        face(previous);
      });
    });
    function weights([x,h,z,j]) {
      const t=smooth(z,-79,38);
      if(j<.01) return t<.5 ? [hip,spine,t*2] : [spine,chest,t*2-1];
      const {links}=limbs[(x>0?2:0)+(z>0?1:0)];
      const axis=z>0?chest:hip;
      if(j<1) return [axis,links[0],smooth(j,0,1)];
      if(j<2.8) return [links[0],links[1],smooth(j,1,2.8)];
      if(j<4) return [links[1],links[2],smooth(j,2.8,4)];
      if(j<6) return [links[2],links[3],smooth(j,4,6)];
      return [links[3],links[4],smooth(j,6,7.63)];
    }
    function color([x,h,z,j]) {
      const back=blend(coat,[180,84,38],smooth(h-y,28,92)*.75);
      const belly=smooth(h-y,-12,-50)*smooth(abs(x),62,24)*(1-smooth(j,0,1.9));
      const bib=smooth(z,72,126)*smooth(abs(x),63,27);
      return blend(back,pearl,Math.max(bib,belly));
    }
    mesh.subdivision(points,faces,weights,color,1,p=>{
      if(p[3]<6) return;
      const front=p[2]>0, u=abs(p[0])-(front?45:50);
      const toe=p[2]-(front?84:-124);
      const groove=smooth(toe,14,39)*smooth(p[1],36,18)*smooth(abs(abs(u)-12-.071*(toe-30)),9,1);
      p[2]-=groove*5;
      p[1]-=groove*2.6*smooth(p[1],5,19);
    });
  }

  function leg(mesh,root,front,d,bull,belt,coat,limbs) {
    const {loft,bone,mix,smooth,tube}=mesh;
    const name=(front?'delantera ':'trasera ')+d;
    const x=d*(front?45:50), z=front?72:bull?-92:-124;
    const a=[x,belt,z], b=[x,belt*.63,z+(front?-8:bull?11:27)];
    const c=[x,belt*.31,front?78:bull?-110:-140], p=[x,20,front?84:bull?-101:-124];
    const socket=bone('apoyo '+name,root,a);
    const upper=bone('brazo '+name,socket,a);
    const lower=bone('caña '+name,upper,b);
    const ankle=bone('metápodo '+name,lower,c);
    const foot=bone('pie '+name,ankle,p);
    const claws=front && !bull ? bone('uñas '+name,foot,[x,14,p[2]+28]) : null;
    if(claws) for(const n of [-1,0,1]) {
      const row=(dy,dz,r)=>[x+n*14,dy,p[2]+dz-n*n*5,r,r];
      tube([row(14,32,3),row(15,43,4),row(13,54,3),row(6,60,.1)],
        [1,0,0],claws,cream,7,10,3);
    }
    if(limbs) limbs.push({a,b,c,p,links:[socket,upper,lower,ankle,foot]});
    else {
      const r=front?58:49, w=23;
      const links=[upper,lower,ankle,foot];
      const rows=[
        [x*.85,belt+67,z,1,1],[x*.89,belt+36,z,r*.81,r*1.04],[x,belt,z,r,r*1.22],
        [x,belt*.81,(z+b[2])*.5,r*.867,r*1.02],[x,b[1],b[2],w+4,w+10],
        [x,belt*.47,(b[2]+c[2])*.5,w+1,w+4],[x,c[1],c[2],w,w+2],
        [x,35,p[2]-1,w+1,w+3],[x,23,p[2]+7,w+7,w+14],
        [x,11,p[2]+10,w+8,w+17],[x,3,p[2]+9,w-1,w+9],
        [x,1,p[2]+8,w*.67,w+1],[x,0,p[2]+8,.01,.01]
      ];
      loft('y',rows,t=>{
        // La parte alta del hombro y del muslo se queda unida al tronco
        // mientras se pliega la extremidad por debajo de la articulación.
        if(t<2.8) return [socket,upper,smooth(t,.69,2.8)];
        const k=t<5?0:t<7?1:2;
        return [links[k],links[k+1],smooth(t,[2.8,5,7][k],[5,7,8][k])];
      },coat,9,40,4,pos=>{
        const dx=abs(pos[0]-x), dz=pos[2]-p[2];
        const groove=smooth(dz,20,41)*smooth(pos[1],28,15)*smooth(dx,6,1);
        return [pos[0],pos[1],pos[2]-groove*8];
      });
    }
    return (s,f,height,sway)=>{
      const gather=s.sit*(1-s.hipFold);
      const fold=front?s.chestFold:Math.max(s.hipFold,s.sit);
      const side=sin(s.yaw), forward=cos(s.yaw);
      const screenX=f.lateral;
      const target=[x+IB.clamp(screenX*forward-f.depth*side-x,-15,15),
        20+f.lift+s.jump*(front?40:30),screenX*side+f.depth*forward];
      const reach=bull?0:s.weight*24;
      target[2]=IB.clamp(target[2],p[2]-49-reach,p[2]+54+reach+fold*(front||bull?34:62))
        +f.gesture*(bull?23:34)+f.greet*69;
      target[0]-=f.gesture*d*(bull?0:13);
      target[2]=mix(target[2],front?54:bull?-102:-118,s.jump);
      // El zarpazo nace en la escápula, con el codo por detrás de la mano.
      // Al cargar, el toro da un paso y el par posterior impulsa el cuerpo.
      const lead=d===-s.dir;
      const swipe=!bull && s.special && front && lead ? s.drive : 0;
      const stride=bull ? (front?d:-d)*s.drive : 0;
      target[2]=mix(target[2],234,swipe)+(front?1:-1)*stride*41;
      target[1]+=swipe*111+Math.max(0,-stride)*25;
      target[0]+=d*swipe*11;
      const shift=(target[2]-p[2])*(1-fold)*.34+gather*(front?-12:44);
      socket.rotate(0,0,0,[sway,height-belt,shift]);
      const start=socket.at();
      const joint=[target[0],target[1]+mix(c[1]-20,8,fold),
        target[2]-mix(front?6:bull?9:18,front?49:42,fold)];
      joint[1]=mix(joint[1],target[1]+6,swipe)-2*f.greet;
      joint[2]+=5*f.greet-36*swipe;
      const knee=v.lerp([],start,joint,.52);
      const flex=IB.clamp((belt-start[1]+target[1]-20)/(belt-48),0,1);
      knee[2]+=(front?-1:1)*mix(front?10:bull?21:34,front?29:39,flex)*(1-.68*swipe);
      knee[2]-=25*f.greet;
      knee[1]=Math.max(33,knee[1]-fold*18-swipe*21-f.greet*17);
      upper.aim(b,knee);
      lower.aim(c,joint);
      ankle.aim(p,target);
      // El pie mantiene su orientación respecto del suelo.
      m.fromYRotation(foot.skin,-d*.925*f.greet);
      m.rotateX(foot.skin,foot.skin,(f.curl||0)*.62+.11*f.greet+s.jump*.47+.17*swipe+.32*Math.max(0,-stride));
      if(f.greet) m.rotateZ(foot.skin,foot.skin,d*.38*f.greet);
      m.translate(foot.skin,foot.skin,v.negate([],p));
      for(let i=0;i<3;i++) foot.skin[12+i]+=target[i];
      claws?.rotate(0,0,0,[0,0,0],[1,1,.1+.9*swipe]);
      f.anchor=target;
      if(s.environment) f.pad=foot.at([x,0,p[2]+9]);
      if(s.special && front && lead && !bull) s.attackPoint=foot.at([x,21,p[2]+38]);
    };
  }

  IB.mammal3D=(bull,stage)=>{
    const mesh=IB.animalMesh(),{loft,bone,mix,smooth,blend}=mesh;
    const age={cria:0,joven:.55,adulto:1}[stage];
    const coat=bull?blend([149,79,49],[69,58,63],age):blend([233,158,84],[212,131,63],age);
    const y=bull?166+age*35:170+age*29;
    const h=y+(bull?69-age*12:120+age*4), z=bull?115+age*7:115+age*10;
    const root=bone('raíz',null,[0,0,0]);
    const hip=bone('pelvis',root,[0,y,bull?-91:-124]);
    const spine=bull?null:bone('lomo',root,[0,y,-28]);
    const chest=bone('tórax',root,[0,y,65]);
    const neck=bone('cuello',chest,[0,y+23,77]);
    const head=bone('cráneo',neck,[0,h,z]);
    if(bull) {
      const torso=[
        [-189,1,1,1],[-181,1,47,51],[-146,1,79,79],[-95,2,86,87],[-44,0,85,83],
        [1,7,100,98+age*10],[47,23,105,106+age*21],[85,21,98,93+age*17],[124,19,71,79],[154,22,1,1]
      ];
      loft('z',torso.map(([b,dy,w,r])=>[0,y+dy,b,w,r]),(_,p)=>[hip,chest,smooth(p[2],-94,67)],
        p=>{
          const back=blend(coat,[81,48,41],smooth(p[1]-y,25,95)*.87);
          const bib=smooth(p[2],64,112)*smooth(abs(p[0]),65,24);
          return blend(back,blend(coat,[235,152,91],.5),Math.max(bib,smooth(p[1]-y,-23,-67)));
        },6,48,5);
    }
    loft('y',[[0,y-33,68,16,19],[0,y+9,76,60,65],[0,y+39,79,64,69],
      [0,h-24,z-9,62,69],[0,h+17,z,42,36],[0,h+39,z,1,1]],
      t=>[chest,neck,smooth(t,.72,3.8)],
      p=>blend(coat,bull?blend(coat,[235,152,91],.5):cream,smooth(p[2],80,133)),0,36,5);
    if(bull) bullMane(mesh,chest,neck,y,age,coat);
    const mantle=bull?null:lynxRuff(mesh,chest,neck,y,age,coat);
    const animateFace=(bull?bullHead:lynx)(mesh,head,age,coat);
    const limbs=bull?null:[];
    const legs=sides.flatMap(d=>[false,true].map(front=>leg(mesh,root,front,d,bull,y,coat,limbs)));
    if(limbs) lynxBody(mesh,hip,spine,chest,y,coat,limbs);
    const animateTail=(bull?bullTail:lynxTail)(mesh,hip,y,coat,age);
    return mesh.finish(s=>{
      const phase=s.phase*PI*2, energy=1-s.tuck*.93;
      const sway=(bull?sin(phase)*s.weight*5:0)+2.3*energy*sin(1.7*s.t)+4*s.lean*s.pet+
        14*s.dodge+(6*s.paw-4*s.greet)*s.dir;
      const bob=cos(2*phase)*s.weight*(bull?4:6);
      const crouch=s.compression*23+s.pet*9+s.concern*8-6*s.prick;
      const sit=s.sit*(1-s.hipFold);
      // Ante una caricia arquea el lomo. Para acechar o saltar, carga
      // las patas de atrás y baja el pecho antes de despegar.
      const arching=bull?0:(1-Math.max(s.sit,s.hipFold))*s.pet;
      const coil=s.stalk+(!bull && s.playTime<1.3?s.compression*.61:0);
      const high=mix(y+bob-crouch+7*s.stretch+14*arching+6*coil,
        (bull?93+age*6:82)+s.breath,Math.max(s.hipFold,s.sit));
      const poised=s.ready*(bull?10:17)+(bull?26:9)*s.drive+10*s.guard;
      const low=mix(y+sit*12-bob*.6-crouch-40*s.investigate-(bull?17:39)*s.stretch-poised-36*coil,
        (bull?100+age*8:80+age*5)+s.breath*2,s.chestFold);
      const pelvis=sway+6*s.hindLoad-8*s.turn;
      const shoulder=sway+7*s.foreLoad+6*s.turn;
      const twist=s.shoulders+.134*s.turn;
      hip.rotate(-.16*sit,s.hips-.157*s.turn,-.071*s.hindLoad,[pelvis,high-y,sit*(bull?47:72)]);
      if(spine) {
        const arch=4.2*s.weight*sin(phase*2-.55)+s.breath*2+8*s.compression+7*s.stretch+18*arching;
        const bend=-Math.atan2(low-high,189-94*sit)*.68;
        spine.rotate(bend,.43*(s.hips+s.shoulders),-.029*(s.hindLoad+s.foreLoad),
          [sway-8*s.turn-4.9*s.weight*sin(phase-.71),(high+low)*.5-y+arch,sit*19],
          [1+.024*s.breath,1+.019*s.breath,1]);
      }
      chest.rotate(-.11*sit,twist,-sway*.004-.062*s.foreLoad,
        [shoulder,low-y,-22*sit],[1+s.breath*.023,1+s.breath*.018,1]);
      const tilt=mix((bull?.24:.08)*s.strike+(bull?.61:.84)*s.investigate+s.pitch*.1-
        .15*s.pet+.23*s.stretch+.101*s.ready-.16*s.hit+(bull?0:.316*s.weight+.39*coil),bull?.76:1.168,s.tuck);
      // Al bajar las astas, el toro alinea la cabeza con el tórax.
      const turn=bull?.936-.48*s.investigate-.26*s.strike:1.12;
      const look=mix(IB.clamp(s.head-s.yaw-twist,-turn,turn),-.27*s.dir,bull?0:s.paw);
      const reach=(bull?-28:-5)*s.investigate-12*s.windup-11*s.hit+(bull?1:16)*s.drive;
      neck.rotate(tilt,look*.25,s.shake*(bull?.067:.14),[0,0,reach]);
      const blow=bull ? .37*s.strike+.192*s.windup : (s.special?-.066:.148)*s.strike;
      const pitch=mix(blow+.059*s.ready+s.guard*.218+.591*s.investigate+.217*s.pitch-.141*s.pet-
        .094*s.prick+.046*s.sniff+.085*s.chew*sin(s.actionTime*19)+.034*s.weight*sin(2*phase)
        +.099*s.concern-.064-.14*s.hit,.055,s.tuck);
      const roll=.066*s.listen+s.tilt+(.076*s.paw-.19*s.greet)*s.dir+s.pet*(.104-.122*s.lean)+
        .023*sin(s.t*1.98)*energy+.122*s.dodge+.086*s.hit;
      // Deshacer la inclinación cervical antes de orientar la mirada.
      const gaze=q.setAxisAngle(q.create(),[1,0,0],-tilt);
      q.rotateY(gaze,gaze,look*.75+s.shake*(bull?.102:.18)+.119*s.strike);
      q.rotateX(gaze,gaze,pitch);
      q.rotateZ(gaze,gaze,roll);
      head.pose(gaze);
      s.face=head.at();
      if(s.special && bull) s.attackPoint=hip.at([0,y-19,-119]);
      animateFace(s);
      mantle?.(s);
      legs.forEach((animate,i)=>animate(s,s.feet[i],i%2?low:high,i%2?shoulder:pelvis));
      const swing=(.284*sin(s.t*2.27)+.117*sin(s.t*4.86)+s.pet*.304*sin(s.t*7)+s.hipFold*.07+
        (bull?.12:-.33)*s.drive)*energy;
      animateTail(s,swing);
    });
  };
})();
