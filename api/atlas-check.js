// Deterministic, read-only diagnostics. No request body, accounts, tickets or storage.
const {open,credit,quote,purchase,settlement,rankings,self}=require('../kp');
const Atlas=require('../atlas'),wire=require('../wire'),{townPlan}=require('../town');
const profile={name:'Fixture',c:3},fresh=(np=0)=>open({revision:0,np},profile,1);
const set=setNo=>({scope:'SET',setNo}),item=itemId=>({scope:'ITEM',itemId});
const play=(a,ms)=>credit(a,1000,1000+ms,a.seq+1);
const grant=(a,amount)=>settlement(a,{status:'confirmed',id:'test',amount});
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','public, s-maxage=120');
 const result={};
 const test=(id,fn)=>{try{result[id]=fn()===true}catch{result[id]=false}};
 test('K01',()=>{let a=self(fresh());return a.wallet==='0'&&a.level===1&&a.owned.length===6});
 test('K02',()=>{let a=fresh();play(a,600000);return a.wallet===25&&a.remainder===0});
 test('K04',()=>{let a=fresh();play(a,23999);a=open({kp:JSON.parse(JSON.stringify(a))},profile);play(a,1);credit(a,1000,1001,2);return a.wallet===1&&a.remainder===0});
 test('K05',()=>self(grant(fresh(),1e6)).level===20);
 test('K06',()=>{let a=grant(fresh(),1e6);a=purchase(a,quote(a,set(10)),'a');return a.wallet===0&&a.gear.join()==='60,61,62,63,64,65'&&a.lifetime===1e6});
 test('K07',()=>{let a=grant(fresh(),1e6);for(let id of [60,62])a=purchase(a,quote(a,item(id)),String(id));return quote(a,set(10)).total===580000});
 test('K08',()=>{let a=settlement(fresh(),{status:'pending'});return a.wallet===0&&grant(grant(a,10),10).wallet===10});
 test('K09',()=>{let a=grant(fresh(),1000),q=quote(a,item(6));a=purchase(a,q,'first');try{purchase(a,q,'second');return false}catch{return a.wallet===0}});
 test('K10',()=>{let a=grant(fresh(),60000);play(a,40000*24000);a=purchase(a,quote(a,item(63)),'cape');
  a=settlement(a,{status:'refund',id:'test',original:6000,refunded:6000,event:'refund'});return a.wallet===40000&&a.lifetime===40000&&a.gear[3]===3});
 test('K11',()=>{let a=fresh(34);a=purchase(a,quote(a,set(1)),'legacy');let b=open({kp:a},profile);return b.wallet===0&&!b.remaining&&b.lifetime===34});
 test('M03',()=>{const v=townPlan.vendor;return townPlan.nearVendor({...v,x:v.x-2.65})&&!townPlan.nearVendor({...v,x:v.x-2.66})});
 test('M04',()=>{let a=grant(fresh(),1200);return quote(a,item(6)).total===1000&&quote(a,set(1)).total-a.wallet===4800});
 test('M05',()=>{let a=fresh();play(a,499*24000+23999);play(a,1);let q=quote(a,item(9));a=purchase(purchase(a,q,'p'),q,'p');
  const b=open({kp:a},profile);return b.gear[3]===9&&b.wallet===0&&b.lifetime===500&&self(b).level===4&&b.receipts.length===1});
 test('M07',()=>{let a=fresh(34),q=quote(a,set(1),0);try{purchase(a,q,'x',60000);return false}catch{return a.wallet===34}});
 test('M11',()=>{const w={players:[{id:1,x:0,z:0,yaw:0,cd:[0],owned:[46],gear:[0,1,2,3,4,5],np:900,wallet:500}],events:[],time:0};
  return !/owned|wallet|np|900|500/.test(JSON.stringify(wire.publicWorld(w))+wire(w,0))});
 test('U01',()=>rankings([{lifetime:9,play:0},{lifetime:9,play:9}],'life')[0].play===9);
 test('U04',()=>{let a=fresh(),t=Date.UTC(2026,11,21);credit(a,t-24000,t+48000,1);return a.week.play===2&&a.day.play===2&&a.play===3});
 test('U06',()=>{let a=grant(fresh(),1e6);return purchase(a,quote(a,set(10)),'x').reached===a.reached});
 test('levels',()=>Atlas.levels.every((n,i)=>Atlas.level(n)===i+1&&Atlas.level(n-1)===i));
 test('subsets640',()=>{
  for(let t=1;t<=10;t++)for(let m=0;m<64;m++){
   const a=fresh();let n=Atlas.totals[t];
   for(let j=0;j<6;j++)if(m>>j&1){a.owned.push(t*6+j);n-=Atlas.catalog[t*6+j].price}
   if(quote(a,set(t)).total!==n)return false
  }
  return Atlas.catalog.slice(6).flatMap(i=>i.looks).filter(l=>l.displayNameKey).length===240
 });
 const {session,standings}=require('../kp-session');
 // Equal price is not selection identity. Run only in this in-memory store.
 async function firstCommit(change,far=false){
  const out=[],snap=fresh();play(snap,1000*24000);
  const db={write:async()=>{db.writes=(db.writes||0)+1}};
  const npc={...townPlan.vendor},s=session(db,standings({}),'fx',{...profile,test:true},{kp:snap,revision:0},x=>out.push(x.shop));
  s.attach(npc,{mode:'city'});
  const payload={op:'quote',requestId:'quote-001',catalogVersion:'ka3',...item(6)};
  s.operation(payload);
  const offer=out.at(-1);
  if(far)npc.x+=4;
  const b={...payload,op:'commit',requestId:'commit-001',quoteId:offer.quoteId,expectedVersion:offer.version};
  change(b);
  s.operation(b);await s.cut();await s.close();
  return !db.writes&&s.state.wallet===1000&&s.state.version===snap.version&&s.state.receipts.length===0&&npc.gear[0]===0&&out.at(-1)?.status!=='applied'
 }
 for(const [id,change] of Object.entries({
  equalPrice:b=>b.itemId=8,scope:b=>{delete b.itemId;Object.assign(b,set(1))},
  ambiguous:b=>b.setNo=1,missing:b=>delete b.itemId,stale:b=>b.expectedVersion--,far:b=>{}
 }))result['F01-'+id]=await firstCommit(change,id==='far');
 const responses=[],store={write:async(id,row)=>{store.row=structuredClone(row);return store.row}};
 const board=standings(store),user={...profile,test:true},initial=fresh();
 play(initial,500*24000);
 const p={x:townPlan.vendor.x,z:townPlan.vendor.z},city={mode:'city'};
 const sess=session(store,board,'fixture',user,{revision:0,kp:initial},m=>responses.push(m));
 sess.attach(p,city);
 test('K03-city',()=>{
  const before=JSON.stringify(sess.state);
  for(let t=0;t<14400;t++)sess.tick();
  return before===JSON.stringify(sess.state)&&!store.row
 });
 test('K12-replay',()=>{
  const a=fresh();play(a,24001);const b=open({kp:structuredClone(a)},profile);
  credit(b,1000,25001,1);
  return b.seq===1&&b.play===1&&b.remainder===1&&b.wallet===1
 });
 test('time10000',()=>{
  let a=fresh(),clock=0;
  for(let i=0;i<10000;i++){
   const dt=(i*71)%997+1;
   credit(a,clock,clock+dt,i+1);clock+=dt;
   if(a.remainder!==clock%24000||a.wallet!==Math.floor(clock/24000))return false
  }
  return a.play===a.lifetime
 });
 const publicGear=actor=>wire.unpack(JSON.parse(wire({mode:'city',seq:1,time:1,players:[{id:1,x:0,z:0,yaw:0,cd:[0],...actor}],events:[]},0))).players[0].gear[3];
 const sale={catalogVersion:'ka3',...item(9)};
 sess.operation({...sale,op:'quote',requestId:'request01'});
 const q=responses.at(-1)?.shop,commit={...sale,op:'commit',requestId:'request02',quoteId:q?.quoteId,expectedVersion:q?.version};
 sess.operation(commit);sess.operation(commit);
 test('M08',()=>p.gear[3]===3);
 await sess.close();
 // A disconnect before acknowledgement detaches the avatar. Check its replacement on rejoin.
 test('detached',()=>publicGear(p)===3&&store.row.kp.gear[3]===9&&store.row.kp.spent===500);
 const peer=session(store,board,'fixture',user,store.row||{revision:0,np:0},m=>responses.push(m));
 const avatar={x:0,z:0};
 peer.attach(avatar,city);
 test('publishedCape',()=>publicGear(avatar)===9&&wire.publicWorld({players:[avatar]}).players[0].gear[3]===9);
 peer.operation({op:'status',requestId:'request02'});
 test('receipt',()=>responses.at(-1).shop.status==='applied'&&avatar.gear[3]===9&&store.row.revision===1&&peer.state.wallet===0&&peer.state.lifetime===500);
 test('U12',()=>!board.page(peer.state,{tab:'life'}).rows.length);
 peer.operation({...item(3),op:'equip',requestId:'request03',expectedVersion:peer.state.version,catalogVersion:'ka3'});
 // Stay in the room until the write is acknowledged, then check both full and streamed gear.
 await peer.cut();
 test('unequipLive',()=>publicGear(avatar)===3&&avatar.appearanceVersion===2);
 peer.operation({...item(9),op:'equip',requestId:'request04',expectedVersion:peer.state.version,catalogVersion:'ka3'});
 await peer.cut();
 test('reequipLive',()=>publicGear(avatar)===9&&wire.publicWorld({players:[avatar]}).players[0].gear[3]===9&&peer.state.spent===500);
 peer.operation({...item(3),op:'equip',requestId:'request05',expectedVersion:peer.state.version,catalogVersion:'ka3'});
 await peer.close();
 test('equip',()=>store.row.kp.gear[3]===3&&store.row.kp.spent===500);
 test('U05',()=>{
  const table=standings({}),players=Array.from({length:37},(_,i)=>({...fresh(i+1),name:String(i)}));
  for(const a of players)table.set(a,{});
  const pages=[0,1,2,3].map(page=>table.page(players[0],{tab:'life',page}).rows);
  return pages.map(row=>row.length).join()==='10,10,10,7'&&new Set(pages.flat().map(r=>r.name)).size===37
 });
 test('search',()=>{
  const table=standings({}),a=fresh(1);
  table.set({...a,name:'Işık'},{});
  for(let i=0;i<25;i++)table.set({...fresh(2+i),name:'row'+i},{});
  const match=table.page(a,{tab:'life',search:'ışık'});
  return match.found===26&&match.page===2&&match.rows[5].name==='Işık'&&table.page(a,{tab:'life',search:'Iş'}).found===0
 });
 test('U02-boundary',()=>{
  const table=standings({}),actors=Array.from({length:11},()=>({})),items=actors.map((_,j)=>fresh(11-j));
  items.forEach((a,i)=>table.set(a,actors[i]));
  if(actors[9].seat!==10||actors[10].seat!==0)return false;
  table.set({...items[10],lifetime:20},actors[10]);
  return actors[10].seat===1&&actors[9].seat===0&&actors[8].seat===10&&actors.every(o=>o.rankVersion===actors[0].rankVersion)
 });
 test('U02',()=>{
  const table=standings({}),a=fresh(1),b=fresh(2),u={},v={};
  table.set(a,u);table.set(b,v);table.set({...a,lifetime:3},u);
  return u.seat===1&&v.seat===2&&u.rankVersion===v.rankVersion
 });
 test('U03',()=>{
  const table=standings({}),a=fresh(2),b=fresh(1),v={};
  table.set(a,{});table.remove(a);table.set(b,v);
  if(v.seat!==2)return false;table.set({...b,lifetime:5},v);const u={};table.set(a,u);return u.seat===2&&v.seat===1
 });
 test('legacyRoundTrip',()=>{
  const old={np:34,revision:62,owned:[0,1,2,3,4,5,10],gear:[0,1,2,3,10,5]},a=open(old,profile);
  const b=open({revision:63,kp:structuredClone(a)},profile);
  return JSON.stringify(a)===JSON.stringify(b)&&old.gear.join()===b.gear.join()&&b.M===34&&b.wallet===34&&b.remaining===34&&b.source===62
 });
 test('refundSplit',()=>{
  let a=grant(fresh(),1000);
  const apply=(event,refunded)=>a=settlement(a,{status:'refund',original:100,refunded,event,id:'test'});
  apply('a',33);apply('a',33);if(a.wallet!==670)return false;
  apply('b',100);apply('b',100);return a.wallet===0&&a.lifetime===0&&a.refunds.length===2
 });
 test('M06',()=>{
  let a=grant(fresh(),1000000);
  for(const n of [60,62])a=purchase(a,quote(a,item(n)),String(n));
  const before=quote(a,set(10));const after=purchase(a,before,'r9');
  return after.receipts.at(-1).lines.length===4&&after.gear.join()==='60,61,62,63,64,65'&&purchase(after,before,'r9').wallet===0
 });
 test('M12',()=>{const a=fresh();play(a,24000000);return a.wallet===1000&&quote(a,item(9)).total===500&&quote(a,item(6)).total===1000});
 res.status(200).json({version:37,scope:'isolated',result})
}
