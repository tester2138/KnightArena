// Status can renew or clear a cookie. Serialize writes behind it without
// blocking tab selection, typing or the first submit.
let pendingStatus;
async function request(action,body={}){
 if(busy)return;
 const checking=action==='status';
 if(!checking){
  busy=entry.inert=$('return').inert=true;
  statusLine.textContent=copy.busy;
 }
 try{
  if(!checking && pendingStatus)await pendingStatus;
  const response=await fetch('/api/account',{
   method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,...body}),signal:AbortSignal.timeout(25000)
  });
  const result=await response.json();
  if(checking)return response.ok?result:null;
  if(!response.ok){
   const message={
    401:copy.invalid||'Incorrect nickname or password.',
    409:copy.taken||'That nickname is taken. Try another or log in.',
    429:copy.limit||'Too many attempts. Try again in a minute.'
   };
   statusLine.textContent=(tr?result.error:message[response.status])||copy.error;
   return;
  }
  statusLine.textContent='';
  return result;
 }catch{if(!checking)statusLine.textContent=copy.error;}
 finally{if(!checking)busy=entry.inert=$('return').inert=false;}
}
$('switch').onclick=async()=>{
 const result=await request('logout');
 if(result?.active===false){
  entry.reset();profile(false);mode(false);nick.focus();
 }
};
async function restore(){
 if(busy||pendingStatus)return;
 pendingStatus=request('status');
 const result=await pendingStatus;
 pendingStatus=null;
 if(!busy && !registering)profile(result?.active===true);
}
restore();
// Back/forward cache must never restore the previous form values.
addEventListener('pagehide',()=>{
 nick.value=password.value=repeat.value='';
 $('remember').checked=false;
});
addEventListener('pageshow',event=>{if(event.persisted)restore();});
