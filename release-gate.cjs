'use strict';
// The production builder has no write credentials. A promoted SHA must already
// be deployed to the test domain. Never follow redirects back to production.
const url='https://knightarena.vercel.app/release.json';
const api='https://api.github.com/repos/tester2138/KnightArena/';
async function verifyRelease(commit,request=fetch){
 if(!/^[a-f0-9]{40}$/.test(commit||''))throw Error('Missing release SHA');
 const get=path=>request(path,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(9000)});
 const res=await get(url+'?build='+commit);
 if(res.ok){
  const stage=await res.json();
  if(stage.environment!=='staging'||stage.branch!=='staging'||stage.commit!==commit)
   throw Error('The test domain is not serving this staging commit');
  return 'staging manifest'
 }
 // Vercel Authentication can protect previews. Do not use a bypass token.
 // In that case require the same branch head AND this project's successful CI.
 if(![401,403].includes(res.status)&&!([302,307].includes(res.status)&&
   /^https:\/\/vercel\.com\//.test(res.headers.get('location')||'')))
  throw Error('Staging manifest HTTP '+res.status);
 const [ref,checks]=await Promise.all([get(api+'git/ref/heads/staging'),get(api+'commits/'+commit+'/status')]);
 if(!ref.ok||!checks.ok)throw Error('Cannot verify the protected staging deployment');
 const status=await checks.json();
 const vercel=status.statuses.find(s=>/^Vercel [–-] knightarena$/.test(s.context));
 if((await ref.json()).object?.sha!==commit||vercel?.state!=='success')
  throw Error('Protected staging branch has not passed its Vercel build');
 return 'protected staging via GitHub'
}
module.exports=verifyRelease;
if(require.main===module){
 const {VERCEL_ENV,VERCEL_GIT_COMMIT_REF:branch,VERCEL_GIT_COMMIT_SHA:commit}=process.env;
 if(VERCEL_ENV==='production'){
  if(branch!=='main')throw Error('Only main may ship');
  verifyRelease(commit).then(source=>console.log('Staging verified',source,commit))
   .catch(e=>{console.error(e.message);process.exitCode=1})
 }
}
