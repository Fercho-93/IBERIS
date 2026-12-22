// Los tres linces comparten pinceles negros y ojos de ámbar, pero
// tienen centros de gravedad y cadenas de huesos diferentes.
(function(){
  const {sin,cos,PI,max,min}=Math;
  const smooth=(a,b,x)=>{
    const t=max(0,min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  const beat=(a,b,t)=>t>a && t<b?sin(PI*(t-a)/(b-a))**2:0;

  const seed={
    bones:[
      ['body',210,271,0],['head',212,275,14,'body'],
      ['left',166,245,0,'body'],['right',253,244,0,'body'],
      ['leftTip',92,140,-15,'left'],['rightTip',351,186,-15,'right'],
      ['tail',223,225,-12,'body'],['tailTip',303,112,-23,'tail'],
      ['feet',192,311,-3,'body']
    ],
    skin(x,y){
      if(y<194 && x>169 && x<355-max(0,y-122)*1.14 || y<244 && x>199 && x<235+(225-y)*.92){
        const tail=1-smooth(193,247,y),tip=1-smooth(96,178,y);
        return {weights:{body:1-tail,tail:tail-tip,tailTip:tip},z:-19*tail,depth:1-.32*tail};
      }
      const d=Math.abs(x-212);
      const wing=smooth(27,98,d+.56*(245-y))*(1-smooth(226,279,y-.27*max(0,x-221)));
      const tip=1-smooth(97,223,y);
      const feet=smooth(310,343,y)*(1-wing);
      const face=(1-wing-feet)*smooth(216,261,y);
      const a=x<212?'left':'right';
      return {weights:{body:1-wing-feet-face,head:face,[a]:wing*(1-tip),[a+'Tip']:wing*tip,feet},
        z:12*face-17*wing-6*feet,depth:1-.51*wing};
    },
    pose({t,action:a,yaw,pulse,lookY}){
      const shake=pulse*sin(a*PI*6),lean=pulse*sin(2*PI*a);
      const phase=t*3.71+.31*sin(t*.9);
      const lift=sin(phase)+.61*shake;
      const tip=sin(phase-.73)+.79*shake;
      const swing=sin(t*1.72);
      return {
        body:[.042*lift,.095*yaw,.042*swing-.115*lean,
          8*swing+19*lean,9*sin(phase-.92)-18*pulse,19*pulse],
        head:[-.083*lookY,.12*yaw,-.035*swing+.064*yaw],
        left:[.23*lift,-.136*tip,.101*lift-.055*pulse],
        right:[.23*lift,.136*tip,-.116*lift+.052*pulse],
        leftTip:[.15*tip,-.05*lift,.103*tip],
        rightTip:[.13*tip,.05*lift,-.099*tip],
        tail:[.05*tip,.08*lift,.072*sin(1.86*t-1.6)+.09*lean],
        tailTip:[.122*sin(t*2.15),.12*tip,.074*sin(t*1.86-2.6)],
        feet:[.18*lift,-.08*yaw,.11*sin(phase-1.9)-.15*lean]
      };
    }
  };

  const runner={
    // Las patas usan pivotes en el suelo. El pecho cede al recoger el
    // peso y los pies no se desplazan hasta abandonar los apoyos.
    bones:[
      ['root',180,649,0],['body',190,627,0,'root'],['head',103,640,12,'body'],
      ['earL',46,613,1,'head'],['earR',90,607,0,'head'],
      ['brushL',81,500,-15,'earL'],['brushR',199,489,-16,'earR'],
      ['arm',132,693,0,'root'],['forepaw',80,744,1,'root'],
      ['leg',274,665,-5,'root'],['hindpaw',282,743,0,'root'],
      ['tail',231,594,-7,'body'],['tailTip',325,573,-18,'tail'],
      ['flame',307,552,-21,'tail']
    ],
    skin(x,y){
      const earHeight=646-.51*x-y;
      if(y<621 && (x<185 || y<494 && x<314 || x<210 && y<547)){
        const ear=smooth(-4,73,earHeight);
        const point=1-smooth(452,516,y);
        const split=smooth(59+(588-y)*.73,87+(588-y)*.73,x);
        const l=ear*(1-split),r=ear*split;
        const face=(1-ear)*(1-smooth(92,183,x));
        return {weights:{head:face,body:1-ear-face,earL:l*(1-point),earR:r*(1-point),
            brushL:l*point,brushR:r*point},z:12*face-14*ear,depth:1-.45*ear};
      }
      if(y<602 || x>300 && y<664 || x>275 && y<638){
        const tail=smooth(208,290,x+max(0,602-y)*.73-1.42*max(0,y-602));
        const flame=1-smooth(511,604,y-.07*(x-300));
        const wave=tail*smooth(274,358,x);
        return {weights:{body:1-tail,tail:tail-wave,tailTip:wave*(1-flame),flame:wave*flame},
          z:-17*tail,depth:1-.26*tail};
      }
      const far=x>189;
      const foot=smooth(far?660:678,far?718:727,y);
      const knee=smooth(far?625:676,far?675:714,y);
      const face=(1-knee)*(1-smooth(94,187,x))*(1-smooth(677,721,y));
      return {weights:{body:1-knee-face,head:face,[far?'leg':'arm']:knee*(1-foot),
          [far?'hindpaw':'forepaw']:knee*foot},
        z:12*face+(far?-6:5)*knee};
    },
    pose({t,action:a,pulse,yaw,lookY}){
      const breath=sin(t*2.74),focus=sin(t*1.49);
      const wind=beat(0,.27,a),air=beat(.19,.77,a),land=beat(.69,1,a);
      const fold=wind+.85*land, spring=sin((a-.16)*PI*2)*air;
      const flick=beat(0,.11,(t/4.5)%1);
      const heat=sin(t*2.3-.58)+pulse*.89*sin(4*PI*a);
      return {
        root:[-.06*air,.04*air,.116*spring,-24*air+7*wind,-43*air,21*air],
        body:[.027*breath,.065*yaw,-.014*breath+.053*fold,
          3*focus+5*fold,4.6*breath+12*fold,2*breath],
        head:[-.063*lookY,.108*yaw,-.037*focus+.038*yaw-.059*spring,
          1.7*yaw,2.1*lookY+3*fold,2*yaw],
        earL:[.036*focus,-.08*yaw,.041*breath+.124*flick+.13*air],
        earR:[.06*breath,.05*yaw,.054*sin(t*2.74-.65)-.055*flick+.095*air],
        brushL:[.027*breath,0,.048*focus+.09*spring],
        brushR:[.03*heat,0,.056*sin(t*2.24-.7)+.09*spring],
        arm:[.04*air,.07*air,.077*breath-.21*spring,4*breath+5*fold,2*breath+6*fold,0],
        forepaw:[.21*air,.05*air,-.22*air,5*spring,-12*air,5*air],
        leg:[-.08*air,0,-.035*breath-.12*air,2*breath+4*fold+4*air,4*fold-6*air,0],
        hindpaw:[.14*air,.05*air,.20*air,11*air,-12*air,-8*air],
        tail:[.104*heat,.103*focus,.067*heat-.092*wind+.093*spring],
        tailTip:[.14*focus,.088*heat,.14*sin(t*2.3-1.33)+.146*spring],
        flame:[.093*heat,.15*focus,.106*sin(t*3-1.16)+.14*air]
      };
    }
  };

  // La S de Siroco se propaga desde el cuello. Los dos recodos pueden
  // subir y bajar en oposición sin rigidizar la punta de la cola.
  const wind={
    bones:[
      ['body',189,1014,0],['neck',234,981,0,'body'],['head',143,937,11,'neck'],
      ['earL',98,924,0,'head'],['earR',130,918,0,'head'],
      ['tail',126,1028,0,'body'],['curl',115,1115,0,'tail'],
      ['tailTip',234,1163,0,'curl'],['fan',267,1134,-4,'tailTip']
    ],
    skin(x,y){
      if(y<1005) {
        const neck=1-smooth(937,1005,y);
        const face=neck*(1-smooth(118,228,x));
        const ears=face*(1-smooth(870,935,y+.09*(x-125)));
        const side=smooth(127,153,x);
        return {weights:{body:1-neck,neck:neck-face,head:face-ears,earL:ears*(1-side),earR:ears*side},
          z:16*face-12*ears};
      }
      const tail=smooth(1010,1073,y+.21*(180-x));
      const curl=smooth(1063,1153,y);
      const tip=smooth(146,253,x)*smooth(1007,1040,y);
      const fan=smooth(239,302,x)*tip;
      return {weights:{body:(1-tail)*(1-tip),tail:tail*(1-curl)*(1-tip),
          curl:tail*curl*(1-tip),tailTip:tip-fan,fan},z:-12*tail+18*tip,depth:1-.56*tip};
    },
    pose({t,action:a,pulse,yaw,lookY}){
      const phase=2.06*t+.43*sin(t*.91),sway=sin(phase);
      const curl=sin(phase-.91),ripple=sin(phase-1.86);
      const gust=sin(a*PI*2)*pulse;
      return {
        body:[.051*curl,.06*sway+.083*yaw,.029*curl,6*sway+11*gust,6*curl-9*pulse,7*curl],
        neck:[.092*sway,.07*curl,.048*sway+.086*gust,5*sway+11*gust,2*curl,6*sway],
        head:[-.064*lookY,.086*yaw,-.068*sway+.076*yaw-.052*gust,0,3*lookY,0],
        earL:[.012*curl,-.074*yaw,.079*sin(phase+.58)+.124*pulse],
        earR:[.022*sway,.084*yaw,.064*curl+.16*pulse],
        tail:[-.048*curl,.147*curl,.077*curl-.121*gust,-8*sway-17*gust,3*ripple,0],
        curl:[.077*ripple,.051*sway,-.068*ripple+.126*gust,6*curl,0,0],
        tailTip:[-.088*sway,.11*ripple,.088*sin(phase-2.35)-.108*gust,0,-4*curl-9*pulse,0],
        fan:[.15*curl,.17*ripple,.09*sin(phase-2.95)+.13*pulse]
      };
    }
  };
  IB.papelRigs=IB.papelRigs||{};
  IB.papelRigs.lince=[seed,runner,wind];
})();
