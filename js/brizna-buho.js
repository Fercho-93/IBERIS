// Espíritu de la noche. La máscara, las cejas y la luna siguen la
// curvatura del disco facial en cualquier orientación de la cámara.
(function(){
  const {sin,cos,abs,PI,max,min,pow}=Math;
  const ink=[30,23,44],night=[32,32,63],indigo=[50,56,107],twilight=[85,99,156];
  const teal=[33,105,129],aqua=[118,192,185],frost=[180,228,198];
  const cream=[255,235,184],silk=[255,249,221],sand=[221,155,86];
  const sun=[255,193,49],ember=[207,68,31],copper=[134,60,54],gold=[255,226,137];
  const sides=[-1,1];
  function beat(t,start,end) {
    return t>start && t<end ? sin(PI*(t-start)/(end-start))**2:0;
  }
  IB.briznas=IB.briznas||{};
  IB.briznas.buho=()=>{
    const mesh=IB.animalMesh(),{bone,tube,loft,oval,blend,smooth,mound}=mesh;
    const root=bone('raíz',null,[0,0,0]);
    const body=bone('pecho',root,[0,60,-4]);
    const head=bone('cabeza',body,[0,153,16]);
    const tail=bone('cola',body,[0,85,-33]);
    // Guía perpendicular al plano de la pluma. La punta conserva una
    // lámina de color y las dos barbas cambian de tono al cruzar el eje.
    function feather(joint,rows,base,tip,guide=[0,0,1],streak=.17) {
      tube(rows,guide,joint,(_,u,a)=>{
        const x=cos(a*2*PI);
        const t=u-.14*abs(x);
        const barb=blend(base,tip,smooth(t,.31,.89));
        const shaft=.49*smooth(abs(x),.31,0)+.33*(x+.48);
        return blend(barb,silk,streak*shaft*smooth(u,.12,.43));
      },2,12,3);
    }

    const cx=207, cz=10;
    function radii(y) {
      const t=(y-cx)/83;
      const r=pow(max(0,1-abs(t)**2.12),.46);
      return [98*r*(1+.07*t),80*r,cz-10*t];
    }
    function sculpt(x,y) {
      const a=abs(x);
      return -2*mound(a-37,y-205,24,20)+2.5*mound(a-44,y-229-.28*(a-35),35,13)
        +4*mound(a-44,y-181,34,13)+2.4*mound(a,y-206,11,26);
    }
    function forehead(x,y) {
      const [rx,rz,z]=radii(y);
      return z+rz*pow(max(0,1-abs(x/rx)**2.45),1/2.45)+sculpt(x,y);
    }
    const rings=Array.from({length:19},(_,i)=>[0,cx-83*cos(i*PI/18),0,1,1]);
    loft('y',rings,head,([x,y,z])=>{
      const rim=smooth(y,141,174)+.54*smooth(y,232,285);
      const n=abs(x);
      const down=smooth(147+.25*n+6*cos(x*.122)-y,-3,9);
      let color=blend(night,indigo,rim*.79);
      color=blend(color,twilight,smooth(y,244,298)*.48);
      // En la nuca, una orla de ocelos y una segunda capa de plumas.
      const angle=Math.atan2(x,cz-z);
      const fan=y-177-7*cos(angle*8)-.22*n;
      const back=1-smooth(abs(angle),1.01,1.58);
      color=blend(color,teal,down*.81);
      color=blend(color,teal,.68*back*(1-smooth(fan,-7,7)));
      color=blend(color,aqua,.44*back*mound(fan+6,0,4,1));
      return blend(color,gold,.86*back*mound(fan+18,sin(angle*4),6,.37));
    },6,104,4,([x,y,z])=>{
      const [a,b,c]=radii(y);
      const curved=v=>Math.sign(v)*pow(abs(v),2/2.45);
      const X=curved(x)*a;
      return [X,y,c+b*curved(z)+smooth(z,0,.4)*sculpt(X,y)];
    });

    // Trazos de anchura variable modelados sobre la superficie facial.
    function mark(b,rows,hue,id=6,depth=1,segments=12) {
      loft('x',rows.map(([x,y,r])=>[x,y,0,depth,r]),b,hue,id,segments,3,
        ([x,y,z])=>[x,y,forehead(x,y)+z+depth*.57]);
    }
    const eyes=sides.map(d=>{
      // El corazón claro se cierra junto al pico y se abre sobre las mejillas.
      mark(head,[[-1,188,30],[10,191,38],[26,197,47],[42,202,46],
        [58,205,42],[71,209,34],[81,212,19],[85,217,.1]]
        .map(([x,y,w])=>[d*x,y,w]),([x,y,z],u,a)=>{
          const rim=abs(sin(a*PI*2));
          return blend(blend(cream,silk,smooth(y,159,215)),sand,.5*smooth(rim,.84,1));
        },6,2.1,48);
      const lid=bone('párpado '+d,head,[d*39,201,87]);
      const irisRoot=bone('iris '+d,lid,[d*39,201,87]);
      const gaze=bone('mirada '+d,irisRoot,[d*37,201,87]);
      // La curva superior termina en un pincel que rebasa el lagrimal.
      const contour=[[9,187,.5],[16,193,9],[26,199,16],[39,204,21],[52,209,19],
        [61,216,12],[67,220,4.2],[77,227,.2]];
      mark(lid,contour.map(([x,y,r])=>[x*d,y,r]),ink,3,3.48,20);
      const iris=[[14,188,.1],[20,193,6],[29,199,12.5],[39,203,16.3],
        [51,206,15.2],[56,211,9],[61,216,.1]];
      mark(irisRoot,iris.map(([x,y,r])=>[x*d,y,r]),([x,y])=>{
        const shade=blend([255,226,77],[254,141,23],smooth(y,188,205));
        return blend(shade,[126,42,19],smooth(y,200,215));
      },1,4.35,24);
      const dot=(x,y,r,hue,id=3)=>oval(gaze,[x*d,y,forehead(x*d,y)+6.65],r,hue,id,[0,d*16,0],16);
      dot(38,204,[8.6,12.5,2.8],ink);
      oval(gaze,[38*d-4,210,forehead(38*d-4,210)+10.12],[3.6,3.8,1.5],silk,5);
      dot(48,198,[1.85,1.85,1.3],gold,5);
      // El extremo del arco continúa en las plumas de la corona.
      mark(head,[[4,216,.3],[18,232,3.1],[36,246,3.5],[55,250,3.1],[72,251,.08]]
        .map(([x,y,w])=>[d*x,y,w]),gold,6,1.95);
      for(let j=0;j<3;j++){
        const x=d*(49+7*j),y=178+3.4*j;
        oval(head,[x,y,forehead(x,y)+1.8],[3.1-.4*j,2.1-.24*j,1.6],j?copper:ember,3,[0,d*28,22*d],10);
      }
      return s=>{
        const wink=1-.909*s.blink;
        lid.rotate(0,0,0,[0,-3*s.blink,3.8*s.blink],[1,wink,1]);
        irisRoot.rotate(0,0,0,[0,0,-18*smooth(s.blink,.79,1)]);
        gaze.rotate(0,0,0,[s.lookX*2.7,1.55*s.lookY,-.76*d*s.lookX]);
      };
    });
    // Media luna creciente en el centro de la frente.
    const moon=Array.from({length:13},(_,i)=>{
      const u=i/12,angle=(-.46+1.18*u)*PI;
      const r=14+3*sin(PI*u);
      return [r*sin(angle-.31),260-r*cos(angle-.31),6.3*sin(PI*u)+.07];
    });
    mark(head,moon,(_,u)=>blend(sun,gold,u),3,1.8);
    mark(head,[[-7,264,.05],[-1.8,264,1.6],[0,264,7],[1.8,264,1.6],[7,264,.05]],gold,5,1.37);
    const bill=bone('pico',head,[0,190,92]);
    tube([[0,201,90,3,2],[0,194,95,11,8],[0,185,101,8,7],
      [0,175,102,.2,.1]],[0,0,1],bill,(_,u)=>blend([220,118,48],ink,smooth(u,.22,.71)),4,16,3);
    const crest=bone('brote',head,[0,278,-6]);
    feather(crest,[[0,277,-4,9,13],[-12,306,-4,13,9],[5,325,-7,11,9],
      [27,321,-9,8,6],[32,307,-7,5,4],[19,305,-2,.1,.1]],indigo,aqua);
    const horns=sides.map(d=>{
      const ear=bone('penacho '+d,head,[d*72,249,12]);
      const p=(x,y,z,w,h)=>[d*x,y,z,w,h];
      feather(ear,[p(45,241,16,11,16),p(77,258,10,27,26),p(103,287,-7,14,13),
        p(108,317,-19,.15,.15)],indigo,teal);
      feather(ear,[p(47,240,26,6,5),p(75,259,38,13,7),p(92,276,24,7,5),
        p(103,304,-2,.15,.15)],ember,gold);
      feather(ear,[p(62,238,8,6,11),p(86,247,11,15,12),p(107,263,5,11,6),
        p(126,287,-7,.15,.15)],indigo,aqua);
      // Dos puntas de pluma sobresalen del perfil del disco.
      feather(head,[p(44,175,40,9,7),p(71,161,45,17,13),
        p(91,161,35,13,10),p(115,177,6,.1,.1)],indigo,aqua);
      feather(head,[p(61,195,32,14,9),p(87,182,32,19,14),
        p(104,190,20,13,9),p(124,211,8,.15,.15)],indigo,teal);
      feather(head,[p(63,196,37,8,7),p(82,179,50,13,10),
        p(97,179,44,9,8),p(113,191,23,.1,.1)],teal,frost);
      return (s,t)=>ear.rotate(.19*s.rest,0,-d*(.046*sin(t*2.35+d)+.18*s.pet+.33*s.rest));
    });

    // Capullo. El plumón arranca de la clavícula y abraza el vientre.
    loft('y',[[0,26,-9,.1,.1],[0,34,-8,37,35],[0,58,-4,57,51],
      [0,90,-2,63,59],[0,120,0,66,59],[0,148,3,56,46],[0,173,3,.1,.1]],
      body,([x,y,z])=>{
        const arc=y+abs(x)*.25-6*cos(Math.atan2(x,z)*8);
        const hue=blend(night,teal,smooth(y,28,119));
        return blend(hue,indigo,smooth(arc,114,124));
      },0,40,4);
    for(let i=-2;i<=2;i++){
      const n=abs(i);
      feather(tail,[[7*i,97,-35,7,9],[18*i,84,-58,22,10],
        [25*i,58,-89+7*n,17,7],[37*i,36+14*n,-115+14*n,.1,.1]],
        indigo,n===1?aqua:teal,[0,1,-.4]);
    }
    for(let i=-2;i<=2;i++){
      const n=abs(i);
      feather(body,[[11*i,135,31,9,10],[19*i,113+4*n,55-4*n*n,22,9],
        [20*i,85+n*7,58-3*n*n,16,7],[22*i,51+n*18,53-2*n*n,.1,.1]],
        teal,n===0?silk:n===1?frost:aqua,[i*.16,0,1]);
      feather(body,[[9*i,147,34,10,7],[19*i,130,54-4*n*n,24,12],
        [23*i,110+5*n,65-4*n*n,16,7],[30*i,83+12*n,68-5*n*n,.1,.1]],
        n===2?indigo:blend(cream,sand,.51),n===2?teal:cream,[i*.16,0,1]);
    }
    // El plumón más corto solapa la unión del cuello al bajar la cabeza.
    for(const d of sides) {
      const row=(x,y,z,w,h)=>[d*x,y,z,w,h];
      feather(body,[row(10,149,34,8,7),row(22,129,57,20,10),
        row(27,114,65,16,7),row(31,90,70,.15,.1)],blend(cream,sand,.55),silk);
      feather(body,[row(19,148,34,8,7),row(37,133,56,19,11),
        row(44,119,60,14,7),row(58,103,60,.1,.1)],indigo,aqua);
      feather(body,[row(42,112,25,8,6),row(50,90,35,9,6),
        row(54,80,40,7,5),row(46,66,47,.2,.1)],indigo,teal);
    }
    feather(body,[[0,149,25,10,10],[0,128,61,21,15],[0,112,70,17,8],[0,79,71,.1,.1]],
      sand,silk);
    // Bracitos separados del torso. El plumaje se abre a partir del codo
    // mientras los tres dedos se recogen siguiendo la muñeca.
    const arms=sides.map(d=>{
      const arm=bone('brazo '+d,body,[60*d,120,0]);
      const elbow=bone('codo '+d,arm,[91*d,82,6]);
      const palm=bone('palma '+d,elbow,[101*d,65,21]);
      const point=(x,y,z,w,h)=>[d*x,y,z,w,h];
      const weights=(_,p)=>[arm,elbow,smooth(p[1],110,65)];
      tube([point(46,125,-2,4,9),point(68,111,0,24,25),point(88,88,7,20,20),
        point(98,72,16,22,21),point(103,60,26,17,19),point(103,55,34,2,7)],
        [0,0,1],weights,(_,u)=>blend(teal,night,smooth(u,.36,.78)),0,20,4);
      for(let j=0;j<3;j++){
        const end=153-j*12;
        feather(weights,[point(66,128,2,12,10),point(91+j*2,113-j*11,5+j*5,18,14),
          point(124-j*5,95-j*11,0,13,9),point(end,92-20*j,-15,.1,.1)],
          indigo,j===1?frost:teal);
      }
      feather(weights,[point(64,127,11,7,10),point(75,115,22,17,11),
        point(95,102,25,11,8),point(111,83,27,.1,.1)],indigo,aqua);
      feather(weights,[point(80,100,21,5,6),point(89,90,31,13,8),
        point(104,79,41,11,6),point(119,72,41,.1,.1)],teal,frost);
      oval(palm,[d*101,58,27],[21,19,21],(_,u)=>blend(night,teal,.33*u**2));
      for(let j=-1;j<=1;j++){
        const x=103+10*j;
        tube([point(x,57,31,6,6),point(x,49,35,10,12),
          point(x+j*1.7,40+2*abs(j),39,8,7),point(x-4,33+4*abs(j),44,.14,.12)],
          [0,0,1],palm,(_,u)=>blend(night,aqua,smooth(u,.69,1)),4,12,3);
      }
      oval(palm,[d*88,57,40],[9,14,9],indigo,0,[-31,0,d*42],12);
      return (s,t,phase,launch,flap,fold)=>{
        const swing=sin(phase)*s.walk;
        const open=.052+.049*sin(t*2.7+.35*d)+.32*fold+.98*launch+.46*flap-.085*s.rest;
        arm.rotate(-.27*swing*d-.06*sin(2*t+d)+.18*s.pet,0,d*open);
        elbow.rotate(-.06+.068*cos(t*2.3+d)+.47*s.eat+.24*s.pet-.24*launch,
          -d*(.13+.14*s.pet),d*(.15*sin(t*1.94+d)+.27*flap));
        palm.rotate(.09*sin(t*2.5+d)+.08*s.pet,0,-d*.074);
      };
    });

    const legs=sides.map(d=>{
      const x=43*d;
      const hip=bone('cadera '+d,root,[x,53,0]);
      const toe=bone('apoyo '+d,root,[x,13,12]);
      const joints=(_,p)=>[hip,toe,smooth(p[1],49,17)];
      loft('y',[[x,12,9,5,7],[x,19,5,16,19],[x,35,0,23,23],
        [x-7*d,53,-5,24,26],[x-8*d,74,-9,.1,.2]],joints,
        (_,u)=>blend(night,indigo,u),0,16,3);
      for(let j=-1;j<=1;j++){
        const l=(y,z,w,h)=>[x+j*(11+z*.12),y,z-5*j*j,w,h];
        loft('z',[l(14,-18,3,2),l(14,1,12,12),l(12,21,13,11.8),
          l(11,31,10,10.7),l(9,39,.1,.1)],toe,
          (_,u)=>blend(ink,teal,smooth(u,.1,.92)*.55),0,12,2);
        tube([l(13,28,3,3),l(12,35,6.6,6),l(9,42,4,4),l(4,49,.1,.1)],
          [0,1,0],toe,(_,u)=>blend(sand,cream,smooth(u,.29,.88)),4,12,3);
      }
      for(let j=-1;j<=1;j++){
        feather(joints,[[x+6*j,54,9,5,6],[x+10*j,43,13,11,10],
          [x+14*j,35,19,9,5],[x+17*j,22+4*abs(j),22,.1,.1]],night,teal);
      }
      return (s,phase,drop,lift)=>{
        const step=d*sin(phase)*s.walk;
        const h=13*max(0,d*cos(phase))*s.walk+9*lift;
        hip.rotate(-.26*step,0,0,[0,-.7*drop,2*step]);
        toe.rotate(.081*h/10,0,0,[0,h,19*step+8*s.rest]);
      };
    });
    return mesh.finish(s=>{
      const {t,action:a,rest,pet,walk,lookX,lookY,eat}=s;
      const phase=2*PI*s.phase;
      const breath=sin(t*2.72);
      const launch=beat(a,.13,.8);
      const fold=beat(a,0,.26)+.65*beat(a,.69,.97);
      const flap=launch*sin((a-.13)*PI*7);
      const drop=13*fold+18*rest;
      root.rotate();
      body.rotate(.095*fold+.06*rest+.03*walk,.08*walk*sin(phase)+.023*sin(1.41*t),.025*sin(t*1.91),
        [0,2.1*breath+4*walk*abs(sin(phase))-drop,2*fold]);
      head.rotate(.11*lookY-.068-.086*pet+.21*rest+.13*fold+.068*eat,
        .46*lookX-.053*walk*sin(phase),.054*sin(t*1.49-.74)+.106*pet-.07*lookX,
        [0,1.3*sin(2.72*t-.64)-10*rest,1.5*pet]);
      eyes.forEach(fn=>fn(s));
      bill.rotate(.14*eat+.04*pet);
      horns.forEach(fn=>fn(s,t));
      crest.rotate(.072*sin(2.72*t-1.11)+.13*flap,.25*lookX,.09*sin(t*1.49-1.21));
      tail.rotate(-.063*breath+.21*launch+.12*fold-.21*rest,.136*sin(t*1.78),0);
      arms.forEach(fn=>fn(s,t,phase,launch,flap,fold));
      legs.forEach(fn=>fn(s,phase,drop,launch));
    });
  };
})();
