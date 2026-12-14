import {sculpture} from './sculpture.js';
import {boot} from './desktop.js';
import {projects,site} from './projects.js';
import {files} from './work.js';
boot(site,[...projects,...files]);

const canvas=document.querySelector('canvas');
let render=sculpture(canvas);
const ctx=render ? null : canvas.getContext('2d');
const motion=document.querySelector('#motion');
const {sin,cos,PI}=Math;
// Sample a trefoil tube in cross sections. Draw the ribs back to front.
const rings=Array.from({length:270},(_,i)=>{
  const t=i*2*PI/270;
  return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-sin(3*t)];
});
let rotation=-.32, tilt=.35, drag, visible=true, last=0;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(){
  if(render)return render(rotation,tilt);
  ctx.clearRect(0,0,1000,920);
  const points=rings.map(([x,y,z])=>{
    const h=y*cos(tilt)-z*sin(tilt);
    return [500+113*(x*cos(rotation)-h*sin(rotation)),460+113*(x*sin(rotation)+h*cos(rotation)),y*sin(tilt)+z*cos(tilt)];
  });
  const discs=points.map(([x,y,z],i)=>{
    const [a,b,c]=points[(i+1)%points.length];
    const angle=Math.atan2(b-y,a-x);
    const ratio=Math.abs(c-z)/Math.hypot(a-x,b-y,c-z);
    return {x,y,z,angle,ratio};
  });
  discs.sort((a,b)=>a.z-b.z);
  for(const {x,y,z,angle,ratio} of discs){
    const r=97+z*4;
    const g=ctx.createLinearGradient(x-70,y-75,x+70,y+75);
    g.addColorStop(0,'#ff9e48');
    g.addColorStop(.34,'#ff6317');
    g.addColorStop(.7,'#ff4704');
    g.addColorStop(1,'#bc2902');
    ctx.beginPath();
    ctx.ellipse(x,y,Math.max(12,r*ratio),r,angle,0,PI*2);
    ctx.fillStyle=g;
    ctx.fill();
    ctx.fillStyle='rgba(98,15,0,'+Math.max(0,.12-z*.135)+')';
    ctx.fill();
    ctx.strokeStyle='#88200099';
    ctx.lineWidth=1.6;
    ctx.stroke();
  }
}
const preference=matchMedia('(prefers-reduced-motion: reduce)');
let speed=0, pitch=0, phase=0, request=0;
function schedule(){
  if(document.documentElement.classList.contains("opening"))return;
  if(!request && visible && !paused && !drag && !document.hidden && !document.querySelector('main').inert)
    request=requestAnimationFrame(frame);
}
function frame(time){
  request=0;
  if(paused || drag || !visible || document.querySelector('main').inert)return;
  if(time-last<15){schedule();return;}
  const dt=Math.min((time-last)/1000,.045);
  last=time;
  phase+=dt*.55;
  rotation+=dt*(.13+.045*sin(phase)+speed);
  tilt+=dt*(.092*cos(phase)+pitch);
  speed*=Math.exp(-4.6*dt);
  pitch*=Math.exp(-5*dt);
  draw();
  schedule();
}
function sync(){
  speed=pitch=0;
  motion.setAttribute('aria-label',paused?'Play rotation':'Pause rotation');
  motion.classList.toggle('paused',paused);
  schedule();
}
motion.textContent='';
motion.onclick=()=>{paused=!paused;sync()};
preference.onchange=e=>{paused=e.matches;sync()};
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  speed=pitch=0;
  drag={x:e.clientX,y:e.clientY,time:e.timeStamp};
};
canvas.onpointermove=e=>{
  if(!drag || !e.isPrimary)return;
  const gain=4/canvas.clientWidth;
  const dx=(e.clientX-drag.x)*gain, dy=(e.clientY-drag.y)*gain;
  const dt=Math.max(8,e.timeStamp-drag.time)/1000;
  rotation+=dx;
  tilt+=dy;
  speed=.6*speed+.4*dx/dt;
  pitch=.6*pitch+.4*dy/dt;
  drag={x:e.clientX,y:e.clientY,time:e.timeStamp};
  draw();
};
canvas.onlostpointercapture=e=>{
  if(!drag)return;
  const coast=v=>e.timeStamp-drag.time>100 || paused ? 0 : 3*Math.tanh(v/3);
  speed=coast(speed);
  pitch=coast(pitch);
  drag=null;
  schedule();
};
canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  rotation+=.12*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
  tilt+=.12*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
  draw();
};
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
new MutationObserver(schedule).observe(document.querySelector('main'),{attributes:true,attributeFilter:['inert']});
document.addEventListener("introend",schedule);
document.addEventListener('sculpturelive',schedule);
document.addEventListener('visibilitychange',schedule);
canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
canvas.addEventListener('webglcontextrestored',()=>{render=sculpture(canvas);draw()});
sync();
draw();

// Read geometry from stationary parents so transforms never feed back into scroll.
const cards=[...document.querySelectorAll('.grid button')];
const figure=canvas.parentElement;
const progress=document.createElement('div');
progress.className='reading-progress';
progress.setAttribute('aria-hidden','true');
document.body.append(progress);
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>n*n*(3-2*n);
let pendingScroll=false;
function updateScroll(){
  pendingScroll=false;
  const height=innerHeight;
  const total=document.documentElement.scrollHeight-height;
  const top=figure.getBoundingClientRect().top;
  const positions=cards.map(card=>card.getBoundingClientRect().top);
  const stacked=innerWidth<=760;
  progress.style.transform='scaleX('+clamp(scrollY/Math.max(1,total))+')';
  if(preference.matches)return;
  if(!paused && !drag){
    const turn=smooth(clamp(scrollY/Math.max(1,top+scrollY+figure.offsetHeight*.65)));
    figure.style.setProperty('--turn',turn);
  }
  cards.forEach((card,i)=>{
    const stagger=stacked?0:i*.055;
    const t=clamp((1-positions[i]/height-stagger)/.43);
    card.style.setProperty('--arrival',smooth(t));
    card.style.setProperty('--scan',clamp((t-.22)/.78));
  });
}
function queueScroll(){
  if(!pendingScroll){
    pendingScroll=true;
    requestAnimationFrame(updateScroll);
  }
}
window.addEventListener('scroll',queueScroll,{passive:true});
window.addEventListener('resize',queueScroll);
preference.addEventListener('change',queueScroll);
document.addEventListener('introend',queueScroll);
motion.addEventListener('click',queueScroll);
updateScroll();
