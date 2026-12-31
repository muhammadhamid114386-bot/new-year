// Run with Node to export the story as a single offline file.
import {readFileSync, writeFileSync, readdirSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const base=fileURLToPath(new URL('.',import.meta.url));
const read=(name,enc='utf8')=>readFileSync(join(base,'dist',name),enc);
const mime={webp:'image/webp',mp3:'audio/mpeg',mp4:'video/mp4',woff2:'font/woff2',svg:'image/svg+xml'};
const files={},frames={};
function movie(source){
  const raw=execFileSync('ffmpeg',['-v','error','-i',source,'-vf','fps=14,scale=300:-2','-c:v','libwebp','-quality','74','-compression_level','3','-f','image2pipe','pipe:1'],{maxBuffer:16*1024*1024});
  const result=[];
  for(let i=0;i<raw.length;){
    if(raw.toString('ascii',i,i+4)!=='RIFF')throw Error(source);
    const end=i+raw.readUInt32LE(i+4)+8;
    result.push(raw.subarray(i,end).toString('base64'));i=end;
  }
  if(!result.length)throw Error(source);
  return result;
}
for(const name of readdirSync(join(base,'dist/assets'))){
  const type=mime[name.split('.').pop()];
  if(!type)throw Error(name);
  if(type==='video/mp4'&&!name.startsWith('reel-')){
    frames[name.split('.')[0]]=movie(join(base,'dist/assets',name));
    continue;
  }
  files[name]='data:'+type+';base64,'+read('assets/'+name,'base64');
}
let doc=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>');
doc=doc.replace('<script src="visit.js"></script>','');
doc=doc.replace(/assets\/([-\w.]+)/g,(_,name)=>{
  if(!files[name])throw Error(name);
  return files[name];
});
const extra=['shy','grad','glance','flowers','laugh','rose','smile','heart','murree','daman','canopy'].map(k=>k+'.webp');
for(const name of Object.keys(files))if(!extra.includes(name)&&!name.endsWith('.mp4'))delete files[name];
const bootstrap='<script>window.giftFiles='+JSON.stringify(files)+';window.movieFrames='+JSON.stringify(frames)+';'+readFileSync(join(base,'offline-player.js'),'utf8')+'</script>';
doc=doc.replace('<script src="effects.js"></script>',()=>bootstrap+'<script>'+read('effects.js').replace(/assets\/([-\w.]+)/g,(_,name)=>'data:image/webp;base64,'+read('assets/'+name,'base64'))+'</script>');
doc=doc.replace('<script src="story.js"></script>',()=>'<script>'+read('story.js').replace("song=$('#song')","song=offlineMusic($('#song'))").replace("document.createElement(ch.video?'video':'img')","ch.video?offlineClip(ch.video):document.createElement('img')").replace("clip.src=asset(ch.video+'.mp4');",'')+'</script>');
doc=doc.replace('</head>',()=>'<!-- '+read('font-licenses.txt').replaceAll('--','–')+' -->\n</head>');
const dir=join(base,'output');
mkdirSync(dir,{recursive:true});
doc=doc.replace('<script src="reply.js"></script>',()=>'<script>'+read('reply.js')+'</script>');
writeFileSync(join(dir,'New-Year.html'),doc);
