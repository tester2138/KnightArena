const crypto=require('node:crypto');
const publicKey=crypto.createPublicKey({key:Buffer.from('MCowBQYDK2VwAyEA03wlLJyi5Qpnn5ZNQ0X4QfmHSFe8Dh48aT4YbxZC4X8=','base64'),format:'der',type:'spki'});
module.exports=function verifier(key=publicKey){
 const used=new Map();
 return function read(ticket){
  if(typeof ticket!=='string')return;
  const [data,sig,extra]=ticket.split('.');
  if(!data||!sig||extra!==undefined||!crypto.verify(null,Buffer.from(data),key,Buffer.from(sig,'base64url')))return;
  const profile=JSON.parse(Buffer.from(data,'base64url'));
  const now=Date.now();
  for(const [nonce,exp] of used)if(exp<=now)used.delete(nonce);
  if(profile.exp<=now||used.has(profile.nonce))return;
  used.set(profile.nonce,profile.exp);return profile
 }
}

module.exports.pulse=function(value,key=publicKey){
 const [time,sig,extra]=String(value||'').split('.');
 return !extra&&/^\d{13}$/.test(time)&&Math.abs(Date.now()-Number(time))<30000&&!!sig&&sig.length===86&&
  crypto.verify(null,Buffer.from('Dagger:admin:pulse:'+time),key,Buffer.from(sig,'base64url'))
};
