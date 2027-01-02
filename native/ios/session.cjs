// CI-only loopback origin for the native simulator. No real accounts, KP or remote writes.
'use strict';
const fs=require('node:fs'),https=require('node:https'),crypto=require('node:crypto');
const assert=require('node:assert/strict'),WS=require('ws');
const dir=process.argv[2],origin='https://127.0.0.1:18443',socket='wss://127.0.0.1:18443';
assert(process.env.GITHUB_ACTIONS==='true' && dir);
const read=file=>fs.readFileSync(file,'utf8');
const mobile=read('dist/mobile.html'),game=read('dist/game.html');
assert(mobile.includes('const preview=false;') && game.includes('window.arenaSocket="wss://127.0.0.1"'));
assert(!game.includes('onrender.com'));
const pair=crypto.generateKeyPairSync('ed25519');
// Observe the fixture sockets without changing the game server or its timeouts.
const Server=WS.WebSocketServer;
WS.WebSocketServer=class extends Server{
 constructor(options){
  super(options);
  this.on('connection',(ws,req)=>{
   const label=req.headers['x-fixture-peer']?'peer':'simulator';
   let last=Date.now(),gap=0,count=0,peak=0;
   const recent=[];
   ws.on('message',()=>{
    const now=Date.now();
    gap=Math.max(gap,now-last);last=now;count++;
    while(recent.length&&recent[0]<=now-1000)recent.shift();
    recent.push(now);peak=Math.max(peak,recent.length)
   });
   ws.on('error',e=>console.log('Fixture transport error',label,e.code));
   ws.on('close',code=>console.log('Fixture socket closed',label,{code,count,gap,peak,idle:Date.now()-last}))
  })
 }
};
const createWorld=require('../../world-server');
WS.WebSocketServer=Server;
const world=createWorld(origin,pair.publicKey,{
 load:async()=>({revision:0,np:0}),write:async()=>{}
});
function ticket(name){
 const data=Buffer.from(JSON.stringify({id:name,name,c:1,test:true,exp:Date.now()+60000,nonce:crypto.randomUUID()})).toString('base64url');
 return data+'.'+crypto.sign(null,Buffer.from(data),pair.privateKey).toString('base64url')
}
const cookie='__Host-probe='+crypto.randomBytes(24).toString('hex');
let active=true,joins=0,reported=false,heard=false,filtered=true,session;
let opponent,screen=Promise.withResolvers(),sendPeer,friendAccepted=false,partyJoined=false;
const expected=['support','covered','city','chat','report','invitations','social','tower','arena','siege','duel','match','arena','drop','retry','covered','returned','logout'];
const server=https.createServer({key:read(dir+'/server.key'),cert:read(dir+'/server.pem')},async(req,res)=>{
 const path=req.url.split('?')[0];
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Security-Policy',"default-src 'self' data: blob: 'unsafe-inline'; connect-src 'self' "+socket);
 const json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))};
 if(req.method==='POST'){
  assert.equal(req.headers.origin,origin);
  let raw='';for await(const chunk of req)raw+=chunk;
  const b=JSON.parse(raw);
  if(path==='/walk'){console.log('Walking',JSON.stringify(b));return json({})}
  if(path==='/probe'){
   console.log('Simulator:',b.step,b.detail||'');
   assert.equal(b.step,expected.shift());
   if(b.step==='covered')screen.resolve();
   if(b.step==='invitations'){
    assert.match(b.detail,/^[A-F0-9]{12}$/);
    sendPeer({social:{op:'request',tag:b.detail}});
    sendPeer({social:{op:'invite',tag:b.detail}})
   }
   if(b.step==='social'){
    // The simulator reports over HTTP. Its independent peer receives the
    // two acknowledgements over a different TLS stream, in either order.
    const until=Date.now()+10000;
    while(!(friendAccepted&&partyJoined)&&Date.now()<until)
     await new Promise(resolve=>setTimeout(resolve,50));
    assert(friendAccepted&&partyJoined,'Missing peer confirmation '+JSON.stringify({friendAccepted,partyJoined}));
    console.log('Native friend and party invitations confirmed by both peers')
   }
   if(b.step==='duel')opponent.start();
   if(b.step==='match'){
    await opponent.finish(b.detail);
    console.log('Duel winner and round scores agree on the simulator and the independent peer')
   }
   if(b.step==='drop'){assert(session);session.destroy()}
   if(b.step==='logout'){
    assert(!active&&joins===2&&reported&&heard&&filtered);
    console.log('Two secure sessions, peer chat and filtering, report, four transfers, interruption and logout OK');
    return process.exit(0)
   }
   return json({})
  }
  assert.equal(path,'/api/account');
  console.log('Session fixture:',b.action);
  if(b.action==='status'){
   if(active)res.setHeader('Set-Cookie',cookie+'; Secure; HttpOnly; Path=/; SameSite=Lax');
   else assert(!req.headers.cookie?.includes(cookie));
   return json({active})
  }
  assert(active&&req.headers.cookie?.includes(cookie));
  if(b.action==='roster')return json({active:true,account:'Pilot',slots:[1,null,null]});
  if(b.action==='resume'){
   assert(b.slot===0&&b.account==='Pilot');
   joins++;
   // Keep authentication pending long enough to expose a premature fade.
   await screen.promise;
   screen=Promise.withResolvers();
   return json({name:'Pilot',c:1,ticket:ticket('Pilot')})
  }
  if(b.action==='report'){
   assert(/^[0-9A-F]{12}$/.test(b.tag)&&b.reason==='spam'&&b.details==='fixture');
   reported=true;return json({receipt:'test-receipt'})
  }
  assert.equal(b.action,'logout');active=false;
  res.setHeader('Set-Cookie','__Host-probe=; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  return json({active:false})
 }
 if(path==='/mobile.html'||path==='/game'){
  // Cold simulator launch precedes the first request. Never reset the session deadline on reload.
  if(launchTimer){
   clearTimeout(launchTimer);
   launchTimer=null;
   setTimeout(()=>{throw Error('Native session timeout before '+expected[0])},420000);
  }
  console.log('Native page',path);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  const page=path==='/game'?game.replace('"wss://127.0.0.1"','"'+socket+'"'):mobile;
  return res.end(page.replace('</html>','<script src="/probe.js"></script></html>'))
 }
 if(path==='/probe.js'){
  res.setHeader('Content-Type','application/javascript');
  return res.end(read('native/ios/probe.js'))
 }
 if(/^\/(?:[a-f0-9]{20}\.bin|hunt-plates\/[a-zA-Z0-9_-]+\.webp|dagger-\d+\.png|landing\/media\/flame\.jpg)$/.test(path)&&fs.existsSync('dist'+path)){
  res.setHeader('Content-Type',path.endsWith('.bin')?'application/octet-stream':path.endsWith('.webp')?'image/webp':path.endsWith('png')?'image/png':'image/jpeg');
  return fs.createReadStream('dist'+path).pipe(res)
 }
 res.writeHead(404);res.end()
});
server.on('upgrade',(req,s,head)=>{
 if(!req.headers['x-fixture-peer'])session=s;
 world.emit('upgrade',req,s,head)
});
server.listen(18443,'127.0.0.1',()=>{
 const peer=new WS(socket,{ca:read(dir+'/ca.pem'),origin,headers:{'x-fixture-peer':'1'}});
 opponent=require('./partner.cjs')(message=>peer.send(JSON.stringify(message)));
 sendPeer=msg=>peer.send(JSON.stringify(msg));
 peer.on('open',()=>peer.send(JSON.stringify({ticket:ticket('Partner'),socialVersion:1,catalog:require('../../atlas').version,mode:'city'})));
 peer.on('message',raw=>{
  const packet=JSON.parse(raw);
  opponent.receive(packet);
  if(packet.social){
   if(packet.social.people.some(p=>p.name==='Pilot'&&p.friend))friendAccepted=true;
   if(packet.social.party?.members.some(p=>p.name==='Pilot'))partyJoined=true
  }
  if(packet.w)fs.writeFileSync(dir+'/ready','ok');
  if(packet.chat?.name==='Pilot'){
   if(packet.chat.text==='https://example.invalid')filtered=false;
   if(packet.chat.text==='Ready'){
    heard=true;peer.send(JSON.stringify({chat:'Confirmed'}))
   }
  }
 });
 peer.on('close',code=>{throw Error('Partner disconnected '+code)});
 setInterval(()=>{if(peer.readyState===1)peer.send(JSON.stringify({input:{x:0,z:0,yaw:0}}))},400)
});
let launchTimer=setTimeout(()=>{throw Error('Simulator did not open the game')},420000);
