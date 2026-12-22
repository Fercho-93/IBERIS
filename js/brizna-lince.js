// Ascua. Las orejas, patillas, guedejas y la cola definen la silueta
// incluso de espaldas. La máscara sigue el relieve de la misma cabeza.
(function(){
  IB.briznas=IB.briznas||{};
  IB.briznas.lince=()=>{
    const m=IB.animalMesh(),{bone,tube,loft,oval,blend,smooth,mound}=m;
    const {sin,cos,abs,PI,max,min}=Math;
    const ink=[50,29,39],char=[81,40,40],cocoa=[122,55,34],red=[182,69,26];
    const rust=[218,95,28],honey=[248,147,44],gold=[255,190,79],sun=[255,218,122];
    const milk=[255,240,201],ivory=[255,249,221],sand=[235,174,99],rose=[208,107,65];
    const sides=[-1,1];
    const pelvis=bone('pelvis',null,[0,68,0]),chest=bone('chest',pelvis,[0,87,0]);
    const head=bone('head',chest,[0,168,4]),crest=bone('crest',head,[0,273,-8]);
    const tail=bone('tail',pelvis,[0,71,-42]),brush=bone('brush',tail,[63,84,-101]);
    const arms=[];
    // Pinchos curvos con una pincelada clara junto al filo.
    function wisp(joint,rows,a,b,guide=[0,0,1],id=2){
      tube(rows,guide,joint,(_,u,v)=>{
        const plume=blend(a,b,smooth(u,.06,.94));
        return blend(plume,sun,.18*smooth(u,.02,.72)*max(0,sin(v*2*PI+.5))**4);
      },id,12,3);
    }
    function pair(joint,sign,rows,a,b){
      wisp(joint,rows.map(([x,...rest])=>[x*sign,...rest]),a,b);
    }

    // El vientre forma una pera con la cintura algo recogida.
    loft('y',[[0,41,-7,4,4],[0,47,-6,38,31],[0,66,-6,54,44],
      [0,97,-2,49,41],[0,124,3,53,43],[0,143,3,58,43],
      [0,158,3,41,38],[0,178,4,2,2]],j=>[pelvis,chest,smooth(j,1.3,4.7)],
      ([x,y,z])=>{
        let c=blend(red,honey,smooth(y,42,128));
        if(z>0) c=blend(c,blend(sand,milk,smooth(y,57,115)),
          smooth(27+6*cos(y*.078)-abs(x),-2,4)*smooth(y,54,79));
        else c=blend(c,cocoa,.71*smooth(15-abs(x)+10*cos((y+x*.2)*.24),-2,12)*smooth(y,61,83));
        return c;
      },0,38,3);
    // Cola de llama corta, con dos cintas oscuras y un extremo de tinta.
    const plume=j=>[tail,brush,smooth(j,1.8,3.8)];
    tube([[0,72,-32,7,9],[10,56,-71,14,15],[46,66,-95,20,19],[76,93,-103,25,26],
      [94,132,-93,26,22],[113,154,-73,15,12],[123,181,-53,.2,.2]],[0,0,1],
      plume,(_,u,v)=>{
        const t=u+.012*cos(v*PI*4);
        const c=blend(rust,gold,smooth(u,.18,.61));
        return blend(c,ink,max(smooth(t,.714,.739),smooth(t,.54,.56)*smooth(t,.652,.63)));
      },2,22,6);
    wisp(brush,[[84,99,-102,11,8],[110,119,-88,15,11],[134,149,-67,.1,.1]],cocoa,ink);
    wisp(brush,[[89,121,-102,9,10],[80,139,-89,10,9],[90,162,-79,.1,.1]],ink,char);

    // Perfil facial de arcos continuos, con pómulo alto, barbilla corta,
    // puente nasal modelado y cuencas ligeramente hundidas.
    const profile=[
      [0,137,19,1,1],[0,142,18,35,38],[0,153,13,61,61],
      [0,174,9,85,72],[0,199,7,91,78],[0,227,3,87,78],
      [0,251,-2,79,71],[0,272,-5,57,50],[0,282,-4,36,32],[0,286,-5,1,1]];
    loft('y',profile,head,([x,y,z])=>blend(rust,honey,.52+.37*sin((y-162)*.021)),8,88,5,([x,y,z])=>{
      const a=abs(x);
      const shape=14*mound(a,y-186,18,23)+8*mound(a-15,y-177,18,16)
        +8*mound(a-53,y-184,28,21)-6*mound(a-36,y-207,23,14)
        +6*mound(a-36,y-225-.25*(a-35),28,11);
      return [x,y,z+shape*smooth(z,10,55)];
    });
    // El mechón superior se inclina con retraso al detener el giro.
    wisp(crest,[[-15,268,7,17,14],[-16,281,0,15,11],[-7,295,-9,9,6],[9,305,-15,.1,.1]],rust,gold);
    wisp(crest,[[6,272,4,13,11],[16,282,-1,10,9],[32,293,-8,.1,.1]],rust,honey);
    for(const d of sides){
      const suffix=d<0?'L':'R';
      const ear=bone('ear'+suffix,head,[d*60,257,-12]);
      const tip=bone('tip'+suffix,ear,[d*89,315,-21]);
      const cheek=bone('cheek'+suffix,head,[d*66,191,25]);
      const upper=bone('arm'+suffix,chest,[d*48,134,3]);
      const hand=bone('hand'+suffix,upper,[d*78,97,23]);
      const foot=bone('foot'+suffix,null,[d*44,0,15]);
      const knee=bone('knee'+suffix,null,[d*39,46,1]);
      arms.push({d,ear,tip,cheek,upper,hand,foot,knee});
      const mirror=rows=>rows.map(([x,...r])=>[x*d,...r]);
      // Oreja de sección triangular. La cuenca rojiza y el reborde
      // negro se modelan sobre una única piel.
      loft('y',mirror([[56,235,-14,18,17],[61,255,-11,32,25],[69,273,-10,31,23],
        [76,294,-12,23,18],[84,311,-16,13,9],[89,322,-19,.4,.4]]),
        ear,([x,y,z],u,v)=>{
          const a=2*PI*v;
          const interior=sin(a)-.36*d*cos(a)+.11*sin(u*13);
          let c=blend(rust,gold,smooth(z,-31,6));
          c=blend(c,blend(rose,char,smooth(y,265,305)),smooth(interior,.58,.68));
          return blend(c,ink,smooth(y+.45*(abs(x)-78),298,305));
        },0,30,4,([x,y,z])=>[x,y,z-8*smooth(z,0,10)*mound(abs(x)-69,y-280,17,22)]);
      pair(ear,d,[[51,253,15,11,8],[62,268,15,10,7],[79,294,6,.1,.1]],sand,milk);
      pair(ear,d,[[62,249,11,12,6],[76,260,12,9,6],[89,276,6,.1,.1]],sand,ivory);
      pair(tip,d,[[84,303,-15,6,6],[89,318,-19,8,7],[90,335,-22,5,4],[83,349,-20,.1,.1]],ink,ink);
      pair(tip,d,[[89,313,-17,4,4],[99,326,-23,4,3],[103,340,-26,.1,.1]],ink,ink);
      // Las patillas forman tres filos claros bajo el antifaz.
      pair(cheek,d,[[66,195,17,25,18],[93,192,11,18,16],[119,211,0,.1,.1]],red,cocoa);
      pair(cheek,d,[[64,180,13,23,19],[96,171,10,20,17],[118,180,-2,.1,.1]],char,ink);
      pair(cheek,d,[[62,173,10,17,19],[83,155,8,13,12],[91,130,-4,.1,.1]],char,ink);
      pair(cheek,d,[[54,177,49,14,11],[76,182,40,17,14],[97,188,28,8,6],[113,201,21,.1,.1]],sand,milk);
      pair(cheek,d,[[53,170,45,17,12],[78,166,35,15,13],[104,169,22,.1,.1]],milk,ivory);
      pair(cheek,d,[[55,165,36,18,11],[72,152,32,13,9],[83,133,16,.1,.1]],sand,milk);
      // Collar natural de pelo que arranca del esternón.
      pair(chest,d,[[22,145,35,20,17],[41,129,40,14,12],[52,114,42,.1,.1]],sand,milk);
      pair(chest,d,[[10,145,42,22,17],[22,122,49,14,11],[18,102,45,.1,.1]],sand,ivory);

      // Brazos, con codo curvado y mitón de tres dedos.
      tube(mirror([[34,135,0,8,9],[54,131,1,21,21],[70,112,12,18,17],
        [79,97,24,17,17],[91,87,38,21,20],[98,81,46,16,17],[102,76,51,.1,.1]]),
        [0,0,1],j=>[upper,hand,smooth(j,2,4)],(_,u,v)=>{
          const a=u+.013*cos(v*6*PI);
          const base=blend(rust,gold,smooth(u,.06,.42));
          return blend(base,ink,max(smooth(a,.56,.61),.83*smooth(a,.34,.37)*smooth(a,.49,.45)));
        },0,20,4);
      pair(upper,d,[[62,120,7,13,10],[78,124,4,10,10],[94,135,-6,.2,.2]],rust,gold);
      oval(hand,[d*96,82,45],[22,22,23],char,0,[0,0,0],18);
      for(let j=0;j<3;j++){
        oval(hand,[d*(86+10*j),72+abs(j-1)*3,57-abs(j-1)*3],[8,11,10],
          (_,u)=>blend(ink,char,u),0,[0,d*11,-d*15],12);
      }
      oval(hand,[d*80,88,56],[8.8,11,10],ink,0,[0,0,-d*12],12);

      // Mechones laterales y marcas que rompen la simetría en la nuca.
      wisp(head,[[40*d,222,-47,22,10],[66*d,203,-43,18,11],[83*d,183,-51,.1,.1]],red,honey);
      wisp(head,[[34*d,202,-53,18,9],[55*d,187,-49,14,9],[61*d,163,-46,.1,.1]],cocoa,rust);
      // Piernas cortas con el talón sujeto al suelo al respirar.
      tube(mirror([[28,79,-8,14,19],[35,63,-7,26,27],[39,46,1,24,24],
        [43,27,6,17,18],[44,12,14,17,19]]),[0,0,1],j=>j<2?[pelvis,knee,smooth(j,.35,2)]:[knee,foot,smooth(j,2,3.65)],
        (_,u,v)=>blend(rust,char,smooth(u+.04*sin(v*12),.47,.54)),0,20,4);
      loft('y',mirror([[44,0,16,14,22],[44,4,15,22,29],[44,13,14,25,30],
        [44,23,11,23,24],[44,30,7,15,15],[44,33,6,.1,.1]]),foot,ink,0,18,3);
      for(let j=-1;j<2;j++) oval(foot,[d*(44+13*j),11,36-abs(j)*4],[10,10,12],
        (_,u)=>blend(cocoa,sand,u*.7),0,[0,0,0],14);
    }
    wisp(chest,[[0,142,47,24,12],[0,117,51,13,10],[0,93,42,.1,.1]],sand,milk);

    const beat=(p,l,r)=>p>l&&p<r?sin(PI*(p-l)/(r-l))**2:0;
    return m.finish(s=>{
      const {t,action:a,walk,rest,lookX,lookY,pet,eat,turn=0,tilt=0,stretch=0,
        sit=0,compression=0,jump=0,guard=0,dodge=0,hit=0,prick=0,shake=0,
        greet=0,paw=0,listen=0,joy=0,concern=0,investigate=0,stalk=0,ready=0}=s;
      // El felino se sienta sobre la grupa, adelanta las manos, deja
      // caer el pecho y, al final, apoya la barbilla. Al despertar
      // recorre los mismos apoyos en orden inverso.
      const hips=max(s.hipFold??smooth(rest,0,.63),.76*sit);
      const fold=s.chestFold??smooth(rest,.23,.82),tuck=s.tuck??smooth(rest,.56,1);
      const awake=1-tuck, free=1-max(hips,fold), quiet=1-.78*hips;
      const wind=beat(a,0,.31),swipe=beat(a,.235,.725),settle=beat(a,.63,1);
      const attack=s.kind==='basico'?.71:1;
      const phase=2*PI*s.phase;
      const stride=s.stride??(-cos(phase)*walk),load=s.load??(-sin(phase)*walk);
      const breath=s.breath??sin(t*2.53),idle=sin(1.37*t)*awake,alert=listen*free;
      const spring=free*(.7*compression+.6*guard+.42*hit+.42*stalk);
      const bounce=abs(load)*3.2;
      const roll=.021*idle-.04*load+.075*turn+.037*greet;
      const shift=6*load+7*dodge-4*greet-5*wind+6*swipe;
      pelvis.rotate(-.04*hips+.055*spring,.088*stride+.094*turn,roll*quiet,
        [shift+1.6*idle,1.35*breath*quiet-37*hips+bounce-14*spring-8*stretch-4*wind+2*prick,
          -18*hips-5*spring+8*swipe-6*hit]);
      const bend=1.09*fold+.36*stretch+.13*spring+.135*eat+.09*investigate+.11*stalk;
      const twist=.17*wind-.36*swipe*attack+.072*settle+.1*turn-.1*stride;
      chest.rotate(bend+.029*breath*quiet-.09*jump-.13*hit+.07*concern*awake,
        twist+.067*shake-.09*tuck,-.56*roll+.09*dodge+.057*hit);
      // Los ojos siguen al dedo enseguida. La cabeza compensa el giro
      // del pecho y el mechón acusa la frenada un poco después.
      const chew=sin(15*t)*eat;
      head.rotate(.061+.12*lookY*awake-.18*pet-.68*fold+.062*tuck+.1*eat+.046*chew+
          .012*breath-.17*stretch-.093*jump-.072*alert-.071*prick-.065*joy*awake,
        (.45*lookX-.66*twist+.135*shake)*awake-.26*tuck,
        .034*idle+tilt+.17*pet+.08*wind-.14*tuck+.086*shake+.11*greet,
        [2*load,1.16*breath-6*fold-7*tuck+1.87*chew+2*alert,3*pet+6*tuck]);
      crest.rotate(.08*sin(2.4*t)*quiet-.22*swipe-.24*jump+.158*spring,
        .054*idle-.18*turn-.076*shake,0);
      // La cola contrapesa un cambio de dirección, la punta sigue el
      // impulso con un retardo y durante el sueño se recoge a un lado.
      tail.rotate(-.12-.065*breath+.28*hips+.24*jump-.09*spring,
        .24*sin(t*1.72)*quiet+.22*swipe-.31*turn-.19*stride-.53*hips,
        .069*breath*quiet-.218*hips+.093*pet);
      brush.rotate(.132*sin(t*2.23-.5)*quiet+.1*jump,.18*sin(t*1.72-.75)*quiet-.21*turn-.51*hips,
        .18*sin(t*2.6-.61)*quiet-.31*swipe-.42*hips+.19*joy);
      for(const {d,ear,tip,cheek,upper,hand,foot,knee} of arms){
        const flick=beat((t+.7*d+6)%5.1,.1,.47)*awake;
        ear.rotate(.05*idle-.31*flick-.43*tuck-.16*shake+.14*alert-.21*jump,
          -.15*d*lookX*awake+.11*turn,d*(.04*breath-.17*pet-.24*tuck-.24*flick-
          .12*concern-.14*hit+.085*alert-.095*spring));
        tip.rotate(.125*sin(t*3.1-d*.4)*awake-.17*jump+.13*spring,
          -.18*turn-.087*shake,-d*(.13*flick+.07*pet));
        cheek.rotate(0,.034*breath,d*(.056*sin(t*3.2-.84)*quiet+.06*jump+.053*shake));
        const claw=d>0?swipe*attack:0,hello=d<0?greet:0;
        const reach=stretch*.54+fold*1.36+guard*.48+eat*.29;
        upper.rotate(.31*d*stride-.68*claw+.41*wind-reach-.64*hello-.22*jump-
            .12*ready-.16*pet-.33*paw*(d>0?1:0)+.16*hit,
          -d*(.72*claw+.46*eat+.46*guard+.13*ready+.35*hello)+.088*idle,
          d*(.049*breath*quiet+.04+.16*wind+.42*swipe-.23*fold-.3*stretch+
            .44*jump+.32*hello-.27*eat-.16*pet-.22*sit+.09*shake));
        hand.rotate(-.13+.116*sin(2.44*t+d)*quiet+.18*wind-.22*claw-.62*hello-.27*guard-
          .54*eat-.1*stretch+.16*tuck,0,d*(.083*idle+.31*hello*sin(9*t)));
        const step=s.steps?.[d<0?0:1];
        const rise=max(0,d*sin(phase))*walk;
        const x=step?.x??(7*d*hips), y=step?.y??(15*rise);
        const z=step?.z??(-d*22*cos(phase)*walk+29*hips);
        foot.rotate((step?.pitch??(.18*rise))+.38*jump,.13*d+(step?.yaw||0),0,
          [x+4*d*jump,y+(13+3*d)*jump,z-(17+6*d)*jump]);
        // Flexión de la rodilla entre el muslo y el tobillo. Cuando
        // sube el suelo o se recoge el pie, la rodilla avanza y se abre.
        const hip=pelvis.at([d*35,66,-7]),ankle=foot.at([d*44,19,14]);
        const length=Math.hypot(hip[0]-ankle[0],hip[1]-ankle[1],hip[2]-ankle[2]);
        const flex=1-smooth(length,24,53);
        knee.rotate(0,0,0,[
          .5*(hip[0]+ankle[0])-d*39+d*(3*flex+9*hips),
          .5*(hip[1]+ankle[1])-43+9*flex,
          .5*(hip[2]+ankle[2])-3+13*flex+7*hips]);
      }
    });
  };
})();
