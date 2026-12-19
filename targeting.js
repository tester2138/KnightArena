// Keep the same cycle even when the closest fighters trade places mid-fight.
let cycle=[],tabUntil=-1;
function choose(next=false){
 const near=w.players.filter(q=>q.id!==uid&&!q.dead&&!q.peace&&q.kind!==2&&(!w.war||dist(me,q)<=38)&&(!me.team||q.team!==me.team)&&(!q.team||!protectedKeep(q))&&(q.kind!==3||q.hp>0&&dist(me,q)<34))
  .sort((a,b)=>dist(me,a)-dist(me,b)||a.id-b.id).slice(0,3).map(q=>q.id);
 if(!next||!near.length){tabUntil=-1;target=near[0]||0;return}
 if(time>tabUntil||!cycle.includes(target)){
  const first=me.threatTime>0&&near.includes(me.threat)?me.threat:near[0];
  cycle=[first,...near.filter(id=>id!==first)];
  target=target===first&&pursuit.id===first&&cycle.length>1?cycle[1]:first
 }else{
  const i=cycle.indexOf(target);
  const order=cycle.slice(i+1).concat(cycle.slice(0,i));
  cycle=order.filter(id=>near.includes(id)).concat(near.filter(id=>id!==target&&!order.includes(id)));
  if(near.includes(target))cycle.push(target);
  target=cycle[0]
 }
 tabUntil=time+2
}
