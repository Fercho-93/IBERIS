(function () {
  const {vec3:v,mat4:m,quat:q}=glMatrix;
  const {sin,cos,abs,PI}=Math;
  const sides=[-1,1];
  const cream=[255,238,197], ink=[63,50,53];
  const seal=[51,36,35], sable=[80,46,36], sand=[246,187,115], pearl=[255,240,211];
  const fur=2, spotted=3, keratin=7;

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
      const row=(x,h,b,w,r=w)=>pos(d*x*(1+.072*smooth(x,64,136)),h,b).concat(w*scale,r*scale);
      function lock(path,root,mid,tip) {
        const color=(_,u,a)=>{
          const ridge=.5+.5*cos(a*PI*2);
          const base=blend(root,mid,smooth(u+.17*ridge,.09,.63));
          return blend(base,tip,smooth(u+.19*ridge,.57,1.03));
        };
        tube(path.map(p=>row(...p)),[0,0,1],ruff,color,fur,14,3);
      }
      const reach=age*9-6;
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

      // Puntas desiguales sobre la silueta y en la transición de color.
      const fan=(from,belly,end,width,tones)=>{
        const point=([x,h,b])=>pos(d*x,h,b);
        tuftMesh(mesh,ruff,point(from),point(belly),point(end),width*scale,width*.51*scale,tones);
      };
      fan([69,19,30],[111,12,24],[165,-18,4],11,[sable,coat,sand]);
      fan([80,4,36],[129,-15,28],[161,-65,8],14,[sable,coat,sable]);
      fan([75,-28,49],[113,-55,35],[133,-99,12],13,[coat,sand,cream]);
      fan([67,-33,56],[85,-67,54],[70,-117,54],11,[sand,cream,pearl]);
      fan([77,-17,50],[111,-28,45],[142,-62,21],9,[coat,sand,pearl]);

      for(let i=0;i<3;i++) {
        const root=-48-i*5, drop=8-i*13;
        tube([row(24,root,103,1.28),row(43,root+drop*.34,128,1.27),
          row(76,root+drop*.74,133-i*4,1.03),row(121+age*9-i*6,root+drop-10-i*5,111-i*7,.08)],
          [0,1,0],cheek,(_,u)=>blend([105,68,48],pearl,smooth(u,.12,.32)),10,7,3);
      }
      return s=>cheek.rotate(.04*sin(2.4*s.t)+.122*s.chew,d*(.06*s.pet-.25*s.investigate+.29*s.tuck),
        d*(.032*sin(s.t*3.1)+.07*s.chew-.21*s.tuck));
    });

    // Remolino entre las orejas. Se abre desde la frente hacia la nuca.
    for(let i=-2;i<=2;i++) {
      const row=(x,h,b)=>pos(i*22+x,h-abs(i)*8,b);
      const high=sin(4*i)*6+age*7;
      tuftMesh(mesh,head,row(-4,69,32),row(3,95,-7),row(21,101+high,-64),
        16*scale,8*scale,[sable,coat,sand],[0,1,0]);
      tuftMesh(mesh,head,row(3,69,-22),row(5,57,-72),row(10,11,-108),
        21*scale,12*scale,[sable,coat,sable],[0,0,-1]);
    }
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
      const rise=age*23-gap*.72;
      tube([row(-6,83,31,15,16),row(1,111,12,29,25),row(8,124+rise,-15,28,25),
        row(10,125+rise,-49,17,14),row(8,109+rise,-72,.1,.1)],[1,0,0],hair,
        (_,u,a)=>{
          const sheen=.18*sin(a*6*PI)+.37*smooth(u,.35,.76);
          return blend(ink,russet,.42+sheen);
        },fur,16,3);
      if(abs(i)<2) tube([row(4,88,-2,14,17),row(9,113+rise,23,24,25),
        row(-2,111+rise*.59,52,22,22),row(-14,95,66,15,13),
        row(-8,77+i*7,74,.1,.1)],[1,0,0],hair,
        (_,u,a)=>blend(ink,russet,.53+.26*sin(a*6*PI)+.12*sin(PI*u)),fur,16,3);
    }
    for(let i=-2;i<=2;i++) {
      const row=(x,h,b)=>pos(i*26+x,h-abs(i)*11,b-abs(i)*6);
      tuftMesh(mesh,hair,row(7,94,12),row(10,130+age*18,-9),row(20,157+age*12,-76),
        size*19,size*11,[ink,russet,sable],[0,1,0]);
      tuftMesh(mesh,hair,row(0,93,21),row(8,116,57),row(-15,72+8*sin(2*i),82),
        size*15,size*10,[ink,russet,sable]);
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
      ring(1,a[0]*1.18,y-33,3,bull?44:35,bull?51:41,15);
      ring(2,b[0],y*.68,13,bull?41:35,bull?40:34,6);
      ring(3,b[0],b[1],b[2],bull?32:25,bull?33:27);
      ring(4,c[0],y*.433,1,bull?31:24,bull?33:26);
      ring(5,c[0],c[1],c[2],bull?26:19,bull?28:21);
      ring(6,p[0],39,-3,bull?28:21,bull?29:22);
      ring(7,p[0],31,7,bull?36:31,bull?40:34);
      ring(8,p[0],20,13,bull?42:37,bull?46:44);
      ring(9,p[0],6,13,bull?43:38,bull?47:44);
      ring(10,p[0],0,12,bull?40:35,bull?45:40);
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
      const stomach=smooth(z,1,26)*smooth(abs(x),bull?67:43,12)*smooth(t,.51,-1.37);
      const back=blend(coat,bull?ink:[161,72,37],smooth(z,1,-36)*.65);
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
    const {bone,mix}=mesh, {bull,y,hip}=r;
    const x=(bull?68:55)*d;
    const a=[x*.59,y,0], b=[x*1.03,y*.604,23], c=[x,56,-14], p=[x,20,0];
    const thigh=bone('muslo '+d,hip,a), shin=bone('pierna '+d,thigh,b);
    const ankle=bone('corvejón '+d,shin,c), foot=bone('pie '+d,ankle,p);
    const coat=bull?[ink,r.coat,sable]:[sable,r.coat,sand];
    const k=bull?1.19:1;
    const tuft=(origin,joint,u,m,t,w,h)=>{
      const pos=([x,h,z])=>v.add([],origin,[x*d*k,h,z*k]);
      tuftMesh(mesh,joint,pos(u),pos(m),pos(t),w*k,h*k,coat,[d,0,0]);
    };
    tuft(a,thigh,[7,-18,-9],[28,-34,-13],[45,-53,-31],18,12);
    tuft(a,thigh,[12,-13,-3],[31,-24,0],[47,-45,-6],15,9);
    tuft(a,thigh,[6,-19,-12],[21,-34,-26],[26,-57,-37],13,8);
    tuft(b,shin,[6,-3,-5],[18,-14,-21],[29,-28,-42],13,8);
    tuft(b,shin,[3,-6,-2],[19,-13,-12],[29,-29,-26],11,7);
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
      m.fromYRotation(foot.skin,d*(.16+.15*fold));
      m.rotateX(foot.skin,foot.skin,.52*f.curl+.38*s.jump);
      anchor(foot,target);
      f.anchor=target;
      f.pad=foot.at([x,0,12]);
    }};
  }

  function arm(mesh,r,d) {
    const {bone,tube,loft,blend,smooth,mix,oval}=mesh;
    const {y,bull,coat,chest}=r;
    const width=bull?43:28;
    const a=[d*(bull?92:62),y+(bull?109:112),1];
    const b=[d*(bull?133:100),y+46,-9];
    const p=[d*(bull?144:111),y+5,bull?57:51];
    const upper=bone('brazo '+d,chest,a), lower=bone('antebrazo '+d,upper,b);
    const hand=bone('mano '+d,lower,p);
    const claw=bull?null:bone('garras '+d,hand,[p[0],p[1]-21,p[2]+37]);
    const axis=[1,0,0];
    const section=(start,end,t,k)=>v.lerp([],start,end,t).concat(width*k,width*k);
    const arm=(t,k)=>section(a,b,t,k), fore=(t,k)=>section(b,p,t,k);
    tube([arm(-.36,.18),arm(-.15,.88),arm(.15,1.14),arm(.46,1.16),
      arm(.72,.93),arm(.98,.86),fore(.21,1.17),fore(.46,1.12),fore(.78,.89),
      fore(.97,.77),fore(1.19,.43),fore(1.25,.04)],axis,
      t=>[upper,lower,smooth(t,4.13,6.11)],(_,u,a)=>{
        const shade=.39+.19*cos(a*PI*2);
        return blend(coat,bull?ink:sable,shade*smooth(u,.58,.94));
      },bull?0:spotted,24,3);
    limbFur(mesh,r,d,upper,lower,a,b,width);
    const k=bull?1.25:1.04;
    const local=(x,h,z)=>[p[0]+d*x*k,p[1]+h*k,p[2]+z*k];
    const row=(h,z,w,r)=>local(0,h,z).concat(w*k,r*k);
    const paw=bull?[62,45,43]:[252,206,150];
    loft('y',[row(18,-7,15,16),row(3,3,25,24),row(-12,13,32,28),
      row(-29,17,31,24),row(-39,14,23,16),row(-42,14,1,1)],hand,
      (_,u)=>blend(blend(coat,bull?ink:sable,.34),paw,smooth(u,.17,.62)),0,24,3);
    // La pezuña hendida del toro se repite en los dos dedos del puño.
    for(const n of bull?[-1,1]:[-1,0,1]) {
      const x=n*(bull?15:19), z=34-n*n*4;
      if(claw) {
        oval(hand,local(x,-23,z),[11.5,17,14],paw,0,[12,0,-8*n*d],14);
        const tip=(h,b,r)=>local(x,h,b).concat(r,r);
        tube([tip(-19,z+4,5),tip(-20,z+12,7),tip(-26,z+23,5),
          tip(-34,z+30,3),tip(-43,z+33,.1)],axis,claw,(_,u)=>blend(sable,pearl,u),keratin,10,3);
      } else {
        const toe=(h,r,t)=>local(x,h,z+t).concat(r*k,r*1.14*k);
        loft('y',[toe(-40,3,4),toe(-36,13,5),toe(-25,15,7),
          toe(-12,15,6),toe(-5,9,1),toe(-2,1,-1)],hand,
          (_,u,a)=>blend([45,34,37],[128,93,76],.16+.48*sin(u*PI)+.17*cos(a*6*PI)),
          keratin,14,2);
      }
    }
    oval(hand,local(-26,-13,15),[12*k,18*k,14*k],paw,0,[23,0,-31*d],14);

    return (s,fold,cycle,standing,shift)=>{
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
      // El antebrazo sigue al pecho con retraso y gira sobre el codo sin
      // estirarse. La mano adelantada se aligera al levantar la mirada.
      const trail=sin(s.breathPhase-(bull?.79:.46)-.28*block);
      const flex=standing*(bull?.059:.086)*(trail-block*s.pitch)-.061*d*shift;
      if(flex) v.rotateX(wrist,wrist,elbow,-flex);
      // Replegar las manos sobre las rodillas y abrir la guardia al jugar.
      const offset=chest.at(a);
      for(let j=0;j<3;j++) {
        elbow[j]+=offset[j]-a[j];
        wrist[j]+=offset[j]-a[j];
      }
      wrist[0]+=d*21*s.jump;
      wrist[1]+=22*Math.max(0,swing)+16*s.pet;
      // El toro adelanta las astas. Recoge los puños junto al costado.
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
      q.rotateX(twist,twist,mix(.18-.48*block-.6*guard-.63*greet-.19*ready,.31,fold)-.43*slash-.56*flex);
      q.rotateZ(twist,twist,d*(.17+.24*guard));
      m.fromQuat(hand.skin,twist);
      anchor(hand,wrist);
      claw?.rotate(0,0,0,[0,0,0],[1,1,.48+.52*slash]);
      const knuckles=hand.at(local(0,-24,42));
      s.hands.push(knuckles);
      if(s.special && lead && !bull) s.attackPoint=hand.at(local(0,-29,59));
    };
  }

  // Cada mechón es una curva con el lomo ancho, dos vertientes de pelo
  // y una punta fina. El plano de salida orienta la cresta del mechón.
  function tuftMesh(mesh,bone,root,crest,end,w,h,tones,normal=[0,0,1]) {
    const {tube,blend,smooth}=mesh;
    const [shade,mid,tip]=tones;
    const shoulder=v.lerp([],crest,end,.42);
    const bow=v.sub([],crest,v.lerp([],root,end,.52));
    v.scaleAndAdd(shoulder,shoulder,bow,.34);
    const rows=[root.concat(.37*w,.38*h),crest.concat(w,h),
      shoulder.concat(.71*w,.57*h),end.concat(.1,.1)];
    tube(rows,normal,bone,(_,t,a)=>{
      const ridge=.12*cos(4*PI*a)+.11*sin(2*PI*a);
      const base=blend(shade,mid,smooth(t+ridge,.03,.49));
      return blend(base,tip,smooth(t+ridge,.38,.96));
    },fur,10,2);
  }

  function neckFur(mesh,r) {
    const {bone,loft,blend,smooth}=mesh;
    const {y,bull,age,coat,chest,neck}=r;
    const k=bull?1.39:1;
    const bark=blend([104,55,39],[46,35,39],age);
    const rust=blend([176,88,48],[117,60,42],age);
    const honey=[sable,coat,sand], dark=[ink,bark,rust];
    const pale=bull?[ink,blend(bark,rust,.38),blend(bark,rust,.69)]:[[207,137,77],cream,pearl];
    const outer=bull?[ink,blend(coat,bark,.65),blend(bark,rust,.57)]:honey;
    const base=(h,z,w,d)=>[0,y+h,z,w*k,d*k];
    const tuft=(parent,origin,peak,end,w,h,palette=pale,guide)=>{
      const point=([x,dy,z])=>[x*k,y+dy,z*k];
      tuftMesh(mesh,parent,point(origin),point(peak),point(end),w*k,h*k,palette,guide);
    };
    // La piel del cuello cubre la unión aun al bajar la cabeza.
    loft('y',[base(74,5,39,34),base(107,5,61,46),base(126,4,55,44),
      base(152,10,46,36),base(176,17,29,25),base(191,19,15,12)],
      t=>[chest,neck,smooth(t,1.8,4.4)],([x,h,z])=>{
        const bib=smooth(z,0,30*k)*smooth(abs(x),57*k,21*k);
        return blend(bull?bark:coat,pale[1],bib);
      },0,26,3);
    const manes=[];
    for(const d of sides) {
      const mane=bone('melena '+d,chest,[36*k*d,y+119,7]);
      manes.push(mane);
      // Las capas nacen en la cruz y se abren hacia atrás. Crecen con la edad.
      const fan=(from,bend,to,w,h,palette,normal=[0,0,1])=>{
        const side=([x,dy,z])=>[x*d,dy,z];
        tuft(mane,side(from),side(bend),side(to),w,h,palette,side(normal));
      };
      const reach=(bull?11:12)*age;
      fan([12,139,-7],[35,144,-23],[62,123,-57-reach],27,19,outer,[0,1,0]);
      fan([24,129,-17],[42,115,-39],[50,62,-57-reach],23,13,outer,[0,0,-1]);
      fan([9,145,-15],[13,122,-42],[13,52+d*9,-59-reach],24,18,outer,[0,0,-1]);
      fan([22,137,2],[49,129,-5],[86+reach,87,-37],20,28,outer);
      fan([29,127,7],[56,113,10],[87+reach,75,-5],22,21,outer);
      fan([35,142,8],[54,129,12],[88+reach,106,11],12,14,outer);
      fan([12,144,-11],[32,126,-42],[51,84,-58-reach],11,10,outer,[0,0,-1]);
      fan([10,143,-11],[15,111,-54],[29,68,-60-reach],13,9,outer,[0,0,-1]);
      fan([10,146,-9],[29,155,-29],[48,149,-57-reach],12,14,outer,[0,1,0]);
      fan([19,134,3],[47,143,3],[78+reach,120,-16],15,15,outer);
      if(bull) {
        fan([28,136,-11],[51,147,-21],[75+reach,112,-62],16,18,dark,[0,1,0]);
        fan([29,127,-9],[56,131,-25],[71+reach,63,-42],20,22,dark);
        fan([19,121,16],[47,117,30],[80,90,22],22,13,pale);
        fan([21,98,17],[45,101,28],[69,69,34],17,14,dark);
      }
    }
    // Remolino del pecho. Las dos hileras se intercalan y sus puntas
    // se acortan hacia los lados para dejar ver los brazos en guardia.
    tuft(chest,[0,120,21],[0,95,49],[-3,13,39],29,15);
    for(const d of sides) {
      const fan=(a,b,c,w,h,palette=pale)=>{
        const side=([x,dy,z])=>[x*d,dy,z];
        tuft(chest,side(a),side(b),side(c),w,h,palette);
      };
      fan([28,122,16],[43,104,34],[59,71,35],18,12,outer);
      fan([18,124,27],[32,99,44],[40,50+9*d,45],20,11);
      fan([5,113,30],[17,88,54],[14-7*d,34+9*d,51],18,10);
      fan([15,137,17],[36,123,36],[55,95,42],16,10);
      fan([6,138,20],[23,111,50],[33-d*4,74+d*6,59],17,11);
      fan([2,132,27],[11,115,55],[13+d*8,68+d*6,63],14,9);
      fan([24,127,17],[42,113,42],[66,83,41],11,9);
      fan([21,124,39],[37,103,50],[39,69+7*d,54],10,7);
      fan([11,102,40],[19,87,56],[14-4*d,53+7*d,65],9,7);
      fan([4,118,40],[13,103,61],[7+d*6,72+d*8,68],8,5);
    }
    tuft(chest,[-4,137,35],[0,117,57],[-7,86,69],12,7);
    return (s,bend)=>{
      const wind=s.environment?.wind||0;
      manes.forEach((b,i)=>{
        const d=i?1:-1;
        b.rotate(-bend-.24*s.tuck+.037*s.weight*sin(s.phase*4*PI+d),.037*s.shake,
          d*(.047*s.breath+.08*s.prick+.046*wind*cos(s.t*2.35+d)));
      });
    };
  }

  // Los mechones del brazo comparten los huesos de la piel.
  function limbFur(mesh,r,d,upper,lower,a,b,width) {
    const {age,bull,coat}=r;
    const shades=bull?[ink,coat,mesh.blend(coat,[154,74,42],.39)]:[sable,coat,sand];
    const dark=bull?[ink,mesh.blend(ink,coat,.52),coat]:[sable,seal,sable];
    const map=(point,origin)=>[origin[0]+point[0]*d*width,origin[1]+point[1]*width,origin[2]+point[2]*width];
    const tuft=(bone,from,center,end,w,h,color,guide)=>{
      const pos=pt=>map(pt,bone===upper?a:b);
      tuftMesh(mesh,bone,pos(from),pos(center),pos(end),w*width,h*width,color,guide);
    };
    tuft(upper,[.07,.26,-.33],[.77,-.21,-.57],[1.5,-.87,-1.23],.63,.43,shades);
    tuft(upper,[.44,.02,.1],[1.06,-.4,.01],[1.7,-1.19,-.17],.55,.61,shades);
    tuft(upper,[.11,-.03,.44],[.64,-.42,.84],[1.44,-1.13,.77],.6,.47,shades);
    tuft(upper,[.18,.39,.39],[.78,.44,.49],[1.59,-.3,.52],.49,.42,shades);
    tuft(upper,[.35,.2,.13],[1.12,-.09,.28],[1.75,-.53,.1],.43,.46,shades);
    const back=[d,0,0];
    const length=.28*age;
    tuft(lower,[0,0,.68],[.21,.46,-.36],[.26,.49,-1.36-length],.69,.55,shades,back);
    tuft(lower,[.18,-.21,.43],[.76,-.07,-.32],[1.09,-.3,-1.27-length],.6,.47,dark,back);
    tuft(lower,[.36,-.46,.92],[1.12,-.57,.14],[1.4,-.01,-.84],.61,.39,shades,back);
    tuft(lower,[.13,.14,1.21],[.48,.57,.53],[.89,.83,-.47],.5,.37,shades,back);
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
    // El penacho se peina desde el hueso terminal. Las puntas rompen
    // el perfil de la cola sin alargar la corta cola del lince.
    const tipLock=(a,b,c,w,h,tones,normal)=>{
      const offset=pt=>v.add([],end,pt);
      tuftMesh(mesh,tip,offset(a),offset(b),offset(c),w,h,tones,normal);
    };
    const hair=[seal,ink,sable];
    if(bull) {
      for(let i=-1;i<=1;i++) {
        const x=i*7;
        tipLock([-3,1,x],[-29,6-i*5,x*2],[-68+7*i,-3-8*i,14+23*i],11,8,hair,[0,1,0]);
        tipLock([-10,0,x],[-34,-4,x*2],[-63-9*i,-10+4*i,14+19*i],10,9,hair,[0,1,0]);
      }
    } else {
      for(const d of sides) {
        const normal=[0,0,d];
        tipLock([-13,-4,d*8],[5,4,d*21],[18,30,d*30+6],14,7,[coat,sable,seal],normal);
        tipLock([4,8,d*8],[26,22,d*18+6],[36,54,d*15+11],15,9,hair,normal);
        tipLock([9,12,d*8],[38,27,d*10+12],[49,47,d*12+16],12,8,hair,normal);
        tipLock([-6,7,d*5],[9,27,d*7+6],[16,49,d*12+16],11,7,hair,normal);
      }
    }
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
    const r={bull,age,y,coat,hip,spine,chest,neck};
    const legs=sides.map(d=>leg(mesh,r,d));
    body(mesh,r,legs);
    const arms=sides.map(d=>arm(mesh,r,d));
    const animateFace=(bull?bullHead:lynx)(mesh,head,age,coat);
    const mane=neckFur(mesh,r);
    const animateTail=tail(mesh,r);
    return mesh.finish(s=>{
      const cycle=s.phase*2*PI;
      const fold=Math.max(s.sit,s.hipFold);
      // Al seguir algo con la cabeza, transferir un poco de peso al lado
      // de la mirada. Las piernas siguen resolviéndose desde los apoyos.
      const busy=Math.max(fold,s.rest,s.weight,s.jump,s.greet,s.paw,s.pet,s.investigate,
        s.compression,s.stretch,s.prick,s.drive,s.guard,s.dodge,s.hit);
      const standing=mesh.smooth(s.t,0,.42)*mesh.smooth(busy,1,0);
      const shift=standing*IB.clamp(.62*sin(s.head-s.yaw)+5*s.tilt,-1,1);
      const bounce=s.weight*5*cos(2*cycle-.35);
      const sway=6*s.hindLoad-8*s.turn+12*s.dodge+(bull?6:9)*shift;
      const high=mix(y-5+bounce-18*s.compression-12*s.ready-9*s.investigate+10*s.jump,
        bull?47:39,fold)+s.breath*2.54;
      const twist=s.shoulders+.13*s.turn+s.dir*(.26*s.windup-.35*s.drive)+.087*shift;
      const bite=bull || s.special ? 0 : s.drive;
      const bend=.055+.084*s.ready+.213*s.investigate+.11*s.guard-.112*s.hit+
        (bull?.51:.17)*s.drive+.12*s.windup+.66*s.tuck+.11*s.pet+.017*s.breath+.21*bite;
      hip.rotate(0,s.hips,-.039*s.hindLoad-.028*shift,[sway,high-y,-(39+9*s.rest)*fold-8*s.windup+15*s.drive]);
      spine.rotate(.54*bend,.39*(twist-s.hips),.073*s.dodge+.032*s.hindLoad+.043*shift);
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
      arms.forEach(animate=>animate(s,fold,cycle,standing,shift));
      mane(s,bend);
      animateTail(s,fold);
    });
  };
})();
