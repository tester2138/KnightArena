// Shared by the public pages, both WebViews and the game. All labels are first-party.
const kaLanguages=/*LANGUAGES*/null;
const kaPacks=/*PACKS*/null;
function marketFor(tag){
 if(typeof tag!=='string')return;
 const parts=tag.trim().toLowerCase().replaceAll('_','-').split('-');
 if(!/^[a-z]{2}$/.test(parts[0]))return;
 const lang=({iw:'he',in:'id',nb:'no',nn:'no'})[parts[0]]||parts[0];
 if(lang==='zh'){
  if(parts.includes('hans'))return 'zh-Hans';
  return parts.some(k=>['hant','tw','mo','hk','cht'].includes(k))?'zh-Hant':'zh-Hans'
 }
 const choices=Object.keys(kaLanguages).filter(k=>k.split('-')[0]===lang);
 return choices.find(k=>parts.slice(1).includes(k.split('-')[1]?.toLowerCase()))
  ||({en:'en-US',fr:'fr-FR',es:parts.length>1&&parts[1]!=='es'?'es-MX':'es-ES',pt:parts.some(p=>['ao','mz','cv','gw','st','tl'].includes(p))?'pt-PT':'pt-BR'})[lang]
  ||choices[0]
}
function preferredLanguage(saved,preferences){
 return marketFor(saved)||preferences.map(marketFor).find(Boolean)||'en-US'
}
const kaDevice=typeof navigator==='undefined'?[]:[
 ...(globalThis.daggerLanguages||[]),...(navigator.languages||[]),navigator.language
];
const kaPage=document.documentElement.dataset?.market;
let savedLocale;
try{savedLocale=marketFor(localStorage.getItem('ka.locale'))}catch{}
const kaMarket=preferredLanguage(kaPage||savedLocale,kaDevice);
const kaLocale=kaMarket==='zh-Hant'?kaMarket:kaMarket.split('-')[0];
const kaUI={...kaPacks[kaLocale],...kaPacks[kaMarket+'*']};
const kaRTL=['ar','ur','he'].includes(kaLocale);
document.documentElement.lang=kaMarket;
document.documentElement.dir=kaRTL?'rtl':'ltr';
function kaSave(code){
 try{
  if(code)localStorage.setItem('ka.locale',code);
  else localStorage.removeItem('ka.locale');
  return true
 }catch{return false}
}
function kaPicker(picker,change){
 picker.replaceChildren();
 picker.setAttribute('aria-label',kaUI.language);
 picker.dir='auto';
 const auto=preferredLanguage(null,kaDevice);
 picker.add(new Option(kaUI.auto+' · '+kaLanguages[auto],''));
 for(const [code,label] of Object.entries(kaLanguages)){
  const option=new Option(label,code);
  option.lang=code;option.dir='auto';picker.add(option)
 }
 const initial=kaPage||savedLocale||'';
 picker.value=initial;
 picker.onchange=()=>{
  if(change(picker.value)===false)picker.value=initial
 };
 picker.onkeydown=picker.onpointerdown=e=>e.stopPropagation()
}
function kaSelectEntry(picker,blocked){
 kaPicker(picker,code=>{
  if(blocked())return false;
  picker.setCustomValidity('');
  if(!kaSave(code)){picker.setCustomValidity(kaUI.error||kaUI.retry);picker.reportValidity();return false}
  if(kaPage)location.replace('/'+location.hash);
  else location.reload()
 })
}
