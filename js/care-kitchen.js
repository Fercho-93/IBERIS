// Piedra y brasa. Una sola hogaza sometida a dos fuentes de calor.
// El color de cada corteza y el calor de la miga son estados independientes.
(() => {
  const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const xy=p=>p.map(v=>v*400);
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const stations=[95,305], fireMix=x=>clamp((x-112)/176);
  const names=['A','B','Miga'];
  const profile=[
    ['Miga de nube',1,3],['Pan tierno',2,3],['Corteza fina',2,1],
    ['Tueste de monte',3,2],['Dorado seco',4,0],['Costra de brasa',5,1]
  ];
  // Integración exacta de una fuente constante con saturación. El tiempo
  // pertenece al contacto, de modo que soltar la pieza detiene la cocción.
  function heat(state,face,mix,dose,fuel){
    const [stone,fire]=fuel;
    for(const i of [face,2]){
      const k=i===2?1:0;
      const rate=stone[k]*(1-mix)+fire[k]*mix;
      state[i]=150-(150-state[i])*Math.exp(-rate*dose/150);
    }
  }
  function steam(heat){
    const [a,b,m]=heat;
    const transfer=Math.min(13,Math.max(0,(a+b)*.5-m*.42)*.36);
    return [Math.max(0,a-transfer),Math.max(0,b-transfer),m+transfer*1.52];
  }
  function appetite(species,{variant,level,seed,weather}){
    const fuel={
      brisa:[[4,13],[20,5]],sol:[[5,14],[22,5]],lluvia:[[3,12],[18,4]]
    }[weather];
    const index=(variant+{lince:0,buho:2,toro:4}[species])%6;
    const [name,flame,stone]=profile[index], goal=[0,0,0];
    // Un tueste alcanzable también solo con toques. Las dos caras no
    // tienen por qué recibir los mismos pulsos en los niveles avanzados.
    for(const side of [0,1]){
      heat(goal,side,0,stone+(level===2 && !side?1:0),fuel);
      heat(goal,side,1,flame+(side && level && seed%2?1:0),fuel);
    }
    const margin=9-level*2;
    const targets=goal.map(g=>Math.round(g));
    const miss=(v,i)=>Math.max(0,Math.abs(Math.round(v)-targets[i])-margin);
    const value=(state,match)=>Math.round(15+(match?16:0)+
      state.reduce((sum,v,i)=>sum+(i===2?25:22)*clamp(1-miss(v,i)/27),0));
    return {name,fuel,margin,targets,miss,value};
  }

  // Los detalles del horno se construyen una sola vez. Las animaciones
  // modifican transformaciones, opacidad y ancho de las tres lecturas.
  const stone=`
    <defs>
      <linearGradient id="ck-slate" x2=".28" y2="1">
        <stop stop-color="#82776d"/><stop offset=".35" stop-color="#574f4d"/><stop offset="1" stop-color="#312e2e"/>
      </linearGradient>
      <linearGradient id="ck-sill" x2=".1" y2="1">
        <stop stop-color="#b17246"/><stop offset=".13" stop-color="#8c512c"/><stop offset=".94" stop-color="#522912"/><stop offset="1" stop-color="#2b1812"/>
      </linearGradient>
      <radialGradient id="ck-coal" cx=".49" cy=".43" r=".65">
        <stop stop-color="#ffdf72"/><stop offset=".45" stop-color="#ff8822"/><stop offset=".76" stop-color="#b7391c"/><stop offset="1" stop-color="#361a18"/>
      </radialGradient>
      <pattern id="ck-grain" width="93" height="24" patternUnits="userSpaceOnUse">
        <path d="M7 4q26-5 72 0M15 19q53 3 65-1M-4 12q26 5 38 0q21-8 43-3l19 2" fill="none" stroke="#351706" opacity=".32"/>
        <ellipse cx="46" cy="12" rx="7" ry="2" fill="none" stroke="#481f10" opacity=".48"/>
        <path d="M6 17l23 1m36-8 12 1" stroke="#ebac6b" opacity=".54"/>
      </pattern>
      <pattern id="ck-rock" width="55" height="31" patternUnits="userSpaceOnUse">
        <path d="M0 5L19 2 38 3 20 9 2 8ZM35 19L50 12 47 23 25 27Z" fill="#e1d3ac" opacity=".10"/>
        <path d="M3 19l21-4L6 23zm20-8 7-6 10-1zm5 18 10-3 5 3" fill="#160d16" opacity=".32"/>
        <path d="M6 5l8-2m24 13 8-3" stroke="#ffe0bf" opacity=".24"/>
      </pattern>
      <linearGradient id="ck-bread" x2=".16" y2="1">
        <stop stop-color="#fff3c3"/><stop offset=".47" stop-color="#f8d492"/><stop offset=".83" stop-color="#e4a857"/><stop offset="1" stop-color="#c5782d"/>
      </linearGradient>
      <radialGradient id="ck-brown" cx=".43" cy=".49" r=".6">
        <stop stop-color="#df953c"/><stop offset=".65" stop-color="#a44810"/><stop offset="1" stop-color="#592411"/>
      </radialGradient>
      <linearGradient id="ck-rind" x2="0" y2="1">
        <stop stop-color="#c47528"/><stop offset="1" stop-color="#773614"/>
      </linearGradient>
      <pattern id="ck-crumb" width="43" height="25" patternUnits="userSpaceOnUse">
        <path d="M6 16q-3-7 6-7l3 2q-2 7-9 5M27 21l4-3 5 1-4 4zM31 9q-8-4 1-6l3 2-1 4z" fill="#743104" opacity=".52"/>
        <path d="M6 16q7 1 9-5M31 9l4-1" stroke="#ffeab0" fill="none" stroke-width="2"/>
        <path d="M17 7l1-2m3 8 1 2M42 8l-1 1M9 22l1 1" stroke="#422009" stroke-width="2" opacity=".55"/>
      </pattern>
      <path id="ck-slice" d="M-65 4Q-75-13-55-27Q-38-44-11-40Q12-47 34-39Q62-38 69-22Q79-8 62 8L59 24Q56 38 38 36L-45 36Q-59 35-60 26Z"/>
      <clipPath id="ck-left"><rect x="-83" y="-55" width="84" height="120"/></clipPath>
      <clipPath id="ck-right"><rect y="-55" width="83" height="120"/></clipPath>
    </defs>`;
  const rock=Array.from({length:44},(_,i)=>{
    const x=202+(i%11)*18,y=232+Math.floor(i/11)*21;
    return '<path transform="translate('+x+' '+y+') rotate('+(i*47%80-35)+')" d="M-6-4L1-10L10-6 8 5-6 9-9 0Z" fill="'+['#53231a','#311e23','#762218','#c04216','#271f26'][i%5]+'" stroke="#fa8027" stroke-width="1"/>';
  }).join('');
  const grille=Array.from({length:9},(_,i)=>'<path d="M'+(215+20*i)+' 219l-5 92" stroke="#20171b" stroke-width="9"/><path d="M'+(213+20*i)+' 219l-5 92" stroke="#8e6655" stroke-width="2"/>').join('');
  const hearth=`
    <path d="M4 304L15 226Q18 213 37 213H371Q383 213 387 229L398 304Q399 321 382 325H17Q3 325 4 304Z" fill="#462719" stroke="#321d12" stroke-width="4"/>
    <path d="M5 298L15 225Q18 214 36 214H370Q383 214 386 228L395 300Q396 313 375 314H21Q7 312 5 298Z" fill="url(#ck-slate)" stroke="#d4aa7f" stroke-width="3"/>
    <path d="M7 301L21 226 196 218V311L19 312Z" fill="url(#ck-rock)"/>
    <path d="M173 224l-12 8-8 12-10 4m15-11-8-1m-83 77 17-11-2-9 16-6M16 248l22 4 6 7" stroke="#312628" fill="none" stroke-width="2"/>
    <path d="M198 218H374L388 309H198Z" fill="url(#ck-coal)"/>${rock}${grille}
    <path d="M202 216H372Q385 216 386 233L394 296Q396 313 382 313H202Z" fill="none" stroke="#241617" stroke-width="8"/>
    <path d="M199 218H374Q381 218 383 225L394 301M198 219V314H380" fill="none" stroke="#c58454" stroke-width="2"/>
    <path class="ck-glow" d="M208 216Q210 199 226 190Q219 204 237 202Q244 204 241 213Q256 176 272 173Q259 186 276 205Q281 185 300 180Q286 201 309 210Q316 185 339 172Q328 198 350 196Q364 202 363 216Z" fill="url(#ck-coal)"/>
    <g class="ck-ashes" fill="#ffb356"><path d="M228 195l3-7 1 7zm112-12 2-8 1 6zM306 186l3-8-1 8Z"/><circle cx="273" cy="193" r="2"/><circle cx="356" cy="199" r="1.6"/></g>`;
  function slice(side) {
    return `<g class="ck-half" clip-path="url(#ck-${side})">
      <use href="#ck-slice" y="12" fill="url(#ck-rind)" stroke="#642e12" stroke-width="4"/>
      <use href="#ck-slice" fill="#d88426" stroke="#793917" stroke-width="3"/>
      <use href="#ck-slice" transform="scale(.93 .88)" fill="url(#ck-bread)" stroke="#ffc96c" stroke-width="2"/>
      <use href="#ck-slice" fill="url(#ck-brown)" class="ck-crust"/>
      <use href="#ck-slice" fill="url(#ck-crumb)" transform="scale(.91 .85)"/>
      <path class="ck-marks" d="M-58-10l13 42M-40-26l16 57M-23-33l18 63M-5-36l18 66M15-38l18 69M35-34l16 57M56-23l5 23" stroke="#3d1406" fill="none" stroke-width="5"/>
      <path d="M-53-16q10-9 16-6-4 9-16 6M-29-28q4-6 14-6-4 9-14 6M-12 5Q-4-7 0-5q-1 9-12 10M32-27q11-4 15 0-4 4-15 0M34 22Q43 10 46 15q1 7-12 7M-34 25Q-26 14-20 19q-4 8-14 6" fill="#ffd789" stroke="#996533" stroke-width="2"/>
      <use href="#ck-slice" fill="#211614" class="ck-burn"/>
      <path d="M-46 31l33 2M-52-23q25-18 50-13m33 1 11 2M51-31l7 4" fill="none" stroke="#ffe6aa" stroke-linecap="round" stroke-width="2"/>
    </g>`;
  }

  function drawing(api) {
    const {layer,field}=api;
    field.classList.add('ck-hearth');
    layer.innerHTML=`<svg class="ck-scene" viewBox="0 0 400 400">${stone}
      <rect x="-200" y="221" width="800" height="210" rx="8" fill="url(#ck-sill)" stroke="#ce9360" stroke-width="3"/>
      <rect x="-200" y="221" width="800" height="210" fill="url(#ck-grain)"/>
      <g class="ck-fire">${hearth}</g>
      <g class="ck-board">
        <ellipse cx="198" cy="271" rx="180" ry="56" fill="#34170d"/>
        <ellipse cx="198" cy="263" rx="178" ry="57" fill="#284c42" stroke="#cfac78" stroke-width="4"/>
        <ellipse cx="198" cy="262" rx="153" ry="46" fill="#345849" stroke="#bcaf8b" stroke-width="2"/>
        <path class="ck-cloth" d="M56 237L224 199L335 253L205 317L80 298Z" fill="#eed8ac" stroke="#653326" stroke-width="2"/>
        <path d="M269 287q14-32 58-43m-38 17q-7-11 0-19 9 2 6 14m11-6 14-15 4 9m-45 30q17 4 24-7-17-5-24 7" fill="#97ac61" stroke="#789348" stroke-width="2"/>
      </g>
      <ellipse class="ck-shadow" cy="286" rx="83" ry="19" fill="#291609" opacity=".49"/>
      <g class="ck-toast">${slice('left')}${slice('right')}</g>
      <g class="ck-towel">
        <path d="M129 254Q172 269 268 250L290 296L251 311Q186 293 122 306Z" fill="#d8c49c" stroke="#83593e" stroke-width="2"/>
        <path d="M132 269Q203 279 274 265M128 279Q213 291 283 275M148 259L137 301M164 259L156 301M251 254L266 305M240 254L254 311" stroke="#994130" fill="none" stroke-width="4" opacity=".8"/>
        <path d="M198 262L194 298L208 300Z" fill="#bea676"/>
      </g>
      <g class="ck-smoke" stroke="#fff5df" stroke-width="4" fill="none" stroke-linecap="round">
        <path d="M-23-42q9-14-1-25-7-10 1-20M5-47q8-11-3-22-9-10-2-26m26 40q8-6 3-11-5-7 0-17"/>
      </g>
      <circle class="ck-taste" r="8" fill="#e1a548" stroke="#863914" stroke-width="2"/>
    </svg>
    <div class="ck-strip">${['Cara A','Cara B','Miga'].map(label=>
      '<div><span>'+label+'</span><b></b><i><s></s><u></u></i></div>').join('')}</div>`;
    const el=sel=>layer.querySelector('.ck-'+sel);
    const all=sel=>Array.from(layer.querySelectorAll('.ck-'+sel));
    const fire=el('fire'),board=el('board'),shadow=el('shadow'),cloth=el('cloth');
    const crumb=el('taste'),towel=el('towel'),smoke=el('smoke');
    const halves=all('half'),crust=all('crust'),marks=all('marks'),burn=all('burn');
    const fields=Array.from(el('strip').children);
    const meters=fields.map(f=>[f.querySelector('b'),f.querySelector('s'),f.querySelector('u')]);
    const set=(e,a,v)=>{if(e.getAttribute(a)!==String(v)) e.setAttribute(a,v);};
    const show=(el,on)=>set(el,'display',on?'inline':'none');
    const at=(el,x,y,sx=1,sy=sx)=>set(el,'transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+sx.toFixed(2)+' '+sy.toFixed(2)+')');
    function metersAt(values,down,plan,known){
      meters.forEach(([text,fill,band],i)=>{
        const value=Math.round(values[i]),matched=known&&!plan.miss(value,i);
        const percent=x=>clamp(x/115)*100+'%';
        if(text.textContent!==String(value)) text.textContent=value;
        fill.style.width=percent(value);
        band.style.display=known?'block':'none';
        band.style.left=percent(plan.targets[i]-plan.margin);
        band.style.width=percent(plan.margin*2);
        fields[i].classList.toggle('ck-exact',matched);
        fields[i].classList.toggle('ck-hot',known&&value>plan.targets[i]+plan.margin);
        fields[i].classList.toggle('ck-side',i===down);
      });
    }
    function table(isFire,covered,values,face){
      show(fire,isFire);
      show(board,!isFire);
      show(cloth,covered);
      const top=values[1-face];
      for(let j=0;j<2;j++){
        set(crust[j],'opacity',clamp(top/74).toFixed(2));
        set(marks[j],'opacity',clamp((top-17)/70).toFixed(2));
        set(burn[j],'opacity',clamp((top-80)/41).toFixed(2));
      }
    }
    function animate(x,y,scale,flip,face,sample,steam,time,split,rest,lifted){
      const sign=face?-1:1;
      show(towel,rest&&!lifted);
      const offset=split?(lifted?32*scale:-9):0;
      at(halves[0],x+offset*sign,y,scale*sign,scale*flip);
      if(split) at(halves[1],200+sign*9,257,sign,1);
      else at(halves[1],x,y,scale*sign,scale*flip);
      show(crumb,!!sample);
      if(sample) at(crumb,...sample);
      set(shadow,'cx',Math.round(x));
      set(shadow,'opacity',(.51*scale*clamp((y-162)/95)).toFixed(2));
      show(smoke,steam>0);
      if(steam>0){
        at(smoke,x,y-(api.reduced?0:time*22%26));
        set(smoke,'opacity',(steam*(api.reduced?.45:.64*Math.sin((time*22%26)/26*Math.PI))).toFixed(2));
      }
    }
    return {metersAt,table,animate,destroy:()=>field.classList.remove('ck-hearth')};
  }

  IB.careKitchen=api=>{
    const {species,pref,challenge}=api;
    const plan=appetite(species,challenge);
    const view=drawing(api);
    const heatState=[0,0,0];
    const serving=[200,257];
    const mouth=()=>api.anchors.mouth.map((v,i)=>400*(v*.82+(i?-.09:.09)));
    const foodName=species==='buho'?'pico':'hocico';
    let face=0, pos=95, stage='fire', hand=null, known=!!challenge.bonus;
    let covered=false, split=false, refused=false, finished=false;
    let tasted=-10, flipped=-10, back=-10, eaten=-10, warmth=-10, toasted=false;
    let arcStart=serving, lastHeat=-10, sniff=false;
    const reacts=()=>{
      const values=position();
      const high=values.some((v,i)=>v>plan.targets[i]+plan.margin);
      const ready=onTarget(values);
      return ready?1:high?-1:0;
    };
    const position=()=>covered?steam(heatState):heatState;
    const ready=()=>heatState[2]>.01;
    const onTarget=values=>values.every((v,i)=>!plan.miss(v,i));
    const read=values=>values.map((v,i)=>names[i]+' '+Math.round(v)).join(' · ');
    function repaint(){
      const values=position();
      view.table(stage==='fire',covered,values,face);
      view.metersAt(values,stage==='fire'?face:-1,plan,known);
    }
    function description(values=position()){
      const misses=values.map(plan.miss);
      const k=misses.indexOf(Math.max(...misses));
      if(!misses[k]) return 'Se inclina y pide otro bocado. Le encanta el punto.';
      const high=values[k]>plan.targets[k];
      if(k===2) return high?'Deja escapar el vapor. La miga se pasó de calor.':'La miga sigue fría. La piedra la calienta despacio.';
      if(high) return 'Rehúye la costra de la cara '+names[k]+'. El paño la ablanda.';
      return 'Busca más crujiente en la cara '+names[k]+'. La brasa dora más.';
    }
    function notes(hint=''){
      if(finished) return;
      const values=position();
      const count=values.filter((v,i)=>!plan.miss(v,i)).length;
      const portion=split?'Partida':'Entera';
      if(stage==='fire'){
        api.phase('Al fuego · Cara '+names[face]);
        api.meter(known?count/3:clamp(values[2]/33),known?count+' de 3 al punto':'Sin catar');
        api.title(plan.name);
        if(hint) api.hint(hint);
        else if(!known) api.hint(api.simple?
          'La piedra calienta la miga y la brasa dora. Cata para descubrir su gusto.':
          'Mantén sobre piedra o brasa y suelta para parar. Lanza hacia arriba para voltear.');
        else if(!ready()) api.hint('Al despertar recuerda su gusto. Busca las franjas doradas con piedra y brasa.');
        else if(api.simple) api.hint(read(values)+'. Busca '+read(plan.targets)+' (±'+plan.margin+').');
        else api.hint('Piedra para la miga, brasa para la costra. Busca las tres franjas doradas.');
      }else{
        api.phase(covered?'Bajo el paño':'La cata');
        api.meter(count/3,portion+' · '+count+'/3');
        api.title(covered?'Reposo en paño':'El primer bocado');
        api.hint(hint||description()+' '+(covered?'El paño pasa calor a la miga.':'Acerca el pan o vuelve al fuego.'));
      }
    }
    function refresh(hint){
      repaint();
      notes(hint);
      api.refresh();
    }
    function cook(dt,x){
      if(dt<=0) return;
      pos=clamp(x,stations[0],stations[1]);
      const before=plan.miss(heatState[face],face);
      heat(heatState,face,fireMix(pos),dt/.74,plan.fuel);
      warmth=api.t;
      if(known&&before&&!plan.miss(heatState[face],face)) api.pulse('light');
      const mood=reacts();
      if(sniff!==mood){
        if(mood) api.sound(mood===1?'settle':'pulse');
        sniff=mood;
      }
      if(warmth-lastHeat>.36){
        api.sound(pos<200?'brush':'crust');
        lastHeat=warmth;
      }
      repaint();
    }
    function pulse(i){
      if(finished||stage!=='fire') return;
      cook(.74,stations[i]);
      refresh();
    }
    function flip(){
      if(finished||stage!=='fire') return;
      face=1-face;
      flipped=api.t;
      api.sound('brush',368);
      refresh();
    }
    function taste(){
      if(finished||stage!=='fire'||!ready()) return;
      stage='plate';
      known=true;
      tasted=api.t;
      toasted=onTarget(heatState);
      api.sound(toasted?'settle':'pet');
      refresh();
    }
    function returnToFire(){
      if(finished||stage!=='plate') return;
      stage='fire';
      covered=false;
      split=false;
      refused=false;
      tasted=back=-10;
      refresh();
    }
    function cover(){
      if(finished||stage!=='plate') return;
      covered=!covered;
      api.sound('brush');
      refresh(covered?'El paño ablanda las dos caras y calienta la miga. '+(onTarget(position())?'Todo al punto.':'Puedes retirarlo.'):'La tostada conserva su costra. '+description());
    }
    function cut(){
      if(finished||stage!=='plate') return;
      split=!split;
      refused=false;
      api.sound('crust');
      refresh(split?'Ofrece media rebanada. Observa si pide la otra mitad.':'Prueba con la rebanada entera.');
    }
    function offer(at=serving){
      if(finished||stage!=='plate') return;
      tasted=-10;
      arcStart=at;
      const match=split===pref.half;
      if(!match&&!refused){
        refused=true;
        back=api.t;
        api.sound('pulse');
        refresh(pref.half?'Aparta la rebanada. Puedes partirla o insistir.':'Busca la otra mitad. Puedes unirlas o insistir.');
        return;
      }
      finished=true;
      eaten=api.t;
      const values=position(),points=plan.value(values,match);
      const tip=!match?(pref.half?'Prefiere media tostada.':'Prefiere la tostada entera.'):
        onTarget(values)?'El punto justo en las dos caras y el centro. '+(covered?'El reposo suavizó la costra.':'Crujió al primer bocado.'):
        description(values);
      api.commit({points,half:split,technique:match&&points>=85?'corte':undefined,tip});
      api.sound('crust');
    }
    function options(){
      if(finished) return [];
      if(stage==='fire') return [['Piedra',()=>pulse(0)],['Brasa',()=>pulse(1)],['Voltear',flip],['Catar',taste,!ready()]];
      return [['Al fuego',returnToFire],[covered?'Destapar':'Paño',cover],[split?'Unir':'Partir',cut],
        [refused?'Insistir':'Ofrecer',()=>offer()]];
    }

    function begin(at,t){
      if(finished||hand) return;
      const p=xy(at);
      if(stage==='fire'){
        if(p[1]<180||p[1]>336) return;
        hand={fire:true,from:p,at:p,start:t,last:t,origin:pos,old:heatState.slice(),oldWarm:warmth};
        pos=clamp(p[0],95,305);
        api.sound(pos<200?'brush':'crust');
      }else if(distance(p,serving)<107){
        hand={from:p,at:p};
      }
    }
    function advance(t){
      if(!hand?.fire||api.simple) return;
      const elapsed=Math.max(0,t-hand.last);
      hand.last=t;
      if(elapsed>0) cook(elapsed,hand.at[0]);
    }
    function move(at,t){
      if(!hand) return;
      advance(t);
      hand.at=xy(at);
      if(hand.fire) pos=clamp(hand.at[0],95,305);
      else if(!hand.lift&&hand.at[1]<hand.from[1]-14) hand.lift=true;
    }
    function restore(){
      if(hand?.fire){
        heatState.splice(0,3,...hand.old);
        pos=hand.origin;
        warmth=hand.oldWarm;
      }
      hand=null;
    }
    function cancel(){
      if(!hand) return;
      restore();
      repaint();
      notes();
    }
    function end(at,t){
      if(!hand) return;
      move(at,t);
      const {fire,from,at:p,start,lift}=hand;
      if(fire){
        if(p[1]<from[1]-65&&t-start<.5){
          restore();
          flip();
          return;
        }
        if(api.simple||t-start<.21){
          restore();
          cook(.74,p[0]);
        }
        hand=null;
        refresh();
      }else{
        hand=null;
        if(lift&&distance(p,mouth())<84) offer(p);
        else if(p[1]-from[1]>54&&Math.abs(p[0]-from[0])<65) cut();
        else notes('Levanta el pan al '+foodName+' o desliza hacia abajo para cambiar el corte.');
      }
    }
    function frame(dt,t){
      const grill=stage==='fire';
      advance(t);
      let x=grill?pos:serving[0],y=serving[1],size=1,angle=1;
      const flipTime=api.reduced?1:clamp((t-flipped)/.42);
      if(grill&&flipTime<1){
        angle=-Math.cos(flipTime*Math.PI);
        y-=Math.sin(flipTime*Math.PI)*69;
      }
      const sample=clamp((t-tasted)/.5);
      const chewing=clamp((t-tasted-.5)/.83);
      const refusal=clamp((t-back)/.71);
      const taking=clamp((t-eaten)/.54);
      const bite=clamp((t-eaten-.43)/1.14);
      const nose=mouth();
      let crumb,reach=0,moveAway=0,look=[x,y];
      if(hand?.lift){
        [x,y]=hand.at;
        reach=clamp(1-distance(hand.at,nose)/130);
        size=.82-.4*reach;
        look=hand.at;
      }else if(finished||refusal<1){
        const lift=finished?taking:Math.sin(refusal*Math.PI);
        if(!api.reduced){
          const start=refusal<1&&refusal>.5?serving:arcStart;
          x=start[0]+(nose[0]-start[0])*lift;
          y=start[1]+(nose[1]-start[1])*lift;
        }
        size=finished?1-lift:1-.69*lift;
        reach=lift;
        moveAway=finished?0:lift;
        look=[x,y];
      }else if(!grill&&sample<1){
        const u=api.reduced?1:sample;
        crumb=[x+(nose[0]-x)*u,y+(nose[1]-y)*u-Math.sin(u*Math.PI)*58,.99-.56*u];
        reach=u;
        look=crumb;
      }
      const sear=grill?clamp(1-(t-warmth)/.7):0;
      const lifted=hand?.lift||finished||refusal<1;
      view.animate(x,y,size,angle,face,crumb,sear,t,split,covered,lifted);
      const reaction=reacts();
      if(grill&&ready()){
        const match=reaction===1;
        reach=match?.82:reaction===0?.37:0;
        moveAway=reaction<0?.85:0;
        if(!match && !hand) look=[position()[2]<plan.targets[2]-plan.margin?95:305,260];
      }else if(!grill&&t-tasted<1.6&&!lifted&&!toasted){
        moveAway=(reaction<0?.92:.54)*Math.sin(chewing*Math.PI);
      }
      const swallow=finished?bite:chewing;
      const savor=Math.sin(swallow*Math.PI);
      const delight=finished?1:toasted?1:.08;
      const dx=clamp((look[0]-200)/150,-1,1);
      return {x:dx,y:clamp((look[1]-nose[1])/130,-1,1),turn:.66*dx-.74*moveAway,
        approach:reach,lean:-.66*moveAway,tilt:.24*moveAway,joy:grill&&reaction===1?.86:savor*delight,
        eat:savor,progress:swallow,relief:savor*delight*.61,warm:.13+.29*sear,
        jaw:reach>0&&!moveAway?reach*(grill?.25:.89):undefined};
    }
    refresh();
    return {options,frame,begin,move,end,cancel,onSimple:()=>notes(),destroy(){
      finished=true;
      hand=null;
      view.destroy();
    }};
  };
})();
