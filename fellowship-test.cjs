'use strict';
const {social,code}=require('./social'),assert=require('node:assert/strict'),{world}=require('./arena'),KP=require('./kp');
(async()=>{
 let record={revision:0,edges:[],prefs:[]},clock=1,checks=0;
 const store={social:async q=>{if(q.op==='save')record=structuredClone(q.value);return {value:structuredClone(record)}}};
 const g=world('siege'),people=['Kuzey','Lina','Alaz','Ekin','Mira','Işık'],out={},clients={};
 const hub=social(store,{},async rows=>{checks++;return rows.length===5},()=>clock);
 await hub.ready;g.onParty(hub.partyAssist);
 for(const id of people){
  const p=g.add(id,1);p.team=1;p.publicKeyId=id;p.peace=0;g.bind(p,id);out[id]=[];
  clients[id]={player:()=>p,mode:()=>g.w.mode,room:()=>g.w,send:data=>out[id].push(data),connected:()=>true};
  hub.connect(id,clients[id])
 }
 const [k,l,a,e,m,x]=people;
 const act=(id,op,q,body={})=>hub.action(id,{op,tag:q&&code(q),...body});
 await act(k,'request',l);await act(k,'request',l);assert.equal(hub.view(l).people.length,1);
 await act(l,'reject',k);clock+=9000;await act(k,'request',l);await act(l,'request',k);
 assert(hub.view(k).people[0].friend);
 await act(k,'block',l);act(l,'invite',k);assert(!hub.view(k).invite);
 await act(k,'unblock',l);assert.equal(hub.view(k).people.length,0);
 clock+=9000;await act(k,'request',l);await act(l,'accept',k);await act(l,'mute',k);assert(hub.muted(l,k));
 const second=social(store,{},null);await second.ready;
 for(const id of [k,l])second.connect(id,clients[id]);
 assert(second.view(k).people[0].friend);assert(second.muted(l,k));
 act(k,'search',null,{name:'ışık'});assert.equal(out[k].at(-1).profiles[0].tag,code(x));
 act(k,'create');const accept=id=>act(id,'join',null,{token:hub.view(id).invite.token});
 for(const id of [l,a,e]){act(k,'invite',id);accept(id)}
 act(k,'invite',m);act(k,'invite',x);
 const token=hub.view(x).invite.token;
 accept(m);act(x,'join',null,{token});
 assert(out[x].some(v=>v.socialError==='full'));assert.equal(hub.view(k).party.members.length,5);
 const events=[];g.onDeath(v=>events.push(v));
 const p=id=>clients[id].player();
 p(e).x=140;p(m).dead=1;
 for(const id of [k,k,l]){
  const enemy=g.add('Enemy',2);enemy.team=-1;enemy.peace=0;
  g.hit(p(a),enemy,1,0);g.hit(p(id),enemy,3000,0)
 }
 assert.equal(events.length,3);
 const balances=[];
 for(const id of people.slice(0,5)){
  const lines=events.flatMap(({rewards,...v})=>rewards.filter(r=>r.id===id).map(r=>({...v,...r})));
  const initial=KP.open({np:100,revision:0},{name:id,c:1});
  const saved=KP.rewards(initial,lines),back=KP.open({kp:structuredClone(saved)},{name:id,c:1});
  assert.equal(KP.rewards(back,lines),back);balances.push(back.wallet);
  assert.equal(back.wallet-100,back.day.play);assert.equal(back.week.play,back.play);
  assert.equal(back.combat.assists,3-back.combat.kills);
  if(id===a)assert(!back.combat.party);
  if(id===m)assert.equal(back.combat.party,3)
 }
 assert.deepEqual(balances,[107,105,103,103,103]);
 hub.disconnect(m,clients[m]);p(e).team=-1;
 assert.deepEqual(hub.partyAssist(p(k),p(x),g.w),[]);
 const enemy=g.add('Outside',2);enemy.team=-1;
 assert.deepEqual(hub.partyAssist(p(k),enemy,g.w).map(v=>v.name),[l,a]);
 assert.equal(hub.partyAssist(p(k),enemy,{mode:'duel'}).length,0);
 hub.connect(m,clients[m]);assert.equal(hub.view(m).party.members.length,5);
 const normal=clients[a].room;clients[a].room=()=>({});
 assert(!hub.partyAssist(p(k),enemy,g.w).includes(p(a)));clients[a].room=normal;
 g.w.mode='arena';assert.equal(hub.partyAssist(p(k),p(l),g.w).length,0);
 g.w.mode='city';act(k,'rally',null,{mode:'siege',team:-1});
 for(const id of [l,a,e,m])act(id,'ready',null,{token:hub.view(id).party.check.token});
 await new Promise(setImmediate);assert.equal(checks,1);
 act(k,'transfer',l);act(l,'leave');assert.equal(hub.view(k).party.leader,code(k));
 act(k,'invite',x);clock+=31000;hub.tick();assert(!hub.view(x).invite);
 hub.disconnect(k,clients[k]);clock+=61000;hub.tick();assert.equal(hub.view(a).party.leader,code(a));
 console.log('OK social persistence, blocking, 5/5, expired and raced invites, ready, reconnect, offline, teams, normal/party dedup, replay',balances)
})().catch(e=>{console.error(e);process.exitCode=1})
