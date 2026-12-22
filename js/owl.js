(function () {
  const {sin,cos,abs,PI}=Math;
  const {quat:q}=glMatrix;
  const sides=[-1,1];
  const walnut=[57,43,51],cream=[255,244,213],copper=[178,117,77];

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
    const leading=blend(coat,copper,.16);
    const row=(x,h,z,depth,thick)=>pos(x,h,z).concat(depth,thick);
    loft('x',[row(-31,0,0,.2,.2),row(-15,0,-1,48,25),row(23,9,-3,75,31),
      row(63,13,-2,79,31),row(101,14,2,68,30),row(145,9,10,52,22),
      row(187,3,16,30,13),row(212,1,18,.2,.2)],attach,
      p=>blend(leading,walnut,smooth(abs(p[0]),118,217)*.74),8,36,5);
    function feather(start,end,width,base,tip,stripe) {
      const rows=[0,.24,.55,.819,.947,1].map((u,i)=>{
        const x=start[0]+u*(end[0]-start[0]);
        const h=start[1]+u*(end[1]-start[1])+6*sin(u*PI);
        const z=start[2]+u*(end[2]-start[2]);
        const w=width*[.5,.96,1,.854,.582,.01][i];
        return pos(x,h,z).concat(w,w*.32);
      });
      tube(rows,[0,1,0],attach,(_,u,a)=>{
        const t=u-.055*sin(a*2*PI);
        let shade=blend(base,tip,smooth(t,.54,.91));
        if(stripe) shade=blend(shade,[255,203,125],smooth(t,.5,.598)*smooth(t,.726,.657)*.85);
        return shade;
      },0,14,3);
    }
    // El borde de las coberteras cubre las raíces de las primarias.
    for(let i=0;i<8;i++) {
      const f=i/7, length=131+111*sin(1.56*f)+age*9;
      feather([22+f*62,1,-37+64*f],[length,-6+5*f,-115+154*f],22,coat,walnut,true);
    }
    return (s,pitch)=>{
      const u=s.spread, fold=1-u, wave=sin(s.flap);
      const clearance=smooth(s.flight/s.size,.008,.126);
      const r=q.create();
      q.rotateX(r,r,.74*fold-pitch-.148*u);
      q.rotateZ(r,r,d*((-1.459+.036*s.breath+.076*s.listen+.105*s.pet+.285*s.stretch+.42*s.ruffle)*fold+u*(.57*wave*clearance+.54*(1-clearance))));
      const length=(.642+.078*age)*fold+u;
      arm.pose(r,[d*fold*7,9*u,0],[length,1,.818+.182*u]);
      elbow.rotate(0,-d*.074*fold,d*(.011*fold+.16*u*sin(s.flap-.31)));
      wrist.rotate(0,d*.12*fold,d*(-.246*fold+u*(.34*sin(s.flap-.84)-.102)));
      fan.rotate(-.16*cos(s.flap)*u,0,d*.15*u*sin(s.flap-1.2));
    };
  }

  function owlFace(mesh,head,age,coat) {
    const {bone,portrait,mound,blend,smooth,tube}=mesh;
    const [,y,z]=head.pivot;
    const scale=1-.094*age;
    const pos=(a,b,c)=>[scale*a,y+scale*b,z+scale*c];
    portrait(head,head.pivot,[153*scale,131*scale,124*scale],13,[
      [-1,0,0],[-.95,.36,.359],[-.826,.636,.611],[-.601,.851,.811],
      [-.371,.962,.94],[-.13,1.008,1],[.12,.997,.985],[.356,.944,.936],
      [.58,.839,.832],[.797,.655,.661],[.935,.394,.411],[1,0,0]
    ],(x,h)=>.105*mound(x-.413,h+.092,.471,.55)-.119*mound(x-.42,h+.054,.316,.329)
      +.117*mound(x-.42,h+.054,.22,.266)+.071*mound(x,h+.21,.16,.37));
    const beak=bone('pico',head,pos(0,-36,116));
    const lower=bone('mandíbula',beak,pos(0,-45,122));
    function row(h,b,a,r) {return pos(0,h,b).concat(a*scale,r*scale);}
    const amber=blend([241,143,43],[161,99,53],age);
    tube([row(-21,113,8,6),row(-29,129,16,19),row(-38,139,14,18),
      row(-48,145,10,12),row(-63,142,.15,.15)],[1,0,0],beak,
      (_,t)=>blend(amber,[84,42,27],smooth(t,.21,.9)),7,24,5);
    tube([row(-42,109,11,8),row(-45,124,12,10),row(-48,133,10,10),row(-53,140,.18,.18)],
      [1,0,0],lower,[93,44,32],7,18,4);
    const crests=sides.map(d=>{
      const crest=bone('penacho '+d,head,pos(d*88,83,-6));
      const tuft=(x,h,b,a,r)=>pos(x*d,h,b).concat(a*scale,r*scale);
      for(let i=0;i<2;i++) {
        const rise=15*age-21*i;
        tube([tuft(52+7*i,69-16*i,32-18*i,28,27),tuft(78+10*i,93-10*i,15-17*i,31,32),
          tuft(109+i*9,117+rise*.4,-9-i*11,31,25),
          tuft(134+i*14,139+rise*.88,-28-i*11,18,13),
          tuft(152+i*18,177+rise,-46-i*18,.15,.15)],[0,0,1],crest,(_,u,a)=>{
            const down=blend(coat,walnut,smooth(u,.2,.72));
            const band=smooth(sin(a*PI*2),.49,.77)*smooth(u,.9,.57);
            return blend(down,i?copper:cream,band);
          },0,22,4);
      }
      return s=>crest.rotate(-s.listen*.15,0,-d*(.023+.26*s.tuck+.16*s.pet+.144*s.listen));
    });
    return s=>{
      crests.forEach(fn=>fn(s));
      beak.rotate(.077*s.chew*sin(s.actionTime*19));
      lower.rotate(.24*s.chew*(1+sin(s.actionTime*19))+.47*s.pet+.2*s.jump);
    };
  }

  function foot(mesh,root,d) {
    const {loft,bone,oval,blend}=mesh;
    const x=d*46, ankle=bone('tarso '+d,root,[x,76,-2]);
    const toes=bone('garra '+d,ankle,[x,21,15]);
    oval(ankle,[x,54,1],[29,40,31],[207,137,76],0,[-10,0,0],24);
    for(let i=-1;i<=1;i++) {
      const row=(z,y,a,b)=>[x+i*(15+.155*z),y,z+3-i*i*8,a,b];
      loft('z',[row(-23,17,1,1),row(-8,17,14,16),row(15,18,16,18),
        row(43,15,14,15),row(61,11,10,10),row(68,6,.22,.22)],toes,
        (_,u)=>blend([244,151,46],[139,58,27],u**4),0,16,4);
    }
    return s=>{
      const u=s.spread;
      ankle.rotate(1.399*u,0,0,[0,51*u,-33*u]);
      toes.rotate(.895*u);
    };
  }

  IB.owl3D=stage=>{
    const mesh=IB.animalMesh(),{bone,loft,tube,smooth,blend}=mesh;
    const age={cria:0,joven:.55,adulto:1}[stage];
    const y=145+19*age, h=270+age*35;
    const root=bone('raíz',null,[0,0,0]);
    const body=bone('esternón',root,[0,y,0]);
    const neck=bone('cuello',body,[0,h-66,9]);
    const head=bone('cráneo',neck,[0,h,36]);
    const tail=bone('rectrices',body,[0,124,-77]);
    const coat=blend([147,101,77],[86,69,72],age);
    loft('y',[[0,24,-19,1,1],[0,32,-21,56,52],[0,61,-17,93,82],
      [0,104,-12,113,102],[0,y,-4,120,110],[0,y+54,0,109,96],
      [0,h-14,6,75,69],[0,h+21,18,1,1]],t=>[body,neck,smooth(t,5,7)],
      p=>{
        const pale=smooth(p[2],-24,28)*smooth(abs(p[0]),113,90);
        return blend(coat,cream,pale);
      },4,48,5);
    for(let i=-2;i<=2;i++) {
      const z=abs(i)*9;
      tube([[i*9,132,-57,22,10],[i*16,109,-93,25,11],[i*20,73,-138+z,24,10],
        [i*22,46+z,-164+z,19,9],[i*23,36+z,-173+z,.17,.17]],
        [0,1,0],(_,p)=>[body,tail,smooth(p[2],-61,-132)],(_,u)=>{
          const band=smooth(u,.39,.5)*smooth(u,.66,.54);
          return blend(walnut,[243,177,96],band);
        },0,14,3);
    }
    const animateHead=owlFace(mesh,head,age,coat);
    const wings=sides.map(d=>wing(mesh,body,d,y+41,age,coat));
    const feet=sides.map(d=>foot(mesh,root,d));
    return mesh.finish(s=>{
      const u=s.spread;
      const sink=23*s.tuck+16*s.compression+7*s.pet+7*s.concern-9*s.stretch-6*s.prick;
      const pitch=.948*u+.12*s.investigate;
      body.rotate(pitch,0,.03*sin(2*s.t)*u,
        [0,-sink+3*s.breath+5*u*sin(s.flap),0],[1+.02*s.breath,1,1]);
      const turn=IB.clamp(s.head-s.yaw,-2.36,2.36);
      neck.rotate(-pitch+.08*s.tuck,0,0,[0,-s.tuck*23,0]);
      const gaze=.2*s.guard-.137*s.strike+.227*s.pitch+.342*s.investigate+.095*s.tuck-.12*s.pet-.11*s.stretch+.121*s.ruffle*cos(12*s.t)+.115*s.chew*sin(s.actionTime*19);
      head.rotate(gaze-.067,turn+.117*s.strike+s.shake*.2,.154*s.listen+1.63*s.tilt-.182*s.pet-.139*s.lean*s.pet+.032*sin(s.t*1.65),[0,0,0]);
      s.face=head.at();
      animateHead(s);
      tail.rotate(-.43*u+.036*sin(3*s.t)+.384*s.tuck,0,.083*sin(s.t)+.18*s.ruffle);
      feet.forEach(fn=>fn(s));
      wings.forEach(fn=>fn(s,pitch));
    });
  };
})();
