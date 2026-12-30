const fs=require('node:fs');
module.exports=function landing(dir,preview){
 const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
 fs.mkdirSync(dir+'landing',{recursive:true});
 fs.cpSync(__dirname+'/media',dir+'landing/media',{recursive:true});
 fs.writeFileSync(dir+'landing/home.css',read('home.css'));
 const js=read('home.js').replace('/*PREVIEW*/false',String(preview))
  .replace('/*ACCOUNT*/',()=>preview?'':read('account.js'));
 new Function(js);
 fs.writeFileSync(dir+'landing/home.js',js);
 const policy=preview?'<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src &#39;none&#39;; form-action &#39;none&#39;">':'';
 fs.writeFileSync(dir+'index.html',read('index.html').replace('<head>','<head>'+policy));
 require("./guides/build.cjs")(dir,preview);
};
