// One signed, conditional write settles both sides of every sale, including offline sellers.
const {randomUUID}=require('node:crypto');
const realmId='f'.repeat(64),week=604800000,epoch=Date.UTC(2026,0,5);
const order=(a,b)=>b.points-a.points||a.name.localeCompare(b.name);
function calendar(now){
 const n=Math.floor((now-epoch)/week),season=Math.floor(n/4);
 return {week:n,season,end:epoch+(season+1)*4*week,monday:epoch+(n+1)*week}
}
function member(d,user){
 return d.people[user.id]??={name:user.name,c:user.c,gold:0,ore:[2,1,0],levels:[0,0,0,0,0,0],fame:0,points:1000,games:0,wins:0,clan:0}
}
function standings(d){
 return d.clans.filter(c=>c.points).sort(order)
}
function league(d){
 return Object.values(d.people).filter(p=>p.games).sort(order)
}
function rollover(d,now){
 const t=calendar(now);
 if(d.week===t.week)return false;
 const first=standings(d)[0];
 d.king=d.week===t.week-1&&first?{...first}:null;
 for(const c of d.clans)c.points=0;
 if(d.season!==t.season){
  d.legend=league(d)[0]?.name||null;
  for(const p of Object.values(d.people))Object.assign(p,{points:1000,games:0,wins:0})
 }
 Object.assign(d,t);return true
}
function action(d,u,b){
 const p=member(d,u),clan=d.clans.find(c=>c.id===p.clan);
 const members=id=>Object.values(d.people).filter(q=>q.clan===id);
 const ore=b.ore,valid=Number.isInteger(ore)&&ore>=0&&ore<3;
 const offer=d.offers.find(o=>o.id===b.id);
 switch(b.op){
 case 'found':{
  const name=typeof b.name==='string'?b.name.trim().normalize('NFC'):'';
  if(clan||!/^\p{L}[\p{L}\p{N}]{2,13}$/u.test(name)||d.clans.some(c=>c.name.toLowerCase()===name.toLowerCase())||!Number.isInteger(b.ink)||b.ink<0||b.ink>5)return false;
  p.clan=++d.serial;
  d.clans.push({id:p.clan,name,ink:b.ink,chief:p.name,points:0});break
 }
 case 'join':
  if(clan||!d.clans.some(c=>c.id===b.id)||members(b.id).length>=20)return false;
  p.clan=b.id;break;
 case 'quit':{
  if(!clan)return false;
  p.clan=0;const next=members(clan.id)[0];
  if(!next)d.clans.splice(d.clans.indexOf(clan),1);
  else if(clan.chief===p.name)clan.chief=next.name;
  break
 }
 case 'list':
  if(!valid||!p.ore[ore]||!Number.isInteger(b.price)||b.price<1||b.price>999||d.offers.filter(o=>o.owner===u.id).length>=3)return false;
  p.ore[ore]--;d.offers.push({id:++d.serial,owner:u.id,ore,price:b.price});break;
 case 'cancel':
  if(!offer||offer.owner!==u.id)return false;
  p.ore[offer.ore]++;d.offers.splice(d.offers.indexOf(offer),1);break;
 case 'take':
  if(!offer||offer.owner===u.id||p.gold<offer.price||offer.price!==b.price)return false;
  p.gold-=offer.price;d.people[offer.owner].gold+=offer.price;
  p.ore[offer.ore]++;d.offers.splice(d.offers.indexOf(offer),1);break;
 case 'temper':{
  const tier=b.tier;
  if(!Number.isInteger(tier)||tier<0||tier>5)return false;
  const n=p.levels[tier],i=Math.floor(n/2);
  if(n!==b.level||n>=6||!p.ore[i]||p.gold<n*2)return false;
  p.gold-=n*2;p.ore[i]--;p.levels[tier]++;break
 }
 default:return false
 }
 return true
}
function reward(d,e){
 if(e.type==='rank'){
  for(const u of e.users){
   const p=member(d,u),win=e.side===u.team;
   p.games++;p.points=Math.max(0,p.points+(e.side?(win?24:-20):0));
   if(win){p.wins++;p.fame+=8;p.gold+=12;p.ore[2]++}
  }
 }else if(e.type==='keep'){
  if(d.lastRound===e.round)return false;
  d.lastRound=e.round;
  const ids=new Set();
  for(const u of e.users){
   const p=member(d,u);ids.add(p.clan);p.fame+=12;p.gold+=20;p.ore[2]++
  }
  for(const c of d.clans)if(ids.has(c.id))c.points+=10
 }else{
  const p=member(d,e.user);p.fame++;p.gold+=3;
  p.ore[p.fame%5===0?2:p.fame%2===0?1:0]++;
 }
 return true
}
function view(d,u){
 const p=d.people[u.id]||member({people:{}},u);
 const portrait=q=>({name:q.name,c:q.c,points:q.points,fame:q.fame,clan:q.clan});
 return {self:p,end:d.end,monday:d.monday,season:d.season+1,king:d.king,legend:d.legend,
  clans:d.clans.map(c=>({...c,members:Object.values(d.people).filter(q=>q.clan===c.id).map(q=>q.name)})).sort(order),
  offers:d.offers.map(({owner,...o})=>({...o,name:d.people[owner].name,mine:owner===u.id})),
  top:league(d).slice(0,10).map(portrait),
  heroes:Object.values(d.people).filter(q=>q.fame).sort((a,b)=>b.fame-a.fame||a.name.localeCompare(b.name)).slice(0,3).map(portrait)}
}
function createRealm(store,notify,now=Date.now){
 let d,revision,tail=Promise.resolve(),opening;
 async function init(){
  const row=await store.load(realmId);
  revision=row.revision;
  d=row.realm||{...calendar(now()),serial:0,people:{},clans:[],offers:[]}
 }
 function enqueue(fn){
  const job=tail.then(async()=>{
   if(!d)await (opening??=init().finally(()=>opening=null));
   const next=structuredClone(d),rolled=rollover(next,now()),ok=!!fn?.(next);
   if(!rolled&&!ok)return false;
   const row={revision:revision+1,np:0,gear:[],owned:[],change:randomUUID(),realm:next};
   if(Buffer.byteLength(JSON.stringify(row))>1800000)throw Error('Realm capacity');
   for(let n=0;;n++){
    try{await store.write(realmId,row);break}
    catch(err){
     if(n>=2){
      const check=await store.load(realmId);
      if(check.change===row.change)break;
      if(check.realm){revision=check.revision;d=check.realm}
      throw err
     }
    }
   }
   revision++;d=next;notify();return ok
  });
  tail=job.catch(err=>{console.warn('Realm write unavailable',err.message);d=null});
  return job
 }
 return {ready:()=>d&&d.week===calendar(now()).week?Promise.resolve():enqueue(),
  act:(u,b)=>enqueue(next=>action(next,u,b)),award:e=>enqueue(next=>reward(next,e)),
  view:u=>d&&view(d,u),drain:()=>tail,
  badge:(u,p)=>{
   const q=d?.people[u.id],c=d?.clans.find(a=>a.id===q?.clan);
   p.guild=c?.name||'';p.ink=c?.ink??0;p.fame=q?.fame||0;p.enchant=q?.levels[p.skin]||0
  }}
}
module.exports={createRealm,realmId}
