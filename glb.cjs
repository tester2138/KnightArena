const fs=require('fs');
module.exports=f=>{
const b=fs.readFileSync(f),n=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(28+n);
function read(i){
 let a=g.accessors[i],v=g.bufferViews[a.bufferView],t={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType],l={SCALAR:1,VEC3:3,VEC2:2,VEC4:4,MAT4:16}[a.type];
 return new t(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*l)}
return {g,bin,read}}
