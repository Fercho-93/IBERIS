// Tres linajes nocturnos. La silueta se construye a partir de las raíces,
// articulaciones y puntas de las plumas, en coordenadas del claro.
(function(){
  const {sin,cos,hypot,atan2,PI}=Math;
  const sides=[-1,1];
  const ink='#20192f', dark='#161931', indigo='#26305b', blue='#415a8c';
  const milk='#ffefc8', honey='#ffc356', gold='#ffa834';

  // Las dos barbas de cada pluma comparten raquis. Cambian su curvatura
  // y el ancho aparente al girar el ala, conservando el extremo afilado.
  function plume(d,x,y,tipX,tipY,w,sweep,night=false){
    const {path,line,linear}=d;
    const h=hypot(tipX-x,tipY-y);
    d.group(x,y,-atan2(tipX-x,tipY-y),1,1,()=>{
      const u=sweep*w;
      const shape=new Path2D(`M0 0 C${u-1.13*w} ${h*.24} ${u-1.49*w} ${h*.72} 0 ${h}
        C${u+1.09*w} ${h*.8} ${u+1.3*w} ${h*.36} 0 0Z`);
      path(shape,linear(-w,0,w,h,'#987069','#f2ca8b',milk,'#fffae5'),ink,1.3);
      d.ctx.clip(shape);
      const pigment=night?linear(0,0,0,h*.88,dark,indigo,'#45528b'):
        linear(0,0,0,h*.83,dark,'#23345a','#36668c','#75bbbe');
      path(`M0 -1 L${u-1.7*w} ${h*.18} Q${u-.9*w} ${h*.48} ${u-.95*w} ${h*.77}
        L${u-.57*w} ${h*.63} Q${u-.19*w} ${h*.86} ${u+.29*w} ${h*.68}
        L${u+.23*w} ${h*.79} Q${u+1.6*w} ${h*.62} ${u+1.23*w} ${h*.18} Z`,pigment,null);
      path(`M0 0 Q${u*1.22+w*.22} ${h*.59} 0 ${h}
        Q${u*1.8+w*2.9} ${h*.48} 0 0`,'#2a183523',null);
      line(`M0 2 Q${u*1.53} ${h*.53} 0 ${h*.96}`,'#ffe7b452',.85);
      line(`M${u*.5-w*.53} ${h*.23} Q${u-w*1.1} ${h*.61} ${u*.49-w*.36} ${h*.85}`,'#ffdb953d',1.25);
    });
  }

  function moon(d,x,y,size,angle){
    d.group(x,y,angle,size,size,()=>{
      d.path('M-16 -11 C-23 -1 -16 17 0 17 Q18 17 18 -1 Q17 -8 12 -12 Q18 6 1 7 Q-15 6 -12 -13Z',
        d.linear(-16,-9,16,13,'#fff8c0',honey,'#ffdc76'),'#3c253a',1);
      d.line('M-16 -7 Q-20 8 -6 13','#fff8dc',1.7);
    });
  }

  // El iris y el reflejo tienen distinta profundidad. El párpado los
  // recorta al cerrarse sin aplastar la pupila.
  function eye(d,s,x,y,r,slant,side,tilt){
    const {path,linear,oval}=d;
    const width=r*(1-.18*side*tilt);
    d.group(x,y,side*slant,side*width/20,r/20,()=>{
      const c=s.blink;
      const lid=-29+52*c;
      const corner=-10+11*c;
      const top=`M-20 1 Q${-9+9*c} ${lid} 20 ${corner}`;
      const contour=top+` Q${17-17*c} ${17+6*c} ${-2+2*c} ${17-5*c} Q${-17+7*c} ${16-4*c} -20 1Z`;
      path(top+`L26 ${corner-2} Q-4 ${lid-9} -21 1Z`,'#a9572244',null);
      if(c>.91){path(top,null,ink,3.8);return;}
      d.ctx.save();
      d.ctx.clip(new Path2D(contour));
      oval(0,0,32,28,'#fff0c1');
      const dx=side*s.lookX*4-1.6,dy=s.lookY*3;
      oval(dx,dy,17.6,20,linear(0,-16,0,17,'#5e271c','#e26718','#ffb414','#fff997'),'#703011',1.3);
      oval(dx,dy,12,12,linear(0,-9,0,13,'#75321c','#ffbe27'));
      oval(dx+.55,dy-1,6.2,10.3,ink);
      oval(dx+.85,dy-2,3.8,7.5,'#411d22');
      path('M-22 8 Q0 -10 23 -4 L25 -21 H-22Z','#4a171e64',null);
      oval(dx*.69-4*side,dy*.54-7,3.35,3.15,'#fffde4');
      oval(dx*.69+side,dy*.54-4,1.08,1.11,'#ffda80');
      path('M-12 8 Q-1 20 11 8 Q5 20 -12 8Z','#ffffae',null);
      d.ctx.restore();
      path(contour,null,ink,1.25);
      path(top+`L27 ${corner-1} Q${-9+9*c} ${lid-6} -20 1`,ink,ink,1.75);
    });
  }

  // Gotas que siguen el giro con un pequeño retraso. El trazo hasta la
  // punta se curva sin despegarse del punto de unión.
  function drop(d,x,y,angle,size){
    const {path,line,linear}=d;
    d.group(x,y,angle,size,size,()=>{
      path('M0 0 C-1 41 -25 58 -18 88 Q-11 110 5 107 C32 101 15 69 9 50 Q1 30 0 0Z',
        linear(-15,8,7,111,ink,'#64879c','#ffdaa0',milk),ink,1.22);
      path('M0 0 C0 26 -20 55 -14 80 Q-13 68 -8 66 Q-3 95 5 78 L8 65 L12 79 Q20 66 8 50 Q0 26 0 0Z',
        linear(0,0,4,91,dark,indigo,'#386284','#84c5c6'),null);
      line('M0 12 Q-7 69 5 101','#ffe9b782',1.28);
      path('M15 81 Q19 104 -3 103 Q16 100 15 81Z','#fffbeb',null);
    });
  }

  function gleam(d,x,y,r){
    d.group(x,y,0,r,r,()=>{
      d.path('M0 -1 Q.06 -.06 .69 0 Q.06 .06 0 1 Q-.06 .06 -.69 0 Q-.06 -.06 0 -1Z','#fff2ab','#fab343',.085);
    });
  }

  // Campanela. Hombro, carpo y rémiges se pliegan en tres tiempos.
  function bell(d,s){
    const {path,oval,line,linear,group}=d;
    const {t,yaw,pulse}=s;
    const beat=sin(t*3.86+1.5*pulse),fly=pulse*pulse;
    const x=200+5*sin(t*1.35);
    const y=142+7*beat+3*sin(t*1.25)-12*fly;
    const turn=.19+.68*yaw;
    d.shadow(x,366,83-11*fly,10,.31-.12*fly);
    group(x,y,.031*sin(t*1.86)+.08*yaw,1,1,()=>{
      for(const sign of sides){
        const trail=.17*sin(2*t+sign*.69)+.15*yaw;
        const a=trail+sign*(.35+.32*fly);
        line(`M0 67 C0 87 ${-28*sin(a)+17*sin(1.2*a+.13*sign)} ${104-17*cos(1.2*a+.13*sign)} ${-28*sin(a)} 104`,ink,1.35);
        drop(d,-28*sin(a),104,1.2*a+.13*sign,.9+.067*sign+.04*beat);
      }
      for(const sign of sides){
        const bend=sin(t*3.86-.65)+.2*sign*yaw;
        const stretch=1-.110*turn*sign;
        group(sign*48,-35,0,sign*stretch,1,()=>{
          const wrist=54+8*beat+18*fly;
          const wristY=82-9*beat-44*fly;
          const reach=17*bend+14*fly;
          // El borde exterior se levanta antes que las cuatro puntas.
          for(let i=0;i<5;i++){
            const phase=sin(t*3.86-i*.29-.63);
            const endX=[12,29,53,80,107][i]+reach*(.32+i*.13)+phase*5;
            const endY=[126,161,202,233,172][i]-i*3*phase-Math.min(96,endX*.78)*fly;
            plume(d,3+i*5-17*fly,12+11*fly,endX,endY,[21,23,26,26,22][i],1.05+.054*i+.17*bend-.22*fly);
          }
          path(`M-8 12 Q14 -12 47 28 Q${wrist+3} ${wristY-16} ${wrist+29} ${wristY+26}
            Q${wrist+10} ${wristY+22} ${wrist-1} ${wristY+11} Q${wrist-7} ${wristY+25} 22 62 Q4 44 -8 12Z`,
            linear(7,15,54,wristY+21,indigo,'#6eabab',milk),ink,1.5);
          path(`M-8 10 Q22 -11 43 23 Q${wrist+1} ${wristY-12} ${wrist+22} ${wristY+14}
            Q${wrist} ${wristY+5} 43 57 Q48 93 29 62 L-10 27Z`,linear(0,0,60,wristY,ink,indigo,blue),null);
        });
      }
      group(0,0,-.077*turn+.05*sin(t*2),1,1,()=>{
        path('M-3 -74 C-67 -90 -98 4 -62 49 C-29 92 44 87 69 44 C95 0 70 -83 -3 -74Z',
          linear(-68,-51,45,79,indigo,dark,'#31375c','#15172e'),ink,2);
        // Espiral de plumón y destello en la punta de la campana.
        group(0,-82,.12*sin(t*3)-.27*turn,1,1,()=>{
          path('M-17 8 C-51 -28 16 -45 27 -21 C34 -6 3 -2 1 -16 Q11 -8 14 -18 C12 -29 -11 -17 -2 -5 Q5 1 17 5Z',
            linear(0,-35,0,8,'#5e6190',indigo,ink),ink,1.7);
          path('M-20 -7 Q-24 -28 11 -29 Q-17 -25 -20 -7Z',honey,null);
        });
        group(15*turn,s.lookY*3,0,1-.085*turn*turn,1,()=>{
          for(let side of sides){
            group(0,0,0,side,1,()=>{
              moon(d,13,57,.48,-.23);
              moon(d,34,53,.45,-.66);
            });
          }
          path('M0 -16 C26 -64 69 -26 58 13 Q46 47 0 50 Q-55 48 -60 7 C-67 -38 -24 -54 0 -16Z',
            linear(-19,-38,5,51,'#daa974',milk,'#fff6dc','#f9d59d'),ink,2.2);
          path('M-60 8 C-62 -40 -22 -50 0 -18 Q33 -56 57 -13 Q26 -33 0 -4 Q-29 -36 -60 8Z','#ae675335',null);
          for(const side of sides) eye(d,s,side*27,5,19.35,.08,side,turn);
          path('M-4 15 L0 7 L4 15 L0 25Z',linear(-4,7,5,19,'#9b6150','#372134'),ink,1);
          // La frente oscurece la parte superior de los discos faciales.
          path('M-88 -32 C-71 -94 13 -112 64 -69 Q78 -57 87 -25 Q66 -33 55 -41 Q45 -34 26 -41 Q7 -35 0 -9 Q-12 -40 -33 -40 Q-63 -32 -73 -31 L-72 -40Z',
            linear(-50,-93,24,-15,'#65719e',indigo,'#383f73',dark),ink,1.8);
          for(const side of sides){
            group(0,0,0,side,1,()=>{
              path('M0 -9 Q6 -39 26 -41 Q39 -38 32 -51 Q55 -33 62 -35 L57 -48 Q71 -31 74 -33 L73 -40 L85 -27 Q69 -33 55 -41 Q41 -34 26 -41 Q9 -32 0 -9Z',
                linear(3,-48,32,-30,'#f3bf80','#fff8cd'),null);
              line('M24 -83 Q58 -74 72 -54','#fad5a466',1.45);
            });
          }
          moon(d,1,-65,1.12,-.91);
          if(fly>.025) gleam(d,-14,-81,7*fly);
        });
      });
    });
  }

  // Veluria. Cada primaria se abre en el arco entre la punta del ala y
  // la cola. El borde de ataque viaja antes que la franja de plumas.
  function fin(d,lift,roll,turn){
    const {path,line,linear}=d;
    const edge=(q,f)=>{
      const a=q*1.95, r=sin(a);
      return [11+167*r-f*1.9,74-112*(1-cos(a))+lift*r*r+roll*q];
    };
    for(let i=7;i>=0;i--){
      const u=i/9;
      const [x,y]=edge(u,1),[b,c]=edge(u+1/9,0);
      const [m,n]=edge(u+1/18,0);
      const a=28+123*u, z=-10-28*u*u*u+lift*u+roll*u;
      const dx=m-a,dy=n-z;
      // Pliegue interior y brillo del raquis, ambos solidarios al abanico.
      const kx=a+dx*.61, ky=z+dy*.61;
      path(`M${a} ${z} Q${(x+a)*.5-3} ${(y+z)*.5+5} ${x} ${y}
        Q${m+dx*.09} ${n+dy*.12} ${b} ${c} L${a+22} ${z-11}Z`,
        linear(a,z,m,n,indigo,'#8894a0','#faca84',milk),ink,1.3);
      path(`M${a-4} ${z-3} L${a+(x-a)*.77} ${z+(y-z)*.77}
        Q${a+dx*.91} ${z+dy*.96} ${a+(b-a)*.79} ${z+(c-z)*.81}
        L${a+20} ${z-12}Z`,linear(a,z,m,n,dark,'#254371','#4e8096','#91c5be'),null);
      path(`M${a} ${z} Q${kx} ${ky+6} ${m} ${n}
        Q${kx+6} ${ky+4} ${a+3} ${z-4}`,'#1c203344',null);
      line(`M${kx} ${ky} L${m} ${n}`,'#fdeab986',.85);
    }
    const [tx,h]=edge(1,0),ty=h-5;
    const shoulder=-33+lift*.19;
    const elbow=-47+lift*.63+roll*.65;
    const cuff=`M0 -59 C48 -60 61 ${shoulder+21} 124 ${elbow+9}
      Q182 ${elbow-11} ${tx} ${ty} Q${tx+28} ${ty+32} 133 ${elbow+43}
      Q104 ${shoulder+49} 85 ${shoulder+41} Q66 24 31 16 L0 0Z`;
    path(cuff,linear(115,elbow-4,85,32,blue,indigo,dark),ink,1.6);
    path(`M46 -46 Q119 ${shoulder+37} 159 ${elbow-12} Q126 ${shoulder+51} 46 -46Z`,'#8f9fd142',null);
    path(`M47 13 Q86 ${shoulder+46} 119 ${elbow+34} Q109 ${shoulder+31} 81 ${shoulder+35} Q68 27 47 13Z`,
      linear(47,6,104,shoulder+40,milk,honey,'#e7d0ac'),null);
    line(`M105 ${shoulder+10} Q159 ${elbow+5} ${tx} ${ty+6}`,'#fce5be9a',1.33);
    line(`M91 ${shoulder+17} Q130 ${shoulder+12} 152 ${elbow-1}`,'#a6cefba8',1);
    if(turn>.3) gleam(d,92,shoulder+10,7*turn);
  }

  function manta(d,s){
    const {path,line,linear,group}=d;
    const {t,yaw,action,pulse}=s;
    const dash=pulse*sin(action*2*PI);
    const turn=.32+.27*yaw+.16*sin(t*1.27);
    const beat=2.76*t;
    const x=200+74*turn+8*dash;
    const y=169+7*sin(beat)+21*dash;
    const bank=-.073+.064*sin(1.61*t)+.076*yaw+.23*dash;
    d.shadow(207+33*turn,366,101+20*dash,12,.32+.1*dash);
    group(x,y,bank,1,1,()=>{
      const lift=19*sin(beat-.74)-17*dash;
      // Leve escorzo al cambiar de dirección. El lado más próximo se
      // despliega primero, al otro lado se ve el envés del abanico.
      for(const side of sides){
        const span=.925-.43*turn*side;
        const roll=side*(11*sin(beat-.3)+4*yaw);
        group(0,0,0,side*span,1,()=>fin(d,lift,roll,pulse));
      }
      const stream=sin(t*2.3-.6);
      const tx=-105+12*stream-2*yaw,ty=86+11*cos(beat+.6)-13*pulse;
      for(const a of sides){
        const k=sin(t*2.84+.29*a);
        const u=tx-28+8*k+19*a,v=ty+18+4*k;
        line(`M${tx} ${ty} C${tx-14} ${ty+2} ${u-5*a+2*k} ${v-8} ${u} ${v+1}`,ink,1.55);
        drop(d,u,v,-a*.57+.25*k,.58);
      }
      path(`M-67 -23 Q-14 -94 56 -41 Q68 -2 31 37 Q-29 ${ty+21} ${tx} ${ty}
        C-18 ${ty-8} -12 32 -39 7 Q-52 -4 -65 -20Z`,
        linear(-15,-51,12,76,'#48568c',indigo,dark,blue),ink,1.5);
      path('M-51 -6 Q-21 1 -8 24 Q9 46 -19 61 Q1 47 -20 29 Q-38 17 -51 -6Z','#4a6697',null);
      path('M-33 10 Q5 32 -10 53 Q1 39 -33 15Z','#99c3ca',null);
      group(13*turn,1+2*s.lookY,.07*s.lookX,1-.08*turn,1,()=>{
        path('M-57 -32 C-22 -13 -10 -32 0 2 Q11 -24 54 -38 C42 -19 52 -1 31 19 L-6 55 Q4 27 -21 19 Q-40 12 -46 -13Z',
          linear(3,-34,1,44,'#e8a65c',milk,'#fff8df','#f2d597'),ink,1.5);
        for(const side of sides){
          eye(d,s,22*side,0,16.9,-.35,side,turn);
          group(0,0,0,side,1,()=>{
            path('M0 11 Q9 -21 60 -38 C36 -20 20 -21 0 16Z',milk,ink,1.3);
            path('M10 -2 Q30 -24 55 -34 Q28 -19 10 -2Z',gold,null);
            path('M6 17 Q22 17 37 2 Q23 22 6 17Z','#ffba55',null);
          });
        }
        path('M-4 14 L0 19 L5 11 L0 25Z',ink,null);
        moon(d,-1,-39,.99,-.48);
        line('M-43 -38 Q-29 -51 -17 -52','#a7bce6a0',1.5);
        if(pulse>.05) gleam(d,-14,-32,7*pulse);
      });
    });
  }

  // Altaira. El tarso termina siempre en el mismo punto del suelo. La
  // articulación superior se adapta a la inclinación de la corola.
  function stilt(d,hipX,hipY,kneeX,footX,side,bend){
    const {path,line,linear}=d;
    const k=227+bend;
    path(`M${hipX-8} ${hipY} L${kneeX-2.6} ${k-10}
      Q${kneeX-6} ${k} ${kneeX-3} ${k+4}
      C${kneeX-2} ${k+34} ${footX-4} 328 ${footX-4} 342
      L${footX+4} 342 Q${kneeX+1} ${k+43} ${kneeX+3} ${k+5}
      Q${kneeX+6} ${k} ${kneeX+2.6} ${k-9} L${hipX+8} ${hipY}Z`,
      linear(footX,hipY,footX,351,dark,'#45405c','#b77551','#9f6847'),ink,1.35);
    line(`M${kneeX-.7} ${k+14} Q${footX-2.1} 330 ${footX-3.1} 343`,'#f2c07d',1.25);
    d.group(footX,348,0,side,1,()=>{
      path('M-4 -9 Q-3 7 -9 10 Q-14 11 -14 17 Q-10 14 -6 15 Q-2 14 2 11 L9 14 Q17 17 20 24 Q22 17 16 13 Q24 14 30 16 L39 20 Q35 12 30 12 Q9 9 4 -9',
        linear(3,-2,8,18,'#ae7757','#986446','#413243'),ink,1.3);
      path('M26 13 Q33 10 39 20 L30 16ZM11 14 Q20 13 20 24 L16 18Z M-14 17 Q-12 11 -7 12 L-9 15Z',dark,null);
      line('M-2 1 Q-2 9 -9 12 M2 3 Q6 11 15 14 M15 11 L26 13','#ffd18a',1.05);
    });
  }

  function halo(d,s){
    const {path,oval,line,linear,group}=d;
    const {t,yaw,pulse,action}=s;
    const fan=pulse*pulse;
    const arc=sin(action*2*PI)*pulse;
    const turn=.32+.68*yaw;
    const sway=4*sin(t*1.52)+4*yaw+24*arc;
    const breath=sin(t*2.7);
    const x=171+sway,y=112+2*breath+17*arc+13*fan;
    d.shadow(176,366,94,9,.31);

    // La cola abre su abanico desde la cadera. Las puntas exteriores
    // giran más tarde y los cañones convergen en un mismo eje.
    const hip=164+.61*sway;
    group(hip+13,y+54,-.055+.068*sin(t*1.67)-.17*fan,1-.08*turn,1,()=>{
      for(let i=6;i>=0;i--){
        const q=i/6,r=sin(t*1.74+.54*i);
        const a=.1+.97*q+.09*r+.29*fan*q;
        const h=[97,117,131,175,185,158,150][i]+2*r+14*fan;
        plume(d,2,4,h*sin(a),h*cos(a),[11,14,16,19,21,19,16][i],-1.42+.4*q);
      }
    });
    for(const side of sides){
      const kx=162+side*9-6*arc+sway*.42;
      stilt(d,hip+side*12,y+62,kx,160+16*side,side,7*arc);
      group(hip+side*10,y+64,-.036*side,side,1,()=>{
        path('M-15 -28 L19 -18 Q15 4 13 32 L8 26 L6 49 Q-5 24 -15 -28Z',
          linear(3,0,9,47,dark,'#4e516a','#c88650',milk),ink,1.3);
      });
    }
    const focus=-.08+.07*sin(t*1.35)+.12*yaw+.27*arc;
    group(x,y,focus,1-.085*turn*turn,1,()=>{
      // Dos hileras en espejo. Al desplegarse, la onda va del pecho
      // hacia los extremos, como los sectores de una corona solar.
      oval(0,0,52,49,linear(-41,-33,45,38,'#f2c473',indigo,dark),ink,1.1);
      plume(d,-2,0,4+3*breath,-87-9*fan,16,.21,true);
      for(const side of sides){
        group(0,0,0,side,1,()=>{
          for(let i=0;i<10;i++){
            const q=i/9;
            const wave=sin(t*2.86-i*.53+.88*side);
            const theta=.075+q*3+.02*wave-.11*arc*side;
            const h=[86,91,95,101,103,103,101,90,93,97][i]+3*wave+fan*(7+24*sin(theta));
            const dx=sin(theta),dy=-cos(theta);
            const w=17.7+2.6*sin(theta)+fan*2;
            plume(d,dx*15,dy*15,dx*h,dy*h*.943,w,-1.62+.23*wave+.8*fan,true);
          }
        });
      }
      // Intersección de las plumas de la gorguera, iluminada al cantar.
      const light=d.ctx.createRadialGradient(0,0,29,0,0,57+13*fan);
      light.addColorStop(0,'#ffb540');
      light.addColorStop(.31,'#ffedab');
      light.addColorStop(1,'#ffce5700');
      oval(0,0,72,72,light);
      for(let i=0;i<23;i++){
        const a=i/23*2*PI;
        const length=44+sin(7*a)*4+9*fan;
        group(0,0,a,1,1,()=>{
          path(`M-8 32 Q-2 40 -1 ${length} L5 32`,milk,null);
          if(fan>.08 && i%4===0)gleam(d,0,58+14*fan,(5+2*cos(t*9+a))*fan);
        });
      }
      group(6*turn,1.8*s.lookY,.11*yaw-.19*arc,1-.045*turn*turn,1,()=>{
        path('M0 39 C-8 27 -40 32 -40 -3 C-41 -25 -21 -39 0 -39 C22 -39 40 -21 40 -3 Q39 21 21 25 Q8 28 0 39Z',
          linear(-23,-34,11,34,'#536398',indigo,dark,'#343455'),ink,1.65);
        for(const side of sides){
          group(0,0,0,side,1,()=>{
            path('M0 26 Q2 9 13 12 Q34 17 35 -9 L40 -15 Q25 -24 14 -17 Q4 -9 0 9Z',
              linear(20,-19,20,13,'#fff5cd','#ffb737',milk),ink,1);
            path('M4 23 Q10 15 22 17 Q37 16 38 -5 Q38 22 21 20 Q10 18 4 23Z','#7987b2',null);
            line('M6 -33 Q19 -33 27 -22 M12 -30 L18 -27','#a4add37a',1.15);
          });
          eye(d,s,17.4*side,-.7,14.4,-.14,side,turn);
          group(0,0,0,side,1,()=>{
            path('M0 4 Q10 -29 34 -19 L49 -14 Q11 -20 0 23',
              linear(23,-22,27,6,'#ffd57b','#fff7dc',milk),null);
            line('M0 4 Q10 -29 34 -19 L49 -14',ink,1.7);
          });
        }
        path('M-4 11 L0 8 L4 11 L0 23Z',linear(-4,8,4,19,'#fff6df','#966040',ink),ink,1);
        gleam(d,0,-24,3.8+3*fan);
      });
    });
  }

  IB.dreams.buho=(d,variant,s)=>[bell,manta,halo][variant](d,s);
})();
