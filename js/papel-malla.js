// Las coordenadas de enlace se miden sobre la lámina. La cámara mira
// hacia -Z. Los dos lados comparten el contorno, no dos planos paralelos.
(function(){
  const {mat4}=glMatrix;
  const {min,max}=Math;

  // Perímetros del dibujo sin el resto de la lámina ni la sombra impresa.
  // El último dato es la altura del suelo en cada viñeta.
  const cells={
    lince:[[15,9,408,389,382],[11,416,395,355,757],[16,789,375,444,1210]],
    buho:[[432,15,365,383,383],[410,413,407,358,755],[416,783,332,449,1209]],
    toro:[[834,16,402,384,383],[780,418,472,362,758],[752,788,491,446,1210]]
  };
  function inside(name,i,x,y) {
    if(name==='lince') {
      if(i===0) return y<370;
      if(i===1) return y<742 || (x<110 || x>253 && x<313) && y<761;
      return y<1205;
    }
    if(name==='buho') {
      if(i===0) return y<374;
      if(i===1) return y<751 && (y<560 || x<795-(y-560)*.3);
      return y<1201 || (x>481 && x<546 || x>557 && x<625) && y<1221;
    }
    if(i===0) return y<375 || x>913 && x<1121 && y<387;
    if(i===1) return (y>596 || x>849) && (y<733 || x<907 || x>1062 || x>936 && x<995 && y<743);
    return y<1205 || x<953 && y<1211;
  }

  // Distancia interior para modelar el grosor. La cobertura de tinta
  // permanece a resolución completa incluso en las hebras de una pluma.
  function relief(data,w,h,x0,y0,name,i) {
    const dist=new Float32Array(w*h), coverage=new Uint8Array(w*h);
    for(let k=0;k<dist.length;k++){
      const x=x0+k%w,y=y0+Math.floor(k/w);
      if(!inside(name,i,x,y)) continue;
      const r=data[4*k],g=data[4*k+1],b=data[4*k+2];
      if(y>=cells[name][i][4]-14 && r>=163 && g>=131 && b>=114 && g-b<34 && r-g<54) continue;
      const contrast=max(252-r,244-g,231-b);
      const lightHair=name==='lince' && (i===2 || i===0 && x>194 && x<351 && y<185);
      if(name==='buho' && i===0 && (x-637)**2+(y-161)**2<53**2) {
        coverage[k]=255;
        dist[k]=1024;
      } else if(contrast>(lightHair?7:15)) {
        coverage[k]=min(255,lightHair?(contrast-7)*12:(contrast-15)*6);
        dist[k]=contrast>(lightHair?14:31)?1024:0;
      }
    }
    // Cerrar únicamente huecos del color del papel dentro del pigmento.
    const queue=new Int32Array(w*h);
    for(let origin=0;origin<dist.length;origin++){
      if(dist[origin]!==0) continue;
      let end=1;
      queue[0]=origin;
      dist[origin]=-1;
      for(let j=0;j<end;j++){
        const p=queue[j];
        for(let n=0;n<4;n++){
          const k=p+(n===0?-w:n===1?w:n===2?-1:1);
          if(dist[k]===0) { dist[k]=-1; queue[end++]=k; }
        }
      }
      if(end<175) for(let j=0;j<end;j++){
        const p=queue[j];
        dist[p]=1024;
        coverage[p]=255;
      }
    }
    for(let k=0;k<dist.length;k++) if(dist[k]<0) dist[k]=0;
    for(let k=w+1;k<dist.length-w-1;k++){
      if(dist[k]) dist[k]=min(dist[k],1+min(dist[k-w],dist[k-1]),Math.SQRT2+min(dist[k-w-1],dist[k-w+1]));
    }
    for(let k=dist.length-w-2;k>w;k--){
      if(dist[k]) dist[k]=min(dist[k],1+min(dist[k+w],dist[k+1]),Math.SQRT2+min(dist[k+w+1],dist[k+w-1]));
    }
    // En el interior la crema del pelaje puede coincidir con el fondo.
    // Solo el contorno necesita cobertura parcial para el antialiasing.
    for(let k=0;k<dist.length;k++) if(dist[k]>1) coverage[k]=255;
    return {coverage,dist};
  }

  function skeleton(rig) {
    const matrices=new Float32Array(rig.bones.length*16);
    const ids={},bones=rig.bones.map(([key,x,y,z,parent],i)=>{
      if(i>=32 || parent && ids[parent]===undefined) throw new RangeError('Hueso '+key);
      ids[key]=i;
      return {key,pivot:[x,y,z],parent:ids[parent],matrix:matrices.subarray(i*16,i*16+16)};
    });
    function update(rotations) {
      for(const {key,pivot,parent,matrix:m} of bones){
        const [rx=0,ry=0,rz=0,x=0,y=0,z=0]=rotations[key]||[];
        mat4.fromTranslation(m,[pivot[0]+x,pivot[1]+y,pivot[2]+z]);
        mat4.rotateZ(m,m,rz);
        mat4.rotateY(m,m,ry);
        mat4.rotateX(m,m,rx);
        mat4.translate(m,m,[-pivot[0],-pivot[1],-pivot[2]]);
        if(parent!==undefined) mat4.multiply(m,bones[parent].matrix,m);
      }
      return matrices;
    }
    return {ids,update};
  }

  function build(name,i,pixels) {
    const rig=IB.papelRigs[name][i],skeletonData=skeleton(rig);
    const [x0,y0,w,h]=cells[name][i];
    const {dist,coverage}=relief(pixels,w,h,x0,y0,name,i);
    const step=3,columns=Math.ceil(w/step)+1;
    const verts=[],triangles=[],anchors=new Map();
    function point(u,v){
      const id=v*columns+u;
      if(anchors.has(id)) return anchors.get(id);
      const x=min(w-1,u*step),y=min(h-1,v*step);
      const {weights,z=0,depth=1}=rig.skin(x+x0,y+y0);
      const entries=Object.entries(weights).filter(pair=>pair[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
      const sum=entries.reduce((a,b)=>a+b[1],0), joints=[0,0,0,0], blend=[0,0,0,0];
      entries.forEach(([key,v],i)=>{
        joints[i]=skeletonData.ids[key];
        blend[i]=v/sum;
      });
      const d=dist[x+y*w];
      // Hombros redondos, extremos finos y una cresta suave en el eje.
      const r=depth*76*Math.tanh(d*.014);
      const base=verts.length/11;
      for(const sign of [1,-1]) verts.push(x+x0,y+y0,z+r*sign,...joints,...blend);
      anchors.set(id,base);
      return base;
    }
    for(let y=0;y<h-1;y+=step) for(let x=0;x<w-1;x+=step) {
      let ink=false;
      for(let v=y;v<=min(y+step,h-1) && !ink;v++) for(let u=x;u<=min(x+step,w-1);u++){
        if(coverage[v*w+u]) {ink=true;break;}
      }
      if(!ink) continue;
      const u=x/step,v=y/step;
      const a=point(u,v),b=point(u+1,v),c=point(u,v+1),d=point(u+1,v+1);
      triangles.push(a,b,c,c,b,d,a+1,c+1,b+1,c+1,d+1,b+1);
    }
    return {coverage,vertices:new Float32Array(verts),indices:new Uint16Array(triangles),
      pose(s){
        const rotations=rig.pose(s);
        s.adjust?.(rotations);
        return skeletonData.update(rotations);
      }};
  }
  IB.papelMesh={cells,build,skeleton};
})();
