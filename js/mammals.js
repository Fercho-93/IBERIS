(function () {
  const {vec3:v,mat4:m}=glMatrix;
  const {sin,cos,abs,PI,sqrt}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const black=[29,20,19], cream=[246,223,185], nose=[60,43,39];
  const sides=[-1,1];

  function headDetails(mesh,head,bull,growth,coat) {
    const {bone,loft,oval}=mesh;
    const [,y,z]=head.pivot;
    const pos=(a,b,c)=>[a,y+b,z+c];
    const parts=[];
    const jaw=bone('mandíbula',head,pos(0,-17,13));
    const snout=bull ? [102,80,69] : cream;
    if (bull) {
      loft('z',[
        [0,y,z-55,1,1],[0,y+6,z-29,53,60],[0,y+5,z+4,62,69],
        [0,y-1,z+29,55,61],[0,y-13,z+48,39,48],[0,y-28,z+65,34,32],
        [0,y-36,z+81,32,21],[0,y-36,z+88,1,1]
      ],head,coat,3,36,4,3);
      oval(head,pos(0,-35,76),[38,24,22],snout,6);
      oval(jaw,pos(0,-51,62),[31,14,30],coat,3);
      oval(head,pos(0,-50,81),[30,3,13],black);
      for(let i=-5;i<=5;i++)
        oval(head,pos(i*6,56,22-abs(i)*2),[10,14,19],coat,3,[22,0,-i*6],12,5);
    } else {
      loft('z',[
        [0,y,z-57,1,1],[0,y+2,z-42,46,49],[0,y+5,z-13,61,60],
        [0,y+3,z+18,59,57],[0,y,z+37,48,47],[0,y-6,z+49,32,32],
        [0,y-14,z+57,17,20],[0,y-19,z+63,1,1]
      ],head,coat,9,40,4,3.8);
      oval(head,pos(0,-10,49),[17,23,17],coat,9,[24,0,0]);
      oval(jaw,pos(0,-39,43),[23,12,23],cream,2);
      oval(head,pos(0,-33,54),[24,3,18],black);
      loft('y',[[0,y-27,z+72,1,1],[0,y-19,z+73,12,6],[0,y-14,z+71,12,5],
        [0,y-13,z+70,1,1]],head,[103,57,51],6);
    }
    for(const d of sides) {
      const ear=bone('oreja'+d,head,pos(d*(bull?51:36),bull?32:43,-6));
      const eyePos=pos(d*(bull?48:26),bull?9:6,bull?35:49);
      const eye=bone('ojo'+d,head,eyePos);
      const rot=[0,d*(bull?50:22),d*8];
      function lens(depth,r,color,id) {
        const a=rot[1]*PI/180;
        oval(eye,[eyePos[0]+sin(a)*depth,eyePos[1],eyePos[2]+cos(a)*depth],r,color,id,rot,20);
      }
      const iris=bull?8:11;
      oval(head,eyePos,[iris+6,iris+3,4],bull?coat:cream,2,rot,22,1);
      lens(2,[iris+4,iris*.88,5],black,7);
      lens(5,[iris,iris*.71,3],bull?[147,85,36]:[218,152,57],5);
      lens(7,[bull?6:5,bull?3.5:6,2],black,7);
      oval(eye,[eyePos[0]+(bull?5:3)*d-2,eyePos[1]+3,eyePos[2]+7],[1.7,1.7,1.7],[255,252,238],10);
      if (bull) {
        oval(head,pos(d*19,-34,94),[9,6.5,4],black,7,[0,d*21,d*22]);
        oval(head,pos(d*44,23,34),[19,10,12],coat,3,[0,d*38,d*16],18,3);
        oval(ear,pos(d*78,24,-6),[36,15,7],coat,3,[0,0,-d*17],20,3);
        oval(ear,pos(d*82,23,-1),[25,10,4],[101,64,52],2,[0,0,-d*17]);
        const horn=([x,h,l,r])=>pos(d*(46+(x-46)*growth),42+(h-42)*growth,l*growth)
          .concat(r*(.35+.65*growth),r*(.35+.65*growth));
        loft('x',[[43,42,0,16],[57,46,1,19],[79,50,5,15],[94,61,13,11],
          [99,78,26,7],[97,94,38,3],[93,103,44,.1]].map(horn),head,
          (_,t)=>[226,200,158].map(c=>c*(.5+.5*sin(Math.min(1,t*3)*PI/2))*(1-.82*t**5)),6,24,4);
      } else {
        // Patillas en capas, pinceles auriculares y vibrisas.
        oval(head,pos(d*48,-20,10),[18,46,31],cream,2,[12,0,d*16],22,12);
        oval(head,pos(d*50,-14,22),[11,39,19],[58,35,23],2,[17,0,d*19],18,9);
        oval(head,pos(d*41,-15,36),[15,31,15],cream,2,[15,0,d*22],18,9);
        oval(head,pos(d*42,8,36),[16,4,6],black,2,[0,d*32,d*17],16,2);
        oval(head,pos(d*29,18,42),[20,5,9],coat,9,[0,d*23,d*11],18,2);
        oval(head,pos(d*18,-4,54),[2,12,3],black,2,[0,d*13,d*17]);
        oval(head,pos(d*16,-24,55),[19,13,18],cream,2);
        for(let i=0;i<6;i++) {
          const h=-23+(i%3)*4;
          loft('x',[pos(d*(15+i),h,68).concat(.65,.65),pos(d*52,h+3-i,76-i).concat(.42,.42),
            pos(d*(72+i*4),h+9-i*6,66-i*2).concat(.05,.05)],head,i%3?cream:black,0,5,3);
        }
        loft('y',[[d*33,y+34,z-4,25,22],[d*40,y+54,z-7,24,18],[d*47,y+76,z-11,14,10],
          [d*51,y+91,z-15,2,2]],ear,(_,u,a)=>a<.45 && a>.07 && u<.79?[163,95,72]:black,2,20,4,4);
        for(let i=-2;i<=2;i++)
          loft('y',[[d*(50+i),y+82,z-15,4,4],[d*(54+i),y+97,z-17,2,2],
            [d*(62+2*i),y+117-i*i*3,z-28+i,.05,.05]],ear,black,2,6,3);
      }
      parts.push({ear,eye,d});
    }
    return s=>{
      jaw.rotate(.24*s.chew*(.5+.5*sin(19*s.actionTime)));
      for(const {ear,eye,d} of parts) {
        eye.rotate(0,0,0,undefined,[1,1-.94*s.blink,1]);
        ear.rotate(-.27*s.pet+.22*s.listen,d*.17*s.shake,
          -d*((d===1?.44:.26)*s.listen+.26*s.tuck+.18*s.pet));
      }
    };
  }

  // Plano de flexión orientado hacia el pecho (rodilla) o hacia atrás
  // (codo). La ley de cosenos da la posición de la articulación.
  function bend(a,b,l,r,sign) {
    const axis=v.sub([],b,a), dist=Math.max(.001,v.length(axis));
    v.normalize(axis,axis);
    const pole=v.normalize([],v.cross([],axis,[sign,0,0]));
    const along=IB.clamp((dist*dist+l*l-r*r)/(2*dist),0,l);
    return v.scaleAndAdd([],v.scaleAndAdd([],a,axis,along),pole,sqrt(Math.max(0,l*l-along*along)));
  }

  function leg(mesh,root,front,d,bull,coat,material) {
    const {loft,bone,oval}=mesh;
    const name=(front?'delantera':'trasera')+d;
    const x=d*(bull?46:38);
    const z=front?76:-118;
    const a=[x,220,z], b=[x,137,z+(front?-25:36)];
    const c=[x,69,front?74:-154], p=[x,20,front?74:-148];
    const socket=bone('apoyo '+name,root,a);
    const upper=bone('brazo '+name,socket,a);
    const lower=bone('caña '+name,upper,b);
    const ankle=bone('metápodo '+name,lower,c);
    const foot=bone('pie '+name,ankle,p);
    const r=front?(bull?42:36):(bull?51:44);
    const w=bull?13:17;
    const links=[upper,lower,ankle,foot];
    const rows=[
      [x,279,z,1,1],[x,251,z,r*.8,r],[x,214,z,r,r*1.19],[x,172,(z+b[2])*.5,r*.77,r*.9],
      [x,137,b[2],w+6,w+9],[x,104,(b[2]+c[2])*.5,w+2,w+5],[x,69,c[2],w,w+2],
      [x,40,p[2],w-1,w],[x,21,p[2],w,w+1],[x,13,p[2],2,2]
    ];
    loft('y',rows,t=>{
      const k=t<5?0:t<7?1:2;
      return [links[k],links[k+1],IB.clamp((t-[3,5,7][k])/2,0,1)];
    },coat,material,22,4,bull?1.5:3);
    if(bull) {
      for(const side of sides) {
        const xx=x+side*8.6;
        loft('y',[[xx,1,p[2]+5,8,20],[xx,5,p[2]+5,9,21],[xx,19,p[2],8,15],
          [xx,25,p[2],4,10]],foot,[77,63,51],6,16,2);
      }
    } else {
      oval(foot,[x,16,p[2]+4],[21,15,26],coat,1);
      for(let i=-1.5;i<2;i++)
        oval(foot,[x+i*10,12,p[2]+23-i*i*3],[7,11,12],cream,2,undefined,12,2);
    }
    return (s,f,height,sway)=>{
      socket.rotate(0,0,0,[sway,height-220,0]);
      const start=socket.at();
      const fold=front?s.chestFold:s.hipFold;
      const side=sin(s.yaw), forward=cos(s.yaw);
      // Desproyectar la huella y limitar la apertura lateral al girar.
      const screenX=f.localX/(1+.00026*f.depth);
      const target=[x+IB.clamp(screenX*forward-f.depth*side-x,-21,21),
        20+f.lift+s.jump*(front?49:33),screenX*side+f.depth*forward];
      target[2]=IB.clamp(target[2],z-(front?80:109),z+(front?112:76));
      target[2]=mix(target[2],front?30:-110,s.jump);
      const joint=[x,target[1]+mix(front?49:53,8,fold),target[2]+
        -mix(front?3:13,front?48:53,fold)];
      const knee=bend(start,joint,front?86:94,front?76:95,front?-1:1);
      knee[1]=Math.max(28,knee[1]);
      upper.aim(b,knee);
      lower.aim(c,joint);
      ankle.aim(p,target);
      // El pie mantiene su orientación respecto del suelo.
      m.fromXRotation(foot.skin,f.curl+s.jump*.47 || 0);
      m.translate(foot.skin,foot.skin,v.negate([],p));
      for(let i=0;i<3;i++) foot.skin[12+i]+=target[i];
      f.anchor=target;
    };
  }

  IB.mammal3D=(bull,stage)=>{
    const mesh=IB.animalMesh(),{loft,bone,oval}=mesh;
    const age={cria:0,joven:.55,adulto:1}[stage];
    const coat=bull?[111-50*age,73-23*age,50-5*age]:[202,140,77];
    const material=bull?3:1;
    const root=bone('raíz',null,[0,0,0]);
    const hip=bone('pelvis',root,[0,220,-118]);
    const chest=bone('tórax',root,[0,220,76]);
    const neck=bone('cuello',chest,[0,232,85]);
    const head=bone('cráneo',neck,[0,bull?279:307,154]);
    const torso=bull?[
      [-199,217,1,1],[-184,217,47,63],[-143,223,70,83],[-97,218,74,87],
      [-38,211,79,91],[23,216,85,93],[77,225,84,108],[113,232,64,86],[141,246,1,1]
    ]:[
      [-187,220,1,1],[-166,220,43,55],[-123,222,60,74],[-75,228,56,67],
      [-25,221,51,67],[32,215,59,76],[75,222,63,78],[112,227,49,67],[134,238,1,1]
    ];
    loft('z',torso.map(([z,y,w,h])=>[0,y,z,w,h]),(_,p)=>{
      const u=IB.clamp((p[2]+115)/186,0,1);
      return [hip,chest,u*u*(3-2*u)];
    },coat,material,44,6,bull?3:5);
    const width=bull?73:55;
    loft('y',[[0,163,86,8,8],[0,203,87,width*.78,52],[0,244,95,width,70],
      [0,276,114,width*.89,63],[0,bull?310:314,136,width*.77,46],
      [0,bull?327:345,144,5,8]],t=>[chest,neck,IB.clamp((t-1)/2.3,0,1)],coat,material,32,5,5);
    if(bull) loft('z',[[0,192,145,3,6],[0,194,126,17,43],[0,183,99,16,46],
      [0,161,44,9,23],[0,144,-43,3,3]],chest,coat,3);
    const animateFace=headDetails(mesh,head,bull,.14+.86*age,coat);
    const legs=sides.flatMap(d=>[false,true].map(front=>leg(mesh,root,front,d,bull,coat,material)));
    const tail=bone('cola',hip,[0,242,-165]);
    const tip=bone('punta',tail,bull?[0,138,-201]:[0,220,-213]);
    if (bull) {
      loft('y',[[0,250,-159,15,24],[0,224,-191,11,13],[0,140,-201,6,7],[0,92,-205,6,7],
        [0,62,-208,11,13],[0,32,-209,1,1]],t=>[tail,tip,IB.clamp(t-1.6,0,1)],coat,3,16,5,4);
      oval(tip,[0,66,-205],[11,35,13],black,2,[8,0,0],16,6);
    } else loft('z',[[0,241,-158,21,16],[0,235,-184,18,17],[0,217,-212,16,18],
      [0,210,-235,15,15],[0,211,-249,1,1]],t=>[tail,tip,IB.clamp(t-1,0,1)],
      (_,t)=>t>.53?black:coat,2,20,5,5);
    return mesh.finish(s=>{
      const phase=s.phase*PI*2, energy=1-s.tuck*.93;
      const sway=sin(phase)*s.weight*8+3*energy*sin(1.7*s.t);
      const bob=cos(2*phase)*s.weight*(bull?4:6);
      const crouch=s.compression*36+s.pet*10+(s.weak?16:0);
      const high=mix(220+bob-crouch,(bull?93:78)+s.breath,s.hipFold);
      const low=mix(220-bob*.6-crouch-35*s.investigate,(bull?109:82)+s.breath*2,s.chestFold);
      const bulk=.91+.09*age;
      hip.rotate(0,0,0,[sway,high-220,0],[bulk,1,1]);
      chest.rotate(0,0,-sway*.004,[sway,low-220,0],[bulk+s.breath*.023,1+s.breath*.018,1]);
      const tilt=mix((bull?1.19:1.38)*s.investigate+s.pitch*.11-.14*s.pet,bull?.88:.89-.06*(1-age),s.tuck);
      const look=IB.clamp(s.head-s.yaw,-1.28,1.28);
      neck.rotate(tilt,look*.27,s.shake*.14);
      const size=1.12-.12*age;
      head.rotate(-tilt*mix(.52,.88,s.tuck)+.1*s.pitch+.085*s.chew*sin(s.actionTime*19)+.034*s.weight*sin(2*phase),
        look*.73+s.shake*.18,.08*s.listen,[0,0,0],[size,size,size]);
      animateFace(s);
      legs.forEach((animate,i)=>animate(s,s.feet[i],i%2?low:high,sway));
      const swing=(.32*sin(s.t*3)+.16*sin(s.t*5.2)+s.pet*.41)*energy;
      tail.rotate(bull?0:swing*.6,swing,bull?s.hipFold*1.42+swing:0);
      tip.rotate(bull?-.33*s.hipFold:.35*sin(s.t*4)*energy,swing*.9,bull?.27*sin(s.t*3-.73)*energy:0);
    });
  };
})();
