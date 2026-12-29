// Locale data is embedded at build time. Only developer-authored text is translated.
const kaLocales=/*LOCALES*/null;
// New languages override the English baseline by label. Existing full dictionaries stay intact.
const kaOverrides={
 0:'login',1:'register',2:'nick',3:'nick',4:'secret',5:'secret',6:'again',7:'again',
 10:'play',15:'choose',16:'create',21:'retry',30:'error',34:'error',35:'error',36:'error',
 40:'nick',42:'win',45:'warrior',46:'assassin',47:'archer',48:'mage',49:'melee',50:'burst',51:'mobility',52:'area',
 58:'burst',59:'mobility',66:'resume',74:'rotate',80:'loading',81:'loading',82:'loading',83:'loading',
 84:'ready',85:'error',86:'retry',87:'loading',88:'error',127:'damage',138:'ranks',139:'shop',140:'bag',141:'sound',
 143:'logout',144:'close',160:'loss',167:'walk',172:'skill',173:'wings',182:'weapon',183:'armor',184:'wings',240:'equip',245:'shop',249:'loading',254:'target',255:'target'
};
const kaStrings=new Map(kaLocales.tr.map((k,i)=>[k,kaLocales[kaLocale]?.[i]||kaUI[kaOverrides[i]]||kaLocales.en[i]]));
if(!kaLocales[kaLocale]){
 kaUI.skills.forEach((label,i)=>kaStrings.set(kaLocales.tr[89+i],label));
 kaStrings.set('Rakip',kaUI.kill);
 for(const k of ['Düello','DÜELLO'])kaStrings.set(k,kaUI.duel);
 kaStrings.set('KUŞANILDI','✓ '+kaUI.equip);
 kaStrings.set('Kuşanıldı','✓ '+kaUI.equip);
 kaStrings.set('Sende','✓');
 kaStrings.set('Sessiz','🔇');
 kaStrings.set('Şifreler eşleşmiyor.',kaUI.mismatch);
 kaStrings.set('Nick veya şifre hatalı.',kaUI.invalid);
 kaStrings.set('Satın al ve kuşan',kaUI.buy+' + '+kaUI.equip);
 kaStrings.set('Sınıf seçimine dön',kaUI.back);
}
function kaRow(table,replace={}){
 const row=(table[kaLocale]||table.en).split('|');
 if(!table[kaLocale])for(const [index,value] of Object.entries(replace))if(value)row[index]=value;
 return row
}
const kaTerms={
 'Chat':'chat','Assist':'assist','Party assist':'assist','Accept':'confirm','Decline':'cancel','Enter together':'join','Friends':'friends','Party':'party','Add friend':'add','Invite':'invite','Invite to party':'invite',
 'Help':'guide','Combat guide':'guide','Buy':'buy','Return to city':'city','Stay in city':'stay','Back':'back','Close':'close','Walk':'walk','Send':'send','Search':'search',
 'WORLD RANKINGS':'ranks','KP store':'shop','Cancel':'cancel','Confirm':'confirm','Join':'join','Ready':'ready','Defeated':'loss','Report player':'report',
 'Equip set':'equip','Try in shop':'shop','Retry':'retry','Checking…':'loading','Please wait':'loading'
};
function kaTerm(en){
 if(kaLocale==='en')return;
 switch(en){
  case 'History':case 'Battle history':return kaUI.history;
  case 'Combat preview':case 'Battle preview':return kaUI.preview;
  case 'Final hit':case 'KILLING BLOW':return kaUI.kill;
  case 'Verifying payment. Do not buy again.':return kaUI.pending;
  case 'Social':return kaUI.friends+' · '+kaUI.party;
  case 'Party chat':return kaUI.party+' · '+(kaUI.chat||'Chat');
  case 'KP store':return 'KP · '+kaUI.shop;
  case 'Buy & equip':return kaUI.equip?kaUI.buy+' + '+kaUI.equip:undefined;
  case 'Assist':case 'Party assist':return kaUI.assist;
  case 'Create party':return '＋ '+kaUI.party;
  case 'Leave party':return '↩ '+kaUI.party;
  case 'KP goes to this character':return 'KP →';
  case 'Waiting for store approval':return kaUI.shop+' …';
 }
 return kaUI[kaTerms[en]]
}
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
 picker.id='language';
 kaPicker(picker,code=>{
  if(me||online||document.querySelector('main').inert||$('menu').hidden||$('start').disabled||!kaSave(code))return false;
  location.reload()
 });
 $('tools').prepend(picker)
}
