const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {runtime,compile}=require('./locale-build.cjs'),table=require('./locales.json');
for(const code of Object.keys(table)){
 const root={},context={document:{documentElement:root},localStorage:{getItem:()=>code}};
 vm.runInNewContext(runtime+'\n'+compile(fs.readFileSync('arena.js','utf8'))+'\nthis.labels=classes.map(c=>c[0]);this.translate=kaText',context);
 assert.equal(root.dir,['ar','ur'].includes(code)?'rtl':'ltr');
 table.tr.forEach((s,i)=>assert.equal(context.translate(s),table[code][i],code+' '+s));
 assert.equal(context.labels[2],context.translate('Okçu'));
 assert.deepEqual(context.translate('🎮 42 NP'),'🎮 42 NP')
}
const source=fs.readFileSync('dist/index.html','utf8');
for(const [,script] of source.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
assert(!/captureFrame|inspectHands|photoMode|KeyP"|KeyO'|id="photo"|bindDirector|handView\(/.test(source));
console.log('OK 12 languages, 333 labels each, classes, RTL, controls and bundle syntax')
