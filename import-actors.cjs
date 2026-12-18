// Converts the four MIT-licensed Avatar Studio GLBs to our compact game rigs.
// Run with the path to a directory of original GLBs. No importer needed at runtime.
const fs=require('node:fs'),dir=__dirname+'/assets/actors/';
const names=['ryan_smart','mei_casual','hannah_casual','andre_casual','james_formal','sophia_formal','aisha_formal','kenji_formal'];
const rigs=names.map((name,c)=>{
 const {g,bin,read}=require('./glb.cjs')(process.argv[2]+'/'+name+'.glb');
 const skin=g.skins[0],inv=read(skin.inverseBindMatrices);
 const joints=skin.joints.map((n,j)=>{
 let b=inv.subarray(j*16,j*16+16);
 return [0,4,8].map(i=>-(b[i]*b[12]+b[i+1]*b[13]+b[i+2]*b[14]))});
 for(let [i,label] of ['head_color','opacity_color','head_normal'].entries()){
 let img=g.images.find(im=>im.name.endsWith(label));if(!img)continue;
 let v=g.bufferViews[img.bufferView];
 fs.writeFileSync(dir+c+'_'+i+'.webp',bin.subarray(v.byteOffset,v.byteOffset+v.byteLength))
 }
 let data=[],indexes=[];
 ['Body','Hair','Skin_tee','Top_tee','Trousers','Shoes'].forEach((key,m)=>{
 let node=g.nodes.find(n=>n.name===key);if(!node)return;
 let p=g.meshes[node.mesh].primitives[0],get=k=>read(p.attributes[k]);
 let pos=get('POSITION'),normal=get('NORMAL'),uv=get('TEXCOORD_0'),bones=get('JOINTS_0'),weights=get('WEIGHTS_0'),base=data.length/17;
 for(let index of read(p.indices))indexes.push(index+base);
 for(let i=0;i<pos.length/3;i++){
 let parts=new Map();
 for(let j=i*4;j<i*4+4;j++){
 let b=bones[j],w=weights[j];if(!w)continue;
 if(b>=14&&b<42&&![16,17,33,34].includes(b))b=13;
 
 
 if(b===5||b===9)b--;
 parts.set(b,(parts.get(b)||0)+w)
 }
 let a=[...parts.entries()].flat();while(a.length<8)a.push(0,0);
 data.push(...pos.subarray(i*3,i*3+3),...normal.subarray(i*3,i*3+3),...uv.subarray(i*2,i*2+2),m,...a)
 }
 });
 console.log(name,data.length/17,indexes.length,skin.joints.length);
 const encode=a=>Buffer.from(a.buffer).toString('base64');
 // Coarser index set for small, distant silhouettes, preserving material boundaries.
 const cells=new Map(),coarse=[],remap=[];
 for(let i=0;i<data.length;i+=17){
 let part=data[i+8],cell=part===0?.016:part===1?.022:.034;
 let key=part+':'+data.slice(i,i+3).map(v=>Math.round(v/cell)).join('/');
 if(!cells.has(key))cells.set(key,i/17);
 remap.push(cells.get(key))
 }
 for(let i=0;i<indexes.length;i+=3){
 let a=remap[indexes[i]],b=remap[indexes[i+1]],d=remap[indexes[i+2]];
 if(a!==b&&a!==d&&b!==d)coarse.push(a,b,d)
 }
 return {joints,coarse:encode(new Uint16Array(coarse)),data:encode(new Float32Array(data)),indices:encode(new Uint16Array(indexes))}
});
fs.writeFileSync(dir+'rigs.json',JSON.stringify(rigs));
