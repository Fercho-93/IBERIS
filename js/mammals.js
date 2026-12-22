(function () {
  const {vec3:v,mat4:m,quat:q}=glMatrix;
  const {sin,cos,abs,PI}=Math;
  const sides=[-1,1];
  const cream=[255,238,197], ink=[63,50,53], jade=[89,177,142];

  function lynx(mesh,head,age,coat) {
    const {loft,bone,portrait,blend,smooth,mound,tube}=mesh;
    const [,y,z]=head.pivot;
    const scale=.81-.091*age;
    const pos=(a,b,c)=>[scale*a,y+scale*b,z+scale*c];
    const ruff=bone('patillas',head,pos(0,-29,-5));
    const skin=(_,p)=>[head,ruff,smooth(abs(p[0])/scale,81,134)*smooth(p[1]-y,0,-36)];
    // Puente nasal largo, hocico proyectado y arcos orbitales en el cráneo.
    portrait(skin,head.pivot,[114*scale,100*scale,103*scale],11,[
      [-1,0,0,.393],[-.96,.307,.324,.337],[-.875,.485,.559,.247],
      [-.754,.618,.769,.183],[-.646,.748,.852,.118],[-.51,.849,.881,.067],
      [-.41,.917,.927,.032],[-.31,.982,.959,.019],[-.2,1.005,.982],[-.1,1.005,1],
      [.12,.982,.989],[.31,.947,.938],[.52,.864,.819],[.73,.731,.651],[.874,.557,.485],
      [.969,.316,.25],[1,0,0]
    ],(x,h)=>.326*mound(x,h+.476,.318,.305)+.105*mound(x-.159,h+.524,.173,.178)
      +.117*mound(x,h+.329,.126,.118)+.092*mound(x,h+.139,.143,.286)
      -.121*mound(x-.433,h-.06,.24,.231)+.116*mound(x-.426,h-.054,.166,.151)
      +.057*mound(x-.526,h-.31,.27,.15)+.045*mound(x-.68,h+.31,.22,.21),
    (x,h,b)=>{
      // Tres mechones desde el pómulo. Se pliegan al girar y al dormir.
      const side=abs(x)/(Math.hypot(x,b)||1);
      const tufts=.086*mound(h+.16,0,.105,1)+.215*mound(h+.412,0,.154,1)+.329*mound(h+.677,0,.143,1);
      const reach=side**4*tufts*(.94+age*.35);
      return [x+Math.sign(x)*reach,h-reach*(1.27+age*.34),b-reach*.44];
    });
    // Las vibrisas nacen en el hocico. Al olfatear se abren en abanico
    // mientras la barba sigue la oscilación de la cabeza con un leve retraso.
    const whiskers=sides.map(d=>{
      const cheek=bone('bigotes '+d,head,pos(d*31,-46,117));
      const row=(x,h,b,r)=>pos(x*d,h,b).concat(r*scale,r*scale);
      for(let i=0;i<3;i++) {
        const root=-42-i*5, drop=6-i*13;
        tube([row(25,root,103,1.66),row(49,root+drop*.28,128,1.57),
          row(84,root+drop*.77,133-i*4,1.24),row(131+age*16-i*6,root+drop-7-i*4,115-i*7,.16)],
          [0,1,0],cheek,(_,u)=>blend([115,77,51],[255,242,195],smooth(u,.31,.89)),10,7,3);
      }
      // Pliegues inferiores de la gola. La raíz se pierde bajo el pómulo.
      for(let i=0;i<3;i++) {
        const tuft=(x,h,b,w,r)=>pos(d*x,h-i*5,b-i*19).concat(w*scale,r*scale);
        const reach=age*19+i*13;
        tube([tuft(56,-18,42,19,17),tuft(78,-46,51,27,19),
          tuft(88+reach*.52,-66,46,22,12),tuft(90+reach*.71,-81,35,13,9),
          tuft(86+reach*.89,-91-age*15,23,.2,.2)],[0,0,1],ruff,
          (_,u,a)=>blend(cream,[230,178,109],.31*smooth(u,.32,.88)+.18*cos(a*PI*2)),0,15,4);
      }
      return s=>cheek.rotate(.04*sin(2.4*s.t)+.122*s.chew,d*(.06*s.pet-.25*s.investigate+.29*s.tuck),
        d*(.032*sin(s.t*3.1)+.07*s.chew-.21*s.tuck));
    });
    const ears=sides.map(d=>{
      const ear=bone('oreja '+d,head,pos(d*69,54,-8));
      const brush=bone('pincel '+d,ear,pos(d*104,137,-26));
      function section(rows) {
        return rows.map(([x,h,b,w,r])=>pos(d*x,h,b).concat(w*scale,r*scale));
      }
      // Pabellón inclinado con un borde redondeado y el interior cóncavo.
      loft('y',section([[61,29,1,25,24],[69,59,-1,48,33],[84,89,-8,42,29],
        [97,118,-19,27,17],[103,136,-26,13,9],[105,143,-27,1,1]]),
        ear,(_,u,a)=>{
          const opening=sin(a*2*PI);
          const edge=blend(coat,ink,smooth(u,.12,.43));
          const lining=blend([251,207,147],[182,85,62],smooth(u,.31,.674));
          const pad=blend(cream,lining,smooth(opening,.66,.778));
          const face=blend(edge,pad,smooth(opening,.5,.61)*smooth(u,.806,.667));
          return blend(face,cream,smooth(opening,-.753,-.951)*smooth(u,.23,.336)*smooth(u,.572,.456));
        },0,42,6,p=>{
          const x=p[0]/scale*d, h=(p[1]-y)/scale;
          const ridge=x-(52+.37*h);
          return [p[0],p[1],p[2]-scale*(ridge*.223+17*mound(ridge,h-83,21,36)*smooth(p[2]-z,-2,7))];
        });
      const length=age*38-14;
      const bristle=t=>[ear,brush,smooth(t,.55,2)];
      loft('y',section([[99,119,-22,11,7],[104,137,-26,12,9],[111,161+length*.29,-32,8,7],
        [112,186+length*.58,-43,4,4],[107,211+length,-62,0,0]]),bristle,
        (_,u,a)=>blend(ink,jade,smooth(u,.27,.42)*smooth(u,.85,.6)*smooth(sin(a*2*PI),.67,.96)),0,20,6);
      loft('y',section([[105,131,-28,8,6],[118,147+length*.28,-32,6,5],
        [127+age*7,181+length*.66,-50,0,0]]),bristle,ink,0,12,4);
      if(age) loft('y',section([[100,140,-27,8,6],[96,163,-36,6,5],
        [101,191+length*.42,-49,0,0]]),brush,ink,0,12,4);
      return s=>{
        const flick=s.listen*(d<0?.29:.12)+s.shake*.14;
        const fold=s.tuck*.38+s.pet*.37+s.concern*.184+.26*s.strike;
        ear.rotate(-fold*.42+s.stretch*.14+s.weight*.055*sin(s.phase*PI*2+d),d*(.09+flick),-d*(fold+flick));
        brush.rotate(.071*sin(s.t*3.1+d)+.18*s.jump,0,d*flick*.9);
      };
    });
    return s=>{
      ears.forEach(fn=>fn(s));
      whiskers.forEach(fn=>fn(s));
      ruff.rotate(.06*s.shake+.046*s.weight*cos(s.phase*PI*2)+.018*sin(s.t*3.1),0,-.045*s.pet);
    };
  }

  // Gola bajo la mandíbula. El mechón central queda por delante del peto
  // y los laterales siguen el hombro cuando se estira la columna.
  function lynxRuff(mesh,chest,neck,y,age) {
    const {loft,tube,smooth,blend}=mesh;
    const mantle=[];
    const attach=(_,p)=>[chest,neck,smooth(p[1]-y,0,92)];
    const row=(dy,z,w,r)=>[0,y+dy,z,w,r];
    loft('y',[row(-55-9*age,119,.24,.24),row(-26,124,34,21),row(3,126,56,28),
      row(38,109,66,50),row(81,103,59,42),row(111,107,1,1)],attach,cream,3,44,5);
    for(const d of sides) {
      const row=(x,dy,z,w,r)=>[d*x,y+dy,z,w,r];
      tube([row(22,59,94,17,17),row(41,36,102,31,23),row(40,8,105,19,15),
        row(29,-21,115,.2,.2)],[0,0,1],attach,cream,3,20,5);
      if(!age) continue;
      // Mechones aplanados que nacen dentro del hombro. Las puntas se
      // abren hacia los flancos para conservar la silueta vista de espaldas.
      const crest=mesh.bone('melena '+d,chest,[d*43,y+52,65]);
      mantle.push({crest,d});
      function plume(lower) {
        const short=1-age;
        const rows=lower ? [
          row(46,27,84,5,8),row(62,31,64,26,22),row(71,37,32,28,21),
          row(78,36,0,20,14),row(85,26,-32,10,7),row(98,17,-56,.1,.1)
        ] : [
          row(24,44,86,6,9),row(38,68,64,31,25),row(46,82,35,30,24),
          row(56,83,-1+16*short,21,14),row(70,74,-23+26*short,11,7),
          row(92-10*short,57-11*short,-46+32*short,.1,.1)
        ];
        tube(rows,[1,0,0],u=>[chest,crest,smooth(u,0,2.4)],(_,u,a)=>{
          const arc=cos(a*PI*2)-.08+.39*u;
          const vein=smooth(sin(a*PI*2)*d,.3,.78)*smooth(abs(arc),.41,.2);
          const base=blend([189,103,44],[117,65,41],smooth(u,.12,.43));
          const blade=blend(base,jade,vein*smooth(u,.12,.37)*.68);
          return blend(blade,ink,smooth(u+.04*sin(a*12*PI),.45,.88));
        },0,22,4);
      }
      plume(false);
      if(age===1) plume(true);
    }
    return s=>{
      const step=.064*s.weight*sin(s.phase*PI*2);
      for(const {crest,d} of mantle) {
        const lift=.034*s.breath+d*step+.122*s.jump+.091*s.prick-.19*s.tuck;
        crest.rotate(lift,.08*d*s.tuck,d*(.07*s.shake+.046*s.stretch));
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
    const tail=bone('cola',hip,[0,y+23,-159]);
    const tip=bone('punta',tail,[0,y+35,-214]);
    tube([[0,y+18,-146,16,15],[0,y+25,-178,21,21],[0,y+33,-208,27,25],
      [0,y+47,-226,25,24],[0,y+63,-235,18,16],[0,y+75,-237,.2,.2]],
      [1,0,0],t=>[tail,tip,smooth(t,1,3)],(_,u,a)=>{
        const v=u+.033*sin(a*8*PI);
        const pale=blend(coat,cream,smooth(v,.24,.42));
        return blend(pale,ink,smooth(v,.39,.468));
      },0,24,5);
    return (s,swing)=>{
      const sit=s.sit*(1-s.hipFold);
      tail.rotate(.25*swing-1.56*s.hipFold-.97*sit,swing+.65*s.hipFold+.55*sit*s.dir,0);
      tip.rotate(.37*sin(s.t*4)*(1-s.hipFold*.93),swing*.9+.55*s.hipFold,0);
    };
  }

  function leg(mesh,root,front,d,bull,belt,coat) {
    const {loft,bone,mix,smooth,tube}=mesh;
    const name=(front?'delantera ':'trasera ')+d;
    const x=d*(front?45:50), z=front?72:-92;
    const a=[x,belt,z], b=[x,belt*.63,z+(front?-8:11)];
    const c=[x,belt*.31,front?78:-110], p=[x,20,front?84:-101];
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
    const r=bull?(front?58:49):(front?36:42), w=bull?23:20;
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
    },coat,bull?9:2,40,4,pos=>{
      const dx=abs(pos[0]-x), dz=pos[2]-p[2];
      const groove=smooth(dz,20,41)*smooth(pos[1],28,15)*smooth(bull?dx:abs(dx-10),6,1);
      return [pos[0],pos[1],pos[2]-groove*(bull?8:5.7)];
    });
    return (s,f,height,sway)=>{
      const gather=s.sit*(1-s.hipFold);
      const fold=front?s.chestFold:Math.max(s.hipFold,s.sit);
      const side=sin(s.yaw), forward=cos(s.yaw);
      const screenX=f.lateral;
      const target=[x+IB.clamp(screenX*forward-f.depth*side-x,-15,15),
        20+f.lift+s.jump*(front?40:30),screenX*side+f.depth*forward];
      target[2]=IB.clamp(target[2],p[2]-49,p[2]+54+fold*34)+f.gesture*(bull?23:34);
      target[0]-=f.gesture*d*(bull?0:13);
      target[2]=mix(target[2],front?54:-102,s.jump);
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
        target[2]-mix(front?6:9,front?49:42,fold)];
      joint[1]=mix(joint[1],target[1]+6,swipe);
      joint[2]-=36*swipe;
      const knee=v.lerp([],start,joint,.52);
      const flex=IB.clamp((belt-start[1]+target[1]-20)/(belt-48),0,1);
      knee[2]+=(front?-1:1)*mix(front?10:21,front?29:39,flex)*(1-.68*swipe);
      knee[1]=Math.max(33,knee[1]-fold*18-swipe*21);
      upper.aim(b,knee);
      lower.aim(c,joint);
      ankle.aim(p,target);
      // El pie mantiene su orientación respecto del suelo.
      m.fromXRotation(foot.skin,(f.curl||0)*.62+s.jump*.47+.17*swipe+.32*Math.max(0,-stride));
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
    const coat=bull?blend([149,79,49],[69,58,63],age):blend([237,169,85],[215,134,57],age);
    const y=bull?166+age*35:169+age*35;
    const h=y+(bull?69-age*12:97), z=bull?115+age*7:113+age*14;
    const root=bone('raíz',null,[0,0,0]);
    const hip=bone('pelvis',root,[0,y,-91]);
    const chest=bone('tórax',root,[0,y,65]);
    const neck=bone('cuello',chest,[0,y+23,77]);
    const head=bone('cráneo',neck,[0,h,z]);
    const torso=bull?[
      [-189,1,1,1],[-181,1,47,51],[-146,1,79,79],[-95,2,86,87],[-44,0,85,83],
      [1,7,100,98+age*10],[47,23,105,106+age*21],[85,21,98,93+age*17],[124,19,71,79],[154,22,1,1]
    ]:[[-182,4,1,1],[-171,3,38,43],[-143,5,62,69],[-96,7,69,72],
      [-53,10,62,61],[1,1,67,71],[51,6,74,85],[91,13,63,82],[121,28,45,64],[138,42,1,1]];
    loft('z',torso.map(([b,dy,w,r])=>[0,y+dy,b,w,r]),(_,p)=>[hip,chest,smooth(p[2],-94,67)],
      p=>{
        const back=blend(coat,bull?[81,48,41]:[172,85,39],smooth(p[1]-y,25,95)*.87);
        const bib=smooth(p[2],64,112)*smooth(abs(p[0]),65,24);
        return blend(back,bull?blend(coat,[235,152,91],.5):cream,Math.max(bib,smooth(p[1]-y,-23,-67)));
      },bull?6:1,48,5);
    loft('y',[[0,y-33,68,16,19],[0,y+9,76,60,65],[0,y+39,79,64,69],
      [0,h-24,z-9,62,69],[0,h+17,z,42,36],[0,h+39,z,1,1]],
      t=>[chest,neck,smooth(t,.72,3.8)],
      p=>blend(coat,bull?blend(coat,[235,152,91],.5):cream,smooth(p[2],80,133)),0,36,5);
    if(bull) bullMane(mesh,chest,neck,y,age,coat);
    const mantle=bull?null:lynxRuff(mesh,chest,neck,y,age);
    const animateFace=(bull?bullHead:lynx)(mesh,head,age,coat);
    const legs=sides.flatMap(d=>[false,true].map(front=>leg(mesh,root,front,d,bull,y,coat)));
    const animateTail=(bull?bullTail:lynxTail)(mesh,hip,y,coat,age);
    return mesh.finish(s=>{
      const phase=s.phase*PI*2, energy=1-s.tuck*.93;
      const sway=sin(phase)*s.weight*5+2.3*energy*sin(1.7*s.t)+4*s.lean*s.pet+
        14*s.dodge+6*s.paw*s.dir;
      const bob=cos(2*phase)*s.weight*(bull?4:6);
      const crouch=s.compression*23+s.pet*9+s.concern*8-6*s.prick;
      const sit=s.sit*(1-s.hipFold);
      const high=mix(y+bob-crouch+7*s.stretch,(bull?93+age*6:82)+s.breath,Math.max(s.hipFold,s.sit));
      const poised=s.ready*(bull?10:17)+(bull?26:9)*s.drive+10*s.guard;
      const low=mix(y+sit*12-bob*.6-crouch-40*s.investigate-(bull?17:39)*s.stretch-poised,
        (bull?100+age*8:74)+s.breath*2,s.chestFold);
      hip.rotate(-.16*sit,0,0,[sway,high-y,sit*47]);
      chest.rotate(-.11*sit,0,-sway*.004,[sway,low-y,-22*sit],[1+s.breath*.023,1+s.breath*.018,1]);
      const tilt=mix((bull?.24:.08)*s.strike+(bull?.61:.84)*s.investigate+s.pitch*.1-
        .15*s.pet+.23*s.stretch+.101*s.ready-.16*s.hit,bull?.76:.925,s.tuck);
      // Al bajar las astas, el toro alinea la cabeza con el tórax.
      const turn=bull?.936-.48*s.investigate-.26*s.strike:1.12;
      const look=mix(IB.clamp(s.head-s.yaw,-turn,turn),-.27*s.dir,bull?0:s.paw);
      const reach=(bull?-28:-5)*s.investigate-12*s.windup-11*s.hit+(bull?1:16)*s.drive;
      neck.rotate(tilt,look*.25,s.shake*(bull?.067:.14),[0,0,reach]);
      const blow=bull ? .37*s.strike+.192*s.windup : (s.special?-.066:.148)*s.strike;
      const pitch=mix(blow+.059*s.ready+s.guard*.218+.591*s.investigate+.217*s.pitch-.141*s.pet-
        .094*s.prick+.046*s.sniff+.085*s.chew*sin(s.actionTime*19)+.034*s.weight*sin(2*phase)
        +.099*s.concern-.064-.14*s.hit,.055,s.tuck);
      const roll=.066*s.listen+s.tilt+.076*s.paw*s.dir+s.pet*(.104-.122*s.lean)+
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
      legs.forEach((animate,i)=>animate(s,s.feet[i],i%2?low:high,sway));
      const swing=(.284*sin(s.t*2.27)+.117*sin(s.t*4.86)+s.pet*.304*sin(s.t*7)+s.hipFold*.07+
        (bull?.12:-.33)*s.drive)*energy;
      animateTail(s,swing);
    });
  };
})();
