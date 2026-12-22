// Témpera. Cada canal contiene una capa de pincel, de la carga ancha a la
// cerda suelta. Generamos la misma tesela una sola vez en ambos motores.
(function(){
  IB.painted=typeof location==='undefined'||new URLSearchParams(location.search).get('style')!=='classic';
  IB.paintMode=s=>IB.painted?(s.owl?2:s.bull?3:1):0;
  let paper;
  IB.daubTexture=()=>{
    if(paper) return paper;
    paper=new Uint8Array(256*256*3);
    paper.fill(128);
    let seed=9761;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    // Un pincel de carga partida deja rayas paralelas y dos filos distintos.
    function stroke(channel,width,height,lean) {
      const x=256*random(), y=256*random(), w=width*(.58+.81*random());
      const h=height*(.45+.84*random()), tilt=(random()-.5)*lean;
      const bend=(random()-.5)*w*1.12, value=20+219*random();
      const cut=(random()-.5)*.51;
      const teeth=Array.from({length:16},()=>random());
      for(let j=Math.floor(y-h*1.25);j<y+h*1.25;j++) {
        const t=(j-y)/h;
        const center=x+tilt*h*t+bend*t*t;
        for(let i=Math.ceil(center-w);i<center+w;i++) {
          const u=(i-center)/w;
          const tooth=teeth[Math.min(15,Math.floor((u+1)*8))];
          const end=Math.abs(t+u*cut)+.16*tooth;
          const edge=1-end*end-u*u*(1.12-.63*t);
          if(edge<=0) continue;
          const k=3*((j&255)*256+(i&255))+channel;
          const density=Math.min(1,edge*5)*(.96-.22*tooth);
          paper[k]+=(value+19*(tooth-.5)-paper[k])*density;
        }
      }
    }
    for(const [ch,count,w,h,lean] of [[0,364,11,21,1.08],[1,1560,4.2,14,.62],[2,3170,1.55,9,.56]]) {
      for(let i=0;i<count;i++) stroke(ch,w,h,lean);
    }
    return paper;
  };

  // Prolongar el filo de mechones y plumas con pinceladas triangulares.
  // El trazo se ancla bajo la piel y comparte el par de huesos de su raíz.
  // Se dibuja aparte, sin engrosar su punta con el contorno de la malla.
  IB.brushTips=mesh=>{
    const v=mesh.vertices;
    const tips=[];
    let seed=5013;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    for(const {start,rings,steps} of mesh.locks.concat(mesh.plumes)) {
      const row=steps*13;
      const feather=v[13*start+9]===9;
      for(let j=2;j<rings;j++) for(let i=0;i<steps;i++) {
        if(random()>(feather?.21:.128)) continue;
        const k=(start+j*steps+i)*13;
        const next=(start+j*steps+(i+1)%steps)*13;
        const growth=[],width=[];
        for(let axis=0;axis<3;axis++) {
          const at=k+axis;
          growth.push(v[at+row]-v[at-row]);
          width.push(v[next+axis]-v[at]);
        }
        const length=Math.hypot(...growth),span=Math.hypot(...width);
        if(length<3 || span<.7) continue;
        const h=Math.min(length*1.17,feather?16:13)*(.67+.64*random());
        const w=Math.min(span,4.2)*(.51+.49*random());
        const rake=random()*1.5-.5, lift=(feather?2.9:4.7)*(.66+random());
        const tint=(.86+.25*random());
        function point(t,x,y,gain) {
          for(let a=0;a<3;a++) {
            tips.push(v[k+a]+t*h*growth[a]/length+x*w*width[a]/span+y*v[k+3+a]);
          }
          tips.push(v[k+3],v[k+4],v[k+5],v[k+6]*gain,v[k+7]*gain,v[k+8]*gain,
            9,v[k+10],v[k+11],v[k+12]);
        }
        point(-.15,-.67,-1,tint);
        point(.08,.81,.45,tint);
        point(1,rake,lift,tint*1.13);
      }
    }
    const vertices=new Float32Array(v.length+tips.length);
    vertices.set(v);
    vertices.set(tips,v.length);
    return {vertices,start:v.length/13,count:tips.length/13};
  };
})();

