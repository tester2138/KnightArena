'use strict';
const crypto=require('node:crypto');
const {readHistory,report}=require('./history.cjs');
const H=3600000;
let recent,loading;
async function pulse(env,request=fetch){
 if(!loading)loading=fetchPulse(env,request).finally(()=>{loading=null});
 return loading
}
async function fetchPulse(env,request){
 if(recent&&Date.now()-recent.at<12000)return recent;
 const time=Date.now();
 const key=crypto.createPrivateKey({key:Buffer.from(env.ARENA_SIGNING_KEY,'base64'),format:'der',type:'pkcs8'});
 const sig=crypto.sign(null,Buffer.from('Dagger:admin:pulse:'+time),key).toString('base64url');
 const r=await request('https://knightarena-kul-hisari.onrender.com/admin-pulse',{headers:{'X-Dagger-Pulse':time+'.'+sig},
  cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6500)});
 if(!r.ok)throw Error('World unavailable');
 const s=await r.json();
 if(Math.abs(Date.now()-s.at)>90000||s.version!==1||!Number.isSafeInteger(s.online)||!Number.isSafeInteger(s.active)||s.active>s.online||!Number.isFinite(s.at))throw Error('Missing counters');
 return recent=s
}
async function support(db,now){
 async function scan(prefix,deadlines=false){
  let cursor,count=0,oldest=0,soon=0,overdue=0;
  do{
   const result=await db.list({prefix,access:'private',limit:500,cursor});
   for(const b of result.blobs){
    const at=new Date(b.uploadedAt).getTime();
    count++;if(!oldest||at<oldest)oldest=at;
    if(deadlines&&now-at>=30*86400000)overdue++;
    else if(deadlines&&now-at>=27*86400000)soon++
   }
   cursor=result.hasMore?result.cursor:null;
   if(count>=5000)break
  }while(cursor);
  return {count,oldest,soon,overdue,limited:!!cursor}
 }
 const [reports,deletions,pending]=await Promise.all([scan('support/reports/'),scan('support/deletion/',true),scan('combat/pending/')]);
 return {reports,deletions,pending}
}
function demos(now){
 const h=Math.floor(now/H),hours={};
 for(let i=0;i<24*40;i++){
  const hour=h-i,online=15+Math.round((Math.sin((hour%24-13)*Math.PI/12)+1)*16)+i%6;
  const active=Math.round(online*.72),paid=i%5?0:1000,earned=active*38,spent=i%3?400:800;
  const n={online:online*3600,active:active*3600,seconds:3600,peak:online+9,maxActive:active+4,earned,spent,loaded:paid,net:earned+paid-spent,
   pvp:active,bot:6,partyAssist:3,directAssist:15,hunts:4,sales:2,loads:paid?1:0,refunds:0,restored:0,
   sessions:16+i%10,drops:1,mode_siege:online*1600,mode_arena:online*900,mode_city:online*800,mode_duel:online*300,
   device_web:online*2000,device_ios:online*1000,device_android:online*600,
   entries_siege:10,entries_duel:2,entries_arena:6,entries_city:25,loaded_google:paid,step:6,
   ['boss'+(1+i%10)]:1,['boss'+(1+i%10)+'KP']:30,['boss'+(1+i%10)+'Shares']:3,
   item6:2,price6:400,...(spent>400?{item12:1,price12:400}:{})};
  for(let j=0;j<4;j++){n['classSec'+j]=2400+j*320;n['classKP'+j]=Math.round(earned/4);n['partySec'+(j+1)]=3100;n['partyKP'+(j+1)]=Math.floor(earned/4)}
  const ids=Array.from({length:active+25},(_,j)=>String((j+hour)%220));
  const fresh=[String(hour)];if(i%2)ids.push(String(hour-24),String(hour-168),String(hour-720));
  hours[hour]={hour,n,edges:{[hour+'-0']:[5000,5000+n.net]},sets:{newJoin:fresh,newBattle:i%3?fresh:[],active:[...ids,...fresh],fresh,joined:ids,battle:ids.slice(4),weapons:ids.slice(2,3),buyers:ids.slice(0,2),reached:[hour+'-0']},seconds:{[hour+'-0']:1800+i%500}}
 }
 return report({hours,at:now-60000},null,now)
}
async function insights(action,db,env,preview,now){
 if(action==='support')return preview?{support:{reports:{count:3},deletions:{count:1,soon:1,overdue:0},pending:{count:0}}}:{support:await support(db,now)};
 if(action==='history')return {history:preview?demos(now):await readHistory(db,now)};
 if(preview)return {pulse:{version:1,at:now,online:48,active:35,modes:{city:{online:12,active:5},arena:{online:9,active:7},duel:{online:4,active:4},siege:{online:22,active:18},trial:{online:1,active:1}},devices:{web:25,ios:13,android:10},sent:now-60000,step:4,skips:1,over:0,failed:0,queue:0,lost:0}};
 return {pulse:await pulse(env).catch(()=>null)}
}
module.exports={insights,support,pulse,demos};
