// Detalles que pertenecen a la lejanía. Se proyectan desde las coordenadas
// de las tres pinturas (1024 × 1536) con la misma cámara que el horizonte.
(function () {
  const {sin,cos,PI}=Math;
  const {oval,glow}=IB.sceneArt;

  function windows(ctx,places,light) {
    if(light<.03) return;
    for(const [x,y,r] of places) {
      ctx.globalAlpha=light*.76;
      glow(ctx,x,y,r*4,r*4.5,'#ffb747da');
      ctx.globalAlpha=light;
      oval(ctx,x,y,r*.54,r,'#ffe19a');
    }
    ctx.globalAlpha=1;
  }

  // Los bordes oscuros son los listones. El paño se comba a sotavento.
  function sails(ctx,angle,paint,shadow=false) {
    ctx.save();
    ctx.transform(.764,.083,-.03,.984,237,323);
    ctx.rotate(angle);
    ctx.lineJoin='round';
    const wood=shadow?'#524136':paint[0];
    for(let i=0;i<4;i++) {
      ctx.fillStyle=wood;
      ctx.fillRect(-3,-111,6,112);
      ctx.beginPath();
      ctx.moveTo(1,-109);
      ctx.lineTo(32,-111);
      ctx.quadraticCurveTo(23,-69,20,-28);
      ctx.lineTo(1,-25);
      ctx.quadraticCurveTo(4,-62,1,-109);
      ctx.closePath();
      ctx.fillStyle=shadow?wood:paint[1];
      ctx.fill();
      ctx.lineWidth=2.3;
      ctx.strokeStyle=wood;
      ctx.stroke();
      if(!shadow) {
        ctx.fillStyle=paint[2];
        ctx.beginPath();
        ctx.moveTo(3,-106);
        ctx.lineTo(26,-108);
        ctx.quadraticCurveTo(17,-82,6,-36);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle=paint[3];
        ctx.lineWidth=1.5;
        for(let j=0;j<4;j++) {
          ctx.beginPath();
          ctx.moveTo(2,-40-19*j);
          ctx.lineTo(22+j*2.7,-43-19*j);
          ctx.stroke();
        }
      }
      ctx.rotate(PI/2);
    }
    oval(ctx,0,0,9,10,wood);
    if(!shadow) oval(ctx,-1,-1,4,5,paint[1]);
    ctx.restore();
  }

  function mill(ctx,s) {
    const {travel,night,warm}=s.environment;
    const angle=.59+.51*travel;
    if(night<.99) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(136,335);
      ctx.lineTo(190,290);
      ctx.lineTo(241,332);
      ctx.lineTo(247,402);
      ctx.lineTo(135,392);
      ctx.closePath();
      ctx.clip();
      ctx.translate(17+warm*8,15);
      ctx.globalAlpha=(1-night)*.2;
      sails(ctx,angle,null,true);
      ctx.restore();
    }
    // Se interpolan los tonos en la propia vela durante el cambio de luz.
    const noon=['#765036','#e6c997','#fff1ce','#c09a60'];
    const gold=['#583731','#cf9358','#ffd884','#ad6b45'];
    const blue=['#192438','#52658a','#7889ab','#3a496d'];
    if(night>.997 || warm>.997) sails(ctx,angle,night>.997?blue:gold);
    else {
      sails(ctx,angle,noon);
      if(warm>.003) { ctx.globalAlpha=warm/(1-night); sails(ctx,angle,gold); }
      if(night>.003) { ctx.globalAlpha=night; sails(ctx,angle,blue); }
    }
    ctx.globalAlpha=1;
    windows(ctx,[[156,349,5]],night+.44*warm);
  }

  function village(ctx,s) {
    const {night,warm,wind}=s.environment;
    // Un hilo de humo. Las volutas se ensanchan y disipan con la altura.
    for(let i=0;i<8;i++) {
      const u=(s.t*.138+i/8)%1;
      const x=825+u*(8+10*wind)+u*5*sin(s.t*.71+u*7.9);
      ctx.globalAlpha=(1-.6*night)*.49*(1-u);
      glow(ctx,x,356-u*72,5+16*u,9+14*u,'#f9f2dc');
    }
    ctx.globalAlpha=1;
    windows(ctx,[[777,412,3],[801,409,3],[824,381,3.8],[845,391,3.1],
      [880,342,4.5],[891,342,4.5],[909,374,3.1],[937,380,3.3]],night+.52*warm);
  }

  function river(ctx,s) {
    const {t,owl}=s;
    const {night,warm}=s.environment;
    const light=1-.55*night;
    const color=night>.59?'#b4e1f4':warm>.45?'#ffe9b7':'#fffad7';
    const count=owl?28:12;
    for(let i=0;i<count;i++) {
      const u=(i*17%31)/31,v=(i*23%37)/37;
      const x=(owl?585+u*244:650+u*110)+sin(t*.83+i)*(owl?7:2);
      const y=owl?585+v*22+u*10:452+v*6+u*12;
      const gleam=.5+.5*sin(t*(1.55+v)+i*23);
      ctx.globalAlpha=light*(.12+.69*gleam**3);
      oval(ctx,x,y,(1+gleam*(owl?11:5)),.67+gleam*.81,color);
    }
    ctx.globalAlpha=1;
  }

  // Cada hilo de agua sigue una curva distinta desde el labio de la roca.
  // El espaciado crece con la caída. La espuma flota al pie de la cascada.
  function falls(ctx,s) {
    const {t}=s;
    const {night,warm}=s.environment;
    const glowLevel=1-.72*night-.27*warm;
    const foam=night>.61?'#a6d9fc':warm>.5?'#ffebc9':'#f8fffe';
    ctx.save();
    ctx.lineCap='round';
    for(let i=0;i<42;i++) {
      const v=(i*31%43)/43;
      const r=(t*(.74+.23*v)+i*.387)%1;
      const side=i%4===0;
      const x=side?925-v*37:917-v*52;
      const y=side?443+v*19:316+v*15;
      const reach=side?69:74+9*v;
      const drop=side?100:215-v*37;
      const u=.29*r+.71*r*r, next=u+.019+r*.057;
      const arc=k=>reach*(1-(1-k)**2);
      ctx.lineWidth=1.1+v*5.25;
      ctx.strokeStyle=i%3?foam:'#9fdbea';
      ctx.globalAlpha=glowLevel*(.18+.62*v)*sin(PI*r);
      ctx.beginPath();
      ctx.moveTo(x-arc(u),y+drop*u);
      ctx.lineTo(x-arc(next),y+drop*next);
      ctx.stroke();
    }
    for(let i=0;i<16;i++) {
      const j=(i*21%17)/17;
      const u=(t*(.95+j*.38)+i*.27)%1;
      const x=764+j*112+12*(j-.5)*u, y=532+29*j;
      const a=sin(PI*u);
      ctx.globalAlpha=.6*glowLevel*a;
      glow(ctx,x,y-22*u,12+16*u,14+14*u,foam);
      oval(ctx,x+9*u,y-36*a,2.1,2.6,foam);
    }
    ctx.restore();
  }

  IB.landmarks=(ctx,s,view,pan)=>{
    if(!view) return;
    ctx.save();
    const scale=view.fullWidth/1024;
    ctx.translate(view.left+pan,view.top);
    ctx.scale(scale,scale);
    if(s.bull) {
      mill(ctx,s);
      river(ctx,s);
    } else if(s.owl) {
      falls(ctx,s);
      river(ctx,s);
    } else village(ctx,s);
    ctx.restore();
  };
})();
