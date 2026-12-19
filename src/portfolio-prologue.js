// Original cinematic choreography, rendered by the browser with WAAPI.
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const active=new Map(),teardown=[];
const EASE='cubic-bezier(.18,.82,.16,1)';
function play(el,k,opts={},hooks={}){
 active.get(el)?.cancel();
 const frames=[0,1].map(i=>Object.fromEntries(Object.entries(k).map(([name,v])=>name==='y'?['transform','translateY('+v[i]+'px)']:name==='scale'?['transform','scale('+v[i]+')']:[name,v[i]])));
 const a=el.animate(frames,{duration:455,delay:(opts.delay||0)*1000,easing:EASE,fill:'backwards'});
 const run={cancel:()=>a.cancel(),stop:()=>a.cancel()};active.set(el,run);
 a.finished.then(()=>{if(active.get(el)===run){active.delete(el);hooks.onDone?.()}},()=>{if(active.get(el)===run)active.delete(el)});
 return run;
}
if (!reduce.matches) {
  const intro = [...document.querySelectorAll('.intro > .eyebrow, .intro > h1 strong, .intro > p, .intro > .actions')];
  const opening = document.querySelector('.film-opening');
  const coda = document.querySelector('.film-coda');
  const root = document.documentElement;
  const sceneCleanup = new Set();

  function frame(region, done = () => {}) {
    const mark = region.querySelector('.portfolio-monogram');
    const letters = mark.querySelector('.monogram-letters');
    const dot = mark.querySelector('.monogram-dot');
    const ink = play(letters, { opacity: [.35, 1], y: [8, 0] }, { delay: .04 });
    const accent = play(dot, { opacity: [0, 1], scale: [.25, 1] }, { delay: .17 }, {
      onDone() { sceneCleanup.delete(cancel); done(); },
    });
    function cancel() { ink.cancel(); accent.cancel(); active.delete(letters); active.delete(dot); sceneCleanup.delete(cancel); }
    sceneCleanup.add(cancel);
    return cancel;
  }

  // One object, two stages: carry the opening assembly into its actual hero slot.
  // A direct section link still gets the opening, but dissolves in place rather than flying offscreen.
  const stage = document.querySelector('.prologue');
  if (root.dataset.prologue === 'pending' && stage) {
    root.dataset.prologue = 'playing';
    const cue = new AbortController(), controls = [];
    const target = opening.querySelector('.hero-object'), shell = stage.querySelector('.optic-opening-object');
    const bg = stage.querySelector('.optic-backdrop'), credit = stage.querySelector('.optic-opening-credit');
    const skipStage = stage.querySelector('.prologue-skip');
    const targetRect = target.getBoundingClientRect(), bounds = shell.getBoundingClientRect();
    const match = !location.hash && scrollY < 24 && targetRect.width > 0 && targetRect.top < innerHeight;
    const easeOut = 'cubic-bezier(.18,.82,.16,1)', easeMatch = 'cubic-bezier(.65,0,.18,1)';
    function shot(el, frames, duration, delay=0, easing=easeOut) {
      const run=el.animate(frames,{duration,delay,easing,fill:'both'});controls.push(run);return run;
    }
    let closed=false;
    function dismiss() {
      if(closed) return;
      closed=true;clearTimeout(watchdog);cue.abort();
      const keepFocus=document.activeElement===skipStage;
      delete root.dataset.prologue;controls.forEach(c=>c.cancel());
      if(keepFocus) (location.hash && document.querySelector('#research-dossier[open]') ? document.querySelector('#research summary') : opening.querySelector('.actions .primary'))?.focus({preventScroll:true});
    }
    const watchdog=setTimeout(dismiss,4900);
    const parts=[...stage.querySelectorAll('.wafer')];
    // Establish the base, register the glass, and seat the face. Then move this exact assembly home.
    const beats=[
      {start:30,  duration:1810, from:'translate(-8px,72px)', apart:'translate(-6px,39px)'},
      {start:470, duration:1630, from:'translate(0,-17px)', apart:'translate(0,-8px)'},
      {start:905, duration:1480, from:'translate(9px,-70px)', apart:'translate(6px,-45px)'}
    ];
    parts.forEach((part,i)=>{
      const b=beats[i];
      shot(part,[
        {opacity:0,transform:b.from,offset:0,easing:easeOut},
        {opacity:1,transform:b.apart,offset:.39,easing:'ease-in-out'},
        {opacity:1,transform:b.apart,offset:.54,easing:'cubic-bezier(.42,0,.16,1)'},
        {opacity:1,transform:'translate(0,0)',offset:1}
      ],b.duration,b.start,'linear');
    });
    shot(credit,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],630,190);
    stage.querySelectorAll('.assembly-reg i').forEach((tick,i)=>shot(tick,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],690,210+i*555));
    shot(credit,[{opacity:1},{opacity:0}],285,2175,'ease-in').effect.updateTiming({fill:'forwards'});
    shot(bg,[{opacity:1},{opacity:0}],910,2620,'ease-in-out');
    let handoff;
    if(match){
      const dx=targetRect.left+targetRect.width/2-bounds.left-bounds.width/2;
      const dy=targetRect.top+targetRect.height/2-bounds.top-bounds.height/2;
      handoff=shot(shell,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+targetRect.width/bounds.width+')'}],1180,2520,easeMatch);
      intro.forEach((el,i)=>shot(el,[{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],600,2690+i*76));
    } else {handoff=shot(shell,[{opacity:1},{opacity:0}],970,2730,'ease-in-out');}
    handoff.finished.then(dismiss,()=>{});
    skipStage.addEventListener('click',dismiss,{signal:cue.signal});
    const openingWidth=innerWidth;
    // Mobile URL bars change the usable height while navigating; that is not a skip gesture.
    window.addEventListener('resize',()=>{if(Math.abs(innerWidth-openingWidth)>8)dismiss()},{signal:cue.signal});
    window.addEventListener('wheel',dismiss,{signal:cue.signal,passive:true});
    window.addEventListener('touchmove',dismiss,{signal:cue.signal,passive:true});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'||(e.key==='Tab'&&document.activeElement!==skipStage))dismiss();},{signal:cue.signal});
    teardown.push(dismiss);
  } else {delete root.dataset.prologue;}

  if ('IntersectionObserver' in window) {
    const observeCoda=new IntersectionObserver(entries=>{
      if(!entries[0]?.isIntersecting)return;observeCoda.disconnect();
      const region=coda;
      if (reduce.matches) return;
      frame(region);
      [...region.querySelector('.film-coda-copy').children].forEach((el, i) => play(el, { opacity: [.27, 1], y: [18, 0] }, { delay: .21 + i * .12 }));
    },{threshold:.36});observeCoda.observe(coda);teardown.push(()=>observeCoda.disconnect());
  }

  const scrollItems=[...document.querySelectorAll('.hx-chapter .hx-copy,.study')];
  const triggers=[...document.querySelectorAll('.panel-copy > button, .sources > button')];

  // Content is visible by default. Animate it only after an observed entry, then retire its observer target.
  // Small paired offsets keep the copy and the illustration related without making scrolling a playback control.
  if ('IntersectionObserver' in window) {
    const running=new Set();
    const eligible=scrollItems.filter(el=>!el.getClientRects().length || el.getBoundingClientRect().top>=innerHeight-24);
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const el=entry.target;observer.unobserve(el);
        if(reduce.matches||el.contains(document.activeElement))continue;
        const group=el.matches('.panel')?[el.querySelector('.panel-copy'),el.querySelector('.illustration')]:
          el.matches('.research-cover')?[el.querySelector('.research-card-copy'),el.querySelector('.research-index')]:[el];
        group.filter(Boolean).forEach((node,i)=>{
          const a=node.animate([{opacity:.63,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],{
            duration:530,delay:i*62,easing:'cubic-bezier(.2,.73,.19,1)',fill:'backwards'});
          a.id='field-entry'; running.add(a);a.finished.then(()=>running.delete(a),()=>running.delete(a));
        });
      }
    },{threshold:.05,rootMargin:'0px 0px -14px 0px'});
    eligible.forEach(el=>observer.observe(el));
    teardown.push(()=>{observer.disconnect();running.forEach(a=>a.cancel());running.clear()});
    document.addEventListener('focusin',({target})=>{
      for(const a of running)if(a.effect?.target?.contains(target))a.cancel();
    });
  }

  document.addEventListener('focusin', ({ target }) => {
    if (!(target instanceof Element)) return;
    for (const el of [...intro, ...scrollItems]) if (el.contains(target)) {
      active.get(el)?.cancel();
      active.delete(el);
    }
  });

  reduce.addEventListener('change', ({ matches }) => {
    if (!matches) return;
    teardown.forEach((stop) => stop());
    sceneCleanup.forEach((cancel) => cancel());
    active.forEach((control) => control.cancel());
    for (const el of coda.querySelector('.film-coda-copy').children) { el.style.removeProperty('opacity'); el.style.removeProperty('transform'); }
    active.clear();
    for (const el of [...intro, ...scrollItems, ...triggers]) {
      el.classList.remove('arrived', 'in-flight');
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
    }
  });
}

