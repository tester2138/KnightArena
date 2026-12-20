'use strict';
require('./build');
const http=require('node:http'),{randomUUID}=require('node:crypto'),fs=require('node:fs');
const {world}=require('./arena'),game=world(),w=game.w,clients=new Map(),inputs={};
const page=fs.readFileSync(__dirname+'/KnightArena.html');
function tick(){
 for(const [token,c] of clients){
 let idle=Date.now()-c.last;
 if(idle>350)delete inputs[c.p.id];
 if(idle>15000){clients.delete(token);w.players=w.players.filter(q=>q!==c.p)}
 }
 if(clients.size)game.tick(1/40,inputs)
}
function handle(path,b){
 if(path==='/join'){
 if(clients.size>=20||!Number.isInteger(b.c)||b.c<0||b.c>3)return;
 let p=game.add(String(b.name).replace(/[&<>"']/g,'').slice(0,16)||'Gezgin',b.c);
 game.spawn(p);let token=randomUUID();clients.set(token,{p,last:Date.now()});
 return {token,id:p.id,w:{...w,events:[]}}}
 let c=clients.get(b.token);if(!c||path!=='/sync')return;
 let a=b.input,p=c.p;
 if(!a||![a.x,a.z,a.yaw].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))return;
 c.last=Date.now();
 inputs[p.id]={x:a.x,z:a.z,yaw:a.yaw,k:a.k??inputs[p.id]?.k,id:a.id};
 if(Number.isInteger(b.buy))game.buy(p,b.buy);
 return {...w,events:w.events.filter(e=>e.n>b.seq)}
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method==='GET'&&['/','/arena'].includes(req.url)){
 if(req.url==='/'){res.writeHead(302,{Location:'/arena'});return res.end()}
 res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(page)}
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)){res.writeHead(403);return res.end()}
 try{let s='';for await(let part of req){s+=part;if(s.length>2048)throw Error()}
 let data=handle(req.url,JSON.parse(s));if(!data)throw Error();
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 catch{res.writeHead(400);res.end()}
});
if(require.main===module){
 const port=Number(process.env.PORT)||8080;
 server.listen(port,process.argv.includes('--lan')?'0.0.0.0':'127.0.0.1',()=>{
 console.log('Dagger Online http://127.0.0.1:'+port+'/arena');
 if(process.argv.includes('--lan'))for(let list of Object.values(require('os').networkInterfaces()))for(let n of list)if(!n.internal&&n.family==='IPv4')console.log('LAN http://'+n.address+':'+port+'/arena');
 setInterval(tick,25)})}
module.exports={handle,tick};
