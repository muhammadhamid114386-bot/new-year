'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const asset = key => window.giftFiles?.[key] || 'assets/'+key;
const song=$('#song'), sound=$('#sound'), back=$('#back');
const chapters=[
  {title:'Woh pehli hansi',place:'Pehli mulaqat',caption:'Uff, woh hansi…',photo:'shy',position:'50% 23%',
   text:'Tum paise dene aayi thi. Chaukri maar ke baithi hui, kabhi hans rahi thi, kabhi sharma rahi thi. Aur main bas tumhein dekh raha tha. Itna pyaar aa raha tha na tum par, Mifra.'},
  {title:'Tum aur main, hum.',place:'24 April 2026',caption:'Our day',video:'heart',photo:'heart',position:'50% 8%',
   text:'Iss din hamara safar officially shuru hua tha. Tum mera chaand ban gayi aur main tumhara samandar. Aur haan, Hamid se Hamoo banne ka saara credit bhi aap ko jaata hai, Mohtarma.'},
  {title:'Murree ke pakoray',place:'Hamara safar',caption:'Murree',photo:'murree',position:'50% 59%',
   text:'Woh gaari mein hamari mastiyaan, Murree ka raasta aur saath baith kar pakoray khaana. Usi safar mein pehli dafa tumhare sar par kiss ki thi. Aaj bhi woh pal yaad aata hai toh muskura deta hoon.'},
  {title:'Hamari pehli jhappi',place:'Bas tum aur main',caption:'Mera sukoon',video:'wink',position:'50% 5%',
   text:'Woh pehla hug… uski feeling hi alag thi. Main aaj tak usay sahi se lafzon mein nahi bata saka. Bas dil kar raha tha ke thori dair aur aise hi rahoon.'},
  {title:'Daman-e-Koh',place:'Islamabad',caption:'Phir chalein?',photo:'daman',position:'50% 46%',
   text:'Yaad hai hum Daman-e-Koh bhi gaye thay? Kya maza aaya tha us din. Mera toh abhi bhi dil karta hai tumhein kahoon, “Billo Rani, chalo phir se chalte hain.”'},
  {title:'Meri Don sahiba',place:'University ke din',caption:'Meri graduate',photo:'grad',position:'50% 29%',
   text:'Ek taraf tumhara mujhe phool dena… aur phir woh danda kandhay par rakh ke bilkul Don ki tarah chalna. Uff, Mohtarma! Aap se daroon ya aap pe aur pyaar karoon?'},
  {title:'Tumhara birthday month',place:'Sirf tumhare liye',caption:'A month for you',photo:'laugh',position:'50% 20%',
   text:'Tumhare birthday month ko poora special banane ki apni taraf se poori koshish ki thi. Tumhare birthday wale din tumhara sadqah bhi diya tha. Dil mein yeh bhi tha ke agar us waqt hamara woh contract na hota, toh uske paise bhi tumhare sadqay mein de deta. Har namaz ke baad tumhare liye khaas dua karta tha. Har chhoti si baat mein bas yahi socha ke tum khush raho aur tumhein mehsoos ho ke tum mere liye kitni khaas ho.'},
  {title:'Hamari mastiyaan',place:'Meri favourite jodi',caption:'Hamoo & Mifra',video:'duo',position:'50% 20%',
   text:'Sach bataoon? Kabhi kabhi main jaan boojh kar tumhein tang karta hoon. Tum larti ho, mujhe daantti ho, aur main soch raha hota hoon ke meri Don kitni cute lag rahi hai.'},
  {title:'Acha ji, ek sawaal…',place:'Mera laal gulaab',caption:'Meri dilruba',video:'rose',photo:'rose',position:'50% 5%',answers:true,
   text:'Hamoo se kitna pyaar hai? Chalein ji, aapke teenon favourite jawaab haazir hain.'},
  {title:'Bas yehi hansi',place:'Meri hoor pari',caption:'My favourite smile',video:'smile',photo:'smile',position:'50% 0',
   text:'Mifra, tumhein aise hanste dekh kar mera din ban jaata hai. Kuch baatein hain jo main tumhare saamne keh nahi paata. Aaj woh sab tumhare liye likhi hain.'}
];
const replies=[
  'Kch ni? Acha ji, phir itna pyaara naam “Hamoo” kis ne rakha hai?',
  'Pta ni? Chalo, jab pata chale toh sab se pehle mujhe batana, meri Billo Rani.',
  'Ni? Theek hai Don sahiba, behas kaun kare aap se. Meri taraf se toh bohot saara pyaar!'
];
let index=0, current='cover', clip=null, mutedByChoice=false;
let unlocked=false, swipeStart=null, resumeSong=false, resumeClip=false, resumeReel=false;
let letterY=0, returnTo='album';
let reelIndex=0, endingTransition=false,goodbyeTimer;
const reels=['reel-first','reel-last'], reelVideo=$('#reel-video');
const pass=$('#passcode'), entry=$('#entry'), garden=$('#garden'), paper=$('.paper');
const videoPlay=$('#play');
const localPreview=['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
const launch=Date.parse($('#countdown time').dateTime);
const countdown=$('#countdown'),startButton=$('#begin');
const digits=all('#time-left b');
let ticker,waiting=false;
function refreshCountdown(){
  clearTimeout(ticker);
  if(unlocked)return;
  const ms=launch-Date.now(),locked=!localPreview&&ms>0;
  countdown.hidden=!locked;
  $('#gate').hidden=startButton.hidden=pass.disabled=startButton.disabled=locked;
  if(!locked){
    if(waiting){
      $('#occasion').textContent='Happy New Year 2027';
      moonGarden.celebrate();
    }
    waiting=false;
    return;
  }
  waiting=true;
  const s=Math.ceil(ms/1000);
  const parts=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];
  $('#days').hidden=!parts[0];
  parts.forEach((value,i)=>{
    const number=String(value).padStart(2,'0');
    if(digits[i].textContent!==number)digits[i].textContent=number;
  });
  // Align to the actual clock, including after sleep or a backgrounded tab.
  if(!document.hidden)ticker=setTimeout(refreshCountdown,(ms-1)%1000+1);
}
window.addEventListener('pageshow',refreshCountdown);
document.addEventListener('visibilitychange',refreshCountdown);
refreshCountdown();
song.volume=.51;
function updateSound(){
  const on=!song.paused;
  sound.setAttribute('aria-pressed',String(on));
  sound.setAttribute('aria-label',on?'Pause music':'Play music');
}
function music(){song.play().catch(updateSound)}
song.onplay=updateSound;
song.onpause=updateSound;
sound.onclick=()=>{
  mutedByChoice=!song.paused;
  if(mutedByChoice)song.pause();else music();
};
function show(name){
  if(!unlocked&&name!=='cover')return;
  const previous=current;
  if(previous==='album')stopClip();
  if(previous==='reels')stopReel();
  if(previous==='letter')letterY=paper.scrollTop;
  if(name==='letter'&&previous!=='finale')returnTo=previous;
  const old=$('#'+previous);
  old.classList.remove('active');old.hidden=true;
  const panel=$('#'+name);
  current=name;document.body.dataset.scene=name;
  clearTimeout(goodbyeTimer);
  const ending=['farewell','reels','last-reply','goodbye'].includes(name);
  document.body.classList.toggle('ending',ending);
  sound.hidden=ending;
  if(ending)song.pause();
  back.hidden=name==='cover'||name==='letter'||name==='farewell'||name==='goodbye';
  back.textContent=name==='garden'||name==='reveal'?'Start':'Back';
  panel.hidden=false;panel.classList.add('active');
  panel.scrollTop=0;
  if(name==='album')renderMemory();
  if(name==='letter'){
    paper.scrollTop=previous==='finale'?letterY:0;
    reading();
  }
  if(name==='farewell'){
    $('.farewell-paper').scrollTop=0;
    $('#farewell .read-progress i').style.transform='scaleX(0)';
  }
  if(name==='reels')renderReel();
  if(name==='last-reply')$('#last-reply .paper').scrollTop=0;
  if(name==='goodbye'){
    panel.classList.remove('finished');
    goodbyeTimer=setTimeout(()=>panel.classList.add('finished'),8200);
  }
  panel.classList.toggle('returning',name==='reveal'&&(previous==='letter'||previous==='album'));
  moonGarden.set(name,panel.classList.contains('returning'));
  panel.tabIndex=-1;
  (name==='letter'?paper:panel).focus({preventScroll:true});
}
function paintCode(){
  const digits=pass.value.replace(/[^0-9]/g,'').slice(0,4);
  pass.value=digits;
  all('#code span').forEach((slot,i)=>{
    slot.textContent=digits[i]||'';
    slot.classList.toggle('next',i===digits.length);
  });
  $('#feedback').textContent='';
  pass.removeAttribute('aria-invalid');
  $('#begin use').setAttribute('href',digits.length===4?'#love':'#key');
}
pass.addEventListener('input',()=>{
  paintCode();
  if(pass.value.length===4&&window.visualViewport?.height<innerHeight*.8)pass.blur();
});
pass.addEventListener('focus',()=>{if(pass.value.length===4)pass.select()});
paintCode();
entry.onsubmit=e=>{
  e.preventDefault();
  if(!localPreview&&Date.now()<launch){refreshCountdown();return}
  if(!unlocked&&pass.value!=='2027'){
    const incomplete=pass.value.length<4;
    pass.value='';paintCode();
    pass.setAttribute('aria-invalid','true');
    $('#feedback').textContent=incomplete?'Chaar hindsay likho.':'Hint: 2026 ke baad wala saal.';
    pass.focus({preventScroll:true});
    if(!moonGarden.motion.matches)$('#code').animate([{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}],{duration:240});
    return;
  }
  unlocked=true;pass.blur();pass.value='';
  $('#gate').hidden=true;entry.classList.remove('locked');
  $('#occasion').textContent='Happy New Year 2027';
  if(!mutedByChoice)music();
  show('preface');
};
$('#continue-story').onclick=()=>show('garden');
const finalPopup=$('#final-message-popup');
function openFinalMessage(){
  if(!finalPopup.open)finalPopup.showModal();
}
$('#farewell-open').onclick=openFinalMessage;
$('#close-final-popup').onclick=()=>finalPopup.close();
$('#read-final-message').onclick=()=>{
  finalPopup.close();
  show('farewell');
};
$('#close-farewell').onclick=()=>show('finale');
$('#start-reels').onclick=()=>{reelIndex=0;show('reels')};
function stopReel(){
  reelVideo.pause();
  reelVideo.removeAttribute('src');
  reelVideo.load();
}
function renderReel(){
  reelVideo.pause();
  reelVideo.src=asset(reels[reelIndex]+'.mp4');
  reelVideo.load();
  $('#reel-step').textContent=reelIndex===0?'01 / 02':'02 / 02';
  $('#reel-title').textContent=reelIndex===0?'Tumhare liye.':'Bas yeh bhi…';
  reelVideo.setAttribute('aria-label',reelIndex===0?'Pehli reel':'Aakhri reel');
  $('#reel-next').textContent=reelIndex===0?'Next':'Aage chalo';
  reelVideo.play().catch(()=>{});
}
async function fadeTo(name){
  if(endingTransition)return;
  endingTransition=true;
  if(current==='reels')reelVideo.pause();
  const previous=current,panel=$('#'+previous);
  const animation=moonGarden.motion.matches?null:panel.animate(
    [{opacity:1},{opacity:0}],{duration:750,easing:'ease',fill:'forwards'});
  try{await animation?.finished}catch{}
  if(current===previous)show(name);
  animation?.cancel();
  endingTransition=false;
}
$('#reel-next').onclick=()=>{
  if(reelIndex===0){reelIndex=1;renderReel()}
  else fadeTo('last-reply');
};
$('#say-goodbye').onclick=()=>fadeTo('goodbye');
const farewellPaper=$('.farewell-paper');
farewellPaper.addEventListener('scroll',()=>{
  const range=farewellPaper.scrollHeight-farewellPaper.clientHeight;
  $('#farewell .read-progress i').style.transform='scaleX('+(range>0?farewellPaper.scrollTop/range:1)+')';
},{passive:true});
function reveal(){if(current==='garden')show('reveal')}
$('#skip').onclick=reveal;
function advanceGarden(delta){
  const range=garden.scrollHeight-garden.clientHeight;
  garden.scrollTo({top:Math.max(0,Math.min(range,garden.scrollTop+range*delta)),
    behavior:moonGarden.motion.matches?'instant':'smooth'});
}
$('#walk').onclick=()=>advanceGarden(garden.classList.contains('at-door')?1:.34);
$('#open-door').onclick=()=>advanceGarden(1);
document.addEventListener('gardenend',reveal);
$('#memories').onclick=()=>{index=0;show('album')};
$('#read').onclick=()=>show('letter');
function reading(){
  const range=paper.scrollHeight-paper.clientHeight;
  $('.read-progress i').style.transform='scaleX('+(range>0?Math.min(1,Math.max(0,paper.scrollTop/range)):1)+')';
}
paper.addEventListener('scroll',reading,{passive:true});
$('#close-letter').onclick=()=>show(returnTo);
$('#letter').onclick=e=>{if(e.target===$('#letter'))show(returnTo)};
back.onclick=()=>{
  if(current==='reels'&&reelIndex>0){reelIndex=0;renderReel();return}
  if(current==='album'&&index>0){step(-1);return}
  show(({garden:'cover',reveal:'cover',album:'reveal',letter:returnTo,finale:'letter',preface:'cover',farewell:'finale',reels:'farewell','last-reply':'reels'})[current]||'cover');
};
$('#replay').onclick=()=>{index=0;letterY=0;show('cover')};
$('#bloom').onclick=openFinalMessage;
// Keep the frame outside the portrait. The richest clusters sit below the chin.
for(let i=0;i<36;i++){
  const bud=document.createElement('b'),a=i/36*Math.PI*2;
  const top=i>=24&&i<=30;
  const dim=top?[10,13,15,18,14,11,9][i-24]:(i%4===0?12:i%2===0?9:6.4)*(1+.3*Math.sin(a));
  const kind=[0,1,3,2,1,2,3][i%7];
  const r=top?50.2:52.3+Math.sin(i*2.7)*1.4;
  bud.style.cssText='width:'+dim+'%;left:'+(50+r*Math.cos(a)-dim/2)+'%;top:'+(50+r*Math.sin(a)-dim/2)+'%;transform:rotate('+i*39+'deg);background-position:'+(kind%2*100)+'% '+Math.floor(kind/2)*100+'%;animation-delay:'+(1.54+i*.023)+'s';
  $('#wreath').append(bud);
}

