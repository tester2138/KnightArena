'use strict';
// Repeat each order in isolation, through the actual shop session and a clean re-open.
const {session}=require('./kp-session'),K=require('./kp'),A=require('./atlas'),{townPlan}=require('./town');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const expected=[0,1000,1600,2500,4000,6300,10000,16000,25000,40000,63000];
const forge=fs.readFileSync(__dirname+'/forge.js','utf8');
const verify=vm.runInNewContext('(wallet,pick,buySet,useLegacy,q)=>{'+
 forge.slice(forge.indexOf('const planNow='),forge.indexOf('const pendingKey='))+
 forge.slice(forge.indexOf('function validOffer'),forge.indexOf('function shopReply'))+
 'return validOffer(q)}',{Atlas:A,catalog:A.catalog});
async function run(){
 const rows=[],profile={name:'Fixture',c:3},board={set(){},remove(){}};
 for(let t=1;t<=10;t++)for(let slot=0;slot<=6;slot++){
  const set=slot===6,pick=t*6+slot%6,n=set?expected[t]:expected[t]*[20,24,22,10,10,14][slot]/100;
  const seed=K.open({revision:0,np:0},profile);
  seed.wallet=seed.lifetime=seed.play=100000;
  let saved={revision:1,kp:seed},reply;
  const store={write:async(id,v)=>{saved=structuredClone(v)}};
  const open=()=>session(store,board,'fixture',profile,saved,e=>{if(e.shop)reply=e.shop});
  const ledger=open();ledger.attach({...townPlan.vendor},{mode:'city'});
  const b={requestId:'repeat-0001',useLegacy:false,catalogVersion:'ka4',expectedVersion:seed.version,...(set?{scope:'SET',setNo:t}:{scope:'ITEM',itemId:pick})};
  ledger.operation({...b,op:'quote'});assert.equal(reply.status,'quote');
  const q=reply,shown=A.offer(K.self(seed),pick,set,false).total;
  assert(verify(K.self(seed),pick,set,false,q));
  assert(!verify(K.self(seed),pick,set,false,{...q,total:'0'}));
  const order={...b,op:'commit',quoteId:q.quoteId};
  ledger.operation(order);await ledger.cut();await ledger.close();
  const back=open();back.operation(order);assert.equal(reply.status,'applied');
  assert.equal(back.state.receipts.length,1);
  const receipt=back.state.receipts[0];
  const delta=seed.wallet-back.state.wallet;
  for(const v of [shown,+q.total,+reply.spent,receipt.total,delta])assert.equal(v,n);
  assert(q.missing.every(id=>back.state.owned.includes(id)&&back.state.gear[id%6]===id));
  rows.push([t,set?'set':pick,n,shown,+q.total,receipt.total,delta,back.state.wallet,back.state.receipts.length]);
  await back.close()
 }
 return rows
}
if(require.main===module)run().then(rows=>{
 if(process.argv.includes('--csv'))console.log(['set,item,expected,clientPlan,quote,receipt,walletDelta,reopened,receiptCount',...rows.map(row=>row.join(','))].join('\n'));
 else console.log('OK 60 items and 10 full sets, browser quote validation, one receipt, restored balance and gear')
}).catch(e=>{console.error(e);process.exitCode=1})
