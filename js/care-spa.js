// Los gestos se miden en el espacio de la cámara. Hasta que se suelta la
// herramienta, las fibras, el agua y los mandos solo muestran una previsión.
(function () {
  const tau=Math.PI*2;
  const ink='#102c2b', gold='#ffd588', ivory='#fff3d4', sea='#87f0cb';
  const names=['Frente','Mejilla','Pecho'], zones=['head','cheek','body'];
  const tools=['Bruma','Paño','Peine'];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const limit=(v,min=0,max=1)=>Math.max(min,Math.min(v,max));
  const xy=([x,y])=>[x*400,y*400];
  function line(g,points,color,width) {
    g.beginPath();
    for(const [x,y] of points) g.lineTo(x,y);
    g.strokeStyle=color;
    g.lineWidth=width;
    g.stroke();
  }
  function dot(g,x,y,r,color) {
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.fillStyle=color;
    g.fill();
  }
  function text(g,x,y,label,color=ivory,size=16) {
    g.fillStyle=color;
    g.font='600 '+size+'px system-ui, sans-serif';
    g.textAlign='center';
    g.textBaseline='middle';
    g.fillText(label,x,y);
  }
  function panel(g,y) {
    const grad=g.createLinearGradient(0,y,0,394);
    grad.addColorStop(0,'#1b413dfc');
    grad.addColorStop(1,'#0b2123fc');
    g.beginPath();
    g.roundRect(6,y,388,394-y,24);
    g.fillStyle=grad;
    g.fill();
    g.lineWidth=1.5;
    g.strokeStyle='#e6c993cc';
    g.stroke();
    for(const x of [22,378]) {
      dot(g,x,y+16,4,'#0b191b');
      dot(g,x,y+15,3,'#c7af78');
      line(g,[[x-1,y+16],[x+1,y+14]],'#725436',1);
    }
  }


  function centers(api) {
    return zones.map((zone,i)=>{
      const [x,y]=xy(api.anchors[zone]);
      // La parte alta de la frente y el lateral inferior de la mejilla
      // dejan la mirada libre incluso cuando el compañero sigue la mano.
      return [x+(i===1?6:0),y+[-8,14,-4][i]];
    });
  }
  function nearest(api,at) {
    let pick=-1, d=55;
    centers(api).forEach((p,i)=>{
      const next=distance(p,at);
      if(next<d){ pick=i; d=next; }
    });
    return pick;
  }

  // Los tres tipos de fibra pueden coexistir. El agua disuelve el polvo,
  // pero carga los mechones. En seco, el peine suelta la costra por capas.
  const effort=({soil,wet,mat})=>soil+wet+mat;
  function stroke(patch,tool,full,snag) {
    let {soil,wet,mat}=patch, rough=false, note;
    if(tool===0) {
      rough=wet>=2;
      if(rough) mat=Math.min(4,mat+1);
      wet=Math.min(4,wet+2);
      note=rough?'Las fibras acumulan demasiada agua.':'La humedad afloja los restos.';
    }else if(tool===1) {
      if(wet) {
        const take=Math.min(wet,full?2:1);
        wet-=take;
        soil=Math.max(0,soil-2*take);
        note=wet?'Aún queda humedad.':'El paño se lleva la humedad.';
      }else if(soil){
        soil--;
        note='En seco cuesta más. La humedad ayuda a desprender los restos.';
      }else note='El paño resbala sobre los mechones secos.';
    }else if(wet>=2 || snag) {
      rough=true;
      mat=Math.min(4,mat+1);
      note=snag?'Se aparta al notar el tirón. Peina con suavidad hacia abajo.':
        'El agua pesa y las púas se enganchan.';
    }else{
      let loose=full?2:1;
      if(soil){soil--;loose--;}
      mat=Math.max(0,mat-loose);
      note=soil?'Caen restos entre las púas.':'Las fibras recuperan su caída.';
    }
    return {soil,wet,mat,rough,note};
  }

  function atelier(api,g,roll,level) {
    const {weather,bonus}=api.challenge, {species}=api;
    const brush=api.pref.brush;
    const dustLabel=brush?'el polen':'la tierra';
    const status=s=>(brush?'Polen ':'Tierra ')+s.soil+' · Agua '+s.wet+' · Nudos '+s.mat;
    const tones={
      lince:['#542b16','#bd622b','#f4bd6f','#ffe6ab'],
      buho:['#262540','#65566f','#ab8f79','#f8e2b9'],
      toro:['#3b2220','#823d2d','#ba7251','#f5c995']
    }[species];
    const start=roll(3), dir=roll(2)?1:2;
    const areas=zones.map((_,i)=>{
      const n=(start+i*dir)%3;
      return {
        soil:[brush?2:3+Number(level>0),1+roll(2),level===2?1:0][n],
        wet:[0,weather==='lluvia'?2:roll(2),1+roll(2)][n],
        mat:[level,1+roll(2),2+Number(level>0)+Number(level===2)][n]
      };
    });
    const dust=areas.findIndex((_,i)=>(start+i*dir)%3===0);
    if(bonus) areas[dust].wet=2;
    const total=areas.reduce((v,s)=>v+effort(s),0);
    const par=areas.reduce((v,s)=>{
      const wetCost=Math.ceil(s.wet/2)+Math.max(0,s.soil-2*s.wet);
      const dryCost=s.wet?wetCost:Math.min(2,s.soil);
      return v+dryCost+Math.ceil(s.mat/2);
    },0);
    const grain=areas.map((_,i)=>Array.from({length:32},(_,j)=>({
      x:i===1?roll(39)-19:roll(45)-22,y:roll(i===0?16:21)-10,w:roll(8)+8,c:roll(4),
      a:(j%2?1:-1)*(.35+roll(60)/100)
    })));
    let selected=-1, tool=1, water=1+(weather==='sol'?0:1);
    let work=0, strain=0, hand, done=false, residue, recoil=0, lastStroke=-5;
    const clean=i=>!effort(areas[i]);
    const progress=()=>limit(1-areas.reduce((v,s)=>v+effort(s),0)/total);
    function describe(note) {
      if(done) return;
      const inspect=selected>=0;
      if(g.canvas.dataset) g.canvas.dataset.tool=api.simple?'':String(tool);
      const active=inspect?names[selected]:brush?'Cepillado':'Aseo';
      api.phase(active+(api.simple?'':' · '+tools[tool]));
      api.meter(progress(),areas.filter((_,i)=>clean(i)).length+' / 3 zonas');
      api.title('A flor de piel');
      const startHint=api.simple?'Examina una zona. La bruma ablanda '+dustLabel+', el paño absorbe y el peine separa.':
        'Pasa el paño por el manto. La bruma ablanda '+dustLabel+' y el peine suelta nudos.';
      const text=note || (inspect?(api.simple?'Elige una herramienta para la siguiente pasada.':
        ['Rocía las zonas secas.','Frota sobre el manto. El paño absorbe la humedad.',
          'Peina hacia abajo. Si notas resistencia, alivia la presión.'][tool]):startHint);
      api.hint(inspect && api.simple?status(areas[selected])+'. '+text:text);
    }
    function choose(i){
      if(done || clean(i)) return;
      selected=i;
      describe(); api.refresh();
    }
    function change(k){
      if(done || (k===0 && !water)) return;
      if(api.simple && selected<0) return;
      if(api.simple) return apply(selected,k,stroke(areas[selected],k,true,false));
      tool=k;
      api.sound('tap',330+70*k);
      describe(tool===0?'Pulveriza una dosis sobre el manto. Un exceso de agua apelmaza los mechones.':
        tool===1?'Frota '+dustLabel+'. El paño absorbe la humedad.':'Peina hacia abajo con pasadas suaves y largas.');
      api.refresh();
    }
    function apply(i,k,next) {
      if(done || i<0 || clean(i) || (k===0 && !water)) return;
      const old=areas[i];
      if(k===0) {water--;tool=1;}
      work++;
      if(next.rough) strain++;
      areas[i]=next;
      const ok=effort(old)>effort(next);
      lastStroke=api.t;
      residue={i,k,ok,wet:old.wet>0};
      recoil=next.rough?1:0;
      api.pulse(next.rough?'medium':'light');
      api.sound(next.rough?'tap':clean(i)?'settle':'brush',next.rough?172:350+i*60,i===1 ? .4:-.14);
      selected=clean(i)?-1:i;
      if(areas.every((_,j)=>clean(j))){
        done=true;
        const points=Math.max(35,100-4*Math.max(0,work-par)-8*strain);
        const tip=work+' pasadas · '+(strain?strain+' tirones. Peina cuando el manto esté casi seco.':
          'Sin tirones. '+(work>par+1?'Reserva el agua para los restos más densos.':'Las fibras vuelven a caer con suavidad.'));
        api.commit({points,tip,technique:points>=75?'manto':undefined});
        return;
      }
      describe(clean(i)?names[i]+' en orden. Queda '+names.filter((_,k)=>!clean(k)).join(' y ').toLowerCase()+'.':next.note);
      api.refresh();
    }
    function begin(p){
      if(done) return;
      const at=xy(p), i=nearest(api,at);
      if(i<0 || clean(i)) {
        const left=names.filter((_,j)=>!clean(j));
        describe('Queda por cuidar '+left.join(' · ').toLowerCase()+'.');
        return;
      }
      const center=centers(api)[i];
      hand={i,at,center,origin:at,contact:at.slice(),length:0,dy:0};
    }
    function move(p) {
      if(!hand || done || api.simple) return;
      const h=hand, at=xy(p), delta=distance(at,h.at);
      if(!delta) return;
      // Muestrear la superficie y no el número de eventos. Un barrido por
      // fuera del manto no cuenta aunque la mano empiece junto a la zona.
      const count=Math.ceil(Math.min(800,delta)/5);
      const dx=(at[0]-h.at[0])/count, dy=(at[1]-h.at[1])/count;
      if(delta<800) for(let j=1;j<=count;j++) {
        const d=distance(h.center,[h.at[0]+j*dx,h.at[1]+j*dy]);
        const contact=limit((50-d)/21);
        h.length+=Math.hypot(dx,dy)*contact;
        h.dy+=dy*contact;
      }
      h.at=at;
      if(tool===0) return;
      const advance=tool===2?h.dy:h.length;
      const snag=tool===2 && h.dy< -21;
      const ready=advance>=14 || snag;
      h.next=ready?stroke(areas[h.i],tool,advance>=33,snag):undefined;
      if(ready && !h.notified) {
        h.notified=true;
        api.sound('brush',290);
      }
    }
    function end(p) {
      if(!hand || done) return;
      move(p);
      const h=hand;
      hand=null;
      if(api.simple) {
        if(nearest(api,xy(p))===h.i) choose(h.i);
        return;
      }
      if(tool===0 && distance(xy(p),h.center)<55) return apply(h.i,0,stroke(areas[h.i],0,true,false));
      if(h.next) return apply(h.i,tool,h.next);
      selected=h.i;
      describe(tool===2?'Desliza con la caída del manto, desde la raíz hacia las puntas.':
        'Haz una pasada o activa Por toques para elegir cada acción.');
    }

    // Los extremos de las fibras siguen un muelle amortiguado. El paño
    // arrastra más cuando está cargado de agua y el peine al encontrar nudos.
    function friction(h,dt){
      const p=areas[h.i];
      const resistance=tool===2?p.mat+p.wet:p.wet;
      const alpha=api.reduced?1:1-Math.exp(-dt*27/(1+.38*resistance));
      for(let j=0;j<2;j++) h.contact[j]+=(h.at[j]-h.contact[j])*alpha;
    }
    function fiber(p,i,at,h,active) {
      if(!effort(p) && !active) return;
      g.save();
      g.translate(...at);
      const xPull=h?limit((h.at[0]-h.contact[0])*.65,-14,14):0;
      const yPull=h?limit((h.at[1]-h.contact[1])*.45,-9,10):0;
      g.rotate(i===1?-.22:i===0 ? .12:0);
      if(p.mat){
        // Mechones superpuestos. Cada punta se estrecha al volver a su
        // caída inicial, en vez de dibujar el nudo como un símbolo.
        for(let j=0;j<4+p.mat*3;j++){
          const f=grain[i][j], x=f.x, y=f.y;
          const bend=f.a*(9+p.mat*2), nx=x+xPull, ny=y+yPull;
          const tipX=nx+bend*.8,tipY=ny+f.w;
          g.beginPath();
          g.moveTo(x-3,y-9);
          g.bezierCurveTo(nx-bend,ny+3,nx+bend*.68,ny+4,tipX,tipY);
          g.bezierCurveTo(tipX-2,ny+4,nx+6-bend*.42,ny+4,x+2,y-9);
          g.fillStyle=tones[0]+'c9';g.fill();
          g.beginPath();
          g.moveTo(x-1,y-8);
          g.bezierCurveTo(nx-bend*.78,ny+3,nx+bend*.77,ny+3,tipX,tipY);
          g.bezierCurveTo(tipX,ny+4,nx+5-bend*.48,ny-1,x+1,y-8);
          g.fillStyle=tones[j%3===0?2:1];g.fill();
          g.beginPath();
          g.moveTo(x-2,y-6);
          g.bezierCurveTo(nx-bend*.77,ny+3,nx+bend*.54,ny+2,tipX,tipY);
          g.strokeStyle=tones[3]+'b5';g.lineWidth=.85;g.stroke();
        }
      }
      for(let j=0;j<p.soil*6;j++){
        const f=grain[i][j], x=f.x+xPull*.6, y=f.y+yPull*.65;
        const r=(j%6===0?8:1.75+f.c)*(brush ? .74 : 1);
        g.beginPath();
        g.ellipse(x,y,r*1.35,r,f.a,0,tau);
        g.fillStyle=brush?'#ad7822d9':p.wet?'#4c311dd6':'#684127cd';
        g.fill();
        line(g,[[x-r*.7,y-r*.4],[x,y-r*.65],[x+r*.34,y-r*.53]],brush?'#ffde82':p.wet?'#d8b287':'#b4845a',1.25);
        dot(g,x-r*1.52,y+r*1.29,r*.21,brush?'#f7d17d':'#513023cc');
        dot(g,x+r*1.57,y-r*1.31,r*.29,'#673c20bf');
      }
      for(let j=0;j<p.wet*3;j++){
        const f=grain[i][31-j], x=f.x+xPull, y=f.y+yPull+5;
        const r=2.65+f.c;
        g.beginPath();
        g.ellipse(x,y,r*.76,r,0,0,tau);
        g.fillStyle='#387e89ab';g.fill();
        g.strokeStyle='#adf6ffba';g.lineWidth=1;g.stroke();
        dot(g,x-r*.21,y-r*.4,r*.35,'#f8fffa');
      }
      if(active){
        g.strokeStyle='#fff2caac';g.lineWidth=2;
        for(const a of [-.6,Math.PI-.6]){
          g.beginPath();g.ellipse(0,3,41,29,0,a,a+1.24);g.stroke();
        }
      }
      g.restore();
    }
    function implement(h) {
      g.save();
      g.translate(...h.contact);
      g.rotate(h.contact[0]>200 ? .46:-.46);
      const handle=g.createLinearGradient(-18,0,16,0);
      handle.addColorStop(0,'#724321');handle.addColorStop(.52,'#d9aa6d');handle.addColorStop(1,'#754220');
      if(tool===2){
        for(let j=-4;j<=4;j++){
          line(g,[[j*6,-21],[j*6,1]],'#4e351d',5);
          line(g,[[j*6-1,-21],[j*6-1,0]],'#fbe5be',2);
        }
        line(g,[[-24,-22],[24,-22]],'#442915',16);
        line(g,[[-24,-22],[24,-22]],handle,12);
        line(g,[[-22,-24],[22,-24]],'#f7ce8c',1);
      }else if(tool===1){
        g.fillStyle='#28524b';g.beginPath();g.roundRect(-26,-31,53,38,10);g.fill();
        for(let j=0;j<5;j++) line(g,[[-19,-24+j*6],[9,-24+j*6],[20,-26+j*6]],['#afd8c2','#83b1a3','#548177','#96c6ac','#d3efcf'][j],7);
        line(g,[[-16,-26],[-17,-2]],ivory,2);
      }else {
        for(let j=0;j<12;j++) dot(g,(j%4-1.5)*(j+5)*.8,-(j*2),1+j%2,'#d2f6ffc7');
      }
      g.restore();
    }
    function motes(at,u) {
      const color=residue.k===0 || residue.wet?'#c9f8f6':residue.k===2?tones[3]:'#724321';
      for(let j=0;j<10;j++){
        const f=grain[residue.i][j], x=at[0]+f.x*(1+u*1.6), y=at[1]+f.y+52*u*u-28*f.a*u;
        dot(g,x,y,(1-u)*(2+f.c*.5),color);
      }
    }
    function options(){
      if(done) return [];
      if(api.simple && selected<0) return names.map((name,i)=>[name,()=>choose(i),clean(i)]);
      const buttons=tools.map((label,k)=>[k===0?label+' · '+water:label,()=>change(k),k===0&&!water]);
      if(api.simple) buttons.push(['Zonas',()=>{selected=-1; describe();api.refresh();}]);
      return buttons;
    }
    function frame(dt,t) {
      const locations=centers(api);
      const h=hand, active=h?.i??selected;
      if(h) friction(h,dt);
      g.clearRect(0,0,400,400);
      if(!done) {
        areas.forEach((s,i)=>fiber(h?.i===i&&h.next?h.next:s,i,locations[i],h?.i===i?h:null,i===active));
        if(active>=0) {
          line(g,[[60,22],[340,22]],'#102823e8',39);
          text(g,200,22,status(h?.next||areas[active]),ivory,19);
        }
      }
      const time=t-lastStroke;
      if(residue && time<.5 && !api.reduced) motes(locations[residue.i],time*2);
      if(h && !api.simple) implement(h);
      const positive=residue?.ok || done;
      const touch=h?.contact || (active>=0?locations[active]:[200,180]);
      const x=limit((touch[0]-200)/120,-1,1);
      const y=limit((touch[1]-185)/160,-1,1);
      recoil=Math.max(0,recoil-dt*3);
      return {zone:zones[active],x,y,turn:.3*x,lean:h?.next?.rough?-.33:x*.32,pet:h?.next?.rough?0:h ? .48:0,
        shiver:recoil*.53,tilt:h?x*.74:0,progress:done?limit(time/1.26):0,
        joy:done ? .92:progress()*.54,relief:positive?Math.sin(limit(time/.69)*Math.PI)*.74:0};
    }
    return {start:describe,frame,options,begin,move,end,cancel(){hand=null;},onSimple:()=>describe(),detail:()=>false};
  }

  // Cada columna de las tres lecturas debería sumar cero. Una fuente invierte
  // su polaridad. Las dos primeras señales no son paralelas, de modo que hay
  // una única inversión que anula la suma de las tres simultáneamente.
  function resonance(api,g,roll,level) {
    const n=2+level, radius=2*n, span=2*n+1;
    const odd=roll(3), sign=roll(2)?1:-1;
    const channels=Array.from({length:3},()=>[]);
    const rows=[0,1,2], first=roll(3);
    for(let i=0;i<3;i++){
      const a=1+roll(n), b=1+roll(n);
      const polarity=roll(2)?1:-1;
      const column=[-a-b,a,b];
      rows.forEach(k=>channels[k].push(column[(k+first+i)%3]*polarity*(k===odd?-1:1)));
    }
    const base=api.species==='buho'?486:api.species==='toro'?226:352;
    const scanned=new Set();
    const jump=()=>1+roll(n);
    const biases=[jump()*sign,jump()*(roll(2)?1:-1)];
    const pair=level>0 && roll(2)===1;
    let stage='scan', last=-1, hand, mistakes=0, moves=0, redraw=true, settledAt;
    let controls=[0,0], rejected=-1;
    const signed=x=>x>0?'+'+x:String(x);
    const error=v=>{
      const a=(v[0]-biases[0])*(pair?-1:1), b=v[1]-biases[1];
      return [a+b,a-b];
    };
    const residual=()=>error(controls);
    const deviation=v=>Math.abs(v[0]-biases[0])+Math.abs(v[1]-biases[1]);
    const quality=()=>1-deviation(controls)/(2*radius);
    const message=k=>names[k]+' '+channels[k].map(signed).join(' ');
    const rail=j=>320+49*j;
    const track=k=>114+(k+n)*245/(span-1);
    const bells=['A','B'];
    const meterState=()=>{
      const [x,y]=residual();
      return 'Pulsos '+signed(x)+' · '+signed(y);
    };
    function describe(note) {
      redraw=true;
      switch(stage) {
        case 'scan':
          api.meter(scanned.size/6,scanned.size+' / 3 lecturas');
          api.phase(api.pref.checkup?'Revisión':'Alivio');
          api.title('Contrafase');
          api.hint(last<0?'Palpa la frente, la mejilla y el pecho. Cada zona emite una secuencia.':
            message(last)+'. Una de las tres señales vuelve invertida.');
          break;
        case 'compare':
          api.meter(.5,'3 / 3 lecturas');
          api.phase('Polaridad');
          api.title('¿Qué señal inviertes?');
          api.hint(note||(api.simple?'Busca tres ceros. '+rows.map(message).join(' · '):
            'Invierte una señal para anular los tres pulsos. Mantén una onda para probar.'));
          break;
        case 'tune':
          api.meter(.6+.4*quality(),meterState());
          api.phase('Resonancia');
          api.title('Lleva ambos a cero');
          api.hint(note||('A '+(pair?'baja':'sube')+' los dos pulsos. B sube el primero y baja el segundo.'));
          break;
      }
    }
    function hear(i) {
      if(stage!=='scan' && stage!=='compare') return;
      last=i;
      api.sound('tap',base+channels[i][0]*31,i===1 ? .4:-.24);
      if(stage==='scan') {
        scanned.add(i);
        api.pulse('light');
        if(scanned.size===3) stage='compare';
        describe();
      }else if(i!==odd){
        if(rejected!==i) mistakes++;
        rejected=i;
        const delta=rows.map(k=>channels.reduce((sum,c,j)=>sum+c[k]*(i===j?-1:1),0));
        api.pulse('light');
        describe('Con '+names[i].toLowerCase()+' invertida las sumas dan '+delta.map(signed).join(', ')+'. Busca tres ceros.');
      }else{
        stage='tune';
        api.sound('settle',base);
        describe();
      }
      api.refresh();
    }
    function adjust(j,k) {
      if(controls[j]===k) return;
      controls[j]=k;
      api.sound('tap',base+controls[0]*22+controls[1]*31);
      describe();
    }
    function settle(j,start) {
      const now=controls[j];
      moves+=Math.abs(now-start);
      if(deviation(controls)!==0) {
        describe();
        api.refresh();
        return;
      }
      settledAt=api.t;
      stage='done';
      redraw=true;
      api.sound('settle',base);
      api.pulse('success');
      const errors=Math.max(0,mistakes-(api.challenge.bonus?1:0));
      const extra=moves-deviation([0,0]);
      const points=Math.max(40,100-errors*12-extra*3);
      const tip=names[odd]+' en contrafase. '+(extra?extra+' pasos de más en la afinación.':'Afinación por la vía más corta.');
      api.commit({points,tip,technique:points>=75?'alivio':undefined});
    }
    function move(p) {
      if(hand && stage==='compare'){
        const zone=compareAt(xy(p));
        if(zone!==hand.zone){hand.zone=zone;redraw=true;}
        return;
      }
      if(!hand || stage!=='tune') return;
      const [x]=xy(p);
      const k=Math.round(limit((x-114)/245)*(span-1))-n;
      adjust(hand.j,k);
    }
    function cancel() {
      if(hand && stage==='compare') redraw=true;
      if(hand && stage==='tune') {
        controls[hand.j]=hand.initial;
        describe();
      }
      hand=null;
    }
    function wave(values,x,y,w,h,color,width) {
      const points=[];
      values.forEach((v,i)=>{
        const pitch=w/values.length;
        for(let j=0;j<=32;j++) {
          const u=j/32;
          const s=Math.sin(Math.PI*u)**4;
          points.push([x+(i+u)*pitch,y-v*h*s]);
        }
      });
      line(g,points,color,width);
    }
    function drawScope() {
      panel(g,207);
      if(stage==='compare') {
        names.forEach((name,i)=>{
          const y=243+57*i;
          const testing=hand?.zone===i;
          const s=testing?channels[i].map(k=>-k):channels[i];
          if(testing) line(g,[[37,y],[360,y]],'#4f8d7387',48);
          text(g,62,y,name,rejected===i?'#ffc09c':ivory,19);
          for(let j=0;j<3;j++){
            const x=111+89*j;
            line(g,[[x,y],[x+47,y]],'#d9f9e74f',1.3);
            wave([s[j]],x,y,47,22/radius,s[j]<0?gold:sea,2.4);
            text(g,x+64,y,signed(s[j]),ivory,21);
          }
        });
        return;
      }
      const levels=residual();
      for(let j=0;j<2;j++){
        const x=35+j*179, y=255;
        const color=levels[j]===0?ivory:j===0?gold:sea;
        for(let k=0;k<5;k++) line(g,[[x+k*37,y-34],[x+k*37,y+34]],'#84c6b221',1);
        line(g,[[x,y],[x+150,y]],'#a4cbb654',1.5);
        wave([levels[j]],x,y,150,39/Math.max(radius,...levels.map(Math.abs)),color,3);
        text(g,x+12,y-19,signed(levels[j]),color,21);
        const yy=rail(j), value=controls[j];
        text(g,65,yy,bells[j]+'  '+signed(value),ivory,20);
        line(g,[[114,yy],[359,yy]],'#031312',8);
        line(g,[[track(0),yy],[track(value),yy]],sea,3);
        for(let k=-n;k<=n;k++) dot(g,track(k),yy,3,'#e6dcc0');
        const knob=track(value);
        dot(g,knob,yy,15,'#031e1ffd');
        dot(g,knob,yy,12,ivory);
        line(g,[[knob,yy-5],[knob,yy+5]],ink,2);
      }
    }
    function readBody() {
      const locations=centers(api);
      locations.forEach(([x,y],i)=>{
        const checked=scanned.has(i), active=hand?.zone===i;
        const color=active?ivory:checked?sea:gold;
        g.beginPath();g.arc(x,y,15,0,tau);
        g.strokeStyle='#1429269e';g.lineWidth=4;g.stroke();
        g.strokeStyle=color;g.lineWidth=2;g.stroke();
        dot(g,x,y,5,ink);
        dot(g,x,y,3,color);
      });
      if(last>=0){
        line(g,[[121,34],[279,34]],ink,54);
        wave(channels[last],105,34,190,20/radius,sea,2.4);
      }
    }
    const compareAt=p=>p[1]>=209?limit(Math.round((p[1]-243)/57),0,2):-1;
    return {
      start:describe,
      detail:()=>stage==='compare'||stage==='tune',
      onSimple:()=>describe(),
      begin(p) {
        const at=xy(p);
        if(stage==='scan') hand={zone:nearest(api,at)};
        if(stage==='compare') {hand={zone:compareAt(at)};redraw=true;}
        if(stage==='tune' && at[1]>=295 && at[0]>=88) {
          const j=Number(at[1]>=345);
          hand={j,initial:controls[j]};
          move(p);
        }
      },
      move,cancel,
      end(p) {
        if(!hand) return;
        const {zone,j,initial}=hand;
        redraw=true;
        if(stage==='tune') {
          move(p);
          settle(j,initial);
        }else if(zone>=0 && zone===(stage==='scan'?nearest(api,xy(p)):compareAt(xy(p)))) hear(zone);
        hand=null;
      },
      options() {
        if(stage==='scan'||stage==='compare') return names.map((name,i)=>
          [name,()=>hear(i),stage==='scan'&&scanned.has(i)]);
        if(stage==='tune' && api.simple) return ['A −','A +','B −','B +'].map((name,i)=>{
          const j=i>>1, delta=i%2?1:-1;
          return [name,()=>{
            if(stage!=='tune') return;
            const prev=controls[j];
            adjust(j,limit(prev+delta,-n,n));
            settle(j,prev);
          },controls[j]===delta*n];
        });
        return [];
      },
      frame(dt,t) {
        if(stage==='scan' || redraw) g.clearRect(0,0,400,400);
        if(stage==='scan') readBody();
        else if(stage!=='done' && redraw) drawScope();
        redraw=false;
        const focus=stage==='scan'||stage==='compare'?hand?.zone??last:odd;
        const eased=stage==='done';
        const shiver=stage==='tune' && !api.reduced?(1-quality())*.55*Math.sin(t*7)**4:0;
        return {zone:zones[focus],pet:hand?.zone>=0 ? .4:0,approach:eased?1:stage==='tune'?quality():scanned.size/7,
          shiver,healed:api.pref.checkup||eased,joy:eased ? .85:.05,
          progress:eased?limit((t-settledAt)/1.4):0,
          relief:eased ? .55:0,x:focus===1 ? .32:0,y:stage==='scan'?0:.55};
      }
    };
  }
  IB.careSpa=api=>{
    const canvas=api.layer.ownerDocument.createElement('canvas');
    canvas.width=canvas.height=720;
    canvas.className='care-spa';
    api.layer.append(canvas);
    const g=canvas.getContext('2d');
    g.scale(1.8,1.8);
    g.lineCap='round';
    g.lineJoin='round';
    const {seed,level,variant,weather}=api.challenge;
    // Mezclar antes del primer sorteo para dispersar también días vecinos.
    let state=Math.imul(seed+variant*73+{lince:41,buho:3,toro:83}[api.species]+weather.length*37,0x9e3779b1)>>>0;
    const roll=n=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(state*n/4294967296);
    };
    const game=(api.mode==='lavar'?atelier:resonance)(api,g,roll,level);
    game.start();
    const draw=game.frame;
    let detail=false;
    game.frame=(dt,t)=>{
      if(detail!==game.detail()) {
        detail=!detail;
        canvas.className=detail?'care-spa spa-detail':'care-spa';
      }
      return draw(dt,t);
    };
    game.destroy=()=>canvas.remove();
    return game;
  };
})();
