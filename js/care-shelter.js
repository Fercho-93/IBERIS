// La crecida · las rocas y los diques cortan la propagación entre lados.
// En cada claro se han comprobado por búsqueda exhaustiva dos desenlaces:
// rescatar el nido y poner a salvo además las tres flores.
(() => {
  const layouts=[
  [
    'W#.W..#.#.F#H.F...###..F#',
    'W..F#.F.##..H#W##...#..F#',
    '.##.WW.#F#..H...##..F.F##',
    '.F#.F.#.#.W.H.F#.#..##.W#',
    '#F..####F.F.H.W#.#..W...#',
    '#.W.#....F##H..#F.#FW..##',
    '..F.W.F#F#.#H.#W.....####',
    '.W#...#..F.#H..FF..W#####'
  ],
  [
    '.W#.W..#F.W.H.F.#.####.F.',
    '.W#.WF.##.F.H#W#..F.##...',
    '.#W...##F#..H..F.#.WF.W##',
    '.W#..#...#F#H.#.F.#.W#F.W',
    'W...#.F.F.##H.##.F#..W#.W',
    '#W#....#..F#H.WF..#.#F.W#',
    'W.W..##.F.#.H.##.##WFF...',
    'F..W###.#.W#H#W.F.F..#...'
  ],
  [
    '#..W.W...W..H#..##FF.F.##',
    'W.##F#..F.W.H#W##.F......',
    '.#F.WW...#.#H..#F...##F.W',
    '#..W.F.F...#H#F.##.#W...W',
    '.W...F..F..#H..F###W.#W.#',
    '..W#.#F...W#H...F#.F..#W#',
    '....W.F#F.#.H.#..#.FW#.W#',
    '.F..#W#..W..H..#..FFW##.#'
  ]
];
  const cells=Array.from({length:25},(_,i)=>i);
  const x=i=>i%5, y=i=>Math.floor(i/5);
  const near=cells.map(i=>cells.filter(j=>Math.abs(x(i)-x(j))+Math.abs(y(i)-y(j))===1));
  function mapFor({seed,level,bonus}) {
    const pick=layouts[level][(seed>>>9)%8];
    const turn=(seed>>>5)%4, mirror=seed%2;
    const map=cells.map(i=>{
      let a=mirror?4-x(i):x(i), b=y(i);
      for(let j=0;j<turn;j++) [a,b]=[4-b,a];
      return pick[a+5*b];
    });
    return {map,limit:(level===2?4:3)+Number(!!bonus)};
  }
  function flood(map,dams) {
    // Recorrido desde los manantiales. La primera llegada da también una
    // ruta real al tocar el nido, incluso si hay dos brazos de agua.
    const q=cells.filter(i=>map[i]==='W');
    const prev=new Map(q.map(i=>[i,-1]));
    for(let n=0;n<q.length;n++){
      for(const j of near[q[n]]) {
        if(prev.has(j) || map[j]==='#' || dams.has(j)) continue;
        prev.set(j,q[n]);
        q.push(j);
      }
    }
    const flowers=cells.filter(i=>map[i]==='F' && !prev.has(i)).length;
    return {prev,flowers,safe:!prev.has(12)};
  }
  IB.river={mapFor,flood};

  const defs=`<defs>
    <linearGradient id="river-bed" x2=".28" y2="1"><stop stop-color="#193239"/><stop offset="1" stop-color="#0b1c21"/></linearGradient>
    <linearGradient id="river-tide" x2=".15" y2="1"><stop stop-color="#438997"/><stop offset="1" stop-color="#23566d"/></linearGradient>
    <linearGradient id="river-bank" x2=".1" y2="1"><stop stop-color="#56714a"/><stop offset="1" stop-color="#253c30"/></linearGradient>
    <radialGradient id="river-light"><stop stop-color="#fffab4" stop-opacity=".85"/><stop offset="1" stop-color="#ffe48b" stop-opacity="0"/></radialGradient>
    <linearGradient id="river-iris" x2=".28" y2="1"><stop stop-color="#fff5c3"/><stop offset=".6" stop-color="#ffc367"/><stop offset="1" stop-color="#c55824"/></linearGradient>
    <g id="river-boulder">
      <path d="M-39 16L-25-24L6-36L34-18L40 16L20 34L-20 33Z" fill="#0d2028"/>
      <path d="M-36 11L-26-21L6-33L32-17L36 9L17 29L-18 25Z" fill="#3c484f"/>
      <path d="M-36 11L-26-21L6-33L28-16L16-3L-9 4Z" fill="#778389"/>
      <path d="M-33 10L-24-20L4-30L-11-3Z" fill="#95a7a5"/>
      <path d="M-34 11L-8 4L5 20L20 3L16 26L-18 24Z" fill="#58646b"/>
      <path d="M-30-13L-23-23L3-33L-10-19Z" fill="#789759"/>
      <path d="M-20 26L-16 13L4 19L7 28L-4 33Z" fill="#2a343a"/>
      <path d="M-20 25L-16 13L4 19L-5 25Z" fill="#818d8d"/>
      <path d="M-14-19L-7-27L6-31L24-17M-4 4L13-1L22-10" fill="none" stroke="#edf2d6" stroke-width="1.7" opacity=".54"/>
      <path d="M-25 16L-37-4L-24 9L-29-12L-17 8L-11 0L-14 17M21 25L21 6L25 13L34 4L30 21" fill="#8baf75"/>
      <path d="M-25 16L-36 9L-21 11L-12 5L-18 17M20 24L28 14L30 23" fill="#507457"/>
    </g>
    <g id="river-wood">
      <path d="M-34 0L-33-8Q3-11 34-7L34 7Q5 10-35 7Z" fill="#995d37" stroke="#351f1d" stroke-width="2"/>
      <path d="M-32-3Q6-7 32-4M-24 0L12-1" fill="none" stroke="#e1ae6d" stroke-width="3"/>
      <ellipse cx="33" cy="0" rx="4" ry="7" stroke="#774533" stroke-width="2" fill="#f3c885"/>
    </g>
    <g id="river-log">
      <ellipse cy="9" rx="38" ry="29" fill="#0d191e" opacity=".77"/>
      <use href="#river-wood" y="-17"/><use href="#river-wood" y="0"/><use href="#river-wood" y="17"/>
      <path d="M-21-26l-1 52M19-26l1 51" stroke="#48271a" stroke-width="8"/>
      <path d="M-22-25l-1 50M18-25l1 49" stroke="#f4d294" stroke-width="4" stroke-dasharray="4 1"/>
    </g>
    <g id="river-flower">
      <ellipse cx="0" cy="8" rx="33" ry="25" fill="#14292a" opacity=".68"/>
      <path d="M-2 15Q-22-9-33 5Q-25 27-5 19M0 25Q16-2 34 6Q23 25 0 25" fill="#98b361" stroke="#264e40" stroke-width="2"/>
      ${cells.slice(0,8).map(i=>'<path transform="rotate('+(i*45-14)+')" d="M0 1Q-13-7-3-24L1-31Q5-27 8-20Q14-8 0 1" stroke="#885431" stroke-width="1.3" fill="url(#river-iris)"/>').join('')}
      ${cells.slice(0,5).map(i=>'<path transform="rotate('+(i*72+4)+')" d="M0 0Q-12-10 2-20Q12-10 0 0" fill="#fff5dc" stroke="#dfa448"/>').join('')}
      <circle r="8" fill="#bf5423"/><circle r="5" fill="#ffa535"/><circle cx="-2" cy="-2" r="2" fill="#fff8b6"/>
    </g>
    <g id="river-source">
      <circle r="33" fill="#143d56"/><circle r="31" fill="none" stroke="#a5efef" stroke-width="2" stroke-dasharray="3 4"/>
      <path d="M-21-2Q-8-26 13-16Q25-10 15-1Q9 3 6-4Q3-10-4-7Q-12-2-2 2Q10 10 20 2M-22 8Q-15 1-4 8T20 10M-16 17Q-10 12 0 17T16 16" fill="none" stroke="#c7fcfb" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g id="river-nest">
      <ellipse cy="16" rx="41" ry="23" fill="#291e17"/>
      <ellipse cy="14" rx="36" ry="20" fill="#906c41"/>
      ${cells.slice(0,14).map(i=>'<path d="M-19 0Q-9-6 14 2" transform="translate('+Math.sin(i*.45)*33+' '+(12+Math.cos(i*.45)*17)+') rotate('+(-i*25.8)+')" fill="none" stroke="'+(i%2?'#e6bb77':'#b38b51')+'" stroke-width="3" stroke-linecap="round"/>').join('')}
    </g>
  </defs>`;
  const at=i=>[41+80*x(i),41+80*y(i)];
  const label={W:'Manantial',F:'Flor',H:'Nido','#':'Roca','.':'Claro'};
  const symbol=(s,wet,i)=>{
    switch(s){
      case '#':return '<use href="#river-boulder" transform="rotate('+(i*37%64-32)+') scale('+(i%2?-1:1)+' 1)"/>';
      case 'H':return '<use href="#river-nest"/>';
      case 'W':return '<use href="#river-source"/>';
      case 'F':return (wet?'':'<circle r="49" fill="url(#river-light)"/>')+
        '<use href="#river-flower" transform="scale('+(wet ? .77 : 1.04)+')"/>';
      default:return '';
    }
  };
  function tile(i,s,water,dam){
    const [cx,cy]=at(i), wet=water.has(i);
    const bank=s==='#'||dam;
    const grass='<path d="M-30 20l-5-12 9 10 2-17 1 17 10-6-9 11M22-18l-7-10 9 7 6-13-1 16" fill="#87a96c" opacity=".57"/>';
    const waterline='<g transform="translate('+(i*3%7-3)+' '+(i*11%21-10)+') scale('+(i%2?1:-1)+' 1)"><path d="M-32-17q9 5 18 0t18 0M3 19q8 4 16 0t13 0M-27 4l9 1" stroke="#c2fbf9" opacity=".47" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M-22-12l10 0M18 24l7-1M-29 12q9 3 19 0" fill="none" stroke="#98dcda" opacity=".52"/><path d="M-31-1l6 1M9-21l14 1M8 12l18 1" fill="none" stroke="#1b4858" opacity=".36" stroke-width="5" stroke-linecap="round"/></g>';
    let flow='';
    if(wet && water.get(i)!==-1){
      const [a,b]=at(water.get(i));
      flow='<path class="river-flow" d="M'+(a-cx)*.6+' '+(b-cy)*.6+' Q-7 3 0 0"/>';
    }
    return `<g transform="translate(${cx} ${cy})">
      <rect x="-39.5" y="-39.5" width="79" height="79" rx="6" fill="${wet?'url(#river-tide)':bank?'#213339':'url(#river-bank)'}"/>
      ${wet?waterline+flow:bank?'':grass}
      ${dam?'<use href="#river-log" transform="rotate(-8)"/>':symbol(s,wet,i)}
    </g>`;
  }

  IB.careShelter=api=>{
    const {map,limit}=mapFor(api.challenge);
    const dams=new Set(), undo=[];
    let state, hand, done=false, calm=0, finish=0;
    const field=api.field;
    field.classList.add('river-camp');
    field.removeAttribute('aria-hidden');
    api.animal.setAttribute('aria-hidden','true');
    api.layer.innerHTML=`<svg class="river-valley" viewBox="0 0 402 402" aria-hidden="true">
      ${defs}<rect width="402" height="402" fill="url(#river-bed)" rx="16"/>
      <g class="river-ground"></g><path class="river-path" fill="none" stroke="#f4f4ce" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round"/>
    </svg>
    <div class="river-cells">${cells.map(i=>'<button type="button" data-cell="'+i+'"></button>').join('')}</div>`;
    const layer=api.layer.querySelector('.river-ground');
    const stream=api.layer.querySelector('.river-path');
    const keys=Array.from(api.layer.querySelectorAll('button'));
    function update(message){
      state=flood(map,dams);
      const {safe,flowers,prev}=state;
      layer.innerHTML=map.map((s,i)=>tile(i,s,prev,dams.has(i))).join('');
      stream.setAttribute('d','');
      keys.forEach((b,i)=>{
        const kind=dams.has(i)?'Dique':label[map[i]];
        b.setAttribute('aria-label','Fila '+(y(i)+1)+', columna '+(x(i)+1)+'. '+kind+(prev.has(i)?' con agua':' en seco'));
        b.setAttribute('aria-pressed',String(dams.has(i)));
      });
      api.phase('Diques · '+dams.size+' / '+limit);
      api.meter((flowers+Number(safe))/4,flowers+' / 3 flores');
      api.title(safe?(flowers===3?'A salvo':'Nido seco'):'La crecida');
      api.hint(message||(safe?(flowers===3?'Las tres flores han abierto. Ya puede descansar.':
        'Ya puede dormir. Aún puedes cambiar los diques y salvar más flores.'):
        dams.size===limit?'Toca el nido para rastrear una corriente. Mueve un dique o tócalo para recogerlo.':
        'Toca el agua para poner diques. Deja en seco el nido y las tres flores.'));
      if(api.simple && !safe) drawPath(12);
      api.refresh();
    }
    function drawPath(i){
      const path=[];
      for(let j=i;j!==-1;j=state.prev.get(j)) path.push(at(j).join(' '));
      stream.setAttribute('d','M'+path.reverse().join(' L'));
    }
    function trace(i){
      if(state.prev.has(i)) {
        drawPath(i);
        api.hint('El agua entra por la ola y pasa de lado a lado. Las diagonales quedan a salvo.');
      }else api.hint('Aquí no llega agua. Toca otra flor o el nido para inspeccionar la corriente.');
    }
    function place(i,from=i) {
      if(done) return;
      if(map[i]==='H'||map[i]==='F') return trace(i);
      if(map[i]!=='.') {
        api.hint(map[i]==='W'?'De aquí brota el agua. Corta su salida en las casillas vecinas.':'La roca ya frena el agua. Coloca madera en un hueco libre.');
        return;
      }
      const move=from!==i && dams.has(from);
      if(move && dams.has(i)) return;
      if(!move && !dams.has(i) && dams.size===limit){
        api.hint('Ya usaste toda la madera. Toca un dique para recuperarlo o arrástralo a otro hueco.');
        return;
      }
      undo.push([...dams]);
      if(undo.length>48) undo.shift();
      if(move) dams.delete(from);
      if(!dams.delete(i)) dams.add(i);
      const was=state;
      update();
      const helped=state.safe&&!was.safe || state.flowers>was.flowers;
      api.sound(helped?'settle':'brush',helped?523:242,(x(i)-2)/3);
      api.pulse(helped?'success':'light');
    }
    function back(){
      if(done || !undo.length) return;
      dams.clear();
      undo.pop().forEach(i=>dams.add(i));
      update();
    }
    function sleep(){
      if(done || !state.safe) return;
      done=true;
      finish=api.t;
      const flowers=state.flowers;
      const result=api.commit({points:55+15*flowers,technique:flowers>=2?'ocaso':undefined,
        tip:flowers===3?'La corriente rodea el refugio. Las tres flores quedaron en seco.':
          'Nido protegido y '+flowers+' de 3 flores a salvo. Prueba a cerrar el paso más cerca de los manantiales.'});
      if(result.ok) {
        field.classList.add('river-rest');
        keys.forEach(b=>b.disabled=true);
        api.sound('settle',294);
      }
    }
    function options(){
      if(done) return [];
      return [['Deshacer',back,!undo.length],state.safe?['Dejar dormir',sleep]:['Ver corriente',()=>trace(12)]];
    }
    function hit(p){
      if(p.some(v=>v<0 || v>=1)) return -1;
      return Math.floor(p[0]*5)+5*Math.floor(p[1]*5);
    }
    function begin(p){if(!done) hand=hit(p);}
    function move(p){
      if(hand==null || !dams.has(hand)) return;
      const next=hit(p);
      keys.forEach((b,i)=>b.classList.toggle('over',i===next && map[i]==='.'));
    }
    function cancel(){
      hand=null;
      keys.forEach(b=>b.classList.remove('over'));
    }
    function end(p){
      const i=hit(p),origin=hand;
      cancel();
      if(i<0 || origin==null || origin<0) return;
      if(i===origin || dams.has(origin)) place(i,origin);
    }
    keys.forEach((b,i)=>{
      b.onclick=e=>{if(e.detail===0 && !document.hidden && !IB.paused) place(i);};
      b.onkeydown=e=>{
        const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key];
        if(offset && near[i].includes(i+offset)){
          e.preventDefault();
          keys[i+offset].focus({preventScroll:true});
        }
      };
    });
    function frame(dt,t) {
      const now=done?1:state.safe ? .68 : 0;
      calm+=(now-calm)*(api.reduced?1:1-Math.exp(-dt*5));
      const from=state.prev.get(12)??12;
      return {x:x(from)-2, y:y(from)-2, rest:calm, night:.46+calm*.45, warm:.28*(1-calm),
        shiver:!state.safe && !api.reduced,breath:Math.sin(t*1.52),progress:done?Math.min(1,t-finish):0};
    }
    function destroy(){
      field.classList.remove('river-camp','river-rest');
      field.setAttribute('aria-hidden','true');
      api.animal.removeAttribute('aria-hidden');
    }
    update();
    return {options,frame,begin,move,end,cancel,destroy,onSimple:()=>update()};
  };
})();
