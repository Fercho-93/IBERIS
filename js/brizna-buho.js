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
  // Altura relativa del ala. La primera batida acelera al despegar, la
  // segunda deja paso al planeo y la última frena antes de posar las garras.
  // El salto corto y el ulular tienen tiempo para menos batidas.
  const flightStroke=[[0,-.32],[.125,1],[.21,-.91],[.337,.76],[.412,-.55],
    [.515,.11],[.62,.02],[.72,.87],[.798,-.62],[.885,.36],[1,0]];
  const hopStroke=[[0,-.23],[.16,.94],[.306,-.92],[.521,.47],[.62,-.21],
    [.734,.74],[.837,-.52],[.925,.22],[1,0]];
  const callStroke=[[0,0],[.207,-.66],[.477,1],[.694,-.54],[.84,.18],[1,0]];
  function stroke(keys,t){
    for(let i=1;i<keys.length;i++){
      const [end,b]=keys[i];
      if(t>end) continue;
      const [start,a]=keys[i-1];
      const u=max(0,(t-start)/(end-start));
      return a+(b-a)*u*u*(3-2*u);
    }
    return 0;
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
      const lash=bone('pestaña '+d,head,[d*39,201,87]);
      mark(lash,[[11,192,.1],[22,193,1.4],[36,196,2.4],[51,202,2.8],[64,211,1.75],[74,220,.1]]
        .map(([x,y,r])=>[x*d,y,r]),ink,3,3.55,16);
      const irisRoot=bone('iris '+d,lid,[d*39,201,87]);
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
      // El extremo del arco continúa en las plumas de la corona.
      mark(head,[[4,216,.3],[18,232,3.1],[36,246,3.5],[55,250,3.1],[72,251,.08]]
        .map(([x,y,w])=>[d*x,y,w]),gold,6,1.95);
      for(let j=0;j<3;j++){
        const x=d*(49+7*j),y=178+3.4*j;
        oval(head,[x,y,forehead(x,y)+1.8],[3.1-.4*j,2.1-.24*j,1.6],j?copper:ember,3,[0,d*28,22*d],10);
      }
      return (blink,tuck)=>{
        const wink=1-.909*blink;
        // Al dormirse sube el párpado inferior. El cuello se encarga
        // de orientar el disco facial, el ojo apenas se desplaza.
        const height=5*tuck-4*blink;
        lid.rotate(0,0,.26*d*blink,[d*1.25*blink,height,3.8*blink-15*smooth(blink,.81,.97)],[1-.032*blink,wink,1]);
        lash.rotate(0,0,0,[0,4*tuck,-9*(1-smooth(blink,.8,.91))]);
        irisRoot.rotate(0,0,0,[0,0,-18*smooth(blink,.64,.87)]);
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
    const jaw=bone('mandíbula',head,[0,184,90]);
    // El interior se extiende entre las dos valvas cuando ulula.
    tube([[0,190,92,4,2],[0,185,96,7.1,2.4],[0,180,97,5,1.9],[0,177,99,.1,.1]],
      [0,0,1],t=>[bill,jaw,smooth(t,.54,2.1)],(_,u)=>blend(ink,copper,.75*smooth(u,.33,.68)),3,12,3);
    tube([[0,187,90,5.6,2],[0,182,96,5.9,2.3],[0,178,100,4.1,1.7],[0,175,101,.1,.1]],
      [0,0,1],jaw,(_,u)=>blend(ink,copper,smooth(u,.37,.73)),4,16,3);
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
      return {ear,d};
    });

    // Capullo. El plumón arranca de la clavícula y abraza el vientre.
    loft('y',[[0,26,-9,.1,.1],[0,34,-8,37,35],[0,58,-4,57,51],
      [0,90,-2,63,59],[0,120,0,66,59],[0,148,3,56,46],[0,173,3,.1,.1]],
      body,([x,y,z])=>{
        const arc=y+abs(x)*.25-6*cos(Math.atan2(x,z)*8);
        const hue=blend(night,teal,smooth(y,28,119));
        return blend(hue,indigo,smooth(arc,114,124));
      },0,40,4);
    const fan=[];
    for(let i=-2;i<=2;i++){
      const n=abs(i);
      const vane=bone('timonera '+i,tail,[7*i,97,-35]);
      fan.push({vane,i});
      feather(vane,[[7*i,97,-35,7,9],[18*i,84,-58,22,10],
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
      const primaries=[];
      for(let j=0;j<3;j++){
        const end=153-j*12;
        const primary=bone('remera '+d+' '+j,elbow,[d*(91+j*2),113-j*11,5+j*5]);
        primaries.push(primary);
        feather((_,p)=>[arm,primary,smooth(abs(p[0]),73,111)],
          [point(66,128,2,12,10),point(91+j*2,113-j*11,5+j*5,18,14),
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
      return {d,arm,elbow,palm,primaries};
    });

    const legs=sides.map(d=>{
      const x=43*d;
      const hip=bone('cadera '+d,root,[x,53,0]);
      const toe=bone('apoyo '+d,root,[x,0,20]);
      const joints=(_,p)=>[hip,toe,smooth(p[1],49,17)];
      loft('y',[[x,12,9,5,7],[x,19,5,16,19],[x,35,0,23,23],
        [x-7*d,53,-5,24,26],[x-8*d,74,-9,.1,.2]],joints,
        (_,u)=>blend(night,indigo,u),0,16,3);
      for(let j=-1;j<=1;j++){
        const l=(y,z,w,h)=>[x+j*(11+z*.12),y,z-5*j*j,w,h];
        // Aplanar la base de las almohadillas en el plano de contacto.
        loft('z',[l(14,-18,3,2),l(14,1,12,12),l(12,21,13,11.8),
          l(11,31,10,10.7),l(9,39,.1,.1)],toe,
          (_,u)=>blend(ink,teal,smooth(u,.1,.92)*.55),0,12,2,
          ([u,v,w])=>[u,max(0,v),w]);
        tube([l(13,28,3,3),l(12,35,6.6,6),l(9,42,4,4),l(4,49,.1,.1)],
          [0,1,0],toe,(_,u)=>blend(sand,cream,smooth(u,.29,.88)),4,12,3);
      }
      for(let j=-1;j<=1;j++){
        feather(joints,[[x+6*j,54,9,5,6],[x+10*j,43,13,11,10],
          [x+14*j,35,19,9,5],[x+17*j,22+4*abs(j),22,.1,.1]],night,teal);
      }
      return {d,hip,toe};
    });
    return mesh.finish(s=>{
      const {t,action:a,rest,pet,walk=0,lookX,lookY,eat}=s;
      const hip=s.hipFold??smooth(rest,0,.63);
      const fold=s.chestFold??smooth(rest,.23,.82);
      const tuck=s.tuck??smooth(rest,.56,1);
      const awake=1-tuck, swing=s.stride??sin(2*PI*s.phase)*walk;
      const breath=s.breath??sin(t*2.53);
      const {kind,prick=0,listen=0,stretch=0,ruffle=0,turn=0,shake=0,sway=0,earAim=0,
        hit=0,guard=0,dodge=0,joy=0,concern=0,lean=0,tilt=0,load=0,ready=0}=s;
      const bob=s.expression?.chew??eat*sin(t*13);
      const watch=(s.investigate??0)*(1-eat);

      // La salida, el planeo y la recogida se sincronizan con el arco del
      // vuelo, independientemente de los fotogramas que dure la travesía.
      const flying=kind==='vuelo', play=kind==='jugar';
      const f=flying||play?s.airTime??a:a;
      const jump=play?(s.jump??beat(f,.16,.82)):0;
      const glide=flying?beat(f,.345,.714):0;
      const brake=flying?beat(f,.608,.95):play?beat(f,.55,.935):0;
      const lift=flying?(s.flight??0):jump;
      const show=!kind || kind==='especial';
      const reach=show?beat(a,.18,.81):0;
      const peck=kind==='basico'?beat(a,.24,.72):0;
      const spread=s.spread??beat(f,0,1);
      const wing=flying||play?spread+(1-spread)*beat(f,0,flying?.255:.306)
        :show?smooth(a,.05,.35)*smooth(a,.96,.6):0;
      const dip=flying||play?s.compression??0:beat(a,0,.27)+.6*beat(a,.67,.99);
      const compress=min(1,dip+.58*guard+.55*hit+.25*dodge+.22*watch);
      const {touchRoll=0,touchPitch=0,touchDrop=0}=s;
      const drop=21*hip+(1-hip)*(16*compress+8*concern)-5*stretch+7*touchDrop;
      const keys=flying?flightStroke:play?hopStroke:callStroke;
      const delay=flying?.023:play?.033:.048;
      const flap=wing && wing*stroke(keys,f);
      const trailing=wing && wing*stroke(keys,f-delay);
      // En la recuperación se recoge el ala desde el codo. La muñeca
      // vuelve a extender las remeras antes del golpe descendente.
      const recover=(flying||play) ? smooth(flap-trailing,.015,.51)*(1-.7*brake) : 0;
      const still=awake*(1-wing);
      // Durante el pivote manda la garra que sostiene el peso. El balanceo
      // de reposo y la inclinación de vuelo ceden para no vencer ese apoyo.
      const pivot=turn*still;
      const shift=sway*still*(1-walk);
      const bank=.09*turn-.064*pivot+.063*lift*sin(2*PI*f)+.064*dodge+.041*load+.038*shift;
      const nod=(flying?.5:.29)*lift-.24*brake+.15*compress+.15*peck+.055*fold;
      // Al tomar tierra el pecho avanza sobre las garras mientras ceden
      // las caderas. Las manos terminan de recogerse después del contacto.
      const landing=(flying||play) && f>.5 ? dip:0;
      // La caja torácica se ensancha durante la inspiración. El apoyo
      // cambia debajo del cuello sin arrastrar el disco facial al mismo ritmo.
      const inhale=breath*(1-.54*wing);
      const gaze=lookX*awake;
      const aim=earAim*awake;
      const bounce=2.8*load*load;
      const neck=(flying||play?13*dip:0)-9*compress-.68*bounce+2.3*trailing;

      root.rotate();
      body.rotate(nod+.063*ruffle+.045*eat-.097*hit-.034*stretch+.045*ready+.08*touchPitch,
        .08*swing+.05*pivot+.045*gaze+.021*shift+.09*shake+.13*dodge,
        -.064*lean-bank-.08*touchRoll,
        [5*lean+9*dodge+8*load+5*shift-1.6*touchRoll,1.43*inhale+bounce-drop-3*trailing+4*prick-4*ready,
          5*watch+6*peck-5*fold+7*landing],[1+.012*inhale,1+.008*inhale,1+.016*inhale]);

      // Contrarrotación del cuello. El disco facial sigue el punto de
      // interés mientras el esternón bascula bajo las alas.
      head.rotate(.135*lookY*awake-.065-.112*pet+.39*tuck+.078*fold+.08*bob+.156*peck
        +.11*concern+.098*watch-.078*prick-.15*stretch-.87*nod-.012*inhale,
        .59*gaze-.053*swing-.55*tuck+.12*shake-.08*turn-.018*shift,
        .163*pet-.071*gaze+.124*tuck+.83*bank+tilt+.084*shake+.093*aim,
        [-4*tuck-3*shift+3*aim-4*load,neck+.29*inhale-25*fold-19*tuck-5*bob+7*stretch,
          4*pet+11*peck+10*reach+6*watch+4*eat]);
      eyes.forEach(fn=>fn(max(s.blink,tuck,.65*ruffle),tuck));
      const opening=max(reach,s.expression?.jaw??eat);
      bill.rotate(.055*pet-.21*opening,0,0,[0,2.7*opening,0]);
      jaw.rotate(.38*opening,0,0,[0,-2.9*opening,1.1*opening]);
      for(const {ear,d} of horns) {
        const flick=listen*(.16+.085*d*gaze)+.11*ruffle*sin(t*16+d)+.16*max(0,d*aim);
        ear.rotate(.22*fold-.12*prick+.19*lift+.082*trailing-.07*flick,.105*d*shake+.14*aim,
          -d*(.028*inhale+.03*d*shift+.19*pet+.63*fold+.24*hit-flick+.18*concern));
      }
      crest.rotate(.051*inhale+.28*lift-.12*brake+.09*trailing+.41*tuck,.25*gaze,
        .04*sin(t*1.49-1.21)*still-.13*shake-.12*turn+.18*pet-.16*aim);
      tail.rotate(-.039*inhale-.14*lift+.16*brake+.075*compress-.074*tuck-.055*trailing,
        .14*shift+.078*gaze+.27*turn-.05*pivot-.135*shake,bank);
      for(const {vane,i} of fan) {
        vane.rotate(.038*abs(i)*flap,-i*(.18*brake+.088*wing+.052*ruffle-.038*fold),0);
      }
      // El hombro acompaña la garra opuesta. El codo y la palma siguen
      // la zancada ya amortiguada por el actor, sin memoria en la malla.
      const stepLead=s.steps?.[0]?.z!=null && s.steps[1]?.z!=null
        ? walk*IB.clamp((s.steps[1].z-s.steps[0].z)/45,-1,1) : swing;
      const trail=still*swing;
      const sweep=.15*still*stepLead+.06*trail-.043*shift;
      for(const {d,arm,elbow,palm,primaries} of arms) {
        // El codo y las remeras invierten el golpe más tarde que el hombro.
        // En vuelo recto hay un pequeño desfase, al virar se inclina el ala.
        const down=flap+d*(.57*bank*wing+.046*glide*sin(s.flap??t*12));
        const late=trailing-.25*d*bank*wing;
        const flexion=down-late;
        const fanOut=wing+.39*ruffle+.52*stretch;
        const open=.061+.04*inhale+.88*fanOut+.62*down+.17*brake+.085*walk*still
          +.21*compress-.22*fold+.064*joy+.086*prick+.13*peck+d*(.061*turn-.11*pivot-.065*shift);
        // Frenar el hombro al final de la subida deja espacio al disco
        // facial. Las remeras continúan el arco por encima de la mano.
        const high=flying||play ? max(0,open-.86):0;
        const raise=open-high*high/(.6+high);
        arm.rotate(d*sweep-.63*fold-.35*guard-.13*pet-.27*eat-.15*ready-.14*flexion,
          d*(.25*glide-.27*brake-.51*fold+.072*down-.24*guard+.14*flexion),d*raise);
        elbow.rotate(-.075+.037*inhale-.28*eat-.22*pet-.38*fold-.63*guard-.15*flexion
          +d*(.14*trail-.08*pivot)-.17*landing
          -.37*reach-.17*peck-.27*ready,-d*(.125+.14*pet+.31*fold+.16*eat+.25*guard),
          d*(.05*d*shift+.29*late-.24*fanOut-.19*fold-.21*recover));
        palm.rotate(.048*inhale-.16*pet-.21*fold+.06*bob+.15*late+d*(.14*trail-.12*pivot)-.14*landing,
          d*.24*recover,-d*(.074+.15*guard+.14*recover));
        primaries.forEach((vane,j)=>{
          const flex=wing && wing*stroke(keys,f-delay*(1.55+.21*j));
          // La lámina que permanecía solapada en reposo sale al desplegar.
          vane.rotate(.14*flex,d*(.15*wing-.2*brake+.18*flexion+.21*recover)-.09*pivot,
            d*(.16*flex+.089*(1-j)*fanOut*(1-.65*recover)-.19*wing),
            [0,0,0],[1+.49*wing-.18*max(0,flexion),1,1]);
        });
      }
      for(const {d,hip:thigh,toe} of legs) {
        // Las garras se recogen una vez en el aire y se presentan antes
        // del contacto. La flexión al tomar tierra la absorben las caderas.
        const pad=s.steps?.[d<0?0:1];
        const step=pad?0:d*swing;
        const gather=smooth(lift,.047+.024*d,.65+.054*d);
        // En el claro el apoyo conserva el escalonamiento de las garras.
        // En el visor el gesto completo vuelve al centro sin cambiar de base.
        const land=flying?beat(f,.667+.008*d,.883):play?beat(f,.59+.01*d,.821):0;
        const x=pad?.x??0;
        const z=(pad?.z??19*step)-23*gather+(flying && pad?11:15+3*d)*land;
        const y=(pad?.y??13*max(0,d*cos(2*PI*s.phase))*walk)+22*gather+3*land;
        thigh.rotate(-.24*step+.21*gather,0,0,[.24*x+2.7*shift,-.71*drop+.24*y-1.6*d*shift,.26*z+3*landing]);
        toe.rotate((pad?.pitch??.16*max(0,d*cos(2*PI*s.phase))*walk)+.47*gather-.09*land,
          pad?.yaw??0,0,[x,y,z]);
      }
    });
  };
})();
