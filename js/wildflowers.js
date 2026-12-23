// Las flores crecen en la orilla más próxima. Se dibujan las corolas una
// vez y se articulan sobre tallos curvos con distinta altura y flexibilidad.
(function () {
  const {sin,cos,abs,PI}=Math;
  const {oval}=IB.sceneArt;
  const heads=new Map();
  // Las corolas y la franja se reutilizan como imágenes. Pedir superficies
  // 2D de lectura frecuente permite al navegador dibujar las curvas en
  // memoria sin cargar la GPU durante la pasada de profundidad.
  const flowerContext=canvas=>canvas.getContext('2d',{willReadFrequently:true});
  function flower(name) {
    if(heads.has(name)) return heads.get(name);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const c=flowerContext(canvas);
    c.scale(3,3);
    c.translate(16,16);
    if(name==='bell') {
      // Campánulas en los claros húmedos del hayedo.
      c.strokeStyle='#68784a';
      c.lineWidth=1.1;
      c.beginPath(); c.moveTo(0,8); c.quadraticCurveTo(1,-15,6,-6); c.stroke();
      c.fillStyle='#7067a4';
      c.beginPath(); c.moveTo(6,-7);
      c.bezierCurveTo(1,-7,4,0,1,1);
      c.quadraticCurveTo(7,6,13,0);
      c.quadraticCurveTo(10,0,9,-5);
      c.closePath(); c.fill();
      oval(c,6,-2,3.8,5.1,'#a39cda',-.28);
      oval(c,5,-4,1.9,3.1,'#d7cdef',-.34);
      oval(c,7,1,2.1,2.8,'#bbb2eb',-.21);
      oval(c,7,4,.86,1.69,'#ffdea2');
    } else if(name==='poppy' || name==='daisy') {
      const poppy=name==='poppy';
      const n=poppy?6:11;
      for(let j=0;j<n;j++) {
        const a=2*PI*j/n;
        const x=cos(a)*(poppy?4.1:5), y=sin(a)*(poppy?3:3.85);
        const shade=poppy?['#99292b','#db3c22','#e5552b']:['#c8af83','#f1e0bb','#fff2d6'];
        oval(c,x,y+.55,poppy?5.1:3.92,poppy?4.1:1.55,shade[0],a+.16);
        oval(c,x-.51,y,poppy?5:3.62,poppy?4:1.26,shade[j%2+1],a);
      }
      oval(c,0,.4,3.01,2.4,poppy?'#631d22':'#b16d21');
      oval(c,-.36,-.21,2.26,1.9,poppy?'#401c1f':'#e9ad30');
      oval(c,-1.02,-.91,1,.62,poppy?'#e98b39':'#ffe77d');
    } else {
      const lavender=name==='lavender';
      for(let i=0;i<8;i++) {
        const y=9-i*2.7;
        for(const d of [-1,1]) {
        const tint=lavender?['#5d5587','#7667ab','#a098d1','#dfd8fd']:
            ['#957234','#c79e4e','#f3d683','#fff6bd'];
          const radius=(lavender?2.36:1.93)-i*.105;
          oval(c,d*1.29,y-d*.82,radius,radius*1.7,tint[d===1?0:1],d*.61);
          oval(c,d*1.28-.37,y-d*.82-1,radius*.79,radius*1.15,tint[d===1?1:2],d*.61);
          oval(c,d*1.69-.45,y-d*.82-2.36,.74,.87,tint[d===1?2:3],d*.61);
        }
      }
    }
    heads.set(name,canvas);
    return canvas;
  }

  function fern(c,x,y,h,dx,dir) {
    // Hojas compuestas junto al arroyo, cada una con su nervadura.
    c.strokeStyle='#a5af48';
    c.lineWidth=.92;
    c.beginPath(); c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.2,y-h*.94,x+dx,y-h);
    c.stroke();
    for(let i=0;i<13;i++) {
      const u=.13+.067*i;
      const px=x+dx*(.4*u+.6*u*u), py=y-h*u*(1.88-.88*u);
      const len=(1.08-u)*h*.24+1.3;
      for(const d of [-1,1]) {
        const tx=px+d*len+dx*.047,ty=py-len*(.64+d*dir*.35);
        c.beginPath();
        c.moveTo(px,py);
        c.quadraticCurveTo(px+d*len*.3,ty-1,tx,ty);
        c.quadraticCurveTo(tx,ty+len*.5,px,py);
        c.fillStyle=d===dir?(i%2?'#527442':'#65913e'):(i%3?'#a6bd43':'#cbd764');
        c.fill();
      }
    }
  }

  function leaf(c,x,y,dx,dy,w,lit,shade) {
    c.beginPath();
    c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.33-w,y+dy*.82,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.59+w,y+dy*.54,x,y);
    c.fillStyle=shade;
    c.fill();
    c.beginPath();
    c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.33-w,y+dy*.82,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.47,y+dy*.73,x,y);
    c.fillStyle=lit;
    c.fill();
  }

  IB.wildflowers=(species,random)=>{
    const bull=species==='toro', owl=species==='buho';
    const stems=[];
    for(const dir of [-1,1]) {
      const count=owl?14:bull?17:15;
      for(let i=0;i<count;i++) {
        const u=.012+random()*.168;
        const name=owl?i%3===0?'bell':i%5===1?'daisy':'fern':
          bull?i%6===0?'poppy':i%9===1?'daisy':'oat':i%3===0?'daisy':'lavender';
        stems.push({u:dir<0?1-u:u,dir,v:random(),height:random(),lean:random()-.45,
          phase:random()*PI*2,name,perch:i===0});
      }
    }
    stems.sort((a,b)=>a.v-b.v);
    const canvas=document.createElement('canvas');
    const ctx=flowerContext(canvas);
    const last={};
    return (front,s)=>{
      const {w,h,t,base,size}=s;
      const scale=IB.clamp(Math.min(w/395,h/428),.54,1.26);
      const y0=Math.floor(base-92*scale), depth=h-y0;
      const {warm,night,low}=s.environment;
      const density=s.environment.quality?.flowers??(low?1:1.55);
      // Reutilizar la orilla entre ráfagas en todos los niveles. Al
      // pasar el animal o batir las alas, responder en ese mismo fotograma.
      if(!s.moving && !s.spread && last.w===w && last.h===h &&
        canvas.width===Math.ceil(w*density) &&
        last.base===base && t-last.t<(low?.096:.048) && abs(s.u-last.u)<.01 &&
        abs(warm-last.warm)+abs(night-last.night)<.035) {
        front.drawImage(canvas,0,y0,w,depth);
        return last.perches;
      }
      if(canvas.width!==Math.ceil(w*density) || canvas.height!==Math.ceil(depth*density)) {
        canvas.width=Math.ceil(w*density);
        canvas.height=Math.ceil(depth*density);
      }
      ctx.setTransform(density,0,0,density,0,0);
      ctx.clearRect(0,0,w,depth);
      const perches=[];
      const parallax=(.5-s.u)*13-3*sin(s.orbit||0);
      for(const p of stems) {
        const {dir,v,phase,name}=p;
        const x=w*p.u+parallax*(.65+v);
        const y=base+(12+p.v*69)*scale;
        const nearby=Math.max(0,1-abs(s.x-x)/(size*.61));
        const wave=sin(2.7*s.environment.travel-7*p.u+.24*phase)+.38*sin(3.76*t+phase);
        const breeze=(.132*wave+.089)*s.environment.wind;
        const air=s.spread*nearby*(1+.35*sin(s.flap))/(1+4*s.flight/size);
        const brush=nearby**2*IB.clamp(1-s.depth*2,0,1)*s.weight;
        const wind=breeze-dir*(air*.68+brush*.49);
        const len=(31+45*p.height+v*20)*scale;
        if(y-len-28>h || x+len+28<0 || x-len-28>w) continue;
        const dx=(p.lean*(owl?1.09:.86)+wind)*len;
        const py=y-y0;
        if(name==='fern') {
          fern(ctx,x,py,len*.89,dx+dir*len*.49,dir);
          continue;
        }
        const top=py-len*(1-.27*(dx/len)**2);
        const px=x+dx;
        ctx.lineWidth=(1.18+v*.49)*scale;
        ctx.strokeStyle=bull && name==='oat'?v>.5?'#c19838':'#d7ad57':v>.5?'#64793c':'#527043';
        ctx.beginPath();
        ctx.moveTo(x,py);
        ctx.quadraticCurveTo(x+dx*.23,py-len*.59,px,top);
        ctx.stroke();
        for(const d of [-1,1]) {
          const f=d===1?.17:.31, l=len*(.23+v*.154);
          leaf(ctx,x+dx*f*f,py+(top-py)*f,d*l*.79+wind*l,-l*.89,l*.32,
            bull?'#c4b14e':owl?'#98bc4d':'#93ab4f',bull?'#888535':owl?'#3c764d':'#557a45');
        }
        const r=(.7+v*.21+.28*p.height)*(name==='oat'?13:18)*scale;
        ctx.save();
        ctx.translate(px,top);
        if(name==='bell') ctx.scale(dir,1);
        ctx.rotate(dx/len*1.21+.11*sin(t*2.2+phase));
        ctx.drawImage(flower(name),-r,-r,r*2,r*2);
        ctx.restore();
        if(p.perch) perches[dir===1?0:1]={x:px,y:top+y0-r*.42};
      }
      if(warm+night>.001) {
        ctx.globalCompositeOperation='source-atop';
        ctx.fillStyle='#bd541f';
        ctx.globalAlpha=warm*.37;
        ctx.fillRect(0,0,w,depth);
        ctx.fillStyle='#102345';
        ctx.globalAlpha=night*.73;
        ctx.fillRect(0,0,w,depth);
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='source-over';
      }
      Object.assign(last,{warm,night,w,h,base,t,u:s.u,perches});
      front.drawImage(canvas,0,y0,w,depth);
      return perches;
    };
  };
})();