IB.gouacheShader=`
  // Motivos en el propio manto, con el mismo trazo de la frente del lince.
  // Los centros de hombros y patas se desplazan durante el crecimiento.
  vec3 markings(vec3 p,vec3 coat,float kind,vec3 grain) {
    float age=focus.z;
    float x=abs(p.x);
    vec3 hue=coat;
    if(illustration==1.) {
      float y=p.y-170.-20.*age;
      if(x>53. && y>55. && y<146. && p.z>7. && kind<4.) {
        vec2 q=vec2(x-75.+.16*(y-102.),y-100.)+grain.xy*1.7;
        float primary=sprout(q,vec2(3,-21),vec2(-10,22),4.9,1.7);
        float small=sprout(q,vec2(5,-16),vec2(11,14),3.7,-1.7);
        float spot=sprout(q,vec2(7,-20),vec2(21,-2),3.23,.5);
        float front=smoothstep(7.,20.,p.z);
        hue=mix(hue,vec3(.199,.122,.114),max(primary,max(small,spot))*front*.89);
      }
      if(kind==1. || kind==3.) {
        float pale=smoothstep(.35,1.,coat.r);
        float inner=1.-smoothstep(8.,39.,x+.05*(p.y-95.)+grain.x*8.);
        float bib=smoothstep(1.,23.,p.z)*smoothstep(94.,184.,p.y);
        hue=mix(hue,vec3(1.,.844,.621),pale*inner*bib*.91);
      }
    } else if(illustration==2.) {
      if(kind==9.) {
        float light=smoothstep(.37,.84,hue.r);
        float ice=smoothstep(.02,.23,hue.b-hue.r);
        hue=mix(hue,vec3(.2,.48,.64),ice*.48);
        hue=mix(hue,vec3(1.,.88,.659),light*.48);
      }
    } else {
      if(kind==2. || kind==9.) {
        float copper=smoothstep(.03,.24,hue.r-hue.b);
        hue=mix(hue,vec3(.627,.282,.122),copper*.59);
      }
    }
    return hue;
  }

  // Coordenadas de pigmento antes de articular la malla. Los trazos rotan
  // alrededor de la cabeza y se ciñen al eje de cada mechón.
  vec3 tempera(vec3 N,vec3 L,vec3 V,vec3 coat,float lit,float clear) {
    vec3 p=rest;
    bool hair=material==2.;
    bool head=material>=11.;
    bool bone=material==5. || material==7.;
    float mask=head?smoothstep(.21,.89,color.z):0.;
    float sweep=clamp(p.x*.024,-1.,1.)*(.23+.25*sin(p.y*.025));
    float flank=smoothstep(.35,.84,abs(furNormal.x));
    vec2 face=vec2(p.x+sweep*p.y*.27+.18*p.z,p.y+.33*p.z);
    vec2 side=vec2(p.z-.47*p.y,p.y-.58*p.x);
    vec2 comb=furNormal.xy*vec2(52.,78.)+p.xy*.34;
    vec2 front=hair?comb:face;
    vec3 wide=texture(daubs,front/183.).rgb;
    vec3 wrap=texture(daubs,side/183.).rgb;
    vec3 daub=mix(wide,wrap,hair?.14:flank)-vec3(.5);
    float stroke=dot(daub,vec3(.69,.73,.32))+.16*paint.g;
    // Agrupar las superficies en sombra, medio tono, luz y toques de sol.
    float up=.5+.5*N.y;
    float facing=clamp(dot(N,V),0.,1.);
    float incidence=dot(N,L);
    float tilt=mix(incidence,.51+.32*color.y-.24*color.x,mask*.89);
    float rough=stroke*(hair?.41:.29);
    float value=.78*tilt+.67*(lit-.58)+.125*(up-.5)+rough;
    float light=smoothstep(.197,.278,value);
    float wash=smoothstep(-.375,.009,value);
    float shine=smoothstep(.714,.801,value);
    vec3 base=markings(p,coat,material,daub);
    float lum=dot(base,vec3(.27,.63,.1));
    float blue=smoothstep(-.04,.22,base.b-base.r);
    bool owl=illustration==2.;
    vec3 ochre=vec3(.99,.74,.34);
    vec3 sky=vec3(.48,.72,.83);
    vec3 hue=mix(vec3(lum),base,1.226);
    vec3 under=hue*vec3(.501,.439,.548)+vec3(.034,.026,.057);
    vec3 shadow=owl?hue*vec3(.564,.614,.704)+vec3(.024,.055,.092):under;
    vec3 halfTone=hue*vec3(.79,.653,.57)+vec3(.065,.033,.055);
    vec3 middle=owl?hue*vec3(.907,.892,.932)+vec3(.041,.045,.045):halfTone;
    vec3 bright=hue*vec3(1.038,.97,.898)+vec3(.033,.022,.008);
    vec3 yellow=mix(vec3(1.,.844,.535),vec3(.78,.93,.91),blue);
    vec3 rgb=mix(mix(shadow,middle,wash),bright,light);
    rgb=mix(rgb,yellow,shine*(.052+.27*lum));
    vec3 cool=vec3(.17,.295,.418)*smoothstep(.39,.92,up);
    rgb+=cool*(1.-light)*.33;
    // Los ojos conservan su esmalte y su contorno incluso a contraluz.
    rgb=mix(rgb,base*(.87+.13*light),mask*.79);
    float paper=(1.-.86*mask)*(bone?.29:1.);
    rgb+=(rgb+vec3(.21))*stroke*.165*paper;
    float dry=smoothstep(.32,.44,daub.y+.34*daub.z+.16*paint.b);
    rgb=mix(rgb,yellow,dry*(.106+.1*light)*paper);
    float edge=1.-facing;
    float outlineInk=smoothstep(.7,.91,edge+.14*daub.y);
    rgb*=1.-outlineInk*(.26-.17*light);
    float rim=smoothstep(.48,.685,edge+.18*daub.y)*smoothstep(-.05,.42,incidence)*clear;
    float glint=smoothstep(.865,.955,incidence+.092*daub.r)*lit;
    vec3 reflected=mix(ochre,sky,blue);
    rgb+=reflected*glint*(bone?.22:.063);
    float band=smoothstep(.551,.734,value-.37*facing+.23*stroke);
    vec3 sunstroke=mix(vec3(1.07,.75,.34),vec3(1.08,.985,.79),smoothstep(.36,.86,lum));
    rgb=mix(rgb,sunstroke,(.086+.481*lum)*band*paper);
    rgb=mix(rgb,sunstroke,rim*.79);
    float reflectedSky=smoothstep(.43,.64,edge+.28*daub.x)*(1.-light)*smoothstep(.28,.65,up);
    rgb=mix(rgb,sky,.31*reflectedSky*paper);
    // El pigmento marfil de la gorguera recoge la luz de la pradera.
    float ivory=(1.-mask)*smoothstep(.59,.86,lum)*smoothstep(.35,.68,base.b);
    float shade=smoothstep(-.4,.51,value+.22*daub.g);
    vec3 linen=mix(vec3(.51,.477,.514),vec3(1.,.876,.678),shade);
    vec3 tuft=mix(linen,vec3(1.,.968,.854),smoothstep(.35,.69,value));
    rgb=mix(rgb,tuft,ivory*.53);
    float cut=smoothstep(.66,.82,edge+daub.g*.21);
    rgb=mix(rgb,mix(vec3(.325,.157,.133),vec3(.106,.182,.238),blue),cut*paper*.21*(1.-rim));
    // Las hojas dejan pequeñas islas de luz que atraviesan el dibujo.
    float fleck=smoothstep(.81,.928,clear-.119*daub.x+.088*daub.g);
    vec3 pollen=mix(vec3(1.05,.829,.466),vec3(.963,.967,.738),blue);
    rgb=mix(rgb,pollen,fleck*paper*light*.09*lit);
    vec3 key=vec3(1.,.81,.445);
    float top=smoothstep(.7,.82,up+.174*daub.g);
    float honey=smoothstep(.19,.62,incidence)*top;
    rgb+=key*(.087+.04*lum)*honey*clear*(1.-.84*mask);
    float height=max(0.,world.y+clearance);
    float ground=1.-smoothstep(1.,39.,height);
    rgb+=bounce*(1.-up)*(.56-.23*ground)*exp(-height*.005);
    rgb*=1.-.36*ground;
    rgb*=mix(vec3(.78,.838,.915),vec3(1.),clear);
    vec3 lamp=glowAt(world,N)*(vec3(.5)+base*.84);
    return rgb*tint+lamp;
  }
`;
