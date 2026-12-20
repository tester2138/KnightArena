'use strict';

const A=require('./atlas'),K=require('./kp'),assert=require('node:assert/strict');
const sets=[0,1000,1600,2500,4000,6300,10000,16000,25000,40000,63000];
const price=i=>sets[Math.floor(i/6)]*[20,24,22,10,10,14][i%6]/100;
const old=i=>[3,6,9,4,5,7][i%6]*[0,1,2,4,7,11][Math.floor(i/6)];
const fresh=(np,wallet)=>{const a=K.open({revision:0,np},{name:'Test',c:2});a.wallet=a.lifetime=wallet;a.play=wallet-np;return a};
const item=itemId=>({scope:'ITEM',itemId}),set=setNo=>({scope:'SET',setNo});
let offers=0,purchases=0,limits=0;
for(const n of [0,1,2,3,4,6,9,11,12,21,32,33,34,52,68,85,500]){
 for(let t=1;t<=10;t++)for(let mask=0;mask<64;mask++){
  const a=fresh(n,100000),ids=Array.from({length:6},(_,j)=>t*6+j);
  for(let i=0;i<6;i++)if(mask&(1<<i))a.owned.push(ids[i]);
  for(const sel of [set(t),...ids.map(item)]){
   const m=(sel.itemId?[sel.itemId]:ids).filter(i=>!a.owned.includes(i));
   const base=K.quote(a,sel);
   assert.deepEqual(base.missing,m);assert.deepEqual(base.costs,m.map(price));
   const opts=[];
   function visit(j,total,used,key,costs){
    if(j===m.length){opts.push({total,used,key,costs});return}
    const id=m[j],r=old(id);
    visit(j+1,total+price(id),used,key,[...costs,price(id)]);
    if(used+r<=n)visit(j+1,total+r,used+r,key+String(id).padStart(2,'0'),[...costs,r])
   }
   visit(0,0,0,'',[]);
   const want=opts.sort((a,b)=>a.total-b.total||a.used-b.used||a.key.localeCompare(b.key))[0];
   const q=want.used?K.quote(a,{...sel,useLegacy:true}):base;
   assert.equal(q.total,want.total);assert.equal(q.old,want.used);assert.deepEqual(q.costs,want.costs);
   offers++;if(!m.length)continue;
   const b=K.purchase(a,q,'order');assert(K.valid(b));
   assert.equal(b.wallet,a.wallet-q.total);assert.equal(b.remaining,n-want.used);
   assert.equal(b.receipts[0].total,want.total);assert.deepEqual(b.receipts[0].lines.map(r=>r.price),want.costs);
   assert.equal(K.purchase(b,q,'order'),b);purchases++;
   for(const balance of [0,base.total-1,base.total,base.total+1]){
    const copy={...a,wallet:balance,play:balance,lifetime:balance,M:0,remaining:0};
    const offer=K.quote(copy,sel);
    if(balance<base.total)assert.throws(()=>K.purchase(copy,offer,'limit'),/funds/);
    else assert.equal(K.purchase(copy,offer,'limit').wallet,balance-base.total);
    limits++
   }
  }
 }
}
assert.equal(offers,76160);assert.equal(purchases,43350);
const s=fresh(85,108),q=K.quote(s,{...item(30),useLegacy:true}),next=K.purchase(s,q,'old');
assert.equal(q.total,33);assert.equal(next.wallet,75);assert.equal(next.remaining,52);
assert.equal(K.quote(s,item(30)).total,1260);
assert.throws(()=>K.quote(fresh(32,108),{...item(30),useLegacy:true}),/legacy/);
const free=fresh(33,2033);assert.equal(K.purchase(free,K.quote(free,item(36)),'save').remaining,33);
// Only this isolated process extends the catalog to exercise future capacity.
for(let id=66;id<108;id++)A.catalog.push({id,price:1,enabled:true});
const bag=n=>{const b=fresh(0,100000);b.owned=Array.from({length:n},(_,i)=>i);return b};
const full=bag(99),last=K.quote(full,item(99)),rival=K.quote(full,item(100));
const purchased=K.purchase(full,last,'last');
assert.equal(purchased.owned.length,100);assert.throws(()=>K.purchase(purchased,rival,'race'),/expired/);
assert.throws(()=>K.quote(purchased,item(100)),/capacity/);
assert.equal(K.purchase(purchased,K.quote(purchased,item(1)),'equip').wallet,purchased.wallet);
const nearly=bag(98);
nearly.owned.splice(9,2,99,100);
assert.equal(K.purchase(nearly,K.quote(nearly,set(1)),'two').owned.length,100);
nearly.owned.splice(8,1,101);assert.equal(A.offer(nearly,6,true).extra,1);
assert.throws(()=>K.quote(nearly,set(1)),/capacity/);
assert(K.open({kp:bag(101)},{c:2}).review);
console.log({offers,purchases,limits,capacity:100,legacy:[next.wallet,next.remaining]});
