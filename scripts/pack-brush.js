// Regenerar si se cambia daubTexture. Ejecutar con Node 24 y la ruta a
// astcenc de Arm. La compilación normal usa el archivo ya generado.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const IB={};
vm.runInNewContext(fs.readFileSync(path.join(root,'js/illustration.js'),'utf8'),{IB});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'iberis-brush-'));
const input=path.join(dir,'source.tga'),output=path.join(dir,'level.astc');
const levels=[];
try {
  let rgb=IB.daubTexture();
  for(let n=256;n>=1;n/=2){
    // TGA sin compresión, origen superior izquierdo, BGR de 24 bits.
    const tga=Buffer.alloc(18+rgb.length);
    tga[2]=2;
    tga.writeUInt16LE(n,12);
    tga.writeUInt16LE(n,14);
    tga[16]=24;
    tga[17]=32;
    for(let i=0;i<rgb.length;i+=3){
      tga[i+18]=rgb[i+2];
      tga[i+19]=rgb[i+1];
      tga[i+20]=rgb[i];
    }
    fs.writeFileSync(input,tga);
    execFileSync(process.argv[2]||'astcenc',['-cl',input,output,'5x5','-thorough','-silent']);
    const level=fs.readFileSync(output).subarray(16);
    if(level.length!==16*Math.ceil(n/5)**2) throw Error('Nivel ASTC incompleto');
    levels.push(level);
    const half=new Uint8Array(rgb.length/4);
    for(let y=0;y<n-1;y+=2) for(let x=0;x<n;x+=2) for(let c=0;c<3;c++){
      const i=3*(y*n+x)+c;
      half[3*(y*n/4+x/2)+c]=Math.round((rgb[i]+rgb[i+3]+rgb[i+3*n]+rgb[i+3*n+3])/4);
    }
    rgb=half;
  }
  fs.writeFileSync(path.join(root,'img/pincel-5x5.bin'),Buffer.concat(levels));
}finally{
  for(const file of [input,output]) fs.rmSync(file,{force:true});
  fs.rmdirSync(dir);
}
