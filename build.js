const fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const files=['atlas','hunt-items','town','wildlands','frontier','wardens','tower','arena','mobile','display','render','scenery','grove','court','optics','motion','actors','relics','model','impact','cinema','arts','interface','cameos','market-words','court-ranks','heraldry','battle-feed','battle-ui','forge','trials','solstice','journey','pursuit','targeting','wire','movement','online','accounts','roster','lobby','citadel','horizon','mythic','world-map','town-view','town-route','town-ui','fellowship','treasury','tower-art','hunt-art','hunt-armor','hunt-ui','hunt-gallery','client'];
const images={};
for(let [folder,type] of [['assets','jpg'],['assets/actors','webp']]){
 for(let f of fs.readdirSync(__dirname+'/'+folder).filter(f=>f.endsWith('.'+type))){
 images[f.split('.')[0]]='data:image/'+(type==='jpg'?'jpeg':'webp')+';base64,'+fs.readFileSync(__dirname+'/'+folder+'/'+f).toString('base64')
 }}
const {runtime,compile}=require('./locale-build.cjs');
const script=files.map(f=>['arena','trials','accounts','online','interface','client','solstice','journey','pursuit','grove'].includes(f)?compile(read(f+'.js')):read(f+'.js')).join('\n;\n');
const notice=read('assets/actors/LICENSE.txt');
const models=read('assets/actors/rigs.json');
fs.writeFileSync(__dirname+'/KnightArena.html',read('layout.html').replace('/*PHONE*/',()=>read('mobile.css')+'\n'+read('lobby.css')+'\n'+read('display.css')+'\n'+read('town.css')+'\n'+read('atelier.css')+'\n'+read('regalia.css')+'\n'+read('dagger.css')+'\n'+read('world-map.css')+'\n'+read('roster.css')+'\n'+read('hud.css')+'\n'+read('tower.css')+'\n'+read('hunt-gallery.css')).replace('<style>',()=>'<script>'+runtime+'</script><style>').replace('/*GAME*/',()=>script+'\n/*'+notice+'*/\n;initActors('+models+');loadMaterials('+JSON.stringify(images)+');'));
