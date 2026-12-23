// Mecánica de los espíritus. Las plantas se fijan en el suelo del claro.
// El giro manual del álbum es de cámara y no debe provocar nuevos pasos.
(function(){
  const {sin,cos,abs,PI,exp,hypot}=Math;
  const unit=x=>IB.clamp(x,0,1);
  const smooth=x=>{x=unit(x);return x*x*(3-2*x);};
  const pulse=x=>x>0&&x<1?sin(PI*x)**2:0;
  const angle=x=>Math.atan2(sin(x),cos(x));
  const anchors=IB.miniAnchors={
    lince:{feet:['footL','footR'],x:44,z:15,span:470,
      hands:['handL','handR'],palm:[96,82,45,22],
      gaze:['head',[0,205,85]],strike:['handR',[100,100,42]]},
    toro:{feet:['pezuña -1','pezuña 1'],x:44,z:9,span:450,
      hands:['puño -1','puño 1'],palm:[104,66,44,14],
      gaze:['testuz',[0,209,75]],strike:['testuz',[0,326,0]]},
    buho:{feet:['apoyo -1','apoyo 1'],x:43,z:20,span:450,
      gaze:['cabeza',[0,201,87]],strike:['pico',[0,175,102]]}
  };

  // Velocidad en anchos de criatura por segundo. El alcance entre dos
  // apoyos alternos se mide en unidades del esqueleto y los tiempos en s.
  const feline={speed:.52,advance:2.28,brake:2.72,reach:65,shortest:.205,longest:.37,
    first:.255,pivot:.135,lift:20,setback:9};
  const bovine={speed:.345,advance:1.36,brake:1.77,reach:55,shortest:.26,longest:.45,
    first:.31,pivot:.17,lift:15,setback:4};
  const turns={
    lince:{ramp:.105,limit:1.04,response:11.2,rest:{ramp:.182,limit:.77,response:7.34}},
    toro:{ramp:.13,limit:.85,response:9.8,rest:{ramp:.245,limit:.59,response:6.4}},
    buho:{ramp:.085,limit:1.06,response:12.5,rest:{ramp:.127,limit:.81,response:8.5}}
  };

  // El cuello inicia el cambio de rumbo. La pelvis espera a que se
  // descargue la primera pata y acelera en la mitad del giro.
  IB.miniTurn=(s,yaw,dt)=>{
    const gap=yaw-s.yaw;
    s.intent=gap;
    if(!s.pivot || abs(angle(yaw-s.pivot.target))>.7){
      s.pivot={target:yaw,from:abs(gap),start:s.t};
    }
    const p=s.pivot;
    p.target=yaw;
    const prep=smooth((p.from-.28)/.74);
    const time=s.t-p.start;
    // Acelerar al ir a un destino. Al volver a mirar al cuidador se
    // conserva el giro pausado de reposo y la mirada sigue llegando antes.
    const turn=s.owl?turns.buho:s.bull?turns.toro:turns.lince;
    const {ramp,limit,response}=s.goal || s.air ? turn : turn.rest;
    const ready=1-prep*(1-smooth((time-.045)/ramp));
    const pace=1+.22*pulse(abs(gap)/Math.max(.7,p.from));
    const bound=limit*pace;
    IB.followMotion(s,'yaw',s.yaw+ready*bound*Math.tanh(gap/bound),response,dt);
  };

  // Limitar la aceleración del vector en el plano del suelo. Al tocar
  // otro destino conserva el impulso que llevaba, incluso al dar la vuelta.
  IB.miniTravel=(s,dt,depthScale,yaw,distance,pace)=>{
    const scale=s.width*(1-.41*s.depth);
    const speed=s.speed||0;
    const profile=s.bull?bovine:feline;
    const {advance,brake}=profile;
    const limit=profile.speed*pace;
    const aligned=smooth(1-abs(s.yaw-yaw)/1.42);
    const stop=Math.sqrt(1.58*brake*distance/scale);
    const target=aligned*Math.min(limit,stop);
    // Describir un arco corto al salir del giro. En la aproximación
    // final se apunta al destino para no dar vueltas a su alrededor.
    const course=yaw+.46*(s.yaw-yaw)*smooth(distance/(.37*scale));
    const vx=s.vx||0, vz=s.vz||0;
    const dx=target*sin(course)-vx, dz=target*cos(course)-vz;
    const delta=hypot(dx,dz);
    const slowing=dx*vx+dz*vz<0;
    const f=Math.min(1,dt*(slowing?brake:advance)/Math.max(.0001,delta));
    s.vx=vx+dx*f;
    s.vz=vz+dz*f;
    s.speed=hypot(s.vx,s.vz);
    s.u+=s.vx*scale*dt/s.w;
    s.depth=unit(s.depth-s.vz*scale*dt/(s.h*.16*depthScale));
    // Tiempo hasta el destino a la velocidad actual. Evita proyectar
    // la última huella más allá del punto donde se va a detener.
    s.horizon=distance ? Math.max(0,distance/(scale*Math.max(.001,s.speed))-dt) : s.speed/(2*brake);
    // Un último desplazamiento al frenar. La inclinación desaparece
    // después de la pisada, en lugar de cortarse al alcanzar el destino.
    const impulse=(speed-s.speed)/Math.max(.0001,dt*(slowing?brake:advance));
    s.brake=(s.brake||0)+(impulse-(s.brake||0))*(1-exp(-dt*(s.bull?7:10)));
  };

  // La misma parábola en el claro y el visor. Precarga, salida, recepción
  // y recuperación tienen duraciones distintas según la masa.
  const launch=(bull,owl)=>bull?.265:owl?.21:.185;
  IB.miniPreparing=s=>s.playTime<launch(s.bull,s.owl) && !s.jump;
  function jumpPose(s,time,bull,owl){
    const duration=owl?.86:bull?.42:.56;
    const takeoff=launch(bull,owl);
    const p=unit((time-takeoff)/duration);
    s.jump=4*p*(1-p);
    const landing=bull?.396:owl?.23:.31;
    s.compression=pulse(time/takeoff)+pulse((time-takeoff-duration)/landing);
  }
  IB.miniJump=s=>jumpPose(s,s.playTime,s.bull,s.owl);
  // Hasta el inicio de la frenada, otro toque puede desviar el vuelo.
  // Conservar la fase del aleteo y la altura. Si hay que dar media vuelta,
  // reservar tiempo para virar antes de presentar las garras al suelo.
  IB.aimMiniFlight=(s,target,heading,distance)=>{
    const previous=s.air;
    const phase=previous?s.airTime:0;
    const from=Math.max(.108,phase);
    const length=distance/s.width;
    const duration=Math.max(1.24+.42*length,
      (.32+.4*length+.12*abs(heading-s.yaw))/(.885-from));
    const span=(.885-from)*duration;
    s.air={u:s.u,depth:s.depth,target,heading,from,duration,
      start:previous?s.t-s.dt-phase*duration:s.t,
      tangentU:(previous?.vu||0)*span,tangentDepth:(previous?.vd||0)*span};
  };

  IB.moveMiniFlight=(s,f)=>{
    const a=s.air;
    // El jugador puede activar el modelo 3D con un vuelo ya iniciado.
    const from=a.from??.108;
    const p=unit((f-from)/(.885-from));
    // Interpolación cúbica con la velocidad de entrada y final en reposo.
    const travel=smooth(p), carry=p*(1-p)**2;
    const u=a.u+(a.target.u-a.u)*travel+(a.tangentU||0)*carry;
    const depth=unit(a.depth+(a.target.depth-a.depth)*travel+(a.tangentDepth||0)*carry);
    if(s.dt>0){
      a.vu=(u-s.u)/s.dt;
      a.vd=(depth-s.depth)/s.dt;
    }
    s.u=u;
    s.depth=depth;
  };

  // El búho alcanza la altura de crucero después del impulso. En el
  // último tramo abre las alas y pierde altura antes de plegarlas.
  IB.miniFlight=(s,f)=>{
    s.airTime=f;
    s.spread=smooth(f/.225)*smooth((1-f)/.177);
    const lift=smooth((f-.108)/.343)*smooth((.885-f)/.336);
    s.compression=pulse(f/.151)+.94*pulse((f-.846)/.154);
    return lift*(.96+.04*cos((f-.5)*PI*6));
  };

  // El paso de ataque acaba en el impacto (250 ms de los 520 ms del
  // gesto). La otra pata sostiene el cuerpo hasta que se recoge el pie.
  IB.miniAttack=p=>{
    const a=p.action;
    if(!a || p.species==='buho') return;
    const bull=p.species==='toro';
    const reach=(p.kind==='basico'?.63:1)*(bull?25:32);
    const forward=smooth((a-.14)/.34)*smooth((.97-a)/.33);
    const arc=pulse((a-.14)/.34)+.74*pulse((a-.64)/.33);
    p.steps=[
      {x:0,y:0,z:0,pitch:0,yaw:0},
      {x:3*forward,y:(bull?11:16)*arc,z:reach*forward,pitch:.16*arc,yaw:-.1*forward}
    ];
    p.load=.86*pulse((a-.39)/.32)-.76*arc;
    p.stride=forward*.53;
    p.arm=p.stride;
  };

  // Datos del visor. La altura solo traslada al personaje. El gesto
  // especial y la parábola de juego no comparten la misma animación.
  IB.miniGesture=p=>{
    const f=p.action, owl=p.species==='buho',bull=p.species==='toro';
    const rest=p.rest,early=smooth(rest/.63),late=smooth((rest-.23)/.59);
    p.hipFold=bull?late:early;
    p.chestFold=bull?early:late;
    p.tuck=smooth((rest-.56)/.44);
    p.blink=Math.max(p.blink,p.tuck,smooth(p.pet*1.43));
    p.flight=p.spread=p.airTime=p.jump=p.lift=p.compression=0;
    p.steps=p.load=p.stride=p.arm=undefined;
    p.flap=p.t*11;
    if(p.kind==='vuelo'){
      p.flight=IB.miniFlight(p,f);
      p.flap=2.4*f*10.4;
      p.lift=p.flight*86;
      p.action=0;
    }else if(p.kind==='jugar'){
      jumpPose(p,f*1.15,bull,owl);
      p.airTime=f*1.15/1.3;
      p.flight=p.jump;
      p.lift=p.jump*(bull?41:70);
      p.action=0;
    }
    p.pulse=sin(PI*p.action);
    IB.miniAttack(p);
  };

  // Inversa exacta de la proyección de brizna.js para un punto con Y=0.
  // Incluye perspectiva, pendiente y cambio de tamaño al cruzar el claro.
  const k=.00021;
  function local(s,foot,scale,c,d){
    const b=s.slope+170*k, h=(foot.y-s.ground)/scale;
    const z=2*h/(b+Math.sqrt(Math.max(.001,b*b+4*s.slope*k*h)));
    const x=(foot.x-s.x)/(scale*(1+k*z));
    return {x:x*c-z*d,z:z*c+x*d};
  }
  function plant(s,foot,scale,c,d,x,z){
    const depth=z*c-x*d;
    foot.x=s.x+scale*(1+k*depth)*(x*c+z*d);
    foot.y=s.ground+scale*depth*(s.slope+170*k+s.slope*k*depth);
    foot.heading=s.yaw;
  }

  IB.advanceMiniFeet=s=>{
    const {bull,owl,yaw,dt,size,flight}=s;
    const a=anchors[owl?'buho':bull?'toro':'lince'];
    const scale=size/a.span, c=cos(yaw),d=sin(yaw);
    const fold=owl?0:Math.max(s.hipFold,.76*s.sit);
    const gait=s.gait??={feet:[{},{}],width:s.w,height:s.h,base:s.base,span:s.width,
      load:0,stride:0,arm:0,velocity:{},last:0,walk:0};
    const reset=gait.width!==s.w || gait.height!==s.h || gait.base!==s.base || gait.span!==s.width;
    const free=flight>0 || reset;
    // Si despega durante un paso, partir de la colocación actual de
    // los tobillos y recogerlos en el aire sin saltar a la pose base.
    if(free && !reset && !gait.flying && gait.steps){
      gait.departure=gait.steps.map(step=>({...step}));
      gait.takeoff=s.t-dt;
    }
    if(!free || reset) gait.departure=null;
    gait.flying=flight>0;
    const feet=gait.feet;
    let active=-1, next=-1,largest=0;
    const velocity=dt>0&&gait.x!=null&&!free ? 1/(dt*scale) : 0;
    const vx=(s.x-(gait.x??s.x))*velocity;
    const vz=(s.ground-(gait.ground??s.ground))*velocity/(s.slope+170*k);
    const spin=velocity?angle(yaw-gait.yaw)/dt:0;
    const speed=free?0:hypot(vx,vz);
    const forward=vx*d+vz*c, sideways=vx*c-vz*d;
    const drive=Math.max(speed,abs(spin)*a.x);
    const gaitType=bull?bovine:feline;
    const pace=gaitType.speed*a.span;
    const pivot=unit(abs(spin)*a.x/Math.max(1,drive));
    const travel=owl?0:smooth(forward/(.71*pace))*(1-.82*pivot);
    // Desde parado, descargar el primer pie en cuanto arranca la pelvis.
    // Esperar al umbral de una marcha estable estiraría la pierna de apoyo.
    const starting=!owl && forward>1 && pivot<.4 && speed<.65*pace && s.brake<0 && s.horizon>.2;
    // Selene abre la base y adelanta una garra al frenar. Proyectarla
    // ya en el aire conserva esa posición al fijar la planta en tierra.
    const flare=owl && s.air && flight>0 ? smooth((s.airTime-.69)/.157) : 0;
    const transfer=owl?25:bull?18:26;
    Object.assign(gait,{width:s.w,height:s.h,base:s.base,span:s.width,x:s.x,ground:s.ground,yaw});
    s.contacts=[];
    for(let i=0;i<2;i++){
      const sign=i?1:-1,foot=feet[i];
      const tx=sign*(a.x+fold*(bull?5:7)+3*flare);
      const tz=a.z+fold*(bull?32:29)+(4+6*sign)*flare-gaitType.setback*travel;
      if(free || foot.x==null) {
        plant(s,foot,scale,c,d,tx,tz);
        foot.swing=null;
      }
      const start=local(s,foot,scale,c,d);
      const dx=start.x-tx, dz=start.z-tz;
      const error=hypot(dx,dz);
      Object.assign(foot,{tx,tz,dx,dz});
      if(foot.swing) active=i;
      // En un giro recuperar primero el apoyo que se quedó atrás. En
      // recta alternar y anticipar el avance de la pelvis durante el apoyo.
      const trail=-(dx*(sideways+spin*tz)+dz*(forward-spin*tx))/Math.max(drive,1);
      const score=error+.54*trail+(i!==gait.last?3:0);
      const tolerance=starting?0:fold>0?2.6:drive>22?6:owl?4.2:11;
      if(error>tolerance && score>largest){
        largest=score;
        next=i;
      }
    }
    const settling=owl && s.air && s.airTime>.846;
    if(active<0 && next>=0 && !free && !settling && dt>0){
      const foot=feet[next];
      const {reach,shortest,longest}=gaitType;
      const length=reach*IB.clamp(.78+.22*speed/pace,.84,1.09);
      const period=IB.clamp(length/Math.max(1,speed),shortest,longest);
      // Durante un pivote o el último ajuste no hay que esperar una
      // zancada completa. Así la pata exterior no se queda atrás al girar.
      const curve=.048*(next?1:-1)*s.turn;
      const duration=owl ? IB.clamp(26/Math.max(1,drive),.106,.248)*(1-.12*pivot+curve-.083*smooth(speed/190)) :
        starting ? gaitType.first : (gaitType.pivot+(period-gaitType.pivot)*travel)*(1+curve);
      const amount=starting?.75:smooth(largest/41);
      const height=(owl?10:gaitType.lift)*(.32+.68*amount)*(1-.55*fold)*(1-.29*pivot);
      // La cadera tiene que llegar al lado de apoyo antes de alzar la
      // otra pata. Compensar el retardo del filtro de peso a esta cadencia.
      const lead=Math.atan(PI/(duration*transfer))/PI;
      foot.swing={elapsed:0,duration,height,lead,starting,goal:{},landing:{}};
      active=next;
      gait.last=next;
    }
    const steps=gait.steps??=[{},{}];
    let load=0,walk=0,stride=0;
    for(let i=0;i<2;i++){
      const foot=feet[i], sign=i?1:-1, step=steps[i];
      const {tx,tz,swing}=foot;
      let x=foot.dx, z=foot.dz, pitch=0, y=0;
      let twist=angle(foot.heading-yaw);
      if(swing){
        // Si cambia el rumbo a mitad de paso, la pata exterior recorre
        // un arco más largo. Acelerar el relevo antes de estirarla de más.
        const support=feet[1-i];
        const left=swing.duration-swing.elapsed;
        const extension=hypot(left*(forward-spin*support.tx)-support.dz,
          left*(sideways+spin*support.tz)-support.dx);
        const hurry=smooth((extension/(owl?52:gaitType.reach)-.57)/.43);
        const f=unit((swing.elapsed+=dt*(1+hurry))/swing.duration);
        // Anticipar la posición del cuerpo a mitad del próximo apoyo.
        // Filtrar el destino en coordenadas del claro, no en las del
        // tobillo. Al frenar o girar no se arrastra el pie a medio paso.
        const {goal,landing}=swing;
        // Aunque el paso en curso sea de ajuste, colocar la planta para
        // poder recuperar una zancada completa en el siguiente apoyo.
        const extra=owl?0:travel*Math.max(0,gaitType.reach/Math.max(1,speed)-swing.duration);
        const lead=(1.49-f)*swing.duration+.49*extra;
        const pivot=IB.clamp(spin*lead,-.86,.86);
        const ahead=owl?lead:Math.min(lead,s.horizon);
        const u=tx*cos(pivot)+tz*sin(pivot)+sideways*ahead;
        const v=tz*cos(pivot)-tx*sin(pivot)+forward*ahead;
        plant(s,goal,scale,c,d,u,v);
        if(landing.x==null) Object.assign(landing,goal);
        const steer=(1-exp(-dt*28))*(1-smooth((f-.65)/.35));
        landing.x+=(goal.x-landing.x)*steer;
        landing.y+=(goal.y-landing.y)*steer;
        const end=local(s,landing,scale,c,d);
        // Transferir el peso con ambos pies en tierra, levantar la punta
        // y frenar el avance horizontal antes de ceder el peso al talón.
        const stance=bull?.13:owl?.12:.095;
        const swingTime=unit((f-stance)/(1-stance));
        const ease=smooth(swingTime);
        x+=(end.x-tx-x)*ease;
        z+=(end.z-tz-z)*ease;
        twist*=1-ease;
        const arc=f<1 ? sin(PI*swingTime) : 0;
        y=swing.height*arc*arc*(1+.36*cos(PI*swingTime));
        // Al pasar junto a la pata cargada el tobillo sale un poco hacia
        // fuera. El arco se anula con velocidad cero en ambos contactos.
        x+=sign*y*(owl?.31:bull?.18:.24);
        // Mantener la punta de la pata por encima del suelo incluso
        // durante los pasos cortos al girar y recoger las patas.
        pitch=(owl?.17:.31)*sin(PI*2*swingTime)*arc*arc*Math.min(1,swing.height/(owl?8:12));
        load=-sign*sin(PI*(f+swing.lead))*(.48+.52*smooth(swing.height/11));
        // El hombro describe un arco continuo entre los dos contactos.
        // Adelantar la fase compensa la inercia del torso al cruzar el pie.
        stride=sign*(swing.starting?sin(PI*f*.5):-cos(PI*(f+.075)))*travel;
        walk=arc;
        if(f===1){
          plant(s,foot,scale,c,d,tx+x,tz+z);
          if(drive>30 && !fold) s.contacts.push({index:i,x:foot.x,y:foot.y});
          foot.swing=null;
        }
      }
      // El toro arrastra una pezuña mientras apoya el peso en la otra.
      const scrape=bull && !i ? s.paw*(1-s.weight)*(1-fold) : 0;
      if(scrape<.15 && foot.scrape>=.15 && !flight && !swing) s.contacts.push({index:i});
      foot.scrape=scrape;
      x+=tx-sign*a.x;
      z+=tz-a.z+22*scrape;
      if(scrape>0) {
        y+=8*scrape;
        pitch-=.18*scrape;
        load+=scrape*.84;
      }
      Object.assign(step,{x,y,z,yaw:IB.clamp(twist,-.68,.68),pitch});
      if(gait.departure){
        const remaining=1-smooth((s.t-gait.takeoff)/.17);
        for(const key of ['x','y','z','yaw','pitch']) step[key]+=gait.departure[i][key]*remaining;
      }
    }
    const follow=1-exp(-dt*transfer);
    gait.load+=(IB.clamp(load,-1,1)-gait.load)*follow;
    if(owl) stride=IB.clamp((steps[1].z-steps[0].z)/45,-1,1)*(1-.42*abs(s.turn))*
      unit(Math.max(walk,drive/26));
    gait.stride+=(stride-gait.stride)*follow;
    // El antebrazo tarda más en invertir su marcha que el hombro. Su
    // inercia pertenece al actor y se disipa también al interrumpir el paso.
    if(!owl) IB.followMotion(gait,'arm',stride,bull?20:26,dt);
    gait.walk+=((owl?unit(Math.max(walk*.76,drive/145)):travel)-gait.walk)*follow;
    s.turn+=(IB.clamp(spin*.36,-1,1)-s.turn)*(1-exp(-dt*10));
    if(owl && free) gait.walk=0;
  };
})();
