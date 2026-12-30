const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {runtime,compile}=require('./locale-build.cjs'),table=require('./locales.json');
for(const code of Object.keys(table)){
 const root={},context={document:{documentElement:root},localStorage:{getItem:()=>code}};
 vm.runInNewContext(runtime+'\n'+fs.readFileSync('atlas.js','utf8')+'\n'+compile(fs.readFileSync('arena.js','utf8'))+'\nthis.labels=classes.map(c=>c[0]);this.translate=kaText',context);
 assert.equal(root.dir,['ar','ur'].includes(code)?'rtl':'ltr');
 table.tr.forEach((s,i)=>assert.equal(context.translate(s),table[code][i],code+' '+s));
 assert.equal(context.labels[2],context.translate('Okçu'));
 assert.deepEqual(context.translate('🎮 42 NP'),'🎮 42 NP')
}
const source=fs.readFileSync('dist/game.html','utf8');
for(const [,script] of source.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
assert(!/captureFrame|inspectHands|photoMode|KeyP"|KeyO'|id="photo"|bindDirector|handView\(/.test(source));
assert(!/solo=1|Play solo|Leaving resets|NP and items reset on exit|Oturumluk NP|Alımlar oturumluk/.test(source));
assert(source.includes('const net=true;')&&source.includes('packet.saved===true'));
console.log('OK online only, legacy translations, classes, RTL, controls and bundle syntax')

const {markets,packs}=require('./i18n/build.cjs');
const tags=Object.keys(markets);
assert.equal(tags.length,50);
assert.equal(new Set(tags.map(tag=>tag.split('-')[0])).size,43);
const read=file=>fs.readFileSync(file,'utf8');
const snippet=(file,end)=>read(file).split(end)[0];
const rows=snippet('lobby.js','function syncTrial')+'\n'+snippet('town-ui.js','let touring')+'\n'+snippet('display.js','let displayDialog');
const program=new vm.Script(runtime+'\n'+read('atlas.js')+'\n'+compile(read('arena.js'))+'\nthis.skills=classes.flatMap(c=>c[5]);\n'+rows+'\nthis.ui=kaUI;this.rows=[words,townCopy,displayLabels];this.market=kaMarket;this.code=kaLocale;this.t=kaText');
for(const tag of tags){
 const root={},store=new Map(),context={document:{documentElement:root},navigator:{languages:[tag]},localStorage:{
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
 },Option:class{constructor(label,value){Object.assign(this,{label,value})}}};
 program.runInNewContext(context);
 assert.equal(root.lang,tag);
 assert.equal(root.dir,['ar','he','ur'].includes(tag)?'rtl':'ltr');
 const {ui,code}=context;
 assert(packs[code]&&ui.login&&ui.nick&&ui.secret&&ui.register&&ui.play&&ui.restart&&ui.error&&ui.invalid,tag);
 const choices=[];
 const select={add:o=>choices.push(o),replaceChildren(){},setAttribute(){}};
 context.kaPicker(select,context.kaSave);
 assert.equal(choices.length,51);assert.equal(select.value,'');
 select.value=tag;select.onchange();assert.equal(store.get('ka.locale'),tag);
 select.value='';select.onchange();assert(!store.has('ka.locale'));
 for(const row of context.rows)assert(row.every(s=>s&&!s.includes('undefined')),tag);
 assert.equal(context.skills.length,28);
 assert.deepEqual([...context.skills],table[code]?table[code].slice(89,117):[...ui.skills]);
 for(const key of ['menu','history','pending','buy','assist','party','friends','skill','cancel','confirm'])assert(ui[key],tag+' '+key);
 if(!table[code]){
  assert.equal(context.t('Okçu'),ui.archer);
  assert.equal(context.t('Mağaza'),ui.shop);
  assert.equal(context.rows[0][4],ui.duel);
  assert.equal(context.rows[1][3],ui.city);
  assert.equal(context.rows[2][0],ui.settings)
 }
 if(code!=='tr'&&code!=='en')assert(packs[code].payout,tag);
 const page=read('dist/lang/'+tag+'.html');
 assert(page.includes('lang="'+tag+'"')&&page.includes('data-market="'+tag+'"'));
 assert.equal((page.match(/hreflang=/g)||[]).length,51);
 assert(page.includes('href="https://daggeronline.com/lang/'+tag+'.html"'));
 assert.equal(page.includes('noindex'),source.includes('connect-src'));
}
const match=vm.runInNewContext(runtime+';preferredLanguage',{document:{documentElement:{}}});
for(const [tag,want] of Object.entries({'zh_HK':'zh-Hant','zh-TW':'zh-Hant','zh-Hans-HK':'zh-Hans','zh-Hant-CN':'zh-Hant',
 'zh-CN':'zh-Hans','zh':'zh-Hans','nb-NO':'no','nn':'no','iw-IL':'he','in-ID':'id','es-AR':'es-MX',
 'fr-BE':'fr-FR','EN_gb':'en-GB','pt':'pt-BR','pt-AO':'pt-PT','de-AT':'de-DE','zz':'en-US'})){
 assert.equal(match(null,[tag]),want,tag)
}
assert.equal(match('garbage',['xx','ja-JP']),'ja');
assert.equal(match('fr-CA',['ja']),'fr-CA');
console.log('All 50 locales, device matching, native names, persistence, game tables, RTL and localized landing pages passed');
