'use strict';
const w=require('../../wildlands'), atlas=require('../../atlas'), arena=require('../../arena'), hunts=require('./hunts.cjs');
const num=n=>n.toLocaleString('en-US');
const idx=n=>String(n).padStart(2,'0');
const clip=(id,label)=>`<figure><video poster="/landing/media/${id}-960.webp" width="1920" height="1080" controls muted playsinline preload="none" aria-label="${label}" src="/landing/media/${id}.mp4"></video><figcaption>${label}</figcaption><div class="assets"><a download="Dagger-Online-${id}.jpg" href="/landing/media/${id}.jpg">Still · JPG</a><a download="Dagger-Online-${id}.mp4" href="/landing/media/${id}.mp4">Clip · MP4</a></div></figure>`;
const tool=(name,heading,html)=>`<section class="lab" data-lab="${name}"><div class="eyebrow">Field notes</div><h2>${heading}</h2>${html}</section>`;
function chart(id=0){
 const line=w.paths.map(path=>`<polyline points="${path.join(' ')}"/>`).join('');
 const xs=Array.from({length:201},(_,i)=>i*2-200),river=xs.map(x=>[x,w.bank(x)]).concat(xs.reverse().map(x=>[x,-w.bank(x)]));
 return `<div class="atlas"><svg role="img" aria-label="Twin Waters with red castle at top left, blue castle at bottom right and five crossings" viewBox="-210 -210 420 420">
 <rect x="-200" y="-200" width="400" height="400" fill="#102629" stroke="#846c45"/>
 <g stroke="#345052" stroke-width=".6">${[-150,-100,-50,0,50,100,150].map(x=>`<path d="M${x} -200v400M-200 ${x}h400"/>`).join('')}</g>
 <g stroke="#a18c67" stroke-width="1.5" fill="none">${line}</g>
 <g fill="#1c5465" stroke="#52888e"><polygon points="${river.join(' ')}"/>${w.lakes.map(([x,y,rx,ry])=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('')}</g>
 ${w.bridges.map(x=>`<rect x="${x-4}" y="-13" width="8" height="26" fill="#dfbd84"/>`).join('')}
 <g font-size="11" text-anchor="middle" font-weight="bold"><text x="-146" y="-162" fill="#ff9784">RED</text><text x="146" y="170" fill="#88c8ff">BLUE</text>
 ${w.beasts.map(b=>`<g transform="translate(${b.x} ${b.z})" data-spot="${b.id}" class="${id===b.id?'lit':''}"><circle r="12"/><text y="4">${idx(b.id)}</text></g>`).join('')}</g></svg></div>`
}
function diagram(p,echo){
 const boss={beast:p.b.id,x:0,z:0,hp:50,maxHP:100},target={x:0,z:12,team:1};
 const {zones}=w.pattern(boss,target,1,[target],echo);
 const rings=zones.map(([x,y,r,h])=>`<circle cx="${x}" cy="${y}" r="${(r+h)/2}" fill="none" stroke-width="${r-h}"/>`).join('');
 return `<figure><svg role="img" aria-label="${echo?p.echo:p.move} impact pattern. Hazard zones shown in coral." viewBox="-36 -36 72 72">
 <g fill="none" stroke="#344749" stroke-width=".16">${[5,10,15,20,25,30,35].map(r=>`<circle r="${r}"/>`).join('')}<path d="M0 -36v72M-36 0h72"/></g>
 <g stroke="#ed775e" opacity=".75">${rings}</g>
 <path d="M0 -1.8 1.8 0 0 1.8 -1.8 0Z" fill="#ffe2a3" stroke="#161414" stroke-width=".35"/>
 <circle cy="12" r="1.25" fill="#81f5f2" stroke="#071619" stroke-width=".4"/></svg><figcaption>${echo?'02　'+p.echo:'01　'+p.move}</figcaption></figure>`
}
const roles=['Warrior','Assassin','Archer','Mage'];
const styles=['Front line','Close range','Long range','Area control'];
const badges=['Brief shield','Low-health bonus','Distance bonus','Health recovery'];
const rows=(values)=>`<div class="rows">${values.map(([k,v])=>`<div><strong>${k}</strong><span>${v}</span></div>`).join('')}</div>`;
function heroSkills(i){
 const fourth=['Charge to the target','Close the gap','Root and poison','Freeze and slow'][i];
 const types=['Start a chain',i===0?'Sweep nearby enemies':'Build a chain','Slow the target',fourth,'Area finisher','Guard and recover','Heavy finisher'];
 return tool('abilities','Seven skills, one rotation',`<p>Numbers show base damage before critical hits, chains and shields. Timings measure the delay from cast to impact.</p>${rows(types.map((s,k)=>[idx(k+1)+'　'+s,k===5?'Up to 115 HP restored':arena.damage[i][k]+' damage　·　'+Math.round(arena.contactDelay(i,k)*1000)+' ms']))}`)
}
function build(p){
 if(p.b)return tool('hunt','Read the two attacks',`<div class="pair">${diagram(p,false)}${diagram(p,true)}</div><p class="key">Gold diamond = boss · Blue dot = target · Coral = danger. Rings are 5 metres apart. Both examples place one hunter 12 metres from the boss. In battle the second warning can shift as you move.</p>
 <div class="locate">${chart(p.b.id)}<div><div class="eyebrow">Twin Waters　/　${idx(p.b.id)}</div><h3>${p.zone}</h3><p>The gold marker shows ${p.label} on the ${p.b.z>0?'blue':'red'} side of the river. The nearest crossing along the river is the ${['western outer','western inner','central','eastern inner','eastern outer'][w.bridges.indexOf(w.bridges.reduce((a,b)=>Math.abs(a-p.b.x)<Math.abs(b-p.b.x)?a:b))]} bridge.</p>
 ${rows([['Final hit',p.b.kp+' KP'],['Eligible assist','1 KP'],['Second pattern begins',num(p.b.hp/2)+' HP']])}</div></div>`);
 if(roles.includes(p.label))return heroSkills(roles.indexOf(p.label));
 const number=(label,value,name)=>`<label>${label}<input type="number" name="${name}" value="${value}" min="0" max="100000000" step="1" inputmode="numeric"></label>`;
 const range=(name,min,max,v,label)=>`<label>${label}<input type="range" min="${min}" max="${max}" value="${v}" name="${name}"></label>`;
 const calc=(html,answer)=>`<form class="calc">${html}<output aria-live="polite">${answer}</output></form>`;
 switch(p.path){
 case 'world-map':return tool('map','Find a boss in Twin Waters',`<div class="locate">${chart(1)}<div><p>Select a hunt to highlight its location. The gold bars mark bridges.</p><div class="pins">${hunts.map(q=>`<button data-pin="${q.b.id}" data-zone="${q.zone}" aria-pressed="${q.b.id===1}">${idx(q.b.id)}　${q.label}</button>`).join('')}</div><output>01　Elarion · Jade Grove</output></div></div>`);
 case 'world-bosses':return tool('bestiary','The ten of Twin Waters',`<p>Open any entry to check its two main attacks. KP values are for the final hit.</p><div class="beasts">${hunts.map(q=>`<details><summary><img loading="lazy" src="/landing/art/${q.img}.jpg" width="112" height="63" alt=""><span>${q.label}<small>${q.zone}</small></span><b>${q.b.kp} KP</b></summary><p>${num(q.b.hp)} HP · ${q.move} → ${q.echo}</p><p>${q.intro}</p></details>`).join('')}</div>`);
 case 'gameplay':return tool('films','From the courtyard to the river',`<div class="films">${clip('duel','Duel • Watch the distance between the two fighters.')+clip('arena','Arena • Check which players approach from the edges.')+clip('bridge','World PvP • Watch the group advance across the bridge.')}</div>
 <section class="press"><div class="eyebrow">For creators and editors</div>
 <h3>Dagger Online media kit</h3>
 <p>Download a full-size screenshot or gameplay clip above for your coverage. All three fights were captured in Dagger Online.</p>
 <p><strong>Game summary</strong> · Dagger Online is a browser MMORPG where players can duel one on one, enter a free-for-all Arena or form a party of five to fight over bridges and hunt ten bosses in Twin Waters.</p>
 <p>Official website · <a href="/">daggeronline.com</a></p></section>`);
 case 'classes':return tool('roster','Compare all four classes',rows(roles.map((r,i)=>[r+' · '+num(arena.classes[i][2])+' HP',styles[i]+'　/　'+badges[i]]))+'<p>Each bonus applies to a successful boosted finisher. Skill 6 lets every class guard a hit.</p>');
 case 'kill-points':return tool('kp','Calculate your battle KP',calc(number('PvP kills',2,'kills')+number('Assists',4,'assists')+`<label>Boss final hit<select name="boss"><option value="0">None</option>${hunts.map(q=>`<option value="${q.b.kp}">${q.label} · ${q.b.kp} KP</option>`).join('')}</select></label>`,'10 KP earned')+'<p>Try one battle with up to one boss final hit. This calculator uses your example numbers only.</p>');
 case 'world-pvp':return tool('bridges','Plan your hunt bonus',calc(range('ordinary',0,4,1,'Ordinary bridges')+'<label><input type="checkbox" name="star" checked> Hold the starred bridge</label>','1 ordinary + star · 12% extra boss damage'));
 case '1v1-duels':return tool('ring','How much room is left?',calc(range('elapsed',0,70,35,'Seconds in the round'),'35 seconds · 17 m radius')+'<div class="ring" aria-hidden="true"><i></i></div>');
 case 'party-guide':return tool('party','Split the credit',calc(range('players',2,5,3,'Eligible party members including you'),'3 players · 3 KP for you + 1 KP for each of 2 teammates')+'<p>Example for one enemy player you defeat while your party is in the same battle.</p>');
 case 'gear-and-cosmetics':return tool('gear','Complete your first set','<p>Check the pieces you own to see what it would cost to finish the set.</p>'+calc(['Weapon','Armor','Wings','Cape','Crown','Aura'].map((s,i)=>`<label><input type="checkbox" name="item" value="${atlas.catalog[6+i].price}"> ${s} · ${atlas.catalog[6+i].price} KP</label>`).join(''),'1,000 KP remaining'));
 case 'rankings-and-levels':return tool('levels','Find your next milestone',calc(number('Lifetime KP',350,'points')+`<input type="hidden" name="levels" value="${atlas.levels}">`,'Level 4 · 300 KP to level 5'));
 case 'skill-combos':return tool('combo','Try a three-hit chain',`<p>Choose two different starters and a finisher. Assume every hit lands within the time window.</p><div class="pins">${[1,2,3,5,7].map(n=>`<button data-skill="${n}">${n}　${n<4?'Starter':'Finisher'}</button>`).join('')}<button data-skill="0">Reset</button></div><output>Pick a starter</output>`);
 case 'pvp-controls':return tool('keys','Keyboard reference',rows([['W A S D','Move'],['Q / E','Turn'],['Z / Tab','Nearest rival / cycle'],['C','Toggle target lock'],['Shift / Space','Dodge / jump'],['1 – 7','Use a skill'],['I','Open inventory in the city']]));
 case 'mobile-browser':return tool('touch','Two-thumb practice',rows([['Left thumb','Hold the stick to move sideways.'],['Right thumb','Drag clear space to keep the gate centred.'],['In battle','Hold the basic attack while moving.']])+clip('archer','Movement drill • Follow the Archer’s aim as the camera turns.'));
 case 'beginners-guide':return tool('city','Your first lap of Dawnwatch',rows([['Blue gate','Duel · First to two rounds'],['Gold gate','Arena · Free-for-all'],['Red gate','World PvP · Two opposing sides'],['Green shop sign','Arven · Preview equipment']])+'<p>Select a destination sign to walk toward it. Move manually to change direction. Near Arven, press R or select the merchant to speak.</p>');
 case 'arena-pvp':return tool('choice','Chase or turn?',`<p>The Archer is almost down and the Mage has marked your path. Choose a response.</p><details><summary>Chase the Archer</summary><p>Check the edge of the spell first. Going around it gives the Archer time to get away but keeps your guard available for the next fight.</p></details><details><summary>Turn on the Mage</summary><p>Leave the marked area and switch targets. Try to land two quick hits before the Mage can open up the distance again.</p></details>`);
 case 'browser-mmorpg':return tool('start','Pick your first battle',rows([['One opponent','Duel · Best of three'],['A crowded fight','Arena · Watch every angle'],['A party objective','World PvP · Hold bridges and hunt bosses']])+clip('bridge','World PvP • A party advances along a contested crossing.'));
 default:throw Error('Missing module '+p.path)
 }
}
module.exports={build,roles,styles,idx,clip,num};

