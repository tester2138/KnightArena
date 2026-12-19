// One queue per world. Snake draft by current rating, no simulated participants.
function draft(r){
 const m=r.w.contest;
 if(r.size!==6||m.start!=null)return;
 m.start=r.w.time+5;
 const order=[...r.w.players].sort((a,b)=>b.rating-a.rating);
 order.forEach((p,i)=>{
  p.team=[1,-1,-1,1,1,-1][i];p.lane=Math.floor(i/2)-1;
  r.game.spawn(p)
 })
}
function conclude(r,side,reason,award){
 const m=r.w.contest;
 if(m.done||m.start==null)return;
 m.done=true;m.side=side;m.reason=reason;
 r.game.clearPending();
 for(const p of r.w.players)p.run=false;
 award({type:'rank',side,users:r.w.players.map(p=>({...p.profile,team:p.team}))})
}
function advance(r,dt,award){
 const w=r.w,m=w.contest;
 if(m.done||m.start==null||w.time<m.start){
  w.time+=dt;r.inputsCleared=true;
  for(const k of Object.keys(r.inputs))delete r.inputs[k];
  return
 }
 r.game.tick(dt,r.inputs);
 m.blue=m.red=0;
 for(const p of w.players)if(p.team===1)m.blue+=p.kills;else m.red+=p.kills;
 if(Math.max(m.blue,m.red)>=9||w.time-m.start>=180)conclude(r,Math.sign(m.blue-m.red),'score',award)
}
module.exports={draft,conclude,advance}
