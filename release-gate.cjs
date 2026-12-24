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
 const ref=await get(api+'git/ref/heads/staging');
 if(!ref.ok||(await ref.json()).object?.sha!==commit)throw Error('Staging ref has not passed for this SHA');
 if(!await successfulBuild(commit,get))throw Error('Protected staging branch has not passed its Vercel build');
 return 'protected staging via GitHub'
}
async function successfulBuild(commit,get){
 const checks=await get(api+'commits/'+commit+'/statuses?per_page=100');
 if(!checks.ok)throw Error('GitHub status history HTTP '+checks.status);
 // The combined status becomes pending as soon as main starts building.
 // Inspect the full history for this SHA. Keep only the newest status for
 // each project deployment and exclude this build, failures and other apps.
 const previous=new Map();
 for(const row of await checks.json()){
  if(!/^Vercel [–-] knightarena$/.test(row.context)||row.creator?.login!=='vercel[bot]')continue;
  const match=/^https:\/\/vercel\.com\/kerem-projects\/knightarena\/([a-zA-Z0-9]+)$/.exec(row.target_url);
  if(!match||'dpl_'+match[1]===process.env.VERCEL_DEPLOYMENT_ID)continue;
  if(!previous.has(match[1]))previous.set(match[1],row.state)
 }
 return [...previous.values()].includes('success')
}
module.exports=verifyRelease;
if(require.main===module){
 const {VERCEL_ENV,VERCEL_GIT_COMMIT_REF:branch,VERCEL_GIT_COMMIT_SHA:commit}=process.env;
 // Diagnose access to the status history during previews, before promotion.
 const prior=process.env.VERCEL_GIT_PREVIOUS_SHA;
 if(VERCEL_ENV==='preview'&&branch==='staging'&&/^[a-f0-9]{40}$/.test(prior||'')){
  successfulBuild(prior,path=>fetch(path,{redirect:'error',signal:AbortSignal.timeout(6000)}))
   .then(ok=>console.log('Previous staging history verified:',ok,prior))
   .catch(e=>console.warn('Preview status check unavailable',e.message))
 }
 if(VERCEL_ENV==='production'){
  if(branch!=='main')throw Error('Only main may ship');
  verifyRelease(commit).then(source=>console.log('Staging verified',source,commit))
   .catch(e=>{console.error(e.message);process.exitCode=1})
 }
}
