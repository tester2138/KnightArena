'use strict';
const lab=document.querySelector('.lab');
const form=lab.querySelector('form'),output=lab.querySelector('output');
if(form){
 const number=k=>Math.min(100000000,Math.max(0,Math.floor(Number(form.elements.namedItem(k).value)||0)));
 function update(){
  let text;
  switch(lab.dataset.lab){
   case 'kp':text=(number('kills')*3+number('assists')+number('boss')).toLocaleString('en-US')+' KP earned';break;
   case 'bridges':{
    const n=number('ordinary'),star=form.elements.star.checked;
    text=n+' ordinary'+(star?' + star':'')+' · '+(3*n+(star?9:0))+'% extra boss damage';break
   }
   case 'ring':{
    const t=number('elapsed'),r=Math.max(4,17-Math.max(0,t-35)*.4);
    lab.querySelector('.ring i').style.transform='scale('+r/17+')';
    text=t+' seconds · '+Number(r.toFixed(1))+' m radius';break
   }
   case 'party':{
    const n=number('players');
    text=n+' players · 3 KP for you + '+(n===2?'1 KP for your teammate':'1 KP for each of '+(n-1)+' teammates');break
   }
   case 'gear':text=Array.from(form.querySelectorAll('input:not(:checked)')).reduce((s,i)=>s+Number(i.value),0).toLocaleString('en-US')+' KP remaining';break;
   case 'levels':{
    const n=number('points'),values=form.elements.levels.value.split(',').map(Number),level=values.filter(t=>n>=t).length;
    text='Level '+level+' · '+(level===values.length?'Maximum level':(values[level]-n).toLocaleString('en-US')+' KP to level '+(level+1));break
   }
  }
  output.value=text
 }
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('input',update);update()
}
let hits=[];
lab.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.pin){
  for(const b of lab.querySelectorAll('[data-pin]'))b.setAttribute('aria-pressed',String(b===btn));
  for(const spot of lab.querySelectorAll('[data-spot]'))spot.classList.toggle('lit',spot.dataset.spot===btn.dataset.pin);
  output.value=btn.textContent+' · '+btn.dataset.zone
 }else if(btn.dataset.skill){
  const n=Number(btn.dataset.skill);
  if(!n){hits=[];output.value='Pick a starter';return}
  hits.push(n);
  const ready=new Set(hits.filter(x=>x<=3)).size>=2;
  output.value=hits.join(' → ')+' · '+(n>3?(ready?'Boosted finisher':'No boost'):(ready?'Use 5 or 7':hits.length===3?'Try again':'Choose a different starter'));
  if(hits.length===3||n>3)hits=[]
 }
});
