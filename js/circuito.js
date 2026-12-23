// Cada ronda reúne tres rivales. Su nivel queda fijado al empezar la ronda
// para que volver después de entrenar permita notar la diferencia.
(function () {
  const regions = [
    { name:'Valle', goal:'Vence a los tres rivales.', met:()=>true },
    { name:'Sierra', goal:'Vence en 5 turnos o menos.', met:r=>r.turns<=5 },
    { name:'Cumbre', goal:'Vence conservando el 30 % de PS.', met:r=>r.hp[0]*10>=r.hpMax[0]*3 },
  ];
  const order = ['lince','buho','toro'];
  const traits = {
    fuerza:'Potencia los ataques básicos.',
    agilidad:'Decide quién golpea primero.',
    mente:'Aumenta el daño de la réplica.',
    defensa:'Aumenta tus PS y reduce el daño.',
  };
  const names = { lince:['Jara','Sombra','Rayo'], buho:['Brisa','Lunar','Noctua'], toro:['Roble','Tizón','Pedernal'] };
  const style = {
    lince:'Presiona desde el primer turno. Fíjate en su iniciativa.',
    buho:'Alterna guardias y cantos. Abre su defensa con un básico.',
    toro:'Carga con fuerza. Una guardia a tiempo prepara la réplica.',
  };
  function mark(c,id) {
    const n=c.marcas?.[id];
    return Number.isInteger(n) && n>=0 && n<=100 ? n : null;
  }
  function options(c) {
    return [...new Set(IB.gamesFor(c.especie).filter(g=>mark(c,g.id)>=60).map(g=>g.stat))];
  }
  const equipped=c=>options(c).includes(c.preparacion) ? c.preparacion : '';
  function prepare(c) {
    const attr=equipped(c), stats={...c.stats};
    if (attr) stats[attr]+=2;
    return {nombre:c.nombre, especie:c.especie, nivel:c.nivel, stats};
  }
  function benefit(c,stat) {
    const sp=IB.SPECIES[c.especie];
    return traits[stat]+(sp.especial.stat===stat ? ' Refuerza '+sp.especial.nombre+'.':'');
  }
  function progress(c) {
    const raw=c.circuito || {};
    const seals=[];
    for(const i of [0,1,2]) {
      const row=order.map((_,j)=>raw.sellos?.[3*i+j]);
      seals.push(...row.map(n=>Number.isInteger(n) && n>=1 && n<=IB.Engine.turnLimit ? n : 0));
      if(seals.includes(0)) break;
    }
    const unlocked=seals.length/3-1;
    while(seals.length<9) seals.push(0);
    const levels=regions.map((_,i)=>{
      const lv=raw.niveles?.[i];
      return i<=unlocked && Number.isSafeInteger(lv) && lv>=1 ? lv : null;
    });
    return {seals,levels,unlocked,count:seals.filter(Boolean).length};
  }
  function rival(c,rank,especie) {
    const p=progress(c);
    if(!Number.isInteger(rank) || !regions[rank] || rank>p.unlocked || !order.includes(especie)) return null;
    const sp=IB.SPECIES[especie], stats={...sp.base};
    const nivel=(p.levels[rank] ?? c.nivel)+rank;
    const training=nivel-1;
    stats[sp.especial.stat]+=training;
    stats.defensa+=Math.floor(training*.65);
    stats.fuerza+=Math.floor(training*.35);
    return {nombre:names[especie][rank],especie,rank,nivel,stats};
  }
  function next(c,rank=progress(c).unlocked) {
    const p=progress(c);
    const routes=order.slice().sort((a,b)=>IB.Engine.typeMult(IB.SPECIES[c.especie].tipo,IB.SPECIES[b].tipo)-
      IB.Engine.typeMult(IB.SPECIES[c.especie].tipo,IB.SPECIES[a].tipo));
    const species=routes.find(s=>!p.seals[rank*3+order.indexOf(s)]) || routes[0];
    return {rank,species};
  }
  // Solo el desenlace de un combate del circuito pasa por aquí. El informe de
  // una repetición puede compararse sin escribir récords ni otorgar premios.
  function record(c,opponent,win,report) {
    const {seals,levels,unlocked}=progress(c);
    const {rank,especie}=opponent;
    if(!regions[rank] || rank>unlocked || !order.includes(especie) || !report) return '';
    const key=rank*3+order.indexOf(especie);
    const before=seals[key];
    levels[rank]??=opponent.nivel-rank;
    const pass=win && regions[rank].met(report);
    if(pass) seals[key]=Math.min(before || Infinity,report.turns);
    c.circuito={sellos:seals,niveles:levels};
    if(!pass) return 'Objetivo · '+regions[rank].goal;
    const p=progress(c);
    if(p.unlocked>unlocked) {
      levels[p.unlocked]=c.nivel;
      return 'Nuevo sello · Abres la ruta de '+regions[p.unlocked].name+'.';
    }
    if(!before && p.count===9) return 'Nueve sellos · Circuito completo.';
    if(!before) return 'Sello de '+opponent.nombre+' · '+p.count+' de 9';
    if(seals[key]<before) return 'Nueva marca · De '+before+' a '+report.turns+' turnos';
    return 'Mejor combate · '+before+(before===1?' turno':' turnos');
  }
  IB.circuit={regions,order,mark,options,equipped,prepare,benefit,progress,rival,next,record,style};
})();
