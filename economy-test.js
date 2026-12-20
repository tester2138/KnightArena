const assert=require('node:assert/strict');
const {world,catalog,wardrobe,contactDelay}=require('./arena');
const g=world();g.w.players.length=0;
const p=g.add('Ada',0),other=g.add('Efe',2),bot=g.add('Onyx',3,1),dummy=g.add('Talim',0,2);
// Keep bots stationary during the contact interval.
bot.guardian=true;
function kill(a,b){
 a.lock=a.cd[0]=a.peace=0;b.hp=1;b.dead=b.peace=0;
 g.cast(a,0,b.id);g.tick(contactDelay(a.c,0),{});
 assert.equal(b.hp,0)
}
const kp=require('./kp'),deaths=[];
g.bind(p,'Ada');g.bind(other,'Efe');g.onDeath(ev=>deaths.push(ev));
kill(p,other);kill(p,bot);kill(p,dummy);assert.equal(p.kills,2);
g.spawn(other);other.x=p.x;other.z=p.z;kill(other,p);assert.equal(p.score,5);assert.equal(other.score,3);
assert.deepEqual(deaths.map(e=>e.rewards[0].id),['Ada','Ada','Efe']);
const awards=deaths.slice(0,2).map(e=>({...e,...e.rewards[0]}));
let a=kp.rewards(kp.open({np:0,revision:0},{name:'Ada',c:0}),awards);
assert.equal(a.wallet,6);assert.equal(kp.rewards(a,awards),a);
assert(!g.buy(p,6));assert.throws(()=>kp.purchase(a,kp.quote(a,{scope:'ITEM',itemId:6}),'insufficient'));
a=kp.open({np:3,revision:0},{name:'Ada',c:0});
const quote=kp.quote(a,{scope:'ITEM',itemId:6,useLegacy:true});a=kp.purchase(a,quote,'buy');
assert.equal(a.wallet,0);assert.equal(kp.purchase(a,quote,'buy'),a);
assert(!g.buy(p,-1));assert(!g.buy(p,66));assert(!g.buy(p,'6'));
const next=g.add('Ada',0,0,a);assert.equal(next.score,0);assert.equal(next.gear[0],6);
assert.deepEqual(wardrobe({owned:[6],gear:[30,6]}).gear,[0,1,2,3,4,5]);
assert.equal(catalog.length,66);
for(let c=0;c<4;c++){
 const player=g.add('Test',c);
 const before=JSON.stringify(player);
 for(const item of catalog){
  if(item.tier)player.owned.push(item.id);
  assert(g.buy(player,item.id));assert(!('np'in player));
  assert.equal(player.gear[item.slot],item.id)
 }
 assert.equal(new Set(player.owned).size,66);
 const {gear,owned,skin,...combat}=player;
 assert.deepEqual({...combat,...wardrobe()},JSON.parse(before))
}
const h=world();h.w.players.length=0;
const source=h.add('S',0);
for(let k of [0,1,2]){let t=h.add('T',1,k);t.hp=1;t.peace=0}
h.w.players[2].guardian=true;h.cast(source,6);h.tick(contactDelay(0,6),{});assert.equal(source.score,6);assert.equal(source.kills,2);
console.log('OK: PvP, bot, training, multiple kills, death floor, duplicate and invalid buys, gear persistence, 60 items × 4 classes')
