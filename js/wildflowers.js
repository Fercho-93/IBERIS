// Las flores crecen en la orilla más próxima. Se dibujan las corolas una
// vez y se articulan sobre tallos curvos con distinta altura y flexibilidad.
(function () {
  const {sin,cos,abs,PI}=Math;
  const {oval}=IB.sceneArt;
  const heads=new Map();
  function flower(name) {
    if(heads.has(name)) return heads.get(name);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const c=canvas.getContext('2d');
    c.scale(3,3);
    c.translate(16,16);
    if(name==='poppy' || name==='daisy') {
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
          const tint=lavender?['#62487c','#8660a4','#ad8fce','#d3c3e3']:
            ['#957234','#c79e4e','#f3d683','#fff6bd'];
          const radius=1.98-i*.105;
          oval(c,d*1.1,y-d*.82,radius,radius*1.7,tint[d===1?0:1],d*.61);
          oval(c,d*1.28-.37,y-d*.82-1,radius*.79,radius*1.15,tint[d===1?1:2],d*.61);
          oval(c,d*1.69-.45,y-d*.82-2.36,.74,.87,tint[d===1?2:3],d*.61);
        }
      }
    }
    heads.set(name,canvas);
    return canvas;
  }

  function fern(c,x,y,h,dx,dir) {
    // Hojas compuestas del borde de la repisa, cada una con su nervadura.
    c.strokeStyle='#7e9249';
    c.lineWidth=.92;
    c.beginPath(); c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.2,y-h*.94,x+dx,y-h);
    c.stroke();
    for(let i=0;i<13;i++) {
      const u=.13+.067*i;
      const px=x+dx*(.4*u+.6*u*u), py=y-h*u*(1.88-.88*u);
      const len=(1.03-u)*h*.29+1.1;
      for(const d of [-1,1]) {
        const tx=px+d*len+dx*.047,ty=py-len*(.64+d*dir*.35);
        c.beginPath();
        c.moveTo(px,py);
        c.quadraticCurveTo(px+d*len*.3,ty-1,tx,ty);
        c.quadraticCurveTo(tx,ty+len*.5,px,py);
        c.fillStyle=d===dir?(i%2?'#435b33':'#566e36'):(i%3?'#8a9e49':'#b3b65d');
        c.fill();
      }
    }
  }

  IB.wildflowers=(species,random)=>{
    const bull=species==='toro', owl=species==='buho';
    const stems=[];
    for(const dir of [-1,1]) {
      const count=owl?6:bull?21:17;
      for(let i=0;i<count;i++) {
        const u=.012+random()*.168;
        const name=bull?i%8===0?'poppy':i%9===1?'daisy':'oat':i%6===0?'daisy':'lavender';
        stems.push({u:dir<0?1-u:u,dir,v:random(),height:random(),lean:random()-.45,
          phase:random()*PI*2,name,perch:i===0});
      }
    }
    stems.sort((a,b)=>a.v-b.v);
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    return (front,s)=>{
      const {w,h,t,base,size}=s;
      const scale=IB.clamp(Math.min(w/395,h/428),.54,1.26);
      const y0=Math.floor(base-92*scale), depth=h-y0;
      const density=1.21;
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
        const wave=sin(1.81*t-6*p.u+.24*phase)+.38*sin(3.76*t+phase);
        const breeze=.069*wave+.069;
        const air=s.spread*nearby*(1+.35*sin(s.flap))/(1+4*s.flight/size);
        const wind=breeze-dir*air*.68;
        const len=(25+38*p.height+v*22)*scale*(owl?1.13:1);
        const dx=(p.lean*(owl?1.21:.91)+wind)*len;
        const py=y-y0;
        if(owl) {
          fern(ctx,x,py,len*.83,dx+dir*len*.51,dir);
          continue;
        }
        const top=py-len*(1-.27*(dx/len)**2);
        const px=x+dx;
        ctx.lineWidth=(1.18+v*.49)*scale;
        ctx.strokeStyle=bull?v>.5?'#9f823b':'#cfa95c':v>.5?'#647044':'#525d35';
        ctx.beginPath();
        ctx.moveTo(x,py);
        ctx.quadraticCurveTo(x+dx*.23,py-len*.59,px,top);
        ctx.stroke();
        for(const d of [-1,1]) {
          const f=d===1?.37:.55, l=scale*(7+3.1*v);
          oval(ctx,x+dx*f*f+d*l*.44,py+(top-py)*f,l,l*.16,
            bull?d>0?'#ab8b40':'#d7ad52':d>0?'#46573e':'#838749',-d*.91+dx/len*.4);
        }
        const r=(.55+v*.21+.21*p.height)*16*scale;
        ctx.save();
        ctx.translate(px,top);
        ctx.rotate(dx/len*1.21+.11*sin(t*2.2+phase));
        ctx.drawImage(flower(name),-r,-r,r*2,r*2);
        ctx.restore();
        if(p.perch) perches[dir===1?0:1]={x:px,y:top+y0-r*.42};
      }
      const {warm,night}=s.environment;
      ctx.globalCompositeOperation='source-atop';
      ctx.fillStyle='#bd541f';
      ctx.globalAlpha=warm*.37;
      ctx.fillRect(0,0,w,depth);
      ctx.fillStyle='#102345';
      ctx.globalAlpha=night*.73;
      ctx.fillRect(0,0,w,depth);
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
      front.drawImage(canvas,0,y0,w,depth);
      return perches;
    };
  };
})();
