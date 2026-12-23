// Datos estáticos del render WebGL 2 de los espíritus.
(function(){
  // Sondas del monte, bosque y dehesa. Medias RGB de las ilustraciones
  // valle-*.webp reducidas a 5 × 10. Cielo y cuatro franjas de suelo
  // (filas 0 y 5–8). Una sola textura sin lecturas del canvas en el juego.
  IB.habitatAtlas=new Uint8Array([
    173,151,138,180,169,156,165,182,185,149,194,217,156,183,176,
    185,194,74,192,197,72,196,201,73,197,200,75,193,197,75,
    189,195,73,195,200,73,199,202,73,200,200,75,192,197,73,
    189,193,80,195,199,74,194,200,71,193,196,73,183,190,78,
    157,168,84,176,186,67,180,187,69,177,179,79,140,152,74,
    131,137,63,125,134,69,129,156,94,120,164,128,127,165,118,
    180,193,77,205,211,76,203,210,73,200,207,76,187,199,75,
    187,198,76,206,211,76,207,212,73,207,211,78,186,200,70,
    189,197,77,200,207,73,197,207,70,195,203,74,163,183,76,
    145,166,84,176,192,68,183,195,70,165,184,70,135,160,71,
    161,195,219,113,146,124,109,126,73,82,100,65,88,107,72,
    200,202,75,202,203,71,202,206,70,201,202,73,184,193,76,
    197,201,73,204,205,71,203,207,69,202,204,72,193,200,73,
    192,195,75,204,203,74,202,204,70,198,201,74,188,194,73,
    169,164,74,185,191,69,188,194,71,178,186,72,169,162,70
  ]);

  // Contraste suave en medios tonos y sombras ligeramente frías.
  // La tabla 3D cabe en 12 KiB, se comparte entre especies y acabados.
  IB.gradeTable=()=>{
    const table=new Uint8ClampedArray(16*16*16*3);
    let k=0;
    for(let b=0;b<16;b++) for(let g=0;g<16;g++) for(let r=0;r<16;r++){
      const y=(.213*r+.715*g+.072*b)/15;
      const lift=18*y*(1-y)*(2*y-1);
      table[k++]=17*r+lift+2*y*(1-y);
      table[k++]=17*g+lift;
      table[k++]=17*b+lift+3*(1-y)**3;
    }
    return table;
  };

  // La posición conserva precisión completa. Normales, color, material,
  // dos índices óseos y su mezcla ocupan un byte por componente.
  IB.packSkin=vertices=>{
    const bytes=new Uint8Array(vertices.length/13*24);
    const floats=new Float32Array(bytes.buffer);
    for(let i=0,k=0;i<vertices.length;i+=13,k+=24){
      for(let j=0;j<3;j++){
        floats[k/4+j]=vertices[i+j];
        bytes[k+12+j]=Math.round(127*vertices[i+3+j]);
        bytes[k+16+j]=Math.round(255*vertices[i+6+j]);
      }
      bytes[k+19]=vertices[i+9];
      bytes[k+20]=vertices[i+10];
      bytes[k+21]=vertices[i+11];
      bytes[k+22]=Math.round(255*vertices[i+12]);
    }
    return bytes;
  };

  // La tesela de pincel lleva nueve niveles ASTC 5 × 5 precalculados.
  // WebKit puede no exponer la extensión en todos los dispositivos.
  IB.loadBrush=(gl,texture)=>{
    const ext=gl.getExtension('WEBGL_compressed_texture_astc');
    const target=gl.TEXTURE_2D;
    function bind(){
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(target,texture);
    }
    function fallback(){
      if(gl.isContextLost() || !gl.isTexture(texture)) return;
      bind();
      gl.texImage2D(target,0,gl.RGB,256,256,0,gl.RGB,gl.UNSIGNED_BYTE,IB.daubTexture());
      gl.generateMipmap(target);
    }
    if(!ext) return fallback();
    // Un pigmento neutro permite dibujar sin esperar a la red.
    gl.texImage2D(target,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
    return fetch('img/pincel-5x5.bin').then(response=>{
      if(!response.ok) throw Error('Textura no disponible');
      return response.arrayBuffer();
    }).then(data=>{
      if(data.byteLength!==57936) throw Error('Textura incompleta');
      if(gl.isContextLost() || !gl.isTexture(texture)) return;
      bind();
      for(let size=256,level=0,offset=0;size>=1;size/=2,level++){
        const bytes=16*Math.ceil(size/5)**2;
        gl.compressedTexImage2D(target,level,ext.COMPRESSED_RGBA_ASTC_5x5_KHR,
          size,size,0,new Uint8Array(data,offset,bytes));
        offset+=bytes;
      }
    }).catch(fallback);
  };
})();
