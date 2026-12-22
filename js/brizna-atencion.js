// Mirada y respiración del claro y del visor. El reloj y los objetivos
// pertenecen a la criatura, nunca a la malla que comparten los actores.
(function(){
  const {sin,abs}=Math;
  const unit=x=>IB.clamp(x,0,1);
  const signed=x=>IB.clamp(x,-1,1);
  const smooth=x=>{x=unit(x);return x*x*(3-2*x);};
  const blend=(a,b,f)=>a+(b-a)*f;
  // Relajar cuello, pecho y cadera a distinta velocidad sin depender
  // del número de fotogramas que se hayan dibujado entre dos miradas.
  const relax=IB.followMotion;
  function start(s,owl,bull,offset) {
    // Variar los intervalos sólo al elegir una postura. Con la misma
    // semilla, un móvil lento ve los mismos gestos que uno rápido.
    let seed=1+Math.floor(offset*65536)+(owl?193:bull?617:337);
    const neck=s.mini?-.99*sin(s.yaw):0;
    return {velocity:{},random:()=>((seed=seed*16807%2147483647)/2147483647),
      time:0,next:.91+.14*offset,shift:.35,close:1.75+.22*offset,second:false,
      dart:-2,x:0,y:0,lean:0,side:0,returning:false,
      neck,nod:0,tilt:0,eye:neck,vertical:0,
      hips:0,effort:0,breath:offset,ear:0,pupil:0,bite:0,expression:{}};
  }
  function observe(p,owl,bull){
    const rand=p.random;
    if(p.time>=p.next){
      p.dart=p.next;
      if(p.returning){
        p.x=.15*(rand()-.5);
        p.y=.13*(rand()-.68);
        p.lean=0;
        p.next+=1.38+rand()*2.13;
      }else{
        // Fijarse en algo, sostener la mirada y volver al cuidador.
        const side=rand()<.5?-1:1;
        p.x=side*((owl?.54:bull?.32:.46)+.34*rand());
        p.y=(rand()-.48)*(owl?.92:.73);
        p.lean=side*(.033+.097*rand());
        p.next+=(bull?1.08:.64)+1.23*rand();
      }
      p.returning=!p.returning;
    }
    if(p.time>=p.shift){
      p.side=(p.side>0?-1:1)*(.36+.62*rand());
      p.shift+=1.46+rand()*2.42;
    }
    const duration=owl?.18:bull?.265:.225;
    if(p.time>p.close+duration){
      p.second=!p.second && rand()<.19;
      p.close+=p.second?duration+.118:2.44+rand()*3.32;
    }
    // Cierre rápido, un instante de contacto y apertura más lenta.
    const phase=(p.time-p.close)/duration;
    return smooth(phase/.24)*smooth((1-phase)/.55);
  }

  // El gesto pertenece al actor. Así dos criaturas que comparten malla
  // pueden masticar y adaptar las pupilas a la luz a ritmos distintos.
  function expression(s,p,owl,bull,dt,watch,closing,comfort){
    const face=s.expression=p.expression, awake=1-s.tuck;
    const effort=p.effort;
    const sleepy=(s.concern||0)*.24+(s.joy||0)*.13;
    // El párpado superior acompaña la mirada hacia abajo. Durante una
    // caricia lenta los ojos descansan cerrados, con un roce rápido se
    // mantienen entreabiertos para seguir la mano.
    const lid=unit(sleepy+.12*Math.max(0,s.irisY));
    s.blink=Math.max(s.tuck*(1-.5*(s.sick||0)),smooth(comfort*1.43),
      blend(lid,1,closing*(1-(s.pulse||0))));
    const night=s.env?.night??(s.light==='noche'?1:0);
    const interest=watch?.24:0;
    const pupil=unit(.82*night+interest+.17*effort);
    face.pupil=relax(p,'pupil',pupil,pupil>p.pupil?4.6:8,dt);
    face.smile=signed(.76*comfort+.55*(s.joy||0)-.48*(s.concern||0))*awake;
    // El primer bocado empieza al recibir la comida, sin depender del
    // reloj global. La envolvente se relaja incluso si cambia la acción.
    const food=s.chew??s.eat??0;
    p.bite=food>.001?p.bite+dt:0;
    const phase=p.bite*(owl?10.3:bull?7.6:15.1);
    const bite=sin(phase+.24*sin(.53*phase));
    face.chew=food*bite;
    face.side=bull?food*Math.cos(phase)*.95:0;
    const mouth=food*smooth((bite+.95)*.57);
    const pant=.38*effort*smooth(.42-.54*s.breath)*(1-food);
    face.jaw=unit(Math.max(mouth,pant,.58*(s.strike||s.pulse||0)))*awake;
  }

  IB.miniAttention=(s,actor,dt,now)=>{
    const owl=actor.species==='buho',bull=actor.species==='toro';
    const pace=actor.pace||1;
    const p=s.attention??=start(s,owl,bull,actor.offset||0);
    p.time+=dt*pace;
    const closing=observe(p,owl,bull);
    const comfort=s.pet*(1-.54*(s.contact?.speed||0)-.21*(s.contact?.body||0));
    const awake=1-s.tuck, alert=awake*(1-comfort);
    const moving=Math.max(s.weight||0,s.flight>0?1:0,s.jump||0);
    const still=(1-moving)*(1-(s.investigate||0))*(1-s.rest);
    const weak=actor.mood==='enfermo'||actor.mood==='triste';
    const watch=now<actor.until && !s.orbiting;
    const target=s.mini?-.72*sin(s.yaw):.16;
    const quiet=weak?.48:1;
    let x=target+p.x*quiet, y=p.y*quiet, lean=p.lean;
    if(watch){
      x=actor.horizontal+target*.55;
      y=actor.gaze;
      lean=.11*actor.horizontal;
    }else if(s.butterfly && !weak && !s.stationary && s.greet<.01){
      const f=Math.max(s.stalk,smooth(.85-abs(p.time%8.3-2)*.74))*still;
      x=blend(x,target+(s.butterfly.x-s.x)*2.1/s.size,f);
      y=blend(y,signed((s.butterfly.y-s.ground)/s.size*2+1.19),f);
    }
    if(s.mini){
      // Durante el giro apuntar hacia el destino, compensando el avance
      // de la pelvis. Con el hocico abajo se mira justo delante del pie.
      if(s.goal || s.air || abs(s.intent)>.12){
        x=signed(s.intent*(owl?1.48:1.2))+.075*p.x;
        y=blend(y,.09+.12*p.y,.81);
      }
      if(!watch) x=blend(x,target,s.greet);
      x=blend(x,0,Math.max(s.investigate*.88,s.showcase));
      y+=.44*s.investigate+.05*s.sniff-.22*s.stretch-.23*s.prick;
    }else if(s.kind && s.kind!=='pet'){
      x*=.23;
      y=s.kind==='especial'?.07:.28-s.flight*.54;
    }
    x=signed(x)*awake;
    y=signed(y)*awake;
    // El ojo anticipa el giro y vuelve al centro cuando llega la cabeza.
    // El pabellón del lado del estímulo se orienta un instante antes.
    const hurry=watch||abs(s.intent)>.35;
    const eye=relax(p,'eye',x,48,dt);
    const vertical=relax(p,'vertical',y,45,dt);
    const response=hurry?14:owl?12:bull?7.8:9.6;
    s.lookX=signed(relax(p,'neck',x,response,dt));
    s.lookY=signed(relax(p,'nod',y,response*.88,dt));
    s.irisX=signed(1.37*eye-.89*s.lookX)*alert;
    s.irisY=signed(1.28*vertical-.78*s.lookY)*alert;
    s.earAim=relax(p,'ear',signed(2.4*(x-s.lookX)),27,dt)*alert;
    s.tilt=relax(p,'tilt',lean*still*alert,bull?5.4:7.6,dt);
    s.sway=relax(p,'hips',p.side*still*quiet*(1-(s.pulse||0))*alert,bull?4.7:6.1,dt);
    const listen=(p.time-p.dart)/.42;
    s.listen=smooth(listen/.25)*smooth((1-listen)/.75)*still*alert*.73;
    // Inspiración más breve que la espiración. Tras el esfuerzo el ritmo
    // decae despacio, incluso si se interrumpe la carrera con una caricia.
    const demand=Math.max(moving,s.compression||0,s.pulse||0);
    const effort=relax(p,'effort',demand,demand>p.effort?5:1.74,dt);
    const rate=(owl?2.59:bull?1.98:2.34)*pace*(weak?.84:1);
    p.breath+=dt*blend(rate+.98*effort,owl?1.49:bull?1.21:1.42,s.rest)*(1+.064*sin(p.time*1.12));
    s.breath=sin(p.breath+.21*sin(p.breath))*(1+.18*effort);
    expression(s,p,owl,bull,dt,watch,closing,comfort);
  };
})();
