const fs=require('node:fs');
const markets=require('./markets.json');
const {keys,translations}=require('./labels.json');
const names=Object.fromEntries(Object.entries(markets).map(([k,v])=>[k,v.name]));
const packs={};
for(const [code,groups] of Object.entries(translations)){
 const pack=packs[code]={};
 for(const [name,row] of Object.entries(groups)){
  if(row.length!==keys[name].length||row.some(value=>!value||/[<>"|]/.test(value)))throw Error(code+' invalid '+name);
  if(name==='skills'){pack.skills=row;continue}
  row.forEach((value,i)=>pack[keys[name][i]]=value)
 }
}
packs['pt-PT*']={mismatch:'As palavras-passe não coincidem',invalid:'Nome ou palavra-passe incorretos',error:'Falha na ligação',secret:'Palavra-passe',again:'Confirmar palavra-passe',remember:'Manter sessão iniciada neste dispositivo',logout:'Terminar sessão',delete:'Eliminar conta',help:'Privacidade e apoio'};
packs['es-MX*']={nick:'Nombre de jugador',again:'Confirma tu contraseña'};
packs['fr-CA*']={nick:'Nom de joueur',help:'Confidentialité et soutien'};
function core(entry){
 const data=entry?Object.fromEntries(Object.entries(packs).map(([code,row])=>[code,Object.fromEntries(Object.entries(row).filter(([key])=>keys.entry.includes(key)||keys.status.includes(key)||['kill','assist','payout'].includes(key)))])):Object.fromEntries(Object.entries(packs).map(([code,{payout,...ui}])=>[code,ui]));
 return fs.readFileSync(__dirname+'/core.js','utf8').replace('/*LANGUAGES*/null',()=>JSON.stringify(names)).replace('/*PACKS*/null',()=>JSON.stringify(data))
}
module.exports={core,packs,markets};
