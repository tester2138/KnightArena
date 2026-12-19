// Keep the same cycle even when the closest fighters trade places mid-fight.
let cycle=[],tabUntil=-1;
function choose(next=false){
 // Track at most three candidates. Tie breaking is unchanged.
 const near=[],ranges=[];
 for(const q of w.players){
  if(q.id===uid||q.dead||q.peace||q.kind===2||me.team&&q.team===me.team||q.team&&protectedKeep(q))continue;
  const d=dist(me,q);
  if(w.war&&d>38||q.kind===3&&(!q.hp||d>=34))continue;
  let i=0;
  while(i<near.length&&(ranges[i]<d||ranges[i]===d&&near[i]<q.id))i++;
  if(i>=3)continue;
  for(let j=Math.min(near.length,2);j>i;j--){near[j]=near[j-1];ranges[j]=ranges[j-1]}
  near[i]=q.id;ranges[i]=d
 }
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