function stopClip(){
  if(clip){clip.onplay=clip.onpause=null;clip.pause();clip.removeAttribute('src');clip.load();clip=null}
  $('#media').replaceChildren();
}
function updatePlay(){
  if(!clip)return;
  videoPlay.classList.toggle('paused',clip.paused);
  videoPlay.setAttribute('aria-label',clip.paused?'Play video':'Pause video');
}
videoPlay.onclick=()=>{
  if(!clip)return;
  if(clip.paused)clip.play().catch(updatePlay);else clip.pause();
};
chapters.forEach((ch,i)=>{
  const dot=document.createElement('button');
  dot.setAttribute('aria-label',ch.title);
  dot.onclick=()=>{if(i!==index){index=i;renderMemory()}};
  $('#steps').appendChild(dot);
});
function renderMemory(){
  stopClip();
  const ch=chapters[index],box=$('#media');
  const node=document.createElement(ch.video?'video':'img');
  if(ch.video){
    clip=node;clip.loop=true;clip.muted=true;clip.playsInline=true;clip.defaultMuted=true;
    clip.setAttribute('playsinline','');clip.setAttribute('muted','');
    clip.setAttribute('aria-label',ch.caption);
    if(ch.photo)clip.poster=asset(ch.photo+'.webp');
    clip.onplay=clip.onpause=updatePlay;
    clip.src=asset(ch.video+'.mp4');
  }else{
    node.alt=ch.caption;node.src=asset(ch.photo+'.webp');node.draggable=false;
  }
  node.style.objectPosition=ch.position;
  box.append(node);
  videoPlay.hidden=!clip;
  if(clip){
    updatePlay();
    if(!moonGarden.motion.matches)clip.play().catch(updatePlay);
  }
  $('#caption').textContent=ch.caption;
  $('#moment').textContent=ch.place;
  $('#heading').textContent=ch.title;
  $('#story').textContent=ch.text;
  $('#answers').hidden=!ch.answers;$('#reply').textContent='';
  all('#answers button').forEach(el=>el.classList.remove('chosen'));
  all('#steps button').forEach((el,i)=>el.setAttribute('aria-current',String(i===index)));
  const next=$('#next');
  next.textContent=index===chapters.length-1?'Khat kholo':'Agli yaad';
  if(index===chapters.length-1)next.insertAdjacentHTML('afterbegin','<svg class="icon"><use href="#mail"/></svg>');
  const memory=$('#memory');memory.classList.remove('switch');void memory.offsetWidth;memory.classList.add('switch');
  $('#album').scrollTop=0;
}
function step(delta){
  if(current!=='album')return;
  if(index+delta<0)show('reveal');
  else if(index+delta>=chapters.length)show('letter');
  else {index+=delta;renderMemory()}
}
$('#next').onclick=()=>step(1);
all('#answers button').forEach((el,i)=>el.onclick=()=>{
  all('#answers button').forEach(b=>b.classList.toggle('chosen',el===b));
  $('#reply').textContent=replies[i];
  $('#next').scrollIntoView({block:'nearest',behavior:moonGarden.motion.matches?'instant':'smooth'});
});
$('#album').addEventListener('touchstart',e=>{
  swipeStart=e.touches.length===1?e.touches[0]:null;
},{passive:true});
$('#album').addEventListener('touchend',e=>{
  if(!swipeStart)return;
  const end=e.changedTouches[0],dx=end.clientX-swipeStart.clientX,dy=end.clientY-swipeStart.clientY;
  swipeStart=null;
  if(Math.abs(dx)>52&&Math.abs(dx)>1.6*Math.abs(dy))step(dx<0?1:-1);
},{passive:true});

