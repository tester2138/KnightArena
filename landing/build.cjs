const fs=require('node:fs');
module.exports=function landing(dir,preview){
 const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
 fs.mkdirSync(dir+'landing',{recursive:true});
 fs.cpSync(__dirname+'/media',dir+'landing/media',{recursive:true});
 fs.writeFileSync(dir+'landing/home.css',read('home.css'));
 const js=read('home.js').replace('/*STORIES*/[];',()=>read('stories.cjs').replace('module.exports = ','').trim()).replace('/*PREVIEW*/false',String(preview))
  .replace('/*ACCOUNT*/',()=>preview?'':read('account.js'));
 new Function(js);
 fs.writeFileSync(dir+'landing/home.js',js);
 const policy=preview?'<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src &#39;none&#39;; form-action &#39;none&#39;">':'';
 // The readable page and the enhanced bilingual sections use the same copy.
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const content=require('./stories.cjs').map(([id,,[tag,title,body]])=>
  '<section id="'+id+'" class="story"><article><div class="kicker">'+escape(tag)+'</div><h2>'+escape(title)+'</h2><p>'+escape(body)+'</p></article></section>').join('');
 fs.writeFileSync(dir+'index.html',read('index.html').replace('<head>','<head>'+policy)
  .replace('<div id="features"></div>',()=>'<div id="features">'+content+'</div>'));
 require("./guides/build.cjs")(dir,preview);
};
