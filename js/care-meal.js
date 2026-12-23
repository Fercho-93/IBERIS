// El corte divide la corteza por el punto que cruza el dedo. Al ofrecer
// el alimento el animal mira primero, olfatea y por último abre la boca.
(function () {
  const unit=x=>Math.max(0,Math.min(1,x));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const mix=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  const loaf=`<svg aria-hidden="true" viewBox="0 0 160 94">
    <path d="M5 53C6 34 21 21 38 14C61 1 101 1 121 13Q152 26 155 52C161 92 14 107 5 53Z" fill="#844627" stroke="#572d18" stroke-width="3"/>
    <path d="M6 48C12 18 42 7 76 5C117 2 147 16 153 46Q138 72 92 75C45 81 15 68 6 48Z" fill="#cd7632"/>
    <path d="M15 38C32 8 98 -9 137 24C118 17 95 35 81 41Q38 70 15 38" fill="#ecaa4c"/>
    <path d="M25 29Q44 13 61 12Q58 21 44 31Q39 35 25 29M44 50Q82 27 88 8L99 13C86 42 65 54 44 50M79 60Q110 47 122 22L130 29Q107 60 79 60" fill="#a55326"/>
    <path d="M25 29Q47 27 54 14M45 49Q77 34 85 11M80 60Q106 52 120 26" stroke="#ffe2a0" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M32 36l-3 2M65 19l4-1M59 57l4-1M137 38l4 4M121 56l-4 3M103 18l4 1M71 48l-2 2M95 31l-4 4" stroke="#fff1ba" stroke-width="3" stroke-linecap="round"/>
    <path d="M24 64Q72 89 130 63" fill="none" stroke="#e29445" stroke-width="3"/>
  </svg>`;
  const origin=[.25,.84], width=.33;
  const left=origin[0]-width/2, bottom=origin[1]+.06;
  function place(node,at,scale=1,angle=0) {
    node.style.left=100*at[0]+'%';
    node.style.top=100*at[1]+'%';
    node.style.transform='translate(-50%,-50%) scale('+scale+') rotate('+angle+'deg)';
  }
  IB.careMeal=api=>{
    const {species,pref}=api;
    const duration={lince:.53,buho:.44,toro:.65}[species];
    const beak=species==='buho'?'el pico':'la boca';
    api.layer.innerHTML=`<div class="ration-board"></div>
      <div class="ration-piece">${loaf}</div><div class="ration-piece">${loaf}</div>
      <div class="ration-score"></div>`;
    const pieces=Array.from(api.layer.querySelectorAll('.ration-piece'));
    const line=api.layer.querySelector('.ration-score');
    let hand, split=0, served, ready=0, guided=false;
    api.title('Pan de campo');
    function explain() {
      const known=pref.halfKnown?(pref.half?'Prefiere una porción. ':'Lo prefiere entero. '):'';
      api.phase(split?'Porciones':'La ración');
      api.meter(0,split?'Pan partido':'Pan entero');
      api.hint(known+(api.simple?'Prepara la ración y observa su reacción.':
        split?'Levanta una porción y espera a que abra '+beak+'.':'Desliza hacia abajo para cortar el pan o levántalo entero hasta '+beak+'.'));
    }
    function onSimple() {
      if(served) return;
      hand=null;
      ready=0;
      guided=false;
      explain();
    }
    function reset() {
      split=0;
      onSimple();
      api.refresh();
    }
    function cut(x) {
      split=.25+.5*unit(((x-left)/width-.25)*2);
      api.sound('crust',null,-.5);
      api.pulse('light');
      hand=null;
      explain();
      api.refresh();
    }
    function begin(at) {
      if(served || guided) return;
      if(Math.abs(at[0]-origin[0])>.235 || Math.abs(at[1]-origin[1])>.21) {
        api.hint('Empieza sobre el pan. Hacia abajo para cortar, hacia arriba para ofrecer.');
        return;
      }
      hand={origin:at,at,piece:split && at[0]>left+split*width?1:0};
    }
    function move(at) {
      if(!hand || guided) return;
      const h=hand;
      h.at=at;
      const dy=at[1]-h.origin[1];
      if(!h.kind && Math.abs(dy)>.022) {
        h.kind=dy>0 && !split?'cut':'lift';
        if(h.kind==='lift') api.hint('Deja que se acerque al pan. Suelta cuando abra '+beak+'.');
      }
      if(h.kind==='cut') {
        h.cross=h.origin[0]+(at[0]-h.origin[0])*unit((origin[1]-h.origin[1])/(dy||1));
        api.meter(unit((at[1]-.72)/.18),'Corte');
      }
    }
    function cancel(){
      if(guided || served) return;
      hand=null;
      ready=0;
      explain();
    }
    function offer(t) {
      const matched=!!split===pref.half;
      const learned=matched && ready>=1;
      if(!api.commit({half:!!split,technique:learned?'corte':undefined}).ok) return;
      served={at:hand.at,piece:hand.piece,t};
      hand=null;
      guided=false;
      api.sound('crust');
      api.phase('Ración aceptada');
      api.meter(1,split?'Porción':'Entero');
      api.hint(matched && !learned?'Ha comido. Para afinar el gesto, espera a que abra '+beak+' del todo.':matched?
        {lince:'Recoge la ración en dos bocados.',buho:'Gira el pico y recoge el pan.',toro:'Mastica despacio, de lado.'}[species]:
        pref.half?'Separa una parte con cuidado. Prueba a cortar el pan la próxima vez.':'Busca el resto en la tabla. Prueba a ofrecerlo entero.');
    }
    function end(at,t) {
      if(!hand || guided) return;
      move(at);
      if(hand.kind==='cut' && at[1]>=bottom-.03 && at[1]-hand.origin[1]>.075 &&
        Math.abs(hand.cross-origin[0])<.18) return cut(hand.cross);
      if(hand.kind==='lift' && dist(at,api.anchors.mouth)<.19) {
        if(ready>=.38) return offer(t);
        cancel();
        api.hint('Aún estaba olfateando. Mantén el pan cerca hasta que abra '+beak+'.');
        return;
      }
      cancel();
      api.hint(split?'Levanta cualquiera de las porciones hasta '+beak+'.':'Atraviesa el pan de arriba abajo o levántalo para ofrecerlo entero.');
    }
    function options() {
      if(served) return [];
      if(guided) return [['Retirar',()=>{guided=false;cancel();api.refresh();}],
        ['Entregar',()=>{ready=1;offer(api.t);}]];
      if(!api.simple) return split?[['Reponer el pan',reset]]:[];
      return [[split?'Reponer':'Cortar',()=>split?reset():cut(.23)],['Acercar',()=>{
        guided=true;
        hand={at:api.anchors.mouth,piece:0,kind:'lift'};
        api.hint(!!split===pref.half?'Se acerca y abre '+beak+'. Ya puedes entregar la ración.':
          pref.half?'Mide el pan con la mirada. Prueba una porción más pequeña.':'Su mirada vuelve a la otra mitad.');
        api.refresh();
      }]];
    }
    function frame(dt,t) {
      const mouth=api.anchors.mouth;
      if(guided) hand.at=mouth;
      const lift=hand?.kind==='lift';
      const approach=lift?unit(1-dist(hand.at,mouth)/.29):0;
      if(lift) {
        const previous=ready;
        const portion=split?(hand.piece?1-split:split):1;
        ready=unit(ready+dt*(approach>.34?1/(duration*(.7+.3*portion)):-4));
        if(ready===1 && previous<1) {
          api.pulse('light');
          if(!guided) api.hint('Ahora. Suelta el pan para que lo recoja.');
        }
        api.phase(ready===1?'Boca abierta':ready?'Olfatea':'Acercamiento');
        api.meter(ready,ready===1?'Entregar':'Atención');
      }
      const elapsed=served?t-served.t:0;
      const portion=split?(served?.piece ? 1-split : split):1;
      const progress=unit(elapsed/(.9+.85*portion));
      line.hidden=hand?.kind!=='cut';
      if(!line.hidden) place(line,[hand.cross,origin[1]]);
      for(let i=0;i<2;i++) {
        const piece=pieces[i];
        piece.hidden=!split && i===1;
        if(piece.hidden) continue;
        const center=i?split+(1-split)*.5:split?split*.5:.5;
        const gap=split?(i?.023:-.023):0;
        const holding=lift && hand.piece===i, eating=served?.piece===i;
        const reach=eating?unit(elapsed/.34):0;
        const shift=width*(.5-center);
        piece.style.clipPath=!split?'none':i?'inset(0 0 0 '+(100*split)+'%)':'inset(0 '+(100-100*split)+'% 0 0)';
        if(holding || eating) {
          const pt=eating?mix(served.at,mouth,reach):hand.at;
          const size=(split?.72:.51)*(1-reach);
          place(piece,[pt[0]+shift*size,pt[1]-.052*(1-reach)],size,api.reduced?0:-14);
        } else place(piece,[origin[0]+gap,origin[1]]);
      }
      const look=lift?hand.at:served?mouth:origin;
      return {x:2*look[0]-1,y:2*look[1]-1,turn:(look[0]-.5)*1.3,approach,
        eat:Math.sin(progress*Math.PI),progress,joy:Math.sin(progress*Math.PI)*.52,
        jaw:lift?ready*.84:undefined,relief:lift && !!split===pref.half?.52*ready:0};
    }
    explain();
    return {begin,move,end,cancel,frame,options,onSimple};
  };
})();
