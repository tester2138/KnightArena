'use strict';
const {randomUUID,createHash}=require('node:crypto');
const {citizens,classes,world}=require('./arena');
const {gate,keepX}=require('./wildlands');
const {onDeck}=require('./frontier');
const code=id=>createHash('sha256').update(id).digest('hex').slice(0,12).toUpperCase();
const fold=s=>String(s).trim().normalize('NFC').toLowerCase().replace(/i\u0307|ı/g,'i');
const pair=(a,b)=>[a,b].sort().join('/');
const fresh=()=>({revision:0,edges:[],prefs:[]});
function social(store,board,join,now=Date.now){
 const peers=new Map(),parties=new Map(),invites=new Map(),recent=new Map(),throttle=new Map(),offline=new Map();
 const directory=new Map(),byCode=new Map();
 let graph=fresh(),saving=Promise.resolve(),loaded=!store.social;
 const fail=msg=>{throw Error(msg)};
 const send=(id,data)=>peers.get(id)?.send(data);
 const error=(id,reason)=>send(id,{socialError:reason});
 const edge=(a,b,g=graph)=>g.edges.find(r=>r.key===pair(a,b));
 const denied=(a,b,g=graph)=>!!edge(a,b,g)?.blocks.length;
 const muted=(a,b)=>denied(a,b)||!!edge(a,b)?.mutes.includes(a);
 function record(p){
  if(!p?.publicId)return;
  const id=p.publicId,tag=code(id);
  directory.set(id,{tag,name:p.name,c:p.c,level:p.level||require('./atlas').level(p.lifetime),gear:p.gear.slice()});
  byCode.set(tag,id)
 }
 for(const q of world('city').w.players)if(q.botId)record({...q,publicId:q.botId});
 board.directory=record;
 for(const p of board.people?.values()||[])record(p);
 async function restore(){
  if(!store.social)return;
  const saved=await store.social({op:'read'});
  graph=saved.value;loaded=true;refresh()
 }
 let recovering=false,nextRetry=0;
 async function recover(){
  if(recovering)return;
  recovering=true;
  try{await restore()}catch{nextRetry=now()+15000;console.warn('Social storage unavailable');return false}
  finally{recovering=false}
 }
 const ready=recover();
 function card(key,id){
  const peer=peers.get(key),p=peer?.player(),base=directory.get(key);
  if(!base)return null;
  const rel=edge(id,key),blocked=denied(id,key),self=key===id;
  const common={...base,gear:p?.gear||base.gear,level:p?.level||base.level};
  return {...common,self,mode:!blocked&&peer?.mode()||'',friend:!!rel?.friends,
   pending:!rel?.from?'':rel.from===id?'out':'in',muted:!!rel?.mutes.includes(id),
   blocked:!!rel?.blocks.includes(id),available:!self&&!blocked&&!!peer,
   invite:!self&&!blocked&&!!peer&&(!graph.prefs.includes(key)||rel?.friends)&&!parties.has(key)}
 }
 function view(id){
  const people=[];
  for(const r of graph.edges){
   if(!r.ids.includes(id))continue;
   const key=r.ids.find(k=>k!==id),c=card(key,id);
   if(c&&(c.blocked||!r.blocks.length&&(c.friend||c.pending||c.muted)))people.push(c)
  }
  people.sort((a,b)=>+!!b.mode-+!!a.mode||a.name.localeCompare(b.name,'tr'));
  const party=parties.get(id),invite=invites.get(id),check=party?.check;
  return {you:code(id),only:graph.prefs.includes(id),people,
   recent:(recent.get(id)||[]).filter(k=>!denied(id,k)).map(k=>card(k,id)).filter(Boolean),
   invite:invite&&invite.until>now()?{leader:card(invite.leader,id),until:invite.until,token:invite.token}:null,
   party:party&&{id:party.id,leader:code(party.leader),members:party.members.map(k=>card(k,id)),
    check:check&&{mode:check.mode,team:check.team,token:check.token,waiting:check.waiting||0,ready:check.yes.map(code),no:check.no.map(code),until:check.until}}}
 }
 function refresh(ids=peers.keys()){
  for(const id of ids)if(peers.has(id))send(id,{social:view(id)})
 }
 function connect(id,client){
  if(peers.has(id)&&peers.get(id)!==client)fail('duplicate');
  peers.set(id,client);offline.delete(id);if(parties.has(id))parties.get(id).last=null;record({...client.player(),publicId:id});
  refresh()
 }
 function remember(id){
  const c=peers.get(id);
  if(!c||c.mode()==='city')return;
  const players=[...peers].filter(([k,q])=>k!==id&&q.room()===c.room()&&!denied(id,k)).map(([k])=>k);
  for(const k of players)recent.set(k,[...new Set([id,...(recent.get(k)||[])])].slice(0,20));
  recent.set(id,[...new Set([...players,...(recent.get(id)||[])])].slice(0,20))
 }
 function disconnect(id,client,explicit=false){
  if(peers.get(id)!==client)return;
  remember(id);peers.delete(id);invites.delete(id);
  if(parties.has(id)){
   if(explicit)remove(id);
   else offline.set(id,now()+60000)
  }
  refresh()
 }
 function remove(id){
  const party=parties.get(id);if(!party)return;
  parties.delete(id);offline.delete(id);party.members=party.members.filter(k=>k!==id);
  party.check=null;
  if(party.leader===id){
   party.leader=party.members.find(k=>peers.has(k))||party.members[0];
   for(const [to,i] of invites)if(i.party===party)invites.delete(to)
  }
 }
 function create(id){
  if(parties.has(id))fail('member');
  const party={id:randomUUID(),leader:id,members:[id]};
  parties.set(id,party);invites.delete(id);return party
 }
 async function relation(id,key,op){
  if(!loaded)fail('storage');
  const g=structuredClone(graph);
  if(op==='privacy'){
   g.prefs=g.prefs.includes(id)?g.prefs.filter(x=>x!==id):[...g.prefs,id]
  }else{
   if(id===key||!directory.has(key)||citizens.some(q=>q.botId===key))fail('unavailable');
   let r=edge(id,key,g);
   if(!r){r={ids:[id,key],key:pair(id,key),blocks:[],mutes:[]};g.edges.push(r)}
   const other=key;
   if(op==='block'){
    if(!r.blocks.includes(id))r.blocks.push(id);
    delete r.from;r.friends=false
   }else if(op==='unblock')r.blocks=r.blocks.filter(k=>k!==id);
   else if(r.blocks.length)fail('unavailable');
   else if(op==='mute'){if(!r.mutes.includes(id))r.mutes.push(id)}
   else if(op==='unmute')r.mutes=r.mutes.filter(k=>k!==id);
   else if(op==='unfriend')r.friends=false;
   else if(op==='request'){
    if(r.friends||r.from===id)return;
    if(r.from===other){r.friends=true;delete r.from}
    else{limit(id,key,'friend',8000);r.from=id}
   }else if(op==='cancel'&&r.from===id)delete r.from;
   else if(['accept','reject'].includes(op)&&r.from===other){r.friends=op==='accept';delete r.from}
   else fail('expired');
   if(!r.from&&!r.friends&&!r.blocks.length&&!r.mutes.length)g.edges.splice(g.edges.indexOf(r),1)
  }
  g.revision++;g.change=randomUUID();
  if(store.social){
   let ok=false;
   for(let attempt=0;attempt<3&&!ok;attempt++){
    try{await store.social({op:'save',value:g});ok=true}
    catch{if(attempt===2){try{await restore()}catch{loaded=false}fail('storage')}}
   }
  }
  graph=g;
  if(op==='block'){
   if(parties.has(id)&&parties.get(id)===parties.get(key))remove(id);
   for(const [k,v] of [[id,key],[key,id]])if(invites.get(k)?.leader===v)invites.delete(k)
  }
  refresh()
 }
 function limit(id,key,op,ms){
  const stamp=id+'/'+key+'/'+op;
  if(throttle.get(stamp)>now())fail('slow');
  throttle.set(stamp,now()+ms)
 }
 function eligible(k,leader){
  return peers.has(k)&&!denied(k,leader)&&(!graph.prefs.includes(k)||edge(k,leader)?.friends)
 }
 function partyAssist(p,victim,w){
  const id=p.publicKeyId,party=parties.get(id);
  if(!party||!['arena','siege','tower'].includes(w.mode)||!peers.has(id)||peers.get(id).player()!==p||
     !peers.get(id).connected()||party.members.includes(victim.publicKeyId)||!w.players.includes(p)||w.mode==='siege'&&victim.team===p.team)return [];
  return party.members.map(k=>peers.get(k)).filter(c=>c&&c.room()===w&&c.connected()&&c.player()!==p&&
   w.players.includes(c.player())&&!c.player().spectator&&(w.mode!=='siege'||p.team===c.player().team)).map(c=>c.player())
 }
 async function launch(party){
  const c=party.check;
  if(!c||c.busy||c.yes.length+c.no.length<party.members.length)return;
  if(!c.yes.length){party.check=null;refresh();return}
  c.busy=true;
  const clients=c.yes.map(id=>peers.get(id));
  try{
   if(clients.some(p=>!p||p.mode()!=='city'))fail('city');
   const ok=await join(clients,c,()=>party.check===c&&c.yes.every((k,i)=>peers.get(k)===clients[i]&&clients[i].connected()));
   if(party.check===c){if(ok)party.check=null;else c.waiting=c.yes.length}
  }catch{party.check=null;for(const k of party.members)error(k,'city')}
  finally{c.busy=false;refresh()}
 }
 function action(id,b){
  if(!peers.has(id)||!b||typeof b.op!=='string')return;
  const op=b.op,key=byCode.get(b.tag),me=peers.get(id),party=parties.get(id);
  try{
   if(op==='state')return refresh([id]);
   if(op==='search'||op==='card'){
    const term=fold(b.name||'').slice(0,32);
    const found=key?[key]:[...directory].filter(([k,p])=>term&&(fold(p.name).includes(term)||fold(p.tag)===term)).map(([k])=>k).sort((a,b)=>Number(fold(directory.get(b).name)===term)-Number(fold(directory.get(a).name)===term));
    return send(id,{profiles:found.filter(k=>!denied(k,id)||edge(k,id).blocks.includes(id)).slice(0,24).map(k=>card(k,id))})
   }
   if(['privacy','request','accept','cancel','reject','unfriend','mute','unmute','block','unblock'].includes(op)){
    const job=saving.then(()=>relation(id,key,op));
    saving=job.catch(e=>error(id,e.message));return saving
   }
   if(!loaded)fail('storage');
   if(party?.check?.busy)fail('busy');
   if(op==='create')create(id);
   else if(op==='invite'){
    if(!key||id===key||!eligible(key,id)||parties.has(key))fail('unavailable');
    if(party&&party.leader!==id)fail('leader');
    if(party?.members.length>=5)fail('full');
    if(invites.get(key)?.until>now())fail('pending');
    limit(id,key,'invite',5000);
    invites.set(key,{leader:id,party:party||create(id),token:randomUUID(),until:now()+30000})
   }else if(op==='join'||op==='decline'){
    const i=invites.get(id);
    if(!i||b.token!==i.token||i.until<=now())fail('expired');
    invites.delete(id);
    if(op==='join'){
     if(party||i.party.leader!==i.leader||parties.get(i.leader)!==i.party||!eligible(id,i.leader)||i.party.members.some(k=>denied(id,k)))fail('unavailable');
     if(i.party.members.length>=5)fail('full');
     if(i.party.check)fail('busy');
     i.party.members.push(id);parties.set(id,i.party)
    }
   }else if(!party)fail('unavailable');
   else if(op==='leave')remove(id);
   else if(op==='chat'||op==='ping'){
    limit(id,'',op,700);
    const text=typeof b.text==='string'?b.text.replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,160):'';
    if(op==='chat'&&(!text||!require('./moderation.cjs')(text)))return;
    const p=me.player();
    for(const k of party.members)if(!muted(k,id)&&(op==='chat'||peers.get(k)?.room()===me.room()))
     send(k,{partyEvent:{tag:code(id),name:p.name,...(op==='chat'?{text}:{x:p.x,z:p.z})}});
    return
   }else if(op==='ready'||op==='stay'){
    const c=party.check;
    if(!c||c.token!==b.token||c.waiting||c.until<now()||c.yes.includes(id)||c.no.includes(id))fail('expired');
    if(op==='ready'&&me.mode()!=='city')fail('city');
    (op==='ready'?c.yes:c.no).push(id);launch(party)
   }else{
    if(party.leader!==id)fail('leader');
    if(op==='kick'||op==='transfer'){
     if(id===key||!party.members.includes(key))fail('member');
     if(op==='kick')remove(key);
     else{if(!peers.has(key))fail('unavailable');party.leader=key;party.check=null}
    }else if(op==='disband'&&b.confirm===true){for(const k of [...party.members])remove(k)}
    else if(op==='abort')party.check=null;
    else if(op==='rally'){
     if(party.check||me.mode()!=='city'||!['arena','siege'].includes(b.mode))fail('city');
     party.check={mode:b.mode,team:b.team===-1?-1:1,token:randomUUID(),yes:[id],no:party.members.filter(k=>k!==id&&peers.get(k)?.mode()!=='city'),until:now()+30000};
     launch(party)
    }else fail('unavailable')
   }
   refresh()
  }catch(e){error(id,e.message);refresh([id])}
 }
 function tick(){
  if(!loaded&&now()>=nextRetry)recover();
  let dirty=false;
  for(const [k,t] of offline)if(t<=now())remove(k),dirty=true;
  for(const [k,i] of invites)if(i.until<=now()||parties.get(i.leader)!==i.party||i.party.leader!==i.leader)invites.delete(k),dirty=true;
  for(const [k,t] of throttle)if(t<=now())throttle.delete(k);
  for(const party of new Set(parties.values())){
   const check=party.check;
   if(check?.waiting)launch(party);
   else if(check&&!check.busy&&check.until<=now()){
    check.no=party.members.filter(k=>!check.yes.includes(k));launch(party)
   }
   const health=party.members.map(k=>{
    const a=peers.get(k),p=a?.player();
    return p?[code(k),Math.ceil(p.hp*100/(p.maxHP||classes[p.c][2])),p.dead?'dead':a.mode()==='siege'?onDeck(p.x,p.z)?'bridge':Math.abs(p.x-Math.sign(p.z)*keepX)<34&&Math.abs(Math.abs(p.z)-gate)<23?'gate':'valley':a.mode()]:[code(k),0,'away']
   });
   const next=JSON.stringify(health);
   if(next!==party.last){party.last=next;for(const id of party.members)send(id,{partyHealth:health})}
  }
  if(dirty)refresh()
 }
 function groupSize(id){
  const peer=peers.get(id),party=parties.get(id);
  if(!peer||!party)return 1;
  let n=0;
  for(const key of party.members){
   const q=peers.get(key);
   if(q&&q.connected()&&q.room()===peer.room()&&(peer.mode()!=='siege'||q.player().team===peer.player().team))n++
  }
  return Math.max(1,n)
 }
 return {groupOf:id=>parties.get(id),groupSize,action,connect,disconnect,remember,refresh,tick,partyAssist,muted,ready,record,flush:()=>saving,view}
}
module.exports={social,code};

