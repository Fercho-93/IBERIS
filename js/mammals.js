(function () {
  const {vec3:v,mat4:m,quat:q}=glMatrix;
  const {sin,cos,abs,PI}=Math;
  const sides=[-1,1];
  const cream=[255,238,197], ink=[63,50,53];

  const seal=[51,36,35], sable=[80,46,36], sand=[246,187,115], pearl=[255,240,211];

  function lynx(mesh,head,age,coat) {
    const {loft,bone,portrait,blend,smooth,mound,tube}=mesh;
    const [,y,z]=head.pivot;
    const scale=.62-.098*age;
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
      const reach=age*7-9;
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
      const rise=14*age-14;
      const bristle=(path,shade)=>{
        const rows=path.map(([x,h,b,w,r])=>[x,h+rise*smooth(h,145,206),b,w,r]);
        tube(section(rows),[0,0,1],t=>[ear,brush,smooth(t,.69,2.44)],
          (_,u,a)=>blend([34,26,30],[87,58,51],shade*(.51+.26*cos(a*6*PI)+.17*sin(u*PI))),
          0,16,3);
      };
      bristle([[116,124,-20,8,7],[125,143,-23,10,9],[134,163,-26,13,9],
        [130,188,-28,11,8],[108,205,-34,8,6],[86,212,-48,4,3],[63,209,-76,.12,.12]],.77);
      bristle([[122,134,-27,6,6],[132,150,-30,10,6],[142,168,-36,8,6],
        [143,189,-42,6,5],[128,210,-60,3,3],[110,226,-85,.12,.12]],.55);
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

  function bullHead(mesh,head,age,coat) {
    const {loft,bone,portrait,tube,blend,smooth,mound}=mesh;
    const [,y,z]=head.pivot;
    const size=.734-.102*age;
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


  // Paleta común. El pigmento del metal y el del tejido reciben luces
  // diferentes en wildlife.js, incluso en los modelos del álbum.
  const steel=[38,60,74], edge=[78,109,119], gold=[244,184,86], bronze=[156,82,39];
  const ocean=[24,97,103], night=[16,43,59], ember=[188,52,35], wine=[85,30,40];
  const cloth=2, embroidery=3, brass=7, stone=9;

  // Orientar una pieza rígida en el espacio del modelo y encajar su
  // pivote en el extremo de la cadena sin estirar la pieza con el hueso.
  function anchor(bone,point) {
    const {skin,pivot}=bone;
    m.translate(skin,skin,v.negate([],pivot));
    for(let i=0;i<3;i++) skin[12+i]+=point[i];
  }

  // Dos anillos simétricos nacen de la base de la pelvis. La cuarta
  // coordenada de cada vértice recorre el tronco, muslo, pierna y pie.
  function body(mesh,r,legs) {
    const {blend,smooth}=mesh;
    const {bull,y,coat,hip,spine,chest}=r;
    const points=[], faces=[];
    const vertex=(x,h,z,j)=>points.push([x,h,z,j])-1;
    let rim;
    function connect(next,prev,d=1) {
      next.forEach((v,i)=>{
        const k=(i+1)%next.length;
        const quad=[prev[i],v,next[k],prev[k]];
        faces.push(d<0?quad.reverse():quad);
      });
    }
    const rows=bull ? [
      [157,27,23,17],[136,59,46,12],[117,94,58,5],[88,104,64,5],
      [56,88,58,2],[29,72,48,0],[4,72,47,-2],[-16,78,50,-4]
    ] : [
      [154,21,21,15],[138,36,32,8],[118,64,43,4],[97,71,48,5],
      [68,57,38,3],[35,43,29,0],[10,44,31,-1],[-12,54,36,-4]
    ];
    rows.forEach(([h,w,r,z],i)=>{
      const next=Array.from({length:16},(_,k)=>{
        const theta=k*PI/8;
        return vertex(w*sin(theta),y+h,z+r*cos(theta),i-7);
      });
      if(rim) connect(next,rim);
      else faces.push(next.slice());
      rim=next;
    });
    const center=[-1,0,1].map(n=>vertex(0,y-(bull?45:37),n*(bull?21:15)-4,.61));
    for(const {a,b,c,p,d} of legs) {
      let loop=Array.from({length:9},(_,i)=>rim[(16+d*i)%16]).concat(center);
      function ring(j,x,h,z,w,t,slant=0) {
        const next=loop.map((_,i)=>{
          const u=(i-1)*PI/6;
          return vertex(x+d*w*sin(u),h+slant*sin(u),z+t*cos(u),j);
        });
        connect(next,loop,d);
        loop=next;
      }
      ring(1,a[0]*1.18,y-33,3,bull?42:32,bull?51:39,17);
      ring(2,b[0],y*.68,13,bull?40:32,bull?39:32,6);
      ring(3,b[0],b[1],b[2],bull?32:25,bull?33:27);
      ring(4,c[0],y*.433,1,bull?29:22,bull?31:24);
      ring(5,c[0],c[1],c[2],bull?27:18,bull?28:20);
      ring(6,p[0],39,-3,bull?28:21,bull?29:22);
      ring(7,p[0],30,7,bull?35:29,bull?39:31);
      ring(8,p[0],20,13,bull?41:35,bull?45:41);
      ring(9,p[0],6,13,bull?42:36,bull?46:42);
      ring(10,p[0],0,12,bull?39:33,bull?44:38);
      ring(11,p[0],0,12,bull?27:23,bull?33:29);
      faces.push(d>0?loop.reverse():loop);
    }
    function skin([x,h,z,t]) {
      if(t<0) return t< -2.35 ? [spine,chest,smooth(t,-2.35,-4.75)] :
        [hip,spine,smooth(t,0,-2.35)];
      const {thigh,shin,ankle,foot}=legs[x>0?1:0];
      if(t<1.78) return [hip,thigh,smooth(t,.23,1.78)];
      if(t<4) return [thigh,shin,smooth(t,2.38,3.8)];
      if(t<6) return [shin,ankle,smooth(t,4.35,5.75)];
      return [ankle,foot,smooth(t,6,7.44)];
    }
    function pigment([x,h,z,t]) {
      const stomach=smooth(z,9,36)*smooth(abs(x),bull?67:44,14)*smooth(t,1,-1.7);
      const back=blend(coat,bull?ink:[170,79,38],smooth(z,1,-36)*.65);
      return blend(back,bull?sable:cream,stomach);
    }
    mesh.subdivision(points,faces,skin,pigment,bull?6:1,p=>{
      if(p[3]<6) return;
      const dx=abs(abs(p[0])-(bull?68:55));
      const split=bull?dx:abs(dx-11-.063*(p[2]-32));
      const cut=smooth(p[2],13,39)*smooth(p[1],37,16)*smooth(split,9,1);
      p[2]-=cut*(bull?12:7);
      p[1]-=cut*3*smooth(p[1],4,17);
    });
  }

  // Los pies se resuelven desde el suelo. Las rodillas apuntan hacia
  // fuera y los corvejones quedan detrás, también en la guardia baja.
  function leg(mesh,r,d) {
    const {bone,loft,blend,smooth,mix}=mesh, {bull,y,hip}=r;
    const x=(bull?68:55)*d;
    const a=[x*.59,y,0], b=[x*1.03,y*.604,23], c=[x,56,-14], p=[x,20,0];
    const thigh=bone('muslo '+d,hip,a), shin=bone('pierna '+d,thigh,b);
    const ankle=bone('corvejón '+d,shin,c), foot=bone('pie '+d,ankle,p);
    // La rodillera sigue la articulación sin heredar el estiramiento del
    // muslo. El reborde inferior se apoya sobre la greba al flexionarse.
    const cap=bone('rodillera '+d,shin,b);
    const k=bull?1.23:1;
    const plate=(h,z,w,r)=>[b[0],b[1]+h*k,b[2]+z*k,w*k,r*k];
    loft('y',[plate(-36,4,1,1),plate(-17,11,24,14),plate(-2,10,29,21),
      plate(9,11,30,20),plate(16,10,28,17),plate(16,10,15,7)],cap,
      (_,u,a)=>{
        const edgeLight=.49+.46*cos(a*8*PI);
        const trim=Math.max(smooth(u,.14,.026),smooth(u,.48,.56)*smooth(u,.84,.73));
        return blend(blend(night,edge,edgeLight),blend(bronze,gold,.5+edgeLight*.63),trim);
      },brass,12,3,([x,h,z])=>[x,h+.27*(z-b[2])-.36*abs(x-b[0]),z]);
    const width=bull?32:24;
    const base=h=>mix(-14,23,(h-56)/(b[1]-56));
    // Greba de cuero oscura, con el canto superior en pico.
    const wrap=(h,w)=>[x,h,base(h),width+w,width+w+2];
    loft('y',[wrap(53,-4),wrap(55,2),wrap(61,4),wrap(68,4),wrap(b[1]-14,6),wrap(b[1]-7,6),wrap(b[1]-3,-4)],
      shin,(_,u,a)=>{
        const metal=smooth(u,.46,.54)*smooth(u,.66,.59)+.85*smooth(u,.262,.18);
        const leather=blend(night,steel,.49+.35*cos(a*8*PI));
        return blend(leather,gold,metal);
      },brass,24,3,([x,h,z])=>[x,h+smooth(h,62,b[1]-6)*smooth(z,3,38)*5,z]);
    return {a,b,c,p,d,thigh,shin,ankle,foot,pose(s,f,fold) {
      const side=sin(s.yaw), forward=cos(s.yaw);
      const lateral=f.lateral*forward-f.depth*side;
      const along=f.lateral*side+f.depth*forward;
      const target=[x+IB.clamp(lateral-x,-19,19),20+f.lift+26*s.jump,IB.clamp(along,-89,125)];
      target[2]=mix(target[2],d*23-12,s.jump);
      const start=hip.at(a);
      const hock=[target[0],target[1]+mix(36,bull?22:14,fold),target[2]-mix(14,32,fold)];
      const knee=v.lerp([],start,hock,.53);
      const load=IB.clamp((y-(start[1]-target[1]+20))/y,0,1);
      knee[0]+=d*(9+14*load+19*fold);
      knee[1]+=fold*59+4*s.jump;
      knee[2]+=mix(29,55,load)+6*s.ready;
      thigh.aim(b,knee);
      shin.aim(c,hock);
      ankle.aim(p,target);
      m.fromYRotation(cap.skin,d*(.19+.23*fold));
      m.rotateX(cap.skin,cap.skin,-.18-.48*fold);
      anchor(cap,knee);
      m.fromYRotation(foot.skin,d*(.16+.15*fold));
      m.rotateX(foot.skin,foot.skin,.52*f.curl+.38*s.jump);
      anchor(foot,target);
      f.anchor=target;
      f.pad=foot.at([x,0,12]);
    }};
  }


  // Facetas levantadas sobre el peto, el cinturón y los brazales.
  function jewel(mesh,parent,center,w,h,gem,angle=0) {
    const {loft,blend}=mesh, [x,y,z]=center;
    function facet(depth,scale,shade,id) {
      const row=(v,r)=>[x,y+v*h*scale,z+depth,w*scale*r,w*.43*scale*r];
      loft('y',[row(-1,.03),row(-.11,1),row(.15,.96),row(1,.03)],parent,
        (_,u,a)=>blend(shade,pearl,.39*Number(a>.24&&a<.74)+u*.14),id,6,1,
        ([a,b,c])=>[x+(a-x)*cos(angle)-(b-y)*sin(angle),y+(b-y)*cos(angle)+(a-x)*sin(angle),c]);
    }
    facet(0,1,gold,brass);
    facet(w*.29,.7,gem,stone);
  }

  function arm(mesh,r,d) {
    const {bone,tube,loft,blend,smooth,mix,oval}=mesh;
    const {y,bull,coat,chest,age}=r;
    const covered=bull || d<0;
    const width=bull?41:27;
    const a=[d*(bull?92:62),y+(bull?109:112),1];
    const b=[d*(bull?133:100),y+46,-9];
    const p=[d*(bull?144:111),y+5,bull?57:51];
    const upper=bone('brazo '+d,chest,a), lower=bone('antebrazo '+d,upper,b);
    const hand=bone('mano '+d,lower,p);
    const claw=bull?null:bone('garras '+d,hand,[p[0],p[1]-21,p[2]+37]);
    const axis=[1,0,0];
    const section=(start,end,t,k)=>v.lerp([],start,end,t).concat(width*k,width*k);
    const arm=(t,k)=>section(a,b,t,k), fore=(t,k)=>section(b,p,t,k);
    tube([arm(-.19,.21),arm(.048,covered?.61:1.04),arm(.4,covered?.86:1.15),arm(.73,.97),arm(.94,.83),
      fore(.16,.88),fore(.56,1),fore(.94,.77),fore(1.23,.27)],axis,
      t=>[upper,lower,smooth(t,3.55,5.55)],coat,bull?0:10,28,4);
    // Las dos piezas del brazal se solapan como tejas. Los filos siguen
    // el gesto del antebrazo en lugar de quedar paralelos al suelo.
    for(let i=0;i<2;i++) {
      const row=(t,k)=>fore(.23+i*.374+t,k+(bull?.054:0));
      tube([row(-.23,.71),row(-.124,1.12),row(-.051,1.21),row(.02,1.22),
        row(.278,1.059),row(.351,1.034),row(.378,.74)],axis,lower,
        (_,t,u)=>{
          const stripe=smooth(t,.142,.248)*smooth(t,.46,.356);
          const bevel=blend(night,edge,.38+.309*cos(8*u*PI)+.17*t);
          const trim=blend(bronze,gold,.52-.46*cos(2*u*PI));
          return blend(bevel,trim,Math.max(stripe,smooth(t,.718,.827)));
        },brass,24,3);
    }
    const spur=(z,height)=>{
      const x=p[0]-d*6;
      tube([[x,y+40,z,11,14],[x+d*9,y+52,z-7,12,12],
        [x+d*18,y+57+height*.52,z-20,8,7],[x+d*23,y+59+height,z-31,.14,.14]],
        axis,lower,(_,u)=>blend(bull?bronze:edge,bull?cream:gold,u),brass,12,3);
    };
    if(age || bull) spur(bull?43:32,bull?29:19);
    if(bull && age) spur(65,13);
    const k=bull?1.26:1;
    const local=(x,h,z)=>[p[0]+d*x*k,p[1]+h*k,p[2]+z*k];
    const row=(h,z,w,r)=>local(0,h,z).concat(w*k,r*k);
    const paw=bull?[60,45,46]:[88,52,38];
    loft('y',[row(12,-5,13,16),row(3,3,24,23),row(-12,13,32,28),
      row(-29,17,31,24),row(-39,14,23,16),row(-42,14,1,1)],hand,
      (_,u)=>blend(coat,paw,smooth(u,.03,.64)),0,24,3);
    // Tres nudillos curvos en el lince. El toro conserva en los puños la
    // hendidura de la pezuña, con una protección de bronce sobre el dorso.
    const digits=bull?[-1,1]:[-1,0,1];
    for(const n of digits) {
      const x=n*(bull?15:19), z=34-n*n*4;
      const w=bull?16:11;
      oval(hand,local(x,-23,z),[w*k,18*k,14*k],bull?steel:paw,0,[12,0,-8*n*d],16);
      if(claw) {
        const tip=(h,b,r)=>local(x,h,b).concat(r,r);
        tube([tip(-19,z+4,5),tip(-20,z+12,7),tip(-26,z+23,5),
          tip(-34,z+30,3),tip(-43,z+33,.1)],axis,claw,(_,u)=>blend(sand,pearl,u),brass,12,3);
      } else {
        const pad=(h,r,t)=>local(x,h,z+t).concat(r*1.25,r*.64);
        loft('y',[pad(-39,2,6),pad(-34,12,9),pad(-24,15,12),
          pad(-11,14,9),pad(-6,9,5),pad(-4,1,3)],hand,
          (_,u,a)=>blend(blend(night,edge,.49+.44*cos(8*PI*a)),gold,
            Math.max(smooth(u,.3,.21),smooth(u,.56,.64))),brass,8,2);
      }
    }
    oval(hand,local(-26,-14,16),[13*k,18*k,14*k],paw,0,[23,0,-31*d],16);

    return (s,fold,cycle)=>{
      const lead=d===s.dir;
      const block=.5+.5*d*IB.clamp(sin(s.yaw)/.41,-1,1);
      const slash=!bull && lead && s.special ? s.drive : 0;
      const ready=s.ready, guard=s.guard;
      const greet=block*s.greet;
      const swing=d*s.weight*sin(cycle+.26);
      const relaxed=1-s.weight;
      const high=block*relaxed*(bull?32:59)+ready*(49-30*block);
      const elbow=[b[0]+d*(9*guard+7*high/48),b[1]+s.breath*2+10*guard,
        b[2]+32*block+34*swing+19*guard-16*s.windup];
      const wrist=[p[0]+d*(15-42*block-guard*46),
        p[1]+high+guard*64+62*greet+18*s.jump+7*s.prick+3*s.breath,
        p[2]+49*block+21*ready+48*swing+16*guard+19*greet];
      // Replegar las manos sobre las rodillas y abrir la guardia al jugar.
      const offset=chest.at(a);
      for(let j=0;j<3;j++) {
        elbow[j]+=offset[j]-a[j];
        wrist[j]+=offset[j]-a[j];
      }
      wrist[0]+=d*21*s.jump;
      wrist[1]+=22*Math.max(0,swing)+16*s.pet;
      // El toro adelanta las astas. Recoge los puños bajo las hombreras.
      if(bull) {
        wrist[2]-=83*s.drive;
        elbow[2]-=44*s.drive;
        wrist[1]-=22*s.drive;
      }
      const rest=s.tuck;
      const seatY=r.hip.at()[1];
      const knee=[d*(bull?87:73),seatY+(bull?63:53)-12*rest,79-17*rest];
      const toSide=[d*(bull?129:95),seatY+83-14*rest,6];
      for(let j=0;j<3;j++){
        elbow[j]=mix(elbow[j],toSide[j],fold);
        wrist[j]=mix(wrist[j],knee[j],fold);
      }
      wrist[1]+=block*s.paw*47;
      const swipe=[d*52,y+70,197];
      for(let j=0;j<3;j++){
        elbow[j]=mix(elbow[j],mix(offset[j],swipe[j],.48),slash);
        wrist[j]=mix(wrist[j],swipe[j],slash);
      }
      upper.aim(b,elbow);
      lower.aim(p,wrist);
      const twist=q.create();
      q.rotateY(twist,twist,d*(-.35+.48*slash-.24*guard));
      q.rotateX(twist,twist,mix(.18-.48*block-.6*guard-.63*greet-.19*ready,.31,fold)-.43*slash);
      q.rotateZ(twist,twist,d*(.17+.24*guard));
      m.fromQuat(hand.skin,twist);
      anchor(hand,wrist);
      claw?.rotate(0,0,0,[0,0,0],[1,1,.48+.52*slash]);
      const knuckles=hand.at(local(0,-24,42));
      s.hands.push(knuckles);
      if(s.special && lead && !bull) s.attackPoint=hand.at(local(0,-29,59));
    };
  }

  // El lince lleva una única hombrera en el lado de la guardia.
  // El toro protege ambos flancos, con una segunda lámina en cada uno.
  function shoulder(mesh,r,d) {
    const {loft,blend,smooth,tube}=mesh, {y,bull,chest,age}=r;
    const k=bull?1.32:1;
    const x=(bull?94:64)*d;
    for(let i=0;i<=(bull?1:0);i++) {
      const row=(h,a)=>[x+d*k*(i*11-.22*h),y+113+k*(h-i*14),0,k*a,k*a*1.12];
      loft('y',[row(-21,21),row(-21,42),row(-18,46),row(-12,47),
        row(-9,45),row(14,40),row(25,27),row(30,12),row(31,1)],chest,
        (_,u,a)=>{
          const rim=Math.max(smooth(u,.157,.23)*smooth(u,.47,.38),smooth(u,.78,.87));
          const face=.52+.31*cos(a*PI*8)+.12*sin(a*PI*16);
          return blend(blend(night,edge,face-i*.22),blend(bronze,gold,face+.16),rim);
        },brass,16,2,([a,h,z])=>[a,h-d*(a-x)*.235-.27*Math.abs(z),z]);
    }
    const spur=(a,h,z,w)=>[x+d*a*k,y+115+h*k,z*k,w*k,w*k*.66];
    if(bull) {
      tube([spur(4,6,0,14),spur(25,11,0,17),spur(42,19,0,12),spur(56,32,1,7),
        spur(61+age*7,48+age*10,3,.1)],[0,0,1],chest,(_,u)=>blend(bronze,gold,u),brass,14,3);
    }
    jewel(mesh,chest,[x+10*d*k,y+102,49*k],10*k,16*k,bull?[247,79,31]:[42,201,187],-d*.29);
  }

  function wardrobe(mesh,r) {
    const {loft,bone,blend,smooth,tube}=mesh;
    const {y,bull,hip,chest,age}=r;
    const dark=bull?wine:night, bright=bull?ember:[21,157,153];
    const gem=bull?[255,74,25]:[255,139,23];
    const w=bull?76:49, depth=bull?53:35;
    const weave=(_,u,a)=>blend(dark,bright,.45+.25*cos(a*8*PI)+.28*u);
    // El faldón se levanta sobre el regazo al sentarse.
    const wrap=(h,extra)=>[0,y+h,0,w+extra,depth+extra];
    loft('y',[wrap(-7,-8),wrap(-8,5),wrap(-3,9),wrap(4,8),wrap(17,7),wrap(21,8),wrap(25,-4)],
      hip,(p,u,a)=>blend(weave(p,u,a),gold,smooth(u,.36,.25)+smooth(u,.73,.85)),brass,32,3,
      ([x,h,z])=>[x,h+.107*x+3*sin(.07*z),z]);
    const skirt=bone('faldón',hip,[0,y,depth]);
    const clothLength=bull?94:82;
    const edgeWidth=bull?42:32;
    const panel=(t,w,z)=>[0,y+6-clothLength*t,depth+z,edgeWidth*w,7];
    loft('y',[panel(0,.84,3),panel(.19,1,8),panel(.52,.96,15),
      panel(.71,.91,18),panel(.82,.63,20),panel(1,.04,24)],skirt,
      // Coordenadas locales para bordar el motivo sin depender del detalle de la malla.
      ([x,h])=>[(x-.12*(y-h))*255/edgeWidth,(y+6-h)*255/clothLength,bull?255:0],
      embroidery,24,3,([x,h,z])=>[x+.12*(y-h),h,z-abs(x)*.23+2*cos(x*.17)]);
    jewel(mesh,hip,[0,y+7,depth+10],21,22,gem);
    const tufts=[];
    for(const d of sides) {
      const mane=bone('melena '+d,chest,[d*36,y+113,5]);
      tufts.push(mane);
      const k=bull?1.32:1;
      const tuft=(x,h,z,w)=>[x*d*k,y+h,z*k,w*k,w*.53*k];
      for(let i=0;i<3;i++) {
        const path=[tuft(12+12*i,129,23-i*7,9),tuft(17+15*i,110,38-i*9,25),
          tuft(22+17*i,84+i*12,43-i*8,21),tuft(24+26*i,61+i*14,45-i*6,11),
          tuft(12+(35+age*4)*i,39+19*i,42-i*6,.15)];
        tube(path,[0,0,1],mane,(_,u)=>bull?blend(ink,sable,u):blend(sand,pearl,u),0,16,3);
      }
      if(bull || d<0) shoulder(mesh,r,d);
    }
    // El cuello de tela envuelve la unión de la cabeza y el tronco.
    const collar=(h,a,b)=>[0,y+h,9,a*(bull?1.44:1),b*(bull?1.23:1)];
    loft('y',[collar(105,41,38),collar(115,66,55),collar(126,65,58),
      collar(130,61,55),collar(139,63,53),collar(147,53,43),collar(148,29,25)],chest,
      (p,u,a)=>blend(weave(p,u,a),bright,.46*sin(u*PI*2)**2),cloth,32,3,
      ([x,h,z])=>[x,h+.13*x-.37*Math.max(0,z-13),z]);
    jewel(mesh,chest,[-25,y+104,bull?76:62],14,18,gem,-.38);
    let scarf,tip;
    if(!bull) {
      scarf=bone('pañuelo',chest,[0,y+131,-28]);
      tip=bone('punta del pañuelo',scarf,[110,y+120,-89]);
      for(let i=0;i<2;i++) {
        const row=(x,h,z,a)=>[x*(1-.18*i),y+h-i*.31*x,z-i*13,a*(1-.24*i),4];
        tube([row(0,128,-23,14),row(43,142,-60,23),row(92,117,-82,28),
          row(135,104,-103,26),row(176,106,-108,24),row(196,99,-122,15),
          row(217,107,-124,.1)],[0,0,1],t=>[scarf,tip,smooth(t,1.3,4.6)],
          (_,u,a)=>{
            const fold=.43+.19*sin(4*PI*u)+.27*sin(a*PI*2)-.16*i;
            const trim=smooth(u,.68,.74)*smooth(u,.819,.76);
            return blend(blend(dark,bright,fold),gold,trim);
          },cloth,14,5);
      }
    }
    return (s,fold,bend)=>{
      skirt.rotate(-fold*1.31-s.weight*.13);
      tufts.forEach((b,i)=>b.rotate(-bend-.24*s.tuck,0,(i?1:-1)*.056*s.breath));
      const wind=sin(s.t*2.35);
      scarf?.rotate(-bend*.65+.08*wind,.17*wind+s.turn*.18+(s.combat?1.17:0),
        -.195+.29*s.weight+.066*fold);
      tip?.rotate(.08*wind,.23*sin(s.t*2.35-.89),.17*sin(s.t*2.35-.63)+.35*s.drive);
    };
  }

  function tail(mesh,r) {
    const {bone,tube,blend,smooth,mix}=mesh, {y,bull,hip,coat}=r;
    const base=bone('cola',hip,[0,y,-24]);
    const end=bull?[-97,y-87,-116]:[61,y-8,-97];
    const tip=bone('punta',base,end);
    const path=bull?[
      [0,y,-32,13],[0,y,-66,10],[-26,y-28,-92,8],[-59,y-72,-111,7],
      [...end,7],[-119,y-89,-111,17],[-143,y-92,-106,12],[-164,y-101,-94,.2]
    ]:[
      [0,y,-21,14],[1,y,-54,19],[15,y-13,-85,24],[38,y-17,-96,25],
      [...end,24],[80,y+9,-91,22],[91,y+25,-86,16],[94,y+47,-79,.2]
    ];
    tube(path.map(p=>[...p,p[3]]),[0,1,0],t=>t>=4?[tip]:[base,tip,smooth(t,2,4)],
      (_,u,a)=>blend(coat,seal,smooth(u+.026*sin(a*12*PI),.59,.66)),0,20,4);
    return (s,fold)=>{
      const swing=.32*sin(s.t*2.15)+.15*sin(s.t*4.53)+.138*s.pet*sin(s.t*8)-.25*s.drive;
      if(!bull) {
        base.rotate(.19*fold+(.13-.08*fold)*sin(s.t*2.54),swing,0);
        tip.rotate(.077*sin(s.t*3),-.52*swing,.14*sin(s.t*2));
        return;
      }
      const target=hip.at(end);
      target[0]-=13*fold;
      target[1]=mix(Math.max(28,target[1]+13*swing),20,fold);
      target[2]+=45*swing;
      base.aim(end,target);
      m.fromYRotation(tip.skin,.54*swing);
      anchor(tip,target);
    };
  }

  IB.mammal3D=(bull,stage)=>{
    const mesh=IB.animalMesh(),{bone,mix,blend}=mesh;
    const age={cria:0,joven:.55,adulto:1}[stage];
    const coat=bull?blend([138,74,49],[69,58,63],age):blend([233,158,84],[212,131,63],age);
    const y=bull?148+age*19:170+age*20;
    const root=bone('raíz',null,[0,0,0]);
    const hip=bone('pelvis',root,[0,y,0]);
    const spine=bone('lomo',hip,[0,y+18,0]);
    const chest=bone('tórax',spine,[0,y+87,0]);
    const neck=bone('cuello',chest,[0,y+125,10]);
    const head=bone('cráneo',neck,[0,y+(bull?192:187),bull?33:22]);
    const r={bull,age,y,coat,hip,spine,chest};
    const legs=sides.map(d=>leg(mesh,r,d));
    body(mesh,r,legs);
    const arms=sides.map(d=>arm(mesh,r,d));
    const animateFace=(bull?bullHead:lynx)(mesh,head,age,coat);
    const costume=wardrobe(mesh,r);
    const animateTail=tail(mesh,r);
    return mesh.finish(s=>{
      const cycle=s.phase*2*PI;
      const fold=Math.max(s.sit,s.hipFold);
      const bounce=s.weight*5*cos(2*cycle-.35);
      const sway=6*s.hindLoad-8*s.turn+12*s.dodge;
      const high=mix(y-5+bounce-18*s.compression-12*s.ready-9*s.investigate+10*s.jump,
        bull?47:39,fold)+s.breath*2.54;
      const twist=s.shoulders+.13*s.turn+s.dir*(.26*s.windup-.35*s.drive);
      const bite=bull || s.special ? 0 : s.drive;
      const bend=.065+.084*s.ready+.213*s.investigate+.11*s.guard-.112*s.hit+
        (bull?.51:.17)*s.drive+.12*s.windup+.66*s.tuck+.11*s.pet+.017*s.breath+.21*bite;
      hip.rotate(0,s.hips,-.039*s.hindLoad,[sway,high-y,-(39+9*s.rest)*fold-8*s.windup+15*s.drive]);
      spine.rotate(.54*bend,.39*(twist-s.hips),.073*s.dodge+.032*s.hindLoad);
      chest.rotate(.46*bend,.61*(twist-s.hips),-.036*s.foreLoad+.076*s.lean,
        [0,1.58*s.breath+4*s.stretch,1],[1+.017*s.breath,1+.012*s.breath,1]);
      const look=IB.clamp(s.head-s.yaw-twist,-1,1);
      const tilt=.17*s.investigate+.109*s.tuck+.12*s.pet-.094*s.prick;
      neck.rotate(tilt,0,s.shake*.061,[0,-6*s.windup-5*s.pet,4*s.drive+16*bite]);
      const pitch=(bull?.54:.104)*s.drive+.19*bite+.121*s.windup+.091*s.ready+.127*s.guard+
        .473*s.investigate+.21*s.pitch-.111*s.pet-.093*s.prick+.046*s.sniff+
        .085*s.chew*sin(s.actionTime*19)+.034*s.weight*sin(2*cycle)+.097*s.concern-
        .037-.14*s.hit+.569*s.tuck;
      const roll=.061*s.listen+s.tilt+(.064*s.paw-.17*s.greet)*s.dir+
        s.pet*(.132-.153*s.lean)+.025*sin(s.t*1.98)+.088*s.hit;
      const gaze=q.setAxisAngle(q.create(),[1,0,0],-tilt-bend);
      q.rotateY(gaze,gaze,look+s.shake*(bull?.102:.18));
      q.rotateX(gaze,gaze,pitch);
      q.rotateZ(gaze,gaze,roll);
      head.pose(gaze);
      s.face=head.at();
      animateFace(s);
      s.hands=[];
      if(s.special && bull) s.attackPoint=head.at([0,y+260,77]);
      legs.forEach((leg,i)=>leg.pose(s,s.feet[i],fold));
      arms.forEach(animate=>animate(s,fold,cycle));
      costume(s,fold,bend);
      animateTail(s,fold);
    });
  };
})();
