const assert=require('node:assert/strict'),{createRealm}=require('./realm');
(async()=>{
 let data={revision:0},now=Date.UTC(2026,11,19),lost=false;
 const store={load:async()=>structuredClone(data),write:async(id,row)=>{
  if(row.change===data.change)return;
  assert.equal(row.revision,data.revision+1);data=structuredClone(row);
  if(lost){lost=false;throw Error('lost acknowledgement')}
 }};
 const a={name:'Şafak',id:'A',c:2},b={name:'Bora',id:'B',c:0},c={name:'Eren',id:'C',c:1};
 let r=createRealm(store,()=>{},()=>now);
 await r.ready();assert(await r.act(a,{op:'found',name:'Gök',ink:1}));
 assert(!await r.act(b,{op:'found',name:'gök',ink:2}));
 assert(await r.act(b,{op:'join',id:1}));
 assert(await r.act(a,{op:'temper',tier:0,level:0}));
 assert(!await r.act(a,{op:'temper',tier:0,level:0}));
 for(const u of [b,c])await r.award({type:'kill',user:u});
 assert(!await r.act(a,{op:'list',ore:0,price:-1}));
 assert(await r.act(a,{op:'list',ore:0,price:3}));
 const offer=r.view(b).offers[0];assert(!offer.owner);
 const take={op:'take',id:offer.id,price:3};
 assert(!await r.act(a,take));lost=true;
 assert.deepEqual(await Promise.all([r.act(b,take),r.act(c,take)]),[true,false]);
 assert.equal(r.view(b).self.ore[0],4);assert.equal(r.view(a).self.gold,3);assert.equal(r.view(b).self.gold,0);
 await r.award({type:'keep',users:[a,b],round:4});await r.award({type:'keep',users:[a,b],round:4});
 assert.equal(r.view(a).clans[0].points,10);
 r=createRealm(store,()=>{},()=>now);await r.ready();assert.equal(r.view(a).self.levels[0],1);
 now+=604800000;await r.ready();assert.equal(r.view(a).king.name,'Gök');assert.equal(r.view(a).clans[0].points,0);
 assert(await r.act(a,{op:'quit'}));assert.equal(r.view(b).clans[0].chief,'Bora');
 const awards=[],lobby=require('./rooms')(store,e=>awards.push(e));
 const join=i=>lobby.join('ranked',{name:'Knight'+i,id:String(i),c:0,rating:1000+i},{np:0});
 const peers=await Promise.all(Array.from({length:7},(_,i)=>join(i)));
 const room=peers[0].r,w=room.w;
 assert.equal(room.size,6);assert.notEqual(peers[6].r,room);
 assert.equal(w.players.filter(p=>p.team===1).length,3);
 assert(!JSON.stringify(w).includes('profile'));
 const p=peers[0].p,q=w.players.find(t=>t!==p&&t.team===p.team);
 room.game.hit(p,q,400,1);assert.equal(q.hp,1550);
 for(let i=0;i<205;i++)lobby.tick(.025,true);
 const enemy=w.players.find(t=>t.team!==p.team);
 for(let i=0;i<9;i++){room.game.spawn(enemy);room.game.hit(p,enemy,2000,0);lobby.tick(.025,true)}
 assert.equal(w.contest.side,p.team);lobby.leave(room,p);assert.equal(awards.length,1);
 await r.award(awards[0]);assert.equal(r.view(p.profile).self.points,1024);assert.equal(r.view(enemy.profile).self.points,980);
 now=r.view(a).end+1;await r.ready();assert.equal(r.view(a).top.length,0);assert(r.view(a).legend);
 await Promise.all([8,9,10,11,12].map(join));lobby.leave(peers[6].r,peers[6].p);
 assert.equal(awards.length,2);assert.equal(awards[1].side,-peers[6].p.team);
 console.log('OK six seats, friendly fire, scores, forfeit, escrow race, lost response, clan succession, forge, weekly crown, seasons')
})().catch(e=>{console.error(e);process.exitCode=1})
