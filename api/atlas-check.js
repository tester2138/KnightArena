// Deterministic, read-only diagnostics. No request body, accounts, tickets or storage.
const {open,rewards,rebuild,quote,purchase,settlement,rankings,self}=require('../kp');
const Atlas=require('../atlas'),wire=require('../wire'),{townPlan}=require('../town');
const maxCost=Atlas.totals[10],starter=Atlas.catalog[6].price,cape=Atlas.catalog[9].price;
const profile={name:'Fixture',c:3},fresh=(np=0)=>open({revision:0,np},profile,1);
const set=setNo=>({scope:'SET',setNo}),item=itemId=>({scope:'ITEM',itemId});
const award=(a,n=1,t=Date.now())=>rewards(a,[{room:'fixture',order:a.seq+1,at:t,killId:'k'+a.seq,reason:n===3?'kill':'assist',amount:n}]);
const earned=(a,kp)=>{a.play+=kp;a.lifetime+=kp;a.wallet+=kp};
const grant=(a,amount)=>settlement(a,{status:'confirmed',id:'test',amount});
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','public, s-maxage=120');
 const result={};
 const test=(id,fn)=>{try{result[id]=fn()===true}catch{result[id]=false}};
 test('K01',()=>{let a=self(fresh());return a.wallet==='0'&&a.level===1&&a.owned.length===6});
 test('K02',()=>{let a=fresh();for(let i=0;i<11;i++)a=award(a,i<7?3:1);return a.wallet===25&&a.remainder===0});
 test('K04',()=>{let a=fresh();a=award(a);const b=open({kp:JSON.parse(JSON.stringify(a))},profile);a=rewards(b,[{...a.lastRewards[0],room:"fixture",order:1}]);return a.wallet===1&&a.remainder===0});
 test('K05',()=>self(grant(fresh(),1e6)).level===20);
 test('K06',()=>{let a=grant(fresh(),maxCost);a=purchase(a,quote(a,set(10)),'a');return a.wallet===0&&a.gear.join()==='60,61,62,63,64,65'&&a.lifetime===maxCost});
 test('K07',()=>{let a=grant(fresh(),1e6);for(let id of [60,62])a=purchase(a,quote(a,item(id)),String(id));return quote(a,set(10)).total===maxCost*.58});
 test('K08',()=>{let a=settlement(fresh(),{status:'pending'});return a.wallet===0&&grant(grant(a,10),10).wallet===10});
 test('K09',()=>{let a=grant(fresh(),starter),q=quote(a,item(6));a=purchase(a,q,'first');try{purchase(a,q,'second');return false}catch{return a.wallet===0}});
 test('K10',()=>{let a=grant(fresh(),Atlas.catalog[63].price-1000);earned(a,1000);a=purchase(a,quote(a,item(63)),'cape');
  a=settlement(a,{status:'refund',id:'test',original:6000,refunded:6000,event:'refund'});return a.wallet===1000&&a.lifetime===1000&&a.gear[3]===3});
 test('K11',()=>{let a=fresh(34);a=purchase(a,quote(a,{...set(1),useLegacy:true}),'legacy');let b=open({kp:a},profile);return b.wallet===0&&!b.remaining&&b.lifetime===34});
 test('M03',()=>{const v=townPlan.vendor;return townPlan.nearVendor({...v,x:v.x-2.65})&&!townPlan.nearVendor({...v,x:v.x-2.66})});
 test('M04',()=>{let a=grant(fresh(),1200);return quote(a,item(6)).total===starter&&quote(a,set(1)).total-a.wallet===Atlas.totals[1]-1200});
 test('M05',()=>{let a=fresh();earned(a,499);a=award(a);let q=quote(a,item(9));a=purchase(purchase(a,q,'p'),q,'p');
  const b=open({kp:a},profile);return b.gear[3]===9&&b.wallet===500-cape&&b.lifetime===500&&self(b).level===4&&b.receipts.length===1});
 test('M07',()=>{let a=fresh(34),q=quote(a,set(1),0);try{purchase(a,q,'x',60000);return false}catch{return a.wallet===34}});
 test('M11',()=>{const w={players:[{id:1,x:0,z:0,yaw:0,cd:[0],owned:[46],gear:[0,1,2,3,4,5],np:900,wallet:500}],events:[],time:0};
  return !/owned|wallet|np|900|500/.test(JSON.stringify(wire.publicWorld(w))+wire(w,0))});
 test('U01',()=>rankings([{lifetime:9,play:0},{lifetime:9,play:9}],'life')[0].play===9);
 test('U04',()=>{let a=fresh(),t=Date.UTC(2026,11,21);a=award(award(award(a,1,t-1),1,t),1,t+1);return a.week.play===2&&a.day.play===2&&a.play===3});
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
  const out=[],snap=fresh();earned(snap,1000);
  const db={write:async()=>{db.writes=(db.writes||0)+1}};
  const npc={...townPlan.vendor},s=session(db,standings({}),'fx',{...profile,test:true},{kp:snap,revision:0},x=>out.push(x.shop));
  s.attach(npc,{mode:'city'});
  const payload={op:'quote',requestId:'quote-001',catalogVersion:Atlas.version,...item(6)};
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
 earned(initial,cape);
 const p={x:townPlan.vendor.x,z:townPlan.vendor.z},city={mode:'city'};
 const sess=session(store,board,'fixture',user,{revision:0,kp:initial},m=>responses.push(m));
 sess.attach(p,city);
 test('K03-city',()=>{
  const before=JSON.stringify(sess.state);
  for(let t=0;t<14400;t++)sess.tick();
  return before===JSON.stringify(sess.state)&&!store.row
 });
 test('K12-replay',()=>{const a=award(fresh()),b=open({kp:structuredClone(a)},profile);return rewards(b,[{...a.lastRewards[0],room:'fixture',order:1}])===b});
 test('archive',()=>{const a=fresh();delete a.archiveMs;a.remainder=23999;const b=award(open({kp:a},profile));return b.archiveMs===23999&&b.wallet===1});
 const publicGear=actor=>wire.unpack(JSON.parse(wire({mode:'city',seq:1,time:1,players:[{id:1,x:0,z:0,yaw:0,cd:[0],...actor}],events:[]},0))).players[0].gear[3];
 const sale={catalogVersion:Atlas.version,...item(9)};
 sess.operation({...sale,op:'quote',requestId:'request01'});
 const q=responses.at(-1)?.shop,commit={...sale,op:'commit',requestId:'request02',quoteId:q?.quoteId,expectedVersion:q?.version};
 sess.operation(commit);sess.operation(commit);
 test('M08',()=>p.gear[3]===3);
 await sess.close();
 // A disconnect before acknowledgement detaches the avatar. Check its replacement on rejoin.
 test('detached',()=>publicGear(p)===3&&store.row.kp.gear[3]===9&&store.row.kp.spent===cape);
 const peer=session(store,board,'fixture',user,store.row||{revision:0,np:0},m=>responses.push(m));
 const avatar={x:0,z:0};
 peer.attach(avatar,city);
 test('publishedCape',()=>publicGear(avatar)===9&&wire.publicWorld({players:[avatar]}).players[0].gear[3]===9);
 peer.operation({op:'status',requestId:'request02'});
 test('receipt',()=>responses.at(-1).shop.status==='applied'&&avatar.gear[3]===9&&store.row.revision===1&&peer.state.wallet===0&&peer.state.lifetime===cape);
 test('U12',()=>board.page(peer.state,{tab:'life'}).rows.every(r=>!!r.botId));
 peer.operation({...item(3),op:'equip',requestId:'request03',expectedVersion:peer.state.version,catalogVersion:Atlas.version});
 // Stay in the room until the write is acknowledged, then check both full and streamed gear.
 await peer.cut();
 test('unequipLive',()=>publicGear(avatar)===3&&avatar.appearanceVersion===2);
 peer.operation({...item(9),op:'equip',requestId:'request04',expectedVersion:peer.state.version,catalogVersion:Atlas.version});
 await peer.cut();
 test('reequipLive',()=>publicGear(avatar)===9&&wire.publicWorld({players:[avatar]}).players[0].gear[3]===9&&peer.state.spent===cape);
 peer.operation({...item(3),op:'equip',requestId:'request05',expectedVersion:peer.state.version,catalogVersion:Atlas.version});
 await peer.close();
 test('equip',()=>store.row.kp.gear[3]===3&&store.row.kp.spent===cape);
 test('U05',()=>{
  const table=standings({}),players=Array.from({length:37},(_,i)=>({...fresh(i+1),name:String(i)}));
  for(const a of players)table.set(a,{});
  const pages=[0,1,2,3,4,5].map(page=>table.page(players[0],{tab:'life',page}).rows);
  return pages.map(row=>row.length).join()==='10,10,10,10,10,7'&&new Set(pages.flat().filter(v=>!v.botId).map(r=>r.name)).size===37
 });
 test('search',()=>{
  const table=standings({}),a=fresh(1);
  table.set({...a,name:'Işık'},{});
  for(let i=0;i<25;i++)table.set({...fresh(2+i),name:'row'+i},{});
  const match=table.page(a,{tab:'life',search:'ışık'});
  return match.found===46&&match.page===4&&match.rows[5].name==='Işık'&&table.page(a,{tab:'life',search:'Iş'}).found===0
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
  let a=grant(fresh(),maxCost);
  for(const n of [60,62])a=purchase(a,quote(a,item(n)),String(n));
  const before=quote(a,set(10));const after=purchase(a,before,'r9');
  return after.receipts.at(-1).lines.length===4&&after.gear.join()==='60,61,62,63,64,65'&&purchase(after,before,'r9').wallet===0
 });
 test('M12',()=>{const a=fresh();earned(a,1000);return a.wallet===1000&&quote(a,item(9)).total===cape&&quote(a,item(6)).total===starter});
 const {citizens,world,contactDelay}=require('../arena');
 function scene(mode='arena',classic=false){
  const g=world(mode,null,classic),events=[];
  g.onDeath(e=>events.push(e));
  const add=(id,c=0)=>{const p=g.add(id,c);g.bind(p,id);p.peace=0;return p};
  return {g,events,add}
 }
 const lines=(events,key)=>events.flatMap(({rewards,...e})=>rewards.filter(v=>v.id===key).map(v=>({...e,...v})));
 const triple=scene();
 triple.g.w.players.length=0;
 const player=triple.add('Hero',3),helper=triple.add('Scout');
 Object.assign(player,{x:-5,z:0});Object.assign(helper,{x:-15,z:0});
 const victims=['Dara','Bora','Talon'].map((name,i)=>{
  const target=triple.add(name);Object.assign(target,{x:0,z:i*.35,hp:8});
  if(i<2)triple.g.hit(helper,target,1,1);
  return target
 });
 triple.g.cast(player,6,victims[0].id);
 triple.g.tick(contactDelay(3,6)+.01,{});
 for(const target of victims)triple.g.hit(player,target,2000,6); // late duplicates
 test('Y01-meteor',()=>triple.g.w.events.filter(e=>e.k===6&&e.hits?.length===3).length===1&&
  triple.g.w.events.filter(e=>e.killId).map(e=>e.victim).join()==='Dara,Bora,Talon'&&player.kills===3&&helper.assists===2);
 test('Y01',()=>triple.events.length===3&&rewards(fresh(),lines(triple.events,'Hero')).wallet===9&&rewards(fresh(),lines(triple.events,'Scout')).wallet===2);
 test('Y02',()=>{const list=lines(triple.events,'Hero'),a=rewards(fresh(),list);
  return rewards(a,list)===a&&new Set(triple.g.w.events.filter(e=>e.killId).map(e=>e.killId)).size===3});
 test('Y03-04',()=>{
  const {g,events,add}=scene(),q=add('V'),k=add('K');
  for(let i=0;i<4;i++){const a=add('A'+i);for(let j=0;j<20;j++)g.hit(a,q,1,0);a.dead=1;g.w.players.splice(g.w.players.indexOf(a),1)}
  g.w.time+=5000;q.hp=1500;g.hit(k,q,2000,1);
  g.spawn(q);g.hit(k,q,2000,0);
  return events[0].rewards.reduce((s,v)=>s+v.amount,0)===7&&events[1].rewards.length===1&&rewards(fresh(),lines(events,'K')).wallet===6
 });
 test('F30-rejoin',()=>{
  const {g,events,add}=scene(),q=add('V'),p=add('A'),k=add('K');
  g.hit(p,q,1,0);g.w.players.splice(g.w.players.indexOf(p),1);
  const again=add('A');g.hit(again,q,1,0);g.hit(k,q,2000,0);
  return lines(events,'A').length===1&&again.assists===1&&lines(events,'K').length===1
 });
 test('F30-lava',()=>{
  const {g,events,add}=scene('siege',true),p=add('A'),q=add('V'),alone=add('B');
  Object.assign(p,{team:-1,x:0,z:0});
  for(const v of [q,alone])Object.assign(v,{team:1,hp:20,x:14,z:0});
  g.hit(p,q,1,0);g.tick(.1,{});
  return !!q.dead&&!!alone.dead&&events.length===1&&lines(events,'A')[0].amount===1&&g.w.events.filter(e=>e.lava).length===2
 });
 test('F30-venom',()=>{
  const {g,events,add}=scene();g.w.players.length=0;
  const p=add('A',2),q=add('V');
  Object.assign(p,{x:0,z:0});Object.assign(q,{x:0,z:4});
  g.cast(p,3,q.id);g.tick(contactDelay(2,3)+.01,{});
  if(!q.venom)return false;
  g.w.players.splice(g.w.players.indexOf(p),1);p.dead=2;q.hp=7;
  g.tick(1.01,{});
  return !!q.dead&&lines(events,'A')[0]?.amount===3
 });
 test('F30-parry',()=>{
  const {g,events,add}=scene();g.w.players.length=0;
  const p=add('A'),q=add('V'),k=add('K');
  Object.assign(p,{x:0,z:0});Object.assign(q,{x:0,z:1});
  g.cast(q,5,0);g.cast(p,0,q.id);g.tick(contactDelay(0,0)+.01,{});
  g.hit(k,q,2000,0);
  return g.w.events.some(e=>e.hits?.some(h=>h[4]))&&lines(events,'A').length===0&&lines(events,'K').length===1
 });
 test('Y05',()=>{const {g,events,add}=scene('siege'),p=add('T');p.team=1;g.w.time+=3600;
  for(const q of g.w.players.filter(v=>v.kind===3))g.hit(p,q,5,0);
  return !events.length});
 test('Y06',()=>{const {g,events,add}=scene(),q=g.w.players[0],p=add('A');
  for(let i=0;i<2;i++){g.spawn(q);g.hit(p,q,3000,0)}
  return rewards(fresh(),lines(events,'A')).wallet===6});
 test('Y07',()=>new Set(citizens.map(b=>b.level)).size===20&&new Set(citizens.map(b=>b.career)).size===20&&new Set(citizens.map(b=>b.botId)).size===20);
 test('Y08',()=>{const t=standings({}),a=fresh(99),p={};
  const r=t.page(a,{});t.set(a,p);
  return r.pages===2&&r.rows.every(b=>b.botId&&!b.seat)&&t.page(a,{mine:true}).mine===19&&p.seat===1&&t.page(a,{tab:'week'}).rows.length===0});
 test('Y09',()=>['city','arena','siege'].every(m=>{
  const w=world(m).w,actors=wire.unpack(JSON.parse(wire(w,0))).players.filter(p=>p.kind===1);
  return actors.length===(m==='arena'?12:20)&&actors.every(p=>citizens.some(b=>b.c===p.c&&b.level===p.level&&b.name===p.name&&b.gear.join()===p.gear.join()))
 }));
 test('F14-rebuild',()=>{
  const list=lines(triple.events,'Hero'),b=fresh(45),a=rewards(b,list),c=rebuild(a,b,list,new Set([list[0].killId]));
  return c.play===6&&c.week.play===6&&c.day.play===6&&self(c).level===2&&rewards(c,list)===c
 });
 test('F06',()=>[1,2,3,4,5].map(n=>quote(fresh(85),{...set(n),useLegacy:true}).total).join()===(Atlas.reduced?'34,68,880,2303,4487':'34,68,7760,22463,49077'));
 test('score5-kp3',()=>{const {g,events,add}=scene(),p=add('A'),q=add('B');q.streak=4;
  g.hit(p,q,2000,0);return p.score===5&&events[0].rewards[0].amount===3});
 test('F30-self-trial-dummy',()=>{
  const {g,events,add}=scene(),p=add('A');g.hit(p,p,2000,0);g.spawn(p);g.hit(p,g.w.players[12],2000,0);
  const t=scene('trial');t.g.hit(t.add('B'),t.add('C'),2000,0);return !t.events.length&&!events.length
 });
 const recover=async phase=>{
  const base=fresh(),victim=lines(triple.events,'Hero'),batch={key:'recovered',at:1,events:triple.events.map(e=>({...e,rewards:e.rewards.filter(v=>v.id==='Hero')}))};
  let row={kp:phase===2?rewards(base,victim):base,revision:phase===2?1:0},pending=phase!==0;
  const store={journal:async({op})=>{if(op==='done')pending=false;return {rows:op==='restore'&&pending?[batch]:[]}},
   load:async()=>structuredClone(row),write:async(id,r)=>{row=structuredClone(r)}};
  const j=require('../battle-journal')(store,standings({}));
  await j.flush();return row.kp.wallet===(phase===0?0:9)&&row.revision===(phase===0?0:1)&&!pending
 };
 for(let i=0;i<3;i++)result['recovery'+i]=await recover(i);
 res.status(200).json({version:40,catalog:Atlas.version,scope:'isolated',result})
}
