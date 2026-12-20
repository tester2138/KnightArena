// Deterministic, read-only diagnostics. No request body, accounts, tickets or storage.
const {open,credit,quote,purchase,settlement,rankings,self}=require('../kp');
const Atlas=require('../atlas'),wire=require('../wire'),{townPlan}=require('../town');
const profile={name:'Fixture',c:3},fresh=(np=0)=>open({revision:0,np},profile,1);
const set=setNo=>({scope:'SET',setNo}),item=itemId=>({scope:'ITEM',itemId});
const play=(a,ms)=>credit(a,1000,1000+ms,a.seq+1);
const grant=(a,amount)=>settlement(a,{status:'confirmed',id:'test',amount});
module.exports=(req,res)=>{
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
 res.status(200).json({version:37,scope:'isolated',result})
}
