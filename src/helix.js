import {mountRotor} from './rotor.js';
// The browser controls the route. Absolute scroll offset projects the page's own chapter plates
// around a common glass axis; a deep link or keyboard jump lands in the same physical position.
const shell=document.querySelector('.hx-shell'),chapters=[...shell.querySelectorAll('.hx-chapter')],reduce=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width:851px)');
const cards=chapters.map(el=>({el,slot:el.querySelector('.hx-slot'),flight:el.querySelector('.hx-flight')}));
const rotor=mountRotor(shell);
const names=['Identity','Research','MathScan AI','VEX Robotics','QuantifyAI','Open source','Experience','Contact'];
let job=0,points=[],nearest=-1,geometryDirty=true;
function measure(){
 const rootTop=scrollY;
 points=cards.map(({el,slot})=>{const r=slot.getBoundingClientRect(),c=el.getBoundingClientRect();return {y:r.top+rootTop+r.height/2,w:slot.clientWidth,top:c.top+rootTop,bottom:c.bottom+rootTop};});
 geometryDirty=false;
}
function paint(){
 job=0;if(geometryDirty)measure();
 const y=scrollY,v=innerHeight,center=y+v*.51;
 let current=points.findIndex(p=>center>=p.top&&center<p.bottom);if(current<0)current=center<points[0].top?0:points.length-1;
 if(current!==nearest){nearest=current;shell.querySelector('.hx-coordinate b').textContent=String(current+1).padStart(2,'0');shell.querySelector('.hx-coordinate-name').textContent=names[current]}
 const desktop=wide.matches;
 const start=Math.max(0,points[0].top-85),end=points.at(-1).bottom-v;
 rotor((y-start)/Math.max(1,end-start),desktop,reduce.matches,y);
 cards.forEach(({el,flight},i)=>{
  if(reduce.matches){flight.style.removeProperty('transform');flight.style.removeProperty('opacity');return}
  const {y:cy,w}=points[i],dy=cy-center,p=dy/(v*.89),a=Math.abs(p);
  if(!desktop){
   const vcl=Math.max(-1,Math.min(1,p));
   flight.style.transform='translate3d('+Math.round(vcl*4)+'px,0,0) rotate('+(-vcl*.8).toFixed(2)+'deg)';flight.style.opacity='1';return;
  }
  // End chapters dock on the axis; the incoming and outgoing cards use opposite arcs.
  let u=p;if(i===0&&y<100)u=0;
  const dist=Math.abs(u),phase=Math.max(-1.45,Math.min(1.45,u))*1.65,arc=Math.sin(phase);
  const rise=(v*(.43*Math.abs(p)+.095*p*p))*Math.sign(p)-dy;
  const x=arc*w*.22,k=Math.max(.54,1-.20*dist),fade=Math.max(.18,1-Math.max(0,dist-.34)*.52);
  flight.style.transform='translate3d('+x.toFixed(1)+'px,'+(i===0&&y<100?0:rise).toFixed(1)+'px,0) perspective(950px) rotateY('+(-arc*52).toFixed(2)+'deg) rotateZ('+(arc*3.6).toFixed(2)+'deg) scale('+k.toFixed(3)+')';
  flight.style.opacity=Math.min(1,fade).toFixed(3);flight.style.setProperty('--refraction',(122+arc*22).toFixed(1)+'deg');
 });
}
function schedule(){if(!job)job=requestAnimationFrame(paint)}
function dirty(){geometryDirty=true;schedule()}
if('ResizeObserver' in window){const ro=new ResizeObserver(dirty);chapters.forEach(c=>ro.observe(c));}
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',dirty,{passive:true});window.addEventListener('load',dirty);document.fonts?.ready.then(dirty);
reduce.addEventListener('change',dirty);wide.addEventListener('change',dirty);
const menu=document.querySelector('.hx-index');menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
dirty();
