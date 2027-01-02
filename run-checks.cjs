'use strict';
const {spawnSync}=require('node:child_process');
if(!require('node:fs').existsSync(__dirname+'/dist/game.html'))require('./web-build');
const checks=[
 "hunt-gallery-test.cjs","hunt-rig-test.cjs","hunt-test.cjs","hunt-race-test.cjs","tower-test.cjs",
 "admin/test.cjs","admin/metrics-test.cjs","admin/load-test.cjs",
 "landing/guides/test.cjs",
 "encounters-test.cjs","open-world-test.cjs","footpaths-test.cjs",
 "pace-test.cjs","receipts40-test.cjs","network40-test.cjs","fellowship-test.cjs","catalog40-test.cjs",
 "regalia-test.cjs","hero-materials-test.cjs","boss-rewards-test.cjs","staging-test.cjs","landing-test.cjs",
 "native/test.cjs","realm-test.cjs","store-test.cjs","movement-test.cjs",
 "realtime-test.js",
 "siege-stream-test.js",
 "siege-pacing-test.cjs",
 "display-test.cjs",
 "frame-control-test.cjs",
 "targeting-test.js",
 "pursuit-test.js",
 "world-test.js",
 "siege-test.js",
 "citadel-test.js",
 "landscape-test.cjs",
 "arts-test.js",
 "session-test.cjs",
 "bridge-test.cjs",
 "clash-test.cjs",
 "town-test.cjs",
 "town-geometry-test.cjs",
 "town-route-test.cjs",
 "settlement-test.js",
 "siege-latency-test.js",
 "journal-test.cjs",
 "atlas-test.cjs",
 "mobile-test.js",
 "mobile-online-test.cjs",
 "locale-test.js",
 "loading-test.cjs",
 "actor-stream-test.cjs",
 "grip-test.js",
 "economy-test.js"
];
const results=[];
for(const file of checks){
 const start=Date.now();
 const run=spawnSync(process.execPath,[file],{cwd:__dirname,stdio:'inherit',timeout:90000});
 results.push({file,ms:Date.now()-start,status:run.error?.code||run.signal||run.status});
 if(run.error||run.status!==0)process.exitCode=1
}
console.table(results);
