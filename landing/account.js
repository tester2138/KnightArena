async function request(action,body={}){
 if(busy)return;
 busy=true;
 entry.inert=$('return').inert=true;
 statusLine.textContent=action==='status'?'':copy.busy;
 try{
  const response=await fetch('/api/account',{
   method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,...body}),signal:AbortSignal.timeout(25000)
  });
  const result=await response.json();
  if(!response.ok){
   const message={
    401:'Incorrect nickname or password.',
    409:'That nickname is taken. Try another or log in.',
    429:'Too many attempts. Try again in a minute.'
   };
   statusLine.textContent=(tr?result.error:message[response.status])||copy.error;
   return;
  }
  statusLine.textContent='';
  return result;
 }catch{statusLine.textContent=copy.error;}
 finally{busy=entry.inert=$('return').inert=false;}
}
$('switch').onclick=async()=>{
 const result=await request('logout');
 if(result?.active===false){
  entry.reset();profile(false);mode(false);nick.focus();
 }
};
async function restore(){
 const result=await request('status');
 profile(result?.active===true);
}
restore();
// Back/forward cache must never restore the previous form values.
addEventListener('pagehide',()=>{
 nick.value=password.value=repeat.value='';
 $('remember').checked=false;
});
addEventListener('pageshow',event=>{if(event.persisted)restore();});
