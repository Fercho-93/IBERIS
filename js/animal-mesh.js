// Mallas en posición de enlace. X lateral, Y vertical, +Z hacia el hocico.
// Cada vértice conserva dos influencias y su posición original para el pelaje.
(function () {
  const { vec3:v, mat4:m, quat:q } = glMatrix;
  const { cos,sin,PI,abs,exp } = Math;
  const add=(a,b)=>v.add([],a,b), sub=(a,b)=>v.subtract([],a,b);
  const unit=a=>v.normalize([],a);
  const zero=[0,0,0], one=[1,1,1];

  function skeleton() {
    const bones=[];
    const matrices=new Float32Array(48*16);
    // Los huesos se resuelven en serie. Reutilizar los temporales de
    // rotación y estiramiento en lugar de reservarlos en cada pose.
    const r=q.create(),identity=q.create(),stretch=m.create();
    const start=[],dir=[],rest=[],axis=[],dest=[],negative=[];
    function bone(name,parent,pivot) {
      const index=bones.length;
      if (index>=48) throw new RangeError('Demasiados huesos');
      const skin=matrices.subarray(index*16,index*16+16);
      function pose(rotation=identity,offset=zero,scale=one) {
        m.fromRotationTranslationScaleOrigin(skin,rotation,offset,scale,pivot);
        if (parent) m.multiply(skin,parent.skin,skin);
      }
      function rotate(pitch=0,yaw=0,roll=0,offset,scale) {
        q.rotateY(r,identity,yaw);
        q.rotateX(r,r,pitch);
        q.rotateZ(r,r,roll);
        pose(r,offset,scale);
      }
      // Segmentos resueltos en espacio global. Solo se estira su eje longitudinal.
      function aim(restEnd,target) {
        v.transformMat4(start,pivot,parent.skin);
        v.subtract(dir,target,start);
        v.subtract(rest,restEnd,pivot);
        v.normalize(axis,rest);
        // rotationTo redondea a la identidad los ángulos pequeños. Conservar
        // también esas correcciones mientras el animal mantiene el apoyo.
        v.normalize(dest,dir);
        const dot=v.dot(axis,dest);
        if(dot<-.999999) q.rotationTo(r,axis,dest);
        else {
          v.cross(r,axis,dest);
          r[3]=1+dot;
          q.normalize(r,r);
        }
        m.fromRotationTranslation(skin,r,start);
        const k=v.length(dir)/v.length(rest)-1;
        m.identity(stretch);
        for(let i=0;i<3;i++) for(let j=0;j<3;j++)
          stretch[i*4+j]+=axis[i]*axis[j]*k;
        m.multiply(skin,skin,stretch);
        m.translate(skin,skin,v.negate(negative,pivot));
      }
      const b={name,index,parent,pivot,skin,pose,rotate,aim,
        at:(p=pivot)=>v.transformMat4([],p,skin)};
      bones.push(b);
      pose();
      return b;
    }
    return {bones,bone,matrices};
  }

  // Interpolación cúbica de los perfiles anatómicos.
  function sample(rows,t) {
    const last=rows.length-1, i=Math.min(last-1,Math.floor(t)), f=t-i;
    const a=rows[Math.max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[Math.min(last,i+2)];
    return b.map((x,k)=>x+.5*f*((c[k]-a[k])+f*((2*a[k]-5*x+4*c[k]-d[k])+
      f*(3*(x-c[k])+d[k]-a[k]))));
  }

  const mix=(a,b,t)=> a+(b-a)*t;
  const blend=(a,b,t)=>a.map((c,i)=>mix(c,b[i],IB.clamp(t,0,1)));
  const smooth=(x,a,b)=>{
    const u=IB.clamp((x-a)/(b-a),0,1);
    return u*u*(3-2*u);
  };
  const mound=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2));

  IB.animalMesh=()=>{
    const rig=skeleton(), data=[], indices=[], coarse=[], locks=[], plumes=[];
    // Posición, normal, pigmento sRGB, material y pesos de piel.
    function vertex(p,n,col,id,joints) {
      const [a,b=a,w=0]=joints;
      data.push(...p,...n,col[0]/255,col[1]/255,col[2]/255,id,a.index,b.index,w);
    }
    function loft(axis,rows,weights,color,id=0,steps=20,subdiv=3,transform) {
      const rings=(rows.length-1)*subdiv;
      const start=data.length/13;
      const points=[], centers=[];
      for(let j=0;j<=rings;j++) {
        const [x,y,z,a,b]=sample(rows,j/subdiv);
        const center=[x,y,z];
        centers.push(transform ? transform(center,j/subdiv) : center);
        for(let i=0;i<steps;i++) {
          const angle=2*PI*i/steps;
          const u=Math.max(.02,a)*cos(angle), w=Math.max(.02,b)*sin(angle);
          const p=axis==='z' ? [x+u,y+w,z] : axis==='y' ? [x+u,y,z+w] : [x,y+w,z+u];
          points.push(transform ? transform(p,j/subdiv) : p);
        }
      }
      for(let j=0;j<=rings;j++) for(let i=0;i<steps;i++) {
        const k=j*steps+i, p=points[k], row=j*steps;
        const next=row+(i+1)%steps, prev=row+(i+steps-1)%steps;
        const du=sub(points[next],points[prev]);
        const dv=sub(points[Math.min(rings,j+1)*steps+i],points[Math.max(0,j-1)*steps+i]);
        const n=unit(v.cross([],du,dv));
        if(v.dot(n,sub(p,centers[j]))<0) v.negate(n,n);
        const col=typeof color==='function' ? color(p,j/rings,i/steps) : color;
        const joints=typeof weights==='function' ? weights(j/subdiv,p) : [weights];
        vertex(p,n,col,id,joints);
      }
      // Dos niveles de detalle sobre los mismos vértices y pesos. El segundo
      // conserva los extremos y el cierre de cada anillo, incluso en las
      // piezas con un número impar de segmentos.
      function join(list,around,along) {
        for(let j=0;j<rings;j+=along) {
          const a=start+j*steps,b=start+Math.min(j+along,rings)*steps;
          for(let i=0;i<steps;i+=around) {
            const next=i+around<steps?i+around:0;
            list.push(a+i,a+next,b+i,a+next,b+next,b+i);
          }
        }
      }
      join(indices,1,1);
      // En el pelo largo el segundo nivel mantiene raíz, cresta y punta.
      const lock=id===2;
      if(lock) locks.push({start,rings,steps});
      if(id===9) plumes.push({start,rings,steps});
      join(coarse,steps>=16||lock?2:1,subdiv>=3||lock?2:1);
    }
    // Dos pasadas de Catmull-Clark. Las caras de la primera pasada
    // reutilizan las posiciones finales cuando baja el nivel de detalle.
    // La cuarta coordenada interpola el recorrido de cada cadena de huesos.
    function subdivision(points,faces,weights,color,id,detail) {
      function refine(points,faces) {
        const size=points.length;
        const out=points.map(()=>[0,0,0,0]), count=new Uint8Array(size);
        const edges=new Map(), quads=[];
        for(const face of faces) {
          const center=[0,0,0,0], middle=out.push(center)-1;
          const n=face.length;
          for(const a of face) for(let k=0;k<4;k++) center[k]+=points[a][k]/n;
          const ring=face.map((a,i)=>{
            const b=face[(i+1)%n], key=Math.min(a,b)*size+Math.max(a,b);
            let e=edges.get(key);
            if(e===undefined) {
              e=out.push([0,0,0,0])-1;
              edges.set(key,e);
            }
            count[a]++;
            for(let k=0;k<4;k++) {
              out[e][k]+=.25*(points[a][k]+center[k]);
              out[a][k]+=center[k]+points[a][k]+points[b][k];
            }
            return e;
          });
          face.forEach((a,i)=>quads.push([a,ring[i],middle,ring[(i+n-1)%n]]));
        }
        for(let i=0;i<size;i++) {
          const n=count[i];
          for(let k=0;k<4;k++) out[i][k]=out[i][k]/(n*n)+points[i][k]*(1-3/n);
        }
        return [out,quads];
      }
      const low=refine(points,faces);
      const [surface,quads]=refine(...low);
      const start=data.length/13, normals=surface.map(()=>[0,0,0]);
      if(detail) surface.forEach(detail);
      for(const face of quads) {
        const [a,b,c,d]=face;
        const n=v.cross([],sub(surface[c],surface[a]),sub(surface[d],surface[b]));
        for(const i of face) v.add(normals[i],normals[i],n);
      }
      surface.forEach((p,i)=>vertex(p.slice(0,3),unit(normals[i]),color(p),id,weights(p)));
      function join(list,faces) {
        for(const [a,b,c,d] of faces) list.push(start+a,start+b,start+c,start+a,start+c,start+d);
      }
      join(indices,quads);
      join(coarse,low[1]);
    }
    // Anillos perpendiculares a la curva para cuernos, colas y plumas.
    // La guía fija el lado ancho y evita que las secciones giren entre sí.
    function tube(rows,guide,weights,color,id=0,steps=16,subdiv=4) {
      let ring=-1, center, across, normal;
      loft('z',rows.map((row,i)=>[0,0,i,row[3],row[4]]),weights,color,id,steps,subdiv,([x,y],t)=>{
        if(t!==ring) {
          ring=t;
          center=sample(rows,t).slice(0,3);
          const before=sample(rows,Math.max(0,t-.005));
          const after=sample(rows,Math.min(rows.length-1,t+.005));
          const tangent=unit(sub(after,before));
          across=unit(v.cross([],guide,tangent));
          normal=unit(v.cross([],tangent,across));
        }
        const offset=v.scaleAndAdd([],center,across,x);
        return v.scaleAndAdd(offset,offset,normal,y);
      });
    }
    function oval(bone,p,r,color,id=0,rotation=[0,0,0],segments=16) {
      const rot=q.fromEuler(q.create(),...rotation);
      const n=Math.max(6,segments/2), rows=[];
      for(let j=0;j<=n;j++){
        const a=PI*(j/n-.5);
        rows.push([0,0,r[2]*sin(a),r[0]*cos(a),r[1]*cos(a)]);
      }
      loft('z',rows,bone,color,id,segments,1,x=>add(p,v.transformQuat([],x,rot)));
    }
    // Una sola superficie para el cráneo, los párpados, el hocico y el mentón.
    // Sus coordenadas locales permanecen adheridas a la piel al mover el cuello.
    function portrait(bone,origin,radius,id,profile,sculpt,shape) {
      const rows=profile.map(([y,w,d,z=0])=>[0,y,z,w,d]);
      const uvw=p=>p.map((c,i)=>(c-origin[i])/radius[i]*255);
      loft('y',rows,bone,uvw,id,112,5,p=>{
        const [x,y,z]=p;
        const front=smooth(z,0,.6);
        const relief=front*sculpt(abs(x),y);
        const result=shape ? shape(x,y,z+relief) : [x,y,z+relief];
        return result.map((u,i)=>origin[i]+u*radius[i]);
      });
    }
    function finish(animate) {
      const vertices=new Float32Array(data);
      const Format=vertices.length/13<=65535?Uint16Array:Uint32Array;
      // Coordenadas de peinado. El coseno dobla la textura por los
      // dos filos del mechón para evitar una costura. Dos bytes por
      // vértice, sólo en modelos que tengan pelo largo.
      const comb=locks.length ? new Uint8Array(vertices.length/13*2) : null;
      for(const {start,rings,steps} of locks) {
        for(let j=0;j<=rings;j++) for(let i=0;i<steps;i++) {
          const k=2*(start+j*steps+i);
          comb[k]=Math.round(127.5*(1+cos(2*PI*i/steps)));
          comb[k+1]=Math.round(255*j/rings);
        }
      }
      return {...rig,vertices,comb,locks,plumes,indices:new Format(indices),coarse:new Format(coarse),animate};
    }
    return {...rig,loft,subdivision,oval,tube,portrait,finish,mix,blend,smooth,mound};
  };
})();
