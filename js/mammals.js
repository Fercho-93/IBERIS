(function () {
  const {vec3:v,mat4:m,quat:q}=glMatrix;
  const {sin,cos,abs,PI}=Math;
  const sides=[-1,1];
  const cream=[255,237,196], ink=[58,36,37];

  function lynx(mesh,head,age,coat) {
    const {loft,bone,portrait,blend,smooth,mound}=mesh;
    const [,y,z]=head.pivot;
    const scale=1-.135*age;
    const pos=(a,b,c)=>[scale*a,y+scale*b,z+scale*c];
    const ruff=bone('patillas',head,pos(0,-29,-5));
    const skin=(_,p)=>[head,ruff,smooth(abs(p[0])/scale,96,138)*smooth(p[1]-y,0,-38)];
    portrait(skin,head.pivot,[120*scale,105*scale,101*scale],11,[
      [-1,0,0,.03],[-.965,.332,.31,.05],[-.87,.62,.55,.07],[-.71,.793,.74,.08],
      [-.61,.866,.823,.055],[-.51,.927,.88,.045],[-.41,.971,.935,.025],
      [-.31,1,.969,.011],[-.2,1.01,.988],[-.1,1.005,1],[.12,.969,.996],
      [.31,.907,.943],[.52,.809,.848],[.73,.659,.682],[.874,.479,.497],
      [.969,.248,.251],[1,0,0]
    ],(x,h)=>.193*mound(x,h+.437,.32,.305)+.081*mound(x-.136,h+.465,.161,.182)
      +.083*mound(x,h+.327,.107,.108)-.109*mound(x-.398,h+.061,.253,.277)
      +.119*mound(x-.405,h+.066,.17,.19)+.043*mound(x-.68,h+.31,.22,.21),
    (x,h,b)=>{
      // La patilla se repliega hacia atrás sin separar la mejilla.
      const side=abs(x)/(Math.hypot(x,b)||1);
      const tufts=.109*mound(h+.156,0,.097,1)+.165*mound(h+.4,0,.105,1)+.174*mound(h+.644,0,.114,1);
      const reach=side**8*tufts*(.88+age*.59);
      return [x+Math.sign(x)*reach,h-reach*(.87+age*.37),b-reach*.71];
    });
    const crown=bone('flequillo',head,pos(0,89,-8));
    for(const d of sides) {
      const row=(x,h,b,a,r)=>pos(x,h,b).concat(a*scale,r*scale);
      loft('y',[row(7*d,86,1,18,24),row(10*d,99,1,23,20),
        row(11*d+5,109-3*d,-6,16,15),row(15*d+15,118-5*d,-15,8,7),
        row(18*d+28,121-5*d,-21,.1,.1)],crown,(_,u)=>blend([217,102,30],coat,u),0,20,4);
    }
    const ears=sides.map(d=>{
      const ear=bone('oreja '+d,head,pos(d*66,55,-8));
      const brush=bone('pincel '+d,ear,pos(d*97,132,-20));
      function section(rows) {
        return rows.map(([x,h,b,w,r])=>pos(d*x,h,b).concat(w*scale,r*scale));
      }
      // Pabellón inclinado con un borde redondeado y el interior cóncavo.
      loft('y',section([[61,29,1,25,24],[69,59,-1,48,33],[81,89,-6,40,28],
        [91,116,-12,28,18],[97,136,-18,12,8],[98,142,-20,1,1]]),
        ear,(_,u,a)=>{
          const opening=sin(a*2*PI);
          const edge=blend(coat,ink,smooth(u,.3,.76));
          const lining=blend([255,208,156],[212,104,75],smooth(u,.18,.61));
          const pad=blend([255,221,162],lining,smooth(opening,.71,.83));
          return blend(edge,pad,smooth(opening,.52,.67)*smooth(u,.85,.67));
        },0,42,6,p=>{
          const x=p[0]/scale*d, h=(p[1]-y)/scale;
          const ridge=x-(52+.34*h);
          return [p[0],p[1],p[2]-scale*(ridge*.19+17*mound(ridge,h-83,21,36)*smooth(p[2]-z,-2,7))];
        });
      loft('y',section([[93,119,-16,9,7],[97,134,-18,12,9],[103,152,-22,7,5],
        [110,164,-27,4,3],[114,184+age*18,-37,0,0]]),t=>[ear,brush,smooth(t,.55,2)],ink,0,18,4);
      loft('y',section([[100,134,-17,6,5],[109,146,-21,5,4],
        [119,159+age*8,-29,0,0]]),brush,ink,0,12,4);
      return s=>{
        const flick=s.listen*(d<0?.29:.12)+s.shake*.14;
        const fold=s.tuck*.38+s.pet*.42+s.concern*.235;
        ear.rotate(-fold*.42+s.stretch*.14+s.weight*.062*sin(s.phase*PI*2+d),d*(.09+flick),-d*(fold+flick));
        brush.rotate(.08*sin(s.t*3.1+d)+.18*s.jump,0,d*flick*.9);
      };
    });
    return s=>{
      ears.forEach(fn=>fn(s));
      ruff.rotate(.06*s.shake+.046*s.weight*cos(s.phase*PI*2),0,-.045*s.pet);
      crown.rotate(.08*s.breath+.23*s.jump,0,.24*s.shake-.18*s.listen);
    };
  }

  function bullHead(mesh,head,age,coat) {
    const {loft,bone,portrait,tube,blend,smooth,mound}=mesh;
    const [,y,z]=head.pivot;
    const size=1-.075*age;
    const pos=(a,b,c)=>[a*size,y+b*size,z+c*size];
    portrait(head,head.pivot,[116*size,112*size,98*size],12,[
      [-1,0,0,.25],[-.954,.332,.337,.25],[-.83,.56,.58,.24],
      [-.67,.693,.73,.208],[-.44,.819,.861,.101],[-.225,.94,.948,.016],
      [-.046,.985,.995,-.012],[.183,.992,.998,-.026],[.407,.941,.933,-.042],
      [.624,.835,.806,-.049],[.808,.675,.642,-.056],[.94,.409,.398,-.06],[1,0,0,-.061]
    ],(x,h)=>.35*mound(x,h+.545,.55,.336)+.152*mound(x-.349,h+.52,.256,.298)
      -.107*mound(x-.273,h+.477,.097,.088)-.102*mound(x-.491,h-.02,.241,.282)
      +.117*mound(x-.491,h-.02,.172,.2)+.052*mound(x-.579,h+.211,.224,.152));

    // Flequillo con tres rizos de distinta caída.
    const hair=bone('flequillo',head,pos(0,84,38));
    const warm=blend(coat,[201,111,57],.31);
    for(const d of [1,-1,0]) {
      const row=(x,h,b,a,r)=>pos(x+d*34,h+abs(d)*3,b-abs(d)*14).concat(a*size,r*size);
      const curl=d?21:34;
      tube([row(-19,76,-16,16,14),row(-14,92,3,33,26),row(-9,92,39,31,26),
        row(1,82,61,24,24),row(10,73,73,18,18),row(curl*.72,64,80,11,11),
        row(curl,59,86,.1,.1)],[1,0,0],hair,(_,t)=>blend(warm,coat,.15+.87*t),0,24);
    }
    const ears=sides.map(d=>{
      const ear=bone('oreja '+d,head,pos(d*88,30,-15));
      const row=(x,h,b,a,r)=>pos(d*(85+(x-85)*.794),h,b).concat(a*size,r*size*.938);
      loft('x',[row(71,23,-12,9,16),row(107,25,-14,18,24),row(138,22,-18,21,35),
        row(167,20,-21,16,31),row(195,26,-18,9,17),row(208,33,-12,.2,.2)],
        ear,(_,u,a)=>{
          const rim=blend(coat,ink,smooth(u,.36,1)*.84);
          const inner=blend([189,83,60],[255,166,123],u);
          const opening=cos(a*PI*2);
          const pad=blend([244,173,118],inner,smooth(opening,.71,.83));
          return blend(rim,pad,smooth(opening,.59,.78)*smooth(u,.93,.8));
        },0,36,6,p=>{
          const x=p[0]*d/size;
          const cup=15*mound(x-132,(p[1]-y)/size-24,39,20)*smooth(p[2]-z,-9,4);
          p[2]-=cup;
          return p;
        });
      const length=1+age*1.52;
      const horn=(x,h,b,w)=>row(70+x*length,69+h*length,b*length-18,w*(1+.29*age),w*(1+.29*age));
      tube([horn(-4,-15,2,15),horn(6,-3,0,20),horn(18,9,0,18),
        horn(25,23,4,14),horn(28,36,12,8),horn(27,46,19,3),horn(25,50,23,.18)],
        [0,0,1],head,(_,t)=>{
          const ivory=blend([147,87,51],[255,233,180],smooth(t,0,.52));
          return blend(ivory,ink,age*smooth(t,.54,.91));
        },5,28,5);
      return s=>{
        const flick=s.listen*(d<0?.39:.19)+s.shake*.14;
        const droop=.062+(.16*s.tuck+.24*s.pet+s.concern*.26);
        ear.rotate(.07*sin(s.t*1.5+d),d*(.08+flick),d*(flick-droop+.071*sin(s.phase*PI*4+d)*s.weight));
      };
    });
    return s=>{
      ears.forEach(fn=>fn(s));
      hair.rotate(.055*s.breath+.21*s.jump+.09*s.weight*sin(s.phase*PI*4),0,.19*s.shake);
    };
  }

  function bullTail(mesh,hip,y,coat) {
    const {tube,bone,smooth,blend}=mesh;
    const tail=bone('cola',hip,[0,y+23,-159]);
    const tip=bone('punta',tail,[0,y-57,-202]);
    tube([[0,y+21,-143,13,16],[0,y+18,-177,11,12],[0,y-14,-196,8,8],
      [0,y-52,-201,7,7],[0,y-86,-206,9,9],[0,y-102,-211,6,6]],
      [1,0,0],t=>[tail,tip,smooth(t,2,4)],coat,0,16,5);
    tube([[0,y-77,-205,6,6],[0,y-90,-208,14,15],[0,y-111,-214,19,17],
      [0,y-127,-226,11,12],[0,y-135,-236,.2,.2]],
      [1,0,0],tip,(_,u)=>blend(ink,[113,60,37],u*.62),0,20,5);
    return (s,swing)=>{
      tail.rotate(.064+.06*sin(s.t*2),0,s.hipFold*1.18+swing);
      tip.rotate(.14*sin(s.t*3),0,s.hipFold*.45+.29*sin(s.t*3-.73)*(1-s.tuck));
    };
  }

  function lynxTail(mesh,hip,y,coat) {
    const {tube,bone,smooth,blend}=mesh;
    const tail=bone('cola',hip,[0,y+23,-159]);
    const tip=bone('punta',tail,[0,y+35,-214]);
    tube([[0,y+18,-146,16,15],[0,y+24,-180,25,24],[0,y+31,-212,26,25],
      [0,y+45,-232,23,22],[0,y+56,-240,14,14],[0,y+61,-244,.2,.2]],
      [1,0,0],t=>[tail,tip,smooth(t,1,3)],(_,u)=>blend(coat,ink,smooth(u,.338,.41)),0,24,5);
    return (s,swing)=>{
      const sit=s.sit*(1-s.hipFold);
      tail.rotate(.25*swing-.73*s.hipFold-.97*sit,swing+.64*s.hipFold+.55*sit*s.dir,0);
      tip.rotate(.37*sin(s.t*4)*(1-s.tuck*.93),swing*.9+.55*s.hipFold,0);
    };
  }

  function leg(mesh,root,front,d,bull,belt,coat) {
    const {loft,bone,mix,smooth,blend}=mesh;
    const name=(front?'delantera ':'trasera ')+d;
    const x=d*(front?45:50), z=front?72:-92;
    const a=[x,belt,z], b=[x,belt*.63,z+(front?-8:11)];
    const c=[x,belt*.31,front?78:-110], p=[x,20,front?84:-101];
    const socket=bone('apoyo '+name,root,a);
    const upper=bone('brazo '+name,socket,a);
    const lower=bone('caña '+name,upper,b);
    const ankle=bone('metápodo '+name,lower,c);
    const foot=bone('pie '+name,ankle,p);
    const r=(front?41:46)+(bull?6:0), w=bull?21:27;
    const links=[upper,lower,ankle,foot];
    const rows=[
      [x*.85,belt+61,z,1,1],[x*.89,belt+32,z,r*.8,r],[x,belt,z,r,r*1.22],
      [x,belt*.81,(z+b[2])*.5,r*.885,r],[x,b[1],b[2],w+5,w+10],
      [x,belt*.47,(b[2]+c[2])*.5,w+3,w+5],[x,c[1],c[2],w,w+3],
      [x,33,p[2]+1,w+1,w+8],[x,22,p[2]+8,w+6,w+16],
      [x,10,p[2]+10,w+5,w+17],[x,3,p[2]+9,w-1,w+9],
      [x,1,p[2]+8,w*.67,w+1],[x,0,p[2]+8,.01,.01]
    ];
    loft('y',rows,t=>{
      const k=t<5?0:t<7?1:2;
      return [links[k],links[k+1],smooth(t,[2.8,5,7][k],[5,7,8][k])];
    },pos=>{
      const u=pos[1], dz=pos[2]-p[2], dx=abs(pos[0]-x);
      const paw=blend(coat,cream,smooth(u,58+.16*dz,49+.16*dz));
      if(bull) {
        const horn=blend([91,58,50],[46,33,37],smooth(dx,17,29)+smooth(dx,5,0)*smooth(dz,16,30));
        const sock=blend(coat,[218,148,91],smooth(u,62,38));
        return blend(sock,horn,smooth(u,33,27));
      }
      const seam=smooth(dz,28,40)*smooth(u,27,17)*smooth(abs(dx-10),4,1);
      return blend(paw,[187,111,70],seam*.66);
    },bull?0:2,40,4,pos=>{
      const dx=abs(pos[0]-x), dz=pos[2]-p[2];
      const groove=smooth(dz,20,41)*smooth(pos[1],28,15)*smooth(bull?dx:abs(dx-10),6,1);
      return [pos[0],pos[1],pos[2]-groove*(bull?8:3.3)];
    });
    return (s,f,height,sway)=>{
      const gather=s.sit*(1-s.hipFold);
      const fold=front?s.chestFold:Math.max(s.hipFold,s.sit);
      const side=sin(s.yaw), forward=cos(s.yaw);
      const screenX=f.lateral;
      const target=[x+IB.clamp(screenX*forward-f.depth*side-x,-15,15),
        20+f.lift+s.jump*(front?40:30),screenX*side+f.depth*forward];
      target[2]=IB.clamp(target[2],p[2]-49,p[2]+54+fold*34)+f.gesture*(bull?19:45);
      target[0]+=f.gesture*d*(bull?0:14);
      target[2]=mix(target[2],front?54:-102,s.jump);
      const shift=(target[2]-p[2])*(1-fold)*.34+gather*(front?-12:44);
      socket.rotate(0,0,0,[sway,height-belt,shift]);
      const start=socket.at();
      const joint=[target[0],target[1]+mix(c[1]-20,8,fold),
        target[2]-mix(front?6:9,front?49:42,fold)];
      const knee=v.lerp([],start,joint,.52);
      const flex=IB.clamp((belt-start[1]+target[1]-20)/(belt-48),0,1);
      knee[2]+=(front?-1:1)*mix(front?10:21,front?29:39,flex);
      knee[1]=Math.max(33,knee[1]-fold*18);
      upper.aim(b,knee);
      lower.aim(c,joint);
      ankle.aim(p,target);
      // El pie mantiene su orientación respecto del suelo.
      m.fromXRotation(foot.skin,(f.curl||0)*.62+s.jump*.47);
      m.translate(foot.skin,foot.skin,v.negate([],p));
      for(let i=0;i<3;i++) foot.skin[12+i]+=target[i];
      f.anchor=target;
    };
  }

  IB.mammal3D=(bull,stage)=>{
    const mesh=IB.animalMesh(),{loft,bone,mix,smooth,blend}=mesh;
    const age={cria:0,joven:.55,adulto:1}[stage];
    const coat=bull?blend([157,82,52],[72,48,41],age):blend([251,169,78],[229,134,59],age);
    const y=bull?166+age*35:158+age*34;
    const h=y+(bull?76:97), z=(bull?109:99)+age*14;
    const root=bone('raíz',null,[0,0,0]);
    const hip=bone('pelvis',root,[0,y,-91]);
    const chest=bone('tórax',root,[0,y,65]);
    const neck=bone('cuello',chest,[0,y+23,77]);
    const head=bone('cráneo',neck,[0,h,z]);
    const torso=bull?[
      [-189,1,1,1],[-181,1,47,51],[-146,1,79,79],[-95,2,86,87],[-44,0,85,83],
      [1,6,89,95],[47,18,96,98+age*21],[85,18,84,86+age*14],[124,23,56,71],[151,25,1,1]
    ]:[[-183,1,1,1],[-174,1,40,44],[-146,1,69,72],[-95,2,81,83],
      [-43,0,76,76],[4,2,76,79],[53,13,80,87],[91,21,68,83],[121,33,45,62],[139,49,1,1]];
    loft('z',torso.map(([b,dy,w,r])=>[0,y+dy,b,w,r]),(_,p)=>[hip,chest,smooth(p[2],-94,67)],
      p=>{
        const back=blend(coat,bull?[60,42,37]:[205,101,29],smooth(p[1]-y,25,95)*.87);
        const bib=smooth(p[2],64,112)*smooth(abs(p[0]),65,24);
        return blend(back,bull?blend(coat,[235,152,91],.5):cream,Math.max(bib,smooth(p[1]-y,-23,-67)));
      },bull?0:1,48,5);
    loft('y',[[0,y-33,68,16,19],[0,y+9,76,60,65],[0,y+39,79,64,69],
      [0,h-24,z-9,62,69],[0,h+17,z,42,36],[0,h+39,z,1,1]],
      t=>[chest,neck,smooth(t,.72,3.8)],
      p=>blend(coat,bull?blend(coat,[235,152,91],.5):cream,smooth(p[2],80,133)),0,36,5);
    const animateFace=(bull?bullHead:lynx)(mesh,head,age,coat);
    const legs=sides.flatMap(d=>[false,true].map(front=>leg(mesh,root,front,d,bull,y,coat)));
    const animateTail=(bull?bullTail:lynxTail)(mesh,hip,y,coat);
    return mesh.finish(s=>{
      const phase=s.phase*PI*2, energy=1-s.tuck*.93;
      const sway=sin(phase)*s.weight*5+2.7*energy*sin(1.7*s.t)+4*s.lean*s.pet;
      const bob=cos(2*phase)*s.weight*(bull?4:6);
      const crouch=s.compression*23+s.pet*9+s.concern*8-6*s.prick;
      const sit=s.sit*(1-s.hipFold);
      const high=mix(y+bob-crouch+7*s.stretch,(bull?85:82)+s.breath,Math.max(s.hipFold,s.sit));
      const low=mix(y+sit*12-bob*.6-crouch-40*s.investigate-(bull?17:39)*s.stretch,(bull?91:74)+s.breath*2,s.chestFold);
      hip.rotate(-.16*sit,0,0,[sway,high-y,sit*47]);
      chest.rotate(-.11*sit,0,-sway*.004,[sway,low-y,-22*sit],[1+s.breath*.023,1+s.breath*.018,1]);
      const tilt=mix((bull?.28:.06)*s.strike+(bull?.61:.84)*s.investigate+s.pitch*.1-.15*s.pet+.23*s.stretch,bull?.63:.86,s.tuck);
      const look=IB.clamp(s.head-s.yaw,-1.12,1.12);
      neck.rotate(tilt,look*.25,s.shake*.14,[0,0,(bull?-28:-5)*s.investigate]);
      const pitch=mix(s.strike*(bull?.46:-.135)+s.guard*.21+.591*s.investigate+.23*s.pitch-.176*s.pet-.057*s.prick+.046*s.sniff+.085*s.chew*sin(s.actionTime*19)
        +.034*s.weight*sin(2*phase)+.099*s.concern-.064,.055,s.tuck);
      const roll=.093*s.listen+s.tilt+.127*s.paw*s.dir+s.pet*(.147-.14*s.lean)+.033*sin(s.t*1.98)*energy;
      // Deshacer la inclinación cervical antes de orientar la mirada.
      const gaze=q.setAxisAngle(q.create(),[1,0,0],-tilt);
      q.rotateY(gaze,gaze,look*.75+s.shake*.18+.119*s.strike);
      q.rotateX(gaze,gaze,pitch);
      q.rotateZ(gaze,gaze,roll);
      head.pose(gaze);
      s.face=head.at();
      animateFace(s);
      legs.forEach((animate,i)=>animate(s,s.feet[i],i%2?low:high,sway));
      const swing=(.29*sin(s.t*2.7)+.13*sin(s.t*5.2)+s.pet*.49*sin(s.t*9)+s.hipFold*.07)*energy;
      animateTail(s,swing);
    });
  };
})();
