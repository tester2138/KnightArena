'use strict';
const fs=require('node:fs'),path=require('node:path');
const {build,idx,roles,styles,num}=require('./tools.cjs');
const pages=[...require('./pages.json'),...require('./hunts.cjs')];
const root='https://daggeronline.com';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const url=p=>'/'+p.path;
const stills={'classes/warrior':'warrior','classes/assassin':'assassin','classes/archer':'archer','classes/mage':'mage','skill-combos':'combat','pvp-controls':'duelists','party-guide':'rally'};
const cover=p=>'/landing/'+(p.b||stills[p.path]?'art':'media')+'/'+(stills[p.path]||p.img)+'.jpg';
const site={'@type':'WebSite','@id':root+'/#website',url:root+'/',name:'Dagger Online'};
const game={'@type':'VideoGame','@id':root+'/#game',name:'Dagger Online',url:root+'/',genre:['MMORPG','PvP'],gamePlatform:'Web browser',image:root+'/landing/media/bridge.jpg'};
function metadata(title,desc,where,img,home=false){
 const page={'@type':'WebPage',name:title,url:where,inLanguage:'en',description:desc,image:img,isPartOf:{'@id':site['@id']},about:game};
 return `<meta property="og:type" content="website"><meta property="og:site_name" content="Dagger Online">
 <meta property="og:url" content="${where}"><meta property="og:title" content="${esc(title)}">
 <meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${img}">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
 <meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}">
 <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':[site,home?game:page]}).replaceAll('<','\\u003c')}</script>`
}
function nav(current){
 const list=Object.entries(Object.groupBy(pages,p=>p.group)).map(([group,items])=>`<div><h3>${esc(group)}</h3>${items.map(g=>`<a href="${url(g)}"${current===g?' aria-current="page"':''}>${esc(g.label)}</a>`).join('')}</div>`).join('');
 return `<nav class="field-index" lang="en" dir="ltr" aria-label="Dagger Online guides"><div class="index-title">The field guide</div><div class="index-links">${list}</div></nav>`
}
const stats=[
 ['3 PvP modes','4 classes','No install'],['Duel','Arena','World PvP'],['3 character slots','4 classes','3 gates'],['Landscape','Touch controls','Browser play'],
 ['400 × 400 m','5 bridges','2 castles'],['Free-for-all','Real time','3 KP per kill'],['1 vs 1','First to two','Shrinking ring'],['Up to 5 players','Shared assists','Party chat'],
 ['4 classes','28 skills','3 slots'],...roles.map((r,i)=>[styles[i],num(require('../../arena').classes[i][2])+' base HP','7 skills']),
 ['Twin Waters','5 crossings','10 lairs'],['10 bosses','12 – 205 KP','2 attack patterns per guide'],['3 starters','3.2 seconds','2 finishers'],['Keyboard & mouse','7 skills','Timed guard'],['3 KP per kill','1 KP per assist','Boss rewards'],['6 slots','10 sets','Cosmetic only'],['20 levels','Daily & weekly','All time']
];
const groupTone=['#f4c47f','#ffab73','#9ddcca','#8bcde4','#c2b5fa'];
const sword=`<svg viewBox="0 0 60 100" aria-hidden="true"><path fill="currentColor" d="M30 1 36 9 32 14 34 29 48 26 57 18 55 30 39 37 37 78 30 99 23 78 21 37 5 30 3 18 12 26 26 29 28 14 24 9Z"/><path fill="#82552f" d="M30 41 35 38 34 77 30 92Z M6 24 12 29 24 32 20 34 8 29Z M54 24 48 29 36 32 40 34 52 29Z"/></svg>`;
const brand=`<a class="brand" href="/" aria-label="Dagger Online home">${sword}Dagger <span>Online</span></a>`;
const play=txt=>`<a class="play" href="/#home">${esc(txt)} <span aria-hidden="true">↗</span></a>`;
const alt={archer:'An Archer lining up a shot in the courtyard',bridge:'A group of fighters crossing a bridge in Twin Waters',party:'A party holding the crossing',rewards:'Azara spreading fiery wings in a boss fight',flame:'Rhazgar turning toward a spellcaster',ice:'Iskald in the Ice Cathedral',gear:'A winged character in the city',duel:'Two fighters facing off in the courtyard',arena:'Winged rivals in the Arena',eclipse:'Fighters gathering under the dark sky'};
function generate(p,i,preview){
 const img=cover(p),where=root+url(p);
 const tone=p.b?p.b.light:groupTone[['Discover','PvP Modes & Parties','Classes','Field Guides','Progression'].indexOf(p.group)];
 const facts=p.b?[p.zone,num(p.b.hp)+' HP',p.b.kp+' KP final hit']:stats[i];
 const head=p.b?`<h1>${p.label}</h1><p class="sub">${esc(p.h1.split(' • ')[1])}</p>`:`<h1>${esc(p.h1)}</h1>`;
 const still=stills[p.path];
 const label=p.b?p.label+' in '+p.zone:still?({combat:'An Archer facing a rival in a fiery attack circle',duelists:'Two rivals fighting in the courtyard',rally:'A party crossing the river together'}[still]||p.label+' in combat in Dagger Online'):alt[p.img];
 const width=['mage','assassin'].includes(still)?360:(still||p.b?640:1920);
 const book=p.b?'Boss hunts　/　'+idx(p.b.id):p.group+'　/　'+idx(i+1);
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${where}"><link rel="icon" href="/dagger-32.png">
<meta name="robots" content="${preview?'noindex,nofollow':'index,follow,max-image-preview:large,max-video-preview:-1'}">
${preview?'<meta http-equiv="Content-Security-Policy" content="connect-src &apos;none&apos;; form-action &apos;none&apos;">':''}
<meta name="theme-color" content="#090d10">${metadata(p.title,p.desc,where,root+img)}
<link rel="stylesheet" href="/landing/index.css"><link rel="stylesheet" href="/landing/guide.css">
<script defer src="/landing/guide.js"></script></head>
<body style="--tone:${tone}"><a class="skip" href="#field">Skip to guide</a>
<header>${brand}${play('Play now')}</header>
<main><div class="hero${p.b?' hunt':''}"><picture><img fetchpriority="high" alt="${esc(label)}" src="${img}" width="${width}" height="${width===1920?1080:360}"></picture>
<div class="inside"><div class="eyebrow">${esc(book)}</div>${head}<p class="intro">${esc(p.intro)}</p>
<div class="facts">${facts.map(f=>'<span>'+esc(f)+'</span>').join('')}</div></div></div>
<div id="field" tabindex="-1">
<div class="chapters">${p.steps.map(([h,t],j)=>`<section><div class="number" aria-hidden="true">${idx(j+1)}</div><div><h2>${esc(h)}</h2><p>${esc(t)}</p></div></section>`).join('')}</div>
${build(p)}</div>
<div class="return"><span class="eyebrow">Dagger Online</span>${play(p.cta)}</div></main>
<footer>${nav(p)}<div class="end">${brand}<small>© 2026 Dagger Online</small></div></footer></body></html>`
}
module.exports=function compile(dir,preview){
 const out=f=>path.join(dir,f),write=(f,data)=>fs.writeFileSync(out(f),data);
 for(const f of ['guide.css','index.css','guide.js','art'])fs.cpSync(path.join(__dirname,f),out('landing/'+f),{recursive:true});
 const homes=['index.html',...(fs.existsSync(out('lang'))?fs.readdirSync(out('lang')).filter(f=>f.endsWith('.html')).map(f=>'lang/'+f):[])];
 for(const file of homes){
  let h=fs.readFileSync(out(file),'utf8');
  const where=root+'/'+(file==='index.html'?'':file);
  if(file==='index.html'&&h.includes('<div id="features"></div>')){
   h=h.replace('<div id="features"></div>','<div id="features"></div><noscript><article style="max-width:720px;margin:auto;padding:28px"><h2>Play Dagger Online in your browser</h2><p>Choose a Warrior, Assassin, Archer or Mage in this real-time PvP MMORPG. Meet in Dawnwatch, duel one rival, enter the free-for-all Arena or join a party of up to five in World PvP. Hunt ten bosses in Twin Waters and spend Kill Points on cosmetic gear.</p><p>Enable JavaScript to sign in and play. The guides below are available without it.</p></article></noscript>')
  }
  const title=h.match(/<title>(.*?)<\/title>/)[1],desc=h.match(/<meta name="description" content="([^"]*)"/)[1];
  const canonical=h.includes('rel="canonical"')?'':`<link rel="canonical" href="${where}">`;
  h=h.replace('</head>',()=>canonical+'<link rel="stylesheet" href="/landing/index.css">'+metadata(title,desc,where,root+'/landing/media/bridge.jpg',true)+'</head>');
  write(file,h.replace('<footer>',()=>'<footer>'+nav(null)))
 }
 pages.forEach((p,i)=>{fs.mkdirSync(out(p.path),{recursive:true});write(p.path+'/index.html',generate(p,i,preview))});
 const list=preview?[]:[...homes.map(f=>f==='index.html'?'/':'/'+f),...pages.map(url)];
 write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+list.map(u=>'<url><loc>'+root+u+'</loc></url>').join('\n')+'</urlset>');
 write('robots.txt',preview?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: '+root+'/sitemap.xml\n');
 if(preview)write('guide-check.html',fs.readFileSync(__dirname+'/check.html','utf8').replace('/*routes*/[]',JSON.stringify(pages.map(url))));
 else fs.rmSync(out('guide-check.html'),{force:true});
};
module.exports.pages=pages;
