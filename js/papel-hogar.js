// Cuidar comparte el reloj, las órdenes, la profundidad y las huellas
// del claro. Los huesos reciben los ajustes antes de mover la malla.
(function(){
  const {sin,PI,max,min}=Math;
  const clamp=x=>IB.clamp(x,-1,1);
  // Centro de atención, apoyo del tronco y descenso en reposo, medidos
  // sobre la lámina. Las formas suspendidas no dejan huellas en la hierba.
  const forms={
    lince:[
      {eyes:[215,282],body:'body',neck:'head',down:14},
      {eyes:[65,661],body:'body',neck:'head',down:23,
        feet:[['forepaw',65,754],['hindpaw',285,755]]},
      {eyes:[103,946],body:'body',neck:'head',down:5}
    ],
    buho:[
      {eyes:[638,158],body:'body',neck:'face',down:10},
      {eyes:[675,570],body:'body',neck:'face',down:6},
      {eyes:[565,899],body:'chest',neck:'face',down:33,
        feet:[['ground',518,1210],['ground',592,1208]]}
    ],
    toro:[
      {eyes:[1058,242],body:'body',down:18,
        feet:[['footL',949,381],['footR',1096,382]]},
      {eyes:[972,633],body:'body',neck:'head',down:19,
        feet:[['fistL',847,751],['fistR',1140,760],['leg',965,738]]},
      {eyes:[971,978],body:'trunk',neck:'head',down:19}
    ]
  };
  IB.papelHomeForm=species=>{
    const form=IB.papelChoice(species);
    if(form==null || IB.papel.unavailable) return null;
    if(!IB.papel.ready) IB.papel.preload();
    return IB.papel.ready ? form : null;
  };

  function adjust(rot,s,form,variant,pads,project) {
    const {body,neck,down,feet}=form;
    const rest=s.rest*s.rest*(3-2*s.rest);
    const walk=s.weight*(1-rest);
    const bob=sin(s.phase*2*PI)*walk;
    const nibble=s.chew*(.57+.43*sin(14*s.actionTime));
    const nod=.55*s.investigate+.63*nibble+.24*s.concern;
    const tilt=.095*s.pet+.063*s.shake+.65*s.tilt;
    const crouch=rest*down+6*nod+8*s.compression-4*s.stretch;
    if(rest>0) for(const values of Object.values(rot)) {
      for(let j=0;j<values.length;j++) values[j]*=1-.78*rest;
    }
    function move(key,pitch,roll,x=0,y=0,z=0) {
      const joint=rot[key];
      joint[0]+=pitch;
      joint[2]+=roll;
      joint[3]=(joint[3]||0)+x;
      joint[4]=(joint[4]||0)+y;
      joint[5]=(joint[5]||0)+z;
    }
    move(body,-.066*s.chestFold-.046*nod,.032*bob+tilt*.35,4*s.lean,
      crouch-5*Math.abs(bob)+s.breath*rest*2);
    move(neck||body,.115*s.pet-.128*nod-.107*s.tuck,tilt+.098*s.tuck,0,
      6*nod-4*s.pet+4*s.tuck);
    if(s.lynx && variant===0) {
      const beat=.105*walk*sin(s.t*8)-.095*rest;
      move('left',beat,-beat);
      move('right',beat,beat);
    } else if(s.lynx) {
      move('earL',-.12*rest,-.18*s.listen+.051*rest);
      move('earR',-.1*rest,.13*s.listen-.123*rest);
      move('tail',.095*s.stretch,.061*bob+(variant===1?.103:-.041)*rest);
    } else if(s.owl && variant!==2) {
      const wing=.11*s.spread*sin(s.flap)-.11*rest;
      move('left',wing,-wing);
      move('right',wing,wing);
    } else if(s.bull && variant===2) {
      move('rootL',0,.17*rest,0,4*rest-8*bob);
      move('rootR',0,-.17*rest,0,4*rest+8*bob);
    }
    if(!feet) return;
    for(let i=0;i<feet.length;i++) {
      const [key,x,y]=feet[i],foot=s.feet[i];
      let step=0,lift=0;
      if(foot){
        // El centro ya sigue el arco balístico. Recoger las patas en el
        // aire y extenderlas de nuevo antes de tocar el suelo.
        const tuck=s.jump*s.jump;
        const reach=foot.sign*(s.bull?68:55)*Math.cos(s.yaw);
        step=IB.clamp((foot.localX-reach)*.54,-19,19)*walk-foot.sign*10*tuck;
        lift=min(20,foot.lift*.78)*walk+(s.bull?10:17)*tuck;
        move(key,-.006*lift,.006*step+.21*foot.sign*tuck,step,-lift,foot.depth*.16*walk);
        if(s.lynx) move(i?'leg':'arm',.004*lift,-.006*step,step*.46,9*rest-lift*.54);
      } else if(s.bull) {
        // La pata central de Caldrón avanza cuando los puños toman el peso.
        step=9*s.dir*bob;
        lift=9*walk*max(0,Math.cos(2*PI*s.phase));
        move(key,-.007*lift,.005*step,step,-lift);
      }
      const pad=project(x+step,y);
      pad.height=lift+s.flight*480/s.size;
      pad.load=max(0,1-pad.height/13);
      pads.push(pad);
    }
  }

  IB.drawPaperHome=(ctx,actor,s,variant,still=false)=>{
    const {species}=actor;
    const form=forms[species][variant];
    const [x0,,w,h,base]=IB.papelMesh.cells[species][variant];
    // El lado largo mide 392 unidades en la cámara de papel. En el claro,
    // 370 unidades ocupan el ancho de la criatura sobre el terreno.
    const unit=392/max(w,h)*s.size/370;
    const project=(x,y)=>({x:s.x+(x-x0-w/2)*unit,y:s.ground+(y-base)*unit});
    const pads=[];
    // El salto de las criaturas terrestres ya tiene una trayectoria física
    // en el claro. Las voladoras añaden su aleteo a esa misma trayectoria.
    const action=!form.feet && actor.action==='jugar' && s.playTime<1.65 ? s.playTime/1.65 : 0;
    const pose={
      t:s.t,still,action,pulse:sin(PI*action),blink:s.blink,noShadow:true,
      yaw:clamp(.65*sin(s.head)+.34*sin(s.yaw)+.25*s.lean),
      lookX:clamp(s.eyeX*3+.4*sin(s.head)),lookY:clamp(s.pitch-s.eyeY*2),
      night:s.environment.night,
      adjust:rot=>adjust(rot,s,form,variant,pads,project)
    };
    const width=ctx.canvas.width,scale=width/832;
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,width,width);
    // Alinear la base y=366 con la del lienzo de Cuidar (96 + 640).
    ctx.translate(width/2,736*scale);
    ctx.scale(scale*640/370,scale*640/370);
    ctx.translate(-200,-366);
    const drawn=IB.papel.draw(ctx,species,variant,pose);
    ctx.restore();
    if(!drawn) return false;
    if(!form.feet) s.contacts=[];
    s.environment.pads=pads;
    const focus=project(...form.eyes);
    focus.y-=s.flight;
    focus.size=s.size;
    return focus;
  };
})();
