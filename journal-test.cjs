const assert=require('node:assert/strict'),KP=require('./kp');
const {standings}=require('./kp-session');
async function run(){
 let row={kp:KP.open({np:0},{name:'Hero',c:1}),revision:0};
 const batch=n=>({key:String(n),at:n,events:[{room:'room',order:n,killId:'kill'+n,at:n,rewards:[{id:'Hero',amount:3,reason:'kill'}]}]});
 const calls=[],settled=[];
 const store={
  load:async()=>structuredClone(row),
  write:async(id,next)=>{assert.equal(id,'Hero');row=structuredClone(next)},
  journal:async({op,batch:b,cursor})=>{
   if(op==='restore'){
    calls.push(cursor);
    return cursor==='page2'?{rows:[batch(1)]}:{rows:[batch(2)],cursor:'page2'}
   }
   assert.equal(op,'done');settled.push(b.key);return {}
  }
 };
 const j=require('./battle-journal')(store,standings({}));
 await j.flush();
 assert.deepEqual(calls,[undefined,'page2']);assert.deepEqual(settled,['1','2']);
 assert.equal(row.kp.wallet,6);assert.equal(row.revision,2);
 console.log('Recovery orders pending batches across storage pages');
}
run();