// A two-position exploded view, and three manually advanced examples.
// No timers, tracking, pointer-only controls, or animation dependencies.
{
  const figure = document.querySelector('.film-opening');
  const toggle = figure?.querySelector('.inspect-assembly'), key = figure?.querySelector('.material-key');
  if (toggle && key) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      figure.classList.toggle('is-exploded', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('span').textContent = open ? 'Reassemble' : 'Inspect layers';
      key.hidden = !open;
      if(!reduce.matches) {
        const label=toggle.querySelector('span');label.getAnimations().forEach(a=>a.cancel());
        label.animate([{opacity:.52,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'});
      }
    });
  }
  const stories = {
    mathscan: ['Read the worksheet', 'Locate the incorrect step', 'Check the correction'],
    vex: ['Pin at the intake', 'Drums draw it inward', 'Pin at the exit'],
    quantifyai: ['Day 1 · $100', 'Day 10 · $113', 'Day 20 · $126']
  };
  for (const [name, beats] of Object.entries(stories)) {
    const card = document.querySelector('.panel.' + name);
    const strip = card?.querySelector('.specimen-strip');
    if (!strip) continue;
    const button = strip.querySelector('button'), count = strip.querySelector('.specimen-number'), line = strip.querySelector('.specimen-line');
    let idx = 0;
    const show = (userAction=false) => {
      card.dataset.cue=String(idx);
      count.textContent = '0'+(idx+1)+' / 03';
      line.textContent=beats[idx];
      button.setAttribute('aria-label',card.querySelector('h2').textContent+': '+(idx===2?'return to first':'next')+' frame');
      button.querySelector('span').textContent=idx===2?'Replay':'Next frame';
      if(userAction&&!reduce.matches)line.animate([{opacity:.38,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
    };
    strip.hidden=false;show();
    button.addEventListener('click',()=>{idx=(idx+1)%beats.length;show(true)});
  }
}

// Lenis owns wheel interpolation only. Hash navigation, keyboard, touch and dialog scrollers remain native.
{
  const root=document.documentElement, fine=matchMedia('(any-pointer: fine)');
  let driver=null,loading=null;
  function syncDriver(){
    const capable=!reduce.matches && fine.matches && !document.hidden;
    if(capable&&!window.Lenis&&!loading){
      loading=document.createElement('script');loading.src='assets/vendor/lenis-1.3.31/lenis.min.js';
      loading.onload=syncDriver;document.head.append(loading);
    }
    const enabled=capable && window.Lenis && !root.dataset.prologue && !root.classList.contains('win-open');
    // Pinned Lenis 1.3.31 already sleeps when its interpolation is settled.
    if(enabled&&!driver)driver=new window.Lenis({smoothWheel:true,syncTouch:false,wheelMultiplier:1,lerp:.18,autoRaf:true,anchors:false,stopInertiaOnNavigate:true,respectReducedMotion:true});
    else if(!enabled&&driver){driver.destroy();driver=null}
  }
  new MutationObserver(syncDriver).observe(root,{attributes:true,attributeFilter:['class','data-prologue']});
  reduce.addEventListener('change',syncDriver);fine.addEventListener('change',syncDriver);
  document.addEventListener('visibilitychange',syncDriver);syncDriver();
  // A keyboard, touch, or anchor interaction takes over immediately if the wheel was still coasting.
  document.addEventListener('keydown',e=>{
    if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(e.key)&&driver?.isScrolling==='smooth')driver.reset();
  },{capture:true});
  window.addEventListener('touchstart',()=>{if(driver?.isScrolling==='smooth')driver.reset()},{passive:true});
}

{
 const number=document.querySelector('.proof-number');
 if(number && !reduce.matches && 'IntersectionObserver' in window){
  // Always show the genuine value. No count-up and no substituted intermediate numbers.
  const watch=new IntersectionObserver(es=>{
   if(!es.some(e=>e.isIntersecting))return;
   watch.disconnect();
   if(!reduce.matches) {
    const effect=number.animate([{transform:'translateY(2px) scale(.94)'},{transform:'translateY(-1px) scale(1.025)',offset:.68},{transform:'none'}],{duration:290,easing:'cubic-bezier(.22,.7,.23,1)'});
    const stop=e=>{if(e.matches)effect.cancel()};reduce.addEventListener('change',stop);
    effect.finished.catch(()=>{}).finally(()=>reduce.removeEventListener('change',stop));
   }
  },{threshold:.8});
  if(document.documentElement.dataset.prologue){
   const ready=new MutationObserver(()=>{if(!document.documentElement.dataset.prologue){ready.disconnect();watch.observe(number)}});
   ready.observe(document.documentElement,{attributes:true,attributeFilter:['data-prologue']});
  }else{watch.observe(number)}
 }
}


import './helix.js';

// Dialog data and demonstrations are a separate chunk. Preload on intent; a first
// click waits for readiness and is delivered once, including on keyboard/touch.
{
 const valid=new Set([...document.querySelectorAll('[data-id]')].map(el=>el.dataset.id));
 let pending=null,ready=!!window.__portfolioDialogsReady,latest=0;
 function ensureDialogs(){
  if(ready)return Promise.resolve();
  return pending||=(import('../assets/portfolio-dialogs.js?v=perf1').then(()=>{ready=true},e=>{pending=null;throw e}));
 }
 function onIntent(e){if(!ready&&e.target.closest?.('[data-id]'))ensureDialogs().catch(()=>{});}
 document.addEventListener('pointerdown',onIntent,{capture:true,passive:true});
 document.addEventListener('focusin',onIntent,true);
 document.addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-id]');if(ready||!btn)return;
  const ticket=++latest;e.preventDefault();
  ensureDialogs().then(()=>{if(ticket===latest&&btn.isConnected)btn.click()},()=>{});
 },true);
 function deep(){if(valid.has(location.hash.slice(1)))ensureDialogs().catch(()=>{});}
 window.addEventListener('hashchange',deep);deep();
}
