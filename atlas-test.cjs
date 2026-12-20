const assert=require('node:assert/strict');
const check=require('./api/atlas-check');
let complete=false;
check({},{
 setHeader(){},
 status(code){assert.equal(code,200);return this},
 json({version,scope,result}){
  assert.equal(version,38);assert.equal(scope,'isolated');
  assert(Object.keys(result).length>=61);
  assert.deepEqual(Object.keys(result).filter(id=>result[id]!==true),[]);
  console.log(Object.keys(result).length,'isolated KP checks passed');
  complete=true
 }
}).then(()=>assert(complete));
process.on('beforeExit',()=>assert(complete));
