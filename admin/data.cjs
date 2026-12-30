'use strict';
const {createHash}=require('node:crypto');
const {level}=require('../atlas');
const {open}=require('../kp');
const prefix='fighters/v1/';
const characterId=(id,i)=>i===0?id:createHash('sha256').update('character/v1/'+id+'/'+i).digest('hex');
const numeric=n=>{
 if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid counter');
 return n;
};
function summarize(c,i,save,name,now){
 // Match the game migration and validation rules without persisting a conversion.
 const a=open(save??{np:0,revision:0},{name,c},now);
 const day=Math.floor(now/86400000);
 return {slot:i+1,c,level:level(a.lifetime),test:!!a.test,
  wallet:numeric(a.wallet),play:numeric(a.play),paid:numeric(a.paid),spent:numeric(a.spent),
  legacy:numeric(a.M),gift:numeric(a.gift),held:numeric(a.held??0),
  today:a.day?.n===day?numeric(a.day.play):0,
  week:a.week?.n===Math.floor((day+3)/7)?numeric(a.week.play):0,
  kills:numeric(a.combat?.kills??0),assists:numeric(a.combat?.assists??0),
  hunts:numeric(a.combat?.hunts??0),items:a.owned.length,
  review:!!(a.review||a.blocked)};
}
async function profile(path,read,now){
 const id=path.slice(prefix.length,-5);
 if(!/^[0-9a-f]{64}$/.test(id))throw Error('Unexpected key');
 const p=await read(path);
 if(!p||typeof p.name!=='string'||!p.name||p.name.length>64)throw Error('Missing account');
 const slots=Object.hasOwn(p,'slots')?p.slots:[p.c,null,null];
 if(!Array.isArray(slots)||slots.length!==3||slots.some(c=>c!==null&&(!Number.isInteger(c)||c<0||c>3)))throw Error('Invalid slots');
 const chars=[];
 for(const [i,c] of slots.entries()){
  if(c===null)continue;
  const file=characterId(id,i)+'.json';
  const save=await read('progress/ka3/'+file)??await read('progress/v1/'+file);
  chars.push(summarize(c,i,save,p.name,now));
 }
 return {name:p.name,test:/^KAcheck[0-9a-f]{6}$/.test(p.name)||!!p.test||chars.some(r=>r.test),chars};
}
async function page({list,read},cursor,now){
 const items=await list({prefix,cursor,access:'private',limit:40});
 if(items.hasMore&&(!items.cursor||items.cursor===cursor))throw Error('Invalid cursor');
 const rows=[];
 for(let i=0;i<items.blobs.length;i+=10){
  const batch=items.blobs.slice(i,i+10);
  rows.push(...await Promise.all(batch.map(b=>profile(b.pathname,read,now))));
 }
 return {rows,cursor:items.hasMore?items.cursor:null};
}
module.exports={page,characterId};
