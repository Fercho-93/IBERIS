// Tres habitantes de la dehesa. Compartimos la mirada de ámbar y el dibujo
// del roble. Cada criatura tiene sus propios apoyos y su gesto de combate.
(function () {
  const {sin,cos,PI}=Math;
  const ink='#371c22', dark='#26151c';
  const sides=[-1,1];
  function beat(t,start,end) {
    return t>start && t<end ? sin(PI*(t-start)/(end-start))**2 : 0;
  }
  // Coordenadas locales con x positiva hacia fuera de la cara.
  function eye(d,s,side,x,y,w,h,angle) {
    const {ctx,path,line,linear,oval}=d;
    const aperture=Math.max(.001,1-s.blink);
    d.group(x,y,angle,w/46,h/28,()=>{
      const rim='M-1 0Q15 -29 43 -32Q51 2 -1 0Z';
      if(aperture>.05) {
        d.group(0,0,0,1,aperture,()=>{
          path(rim,linear(17,-26,21,-4,'#c4864c','#ffe8a6','#fff4d2'),ink,2.1);
          ctx.save();
          ctx.clip(new Path2D(rim));
          const u=20+side*s.lookX*6, v=-15+s.lookY*4;
          oval(u,v,14,18,linear(u,v-12,u,v+16,'#ba500c','#ee910b','#ffe461'),'#804214',.95,.28);
          oval(u,v-2,5.7,14,'#482018',null,0,.32);
          path('M-3 1 Q15 -28 44 -34L44 -21Q27 -25 -3 1','#6b261453',null);
          oval(u-side*4,v+2,1.9,3.8,'#fffde3',null,0,.36);
          ctx.restore();
        });
      }
      const a=aperture;
      path(`M-8 7Q11 ${-28*a-5} 49 ${-32*a-4}L43 ${-32*a+4}Q24 ${-27*a} -8 7`,dark,null);
      line(`M2 2Q41 ${3-2*a} 44 ${-24*a}`,'#ffecb3',1.2);
    });
  }

  function leaf(d,tint=0) {
    const {path,line,linear}=d;
    const shape='M0 1C-5 -22 -12 -34 -39 -33C-60 -34 -78 -53 -73 -63C-67 -74 -51 -60 -44 -64C-39 -68 -53 -68 -59 -75C-65 -82 -57 -86 -65 -89C-85 -94 -90 -121 -72 -126C-56 -130 -47 -116 -43 -114C-38 -112 -43 -124 -38 -124C-28 -123 -17 -107 -22 -96C-24 -87 -14 -79 -12 -85C-8 -98 5 -86 6 -74C8 -60 -6 -54 -4 -39C-3 -32 2 -30 5 -40C8 -50 12 -46 15 -52C25 -67 35 -66 38 -57C45 -39 31 -41 26 -33C32 -29 16 -22 11 -23C6 -23 2 -18 3 2Z';
    path(shape,tint?linear(16,-10,-53,-103,'#4e5018','#848027','#b0a32a'):
      linear(-8,-5,-47,-114,'#5e4915','#ae8b16','#c4a529','#7e7419'),'#433011',1.35);
    path('M-2 -18Q-13 -94 -67 -119Q-37 -85 -38 -81L-53 -91Q-26 -73 -28 -60L-64 -56Q-36 -60 -21 -48L-21 -38Q-11 -37 -2 -18M6 -30Q15 -62 35 -60Q16 -54 6 -30','#54451265',null);
    line('M1 -3Q-6 -94 -77 -120M-12 -49Q-32 -60 -68 -58M-27 -80Q-38 -107 -38 -119M-21 -65Q-13 -80 -5 -84M2 -19Q9 -39 33 -57M19 -45L29 -43','#645014',1.14);
    line('M1 -7Q-8 -90 -68 -115M-8 -38Q-27 -59 -51 -56M6 -27Q13 -39 31 -54','#e7c84e',1);
    line('M-71 -60Q-64 -39 -42 -39M37 -52Q35 -43 26 -39','#ead352',1.8);
  }

  function nutHorn(d) {
    const {path,line,linear}=d;
    path('M-8 -7C-4 -28 30 -18 46 -40C74 -76 42 -121 25 -97C20 -102 26 -118 45 -116C91 -112 119 -45 92 -10Q77 11 42 7Q13 1 4 19Z',
      linear(40,-110,74,7,'#f8bc4e','#ffdb75','#f4ac34','#ad551c'),ink,1.8);
    path('M1 4C24 -13 51 9 84 -18Q105 -37 94 -77C101 -23 43 -16 37 -17Q70 -25 79 -53Q58 -18 22 -17L1 -10Z','#bc5d19b0',null);
    path('M10 -15Q36 -15 53 -41Q76 -76 49 -99Q32 -111 25 -97Q30 -118 55 -104Q83 -87 72 -58Q63 -21 10 -15','#964119',null);
    path('M45 -26Q82 -44 69 -91C90 -59 69 -32 45 -26M57 -21Q86 -35 85 -63Q93 -36 57 -21M10 -12Q34 -19 44 -27L30 -17Z','#ffdc7f',null);
    path('M85 -67Q89 -53 80 -42L82 -51M78 -47L74 -40L71 -39M45 -26Q66 -40 70 -56Q63 -33 45 -26M61 -107Q78 -96 82 -82L74 -92Z','#fff2ab',null);
    line('M11 1Q30 -7 48 -2M24 -5Q54 0 81 -18M92 -27Q78 5 54 3M85 -89Q74 -106 52 -109','#8b411e',.86);
  }
  function foot(d) {
    const {path,line,linear}=d;
    path('M-13 2C-16 -23 -29 -44 -46 -71L-2 -70L11 -31L17 -29L19 -15L31 2L15 0L13 3L-2 2L-5 0Z',
      linear(2,-32,7,3,'#46211b','#874729','#ae6934'),ink,1.9);
    path('M-31 -39Q-20 -28 -8 -29L3 -38Q-10 -25 -8 -12L-7 -4L-13 1Q-15 -27 -31 -39M-4 0L0 -16L5 -24L3 -10L0 2M10 -23L19 0L12 -2Z','#522718',null);
    path('M0 1L4 -16L8 -21L5 -13L4 -4M16 -17L19 -15L25 -3L19 -6M12 -5L7 -15L11 -11Z','#df9c50',null);
    line('M-2 1L3 -19M15 0L11 -21L20 -12M-10 -18Q-3 -23 -2 -29','#602f1c');
  }
  function nut(d,s) {
    const {t,action:a,yaw}=s;
    const {path,group,line,linear,shadow}=d;
    const dip=beat(a,0,.26)+.78*beat(a,.67,.91);
    const jump=beat(a,.16,.76);
    const lean=.032*sin(2*t)+.104*yaw+.16*jump;
    const y=235+3*sin(2.85*t)+12*dip-49*jump, x=200+6*sin(1.47*t)+14*jump;
    const r=1-.065*dip+.025*jump;
    shadow(200,366,105-28*jump,11-3*jump,.35-.2*jump);
    for(const side of sides) {
      const fx=200+side*(64-14*jump)+12*jump;
      group(fx,366-51*jump,side*jump*.32,side*(1-.12*yaw*side),1+(235-y)/79-.71*jump,()=>foot(d));
    }
    group(x,y,lean,1+.07*dip,r,()=>{
      path('M-2 97C-15 86 -64 85 -87 58C-115 30 -98 -27 -73 -50Q-28 -112 45 -81C97 -65 126 12 89 53C65 81 25 84 -2 97',
        linear(-77,63,74,-54,'#5a231b','#a6401c','#69231d','#b14a27'),ink,2.05);
      path('M-95 34Q-74 58 -60 69L-65 53Q-50 72 -22 80L-30 65Q-21 78 -9 83Q6 72 9 61L9 77Q35 65 48 39L45 64Q78 42 93 23L72 61L83 52Q64 75 28 81L37 74Q5 84 -2 96Q-38 79 -57 77Q-90 62 -95 34','#713121',null);
      path('M-46 77Q-36 81 -35 72L-24 77L-32 64Q-22 75 -12 80L-14 74L-2 93Q13 84 24 72L24 79Q45 73 52 65Q49 73 42 76L57 70Q44 77 25 81L0 94L-4 95Z','#dfaa66',null);
      for(const side of sides) {
        group(0,0,0,side,1,()=>{
          path('M8 39L4 69L18 47L9 72Q23 70 31 52L22 77Q48 62 52 33L33 47L38 32L19 49L22 40Z','#a63d22',null);
          path('M20 53L13 63L24 42L22 51L35 35L29 46M-3 42L5 65L7 58M31 59L26 67L39 49Z','#ed813961',null);
          path('M86 -9Q100 30 55 65Q76 40 77 13Q75 40 45 53Q68 23 62 -12M21 31L9 58L14 38L7 55L10 34Z','#f47a3152',null);
          line('M90 -15Q106 34 61 66M86 20Q80 49 67 55M18 45Q14 71 3 78M46 34Q36 58 22 68','#572022',1.1);
          path('M10 -88Q54 -93 65 -81L69 -84L83 -77L73 -70Q91 -53 103 -49L99 -43L114 -26L106 -27Q110 -6 118 3L105 2L108 8Q87 -5 76 -27L81 -14L47 -59L50 -45Z',
            linear(54,-80,102,0,'#e1a34b','#b67533','#794023'),ink,1.25);
          path('M56 -72L69 -68L81 -41L79 -60L104 -34L99 -38L107 -12L85 -35L91 -22Z','#ffda7c',null);
        });
        group(side*77+7*yaw,-43-5*side*yaw,side*(.04*sin(2*t+.2)+.145*dip-.15*jump),side*.965*(1-.09*side*yaw),.94,()=>nutHorn(d));
      }
      group(16+19*yaw,-4+5*s.lookY,.035*yaw,1-.13*yaw*yaw,1,()=>{
        path('M-89 16Q-72 -50 -46 -64L-49 -50Q-32 -74 -21 -77L-25 -65L-16 -78Q18 -76 45 -56L71 -22L67 -34L85 4L66 -13L48 7L0 31L-56 -1Z',
          linear(3,-80,-19,14,'#481c28','#823037','#b95426'),null);
        path('M-53 -43Q-28 -38 -8 -11L-28 -46L-20 -40L-23 -50Q1 -29 3 -8Q18 -33 43 -44L-3 14Z','#b5654b',null);
        path('M-38 -54L-25 -37L-30 -50L-16 -36L-20 -48L-7 -32L-11 -42Z','#eda28599',null);
        for(const side of sides)group(0,0,0,side*(1-side*(.13+.13*yaw)),1,()=>{
          path('M-1 26Q19 3 52 -27Q50 -17 62 -9L67 -11L61 -4Q77 0 78 21L72 15L70 30Q64 10 54 13Q28 24 -1 38Z','#ffedb9',null);
          path('M68 -6L58 0Q69 0 76 16L73 11Q70 5 54 5L61 1L48 5Z','#dc8540',null);
          line('M0 38Q28 24 54 13Q64 10 69 22','#67341b',1.6);
          eye(d,s,side,16,10,47,37,-.012);
        });
        path('M-17 8L0 18L15 3L10 16L0 26L-8 19Z','#de8b44',null);
        line('M-8 18L0 26L7 19','#612528',1.35);
      });
      // Penacho y brote arrancan juntos, la hoja sigue la caída con retardo.
      const bend=.10*sin(t*2.7+.3)+.18*jump-.13*dip;
      group(17+15*yaw,-67,bend,.99,.97-.21*jump,()=>leaf(d));
      group(9+20*yaw,-82,-.045+bend*.23,1,1,()=>{
        path('M-83 41L-68 13L-78 12L-54 -3L-59 -9Q-41 -8 -35 -5L-44 -20Q-21 -10 -10 -11L-16 -22Q-1 -18 7 -10L6 -16Q22 -8 29 10L32 -3L41 6L53 -4L54 9L62 13L51 14L64 32L40 18L34 42Q22 9 -2 3L4 13L-12 8L-26 22L-25 13L-54 34L-50 21Z',
          linear(0,-18,4,43,'#ffe9a6','#ecaa58','#ad5d27'),ink,1.5);
        path('M-77 36L-54 9L-61 24L-31 1L-41 19L-22 8L-33 10L-7 -6L-14 -1L-5 -5L-15 -14L13 -3L4 -2Q29 15 33 33L33 13L38 4L36 18L39 16L34 39Q13 -4 -19 8L-35 22L-35 17L-51 26L-48 18Z','#ffe4a3',null);
        line('M-48 -2L-38 0M-37 -9Q-23 -3 -20 -6M-63 13L-46 3M-14 -20Q-12 -15 -3 -9M13 0L19 4','#864429',1.05);
      });
    });
    burst(d,s,.72,0);
  }

  // El puño de basalto tiene un núcleo incandescente y placas unidas. Los
  // planos del canto se revelan uno tras otro durante el impacto.
  function fist(d,s,heat) {
    const {path,linear,line}=d;
    const stone=linear(-38,-169,48,-16,'#3b292a','#75514a','#543b3c','#382427');
    const magma=linear(-37,-124,36,-4,'#e34e0b','#ffbe22','#fc8a0d','#d13a02');
    const contour='M-14 -205L3 -214L16 -190L31 -181L38 -167L54 -152L59 -130L78 -112L79 -100L91 -93L96 -61L83 -33L71 -6L49 -2L-46 0L-67 -1L-85 -15L-90 -42L-81 -56L-87 -76L-76 -110L-63 -118L-57 -147L-38 -166L-27 -194Z';
    path(contour,stone,dark,2.4);
    path('M-3 -211L16 -190L31 -181L38 -167L54 -152L59 -130L78 -112L77 -93L89 -91L96 -61L69 -5L50 -5Q15 -48 27 -92L16 -108L35 -133L7 -163ZM-74 -108L-62 -116L-73 -81L-79 -59L-86 -74Z','#311e23',null);
    path('M-12 -202L-18 -176L-9 -146L-28 -132L-47 -148L-24 -182ZM-61 -127L-46 -148L-32 -121L-56 -97L-71 -88ZM-88 -42L-51 -89L-25 -123L22 -138L42 -96L22 -65L-3 -50L-42 -61L-49 -45L-40 -20L-58 -5L-67 -1L-85 -15Z',stone,'#2d1c20',1.45);
    path('M-17 -177L-14 -192L-2 -199L14 -183L33 -157L19 -137L11 -152L15 -164L-9 -177L-11 -144ZM-74 -40L-50 -86L-25 -122L-32 -95L-62 -50L-70 -20ZM-54 -30L-52 -56L-31 -81L-14 -71L-8 -61L-34 -58ZM-14 -118L6 -132L24 -126L31 -102L14 -111L-11 -86L-2 -113Z','#98736787',null);
    path('M51 -130L35 -145L36 -161L55 -149ZM58 -116L76 -111L80 -96L72 -69L65 -81ZM-52 -111L-61 -128L-46 -149L-43 -139ZM-59 -56L-67 -46L-79 -29L-81 -45L-57 -89Z','#926857',null);
    path('M-44 -63L-34 -53L-13 -39L4 -17L1 -1L-39 -2L-58 -19ZM8 -83L45 -124L62 -114L69 -88L57 -54L42 -41L19 -51ZM29 -124L26 -139L1 -159L14 -163L27 -154L46 -129Z','#342023','#29161b');
    path('M-74 -12L-70 -29L-53 -41L-42 -37L-30 -17L-34 -4L-56 -1L-69 -3ZM-28 -34L-8 -46L17 -41L21 -20L12 -3L-30 -2ZM14 -4L28 -33L52 -57L67 -53L49 -6L38 -3ZM56 -6L64 -42L84 -68L94 -57L70 -10Z',stone,dark);
    path('M-68 -30L-56 -38L-43 -32L-34 -14L-48 -24L-62 -19L-68 -8ZM-12 -42L5 -42L14 -34L-8 -30L-22 -13L-24 -29ZM32 -28L50 -49L59 -48L36 -20L24 -10Z','#9e756561',null);
    const veins='M-77 -83L-52 -115L-14 -153L-13 -170L-8 -154L7 -149L17 -136L36 -134L56 -124L44 -127L24 -130L16 -129L3 -141L-12 -145L-29 -136L-54 -104ZM-77 -25L-64 -46L-52 -84L-39 -90L-26 -97L-23 -116L-23 -99L-12 -103L-28 -89L-44 -81L-55 -69L-58 -41L-35 -31L-8 -50L9 -50L31 -60L49 -74L55 -94L53 -76L69 -64L79 -83L88 -85L78 -76L73 -59L82 -51L85 -31L78 -49L66 -58L57 -64L50 -62L30 -52L16 -40L-9 -42L-28 -30L-32 -6L-37 -30L-58 -36Z';
    path(veins,magma,'#862a17',.9);
    if(heat>0) {
      d.ctx.save();
      d.ctx.globalAlpha*=heat;
      d.ctx.shadowColor='#ff840d';
      d.ctx.shadowBlur=15;
      path(veins,'#ffec72','#ff8704',3.3);
      d.ctx.restore();
    }
    line('M-78 -29L-66 -58L-48 -77L-33 -83L-23 -102M-18 -157L-28 -175L-15 -199L-5 -204M-72 -12L-56 -32L-47 -30M-48 -143L-32 -128M-45 -63L-31 -72L-23 -81L-20 -66M5 -207L13 -182L26 -165L35 -150M-54 -106L-23 -143','#d4afa1',.92);
    line('M-71 -83L-44 -120L-10 -149L4 -146M-26 -29L-10 -41L11 -45M59 -64L65 -59L71 -60M-48 -81L-31 -90','#fff484',1.45);
    line('M-40 -51L-28 -63L-18 -69L-12 -86L8 -86L24 -99M-33 -107L-13 -99M36 -72L30 -79L45 -91L43 -112M-10 -78L6 -65L6 -55M-41 -9L-53 -13L-54 -25M-23 -19L-8 -28L1 -29L3 -18L14 -9M55 -44L50 -33L40 -23L40 -10M66 -43L69 -28M-4 -188L-1 -164L8 -151','#24171e',1.1);
  }

  function flareHorn(d,heat) {
    const {path,linear,line}=d;
    path('M-3 -22Q3 -44 31 -51C58 -57 66 -72 54 -101Q38 -127 48 -133C52 -114 95 -108 99 -62C105 -4 43 -28 6 -1Z',
      linear(40,-8,51,-119,'#8e3915','#f59918','#ffda54','#ff910e'),ink,2.2);
    path('M5 -14Q25 -34 64 -33C92 -35 96 -67 92 -79Q108 -42 84 -30Q47 -20 36 -20L7 -3Z','#af4a0f',null);
    path('M76 -84Q68 -58 43 -54Q67 -68 61 -93Q70 -84 69 -77ZM8 -33L18 -41L33 -42L26 -38L46 -42L31 -35L18 -37L7 -20Z','#ffdf71',null);
    line('M3 -24L17 -40L33 -47L52 -53L66 -62L65 -78L76 -90L78 -79M91 -69Q89 -43 65 -35M32 -46L34 -31L43 -23M65 -59L80 -50L79 -43','#ffe991',1.7);
    line('M13 -37L14 -27L23 -16M46 -53L51 -39L66 -26M76 -60L77 -78L73 -88M83 -93L93 -75L94 -54','#b9611d',1.13);
    if(heat>0)path('M9 -29Q43 -58 68 -64Q71 -97 55 -114Q90 -83 83 -59Q72 -44 57 -43L34 -43Z',`rgba(255,244,138,${heat*.92})`,null);
  }

  function blaze(d) {
    const {path,linear,line}=d;
    path('M-8 0C14 -53 58 -8 91 -62C85 -24 65 -30 51 -1Q27 29 -8 0',
      linear(11,14,66,-58,'#482022','#8e3523','#bd4d2f','#ee8642'),ink,1.42);
    path('M-1 -6Q6 -21 38 -22Q66 -23 88 -55Q81 -33 62 -25Q50 -17 35 -17Q21 -21 -1 -6','#f38a465e',null);
    line('M19 -2C43 -17 60 -5 76 -36M8 -5Q18 -16 35 -18','#592422');
    line('M30 -22C69 -26 81 -39 89 -57','#f49751',.98);
  }

  function mask(d,s,side) {
    const {path}=d;
    path('M-2 4Q13 -16 55 -33L72 -35Q51 -13 50 -11L57 -11Q34 7 -2 31Z','#fbe6b2',ink,1.7);
    path('M-3 6L20 -13L41 -21L23 -5L46 -22L13 7L-1 18','#d57d37',null);
    eye(d,s,side,13,3,36,19,-.085);
  }
  function magma(d,s) {
    const {t,action:a,yaw}=s;
    const {path,group,linear,shadow}=d;
    const raise=beat(a,0,.47), slam=beat(a,.35,.64), heat=beat(a,.17,.89);
    const breath=5*sin(2.5*t);
    const turn=.24+.29*yaw;
    const cx=207-55*turn+raise*19,cy=251+breath-32*raise+24*slam;
    shadow(204,365,194,16,.39);
    shadow(96,363,62,11,.4);
    shadow(312,364,82,12,.46-.34*raise);
    group(191,361,.017,-.90,1.08+raise*.3,()=>foot(d));
    group(250,349,-.01,-.86,1.1,()=>foot(d));
    path(`M54 271Q70 ${cy-90} ${cx-54} ${cy-75}L${cx-20} ${cy-13}L98 311Z`,
      linear(109,196,85,279,'#672d20','#372022'),dark,1.9);
    // Las greñas se propagan desde la nuca hasta el lomo.
    group(cx+11,cy-43,.075*yaw,.91,.85,()=>{
      path('M-92 59C-155 -60 -62 -149 39 -134Q119 -154 138 -113Q182 -109 176 -55Q135 -30 119 23L129 55L102 52L74 96L69 85Q50 112 22 107L13 117L-9 114L-22 133L-32 99L-46 112L-52 90L-83 99L-72 76Z',
        linear(-116,30,35,-109,'#351920','#77301f','#361d1e','#813226'),ink,2.25);
      for(let i=8;i>=0;i--) {
        const wave=.087*sin(4*t+i*.88)-.13*raise+.11*slam;
        group(87-16*i,-53-59*sin(i*.36),1.02-i*.241+wave+.11*sin(i*3),1.16-.045*i+.15*sin(i*2),.82+.24*sin(i),()=>blaze(d));
      }
      group(71,-82,.78+.12*sin(t*3),1.2,.96,()=>blaze(d));
      group(42,-67,.48+.14*sin(t*2),1.25,1.08,()=>blaze(d));
      group(51,-106,.53+.11*sin(t*2),1.24,.67,()=>blaze(d));
      group(10,-105,.55+.13*sin(t*2-.5),1.34,.9,()=>blaze(d));
      group(6,-94,.05+.08*sin(t*2+1),.98,.93,()=>blaze(d));
      path('M17 51Q44 60 59 44L57 62L69 56L42 87L53 79L32 100L44 79L24 79L21 99L15 91L8 109L-8 83L2 84L-3 32Z','#8e4121',null);
    });
    // El anclaje en cada nudillo mantiene el contacto al inclinar el torso.
    group(78-7*yaw,358,.118-.04*yaw,-.61+.073*yaw,.604-.004*breath,()=>fist(d,heat*.72));
    group(cx-105*turn,cy-1,-.098+.07*yaw-.135*raise,.77,.77,()=>{
      path('M-59 31L-47 15L-72 19Q-54 -16 -97 -20L-68 -38L-86 -49L-53 -87L-70 -95L-50 -99Q-29 -142 27 -131Q86 -103 91 -72L101 -69L84 -59L118 -31L92 -19L110 0L81 -4L99 19L60 8L78 31L39 26L26 54L7 35L1 41L-23 27L-38 34L-33 20Z',linear(-38,-117,25,11,'#aa4126','#4c1b19','#792b22','#32171c'),ink,2);
      path('M1 22Q-42 2 -60 -24L-76 -24L-52 -34L-71 -51L-47 -61L-61 -73Q-18 -81 6 -96C42 -128 81 -117 98 -144Q93 -85 72 -76Q82 -77 86 -91Q86 -60 65 -42L86 -37L69 -29L77 -28Q42 -8 1 22',
        linear(-39,-123,32,14,'#dc623a','#7f2827','#85321e','#44181d'),ink,1.5);
      for(let i=2;i>=0;i--) {
        group(-36-7*i,-61+20*i,-.98+.38*i+.11*sin(3.2*t+.45*i),.76+i*.18,.9+.14*i,()=>blaze(d));
      }
      for(const side of sides) {
        group(0,0,0,side*(1+side*turn*.67),1,()=>{
          path('M-1 -1Q9 -22 38 -41Q18 -27 5 1L0 14M33 -13L86 -66L44 -18Z','#ec7e38',null);
          mask(d,s,side);
        });
      }
      path('M-6 10L0 15L7 7L21 6L0 30L-18 10Z','#ffe7b0',null);
      path('M-8 6L0 12L9 6L0 17Z','#552625',null);
      for(const side of sides)group(side*32,-34,side*(side>0?.04:-.235)+.05*sin(3*t),side*(1+turn*side*.57),1.15,()=>flareHorn(d,heat));
    });
    group(302+6*yaw+7*raise,366-87*raise,-.014+.036*yaw-.138*raise,
      .79+.078*yaw,.8-.002*breath+.053*raise-.071*slam,()=>fist(d,heat));
    burst(d,s,.436,1);
  }

  function acorn(d) {
    d.path('M-8 12Q-10 23 0 29Q10 24 8 11Z',
      d.linear(-7,16,5,21,'#c46724','#f6ad36','#873411'),ink,1.3);
    d.path('M-11 13Q-10 4 -1 4L-1 0L1 0L2 4Q11 4 11 13Q2 11 -3 13Z','#90651c',ink,1.23);
    d.line('M-6 10L-5 8M0 10L1 8M5 10L6 8M-5 15L-4 19','#f9de70',1.8);
  }

  function branch(d,s,side) {
    const {path,group,linear,line}=d;
    const t=s.t;
    // El pandeo de las ramas se transmite a las bellotas con retraso.
    const wind=.14*sin(2*t+side)-side*.38*s.pulse;
    const sprig=(x,y,angle,size)=>group(x,y,angle+wind+.13*sin(.23*x+3.1*t),size*.012,size*.012,()=>leaf(d,side>0));
    // Ramillas terminales abiertas en abanico.
    sprig(132,-58,.05,25);
    sprig(153,-42,2.1,23);
    sprig(158,-32,3.04,21);
    sprig(114,-83,-.35,21);
    sprig(78,-83,.18,21);
    sprig(69,-91,.92,18);
    sprig(38,-88,.12,18);
    const wood=linear(87,-19,101,-96,'#3c2022','#834123','#bc6431','#f5b047');
    path('M-1 10Q6 -50 39 -71Q56 -82 78 -62C109 -35 129 -62 93 -84L84 -81L72 -86L57 -84L48 -90L37 -86L23 -91L37 -92L49 -97L61 -90L79 -94L90 -99L83 -105L65 -105L85 -111Q95 -110 107 -89Q112 -81 130 -74L150 -78L151 -69L143 -59L162 -49L158 -30L156 -46L138 -53L130 -44Q147 -35 156 -45Q153 -31 133 -33L120 -38L95 -23L70 -32Q33 -46 15 2Z',wood,ink,1.8);
    path('M6 -7Q22 -68 49 -68L46 -65L56 -65Q73 -62 88 -49C114 -27 136 -75 94 -86Q105 -78 110 -63Q97 -80 85 -83Q98 -71 91 -62L86 -69Q89 -43 65 -52Q35 -65 6 -7','#f2a944',null);
    path('M2 -1Q20 -25 39 -57L31 -45L33 -58L45 -65L45 -58Q53 -65 67 -57L59 -64Q88 -42 105 -47Q125 -52 119 -62C116 -35 94 -38 67 -44Q43 -52 31 -33Z','#ffde75',null);
    path('M58 -45Q76 -43 84 -34L80 -42Q104 -32 122 -49L120 -45L136 -60L135 -47L126 -40L108 -34L97 -29L75 -37L79 -33Z','#432125',null);
    line('M24 -40Q41 -72 66 -57Q94 -25 121 -52L126 -58M115 -76L125 -66L127 -54L136 -70L145 -72M82 -87L97 -86L107 -78L94 -97M93 -86L105 -69L102 -64M36 -36L51 -43L46 -37M65 -49L97 -35L106 -38','#652d28',1.12);
    line('M9 -14Q25 -67 53 -66M74 -47Q96 -32 111 -47M76 -89L85 -90L99 -83M119 -74L132 -66','#ffcd72',1.19);
    sprig(142,-63,1.03,23);
    sprig(141,-59,1.73,27);
    sprig(157,-51,2.24,21);
    sprig(128,-44,1.28,13);
    sprig(64,-86,2.3,17);
    sprig(44,-90,-1.1,16);
    sprig(46,-90,1.87,17);
    for(const [x,y,length] of [[155,-33,1.04],[130,-39,.75],[49,-89,.9]]) {
      const sway=-wind*.8+sin(t*3+x)*.1+.2*sin(s.action*PI*4)*s.pulse;
      group(x,y,sway,length*side,length,()=>acorn(d));
    }
  }

  function barkArm(d,s,side) {
    const {path,linear,line,group}=d;
    const stone=linear(10,104,75,-3,'#4e2821','#a7603a','#713126','#381c23');
    path('M-20 1Q4 -41 47 -14L61 -16L95 13L96 26L114 42L111 54L121 72L103 113L64 142L59 121L45 108L30 111L15 91L-1 100L-16 65L-10 55L-21 43Z',
      stone,ink,1.96);
    path('M-6 54L19 60L34 82L58 49L72 78L88 53L85 31L106 48L103 60L114 80L90 106L83 116L76 97L70 119L63 136L57 111L39 100L34 107L13 84L-3 90L-16 65Z','#45231f',null);
    path('M-10 28L24 40L14 17L45 23L42 15L62 30L77 67L71 85L85 109L62 140L63 105L49 80L41 95L31 79L4 91L18 60L16 50L-9 38Z','#9a4c32',ink,1.35);
    path('M2 91L19 61L20 50L30 53L22 40L17 23L37 39L39 49L30 67L23 74ZM36 94L43 76L57 53L64 62L59 71L45 79ZM75 64L84 77L101 87L83 123L62 143L65 118L74 109L66 91Z',
      linear(43,81,69,126,'#a95b37','#ffe1a0','#ce8545'),ink,1.28);
    path('M74 122L85 98L80 108L84 81L90 86L92 102ZM18 78L26 57L31 53L27 66ZM44 83L53 64L59 60L54 73Z','#fee8ad',null);
    path('M69 4L85 23L101 57L98 64L108 76L94 99L99 80L84 60L80 38L66 30L66 19L52 9Z','#6f2927',ink,1.38);
    line('M74 18L91 56L91 64L101 81L102 85M103 101L114 74L104 50L106 43M63 40L56 31L37 26L25 20M58 107L53 96L55 87L45 83M32 44L36 56L26 68L11 83M60 78L50 83L49 91M65 133L76 109L77 101L74 95L77 81','#552420',1.04);
    // Follaje de los hombros. Las hojas se solapan sobre el nacimiento del brazo.
    path('M-22 8L-11 -7L12 -28L32 -24L44 -31L46 -25L71 -19L66 -14L85 -12L84 -4L111 10L103 13L110 29L96 29L88 24L87 29L67 7L59 13L48 7L44 14L32 10L18 23L15 14L4 13L5 22L-7 12L-16 23Z',
      linear(24,-28,28,21,'#97861f','#655614','#433814'),'#3c251a',1.4);
    for(let i=0;i<9;i++) {
      const sway=.19*sin(s.t*3+.68*i)+s.pulse*.33;
      const x=-2+11.5*i, y=-8+15*cos(.57*i+1.5);
      const k=.195+.039*sin(i*7+side);
      group(x,y,PI+.97*cos(i*.49)+sway,k,k,()=>leaf(d,i%2));
    }
  }

  function oak(d,s) {
    const {path,line,group,linear,shadow}=d;
    const {yaw,t,action:a}=s;
    const high=beat(a,.05,.79),sweep=beat(a,.18,.89);
    const drift=sin(1.86*t);
    const x=200+5*sin(t*.9)+yaw*7, y=182+9*drift-26*high;
    shadow(200,361,148-30*high,13,.29-.08*high);
    for(const side of sides) {
      // Dos raíces libres acompañan el ascenso, más pesadas que las ramas.
      const k=.77+.06*yaw*side;
      const h=322+8*sin(t*1.86-.75+side)-25*sweep;
      const offset=200+side*(52+11*high)+8*yaw;
      shadow(offset,365,31,5,.23);
      group(offset,h,.1*sin(t*2+side)+side*(.06-.22*high),k*side,k,()=>{
        path('M-31 -5L-29 -22L-20 -32L-18 -26L-8 -33L1 -23L18 -20L28 1L25 25L14 39L8 22L0 32L-24 13Z',
          linear(0,-29,-8,32,'#d08746','#794023','#462126'),ink,1.9);
        path('M-13 25L-29 12L-38 20L-35 -1L-14 -12L-8 -19L-5 -14L9 -6L12 12L20 30L8 41L-1 22Z','#a45f3a',ink,1.4);
        path('M-35 15L-31 6L-27 4L-28 0L-10 -7L-6 -15L-6 -5L-26 8M4 23L8 2L5 -6L14 8L16 22L10 36Z','#f3be74',null);
        line('M-30 -15L-12 -21L-9 -28M-14 3L-6 -3L-12 9L-6 16L4 18L7 29M15 -15L24 -3L19 15L22 28','#592a23');
        group(-1,-18,1+.21*side,.19,.19,()=>leaf(d));
      });
    }
    group(x,y,.066*yaw-.046*sin(1.86*t),.89,.9,()=>{
      path('M0 -70Q32 -69 73 -33L69 -29L109 -8L75 46L57 68L54 59L26 91L24 81L-5 128L-13 85L-34 60L-40 81L-82 40L-93 -21L-67 -18L-73 -36L-45 -38L-28 -65Z',
        linear(-17,-31,17,89,'#6d2925','#89412c','#392021'),ink,1.8);
      for(const side of sides) {
        const stretch=1-.1*yaw*side;
        group(side*58+10*yaw,3+6*side*yaw,side*(-.11+.045*sin(t*2.7+side)-.56*sweep),side*.89*stretch,.93,()=>barkArm(d,s,side));
      }
      group(13*yaw+8*sin(t*.8),-1+3*sin(t*2.7),.062*sin(t*2.1),1,1,()=>{
        path('M-54 -26L-36 -50L-25 -45L-5 -58L19 -46L32 -49L57 -32L45 -26L69 -23L49 -12L64 5L52 23L61 40L44 32L39 51L19 77L18 68L3 108L-8 87L-18 83L-25 64L-49 57L-42 46L-60 39L-44 18L-62 7L-50 2L-62 -15Z',
          linear(21,-47,-14,98,'#813c30','#51201d','#823126','#462124'),ink,1.56);
        path('M-16 62L-27 35L-16 47L-27 16L-6 28L6 47L19 35L16 65L38 44L26 62L8 78L1 109L-9 93L-8 70L-19 48M31 72L53 43L46 65Z',
          linear(-23,40,9,83,'#b46738','#f5d490','#ac6536'),ink,1.3);
        path('M-21 -48L-11 -43L3 -68L23 -55L13 -47L22 -37L6 -18L13 -8L0 11L-13 -6L-25 -20L-17 -32L-22 -24L-38 -31Z','#ac5538','#4b2120',1.13);
        path('M-19 -41L-10 -36L-12 -22L5 -38L13 -36L1 -22L-1 -5L-10 -16L-21 -27Z','#753022',null);
        line('M-36 29L-28 47L-32 58M-51 9L-35 17L-41 22L-34 33M13 85L16 72L6 76L10 45M41 25L31 40L26 48M-11 55L-8 74L-4 81M7 -62L-4 -46L-8 -38','#401c20');
        for(const side of sides) {
          const turn=1-side*yaw*.19;
          group(0,0,0,.99*side*turn,1,()=>mask(d,s,side));
        }
        path('M-12 7L0 16L17 5L0 29L-17 13Z','#ffedbe',null);
        path('M-6 8L0 12L7 7L0 16Z','#351320',null);
        for(const side of sides) {
          group(side*3,-9,side*(.069*sin(t*1.96+side)+.053*side-.12*high),
            side*(1.09-.12*side*yaw),.99+.12*side,()=>branch(d,s,side));
        }
      });
    });
    burst(d,s,.3,2);
  }

  function burst(d,s,onset,index) {
    const u=(s.action-onset)/(1-onset);
    if(u<=0||u>=1)return;
    d.ctx.save();
    d.ctx.globalAlpha*=Math.min(1,u*19)*(1-u*u);
    const fire=index===1;
    const height=index===2?136:360;
    const x=fire?297:200;
    for(let i=0;i<18;i++) {
      const dir=i%2?1:-1;
      const scale=.57+.39*sin(i*78+3);
      const dx=dir*(u*(fire?83:index===2?110:156)*scale+(index===2?97:31));
      const dy=index===2?-71*scale+u*u*161:-245*scale*u*(1-u)*2;
      if(fire) {
        d.oval(x+dx,height+dy,1.6*scale,9*scale,'#ffd56d','#fa7f11',1,dir*1.8*u);
      } else {
        const r=(.04+.07*scale)*(1-u);
        d.group(x+dx,height+dy,dir*(i+u*5),r,r,()=>leaf(d,i%2));
      }
    }
    d.ctx.restore();
  }

  const forms=[nut,magma,oak];
  IB.dreams.toro=(d,variant,s)=>forms[variant](d,s);
})();
