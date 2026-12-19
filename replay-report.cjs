// Read only completed runs. Restrict to one experiment/log and matching builds.
const fs=require('node:fs');
const rows=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(x=>x.startsWith('{')).map(JSON.parse);
const suites=[];let test;
for(const r of rows){
 if(r.boot!==undefined)test={meta:r,rows:[]};
 if(r.name&&test)test.rows.push(r);
 if(r.done&&test){suites.push(test);test=null}
}
function q(a,p){
 if(!a.length)return null;
 return +a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1].toFixed(3)
}
function summary(list){
 const ms=list.flatMap(x=>x.intervals);
 const result={n:ms.length,p50:q(ms,.5),p95:q(ms,.95),p99:q(ms,.99),
  over33:ms.filter(v=>v>33).length,over50:ms.filter(v=>v>50).length,
  errors:list.filter(x=>x.error!==0).length};
 for(const key of ['cpu','actors','flags','hud','finish','shadow','scene','post','bytes','indices','indexWrites']){
  result[key]=[0,1].map(j=>q(list.map(x=>x.stat[key]?.[j]).filter(Number.isFinite),.5))
 }
 return result
}
for(const route of ['before','after']){
 const group=suites.filter(t=>t.meta.route===route&&!t.meta.auto&&!t.meta.rotate);
 for(const rate of new Set(group.map(t=>t.meta.rate))){
  const tests=group.filter(t=>t.meta.rate===rate);
  for(const mode of ['compare','timing','long']){
   const long=mode==='long';
   const runs=tests.filter(t=>t.rows.length&&mode===(t.meta.timing?'timing':t.rows[0].check.length===0?'long':'compare'));
   if(!runs.length)continue;
   const frames=runs.flatMap(t=>t.rows);
   console.log(JSON.stringify({route,rate,long,mode,runs:runs.length,bootMedian:q(runs.map(t=>t.meta.boot),.5),seconds:frames.at(-1).seconds,overall:summary(frames),
    scenes:Object.fromEntries([...new Set(frames.map(r=>r.name))].map(name=>[name,summary(frames.filter(r=>r.name===name))]))}))
  }
 }
}
