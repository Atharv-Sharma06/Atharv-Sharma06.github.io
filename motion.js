(() => {
  const root = document.documentElement;
  const stage = document.querySelector('#overture');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const jobs = [];
  const play = (target,frames,duration,delay=0,easing=ease) => {
    const animation = target.animate(frames,{duration,delay,easing,fill:'both'});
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
    const timeout=setTimeout(finish,3200);
    signal.addEventListener('abort',()=>clearTimeout(timeout));
    stage.addEventListener('click',finish,{signal});
    const svg=stage.querySelector('svg');
    const group=svg.querySelector('g');
    const dot=svg.querySelector('circle');
    // Project the centerline with the same initial camera as sculpture.js.
    const {sin,cos,PI}=Math;
    const points=Array.from({length:361},(_,i)=>{
      const a=i*PI/180;
      const x=sin(a)+2*sin(2*a);
      const h=(cos(a)-2*cos(2*a))*cos(.35)+sin(3*a)*sin(.35);
      return [500+115*(x*cos(-.32)-h*sin(-.32)),460+115*(x*sin(-.32)+h*cos(-.32))];
    });
    // Keep the leading point on the stroke even where the curve speeds up.
    const lengths=[0];
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i];
      const [px,py]=points[i-1];
      lengths.push(lengths[i-1]+Math.hypot(x-px,y-py));
    }
    const curve='M'+points.join(' L');
    const drawEase='cubic-bezier(.5,.03,.24,1)';
    // Three offset strokes converge into one continuous mark.
    for(const i of [-1,1,0]){
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',curve);
      path.setAttribute('stroke',i?'#ff9459':'#ff5419');
      path.setAttribute('stroke-width',i?'5':'28');
      path.setAttribute('pathLength','1');
      path.style.strokeDasharray='1';
      path.style.transformOrigin='center';
      group.append(path);
      play(path,[{strokeDashoffset:1},{strokeDashoffset:0}],1020,80,drawEase);
      if(i)play(path,[{transform:'rotate('+i*16+'deg)',opacity:.65},{transform:'none',opacity:0}],780,400);
      else play(path,[{strokeWidth:'28px'},{strokeWidth:'176px'}],650,950);
    }
    play(dot,points.map(([x,y],i)=>({offset:lengths[i]/lengths.at(-1),transform:'translate('+x+'px,'+y+'px)'})),1020,80,drawEase);
    play(dot,[{opacity:1},{opacity:0}],130,1040);
    const box=document.querySelector('canvas').getBoundingClientRect();
    const dx=box.left+box.width/2-innerWidth/2;
    const dy=box.top+box.height/2-innerHeight/2;
    const scale=box.width/svg.getBoundingClientRect().width;
    play(svg,[
      {transform:'scale(.65) rotate(-24deg)',easing:ease},
      {transform:'scale(1) rotate(0deg)',offset:.56,easing:'cubic-bezier(.65,0,.14,1)'},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'}
    ],1720,0,"linear");
    play(svg,[{opacity:1},{opacity:0}],320,1510);
    play(stage.querySelector('.curtain'),[{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 100% 0)'}],680,980,'cubic-bezier(.75,0,.18,1)');
    play(stage.querySelector('button'),[{opacity:1},{opacity:0}],200,1000);
    play(document.querySelector('canvas'),[{opacity:0},{opacity:1}],330,1460);
    jobs.at(-1).onfinish=()=>{stage.style.pointerEvents='none'};
    for(const [i,line] of document.querySelectorAll('h1 strong>span').entries()){
      play(line,[{transform:'translateY(116%) rotate(6deg)',transformOrigin:'left bottom'}, {transform:'none',transformOrigin:'left bottom'}],730,1330+90*i);
    }
    const order=['.eyebrow','.intro p','.actions','.top','.hero figcaption','#projects'];
    order.forEach((selector,i)=>{
      const job=play(document.querySelector(selector),[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],570,1360+65*i);
      if(i===order.length-1)job.onfinish=finish;
    });
  }
  try{open()}catch(error){finish();console.warn(error)}

  // A small depth response follows the pointer inside each project frame.
  for(const art of document.querySelectorAll('.art')){
    const card=art.parentElement;
    card.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse'||reduced.matches)return;
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      art.style.transform='perspective(800px) rotateX('+(-y*11)+'deg) rotateY('+x*13+'deg)';
      art.style.setProperty('--shine',(50+x*100)+'% '+(50+y*100)+'%');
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
