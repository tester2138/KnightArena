function enterWorld(url,ticket){
 return new Promise((resolve,reject)=>{
 const socket=new WebSocket(url);
 let interval,joined=false;
 const timer=setTimeout(()=>socket.close(),85000);
 socket.onopen=()=>socket.send(JSON.stringify({ticket}));
 socket.onmessage=e=>{
  const packet=JSON.parse(e.data);
  if(!joined){
   clearTimeout(timer);joined=true;uid=packet.id;w=packet.w;lastEvent=w.seq;me=find(uid);online=true;
   interval=setInterval(()=>{
    if(socket.readyState!==1||socket.bufferedAmount>2048)return;
    socket.send(JSON.stringify({input:control(),buy:pendingBuy}));pendingBuy=null
   },40);
   resolve();return
  }
  w=unpackFrame(packet);me=find(uid);
  if(waiting!=null&&pendingBuy==null){
   if(me.owned.includes(waiting)){
    if(me.owned.includes(wish))wish=nextWish();
    if(catalog[waiting].slot===2)wingsVisible=true;
    waiting=null
   }else if(me.np<catalog[waiting].price)waiting=null
  }
  events()
 };
 socket.onclose=e=>{
  clearTimeout(timer);clearInterval(interval);online=false;
  if(!joined)reject(Error(e.code===4002?'Bu hesap zaten arenada. Önce diğer oturumu kapat.':e.code===4001?'Giriş süren doldu. Tekrar giriş yap.':e.code===1013?'Arena dolu. Biraz sonra tekrar dene.':'Arenaya ulaşılamadı. Sunucu uyanıyor olabilir. Tekrar dene.'));
  else $('error').textContent='Bağlantı kesildi. Yeniden katılmak için sayfayı yenile.'
 }
 })
}
