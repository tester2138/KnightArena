{
 const tr=kaLocale==='tr';
 const role=Number(location.hash.slice(1));
 chooseClass(Number.isInteger(role)&&role>=0&&role<4?role:0);
 game=world('arena');w=game.w;me=game.add(tr?'Gezgin':'Voyager',selected);
 uid=me.id;game.spawn(me,true);resetRoom();yaw=me.yaw;lastEvent=0;
 $('menu').hidden=true;$('hud').hidden=false;skillBelt();
 $('exit').textContent=tr?'Antrenmandan çık':'Leave practice';
 exitWorld=()=>location.assign('https://knightarena.vercel.app/mobile.html#return');
 const back=document.createElement('button');
 back.textContent=tr?'‹  ANTRENMAN':'‹  PRACTICE';
 back.id='practiceBack';
 back.style='position:fixed;bottom:var(--b,10px);left:50%;transform:translateX(-50%);min-height:36px;padding:0 14px;z-index:9;border:1px solid #cead6a88;background:#09131ddd;color:#ffe2a3;font:600 11px system-ui;letter-spacing:1px';
 back.onclick=exitWorld;document.body.append(back);
 message(tr?'Çevrimdışı arena · Puanlar kaydedilmez':'Offline arena · No progress saved',4);
 window.trainingTick=dt=>{
  if(!(dt>0))return;
  const steps=Math.ceil(dt/.025),input=control();
  for(let i=0;i<steps;i++){
   game.tick(dt/steps,{[uid]:input});
   input.k=null;input.jump=false
  }
  events()
 };
 addEventListener('pointerdown',()=>{try{audio??=new AudioContext();audio.resume()}catch{}},{once:true});
 requestAnimationFrame(frame)
}