document.addEventListener('keydown',e=>{
  if($('#gift').open||finalPopup.open||current==='goodbye'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(current==='album'&&e.key==='ArrowRight')step(1);
  if(current==='album'&&e.key==='ArrowLeft')step(-1);
  if(current!=='cover'&&e.key==='Escape')back.click();
  if(current==='cover'&&!unlocked&&!pass.disabled&&document.activeElement!==pass&&/^\d$/.test(e.key)){
    e.preventDefault();pass.focus({preventScroll:true});pass.value=e.key;paintCode();
  }
  if(current==='garden'&&e.key==='ArrowRight'){e.preventDefault();advanceGarden(.33)}
  if(current==='garden'&&e.key==='ArrowLeft'){e.preventDefault();advanceGarden(-.33)}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    resumeSong=!song.paused;resumeClip=clip&&!clip.paused;resumeReel=current==='reels'&&!reelVideo.paused;
    song.pause();clip?.pause();reelVideo.pause();
  }else{
    if(resumeSong&&!mutedByChoice)music();
    if(resumeClip)clip?.play().catch(updatePlay);
    if(resumeReel&&current==='reels')reelVideo.play().catch(()=>{});
  }
});
$('#close').onclick=()=>$('#gift').close();
const portraits=['smile','laugh','glance','flowers','grad','rose'];
const chosen=portraits.map((file,i)=>{
  const btn=document.createElement('button'),im=new Image();
  im.src=asset(file+'.webp');im.alt='Photo '+(i+1);
  btn.append(im);btn.onclick=()=>makeCard(i);
  $('#photos').appendChild(btn);
  return im;
});
let selection=0;
$('#keepsake').onclick=()=>makeCard(selection);
async function makeCard(i){
  selection=i;
  chosen.forEach((p,j)=>p.parentNode.setAttribute('aria-pressed',String(i===j)));
  const btn=$('#keepsake');btn.disabled=true;
  try{
    const photo=chosen[i],{roses,poster}=moonGarden;
    await Promise.all([photo.decode(),roses.decode(),poster.decode(),document.fonts.ready]);
    if(i!==selection)return;
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=1080;canvas.height=1920;
    g.drawImage(poster,0,0,1080,1920);
    g.save();g.beginPath();g.arc(540,758,250,0,Math.PI*2);g.clip();
    const edge=photo.naturalWidth;
    if(i===0){g.translate(290,508);moonGarden.drawFace(g,photo,500,500)}
    else g.drawImage(photo,0,(photo.naturalHeight-edge)*[0,.28,.21,.38,.29,0][i],edge,edge,290,508,500,500);
    g.restore();
    const fog=g.createLinearGradient(0,1000,0,1620);
    fog.addColorStop(0,'#05132d00');fog.addColorStop(.43,'#061535b8');fog.addColorStop(.71,'#061535b8');fog.addColorStop(1,'#04143300');
    g.fillStyle=fog;g.fillRect(0,1000,1080,620);
    const tile=roses.naturalWidth/2;
    for(let i=0;i<34;i++){
      const a=i/17*Math.PI,s=i%4===0?90:56,kind=i%4;
      const d=(i>22&&i<29)?Math.max(78,s):s;
      g.drawImage(roses,kind%2*tile,Math.floor(kind/2)*tile,tile,tile,540+253*Math.cos(a)-d/2,758+253*Math.sin(a)-d/2,d,d);
    }
    g.textAlign='center';g.shadowColor='#081333';g.shadowBlur=16;g.shadowOffsetY=5;
    g.fillStyle='#fff7ed';g.font='126px Love';g.fillText('Mera chaand, Mifra',540,1175,940);
    g.font='54px Poem';g.fillText('Happy New Year 2027',540,1280);
    g.font='70px Love';g.fillText('Tumhara Hamoo',540,1420);
    const url=canvas.toDataURL('image/jpeg',.94);
    $('#postcard').src=$('#download').href=url;
    $('#download').download='Mifra-2027.jpg';
    if(!$('#gift').open)$('#gift').showModal();
  }catch{
    $('#postcard').src=$('#download').href=chosen[i].src;
    $('#download').download='Mifra.webp';if(!$('#gift').open)$('#gift').showModal();
  }finally{btn.disabled=false}
};
