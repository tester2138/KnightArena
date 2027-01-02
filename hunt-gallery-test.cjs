// Exercise the guide's actual rendering and event handlers without accounts or sockets.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const HuntItems=require('./hunt-items'),Atlas=require('./atlas'),Spire=require('./tower'),Wilds=require('./wildlands');
const gallery=fs.readFileSync('hunt-gallery.js','utf8');
function test(kaLocale){
 const nodes=new Map();
 function element(){
  return {value:'',dataset:{},classList:{remove(){},toggle(){}},style:{setProperty(){}},
   children:[],append(...els){for(const e of els)nodes.set(e.id,e)},showModal(){this.open=true},
   querySelector(){return null},querySelectorAll(){return []},setAttribute(){},removeAttribute(){}}
 }
 const $=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)};
 const document={createElement:element,body:element()};
 const ctx={$,document,kaLocale,Spire,Wilds,HuntItems,Atlas,me:{c:3},wallet:{owned:[0,1]},
  daggerHunt:{owned:()=>false},huntTint:()=>'',inTown:()=>false,forgeOpen:()=>false,
  stopOrbit(){},phone:false,panel:null,marching:false,houseName:t=>'House '+t,cost:n=>n+' KP',
  skinTitle:(i,c)=>i.looks[c].displayNameKey};
 vm.runInNewContext(gallery,ctx);
 const rail=$('lgRail'),portrait=$('lgPortrait'),specs=$('lgSpecs');
 Object.defineProperty(rail,'innerHTML',{set(value){
  this.html=value;this.children=Array.from(value.matchAll(/data-card="/g),element)
 }});
 $('lootCompass').onclick();
 const select=(id,value)=>{$(id).value=String(value);$(id).onchange();return rail.children.length};
 const seek=i=>$('lgSeek').oninput({target:{value:i}});
 const cards=()=>Array.from(rail.html.matchAll(/aria-label="([^"]+?) · [^"]+"><div>(.*?)<\/div>/g),m=>[m[1],m[2]]);
 for(let c=0;c<4;c++){
  assert.equal(select('lgClass',c+1),95);
  const codes=new Set(cards().map(x=>x[0]));
  for(const e of HuntItems.all)assert.equal(codes.has(e.code),e.c<0||e.c===c);
  for(const [i,[code,art]] of cards().entries()){
   seek(i);
   assert.ok(portrait.innerHTML.includes(art),code);
   const drop=HuntItems.byCode.get(code);
   if(drop)assert.equal(ctx.lootGuide.thumbnail(code),art);
   else assert.equal(ctx.lootGuide.storeArt(Atlas.catalog[parseInt(code.slice(1))],c),art);
   assert.equal(portrait.innerHTML.includes('id="lgTry"'),drop?.slot!==-1);
   assert.doesNotMatch(art,/NaN|undefined|Infinity/);
  }
  for(let part=0;part<6;part++){
   assert.equal(select('lgType',6+part),10);
   for(const [i,[code,art]] of cards().entries()){
    seek(i);assert.ok(portrait.innerHTML.includes(art),code)
   }
  }
  select('lgType',0);
  assert.equal(select('lgMode',5),2);
  assert.equal(select('lgMode',4),60);
  select('lgMode',0)
 }
 assert.equal(select('lgClass',5),53);
 assert.equal(select('lgClass',0),221);
 const all=cards(),frames=new Set();
 assert.equal(new Set(all.map(x=>x[0])).size,221);
 function check(art){
  const path=/url\((hunt-plates\/\w+\.webp)\)/.exec(art)?.[1];
  assert.ok(path&&fs.existsSync(path),art);
  assert.doesNotMatch(art,/NaN|undefined|Infinity|svg/);
  const coords=art.slice(art.indexOf('background-image'));
  assert.ok(!frames.has(coords),'Repeated image '+art);
  frames.add(coords)
 }
 for(const [i,[code,art]] of all.entries()){
  check(art);seek(i);assert.ok(portrait.innerHTML.includes(art),code);
  const info=specs.innerHTML;
  assert.doesNotMatch(info.replace(/<[^>]+>/g,''),/\bHP\b|Kilitli|Locked|undefined|%/i);
  const e=HuntItems.byCode.get(code);
  if(e){
   assert.ok(info.includes(e.enemy));
   assert.ok(info.includes(e.source.startsWith('tower')?'Tower':e.source.startsWith('trial')?'Trial':'World PvP'));
   assert.equal((info.match(/data-part=/g)||[]).length,e.pair?7:0);
   if(code==='C07'){assert.match(info,/Solvane · Tower/);assert.match(info,/Eclipse Throne/)}
  }
 }
 for(let i=0;i<6;i++){
  assert.equal(select('lgType',6+i),40);
  for(const [code,art] of cards()){
   assert.ok(HuntItems.byCode.get(code).pair);check(art)
  }
 }
 assert.equal(frames.size,461);
 select('lgType',0);$('lgSearch').value='Solvane';$('lgSearch').oninput();
 assert.equal(rail.children.length,2);
 console.log(kaLocale,'221 guide cards, 240 separate armor views, four class filters and shared items verified');
 return frames
}
if(require.main===module){test('tr');test('en')}
module.exports=test;
