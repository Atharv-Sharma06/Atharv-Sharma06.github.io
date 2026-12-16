(() => {
  const root = document.documentElement;
  const stage = document.querySelector('#overture');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const introRate = 0.85;
  const jobs = [];
  const play = (target,frames,duration,delay=0,easing=ease) => {
    const animation = target.animate(frames,{duration:duration/introRate,delay:delay/introRate,easing,fill:'both'});
    jobs.push(animation);
    return animation;
  };
  function finish(){
    if(!root.classList.contains('opening'))return;
    root.classList.remove('opening');
    stage.hidden=true;
    jobs.forEach(job=>job.cancel());
    events.abort();
    document.dispatchEvent(new Event('introend'));
  }
  const events=new AbortController();
  function open(){
    if(!root.classList.contains('opening'))return;
    if(location.search==="?intro=play")window.scrollTo({top:0,behavior:"instant"});
    if(scrollY>0 || reduced.matches)return finish();
    const {signal}=events;
    for(const type of ['wheel','touchmove','resize','pagehide','hashchange']){
      window.addEventListener(type,finish,{signal,passive:true});
    }
    reduced.addEventListener('change',finish,{signal});
    document.addEventListener('keydown',e=>{
      if(['Escape','Tab',' ','PageDown','ArrowDown'].includes(e.key))finish();
    },{signal});
    stage.hidden=false;
    const timeout=setTimeout(finish,3200/introRate);
    signal.addEventListener('abort',()=>clearTimeout(timeout));
    stage.addEventListener('click',finish,{signal});
    const flightEase='cubic-bezier(.71,0,.14,1)';
    stage.querySelectorAll('.monogram span').forEach((letter,i)=>{
      play(letter,[{transform:'translateY(110%)'},{transform:'none'}],540,90*i);
    });
    play(stage.querySelector('.monogram'),[{transform:'none'},{transform:'translateY(-40%)',opacity:0}],390,790,flightEase);
    play(stage.querySelector('.curtain'),[{transform:'none'},{transform:'translateY(-100%)'}],620,880,flightEase);
    play(stage.querySelector('button'),[{opacity:1},{opacity:0}],200,820);
    jobs.at(-1).onfinish=()=>{stage.style.pointerEvents='none'};
    for(const [i,line] of document.querySelectorAll('h1 strong>span').entries()){
      play(line,[{transform:'translateY(116%) rotate(6deg)'}, {transform:'none'}],690,1120+85*i);
    }
    const order=['.eyebrow','.intro p','.actions','.top','#projects'];
    order.forEach((selector,i)=>{
      const job=play(document.querySelector(selector),[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],530,1150+60*i);
      if(i===order.length-1)job.onfinish=finish;
    });
  }
  try{open()}catch(error){finish();console.warn(error)}

  // A small depth response follows the pointer inside each project frame.
  for(const art of document.querySelectorAll('.illustration')){
    const card=art.parentElement;
    card.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse'||reduced.matches)return;
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      art.style.transform='perspective(800px) rotateX('+(-y*11)+'deg) rotateY('+x*13+'deg)';
    });
    card.addEventListener('pointerleave',()=>art.style.transform='');
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      entry.target.classList.add('arrived');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('#research button,main h2,footer').forEach(el=>observer.observe(el));
})();

// Only transition between mouse positions, so entry never sweeps across the page.
const glow=document.querySelector('.cursor-glow');
const glowEnabled=matchMedia('(any-pointer:fine) and (prefers-reduced-motion:no-preference)');
const hideGlow=()=>glow.classList.remove('tracking');
window.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse' || !glowEnabled.matches)return hideGlow();
  glow.style.transform='translate3d('+event.clientX+'px,'+event.clientY+'px,0)';
  glow.classList.add('tracking');
},{passive:true});
document.documentElement.addEventListener('pointerleave',hideGlow);
window.addEventListener('blur',hideGlow);
glowEnabled.addEventListener('change',hideGlow);

// Keep view timelines only during entry. Sticky panels remain on screen
// after entry, so use an inset to release them once the scene has settled.
const scenes=document.querySelectorAll('.panel,.closing');
const nearby=new WeakSet();
const settled=new WeakSet();
function updateScene(scene){
  scene.classList.toggle('in-flight',nearby.has(scene) && !settled.has(scene));
}
const proximity=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)nearby.add(target);
    else nearby.delete(target);
    updateScene(target);
  }
},{rootMargin:'0px 0px 96px'});
const completion=new IntersectionObserver(entries=>{
  for(const {target,intersectionRatio,boundingClientRect} of entries){
    if(intersectionRatio>=.999 || boundingClientRect.top<0)settled.add(target);
    else settled.delete(target);
    updateScene(target);
  }
},{rootMargin:'0px 0px -12px',threshold:.999});
for(const scene of scenes){
  proximity.observe(scene);
  completion.observe(scene);
}
