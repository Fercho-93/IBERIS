// Brote de encina. La crin de cobre, el hocico y el par de astas siguen
// al cráneo. Las hojas se doblan con retraso al terminar la embestida.
(function(){
  const {sin,cos,abs,PI,max,min,sqrt}=Math;
  const {mat4}=glMatrix;
  const ink=[50,26,34],coal=[66,36,37],root=[91,40,37],bark=[120,52,38],
    red=[176,67,36],copper=[217,97,46],oak=[237,143,58],gold=[255,190,75],
    wheat=[255,215,145],cream=[255,238,189],sage=[117,155,82],lime=[203,210,90],
    pine=[52,85,58];
  const sides=[-1,1];
  const pulse=x=>x>0 && x<1 ? sin(PI*x)**2 : 0;
  IB.briznas=IB.briznas||{};
  IB.briznas.toro=()=>{
    const mesh=IB.animalMesh();
    const {loft,bone,oval,tube,blend,smooth,mound}=mesh;
    const hips=bone('grupa',null,[0,76,0]);
    const body=bone('tronco',hips,[0,76,0]);
    const neck=bone('testuz',body,[0,163,9]);
    const jaw=bone('mandíbula',neck,[0,164,45]);
    const bud=bone('brote',neck,[0,281,2]);
    const tuft=bone('flequillo',neck,[0,273,38]);
    const tail=bone('cola',body,[0,89,-43]);
    const tip=bone('borla',tail,[50,93,-85]);
    const arms=[],feet=[],ears=[],eyes=[];
    // La arista iluminada se curva con cada mechón. La punta conserva
    // el tono del pigmento incluso en la cara opuesta al sol.
    function stripe(a,b,c){
      return (_,u,v)=>{
        const ridge=.13*cos(2*PI*v)+.048*sin(10*PI*v+2*u);
        return blend(blend(a,b,smooth(u+ridge,0,.54)),c,smooth(u+ridge,.53,1.05));
      };
    }
    function lock(joint,rows,a,b,c,guide=[0,0,1]){
      tube(rows,guide,joint,stripe(a,b,c),2,12,3);
    }
    function mirror(d,rows) {
      return rows.map(([x,...rest])=>[d*x,...rest]);
    }
    // Hojas lobuladas, con nervadura más clara sobre el pliegue central.
    function leaf(joint,rows,light) {
      tube(rows,[0,0,1],joint,(_,u,a)=>{
        const rib=abs(cos(2*PI*a));
        const tint=blend(pine,sage,smooth(u,0,.6)*(.92-.19*rib));
        return blend(tint,light,.8*smooth(rib,.25,.02)+.52*smooth(u,.7,1));
      },7,16,2);
    }
    // El volumen de la mandíbula y las cuencas pertenece a una misma
    // superficie. Las manchas de la cara se adhieren a su profundidad.
    function headShape(y) {
      const t=(y-216)/80,r=sqrt(max(0,1-t*t));
      return [r*(99-7*t),r*78,10-8*t];
    }
    const relief=(x,y)=>14*mound(x,y-176,30,22)-4*mound(abs(x)-41,y-210,27,19)
      +5*mound(abs(x)-54,y-190,22,17)+4*mound(x,y-197,17,28);
    function depth(x,y) {
      const [rx,rz,z]=headShape(y);
      return z+rz*sqrt(max(0,1-(x/rx)**2))+relief(x,y);
    }
    const rings=Array.from({length:13},(_,i)=>[0,0,PI*(i/12-.5),1,1]);
    const chin=(_,[x,y,z])=>[neck,jaw,smooth(z,20,60)*smooth(y,165,158)*smooth(abs(x),52,17)];
    loft('z',rings,chin,p=>{
      const [x,y,z]=p;
      const shade=smooth(y+.095*abs(x),160,264);
      const base=blend(bark,red,shade*.82+.16*smooth(z,-15,65));
      return blend(base,root,smooth(z,48,-55)*.54+.34*smooth(y,203,166));
    },6,88,3,([u,v,angle])=>{
      const y=216+80*sin(angle),[rx,rz,z]=headShape(y);
      const x=u*rx;
      return [x,y,z+v*rz+smooth(v,0,.48)*relief(x,y)];
    });

    // Una cinta sigue los pómulos y las cejas. El borde fino sobresale
    // menos de una unidad del pelaje para que no flote al girar.
    function paint(d,joint,rows,fill,layer,id=6,count=12){
      loft('z',rows.map((r,i)=>[0,0,i,r[2],.54]),joint,fill,id,count,4,
        ([dy,dz,k])=>{
          const i=min(rows.length-2,Math.floor(k)),u=k-i;
          const x=d*(rows[i][0]+u*(rows[i+1][0]-rows[i][0]));
          const y=rows[i][1]+u*(rows[i+1][1]-rows[i][1])+dy;
          return [x,y,depth(x,y)+layer+dz];
        });
    }
    // La bellota de la frente deja dos hojas cortas entre las cejas.
    paint(1,neck,[[-6.3,219,0],[-4.5,220,5.6],[0,221.5,9.5],[4.5,220,5.6],[6.3,219,0]],
      p=>blend(oak,wheat,smooth(p[1],212,232)),1.2);
    for(const d of sides){
      paint(d,neck,[[2,206,0],[7,212,3.8],[13,216,3],[18,218,0]],root,1.14);
      const lash=bone('pestaña '+d,neck,[d*40,209,75]);
      const eyelid=bone('párpado '+d,neck,[d*40,209,75]);
      const iris=bone('mirada '+d,eyelid,[d*40,209,75]);
      eyes.push({d,eyelid,iris,lash});
      paint(d,neck,[[0,188,12],[14,192,16],[30,198,16],[47,206,16],
        [59,210,13],[71,209,10],[82,201,0]],(_,u)=>blend(cream,wheat,u*u),.8);
      paint(d,neck,[[46,197,1],[57,198,5],[67,199,7],[79,194,0]],wheat,1.1);
      paint(d,neck,[[17,218,0],[32,232,4],[48,240,6],[65,243,0]],oak,.8);
      paint(d,lash,[[13,198,0],[22,200,1.55],[38,205,1.95],[52,213,2.05],[64,221,0]],ink,2.7,3);
      paint(d,eyelid,[[12,197,0],[23,204,10],[35,209,15],[46,214,15],[57,219,11],[69,227,0]],
        ink,2.1,3,16);
      paint(d,eyelid,[[17,197,0],[26,203,7],[37,208,11],[46,213,10.6],[54,217,7.8],[60,221,0]],
        p=>blend([255,246,203],wheat,smooth(p[1],201,226)),3.1,3,16);
      paint(d,iris,[[26,207,0],[29,207,6.1],[34,208,9.1],[39,209,10.2],
        [44,211,8.5],[48,213,5],[50,214,0]],
        p=>blend(gold,[149,52,12],smooth(p[1],199,217)),4.1,1,16);
    }
    const nose=bone('morro',neck,[0,174,94]);
    loft('y',[[0,166,92,0,0],[0,168,96,12,6],[0,173,97,20,8],[0,180,96,22,9],
      [0,185,94,17,7],[0,186,92,5,3],[0,186,92,0,0]],nose,
      p=>blend(ink,[118,63,52],smooth(p[1],168,183)),6,24,2);
    for(const d of sides){
      oval(nose,[d*12,177,103],[4.9,3.3,1.1],ink,3,[0,18*d,24*d],12);
    }
    oval(nose,[-3,182,104.1],[4.5,1.22,.55],[237,163,121],3,[0,-6,5],12);
    // La línea del labio se abre desde el centro. Los extremos de
    // ambos labios se mantienen juntos mientras rumia de lado a lado.
    const lip=(_,[x,y])=>[neck,jaw,smooth(y,162.6,160.4)*smooth(abs(x),17,1)];
    paint(1,lip,[[-19,165,.1],[-13,162,1.15],[-7,161.5,1.55],[0,161.5,1.56],
      [7,161.5,1.55],[13,162,1.15],[19,165,.1]],p=>blend(ink,[161,69,55],smooth(p[1],161,159.7)),2.4,3,16);
    // Cuernos recios en la base y translúcidos de color hacia la punta.
    for(const d of sides){
      const arc=mirror(d,[[60,252,4,14,14],[84,258,5,21,20],[110,266,7,23,22],
        [132,283,9,17,17],[137,303,7,11,11],[129,320,4,7,7],
        [117,329,0,3.8,3.8],[105,330,-2,0,0]]);
      tube(arc,[0,0,1],neck,(_,u,a)=>{
        const facet=.5+.38*cos(PI*2*a)+.11*sin(12*PI*a);
        const ridge=.079*sin(41*u+.6*sin(6.28*a))*(1-smooth(u,.3,.76));
        const tone=blend([148,60,21],gold,smooth(u+.19*facet,.09,.63)+ridge);
        return blend(tone,cream,smooth(u+.19*facet,.6,1));
      },4,20,4);
      const ear=bone('oreja '+d,neck,[d*79,224,1]);
      const mane=bone('crin '+d,neck,[d*68,216,7]);
      ears.push({ear,mane,d});
      tube(mirror(d,[[69,224,0,9,10],[94,227,0,16,10],[114,231,-3,14,7],
        [132,240,-6,6,3],[142,244,-8,0,0]]),[0,0,1],ear,(_,u,v)=>{
          const inside=smooth(sin(2*PI*v),.34,.66);
          const base=blend(bark,coal,smooth(u,.2,.9));
          return blend(base,[239,148,91],inside*smooth(u,.26,.56)*smooth(u,.9,.68));
        },2,18,3);
      // Patillas con dos puntas y mechón de color bajo el ojo.
      lock(neck,mirror(d,[[73,230,20,10,9],[87,212,31,20,15],[100,196,29,12,9],[118,190,20,0,0]]),red,copper,oak);
      lock(mane,mirror(d,[[71,218,14,12,15],[85,195,16,24,17],[95,176,15,12,12],[106,160,1,0,0]]),bark,red,copper);
      lock(neck,mirror(d,[[59,209,65,6,4],[71,206,68,8,8],[84,198,60,7,7],[96,183,36,0,0]]),wheat,wheat,oak);
      lock(mane,mirror(d,[[70,198,42,13,13],[79,176,47,16,14],[78,156,43,9,7],[70,138,39,0,0]]),bark,red,bark);
      // Mechones superpuestos junto al nacimiento de las astas.
      lock(neck,mirror(d,[[23,283,22,10,12],[47,276,32,19,22],[63,260,44,15,14],[87,244,39,0,0]]),oak,copper,red);
      lock(neck,mirror(d,[[45,282,-2,8,13],[67,272,-3,15,13],[85,255,-4,9,10],[92,242,-6,0,0]]),oak,red,bark);
      for(let i=0;i<3;i++){
        lock(mane,mirror(d,[[32-i*4,271,-19,9,15],[68-17*i,250,-41-9*i,20,22],
          [77-20*i,208,-48-10*i,26,19],[70-17*i,179,-56-9*i,16,11],[70-15*i,152-5*i,-51-8*i,0,0]]),
          copper,bark,coal,[0,0,1]);
      }
    }
    // Remolino frontal y ruedo de pelaje detrás de las orejas.
    lock(tuft,[[-29,279,-22,5,8],[3,290,5,28,21],[14,283,35,24,17],[13,264,61,17,11],[-1,236,81,0,0]],oak,wheat,oak);
    lock(tuft,[[14,285,1,6,6],[-15,289,27,19,15],[-32,277,43,17,11],[-39,260,55,9,6],[-52,250,59,0,0]],gold,oak,copper);
    lock(tuft,[[0,289,12,9,8],[-13,291,39,12,12],[-19,275,59,8,6],[-15,260,75,0,0]],wheat,wheat,oak);
    lock(neck,[[7,279,0,14,13],[5,279,-34,27,19],[-7,260,-66,40,19],[-8,218,-81,32,13],[0,156,-83,0,0]],oak,copper,bark);
    tube([[0,278,-1,6,5],[1,301,0,4,4],[12,318,-1,2.1,2],[21,327,-2,.1,.1]],
      [0,0,1],bud,stripe(pine,sage,lime),7,8,3);
    leaf(bud,[[2,298,-3,0,0],[10,307,-2,9,4],[16,314,-1,16,6],
      [20,319,-2,11,4],[23,322,-3,16,6],[28,328,-6,13,4],[36,339,-10,10,4],[55,348,-14,0,0]],lime);
    leaf(bud,[[4,301,1,1,1],[-5,308,3,7,3],[-15,312,6,11,4],[-20,314,7,8,4],
      [-25,317,10,11,5],[-34,324,9,11,5],[-58,324,14,0,0]],[174,191,89]);
    // Pelaje del pecho, más claro hacia el centro y bajo la mandíbula.
    loft('y',[[0,38,-8,0,0],[0,45,-8,43,33],[0,65,-5,59,48],
      [0,98,-2,67,53],[0,132,-4,76,58],[0,159,-9,73,55],[0,181,-7,42,38],[0,190,-3,0,0]],
      (_,p)=>[hips,body,smooth(p[1],50,118)],([x,y,z])=>{
        const fur=blend(coal,bark,smooth(y,42,132));
        const edge=abs(x)+5*sin(x*.31);
        return blend(fur,oak,.77*smooth(z,20,48)*smooth(y,56+edge*.68,77+edge*.68));
      },0,36,3);
    lock(body,[[0,164,29,17,13],[0,136,49,43,21],[0,115,55,33,13],
      [0,98,53,14,9],[0,82,53,0,0]],bark,wheat,cream);
    for(const d of sides){
      lock(body,mirror(d,[[24,156,22,10,12],[43,143,32,28,21],[45,123,40,22,12],[36,96,46,0,0]]),bark,copper,oak);
      lock(body,mirror(d,[[9,160,40,12,10],[28,139,49,21,17],[33,121,52,16,11],[27,105,63,0,0]]),red,wheat,oak);
      const arm=bone('brazo '+d,body,[d*65,132,0]);
      const elbow=bone('codo '+d,arm,[d*95,101,11]);
      const fist=bone('puño '+d,elbow,[d*103,84,25]);
      arms.push({d,arm,elbow,fist});
      const sleeve=t=>t<4.4?[arm,elbow,smooth(t,2,4.4)]:[elbow,fist,smooth(t,4.4,5.25)];
      tube(mirror(d,[[49,136,-3,11,15],[68,129,-1,26,25],[84,118,2,24,23],
        [97,101,11,19,21],[103,88,21,24,24],[104,75,31,25,24],
        [104,64,37,17,15],[103,60,37,0,0]]),[0,0,1],sleeve,
        (_,u,v)=>blend(stripe(red,copper,root)(null,u,v),coal,smooth(u,.48,.72)),0,20,3);
      lock(arm,mirror(d,[[58,149,12,9,10],[77,139,14,22,17],[95,125,15,14,13],[116,121,12,0,0]]),bark,copper,oak);
      lock(arm,mirror(d,[[61,146,-9,10,13],[80,138,-10,23,17],[97,120,-11,17,13],[112,102,-9,0,0]]),bark,red,copper);
      lock(arm,mirror(d,[[60,136,18,8,11],[76,126,21,16,12],
        [87,113,24,9,8],[101,108,31,0,0]]),bark,copper,oak);
      lock(fist,mirror(d,[[82,102,19,7,10],[95,96,33,12,11],
        [110,93,42,10,6],[125,89,39,0,0]]),root,red,copper);
      const knuckle=stripe(ink,coal,[133,72,48]);
      for(const offset of [-10.2,10.2]){
        loft('y',mirror(d,[[104+offset,52,42,0,0],[104+offset,55,43,9,12],[104+offset,66,44,12,16],
          [104+offset,79,41,12,16],[104+offset,88,34,8,7],[104+offset,91,32,0,0]]),
          fist,knuckle,4,14,2);
      }
      oval(fist,[d*84,76,40],[10,13,12],coal,4,[0,0,d*-22],14);
      // Repartir el muslo entre la cadera y la rodilla deja libre
      // el tobillo para conservar el apoyo.
      const foot=bone('pezuña '+d,null,[d*44,0,9]);
      const knee=bone('rodilla '+d,null,[d*40,46,0]);
      feet.push({d,foot,knee});
      loft('y',mirror(d,[[44,12,4,12,13],[45,24,1,18,19],[44,38,-4,20,21],
        [41,53,-6,25,27],[36,73,-4,23,21],[35,85,-6,0,0]]),
        t=>t<2.4?[foot,knee,smooth(t,.8,2.4)]:[knee,hips,smooth(t,2.4,4.35)],
        stripe(coal,bark,root),0,20,3);
      for(const offset of [-11,11]){
        const x=44+offset;
        loft('y',mirror(d,[[x,0,8,0,0],[x,.4,8,10,18],[x,2,9,11.3,25],[x,8,9,12.4,26],
          [x,16,7,12.6,22],[44+offset*.74,25,4,10,16],[44+offset*.45,30,1,0,0]]),
          foot,(_,u,a)=>blend(ink,[129,72,51],.17+.77*u+.12*cos(a*6*PI)),4,16,3);
      }
    }
    tube([[0,94,-37,6,6],[9,82,-61,6,6],[33,80,-82,5,5],[50,93,-85,4,4],
      [62,113,-79,3,3]],[0,0,1],u=>[tail,tip,smooth(u,2.4,3.8)],bark,0,12,4);
    lock(tip,[[56,102,-80,3,3],[63,113,-79,11,10],[67,128,-83,9,9],[62,144,-93,0,0]],root,copper,oak);
    leaf(tip,[[61,112,-78,0,0],[72,120,-80,8,4],[81,124,-82,6,3],[91,135,-87,0,0]],lime);
    const lid=mat4.create();
    return mesh.finish(s=>{
      const {t,rest,pet,eat,lookX,lookY,action,kind,
        hipFold=rest,chestFold=rest,tuck=rest,stretch=0,jump=0,compression=0,
        guard=0,hit=0,dodge=0,paw=0,tilt=0,lean=0,shake=0,
        concern=0,joy=0,listen=0,investigate=0,prick=0,
        brake=0,earAim=0,irisX=lookX,irisY=lookY,sway=0,airTime=0}=s;
      const phase=2*PI*s.phase,awake=1-tuck;
      // Al arrodillarse todavía recoloca las pezuñas. Amortiguar entonces
      // la oscilación de la marcha para que el pecho no vuelva a rebotar.
      const upright=1-.93*chestFold;
      const walk=s.walk*upright,turn=(s.turn||0)*upright;
      const stride=(s.stride??(-s.walk*cos(phase)))*upright;
      const weight=(s.load??(-s.walk*sin(phase)))*upright;
      const gait=walk*(1-jump);
      const counter=.026*gait*(stride-weight);
      const armTrail=s.arm==null?.47*weight-.14*stride:s.arm*upright-stride;
      const breath=s.breath??sin(t*2.52+.22*sin(t*1.1));
      const shift=sway*awake*upright*(1-walk);
      const chew=s.expression?.chew??eat*sin(t*7.6+.24*sin(t*4.1));
      const alert=max(prick,listen*.53);
      const snort=max(paw,investigate*(1-eat)*(.58+.42*sin(t*12+.7*sin(t*3))));

      // Las manos empiezan a subir antes de despegar. El pecho anticipa
      // el contacto y los mechones aún se mueven al recuperar el apoyo.
      const air=airTime*1.3;
      const push=pulse((air-.11)/.34),catchDown=pulse((air-.51)/.46);
      const settle=pulse((air-.84)/.3);

      // Antes de la cornada carga atrás. La máxima extensión coincide con
      // el contacto en la arena. El golpe corto lo dirige el brazo derecho.
      const coil=smooth(action,0,.26)*smooth(action,.47,.29);
      const drive=smooth(action,.24,.48)*smooth(action,.78,.53);
      const after=smooth(action,.57,.79)*smooth(action,1,.8);
      const punch=kind==='basico'?drive:0,charge=drive-punch;
      // Durante la embestida las manos siguen al pecho y regresan a la
      // guardia después de las astas. El puñetazo conserva el impacto.
      const gather=smooth(action,.04,.31)*smooth(action,.5,.32);
      const reach=kind==='basico'?0:smooth(action,.28,.53)*smooth(action,.89,.61);
      const release=smooth(action,.34,.57)*smooth(action,.96,.68);
      const tracking=awake*upright*(1-.65*charge);
      const brace=min(1,max(coil,compression,guard));
      const ready=(s.ready||0)*(1-max(drive,brace,hit,dodge));
      const bounce=walk*(5.6*weight*weight-3.85);
      const {touchRoll=0,touchPitch=0,touchDrop=0}=s;
      const sink=33*hipFold+(1-hipFold)*(12*brace+6*hit+5*charge+5*paw+4*ready)+4*touchDrop;

      // Las caderas siguen el apoyo y las costillas compensan el giro.
      // Al recogerse, el pecho se inclina antes de bajar la grupa.
      hips.rotate(0,-.093*stride,-.038*weight-.02*shift,
        [5*shift+7*weight-7*dodge+3*lean-1.4*touchRoll,
          (1.1+1.34*awake)*breath+bounce-sink+3*after+3*stretch-2*abs(brake),
          5*gait-11*(hipFold+chestFold)-13*coil+20*charge+8*punch-9*hit+3*brake]);
      body.rotate(.026*breath+.59*chestFold+.067*walk+.08*eat+.12*paw+.14*guard
          -.106*coil+.226*charge-.073*after-.09*stretch-.11*hit+.065*jump+.048*ready
          +.055*brake+.094*catchDown-.057*push-.047*settle+.061*touchPitch,
        .048*shift+.166*stride+.038*weight+counter+.082*turn+.064*shake-.18*coil+.095*charge-.24*punch,
        .03*shift+.021*weight-.053*turn-.056*lean+.09*dodge+.032*shake-.061*touchRoll);
      // Al cambiar de apoyo, compensar parte de la rotación de los hombros
      // y de la caída de las caderas para estabilizar las astas y la vista.
      neck.rotate(-.009*breath+.146*lookY*tracking+.115*tuck-.094*pet+.072*chew
          +.121*charge+.17*coil-.07*after+.06*concern+.07*snort-.083*alert-.068*stretch
          -.024*brake-.054*push+.033*catchDown+.036*settle,
        .27*lookX*tracking+(.097*turn+.094*shake)*awake-.07*stride-.034*weight-counter+.11*coil-.069*charge-.062*tuck,
        (.016*shift+.111*pet+tilt)*tracking-.026*chew+.034*turn-.051*tuck+.013*weight,
        [0,-15*tuck-4*concern+2*joy-.39*bounce+1.7*snort,-3*tuck+3*snort]);
      const jawOpen=s.expression?.jaw??eat;
      jaw.rotate(.132*jawOpen,0,0,[2.1*(s.expression?.side||0),-.4*jawOpen,.84*jawOpen]);
      nose.rotate(-.053*chew,0,0,[0,1.15*chew+pet,chew+snort],
        [1+.078*snort+.02*jawOpen,1+.126*snort+.042*jawOpen,1]);

      // El brote rebasa el movimiento de la frente y vuelve al asentarse
      // el peso. La borla sigue a la base de la cola con otra fase.
      const recoil=.31*coil-.34*charge+.19*after+.18*brace-.16*jump
        +.18*brake+.21*push-.24*catchDown+.15*settle;
      tuft.rotate(.026*breath-.18*recoil+.04*shake,0,.024*shift+.048*after-.03*turn);
      bud.rotate(.053*breath+recoil-.098*stride-.12*paw+.1*hit,
        .12*shift-.27*turn-.16*shake-.1*earAim,
        (.064*sin(t*2.11-.43+.61*breath)+.19*pet-.12*weight+.21*shake)*awake+.14*turn);
      // Latigazo ocasional de la cola, con un retorno más lento. La borla
      // sigue el mismo arco una fracción de segundo después de la raíz.
      const swish=(t+.42*sin(t*.71))%6.4;
      const sweep=u=>.66*pulse((u-1.23)/.78)-.36*pulse((u-1.86)/1.07);
      tail.rotate((.108*breath+.16*paw)*awake+.19*pet+.24*jump+.1*coil,
        (sweep(swish)+.18*shift+.32*turn-.21*stride+.21*brake)*awake-.31*hipFold,
        .12*shift-.17*hipFold+.12*catchDown);
      tip.rotate(.083*sin(t*2.3-1.13)*awake-.14*recoil,
        (sweep(swish-.17)-.18*weight+.14*turn)*awake,-.13*shift);
      for(const {ear,mane,d} of ears){
        const attend=max(0,d*earAim);
        const flick=sin(t*4.85+d)*.23*smooth(sin(t*1.31+d+.72*breath),.92,1);
        ear.rotate(.095*pet-.12*listen,d*(-.145*charge+.14*pet+.21*attend)-.09*turn,
          d*((flick+.19*attend)*awake-.24*tuck-.21*coil+.14*after-.08*concern
            +.17*listen-.12*snort-.19*catchDown+.1*settle)-.1*shake);
        mane.rotate(-.16*recoil+.033*brake,.046*turn-.052*shake,
          d*(.018*breath+.053*brace+.04*jump)+.04*turn-.039*shake);
      }
      for(const {d,eyelid,iris,lash} of eyes){
        // El párpado se cierra a lo largo del eje oblicuo de la mirada.
        const shut=.96*max(s.blink,tuck);
        mat4.identity(lid);
        lid[1]=d*.48*shut;
        lid[5]=1-shut;
        lid[13]=(209-.48*40)*shut;
        lid[14]=-11*smooth(shut,.72,.91);
        lash.rotate(0,0,0,[0,0,-6*(1-smooth(shut,.68,.78))]);
        mat4.multiply(eyelid.skin,neck.skin,lid);
        iris.rotate(0,0,0,[irisX*2.86,-irisY*1.8,-d*irisX*.95]);
      }
      for(const {d,arm,elbow,fist} of arms){
        // Al salir de la guardia, el puño cae bajo el hombro. Su masa
        // retrasa primero el antebrazo y, algo más, los nudillos.
        const trail=d*armTrail;
        const swing=d*(stride+.12*weight*(1-gait));
        const curl=gait*max(0,-d*stride)**2;
        const pendulum=.49*gait+(.34-.075*gait)*swing-.07*curl;
        const jab=d===1?punch:0;
        arm.rotate(-.12+pendulum-.31*chestFold+.38*gather-(.66+.097*d)*reach-1.09*jab
            -.15*pet*upright-.76*eat-.083*chew+.071*d*awake*(1-.79*walk)-.71*guard-.39*stretch
            -(.35+.17*d)*ready-.14*brake-.17*push-(.28+.17*d)*jump+.13*catchDown,
          -d*(.078+.18*gather-.15*reach+.81*eat+.46*guard+.14*ready),
          d*(.045+.05*gait-.105*curl+.029*breath+.12*brace+.082*shift+.46*jump+.33*stretch-.04*chestFold
            +.08*push+.11*catchDown)+.046*weight);
        const flexion=.42*gait-.56*curl+(.23*gait-.14)*swing+.2*trail-.08*d*weight*(1-gait);
        elbow.rotate(-.28+flexion-.057*breath-.12*pet*upright-.36*gather+.19*release
            -.15*eat-.4*guard+.15*chestFold+.16*push-.21*jump-.15*catchDown+.1*settle,
          .1*d,-d*(.07+.19*gather+.02*chestFold));
        // Al dormir, apoya un puño poco antes que el otro. El peso queda
        // en los nudillos mientras el pecho sigue respirando.
        if(hipFold>.55){
          const support=smooth(hipFold,.66-.08*d,.96-.04*d);
          const [x,y,z]=elbow.at([d*114.2,52,42]);
          elbow.skin[12]+=support*(d*107-x);
          elbow.skin[13]+=support*(.7-y);
          elbow.skin[14]+=support*(48-z);
        }
        fist.rotate(.18*trail,-.07*d*gait,.055*d*trail);
      }
      for(const {d,foot,knee} of feet){
        // El pivote está en la suela. Una pezuña plantada conserva su
        // contacto aunque se incline el tronco o gire el cuerpo.
        const lift=max(0,d*sin(phase))*walk;
        const step=s.steps?.[d===-1?0:1]??{pitch:.22*lift,yaw:0,
          x:d*(1.8*lift+5*hipFold),y:14*lift,z:d*21*stride+32*hipFold};
        // En el aire recoge más el lado derecho y estira ambas patas
        // al volver al suelo. El arco lo resuelve el claro.
        const flex=jump*(1+.22*d);
        foot.rotate(step.pitch+.24*flex,step.yaw+.082*d,0,
          [step.x,step.y+13*flex,step.z-13*flex]);
        // Al acortarse la distancia entre grupa y pezuña, la rodilla
        // avanza. Al tumbarse se abre para dejar sitio a la barriga.
        const hip=hips.at([d*36,71,-5]),ankle=foot.at([d*44,21,5]);
        const length=Math.hypot(hip[0]-ankle[0],hip[1]-ankle[1],hip[2]-ankle[2]);
        const bend=smooth(length,52+8*gait,32);
        const arc=gait*bend*15/Math.max(1,length);
        knee.rotate(0,0,0,[
          .5*(hip[0]+ankle[0])-d*40+d*(4*bend+10*hipFold),
          .5*(hip[1]+ankle[1])-46+5*bend*(1-gait)+arc*(ankle[2]-hip[2])+7*hipFold,
          .5*(hip[2]+ankle[2])+13*bend*(1-gait)+arc*(hip[1]-ankle[1])+6*hipFold]);
      }
    });
  };
})();
