// Mallas en posición de enlace. X lateral, Y vertical, +Z hacia el hocico.
// Cada vértice conserva dos influencias y su posición original para el pelaje.
(function () {
  const { vec3:v, mat4:m, quat:q } = glMatrix;
  const { cos,sin,PI } = Math;
  const add=(a,b)=>v.add([],a,b), sub=(a,b)=>v.subtract([],a,b);
  const unit=a=>v.normalize([],a);
  const zero=[0,0,0], one=[1,1,1];

  function skeleton() {
    const bones=[];
    const matrices=new Float32Array(48*16);
    function bone(name,parent,pivot) {
      const index=bones.length;
      if (index>=48) throw new RangeError('Demasiados huesos');
      const skin=matrices.subarray(index*16,index*16+16);
      function pose(rotation=q.create(),offset=zero,scale=one) {
        m.fromRotationTranslationScaleOrigin(skin,rotation,offset,scale,pivot);
        if (parent) m.multiply(skin,parent.skin,skin);
      }
      function rotate(pitch=0,yaw=0,roll=0,offset,scale) {
        const r=q.create();
        q.rotateY(r,r,yaw);
        q.rotateX(r,r,pitch);
        q.rotateZ(r,r,roll);
        pose(r,offset,scale);
      }
      // Dirigir la cadena hacia un objetivo sin transformar dos veces
      // el giro heredado de la articulación anterior.
      function aim(restEnd,target) {
        const local=m.invert(m.create(),parent.skin);
        const dir=sub(v.transformMat4([],target,local),pivot);
        const rest=sub(restEnd,pivot);
        const axis=unit(rest);
        pose(q.rotationTo(q.create(),axis,unit(dir)));
        // Extensión axial para cerrar la cadena sin perder el contacto.
        const k=v.length(dir)/v.length(rest)-1;
        const stretch=m.create();
        for(let i=0;i<3;i++) for(let j=0;j<3;j++)
          stretch[i*4+j]+=axis[i]*axis[j]*k;
        m.translate(skin,skin,pivot);
        m.multiply(skin,skin,stretch);
        m.translate(skin,skin,v.negate([],pivot));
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

  IB.animalMesh=()=>{
    const rig=skeleton(), data=[], indices=[];
    let seed=127;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    // Posición, normal, pigmento sRGB, material y pesos de piel.
    function vertex(p,n,col,id,joints) {
      const [a,b=a,w=0]=joints;
      data.push(...p,...n,col[0]/255,col[1]/255,col[2]/255,id,a.index,b.index,w);
    }
    function loft(axis,rows,weights,color,id=0,steps=20,subdiv=3,fur=0,transform) {
      const rings=(rows.length-1)*subdiv;
      const start=data.length/13;
      const points=[], centers=[];
      for(let j=0;j<=rings;j++) {
        const [x,y,z,a,b]=sample(rows,j/subdiv);
        const center=[x,y,z];
        centers.push(transform ? transform(center) : center);
        for(let i=0;i<steps;i++) {
          const angle=2*PI*i/steps;
          const u=Math.max(.02,a)*cos(angle), w=Math.max(.02,b)*sin(angle);
          const p=axis==='z' ? [x+u,y+w,z] : axis==='y' ? [x+u,y,z+w] : [x,y+w,z+u];
          points.push(transform ? transform(p) : p);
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
        if(j<rings) indices.push(start+k,start+next,start+k+steps,start+next,start+next+steps,start+k+steps);
      }
      // Mechones finos que rompen la silueta, adheridos a los mismos huesos.
      if(fur) for(let k=0;k<points.length;k++) {
        if(random()<.31) continue;
        const off=(start+k)*13, p=points[k], n=data.slice(off+3,off+6);
        const len=fur*(.42+.69*random());
        const tangent=unit(v.cross([],n,[.05,1,.28]));
        const tip=add(v.scaleAndAdd([],p,n,len*.55),[random()*1.8-.9,-len,-len*.33]);
        const idx=data.length/13;
        const attrs=data.slice(off+3,off+13);
        for(const pt of [v.scaleAndAdd([],p,tangent,-1.15),v.scaleAndAdd([],p,tangent,1.15),tip])
          data.push(...pt,...attrs);
        indices.push(idx,idx+1,idx+2);
      }
    }
    function oval(bone,p,r,color,id=0,rotation=[0,0,0],segments=16,fur=0) {
      const rot=q.fromEuler(q.create(),...rotation);
      const n=Math.max(6,segments/2), rows=[];
      for(let j=0;j<=n;j++){
        const a=PI*(j/n-.5);
        rows.push([0,0,r[2]*sin(a),r[0]*cos(a),r[1]*cos(a)]);
      }
      loft('z',rows,bone,color,id,segments,1,fur,x=>add(p,v.transformQuat([],x,rot)));
    }
    function finish(animate) {
      return {...rig,vertices:new Float32Array(data),indices:new Uint32Array(indices),animate};
    }
    return {...rig,loft,oval,finish};
  };
})();
