// Compile only static labels, never nicknames, messages from other players or HTML inputs.
const fs=require('node:fs');
const table=require('./locales.json');
const words=table.tr;
for(const [lang,list] of Object.entries(table)){
 if(list.length!==words.length||list.some(x=>!x||/[<>"]/.test(x)))throw Error('Invalid labels: '+lang)
}
const runtime=require('./i18n/build.cjs').core(false)+'\n'+fs.readFileSync(__dirname+'/language.js','utf8').replace('/*LOCALES*/null',()=>JSON.stringify(table));
function compile(s){
 return s.replace(/`[^`]*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g,lit=>{
  if(lit.startsWith('`')||lit==="'canvas'"||lit==="'pointercancel'")return lit;
  const t=lit.slice(1,-1);
  if(!words.some(k=>t.includes(k)))return lit;
  if(!/[\p{L}]/u.test(t))return lit;
  return 'kaText('+lit+')'
 })
}
module.exports={runtime,compile};
