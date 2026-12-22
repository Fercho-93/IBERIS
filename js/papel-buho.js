// Esqueletos del bosque. Pivotes en coordenadas de la lámina original.
// Las plumas distales llevan el movimiento del hombro con un leve retardo.
(function(){
  const {sin,cos,PI}=Math;
  function smooth(a,b,n) {
    const f=Math.max(0,Math.min(1,(n-a)/(b-a)));
    return f*f*(3-2*f);
  }
  function beat(a,b,n) {
    return n>a && n<b ? sin(PI*(n-a)/(b-a))**2 : 0;
  }

  // Campanela. El cuerpo asciende con el golpe de las alas y las dos
  // plumas que cuelgan de él continúan oscilando al frenar.
  const bell={
    bones:[
      ['body',629,151,0],
      ['face',635,154,10,'body'],
      ['crest',626,66,2,'body'],
      ['left',555,144,-5,'body'],['leftTip',506,231,-20,'left'],
      ['right',703,143,-5,'body'],['rightTip',739,229,-20,'right'],
      ['stem',623,227,-7,'body'],
      ['dropL',620,245,-10,'stem'],['dropR',622,245,-10,'stem']
    ],
    skin(x,y) {
      // La separación entre las rémiges y cada gota se estrecha en las puntas.
      const left=x<628, f=smooth(166,230,y);
      const edge=522+48*(1-smooth(241,317,y));
      const outer=left?1-smooth(edge-10,edge+10,x):smooth(663,691,x);
      const shoulder=smooth(59,105,Math.abs(x-629)+.21*(y-138))*smooth(98,145,y);
      const arm=(1-f)*shoulder+f*outer;
      const tip=smooth(192,271,y);
      const crest=1-smooth(48,85,y);
      const face=smooth(78,128,y)*(1-smooth(181,207,y))*(1-arm);
      const stem=(1-arm)*smooth(207,239,y);
      const drop=stem*smooth(242,286,y);
      const branch=598+18*(1-smooth(258,311,y));
      const fork=smooth(branch-7,branch+7,x);
      const body=1-arm-crest-face-stem;
      const weights=body>0?{body}:{};
      if(crest>0) weights.crest=crest;
      if(face>0) weights.face=face;
      if(stem>drop) weights.stem=stem-drop;
      if(drop>0) {
        if(fork<1) weights.dropL=drop*(1-fork);
        if(fork>0) weights.dropR=drop*fork;
      }
      if(arm>0) {
        if(tip<1) weights[left?'left':'right']=arm*(1-tip);
        if(tip>0) weights[left?'leftTip':'rightTip']=arm*tip;
      }
      return {weights,z:9*face-arm*(13+18*tip)-10*stem-12*drop,
        depth:1-.48*arm-.31*crest-.39*stem-.18*face};
    },
    pose({t,yaw,lookY,action:a,pulse}) {
      const windup=beat(0,.27,a), rise=beat(.13,.74,a), settle=beat(.57,.98,a);
      const phase=t*3.74+.39*sin(t*1.35);
      const flap=sin(phase)*(1-.73*pulse)+1.55*sin(a*5*PI-1.42)*pulse;
      const bend=sin(phase-.91)*(1-.75*pulse)+1.33*sin(a*5*PI-2.27)*pulse;
      const sway=sin(1.93*t), float=sin(phase-.58);
      const hang=.079*sin(1.93*t-1.05)+.06*yaw+.12*pulse*sin(4*PI*a-.4);
      const lift=.12*flap+.32*rise;
      const spread=.068*flap+.052*rise;
      return {
        body:[.026*float+.067*rise,.13*yaw,.022*sway-.027*yaw,
          4*sway,5*float+7*windup-16*rise+5*settle,2*float+25*rise],
        face:[-.12*lookY+.034*sin(phase+.7)-.067*windup,.146*yaw,.036*sin(1.59*t)+.047*yaw],
        crest:[.11*bend,-.16*yaw,.19*sin(phase-1.39)-.11*rise],
        left:[lift,-.057*bend,spread],
        right:[lift+.029*sway,.057*bend,-spread],
        leftTip:[.15*bend,.049*flap,.06*bend],
        rightTip:[.15*bend,-.049*flap,-.06*bend],
        stem:[-.07*bend,-.14*yaw,hang],
        dropL:[-.08*float,0,.097*sin(phase-2.33)+.037*rise],
        dropR:[.09*float,0,-.106*sin(phase-1.62)-.039*rise]
      };
    }
  };

  // Veluria. El ala larga y el ala en escorzo se pliegan de forma distinta.
  // La estela nace bajo el pico y se bifurca junto al nudo del extremo.
  const manta={
    bones:[
      ['body',644,567,0],['face',672,566,8,'body'],
      ['left',603,571,-6,'body'],['leftTip',492,572,-12,'left'],
      ['right',710,549,-7,'body'],['rightTip',775,512,-13,'right'],
      ['spine',657,614,2,'body'],['stream',597,657,-4,'spine'],
      ['dropL',530,672,-7,'stream'],['dropR',530,672,-7,'stream']
    ],
    skin(x,y) {
      const left=x<663;
      const edge=left?641-27*smooth(595,636,x):634;
      const wing=(left?smooth(621,547,x):smooth(716,762,x))*(1-smooth(edge,edge+16,y));
      const tip=left?smooth(544,445,x):smooth(550,479,y);
      const face=smooth(600,631,x)*smooth(753,717,x)*smooth(502,537,y)*smooth(610,594,y);
      const spine=(1-wing)*smooth(610,648,y);
      const stream=spine*smooth(648,675,y)*smooth(664,594,x);
      const tips=stream*smooth(665,715,y);
      const branch=528-33*smooth(664,706,y);
      const fork=smooth(branch-8,branch+8,x);
      const body=(1-wing)*(1-face)-spine;
      const weights=body>0?{body}:{};
      if(face>0) weights.face=(1-wing)*face;
      if(wing>0) {
        if(tip<1) weights[left?'left':'right']=wing*(1-tip);
        if(tip>0) weights[left?'leftTip':'rightTip']=wing*tip;
      }
      if(spine>stream) weights.spine=spine-stream;
      if(stream>tips) weights.stream=stream-tips;
      if(tips>0) {
        if(fork<1) weights.dropL=tips*(1-fork);
        if(fork>0) weights.dropR=tips*fork;
      }
      return {weights,z:9*face-(11+12*tip)*wing-7*stream,depth:1-.57*wing-.54*spine-.23*face};
    },
    pose({t,action:a,pulse,yaw,lookY}) {
      const prep=beat(0,.32,a), dive=beat(.14,.72,a), recovery=beat(.51,1,a);
      const bank=sin(2*PI*a)*pulse, sweep=sin(2*PI*a-.82)*pulse;
      const phase=t*2.7+.3*sin(t*.9), glide=sin(phase), flex=sin(phase-.84);
      const sway=sin(1.62*t), roll=.036*glide-.038*yaw+.067*bank;
      const feather=.085*glide+.17*bank;
      return {
        body:[-.053*glide-.101*bank,.138*yaw+.106*bank,roll,
          4*sway+8*bank+2.7*yaw,6*glide-9*prep+18*dive-11*recovery,3*glide+40*dive],
        face:[-.11*lookY-.051*bank,.124*yaw,-.66*roll+.037*sway],
        left:[.032*flex,.114*flex+.24*dive,feather],
        leftTip:[.105*flex,.13*flex+.14*dive,.091*flex+.087*sweep],
        right:[-.07*flex,-.122*flex-.21*dive,-1.15*feather],
        rightTip:[-.125*flex,-.12*flex-.21*dive,-.1*flex-.139*sweep],
        spine:[-.075*glide,.11*flex,-roll-.05*flex+.064*sweep],
        stream:[.067*flex,.12*sway,.065*sin(phase-1.92)+.062*sweep],
        dropL:[.143*sway,0,.151*sin(phase-2.54)+.13*sweep],
        dropR:[-.113*sway,0,.18*sin(phase-1.47)-.16*sweep]
      };
    }
  };

  // Altaira conserva el apoyo en los dedos aun al desplegar la corona.
  // Cada cuadrante del disco facial comparte peso con dos abanicos vecinos.
  const halo={
    bones:[
      ['ground',559,1204,0],['chest',560,985,0,'ground'],
      ['face',565,898,13,'chest'],
      ['north',560,868,-3,'chest'],['south',560,941,-3,'chest'],
      ['west',517,900,-3,'chest'],['east',606,900,-3,'chest'],
      ['tail',589,986,-13,'chest'],['tip',640,1054,-24,'tail']
    ],
    skin(x,y) {
      const dx=(x-561)/124,dy=(y-903)/106;
      const r2=dx*dx+dy*dy,r=Math.sqrt(r2);
      const petal=smooth(.43,.88,r)*(1-smooth(966,1021,y));
      const along=r2>0?dx*dx/r2:0;
      const face=(1-smooth(.39,.59,r))*(1-petal);
      const boundary=583+55*smooth(1083,1140,y);
      const tail=smooth(966,1021,y)*smooth(boundary-6.5,boundary+6.5,x);
      const tip=smooth(1021,1107,y);
      const ground=smooth(1021,1150,y)*(1-tail);
      const weights={chest:Math.max(0,1-petal-face-tail-ground)};
      if(ground>0) weights.ground=ground;
      if(tail>0) {
        if(tip<1) weights.tail=tail*(1-tip);
        if(tip>0) weights.tip=tail*tip;
      }
      if(face>0) weights.face=face;
      if(petal>0) {
        weights[dx<0?'west':'east']=petal*along;
        weights[dy<0?'north':'south']=petal*(1-along);
      }
      return {weights,z:12*face-12*petal-tail*(17+14*tip),depth:1-.45*petal-.42*tail-.36*face+Math.min(.22,.6*r)*face};
    },
    pose({t,action:a,pulse,yaw,lookY}) {
      const phase=2.23*t, breath=sin(phase), sway=sin(phase*.67);
      const prep=beat(0,.25,a), open=beat(.11,.895,a), arc=sin(2*PI*a)*pulse;
      const reach=2*breath+15*open-3*prep, fold=.08*breath+.32*open;
      const bank=.039*sway+.058*yaw+.103*arc;
      return {
        ground:[0,0,0],
        chest:[.02*breath,.111*yaw,bank*.52,2*sway+1.6*yaw,2.4*breath+4*prep-5*open,5*open],
        face:[-.13*lookY+.09*open,.148*yaw,bank+.074*sin(t*1.7+.36)],
        north:[-fold,0,.029*sway,0,-reach,2*open],
        south:[fold,0,-.039*sway,0,.39*reach,1.3*open],
        west:[0,fold,.03*breath+.085*arc,-reach,0,3*open],
        east:[0,-fold,-.03*breath+.085*arc,reach,0,3*open],
        tail:[.116*breath+.19*open,.09*sway,.045*sin(phase-.89)-.088*open],
        tip:[.14*sin(phase-1.4),.088*breath,.071*sin(phase-1.85)-.093*arc]
      };
    }
  };

  IB.papelRigs=IB.papelRigs||{};
  IB.papelRigs.buho=[bell,manta,halo];
})();
