// Isolated transport integration. Never use a deployment, user credentials or external storage.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const {createWorld,listen,connect}=require('./test-transport.cjs');
const {townPlan}=require('./town'),{classes}=require('./arena');
const origin='https://mobile.test',pair=crypto.generateKeyPairSync('ed25519');
const server=createWorld(origin,pair.publicKey,{
 load:async()=>({revision:0,np:0}),write:async()=>{}
});
const clients=[];
const read=file=>fs.readFileSync(file,'utf8');
function part(file,start,end){
 const s=read(file),i=s.indexOf(start),j=s.indexOf(end,i+1);
 assert(i>=0&&j>i,file);
 return s.slice(i,j)
}
// Reuse the shipping movement, touch and socket handlers. Only the surrounding UI is stubbed.
const source=['mobile.js','online.js','town-route.js','movement.js'].map(read).join('\n;')+
 part('town-ui.js','function townControl()', 'function townMessage(')+
 part('client.js','function enqueue(', 'function toggle(');
async function until(label,check){
 for(let i=0;i<500;i++){
  if(check())return;
  await new Promise(done=>setTimeout(done,30))
 }
 throw Error('Timeout: '+label)
}
async function join(name,c){
 const data=Buffer.from(JSON.stringify({name,id:name,c,nonce:crypto.randomUUID(),exp:Date.now()+60000})).toString('base64url');
 const ticket=data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url');
 const noop=()=>{},nodes={},ctx={
  classes,townPlan,siegePosition:require('./frontier').siegePosition,Atlas:require('./atlas'),applySiege:require('./wire').applySiege,
  performance,setTimeout,clearTimeout,setInterval,clearInterval,
  max:Math.max,hypot:Math.hypot,atan2:Math.atan2,time:0,
  daggerTouch:true,keys:{},panel:'',duel:null,summary:null,pursuit:{id:0},queue:[],target:0,drag:false,
  displayDialog:null,crossingGate:false,forgeOpen:()=>false,document:{},queuedDodge:false,
  protectedKeep:()=>false,dist:(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),choose:noop,
  sin:Math.sin,cos:Math.cos,steadyWalk:true,frameProbe:null,saving:false,location:{hash:'',replace:url=>ctx.redirect=url},
  poses:new Map(),ribbons:new Map(),attacks:{},townCopy:[],chats:[],
  $:id=>nodes[id]??={classList:{add:noop,remove:noop},firstElementChild:{style:{}}},find:id=>ctx.w.players.find(p=>p.id===id),
  socialPacket:noop,awardReceipts:noop,resetRoom:()=>ctx.stopPath(),prepareTown:noop,prepareValley:noop,prepareTerritories:noop,
  townBusy:noop,skillBelt:noop,events:noop,recoverSale:noop,clearFight:noop,follow:noop,
  syncWallet:v=>ctx.wallet=v,inTown:()=>ctx.w.mode==='city',townMessage:m=>ctx.chats.push(m.text),
  message:s=>{throw Error('Unexpected client message: '+s)},
  accountRequest:async b=>{assert.equal(b.action,'logout');ctx.logout=true},
  WebSocket:function(url){
   assert.equal(url,'ws://mobile.test');
   const s=ctx.socket=connect(server,origin);
   // ws implements the browser callbacks itself. Adapt only the memory transport.
   if(process.env.KA_TEST_TRANSPORT==='memory'){
    s.on('open',()=>s.onopen());
    s.on('message',data=>s.onmessage({data:data.toString()}));
    s.on('close',(code,reason)=>s.onclose?.({code,reason:String(reason)}));
   }
   return s
  }
 };
 clients.push(ctx);
 vm.runInNewContext(source+`
 function stopPath(){walkRoute=null}
 function shield(){
  const button={};bindAbility(button,5);button.onpointerdown({pointerId:3})
 }
 function stick(){
  pad.stick=1;
  $('stick').getBoundingClientRect=()=>({top:0,left:0,width:100,height:100});
  moveStick({pointerId:1,clientX:50,clientY:14});notifyInput()
 }
 `,ctx);
 await ctx.enterWorld('ws://mobile.test',ticket,{mode:'city'});
 assert(ctx.online&&ctx.kaReady&&ctx.me.name===name&&ctx.me.c===c);
 return ctx
}
const sees=(a,b)=>a.w.players.some(p=>p.id===b.uid&&p.name===b.me.name);
async function gate(a,mode){
 const g=townPlan.gates.find(v=>v.mode===mode);
 a.walkToGate(g);
 await until(mode+' walk',()=>townPlan.gateAt(a.me)===g);
 a.travelTo({mode,...(mode==='siege'?{team:1}:{})});
 await until(mode+' transfer',()=>a.w.mode===mode)
}
async function run(){
 await listen(server);
 const a=await join('ProbeOne',1),b=await join('ProbeTwo',2);
 await until('mutual visibility',()=>sees(a,b)&&sees(b,a));
 a.stick();
 await until('remote movement',()=>b.find(a.uid)?.run);
 a.endTouch({pointerId:1,type:'pointercancel'});
 await until('released stick',()=>!b.find(a.uid)?.run);
 a.sendTown('Meet at the gate');
 await until('city chat',()=>b.chats.includes('Meet at the gate'));
 for(const mode of ['siege','arena','duel']){
  await Promise.all([a,b].map(p=>gate(p,mode)));
  await until(mode+' mutual visibility',()=>sees(a,b)&&sees(b,a));
  if(mode==='arena'){
   a.shield();
   await until('remote shield',()=>b.find(a.uid)?.shield>0)
  }
  if(mode==='siege'){
   a.requestJump();
   await until('remote jump',()=>b.find(a.uid)?.air>0)
  }
  await Promise.all([a.exitWorld(),b.exitWorld()]);
  await until('return from '+mode,()=>a.inTown()&&b.inTown()&&sees(a,b)&&sees(b,a));
  console.log('Both clients entered and left',mode)
 }
 if(a.socket.terminate)a.socket.terminate();else a.socket.close();
 await until('disconnect',()=>!a.online&&a.$('error').textContent&&!sees(b,a));
 const next=await join('ProbeOne',1);
 await until('fresh connection',()=>sees(next,b)&&sees(b,next));
 assert.equal(b.w.players.filter(p=>p.name==='ProbeOne').length,1);
 await Promise.all([next.exitWorld(),b.exitWorld()]);
 await until('acknowledged exit',()=>[next,b].every(p=>p.logout&&p.redirect==='/'));
 console.log('Two clients: stick movement and release, city chat, shield, jump, dropped connection, fresh ticket, re-entry and exit OK',process.env.KA_TEST_TRANSPORT==='memory'?'memory':'loopback WebSocket')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 for(const p of clients)p.socket?.close();
 await server.shutdown()
});
