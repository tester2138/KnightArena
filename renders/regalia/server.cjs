const fs=require('fs'),http=require('http');
// Local QA only. Run from repository root after node build.js.
let logs=[];
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:8787');
 if(req.headers.host!=='127.0.0.1:8787'){res.writeHead(403).end();return}
 if(url.pathname==='/result'){
  if(req.method!=='POST'||req.headers.origin!==url.origin)return res.writeHead(403).end();
  let body='';req.on('data',b=>{if(body.length<2000)body+=b});req.on('end',()=>{if(logs.length>=100)logs.shift();logs.push(body.slice(0,1500));console.log(logs.at(-1));res.end('OK')});return
 }
 if(url.pathname==='/logs'){res.setHeader('Content-Type','text/plain');res.end(logs.join('\n'));return}
 if(url.pathname!=='/'){res.writeHead(404).end();return}
 const q=url.searchParams;
 res.setHeader('Content-Type','text/html;charset=utf-8');res.setHeader('Cache-Control','no-store');
 if(q.has('w')){
  const width=+q.get('w'),height=+q.get('h');
  q.delete('w');q.delete('h');
  res.end('<body style="margin:0;background:#202329"><iframe style="border:0" width="'+width+'" height="'+height+'" src="/?'+q.toString()+'"></iframe>');return
 }
 if(q.has('old')&&!process.argv[2])return res.writeHead(400).end('Pass the baseline HTML path as an argument');
 const src=fs.readFileSync(q.has('old')?process.argv[2]||'KnightArena.html':'KnightArena.html','utf8');
 const lang=['ar','en','tr'].includes(q.get('l'))?q.get('l'):'tr';
 const html=src.replace('const kaLocale=preferredLanguage','const kaLocale="'+lang+'"||preferredLanguage').replace('const phone=!!','const phone='+q.has('phone')+'||!!').replace('if(window.arenaSocket)startSession(true)','fixture()').replace('/*GAME*/','').replace(';initActors(',()=>';\n'+fs.readFileSync(__dirname+'/fixture.js','utf8')+'\n;initActors(').replace('function frame(now){','function frame(now){').replace(' profile(now);let dt',' if(window.onScene)onScene(now);profile(now);let dt');
 res.end(html)
}).listen(8787,'127.0.0.1')
