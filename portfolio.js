import {boot} from './desktop.js';
import {projects,site} from './projects.js';
import {files} from './work.js';
boot(site,[...projects,...files]);

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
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
function frame(time){
  if(!paused && visible && !drag && time-last>=32){
    rotation+=Math.min(time-last,60)*.00016;
    last=time;
    draw();
  }
  requestAnimationFrame(frame);
}
function sync(){
  motion.textContent=paused?'▶︎':'Ⅱ';
  motion.setAttribute('aria-label',paused?'Play rotation':'Pause rotation');
}
motion.onclick=()=>{paused=!paused;sync()};
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,rotation,tilt};
};
canvas.onpointermove=e=>{
  if(!drag)return;
  rotation=drag.rotation+(e.clientX-drag.x)*.01;
  tilt=drag.tilt+(e.clientY-drag.y)*.01;
  draw();
};
canvas.onlostpointercapture=()=>drag=null;
new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(canvas);
sync();
draw();
requestAnimationFrame(frame);
