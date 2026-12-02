const canvas = document.querySelector('#scene');
const ctx = canvas.getContext('2d');
const skip = document.querySelector('#skip');
const memorialStars = document.querySelector('.memorial-stars');
const copy = [document.querySelector('h1'), document.querySelector('.subtitle'), document.querySelector('.motto'), document.querySelector('.enter')];
const S = 768, cx = 384, cy = 310, duration = 21;
const scale = Math.min(1.75, Math.max(1, devicePixelRatio));
canvas.width = canvas.height = Math.round(S * scale);
ctx.scale(canvas.width/S, canvas.height/S);
let seed = 7243;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const clamp = x => Math.max(0, Math.min(1, x));
const lerp = (a,b,t) => a+(b-a)*t;
function smooth(t,a,b) {
  const x = clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
const stars = Array.from({length:155},()=>[random()*S,random()*S,random(),random()*7]);
const sprite = document.createElement('canvas');
sprite.width = sprite.height = 32;
const palettes = ['#ffcc7b','#c788ef','#fff0bc'].map(color=>{
  const image = sprite.cloneNode();
  const c = image.getContext('2d');
  const g = c.createRadialGradient(16,16,0,16,16,16);
  g.addColorStop(0,'#fff7dd');g.addColorStop(.14,color);g.addColorStop(.35,color+'83');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(0,0,32,32);
  return image;
});
const assets = {};
let particles = [];
function bitmap(name) {
  return new Promise((resolve,reject)=>{
    const image = new Image();
    image.onload=()=>{assets[name]=image;resolve();};
    image.onerror=reject;
    image.src=name+'.webp';
  });
}
function sample(name,count) {
  const source = document.createElement('canvas');
  source.width=source.height=S;
  const g=source.getContext('2d');
  g.drawImage(assets[name],0,0);
  const bytes=g.getImageData(0,0,S,S).data;
  const points=[];
  for(let y=90;y<590;y+=2) for(let x=165;x<599;x+=2) {
    const k=(y*S+x)*4;
    if(bytes[k+3]>215 && bytes[k]>20) points.push([x,y-40,bytes[k]]);
  }
  return Array.from({length:count},()=>points[Math.floor(random()*points.length)]);
}
function prepareParticles() {
  const a=sample('artemis',1400).concat(sample('corps',1600));
  const b=sample('chat',a.length);
  particles=a.map(([x,y,l],i)=>({x,y,tx:b[i][0],ty:b[i][1],l,phase:random()*Math.PI*2,r:random(),z:random(),delay:random()*.85,color:random()>.68?1:random()>.86?2:0}));
}
function image(name,opacity,{dx=0,dy=0,angle=0,pivotX=cx,pivotY=cy}={}) {
  if(opacity<=0) return;
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.translate(pivotX+dx,pivotY+dy);
  ctx.rotate(angle);
  ctx.translate(-pivotX,-pivotY);
  ctx.drawImage(assets[name],0,-40);
  ctx.restore();
}
function light(x,y,r,opacity) {
  ctx.globalAlpha=opacity;
  ctx.drawImage(palettes[0],x-r,y-r,2*r,2*r);
}
function background(t) {
  ctx.globalAlpha=1;
  ctx.fillStyle='#050307';ctx.fillRect(0,0,S,S);
  const lit=smooth(t,1.5,4.0);
  const g=ctx.createRadialGradient(360,285,22,360,285,390);
  g.addColorStop(0,'#24122f');g.addColorStop(.46,'#180d20');g.addColorStop(1,'#050307');
  ctx.globalAlpha=.22+lit*.78;
  ctx.fillStyle=g;ctx.fillRect(0,0,S,S);
  for(const [x,y,size,phase] of stars) {
    ctx.globalAlpha=(.16+.63*smooth(t,13.2,16.3))*(.2+.65*Math.sin(t*.9+phase)**2);
    ctx.fillStyle=size>.73?'#ffd796':'#af8abf';
    ctx.fillRect(x,y,.5+size*1.35,.5+size*1.35);
  }
  ctx.globalAlpha=1;
}
function ring(t) {
  const progress=smooth(t,13.35,15.85);
  if(!progress) return;
  ctx.save();
  ctx.globalAlpha=progress*(1-smooth(t,15.45,16.2));
  ctx.beginPath();ctx.arc(cx,cy,267,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);
  ctx.strokeStyle='#e7b770';ctx.lineWidth=1.35;ctx.shadowColor='#efab5c';ctx.shadowBlur=8;ctx.stroke();
  ctx.restore();
}
function swarm(t) {
  if(t<7.7 || t>14.45) return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const p of particles) {
    const out=smooth(t,7.7+p.delay,10.05+p.delay);
    const inside=smooth(t,10.6+p.delay*.4,13.75+p.delay*.55);
    if(!out || inside>=1) continue;
    const theta=Math.atan2(p.y-cy,p.x-cx)+out*(3.25+p.r*2.7)+(t-9)*.58;
    const depth=Math.sin(theta+p.phase)*(.35+p.z*.65);
    const perspective=1+depth*.26;
    const radius=(152+104*p.r)*perspective;
    const xx=cx+Math.cos(theta)*radius;
    const yy=cy+Math.sin(theta)*radius*.76+depth*18;
    const x=lerp(lerp(p.x,xx,out),p.tx,inside);
    const y=lerp(lerp(p.y,yy,out),p.ty,inside);
    const alpha=out**.46*(1-inside**2)*(.25+.75*Math.sin(t*5+p.phase)**2);
    ctx.globalAlpha=alpha*(.36+.6*p.r);
    const size=(.6+p.r**3*3.1)*perspective;
    ctx.drawImage(palettes[p.color],x-size,y-size,size*2,size*2);
  }
  ctx.restore();
}
function draw(t) {
  background(t);
  const settled=smooth(t,14.55,16.15);
  const moon=smooth(t,1.1,4.3);
  light(325,405,155,.19*moon*(1-settled));
  image('croissant',moon*(1-settled));
  const reveal=smooth(t,3.8,5.6)*(1-smooth(t,8,10.30));
  const bow=smooth(t,6.1,7.65);
  image('rameaux',reveal*.52,{angle:.018*Math.sin(t*1.54),pivotX:220,pivotY:535});
  image('corps',reveal);
  image('arc',reveal*.85,{angle:.014*Math.sin(t*1.3),pivotX:490,pivotY:480});
  image('artemis',reveal,{angle:.086*bow+Math.sin(t*2.05)*.011,dy:6*bow,pivotX:389,pivotY:311});
  light(437,224,83,.17*reveal);
  swarm(t);
  const lift=smooth(t,13.1,14.45);
  image('chat',smooth(t,11.9,13.7)*(1-settled),{dy:-12*(1-smooth(t,12.1,13.65)),angle:-.032*lift,pivotX:409,pivotY:535});
  ring(t);
  if(settled>0){
    ctx.save();
    ctx.globalAlpha=settled;
    ctx.fillStyle='#09060d';
    ctx.beginPath();ctx.arc(384,350,330,0,Math.PI*2);ctx.fill();
    ctx.restore();
    // Expand the disc beneath the existing cat, leaving its lower arc for the wordmark.
    ctx.save();
    ctx.translate(64,-3);ctx.scale(.835,.835);
    ctx.beginPath();ctx.arc(384,310,264,0,Math.PI*2);ctx.clip();
    image('embleme',settled);
    ctx.restore();
  }
  const sparkle=smooth(t,13.2,15.7);
  [[292,181,13],[464,113,8],[533,329,10]].forEach(([x,y,r],i)=> light(x,y,r,sparkle*(1-settled)*(.31+.5*Math.sin(t*2+i)**2)));
  ctx.globalAlpha=1;
  copy.forEach((element,i)=>{
    const p=smooth(t,16.0+i*.93,17.1+i*.93);
    element.style.opacity=p;
    element.style.transform=`translateY(${7*(1-p)}px)`;
  });
  memorialStars.style.opacity=smooth(t,15.2,17.4);
  copy[3].classList.toggle('ready',t>=18.8);
}
let tick,start,last=-Infinity,finished=false;
function play() {
  cancelAnimationFrame(tick);
  start=undefined;last=-Infinity;finished=false;
  skip.textContent='Passer l’introduction';
  tick=requestAnimationFrame(frame);
}
function finish() {
  cancelAnimationFrame(tick);
  draw(duration);finished=true;
  skip.textContent='Revoir l’introduction';
}
function frame(now) {
  start ??= now;
  const time=(now-start)/1000;
  if(time>=duration){finish();return;}
  if(now-last>=14){draw(time);last=now;}
  tick=requestAnimationFrame(frame);
}
Promise.all(['croissant','corps','artemis','arc','chat','embleme','rameaux'].map(bitmap)).then(()=>{
  prepareParticles();
  skip.addEventListener('click',()=>finished?play():finish());
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
  else play();
}).catch(()=>{
  skip.hidden=true;
  copy.forEach(element=>element.style.opacity=1);
  copy[3].classList.add('ready');
});
