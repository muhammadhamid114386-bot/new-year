// Only embedded into the single-file edition. Some browser engines cannot seek
// into a video or a music track inside a local HTML data URL.
function offlineClip(name) {
  const images=window.movieFrames[name];
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  const cache=new Map();
  let played=0,since=0,frame=-1,request=0,removed=false;
  const time=()=>played+(canvas.paused?0:(performance.now()-since)/1000);
  function picture(n){
    if(!cache.has(n)){
      const img=new Image();
      img.src='data:image/webp;base64,'+images[n];
      if(cache.size>10)cache.delete(cache.keys().next().value);
      cache.set(n,img);
    }
    return cache.get(n);
  }
  function paint(){
    if(removed)return;
    const n=Math.floor(time()*14)%images.length;
    const img=picture(n);
    for(let j=1;j<5;j++)picture((n+j)%images.length);
    if(frame!==n&&img.naturalWidth){
      if(canvas.width!==img.naturalWidth||canvas.height!==img.naturalHeight){
        canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      }
      g.drawImage(img,0,0);frame=n;
    }
    if(!canvas.paused||frame===-1)request=requestAnimationFrame(paint);
  }
  canvas.paused=true;
  canvas.play=async function(){
    if(!canvas.paused||removed)return;
    since=performance.now();canvas.paused=false;canvas.onplay?.();
    cancelAnimationFrame(request);paint();
  };
  canvas.pause=function(){
    if(canvas.paused)return;
    played=time();canvas.paused=true;canvas.onpause?.();
  };
  canvas.load=()=>{removed=true;cancelAnimationFrame(request);cache.clear()};
  Object.defineProperty(canvas,'currentTime',{get:time});
  request=requestAnimationFrame(paint);
  return canvas;
}
function offlineMusic(element) {
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(!AudioEngine)return element;
  let engine=null,loop=null,buffer=null,native=false;
  const player={
    paused:true,volume:.5,
    async play(){
      if(!player.paused)return;
      player.paused=false;player.onplay?.();
      try{
        if(native)return await element.play();
        if(!engine)engine=new AudioEngine();
        const running=engine.resume();
        if(!buffer){
          const bytes=Uint8Array.from(atob(element.src.split(',')[1]),c=>c.charCodeAt(0));
          buffer=new Promise((yes,no)=>engine.decodeAudioData(bytes.buffer,yes,no));
        }
        const music=await buffer;
        await running;
        if(player.paused||loop)return;
        loop=engine.createBufferSource();loop.buffer=music;loop.loop=true;
        const gain=engine.createGain();gain.gain.value=player.volume;
        loop.connect(gain);gain.connect(engine.destination);loop.start();
      }catch{
        native=true;element.volume=player.volume;
        if(!player.paused)await element.play().catch(()=>{player.paused=true;player.onpause?.()});
      }
    },
    pause(){
      player.paused=true;player.onpause?.();
      if(native)element.pause();else if(engine)engine.suspend().catch(()=>{});
    }
  };
  return player;
}
