// Familia del monte. El pincel negro de las orejas y las motas en forma
// de semilla son los rasgos que comparten las tres anatomías.
(function(){
  const {sin,cos,PI}=Math;
  const ink='#40202a', dark='#301d25', red='#873315', rust='#bf501a', cream='#fff1cf';
  const flash='#fffcde', shade='#c47948', ochre='#ffa339';
  const wave=u=>u>0&&u<1?sin(PI*u)**2:0;

  // Trazo con dos filos que se juntan en la punta. El lado curvo puede
  // abrirse en sentido opuesto para las hojas exteriores de la cola.
  function quill(d,x,y,tx,ty,width,bend,color,edge=null,pen=1) {
    const dx=tx-x,dy=ty-y,r=1/(Math.hypot(dx,dy)||1);
    const mid=(w)=>[(x+tx)*.5-dy*r*w,(y+ty)*.5+dx*r*w];
    d.path(`M${x} ${y}Q${mid(bend+width)} ${tx} ${ty}Q${mid(bend-width)} ${x} ${y}Z`,color,edge,pen);
  }

  function eye(d,s,x,y,sign,size) {
    const {ctx,group,path,oval,linear}=d;
    group(x,y,sign*.08,sign*size,size,()=>{
      const open=1-s.blink;
      if(open>.05) {
        group(0,0,0,1,.05+.95*open,()=>{
          const lid='M-14 8 Q-9 -10 15 -14 Q14 8 4 11 Q-6 14 -14 8Z';
          path(lid,cream,ink,1.9);
          ctx.save();
          ctx.clip(new Path2D(lid));
          const u=.4+sign*3.1*s.lookX,v=.6+2.6*s.lookY;
          oval(u,v,10,12,linear(0,-8,0,10,'#602218','#f2951b','#ffe777'),ink,1.4);
          oval(u-.2,v-1,4.2,8.2,dark);
          oval(u-3.1*sign,v-4.3,2.1,2.6,'#fffef1');
          oval(u+4*sign,v+4,1.25,1.25,'#fff9b1');
          ctx.restore();
          path('M-16 13 Q-15 -11 22 -17 L15 -11 Q-8 -8 -16 13Z',dark,null);
        });
      }
      if(open<.4) quill(d,-15,6,17,-4,4,8,dark);
    });
  }

  function face(d,s,p,scale,angle,turn) {
    const {path,oval,line,group,linear}=d;
    group(p[0],p[1],angle,scale,scale,()=>{
      const dx=turn*10;
      const far=turn<0?1:-1;
      const cheek=side=>group(side*36,3-side*turn*4,.09*side,side*(1-.33*side*turn),1,()=>{
        path('M-11 -24 Q17 -30 42 -11 Q30 -12 23 -6 Q36 1 36 16 Q21 6 14 9 Q25 15 23 30 Q1 19 -17 22Z',
          linear(0,-23,10,22,'#ae4219','#ffc357','#ffdf9a'),red,1.3);
        path('M-9 -7 Q14 -10 28 -1 Q12 -3 8 3 Q21 7 22 17 Q10 13 -14 15Z',cream,null);
        quill(d,3,-12,28,-14,2,-5,rust);
        quill(d,-1,-1,18,3,2,-5,shade);
      });
      cheek(far);
      cheek(-far);
      path('M-54 -26 Q-18 -59 23 -43 Q45 -39 54 -19 Q61 3 39 22 Q20 42 0 42 Q-25 41 -47 23 Q-63 7 -54 -26Z',
        linear(-14,-46,3,39,'#d9651b','#ffc252','#ffd68a'),ink,1.8);
      path('M-54 -18 Q-39 -11 -34 -8 Q-16 -2 0 14 Q25 -11 51 -17 L57 -1 L48 -2 L52 9 Q47 25 22 35 Q7 43 -2 41 Q-35 36 -48 19 L-45 18 L-56 12 L-52 10 Q-57 2 -54 -18Z',
        linear(0,12,0,42,'#fff3d3','#ffeaba','#e29a5a'),null);
      path('M-43 23 Q-5 56 39 22 Q16 45 -4 42 Q-29 38 -43 23Z',red,null);
      group(dx,0,0,1-.08*turn*turn,1,()=>{
        for(const a of [-1,1]) {
          group(0,0,0,a,1,()=>{
            quill(d,3,-10,21,-30,6,-6,'#692b21');
            quill(d,10,-4,44,-26,5,-4,cream);
            oval(29,-29,3.8,2.3,dark,null,1,.65);
            oval(21,-36,3.2,1.8,red,null,1,.3);
            quill(d,20,19,49,12,4,4,shade);
            quill(d,24,17,51,9,3,2,flash);
          });
          eye(d,s,a*23,2+a*turn*3,a,.95*(1-.31*turn*a));
        }
        quill(d,0,-6,0,-40,9,0,ink);
        quill(d,0,-11,0,-36,4,0,ochre);
        quill(d,0,1,0,18,4,1,'#fff8dd');
        path('M-7 19 Q0 17 7 19 Q2 26 0 26 Q-3 25 -7 19Z','#662122',ink,1.2);
        line('M-4 19.8 Q0 18.5 3 20','#d8895b',1.3);
        line('M-9 28 Q-5 30 0 27 Q6 31 11 26',red,1.25);
        oval(-16,22,1.15,.85,red);
        oval(16,22,1.15,.85,red);
      });
    });
  }

  // La lámina de la oreja se repliega hacia atrás. La punta y las
  // nervaduras siguen el borde libre al cambiar el batido.
  function leafWing(d,x,y,side,angle,recede,flick) {
    const {group,path,linear,line,oval}=d;
    group(x,y,angle,side*recede,1,()=>{
      group(117,-133,flick,1,1,()=>{
        path('M-17 20 Q-36 -47 26 -90 Q-8 -57 0 -19 Q9 -49 33 -59 Q8 -37 14 9 L4 29Z',
          linear(0,-64,-6,15,'#201621','#3e2023','#75301a'),ink,1.6);
        quill(d,-15,-17,15,-97,2,-27,ink);
        quill(d,-6,1,4,-56,2,-6,'#ad6437');
      });
      path('M-19 4 C-8 -79 93 -76 105 -147 Q111 -132 116 -127 L118 -138 C167 -58 155 -7 113 12 Q79 32 29 15 L-5 32Z',
        linear(39,-102,108,24,'#c64910','#ff9620','#ffcb59','#fff1a7'),ink,1.85);
      path('M5 10 Q12 -61 102 -100 Q85 -76 83 -70 Q49 -36 66 -1 Q27 -19 20 24Z','#ffd569',null);
      path('M7 14 Q11 -50 102 -100 Q58 -71 38 -25 L32 -36 Q15 -17 7 14Z',rust,null);
      path('M17 8 Q77 -6 109 -136 Q111 -32 51 9Z','#d45719',null);
      path('M10 16 Q82 -15 108 -137 Q90 -15 10 16Z',red,null);
      for(let j=0;j<4;j++) {
        const a=j/3;
        const u=61+45*a,v=-12-83*a;
        quill(d,u,v,124+18*sin(a*PI),-3-76*a,3.3,10,cream);
        line(`M${u} ${v+3}Q${112+5*a} ${v+18} ${126+12*sin(a*PI)} ${-6-75*a}`,'#ce5825',1);
      }
      quill(d,57,14,123,3,4,10,'#fff4c9');
      quill(d,116,-122,145,-31,2.4,-15,'#ffec93');
      for(const [u,v,r] of [[47,-46,5.2],[63,-48,3.6],[63,-63,6],[82,-78,3.6],[37,-33,3]])
        oval(u,v,r,r*.49,ink,null,1,-.77);
    });
  }

  function seed(d,s) {
    const {group,path,oval,line,linear}=d,{t,pulse,action,yaw}=s;
    const flap=sin(t*3.26+sin(t*.72)*.66)+pulse*.62*sin(action*PI*6);
    const lift=sin(t*2.35)+.46*flap;
    const x=200+9*sin(t*1.22)+21*pulse*sin(action*2*PI);
    const y=257+9*lift-21*pulse;
    d.shadow(x,365,76-18*pulse,8.8,.26-.075*pulse);
    group(x,y,.081*sin(t*1.65)+.12*yaw-.24*pulse*sin(2*PI*action),.793,.82,()=>{
      // Vilano en espiral tras la cabeza.
      group(6,-28,-.04+.175*sin(t*1.62-.66)-yaw*.23,1,.98,()=>{
        path('M-24 3 C-26 -51 97 -74 72 -131 C58 -168 1 -154 6 -105 Q-32 -137 -4 -166 Q-22 -157 -26 -146 C-10 -221 120 -202 124 -126 Q130 -105 111 -87 L122 -90 C81 -28 7 -53 3 7Z',
          linear(23,-191,54,-8,'#fffdfa','#ffdf9d','#ee9341','#cd511b'),red,1.32);
        path('M-8 -122 Q-18 -182 52 -171 Q21 -165 7 -142 Q-5 -139 -8 -122Z',cream,null);
        path('M26 -158 Q76 -178 89 -147 Q106 -107 71 -83 Q85 -107 76 -132 Q64 -159 26 -158Z','#fff2c3',null);
        quill(d,70,-80,64,-184,5,69,'#fff5ce');
        quill(d,17,-28,109,-106,4,31,cream);
        line('M14 -35 Q155 -108 87 -172 M-3 -148 Q23 -191 74 -177',shade,1.3);
        line('M57 -188 Q122 -178 125 -126 M72 -162 Q94 -148 93 -129','#fff8e0',3.3);
      });
      for(const a of [-1,1]) {
        group(a*16,22,.24*sin(t*2.35+a)+.21,a,1,()=>{
          path('M-11 0 Q-10 45 4 56 Q12 59 12 38 L15 4Z','#4a2630',dark,2);
          quill(d,6,51,1,30,3,3,'#9b4931');
          line('M3 53L3 45 M8 50L8 43',dark,1.5);
        });
      }
      path('M-58 -2 Q-54 42 -30 53 L-32 40 L-6 59 L-3 48 L17 58 L20 41 L44 49 L40 32 Q61 21 55 -14Z',linear(0,0,0,49,'#ac3b13','#ffae2f'),red);
      for(const a of [-1,1]) {
        const lean=a*yaw;
        const beat=flap*.145+.035*sin(2*t+a*.9);
        leafWing(d,a*38,-17,a,a*(.08+beat+.08*lean+.133*pulse),.94-.14*lean-.042*flap,-a*.012+.13*sin(t*3.26-.76));
      }
      face(d,s,[yaw*12,s.lookY*4],1.09,-.13+.13*sin(t*1.76)-.17*yaw+.12*pulse,yaw*.56);
      for(const a of [-1,1]) oval(a*52,-29,3,1.4,'#fff3bc',null,1,.36*a);
    });
  }

  // Orejas lanzadas hacia atrás, con dos plumas de tinta que responden
  // a distinta velocidad en el salto y al aterrizar.
  function blade(d,x,y,side,angle,len,w,t) {
    const {path,group,linear,oval,line}=d;
    group(x,y,angle,w*side,len,()=>{
      group(-1,-114,.14*sin(3*t+side),1,1,()=>{
        path('M-16 22 C-15 -15 5 -51 39 -80 Q13 -45 11 -24 Q24 -51 57 -62 Q28 -41 18 -6 Q15 13 3 35Z',linear(0,-68,11,15,'#2c1a21','#56302a','#7f3018'),dark,1.3);
        quill(d,-9,4,27,-75,2.1,-15,ink);
        quill(d,-7,7,17,-45,1.8,-8,shade);
      });
      path('M-19 6 C-43 -38 -28 -103 6 -143 Q5 -128 17 -118 Q43 -64 24 -34 L31 -35 Q25 -6 15 3Z',
        linear(-21,-128,15,0,'#e26217','#ff9823','#ffbf50','#ffe6ab'),ink,1.5);
      path('M-13 3 Q-42 -61 4 -131 Q-17 -73 -3 -46 L1 -54 L4 -22Z',rust,null);
      path('M-8 -3 Q-21 -23 -16 -68 L-7 -50 Q-9 -78 9 -95 L6 -61 Q19 -89 19 -103 Q31 -69 12 -23 L19 -30 L9 1Z',
        linear(-9,-70,18,-6,cream,'#ffdea4','#f39d41'),null);
      path('M-17 1 L-29 -22 L-18 -14 Q-18 -37 -11 -48 L-5 -25 L6 -39 L5 -24 L16 -31 L12 -6Z',cream,shade,1);
      quill(d,3,-7,22,-64,4,7,flash);
      quill(d,-21,-28,-1,-118,2,-13,cream);
      for(const [a,b,r] of [[5,-111,5],[-5,-95,3],[11,-100,2.5]]) oval(a,b,r*.63,r,ink,null,1,.32);
      line('M-22 -83 Q-16 -104 -7 -119','#ffd773',1.8);
    });
  }

  // El extremo de cada llamarada recorre una fase más larga que la base.
  function flame(d,t,power,back,heat) {
    const {path,line,group,linear}=d;
    const a=sin(t*2.9-(back?.76:0)),b=sin(t*2.9-1.6);
    const x=127+12*b, y=-106+25*a;
    group(0,0,(back?-.66:.125)+.13*a-.22*power,back?.73:1,back?.83:1,()=>{
      path(`M-8 9 C23 -62 79 -38 85 -18 Q${x+4} -1 ${x} ${y} C${x+39} ${y+38} 151 23 106 23 Q120 28 130 21 Q109 57 70 30 Q31 -4 0 25Z`,
        linear(79,-78,83,44,'#e34808','#ff6b0e','#ff9b1d','#ffcd37'),rust,1.3);
      path(`M-1 14 C41 -38 65 -9 83 7 Q${x} 23 ${x+2} ${y+30} Q${x+10} -8 112 4 Q80 41 59 18 Q32 3 -2 23Z`,
        linear(17,-4,115,8,cream,'#fff087','#ffba23'),null);
      path(`M${x+11} ${y+22} Q${x+27} -26 99 5 C${x+30} -1 ${x+27} -49 ${x+11} ${y+22}Z`,'#ff9b14',null);
      quill(d,25,-20,96,-12,4,-35,'#ffd12a');
      quill(d,31,9,83,23,4,3,flash);
      if(heat>0) {
        d.ctx.globalAlpha*=heat;
        const light=d.ctx.createRadialGradient(87,0,9,87,0,68);
        light.addColorStop(0,'#fffebe');
        light.addColorStop(.52,'#ffb6197e');
        light.addColorStop(1,'#ff620000');
        d.oval(87,0,68,68,light);
        for(let i=0;i<8;i++) {
          const f=(2*t+i*.71)%1;
          const radius=sin(PI*f)*(1.3+1.6*sin(i)*sin(i));
          d.oval(81+42*cos(i*4)+18*f,-17+40*sin(i)-74*f,radius,radius*2.6,
            i%2?'#ffde42':'#fffad4',rust,.6,.38);
        }
      }
      line('M74 32 Q100 51 126 26 M23 -22 Q53 -49 81 -26','#f77a14',1.5);
      if(back) path('M6 -33 Q-6 -68 25 -79 Q9 -61 12 -39Z',ochre,rust,1.1);
    });
  }

  function paw(d,x,y,angle,k) {
    const {group,path,linear}=d;
    group(x,y,angle,k,k,()=>{
      path('M-44 6 Q-41 -11 -26 -12 L-12 -17 L-7 -25 L9 -17 L18 -5 L21 6 L3 1 L-9 5 L-22 2 L-32 6Z',
        linear(0,-19,0,4,'#814331','#46252a','#271b29'),ink,1.7);
      for(const [u,v] of [[-32,-3],[-15,-4],[2,-7]]) {
        group(u,v,0,1,1,()=>{
          path('M-12 8 Q-9 -7 5 -9 Q-2 -2 -1 0Z',linear(-6,-8,0,5,'#bc7a48','#753722',ink),dark,1.2);
          quill(d,-9,4,-2,-6,1.5,-1,'#e4ad6f');
        });
      }
    });
  }

  function segment(d,x,y,u,v,a,b,fill,shadeColor) {
    const {group,path}=d;
    const h=Math.hypot(u-x,v-y);
    group(x,y,Math.atan2(x-u,v-y),1,1,()=>{
      path(`M${-a} 0 Q0 ${-a*1.6} ${a} 0 Q${a*.82} ${h*.56} ${b} ${h} Q0 ${h+b*1.46} ${-b} ${h} Q${-b} ${h*.63} ${-a} 0Z`,fill,ink,1.4);
      quill(d,-a*.42,0,-b*.82,h,b*.46,1,shadeColor);
      quill(d,a*.8,-1,b*.65,h*.88,b*.44,2,'#ffd975');
    });
  }

  // Cráneo triangular visto en tres cuartos. La segunda mejilla y
  // el ojo lejano se acortan mientras asoma el hocico.
  function profile(d,s) {
    const {path,group,linear,oval,line}=d;
    const turn=.82*s.yaw;
    path('M-54 -18 Q-43 -38 -14 -40 Q18 -46 53 -31 L45 -19 Q53 -10 70 -11 L54 2 L66 5 Q50 15 34 14 L49 19 L24 23 L29 26 Q-3 40 -27 43 Q-50 37 -61 14 L-65 19Z',
      linear(2,-40,9,38,'#f59624','#ffbb49','#ffe6ab'),ink,1.8);
    path('M-54 -3 L-42 5 L-27 21 L-20 1 Q8 -17 43 -28 L34 -16 L56 -17 L30 -3 L61 3 L33 12 L39 17 Q22 22 17 20 L26 25 Q0 37 -26 41 Q-51 34 -58 12 L-55 12Z',
      linear(29,-12,32,36,'#ffdea3','#fffae5','#ffd58a'),null);
    group(-30+turn*9,8,.12,1,1,()=>{
      eye(d,s,-17,0,-1,.53+.14*turn);
      eye(d,s,28,-1,1,1.24-.08*turn);
      quill(d,20,-21,68,-31,5,-11,red);
      quill(d,14,-19,52,-35,5,-5,ink);
      quill(d,-1,-5,9,-45,10,-4,dark);
      quill(d,0,-8,8,-40,4,-3,ochre);
      quill(d,-7,-15,-12,-36,3,-4,ink);
      oval(25,-34,5,3,dark,null,1,-.55);
      oval(15,-25,2.4,2,dark);
      oval(-14,-24,2.25,4,red,null,1,-.42);
      path('M-4 17L7 16Q4 22 1 22Z',red,ink,1.5);
      line('M-1 24 Q4 27 14 21',red,1.2);
      quill(d,30,14,64,5,4,5,shade);
      quill(d,21,17,64,11,2,4,flash);
    });
  }

  function runner(d,s) {
    const {group,path,oval,linear,line}=d,{t,action,yaw}=s;
    const prep=wave(action/.28)+.66*wave((action-.72)/.25);
    const air=wave((action-.18)/.63), kick=sin(PI*(action-.22)*2)*air;
    const breath=sin(t*2.85);
    const x=188+9*yaw+prep*11-29*air,y=236+4*breath+19*prep-48*air;
    const px=x-98-7*yaw,py=y+12+5*s.lookY;
    d.shadow(190,363,157-60*air,11,.33-.2*air);
    const backFoot=303+20*kick,frontFoot=79-6*air;
    for(const a of [-1,1]) {
      const far=a===1;
      const footX=far?backFoot:frontFoot,footY=356-air*(far?84:60);
      const hipX=x+(far?19:-39),hipY=y+4;
      const kneeX=x+(far?(77-14*air)*(.99-.07*yaw):-36-14*air);
      const kneeY=y+(far?16+2.6*yaw:51)+4*breath-11*prep;
      const heelX=footX+(far?0:32),heelY=footY-32+air*7;
      if(far) {
        group(x+37,y-47,.01+.101*breath+.22*air,.905-.065*yaw,.89,()=>{
          const heat=wave((action-.035)/.62);
          flame(d,t,air,true,heat);
          flame(d,t,air,false,heat);
        });
      }
      segment(d,kneeX,kneeY,heelX,heelY,far?13:12,7,far?'#cc6824':'#844327','#552630');
      segment(d,heelX,heelY,footX-3,footY-12,7,9,'#573031',dark);
      paw(d,footX,footY,far?-.018+.68*air:-.43*air,far?.91:.88);
      if(!far) segment(d,hipX,hipY,kneeX,kneeY,20,12,'#e6842b',rust);
    }
    group(x,y,.035*yaw,.99-.07*yaw,1,()=>{
      const u=77-14*air,v=16+4*breath-11*prep;
      path(`M-126 11 Q-96 -12 -51 -41 C-10 -66 43 -63 ${u-10} ${v-35} Q${u-4} ${v-20} ${u+13} ${v-20} Q${u+10} ${v+9} ${u+21} ${v+19} Q${u-8} ${v+10} ${u-30} ${v-6} C5 -21 -16 47 -80 45Z`,
        linear(-4,-56,0,31,'#ffcc54','#ff9623','#dd621f'),ink,1.7);
      path(`M-87 19 C-27 23 10 -36 38 -7 Q${u-16} ${v-8} ${u+14} ${v+14} Q${u-10} ${v+3} ${u-29} ${v-9} C8 -27 -22 51 -77 43Z`,'#ffdfa1',null);
      path('M-78 -17 Q-29 -47 1 -52 Q-11 -33 -28 -30 L-23 -37 L-58 -16Z','#ffdb71',null);
      for(const [u,v,r,ang] of [[-32,-30,6,-.63],[-15,-43,5,-.4],[2,-34,6,.35],[14,-45,4,.27],[29,-32,7,.54],[41,-20,4,.5],[-12,-19,4,-.54],[-28,-11,5,-.63],[18,-22,4,.49],[60,-3,5,.65]]) {
        oval(u,v,r,r*.49,'#542521',null,1,ang);
      }
      quill(d,-18,-49,36,-44,3,-13,'#fff1a7');
      quill(d,22,-23,u-13,v-21,4,-14,'#ffd675');
    });
    group(px,py,.16*sin(t*1.4)+.09*yaw+.27*kick,1,1,()=>{
      const tilt=.17*air+.04*sin(t*3.2);
      blade(d,-21,-18,1,.04+.15*yaw+tilt,.84,.83,t);
      blade(d,20,-28,-1,.89+.1*yaw+tilt,.94,.94,t+.3);
      path('M-29 -21 Q2 -37 32 -39 L79 -63 Q71 -32 51 -24 L72 -29 L57 -9 Q76 -13 86 -20 L64 3 L75 3 Q63 25 37 31 L59 32 L25 51 L24 43 Q10 55 -9 61Z',
        linear(23,-22,60,37,'#fff4c9','#ffde94','#d06a24'),red,1.43);
      for(let i=0;i<4;i++) quill(d,27,6+7*i,69-3*i,-31+15*i,4,10,cream);
      group(-4,1,-.26-.1*yaw,1,1,()=>profile(d,s));
      quill(d,3,14,66,-8,3,13,cream);
      quill(d,8,25,61,23,3,5,cream);
      line('M-22 38 Q-7 46 12 38',red,1.1);
    });
  }

  // Espina flexible de la criatura del viento. Los anillos de la cola se
  // dibujan en el plano normal a la curva y se estrechan hacia el abanico.
  function ribbon(d,s) {
    const {path,oval,line,linear,group}=d,{t,yaw,pulse,action}=s;
    const wind=sin(PI*2*action)*pulse, drift=sin(2.2*t);
    const px=110+11*yaw+8*sin(t*1.8)+17*wind;
    const py=123+9*drift+4*s.lookY-18*pulse;
    const spine=[
      [px+15,py,21],[181+wind*39,py-19,25],[235+19*wind,py+5,26],
      [219+22*sin(1.7*t)-42*wind,173+8*drift,25],[132-31*wind,212+8*drift,22],
      [92+17*sin(1.73*t-1)+26*wind,251-13*pulse,18],[124+37*wind,304+8*drift,13],
      [189+21*wind,332-12*pulse,7],[242+11*sin(t*2.6),293+7*sin(t*2.6-1),3]
    ];
    const sample=(v,k)=>{
      const i=Math.min(7,Math.max(0,Math.floor(v))),u=v-i;
      const a=spine[Math.max(0,i-1)][k],b=spine[i][k],c=spine[i+1][k],e=spine[Math.min(i+2,8)][k];
      return b+.5*u*((c-a)+u*((2*a-5*b+4*c-e)+u*(3*b-3*c+e-a)));
    };
    const rings=[];
    for(let i=0;i<=96;i++){
      const u=i/12;
      const slope=k=>sample(u+.005,k)-sample(u-.005,k);
      const angle=Math.atan2(slope(1),slope(0));
      const bank=sin(t*2-u*.83)*.22+yaw*.12*cos(.8*u)+wind*.24;
      const r=sample(u,2)*(.89+.14*cos(u+bank));
      const x=sample(u,0),y=sample(u,1);
      const at=v=>[x-sin(angle)*r*v,y+cos(angle)*r*v];
      rings.push({x,y,angle,r,bank,at});
    }
    const band=(a,b,color,edge=null)=>{
      const points=rings.map((row,i)=>row.at(a+row.bank*(1-Math.abs(a))))
        .concat(rings.map(row=>row.at(b+row.bank*(1-Math.abs(b)))).reverse());
      path('M'+points.join('L')+'Z',color,edge,1.53);
    };
    d.shadow(190,366,118-17*pulse,9.5,.235);
    // Sedas de nube, una detrás del lomo y otra bajo la barbilla.
    group(184,101+drift*7,.16*sin(t*2-1),1,1,()=>{
      path('M-42 6 Q-9 -32 29 -15 C87 12 95 -9 76 -16 C114 -9 98 18 123 26 Q172 42 150 66 Q140 77 113 70 Q146 60 120 47 C87 29 85 65 37 40Z',
        linear(24,-20,42,66,flash,cream,'#f8bc74'),shade,1.3);
      path('M17 0 Q98 27 94 0 Q106 25 86 31 Q54 45 17 0Z','#fffaf0',null);
      quill(d,110,33,145,67,4,-21,flash);
    });
    const tail=rings[96];
    group(tail.x,tail.y,-.32+sin(t*2.6-2)*.24+.52*wind,.92+.09*pulse,1+.06*sin(2*t-1),()=>{
      const fan=new Path2D('M-4 4 C21 -11 0 -41 37 -66 Q52 -79 62 -73 L60 -62 Q78 -71 95 -53 L91 -44 Q118 -39 119 -25 L104 -21 Q127 -16 123 9 Q141 14 122 42 L104 39 L112 49 Q99 68 78 68 Q68 85 43 78 L43 66 Q36 65 31 52 Q31 17 -4 4Z');
      path(fan,
        linear(6,0,110,-6,'#b75517','#f49e18','#ffd74c','#ffc43d'),red,1.55);
      d.ctx.clip(fan);
      for(let j=0;j<21;j++) {
        const a=-1.52+j*.152,r=65+12*cos(3*a);
        const u=51+Math.cos(a)*r,v=72*sin(a);
        quill(d,5,3,u,v,j%3?1.4:3.4,-v*.39,j%3?'#d78515':'#ffe988');
      }
      quill(d,3,2,56,-66,6,-29,'#ffeeb1');
      line('M32 46 Q46 75 84 54 M61 -56 Q80 -61 89 -48',cream,1.5);
    });
    group(107,244+7*drift,.1*cos(2*t)+.18*wind,1,1,()=>{
      path('M58 -45 Q42 -38 3 -46 C-63 -56 -91 16 -45 34 Q-12 42 -35 19 C-18 25 -17 12 -23 1 Q-33 -23 6 -27 L-5 -14 Q34 -13 58 -45Z',
        linear(0,-45,10,20,'#f6b669',flash,cream),shade,1.2);
      quill(d,-52,17,-8,-39,4,-34,'#fffdf3');
    });
    band(-1,1,linear(92,109,245,268,ochre,'#ffc347','#ef771f','#ffd872'),ink);
    band(.51,.99,linear(100,111,200,232,cream,flash,'#ffdea2'));
    band(-.95,-.75,'#bf431866');
    band(.38,.47,'#ffa744');
    for(let j=9;j<89;j+=3) {
      const row=rings[j], [x,y]=row.at(-.34+.31*sin(j*1.48)+row.bank);
      const k=row.r*(.28+.07*sin(j*.7));
      oval(x,y,k,k*.53,j%2?'#522421':'#6d2d1f',null,1,row.angle+.33*sin(j));
      if(j%2) {
        const [u,v]=row.at(.17+row.bank);
        oval(u,v,k*.73,k*.32,'#502125',null,1,row.angle-.18);
      }
    }
    for(let j=3;j<88;j+=8) {
      const p=rings[j].at(-.68),q=rings[j+3].at(-.78);
      quill(d,...p,...q,2,1.6,'#fff1a5');
    }
    if(pulse>.001) {
      // Una ráfaga corta pasa delante del lomo y se disipa.
      group(181+31*wind,220,-.22+.12*wind,1,1,()=>{
        d.ctx.globalAlpha*=pulse;
        for(let j=0;j<3;j++){
          const a=action*PI*2-.55*j;
          const arc=u=>[143*cos(a-u),26*sin(a-u)+11*j];
          quill(d,...arc(0),...arc(.96),6-j*1.6,-7,flash);
          oval(...arc(1.09),2.6-j*.72,1.56,flash);
        }
      });
    }
    group(px,py,-.156+.054*yaw+.09*drift,.734,.734,()=>{
      group(8,21,.19*sin(t*2.7),1,1,()=>{
        path('M-12 -7 C-12 44 66 40 14 83 Q53 79 56 52 Q68 59 59 70 Q89 64 77 23 Q120 47 127 14 Q85 28 71 -16Z',
          linear(25,4,50,73,'#dc8727',cream,'#fffcdd'),shade,1.7);
        quill(d,31,9,38,70,6,-35,flash);
        quill(d,45,11,79,42,5,2,'#fff8cd');
      });
      const tilt=.17*sin(2.21*t)*.46+.19*pulse;
      blade(d,-21,-19,1,.52+tilt,.72,.68,t);
      blade(d,20,-21,1,1.15+tilt,.795,.76,t+.66);
      profile(d,s);
      for(const a of [-1,1]) {
        group(-26+a*12,32,.21*sin(t*2.9+a),a*.68,.82,()=>{
          path('M-2 0 Q37 4 57 23 C87 60 140 25 129 1 Q161 39 111 53 Q72 74 47 30 Q31 7 -2 0Z',cream,shade,1.2);
          quill(d,66,44,126,37,5,21,flash);
        });
      }
    });
  }

  IB.dreams.lince=(d,i,s)=>[seed,runner,ribbon][i](d,s);
})();
