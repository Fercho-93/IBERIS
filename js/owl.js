(function () {
  const {sin,cos,PI}=Math;
  const mix=(a,b,u)=>a+(b-a)*u;
  const dark=[53,36,29],ink=[24,17,17],gold=[187,127,68],buff=[233,198,150],ivory=[248,231,201];

  // El raquis, los bordes de las barbas y las barras de cada pluma
  // comparten la articulación del ala a la que pertenecen.
  function wing(mesh,body,d) {
    const {bone,loft,oval}=mesh;
    const shoulder=bone('húmero'+d,body,[d*68,222,10]);
    const elbow=bone('cúbito'+d,shoulder,[d*132,222,3]);
    const wrist=bone('carpo'+d,elbow,[d*202,231,16]);
    const fan=bone('primarias'+d,wrist,[d*217,226,11]);
    loft('x',[[48,212,1,44,32],[85,222,2,43,33],[135,221,-4,45,24],
      [181,228,12,40,17],[213,227,11,35,13],[251,215,5,13,6],[270,209,3,1,1]]
      .map(([x,...row])=>[d*x,...row]),t=>t<2.8 ? [shoulder,elbow,IB.clamp(t-1,0,1)] :
        [elbow,wrist,IB.clamp(t-2.8,0,1)],gold,4,22,4,3);
    function feather(joint,x,y,z,length,width,sweep,index) {
      const rows=[0,.18,.5,.81,.94,1].map((u,i)=>[
        d*(x+length*u),y-13*u*u,z-sweep*u*u,
        width*[.52,.94,1,.87,.49,.01][i],4*(1-u*.86)
      ]);
      loft('x',rows,joint,(_,u,a)=>{
        const stripe=sin(u*PI*9+1.6*cos(a*PI*2)+index*.4);
        return u>.95 || stripe<-.24 ? dark : stripe>.77 ? buff : gold;
      },4,10,5);
    }
    for(let i=0;i<10;i++)
      feather(fan,192+i*2,220+i,12+i*2,84+68*sin(.24*i),24,137-14*i,i);
    for(let i=0;i<10;i++)
      feather(i<5?shoulder:elbow,60+i*12,217+i*.4,-6,57+i*2,33,115+i*2,i);
    for(let j=0;j<3;j++) for(let i=0;i<10;i++) {
      const x=75+i*14;
      oval(i<4?shoulder:i<8?elbow:wrist,[x*d,206+j*8+i*1.1,-48+j*22],[15,9,38],
        (i+j)%3===0?buff:gold,4,[-12,-d*32,0],10);
    }
    return s=>{
      const u=s.spread, flap=sin(s.flap)*u;
      // Compensar la inclinación del esternón durante el planeo.
      const pitch=1.08*u;
      const r=glMatrix.quat.create(), q=glMatrix.quat;
      q.rotateX(r,r,-pitch);
      q.rotateY(r,r,d*mix(1.71,.04,u));
      q.rotateZ(r,r,d*mix(-.86,.52*flap,u));
      q.rotateX(r,r,-1.53*(1-u)-.38*u);
      shoulder.pose(r,[d*19*(1-u),0,0],[.68+.32*u,1,.61+.39*u]);
      elbow.rotate(0,-d*.13*(1-u),d*(.11+.18*flap));
      wrist.rotate(0,d*(1-u)*.13,d*(-.31+sin(s.flap-.65)*.32*u));
      fan.rotate(-.16*cos(s.flap)*u,0,d*.09*flap,undefined,[1,1,.55+.45*u]);
    };
  }

  IB.owl3D=stage=>{
    const mesh=IB.animalMesh(),{bone,loft,oval}=mesh;
    const root=bone('raíz',null,[0,0,0]);
    const body=bone('esternón',root,[0,174,0]);
    const neck=bone('cuello',body,[0,251,26]);
    const head=bone('cráneo',neck,[0,306,39]);
    const beak=bone('pico',head,[0,279,116]);
    const tail=bone('rectrices',body,[0,132,-64]);
    const age={cria:0,joven:.55,adulto:1}[stage];
    const sides=[-1,1];
    loft('y',[[0,42,-25,3,3],[0,59,-35,52,48],[0,87,-23,76,71],[0,145,-9,94,89],
      [0,203,3,99,94],[0,255,15,84,78],[0,284,29,55,50],[0,307,31,2,2]],
      body,p=>p[2]>10?buff:gold,4,42,5,8);
    // Filas solapadas del peto y estrías centrales.
    for(let j=0;j<8;j++) for(let i=-5;i<=5;i++) {
      const a=i*.247+(j%2)*.12+.05*sin(i*7+j*3), y=86+j*21+6*sin(3*i+j*14);
      const radius=89-((y-173)/20)**2;
      const point=[radius*sin(a),y,cos(a)*radius+(y-173)*.18];
      oval(body,point,[15,26,8],(i+j)%4?buff:ivory,4,[-12,a*57,0],10);
      oval(body,[point[0]+sin(a)*6,y+5,point[2]+cos(a)*7],[2+(j%3),12+j*1.35,3],
        dark,4,[-12,a*57,-a*13],8);
    }
    for(let i=-4;i<=4;i++) {
      oval(tail,[i*12,97,-105],[14,78,7],i%2?dark:gold,4,[37,0,i*3],12);
    }
    oval(head,[0,309,38],[108,90,90],gold,4,undefined,40,7);
    const parts=[];
    for(const d of sides) {
      const ear=bone('penacho'+d,head,[d*59,365,45]);
      const eye=bone('ojo'+d,head,[d*42,311,125]);
      const leg=bone('tarso'+d,root,[d*39,95,-5]);
      const foot=bone('garra'+d,leg,[d*39,24,12]);
      // Disco facial, ceja, arco superciliar, iris y córnea.
      oval(head,[d*44,305,96],[58,69,32],dark,4,[0,18*d,d*8],30,10);
      oval(head,[d*43,304,102],[54,65,29],buff,8,[0,17*d,d*9],32,8);
      oval(eye,[d*41,311,124],[30,29,12],ink,2,[0,15*d,0],24,2);
      oval(eye,[d*42,311,128],[24,24,12],[244,126,17],5,[0,12*d,0],28);
      oval(eye,[d*44,312,134],[15,16,9],ink,7,[0,12*d,0],22);
      oval(eye,[d*44-4,320,143],[3,3,3],ivory,10);
      oval(eye,[d*44+5,315,144],[1.4,1.4,1.4],ivory,10);
      oval(head,[d*39,344,119],[48,11,12],buff,4,[0,15*d,19*d],18,4);
      for(let i=0;i<5;i++)
        oval(ear,[d*(65+i*4),367+i*4,50-i*7],[14,44+age*9,8],i%2?dark:gold,4,
          [-17,0,-d*(41-i*4)],12,4);
      oval(leg,[d*39,65,-5],[27,48,29],buff,4,[-9,0,0],16,6);
      oval(foot,[d*39,24,12],[20,15,23],gold,6);
      for(let i=-1;i<=1;i++) {
        const x=d*39+i*17, z=53-i*i*8;
        oval(foot,[x,16,30],[10,10,25],buff,6,[0,i*18,0],12);
        loft('z',[[x,15,z-9,8,7],[x,15,z,7,8],[x,11,z+10,4,5],[x,2,z+16,.1,.1]],foot,ink,6,10,3);
      }
      parts.push({d,ear,eye,leg,foot,flap:wing(mesh,body,d)});
    }
    loft('y',[[0,249,139,1,1],[0,266,135,12,12],[0,282,123,18,23],[0,308,113,6,9]],
      beak,[56,50,45],6,22,4);
    return mesh.finish(s=>{
      const u=s.spread;
      const sink=30*s.tuck+19*s.compression+7*s.pet+(s.weak?12:0);
      body.rotate(1.08*u+.07*s.investigate,0,.03*sin(2*s.t)*u,
        [0,-sink+3*s.breath,0],[1+.02*s.breath,1,1]);
      const turn=IB.clamp(s.head-s.yaw,-2.36,2.36);
      neck.rotate(-.93*u+.28*s.tuck+.12*s.pitch,turn*.34,s.shake*.14);
      const size=1.08-.08*age;
      head.rotate(.13*s.pitch+.32*s.chew+.14*s.tuck,turn*.66,.12*s.listen-.16*s.pet,
        [0,-s.tuck*15,0],[size,size,size]);
      beak.rotate(.12*sin(s.actionTime*22)*s.chew);
      tail.rotate(-.43*u+.05*sin(3*s.t)+.43*s.tuck,0,.1*sin(s.t));
      for(const {d,ear,eye,leg,foot,flap} of parts) {
        ear.rotate(-.2*s.listen,0,d*(.24*s.tuck-.14*s.listen));
        eye.rotate(0,0,0,undefined,[1,1-.98*s.blink,1]);
        leg.rotate(1.42*u,0,0,[0,46*u,0]);
        foot.rotate(.42*u);
        flap(s);
      }
    });
  };
})();
