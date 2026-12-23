// Los tiempos del juego permanecen en segundos. Este regulador sólo
// decide cuánto dibujar, nunca cuánto avanza un paso o un combate.
(function(){
  const tiers=[
    {pixels:832,model:704,background:2,layers:1.75,flowers:1.55,motes:26},
    {pixels:640,model:544,background:1.5,layers:1.25,flowers:1.2,motes:17},
    {pixels:448,model:416,background:1,layers:1,flowers:1,motes:9}
  ];

  IB.powerLevel=()=>{
    const power=IB.power;
    if(power?.thermal==='critical' || power?.thermal==='serious') return 2;
    return power?.lowPower || power?.thermal==='fair' ? 1 : 0;
  };
  IB.frameRate=(active,sleeping=false)=>{
    if(IB.power?.thermal==='critical') return 20;
    if(sleeping) return 20;
    return !active || IB.power?.lowPower || IB.powerLevel()===2 ? 30 : 60;
  };

  // Sólo se instala al pedir ?perf=1. Mide los intervalos reales entre
  // dibujos, antes de limitar el paso de física. Nunca transmite los datos.
  if(typeof location!=='undefined' && /[?&]perf=1(?:&|$)/.test(location.search)){
    IB.frameMeter=stage=>{
      const badge=document.createElement('span');
      badge.className='frame-meter';
      badge.setAttribute('aria-hidden','true');
      stage.append(badge);
      const times=new Float32Array(180);
      let n=0,total=0,target;
      return {
        remove:()=>badge.remove(),
        sample(seconds,fps,pixels){
          if(!seconds || seconds>=1 || target!==fps){
            total=n=0;
            target=fps;
            badge.textContent='';
            return;
          }
          times[n++]=1000*seconds;
          total+=seconds;
          if(total<2 && n<times.length) return;
          const p95=times.subarray(0,n).sort()[Math.ceil(n*.95)-1];
          badge.textContent=Math.round(n/total)+'/'+fps+' fps · p95 '+p95.toFixed(1)+' ms · '+pixels+' px';
          total=n=0;
        }
      };
    };
  }

  IB.frameBudget=()=>{
    let level=IB.powerLevel(), late=0, stable=0, previous=0, cooldown=0;
    return (dt,fps=60)=>{
      const minimum=IB.powerLevel();
      if(level<minimum){
        level=minimum;
        late=stable=0;
      }
      if(!dt || dt>=.2 || previous!==fps){
        // Al reanudar, el primer intervalo incluye el tiempo de la pausa.
        previous=fps;
        late=stable=0;
      }else{
        const ratio=dt*fps;
        cooldown=Math.max(0,cooldown-dt);
        late=Math.max(0,late+(ratio>1.17?Math.min(2,ratio-1):-.12));
        stable=ratio<1.10?stable+dt:0;
        if(late>=5 && level<2 && !cooldown){
          level++;
          cooldown=.6;
          late=stable=0;
        }else if(stable>4 && level>minimum && !cooldown && fps===60){
          // Recuperar un escalón cada vez, sólo bajo carga de juego.
          level--;
          cooldown=1;
          late=stable=0;
        }
      }
      return tiers[level];
    };
  };
})();
