const fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const files=['town','frontier','arena','mobile','display','render','grove','court','optics','motion','actors','model','impact','cinema','arts','interface','forge','trials','solstice','journey','pursuit','targeting','wire','online','accounts','lobby','citadel','town-view','town-route','town-ui','herald','client'];
const images={};
for(let [folder,type] of [['assets','jpg'],['assets/actors','webp']]){
 for(let f of fs.readdirSync(__dirname+'/'+folder).filter(f=>f.endsWith('.'+type))){
 images[f.split('.')[0]]='data:image/'+(type==='jpg'?'jpeg':'webp')+';base64,'+fs.readFileSync(__dirname+'/'+folder+'/'+f).toString('base64')
 }}
const {runtime,compile}=require('./locale-build.cjs');
const script=files.map(f=>['arena','trials','accounts','online','interface','forge','client','solstice','journey','pursuit','grove'].includes(f)?compile(read(f+'.js')):read(f+'.js')).join('\n;\n');
const notice=read('assets/actors/LICENSE.txt');
const models=read('assets/actors/rigs.json');
fs.writeFileSync(__dirname+'/KnightArena.html',read('layout.html').replace('/*PHONE*/',()=>read('mobile.css')+'\n'+read('lobby.css')+'\n'+read('display.css')+'\n'+read('town.css')+'\n'+read('herald.css')).replace('<style>',()=>'<script>'+runtime+'</script><style>').replace('/*GAME*/',()=>script+'\n/*'+notice+'*/\n;initActors('+models+');loadMaterials('+JSON.stringify(images)+');'));
