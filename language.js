// Locale data is embedded at build time. Only developer-authored text is translated.
const kaLocales=/*LOCALES*/null;
const kaLanguages={tr:'Türkçe',en:'English',ar:'العربية',zh:'简体中文',hi:'हिन्दी',es:'Español',fr:'Français',bn:'বাংলা',pt:'Português',ru:'Русский',ur:'اردو',id:'Bahasa Indonesia'};
function preferredLanguage(saved,preferences){
 const supported=code=>Object.hasOwn(kaLanguages,code);
 if(supported(saved))return saved;
 for(const tag of preferences){
  const code=tag.toLowerCase().split(/[-_]/)[0];
  if(supported(code))return code
 }
 return 'en'
}
let savedLocale;
try{savedLocale=localStorage.getItem('ka.locale')}catch{}
const kaLocale=preferredLanguage(savedLocale,typeof navigator==='undefined'?[]:navigator.languages?.length?navigator.languages:[navigator.language||'en']);
document.documentElement.lang=kaLocale==='zh'?'zh-Hans':kaLocale;
document.documentElement.dir=['ar','ur'].includes(kaLocale)?'rtl':'ltr';
const kaStrings=new Map(kaLocales.tr.map((k,i)=>[k,kaLocales[kaLocale][i]]));
const kaMatcher=new RegExp('(?<![\\p{L}\\p{M}])(?:'+[...kaStrings.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{M}])','gu');
const translatedLabels=new Map();
function kaText(s){
 if(kaLocale==='tr')return s;
 if(translatedLabels.has(s))return translatedLabels.get(s);
 const result=s.replace(kaMatcher,key=>kaStrings.get(key));
 if(translatedLabels.size<1024)translatedLabels.set(s,result);
 return result
}
function kaMarkup(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const t=walker.currentNode;
  if(!t.parentElement.closest('script,style,svg,select')&&t.nodeValue.trim())t.nodeValue=kaText(t.nodeValue)
 }
 for(const attr of ['aria-label','title','placeholder'])for(const el of root.querySelectorAll('['+attr+']'))el.setAttribute(attr,kaText(el.getAttribute(attr)))
}
function kaSetup(){
 document.title=kaText(document.title);
 kaMarkup(document.body);
 const picker=document.createElement('select');
 picker.id='language';picker.setAttribute('aria-label','🌐 '+kaLanguages[kaLocale]);
 picker.dir='auto';
 for(const [code,label] of Object.entries(kaLanguages))picker.add(new Option(label,code,false,kaLocale===code));
 picker.onchange=()=>{
  if(me||online||document.querySelector('main').inert||$('menu').hidden||$('start').disabled){picker.value=kaLocale;return}
  try{localStorage.setItem('ka.locale',picker.value)}catch{picker.value=kaLocale;return}
  location.reload()
 };
 picker.onkeydown=e=>e.stopPropagation();
 picker.onpointerdown=e=>e.stopPropagation();
 $('tools').prepend(picker)
}
