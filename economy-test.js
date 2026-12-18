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
assert.equal(p.np,0);
kill(p,other);assert.equal(other.np,0);assert.equal(p.np,3);
kill(p,bot);assert.equal(p.np,6);
kill(p,dummy);assert.equal(p.np,6);assert.equal(p.kills,2);
other.dead=0;kill(other,p);assert.equal(p.np,5);assert.equal(other.np,3);
assert(!g.buy(p,32));assert.equal(p.np,5);
assert(g.buy(p,6));assert.equal(p.np,2);assert.equal(p.score,5);
assert(g.buy(p,0));assert(g.buy(p,6));assert.equal(p.np,2);
assert(!g.buy(p,-1));assert(!g.buy(p,36));assert(!g.buy(p,'6'));
const next=g.add('Ada',3,0,JSON.parse(JSON.stringify(p)));
assert.equal(next.np,0);assert.equal(next.score,0);assert.equal(next.gear[0],6);
assert.deepEqual(wardrobe({owned:[6],gear:[30,6]}).gear,[0,1,2,3,4,5]);
assert.equal(catalog.length,36);
for(let c=0;c<4;c++){
 const player=g.add('Test',c);
 const before=JSON.stringify(player);
 for(const item of catalog){
  player.np=item.price;
  assert(g.buy(player,item.id));assert.equal(player.np,0);
  assert.equal(player.gear[item.slot],item.id)
 }
 assert.equal(new Set(player.owned).size,36);
 const {gear,owned,skin,...combat}=player;
 assert.deepEqual({...combat,...wardrobe()},JSON.parse(before))
}
const h=world();h.w.players.length=0;
const source=h.add('S',0);
for(let k of [0,1,2]){let t=h.add('T',1,k);t.hp=1;t.peace=0}
h.w.players[2].guardian=true;h.cast(source,6);h.tick(contactDelay(0,6),{});assert.equal(source.np,6);assert.equal(source.kills,2);
console.log('OK: PvP, bot, training, multiple kills, death floor, duplicate and invalid buys, gear persistence, 30 items × 4 classes')
