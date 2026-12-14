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
    const drawEase='cubic-bezier(.42,.02,.32,1)';
    const ns=svg.namespaceURI;
    const drawTime=960;
    const flightEase='cubic-bezier(.71,0,.14,1)';
    // The dial measures the stroke's progress, independently of its rotation.
    const dial=document.createElementNS(ns,'svg');
    dial.setAttribute('viewBox','0 0 1000 1000');
    dial.setAttribute('aria-hidden','true');
    dial.classList.add('dial');
    stage.insertBefore(dial,svg);
    const ticks=document.createElementNS(ns,'path');
    ticks.setAttribute('d',Array.from({length:72},(_,i)=>{
      const a=i*PI/36;
      const p=r=>[500+r*sin(a),500-r*cos(a)];
      return 'M'+p(481)+'L'+p(i%6?470:451);
    }).join(''));
    ticks.setAttribute('stroke','#fce3ce');
    ticks.setAttribute('stroke-width',3);
    ticks.setAttribute('opacity','.55');
    dial.append(ticks);
    const arc=document.createElementNS(ns,'circle');
    for(const [key,value] of Object.entries({cx:500,cy:500,r:495,fill:'none',stroke:'#ff743d','stroke-width':3,pathLength:1,transform:'rotate(-90 500 500)'}))arc.setAttribute(key,value);
    arc.style.strokeDasharray='1';
    dial.append(arc);
    play(arc,[{strokeDashoffset:1},{strokeDashoffset:0}],drawTime,0,drawEase);
    play(dial,[{transform:'scale(.72)',opacity:0},{transform:'none',opacity:1}],440);
    play(dial,[{transform:'none',opacity:1},{transform:'scale(1.32)',opacity:0}],500,970);
    const signature=document.createElement('div');
    signature.className='signature-intro';
    signature.setAttribute('aria-hidden','true');
    signature.textContent='Atharv Sharma';
    stage.append(signature);
    play(signature,[{opacity:0,transform:'translateY(12px)',letterSpacing:'.48em'},{opacity:1,transform:'none',letterSpacing:'.26em'}],580,60);
    play(signature,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-14px)'}],260,1030);

    const path=document.createElementNS(ns,'path');
    path.setAttribute('d',curve);
    path.setAttribute('stroke','#ff6627');
    path.setAttribute('pathLength','1');
    path.style.strokeDasharray='1';
    group.append(path);
    play(path,[{strokeDashoffset:1},{strokeDashoffset:0}],drawTime,0,drawEase);
    play(path,[{strokeWidth:'16px'},{strokeWidth:'48px',offset:.42},{strokeWidth:'185px'}],610,545,'cubic-bezier(.5,0,.24,1)');
    dot.setAttribute('fill','#fff2d2');
    play(dot,points.map(([x,y],i)=>({offset:lengths[i]/lengths.at(-1),transform:'translate('+x+'px,'+y+'px)'})),drawTime,0,drawEase);
    play(dot,[{opacity:1},{opacity:0}],150,820);
    // Register the line and the real canvas in the same screen coordinates.
    const canvas=document.querySelector('canvas');
    const box=canvas.getBoundingClientRect();
    const dx=box.left+box.width/2-innerWidth/2;
    const dy=box.top+box.height/2-innerHeight/2;
    const scale=box.width/svg.getBoundingClientRect().width;
    const centered='translate('+(-dx)+'px,'+(-dy)+'px) scale('+(1/scale)+')';
    play(svg,[{transform:'scale(.79) rotate(-38deg)'},{transform:'none'}],950);
    play(svg,[{opacity:1},{opacity:0}],265,965);
    play(canvas,[{opacity:0},{opacity:1}],240,935);
    jobs.at(-1).onfinish=()=>{
      canvas.dataset.live='';
      document.dispatchEvent(new Event('sculpturelive'));
    };
    play(canvas,[{transform:centered},{transform:'translate(0px,0px) scale(1)'}],760,1190,flightEase);
    play(stage.querySelector('.curtain'),[{clipPath:'inset(0 0 0% 0 round 0%)'},{clipPath:'inset(0 0 100% 0 round 0%)'}],620,1210,flightEase);
    play(stage.querySelector('button'),[{opacity:1},{opacity:0}],200,1140);
    jobs.at(-1).onfinish=()=>{stage.style.pointerEvents='none'};
    for(const [i,line] of document.querySelectorAll('h1 strong>span').entries()){
      play(line,[{transform:'translateY(116%) rotate(6deg)',transformOrigin:'left bottom'}, {transform:'none',transformOrigin:'left bottom'}],690,1490+85*i);
    }
    const order=['.eyebrow','.intro p','.actions','.top','.hero figcaption','#projects'];
    order.forEach((selector,i)=>{
      const job=play(document.querySelector(selector),[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],530,1500+60*i);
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
