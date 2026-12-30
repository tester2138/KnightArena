const fs=require('node:fs');
module.exports=function landing(dir,preview){
 const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
 fs.mkdirSync(dir+'landing',{recursive:true});
 fs.cpSync(__dirname+'/media',dir+'landing/media',{recursive:true});
 fs.writeFileSync(dir+'landing/home.css',read('home.css'));
 const {markets,packs,core}=require('../i18n/build.cjs');
 const js=read('home.js').replace('/*STORIES*/[];',()=>read('stories.cjs').replace('module.exports = ','').trim()).replace('/*LANGUAGE*/',()=>core(true))
  .replace('/*MARKETS*/null',()=>JSON.stringify(markets)).replace('/*PREVIEW*/false',String(preview))
  .replace('/*ACCOUNT*/',()=>preview?'':read('account.js'));
 new Function(js);
 fs.writeFileSync(dir+'landing/home.js',js);
 const policy=preview?'<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src &#39;none&#39;; form-action &#39;none&#39;">':'';
 const root='https://daggeronline.com/';
 const tags=Object.keys(markets);
 const path=tag=>tag?'lang/'+tag+'.html':'';
 const alternates=[...tags,''].map(tag=>'<link rel="alternate" hreflang="'+(tag||'x-default')+'" href="'+root+path(tag)+'">').join('\n');
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 fs.mkdirSync(dir+'lang',{recursive:true});
 for(const tag of ['',...tags]){
  const active=tag||'en-US',market=markets[active];
  const code=active==='zh-Hant'?active:active.split('-')[0];
  const ui={...packs[code],...packs[active+'*']};
  const head=policy+'<link rel="canonical" href="'+root+path(tag)+'">'+alternates;
  const page=read('index.html').replace('<head>','<head>'+head)
    .replace('<html lang="en">','<html lang="'+active+'" dir="'+(['ar','ur','he'].includes(code)?'rtl':'ltr')+'" data-market="'+tag+'">')
    .replace(/<title>.*?<\/title>/,'<title>Dagger Online · '+escape(ui.play)+' | PvP MMORPG</title>')
    .replace(/<meta name="description".*?>/,'<meta name="description" content="'+escape(market.description)+'">')
    .replace('<!--STORIES-->',()=>'<article><h2>'+escape(market.description)+'</h2>'+market.stories.map(s=>'<p>'+escape(s)+'</p>').join('')+'</article>')
    .replace(/data-copy="(login|register|remember|tour|play)">/g,(s,k)=>s+escape(ui[k]))
    .replace('placeholder="Nickname"','placeholder="'+escape(ui.nick)+'"')
    .replace('placeholder="Password"','placeholder="'+escape(ui.secret)+'"');
  fs.writeFileSync(dir+(path(tag)||'index.html'),page);
 }
 fs.writeFileSync(dir+'sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  (preview?'':['',...tags].map(tag=>'<url><loc>'+root+path(tag)+'</loc></url>').join(''))+'</urlset>');
 require("./guides/build.cjs")(dir,preview);
};
