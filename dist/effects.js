'use strict';
// The sky is fixed. Flowers on both sides of the path use a moving pinhole camera.
const moonGarden = (() => {
  const canvas = document.querySelector('#world');
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI, TAU = 2*pi, sin = Math.sin, cos = Math.cos;
  const rand = (a,b) => a + Math.random()*(b-a);
  const clamp = x => Math.max(0,Math.min(x,1));
  const smooth = x => (x=clamp(x), x*x*(3-2*x));
  const list = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
  const image = src => { const i = new Image(); i.src=src; return i; };
  const roses = image('assets/roses.webp');
  const plants = image('assets/bushes.webp');
  const poster = image('assets/portrait.webp');
  let w,h,ratio,scene='cover',elapsed=0,clock=0,last=0,nextBurst=0,bursts=[],sparks=[];
  let sprites=[],portraitDust=[],target=null,travel=0,completion=0;
  const garden=document.getElementById('garden');
  const gardenText=garden.querySelector('.garden-text'),meter=garden.querySelector('.distance i');
  const orchard=document.getElementById('orchard'),gate=document.getElementById('hedge');
  const dusk=document.getElementById('dusk');
  const paving=document.getElementById('paving'),wood=document.getElementById('wood');
  const latch=document.getElementById('open-door'),walk=document.getElementById('walk');
  const walkLabel=document.getElementById('walk-label');
  const guide=matchMedia('(pointer:coarse)').matches?'Swipe up to explore':'Scroll to explore';
  const crops=[], beds=[];
  // The portal and the swinging leaf share one texture so every edge meets at rest.
  wood.prepend(gate.querySelector('.wall').cloneNode(false));
  gate.querySelector('.beyond').append(poster.cloneNode(false));
  let lastCamera='',nearDoor=null;
  const stones=image('assets/path.webp'),floor=paving.getContext('2d');
  // Downsample the stone texture more along the direction of travel. Faraway
  // paving occupies very little vertical space and otherwise shimmers on scroll.
  const tiles=[];
  function preparePath(){
    for(const [width,height] of [[1024,1024],[768,512],[512,240],[384,112],[256,56],[128,24]]){
      const tile=offscreen(width);tile.height=height;
      const g=tile.getContext('2d');
      g.imageSmoothingQuality='high';
      g.drawImage(tiles.at(-1)||stones,0,0,width,height);
      if(!tiles.length){
        const edge=g.createLinearGradient(0,0,width,0);
        edge.addColorStop(0,'#04120f');edge.addColorStop(.21,'#04100d9c');
        edge.addColorStop(.39,'#050c1300');edge.addColorStop(.61,'#050c1300');
        edge.addColorStop(.79,'#04100d9c');edge.addColorStop(1,'#04120f');
        g.fillStyle=edge;g.fillRect(0,0,width,height);
      }
      tiles.push(tile);
    }
    lastCamera='';
  }
  function drawPath(dist,tileWidth,step,horizon,eye,focus){
    if(!tiles.length)return;
    const width=paving.width,height=paving.height;
    const dy=h/(2*height),dx=width/w;
    const top=Math.max(0,Math.floor((step-h/2-2)/dy));
    const length=tileWidth*1.5;
    floor.clearRect(0,0,width,height);
    // Project each visible row onto a horizontal ground plane. Mirroring every
    // other tile keeps the moss, petals and stone joints continuous at its ends.
    for(let row=top;row<height;row++){
      const y=h/2+(row+.5)*dy-horizon;
      const scale=y/eye;
      const z=focus/scale;
      const line=length*y/(dy*z);
      const tile=tiles[line>680?0:line>348?1:line>165?2:line>76?3:line>38?4:5];
      const sampleY=(1-Math.abs(((Math.max(0,dist-z)/length)%2)-1))*(tile.height-1);
      const span=tileWidth*scale*dx;
      floor.drawImage(tile,0,sampleY,tile.width,1,(width-span)/2,row,span,1);
    }
    const spill=floor.createLinearGradient(0,top,0,top+18/dy);
    spill.addColorStop(0,'#130804bc');spill.addColorStop(1,'#17080200');
    floor.fillStyle=spill;floor.fillRect(0,top,width,18/dy);
  }
  if(stones.naturalWidth)preparePath();else stones.onload=preparePath;

  let seed=461;
  function sample(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // Distances in metres, measured from the threshold back towards the viewer.
  for(const side of [-1,1])for(let row=0;row<4;row++){
    for(let fromDoor=.06;fromDoor<=10;fromDoor+=.38+.34*sample()+row*.09){
      const size=.86+.4*sample()+row*.18;
      beds.push({side,row,fromDoor,size,edge:.03+row*.55+sample()*.18,
        kind:[0,2,1,2,0,3,1][Math.floor(sample()*7)],
        angle:(sample()-.5)*.26,flipped:sample()>.5,phase:sample()*TAU});
    }
  }
  beds.sort((a,b)=>a.fromDoor-b.fromDoor);
  const pollen=list(50,()=>[sample(),sample(),sample()*TAU]);
  const shadow=offscreen(128),sg=shadow.getContext('2d');
  const vignette=sg.createRadialGradient(64,64,0,64,64,64);
  vignette.addColorStop(0,'#010603e8');vignette.addColorStop(.55,'#030604aa');vignette.addColorStop(1,'#01100600');
  sg.fillStyle=vignette;sg.fillRect(0,0,128,128);
  function prepareBushes(){
    for(let i=0;i<4;i++){
      const d=plants.naturalWidth/2;
      const full=offscreen(520),g=full.getContext('2d');
      g.drawImage(plants,i%2*d+4,Math.floor(i/2)*d+5,d-8,d-10,0,0,520,520);
      // Overlapping, softened bases hide cut edges between branches.
      g.globalCompositeOperation='source-atop';
      const undergrowth=g.createLinearGradient(0,0,0,520);
      undergrowth.addColorStop(0,'#12111825');undergrowth.addColorStop(.45,'#0b0e1939');
      undergrowth.addColorStop(1,'#0108049a');g.fillStyle=undergrowth;g.fillRect(0,0,520,520);
      g.globalCompositeOperation='destination-in';
      const alpha=g.createLinearGradient(0,0,0,520);
      alpha.addColorStop(0,'#0000');alpha.addColorStop(.035,'#000');alpha.addColorStop(.77,'#000');alpha.addColorStop(1,'#0000');
      g.fillStyle=alpha;g.fillRect(0,0,520,520);
      const mip=[full];
      for(let n of [256,128,64,32]){
        const small=offscreen(n),sg=small.getContext('2d');
        sg.imageSmoothingQuality='high';sg.drawImage(mip.at(-1),0,0,n,n);mip.push(small);
      }
      crops.push(mip);
    }
  }
  if(plants.naturalWidth)prepareBushes();else plants.onload=prepareBushes;
  const stars=list(115,()=>[Math.random(),Math.random(),rand(.4,1.65),rand(0,TAU)]);
  const petals=list(21,()=>[Math.random(),Math.random(),rand(3,10),rand(.55,1.15),rand(0,TAU)]);
  const flowers=list(365,i=>({kind:i%7===1?3:i%3,a:rand(-.7,.7),phase:rand(0,TAU)}));
  function offscreen(size){
    const el=document.createElement('canvas'); el.width=el.height=size;return el;
  }
  const halo=offscreen(64);
  const light=halo.getContext('2d'), grad=light.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'#fff9d5');grad.addColorStop(.09,'#ffe4a9');
  grad.addColorStop(.27,'#ffbe665c');grad.addColorStop(1,'#ff9d4200');
  light.fillStyle=grad;light.fillRect(0,0,64,64);
  function prepareRoses(){
    sprites=list(4,i=>{
      const el=offscreen(224),g=el.getContext('2d');
      const d=roses.naturalWidth/2;
      g.imageSmoothingQuality='high';
      g.drawImage(roses,i%2*d,Math.floor(i/2)*d,d,d,0,0,224,224);
      return el;
    });
  }
  if(roses.naturalWidth)prepareRoses();else roses.onload=prepareRoses;
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    ratio=Math.min(devicePixelRatio||1,1.8,2000/Math.max(w,h));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const floorRatio=Math.min(1.45,ratio,1500/w,1200/h);
    paving.width=Math.round(w*floorRatio);paving.height=Math.round(h*floorRatio*.5);
    lastCamera='';
    if(scene==='reveal')target=frameBounds();
    if(scene==='garden')garden.scrollTop=travel*(garden.scrollHeight-garden.clientHeight);
  }
  // The source video begins at the forehead. A feathered headroom area lifts
  // the frame above it without stretching the face or changing the source.
  function drawFace(g,photo,width,height){
    const imageWidth=width*1.11, y=.027*height, x=-width*.11;
    const base=g.createLinearGradient(0,0,0,height);
    base.addColorStop(0,'#141328');base.addColorStop(.27,'#422f42');base.addColorStop(.55,'#151830');
    g.fillStyle=base;g.fillRect(0,0,width,height);
    g.drawImage(photo,x,y,imageWidth,imageWidth*photo.naturalHeight/photo.naturalWidth);
    const soft=g.createLinearGradient(0,y,0,y+imageWidth*photo.naturalHeight/photo.naturalWidth*.025);
    soft.addColorStop(0,'#2c2236');soft.addColorStop(1,'#422f4200');
    g.fillStyle=soft;g.fillRect(0,y-1,width,height-y+1);
  }
  function frameBounds(){
    const r=document.querySelector('.matte').getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,sw:r.width,sh:r.height};
  }
  function portraitParticles(){
    target=frameBounds();
    const mini=offscreen(76),g=mini.getContext('2d',{willReadFrequently:true});
    const photo=document.getElementById('portrait-photo');
    let data;
    try{
      drawFace(g,photo,70,76);
      data=g.getImageData(0,0,70,76).data;
    }catch{}
    portraitDust=[];
    for(let a=0;a<70;a++) for(let b=0;b<76;b++){
      const x=(a-34.5)/70,y=(b-37.5)/76;
      if(x*x+y*y>.241)continue;
      const n=(b*70+a)*4;
      const color=data && data[n+3]?'rgb('+data[n]+','+data[n+1]+','+data[n+2]+')':'#ffd6b2';
      portraitDust.push({x,y,color,u:rand(-.54,.54),v:rand(.35,1.05),speed:rand(.64,1.08)});
    }
  }
  function portraitIn(t){
    if(!target||t>2.75)return;
    target=frameBounds();
    for(const pt of portraitDust){
      const q=smooth(t*pt.speed*.88),k=1-q,sw=target.sw;
      const x=target.x+sw*pt.x+k*(pt.u*w+45*sin(q*5+pt.v*8));
      const y=target.y+target.sh*pt.y+k*pt.v*h;
      const d=sw/64;
      ctx.globalAlpha=clamp(t*2)*(1-smooth((t-2.04)*1.7));
      if(q>.88){
        ctx.fillStyle=pt.color;
        ctx.fillRect(x-d/2,y-d/2,d,d);
      }else{
        ctx.fillStyle=pt.u>.04?'#ffecb8':'#ffacba';
        ctx.beginPath();ctx.arc(x,y,Math.max(.5,d*(.19+.21*q)),0,TAU);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }
  function glow(x,y,r,a){ctx.globalAlpha=clamp(a);ctx.drawImage(halo,x-r,y-r,r*2,r*2)}
  function ambient(t){
    const simple=scene==='letter'||scene==='album'||scene==='farewell'||scene==='preface';
    const sw=w>h?1:.7;
    for(let i=0;i<(simple?25:stars.length);i++){
      const [u,v,r,p]=stars[i];
      const x=w*u+8*sin(t*.35+p),y=h*v+12*cos(t*.42+p);
      const alpha=.48+.46*sin(t*(.5+r*.58)+p);
      if(v<.55){
        ctx.globalAlpha=alpha*.78;ctx.fillStyle=i%2?'#fff9ee':'#ffd9bf';
        ctx.beginPath();ctx.arc(x,y,r*.75*sw,0,TAU);ctx.fill();
        if(i%4===0){
          ctx.fillRect(x-.45,y-3*r,.9,6*r);ctx.fillRect(x-2*r,y-.4,4*r,.8);
          glow(x,y,9*r,alpha*.52);
        }
      }else if(!simple){
        glow(x,y,r*8,alpha*.96);
        if(scene==='cover'&&i%2){
          const travel=(t*.07+v)%1;
          const cx=w*.5+sin(t*.13+p*3)*w*(.035+.047*travel);
          ctx.globalAlpha=alpha*.64;ctx.fillStyle='#ffddb5';
          ctx.fillRect(cx,h*(.63+.25*travel),2+r*4,1);
        }
      }
    }
    ctx.globalAlpha=1;
    if(simple||motion.matches)return;
    for(let i=0;i<(w<600?10:petals.length);i++){
      const [u,v,r,s,p]=petals[i],phase=p+t*s;
      const x=(u>.5?.72+.29*u:.57*u)*w+sin(phase*.54)*w*.065;
      const y=h*((v+t*.041*s)%1.12-.08);
      const sz=r*(w>700?1.2:.85);
      ctx.save();ctx.translate(x,y);ctx.rotate(sin(phase*.87)*1.5+t*.35);
      ctx.scale(sz*(.25+Math.abs(sin(phase))),sz);
      const paint=ctx.createLinearGradient(-.5,-1,.4,1);
      paint.addColorStop(0,i%3?'#fe7485':'#ffb7bd');paint.addColorStop(.45,i%3?'#c31842':'#e94869');paint.addColorStop(1,'#660c33');
      ctx.fillStyle=paint;ctx.globalAlpha=.8;
      ctx.beginPath();ctx.moveTo(-1,-.4);ctx.bezierCurveTo(-.46,-1.2,.55,-1.15,.74,-.53);ctx.quadraticCurveTo(1.1,.4,.7,1.12);ctx.bezierCurveTo(.42,.58,-1,.82,-1,-.4);ctx.fill();ctx.restore();
    }
  }
  function butterfly(x,y,s,t){
    ctx.save();ctx.translate(x,y);ctx.rotate(.22*sin(t*2.4));
    glow(0,0,s*2.45,.57);ctx.globalAlpha=1;
    const wing=.19+.81*Math.abs(sin(t*9.4));
    for(const side of [1,-1]){
      ctx.save();ctx.scale(s*side*wing,s);
      const paint=ctx.createLinearGradient(0,0,1,-.36);
      paint.addColorStop(0,'#d8f4ff');paint.addColorStop(.34,'#83e6ff');paint.addColorStop(.72,'#3284f8');paint.addColorStop(.96,'#102343');
      ctx.fillStyle=paint;ctx.strokeStyle='#05184e';ctx.lineWidth=.04;
      ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(.15,-.56,1.4,-1.32,.95,-.51);ctx.quadraticCurveTo(.94,-.14,.49,.05);ctx.bezierCurveTo(.95,.16,.55,1.09,.23,.54);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#e9f6ff';ctx.beginPath();ctx.arc(.78,-.55,.052,0,TAU);ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle='#121538';ctx.beginPath();ctx.ellipse(0,0,s*.05,s*.34,0,0,TAU);ctx.fill();ctx.restore();
  }
  // A single level camera projects the paving plane, flowers and door.
  function frameGarden(p,opening,zoom){
    const eye=1.49, horizon=h*.494, focus=h*.78;
    const approach=Math.min(1,p/.79);
    const dist=11.45-7.61*approach*(1.16-.16*approach)-.30*opening;
    const depth=focus/dist;
    const tileWidth=Math.min(3.55,Math.max(2.24,5.15*w/h));
    const step=horizon+eye*depth;
    const wall=depth*2.86/751;
    const key=[w,h,p,zoom].join();
    if(key!==lastCamera){
      lastCamera=key;
      dusk.style.opacity=smooth((p-.57)/.201);
      drawPath(dist,tileWidth,step,horizon,eye,focus);
      gate.style.transform='translate3d('+(-768*wall)+'px,'+(step-1019*wall)+'px,0) scale('+wall+')';
      wood.style.transform='rotateY('+(opening*101)+'deg)';
      wood.style.visibility=opening>.94?'hidden':'visible';
      wood.style.setProperty('--shade',String(opening*.88));
      latch.style.width=(310*wall)+'px';
      latch.style.height=(760*wall)+'px';
      latch.style.top=(step-414*wall)+'px';
      gardenText.style.opacity=1-smooth((p-.035)/.245);
      gardenText.style.transform='translateY(-'+(50+36*p)+'%)';
      meter.style.transform='scaleX('+p+')';
      orchard.classList.toggle('crossing',zoom>0);
      orchard.style.transform=zoom?'scale('+(1+zoom*2)+')':'none';
      orchard.style.opacity=zoom?String(1-smooth((zoom-.28)/.72)):'';
      garden.classList.toggle('passing',zoom>0);
      const cue=p>=.895?'Andar chalo':p>=.61?'Darwaza kholo':guide;
      if(nearDoor!==cue){
        nearDoor=cue;
        garden.classList.toggle('at-door',p>=.61);
        walkLabel.textContent=cue;
        walk.setAttribute('aria-label',cue);
        latch.setAttribute('aria-label',p>=.895?cue:'Darwaza kholo');
      }
    }
    return {eye,horizon,focus,dist,step,wall,curb:tileWidth*.208};
  }
  function plantRoses(cam,wind,fade){
    if(!crops.length||fade<.005)return;
    for(const b of beds){
      const z=cam.dist-b.fromDoor;
      if(z<.68)continue;
      const depth=cam.focus/z,size=b.size*depth;
      const x=w*.5+(cam.curb+b.edge+b.size*.43)*b.side*depth;
      const y=cam.horizon+cam.eye*depth;
      if(x+size*.69<0||x-size*.69>w||y-size*1.09>h)continue;
      const gust=.014*sin(b.fromDoor*1.61+wind*1.04)+.007*sin(wind*1.41+b.phase);
      const source=crops[b.kind][size*ratio>310?0:size*ratio>162?1:size*ratio>80?2:size*ratio>40?3:4];
      const light=(1-.46*smooth((z-2)/10))*smooth((z-.7)/.75);
      ctx.globalAlpha=fade*.96;
      ctx.drawImage(shadow,x-size*.75,y-size*.23,size*1.5,size*.44);
      if(!b.row){
        const width=size*.46;
        const left=x-b.side*size*.30-width*.5;
        ctx.globalAlpha=fade*light*.95;
        ctx.drawImage(crops[(b.kind+1)%4][width*ratio>168?1:width*ratio>84?2:3],left,y-width*.83,width,width);
      }
      ctx.save();
      ctx.translate(x,y);ctx.rotate(b.angle+gust);
      if(b.flipped)ctx.scale(-1,1);
      ctx.globalAlpha=fade*light;
      ctx.drawImage(source,-size*.5,-size,size,size);
      ctx.restore();
    }
  }
  function gardenLights(cam,wind,opening,fade){
    const {wall,step}=cam;
    const radius=wall*145;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const [u,v,a] of pollen){
      const x=w/2+(u-.5)*Math.max(w,radius*4)+12*sin(a+wind*.58);
      const y=step+(v-.71)*h*.53+19*cos(a+wind*.76);
      const strength=fade*(.35+.30*sin(wind*1.6+a));
      glow(x,y,3+6*v,strength);
    }
    if(opening>.002){
      const x=w/2+radius*(1-opening)*.97;
      const shine=fade*sin(opening*pi);
      ctx.save();ctx.translate(x,step-391*wall);ctx.scale(1,1.9);
      glow(0,0,2.38*radius,shine*.78);
      ctx.restore();
      ctx.translate(w/2,step);ctx.scale(1,.27);
      glow(0,0,radius*3.3,opening*fade*.65);
    }
    ctx.restore();
  }
  function fly(t,dt){
    const max=garden.scrollHeight-garden.clientHeight;
    const desired=max>0?clamp(garden.scrollTop/max):0;
    // Keep the hinge visible, even if a single fling reaches the end.
    const diff=(desired-travel)*(1-Math.exp(-dt*15));
    const speed=travel<.72?1.16:.178;
    travel+=motion.matches?desired-travel:Math.min(diff,dt*speed);
    if(Math.abs(desired-travel)<.0003)travel=desired;
    if(desired>.995&&travel>.988)completion+=dt;
    else completion=0;
    const zoom=motion.matches?0:smooth((completion-.24)/.95);
    const p=travel,wind=motion.matches?0:t;
    const opening=smooth((p-.775)/.204);
    const cam=frameGarden(p,opening,zoom);
    const visibility=(motion.matches?1:smooth(t/.74))*(1-smooth(zoom*2.8));
    ctx.save();
    plantRoses(cam,wind,visibility);
    gardenLights(cam,wind,opening,visibility);
    const flutter=visibility*(1-smooth((p-.47)/.24));
    if(flutter>.01){
      const s=wind*.67;
      butterfly(w*(.22+.105*sin(s+p*6)),h*(.505+.066*cos(s*1.36+p*5)),Math.min(19,w*.038)*flutter,wind);
      butterfly(w*(.77-.10*sin(s*.84+p*7+.52)),h*(.605+.068*cos(s*1.4+p*6)),Math.min(14,w*.027)*flutter,wind+2);
    }
    const shade=ctx.createLinearGradient(0,h*.76,0,h);
    shade.addColorStop(0,'#01090700');shade.addColorStop(1,'#020912d6');
    ctx.globalAlpha=visibility;ctx.fillStyle=shade;ctx.fillRect(0,h*.76,w,h*.24);
    ctx.restore();
    if(completion>(motion.matches?.1:1.19))document.dispatchEvent(new Event('gardenend'));
  }
  function finalFlowers(t){
    if(!sprites.length)return;
    for(let i=0;i<365;i++){
      const f=flowers[i],level=Math.floor(i/73),j=i%73;
      const progress=smooth((t-(level*.16+f.phase*.18))*1.5);
      const size=(.027+level*.012)*Math.min(w*1.14,h*1.44)*progress;
      const u=j/72;
      const x=w*u;
      const base=h*(.935+level*.018-.18*Math.pow(Math.abs(u-.5)*2,4));
      const y=base+.47*size*sin(f.phase)+size*(1-progress);
      ctx.save();ctx.translate(x,y);ctx.rotate(f.a);ctx.drawImage(sprites[f.kind],-size/2,-size/2,size,size);ctx.restore();
    }
  }
  function fire(x,y,heart=false){
    const colors=['#ffe2a9','#ff90b1','#ffe4ce','#b7e2ff'];
    const color=colors[Math.floor(Math.random()*4)];
    const radius=Math.min(h*.22,w*.18)*rand(.64,1.22);
    const tails=list(70,i=>{
      const a=TAU*i/70,v=heart?1:rand(.35,1);
      const u=heart?sin(a)**3:v*cos(a),b=heart?-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16:v*sin(a);
      return {dx:u*radius,dy:b*radius,bright:rand(.5,1)};
    });
    bursts.push({x,y,tails,color,start:clock});
    if(bursts.length>7)bursts.shift();
  }
  function fireworks(){
    if(clock>nextBurst){
      fire(w*rand(.12,.88),h*rand(.07,.31),Math.random()<.36);nextBurst=clock+rand(.53,1.15);
    }
    bursts=bursts.filter(b=>clock-b.start<2);
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const b of bursts){
      const age=clock-b.start,r=1-Math.exp(-age*3.2);
      const trail=1-Math.exp(-Math.max(0,age-.095)*3.2);
      ctx.strokeStyle=ctx.fillStyle=b.color;ctx.lineWidth=1;
      for(const p of b.tails){
        const x=b.x+p.dx*r,y=b.y+p.dy*r+age*age*26;
        ctx.globalAlpha=(1-age/2)*p.bright;
        ctx.beginPath();ctx.moveTo(b.x+p.dx*trail,b.y+p.dy*trail+Math.max(0,age-.085)**2*26);ctx.lineTo(x,y);ctx.stroke();ctx.fillRect(x-1,y-1,2,2);glow(x,y,4,(1-age/2)*p.bright*.95);
      }
    }
    ctx.restore();
  }
  function draw(now){
    requestAnimationFrame(draw);
    const delay=motion.matches?140:1000/(scene==='garden'||scene==='finale'||(scene==='reveal'&&elapsed<3)?60:32);
    if(document.hidden||now-last<delay-1)return;
    const dt=Math.min(.09,(now-last)/1000);last=now;elapsed+=dt;clock+=dt;
    ctx.clearRect(0,0,w,h);
    if(['farewell','reels','last-reply','goodbye'].includes(scene))return;
    if(scene==='garden')fly(elapsed,dt);
    if(scene==='cover'&&bursts.length&&!motion.matches)fireworks();
    if(scene==='finale'){
      finalFlowers(motion.matches?5:elapsed);
      if(!motion.matches)fireworks();
    }
    if(scene==='reveal'&&!motion.matches)portraitIn(elapsed);
    ambient(motion.matches?0:clock);
    sparks=sparks.filter(s=>clock-s.birth<.8);
    for(const s of sparks){let age=clock-s.birth;glow(s.x+s.dx*age,s.y+60*age*age+s.dy*age,9*(1-age),1-age/.8)}
    ctx.globalAlpha=1;

  }
  function trail(e,n){
    if(motion.matches||scene==='letter'||scene==='album'||scene==='farewell'||scene==='preface')return;
    if(scene==='finale'&&n>1)fire(e.clientX,e.clientY,true);
    for(let i=0;i<n;i++)sparks.push({x:e.clientX,y:e.clientY,birth:clock,dx:rand(-85,85),dy:rand(-116,18)});
    if(sparks.length>90)sparks.splice(0,sparks.length-90);
  }
  document.addEventListener('pointerdown',e=>trail(e,18),{passive:true});
  document.addEventListener('pointermove',e=>trail(e,1),{passive:true});
  window.addEventListener('resize',resize);resize();requestAnimationFrame(draw);
  return {roses,poster,motion,drawFace,celebrate(){
    if(scene!=='cover'||motion.matches)return;
    nextBurst=Infinity;
    fire(w*.23,h*.18,true);fire(w*.77,h*.18,true);
  },set(name,returning=false){
    if(scene==='garden'&&name!=='garden'){
      // A scaled, invisible garden must not enlarge the viewport when the
      // browser centres the keepsake dialog later.
      orchard.style.opacity='0';
      orchard.style.transform='none';
      orchard.classList.remove('crossing');
    }
    scene=name;elapsed=returning?4:0;bursts=[];nextBurst=0;
    if(name==='garden'){travel=0;completion=0;lastCamera='';nearDoor=null;orchard.style.transform='none';orchard.style.opacity=''}
    if(name==='reveal'&&!returning&&!motion.matches)portraitParticles();
  }};
})();
