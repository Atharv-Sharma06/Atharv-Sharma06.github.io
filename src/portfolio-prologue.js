import { animate, hover, inView, stagger } from 'motion';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const spring = { type: 'spring', stiffness: 300, damping: 26, mass: 1 };
const active = new Map();
const teardown = [];

function play(element, keyframes, options, { keepTransform = false, onDone } = {}) {
  active.get(element)?.stop();
  const properties = ['transform', 'opacity', 'will-change'];
  const previous = properties.map((property) => [property, element.style.getPropertyValue(property), element.style.getPropertyPriority(property)]);
  const control = animate(element, keyframes, { ...spring, ...options });
  function restore(skipTransform = false) {
    previous.forEach(([name, value, priority]) => {
      if (skipTransform && name === 'transform') return;
      if (value) element.style.setProperty(name, value, priority);
      else element.style.removeProperty(name);
    });
  }
  const run = {
    stop() { control.stop(); restore(); },
    cancel() { control.cancel(); restore(); },
  };
  active.set(element, run);
  control.then(() => {
    if (active.get(element) !== run) return;
    // Motion writes its final styles during rendering. Release them afterward,
    // but let a newer animation take ownership if one starts before cleanup.
    requestAnimationFrame(() => {
      if (active.get(element) !== run) return;
      active.delete(element);
      restore(keepTransform);
      onDone?.();
    });
  });
  return run;
}

if (!reduce.matches) {
  const intro = [...document.querySelectorAll('.intro > .eyebrow, .intro > h1 strong, .intro > p, .intro > .actions')];
  const opening = document.querySelector('.film-opening');
  const coda = document.querySelector('.film-coda');
  const skip = opening.querySelector('.film-skip');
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
      if(keepFocus) (location.hash && document.querySelector('#research[open]') ? document.querySelector('#research summary') : opening.querySelector('.actions .primary'))?.focus({preventScroll:true});
    }
    const watchdog=setTimeout(dismiss,3100);
    const parts=stage.querySelectorAll('.wafer');
    [11,-8,-32].forEach((from,i)=>shot(parts[i],[{opacity:0,transform:'translateY('+from+'px)'},{opacity:1,transform:'translateY(0)'}],650,50+i*62));
    shot(credit,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],420,130);
    shot(credit,[{opacity:1},{opacity:0}],180,735,'ease-in').effect.updateTiming({fill:'forwards'});
    shot(bg,[{opacity:1},{opacity:0}],650,860,'ease-in-out');
    let handoff;
    if(match){
      const dx=targetRect.left+targetRect.width/2-bounds.left-bounds.width/2;
      const dy=targetRect.top+targetRect.height/2-bounds.top-bounds.height/2;
      handoff=shot(shell,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+targetRect.width/bounds.width+')'}],830,790,easeMatch);
      intro.forEach((el,i)=>shot(el,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],540,830+i*68));
    } else {handoff=shot(shell,[{opacity:1},{opacity:0}],480,920,'ease-in-out');}
    handoff.finished.then(dismiss,()=>{});
    skipStage.addEventListener('click',dismiss,{signal:cue.signal});
    window.addEventListener('resize',dismiss,{signal:cue.signal});
    window.addEventListener('wheel',dismiss,{signal:cue.signal,passive:true});
    window.addEventListener('touchmove',dismiss,{signal:cue.signal,passive:true});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'||(e.key==='Tab'&&document.activeElement!==skipStage))dismiss();},{signal:cue.signal});
    teardown.push(dismiss);
  } else {delete root.dataset.prologue;}

  if ('IntersectionObserver' in window) {
    teardown.push(inView(coda, (region) => {
      if (reduce.matches) return;
      frame(region);
      [...region.querySelector('.film-coda-copy').children].forEach((el, i) => play(el, { opacity: [.27, 1], y: [18, 0] }, { delay: .21 + i * .12 }));
    }, { amount: .36 }));
  }

  const scrollItems = [...document.querySelectorAll('.section-intro, .study, .collection')];
  const panels = [...document.querySelectorAll('.panel')];
  const triggers = [...document.querySelectorAll('.panel-copy > button, .sources > button')];

  if ('IntersectionObserver' in window) {
    // Preserve the original illustrations' scroll-driven scenes on the restored layout.
    const near = new Set();
    let ticket = 0;
    const updatePanels = () => {
      ticket = 0;
      const viewHeight = document.documentElement.clientHeight;
      const entering = [...near].map((panel) => {
        const rect = panel.getBoundingClientRect();
        const stickyTop = parseFloat(getComputedStyle(panel).top) || 0;
        return [panel, rect.top > stickyTop + 1 && rect.top < viewHeight && rect.bottom > viewHeight - 12];
      });
      entering.forEach(([panel, shouldPlay]) => panel.classList.toggle('in-flight', shouldPlay));
    };
    const schedulePanels = () => { if (near.size && !ticket) ticket = requestAnimationFrame(updatePanels); };
    const proximity = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) near.add(target);
        else { near.delete(target); target.classList.remove('in-flight'); }
      }
      schedulePanels();
    }, { rootMargin: '0px 0px 96px' });
    panels.forEach((panel) => proximity.observe(panel));
    window.addEventListener('scroll', schedulePanels, { passive: true });
    window.addEventListener('resize', schedulePanels, { passive: true });
    teardown.push(() => {
      proximity.disconnect();
      cancelAnimationFrame(ticket);
      window.removeEventListener('scroll', schedulePanels);
      window.removeEventListener('resize', schedulePanels);
      panels.forEach((panel) => panel.classList.remove('in-flight'));
    });

    const below = scrollItems.filter((el) => el.getBoundingClientRect().top >= innerHeight - 40);
    if (below.length) teardown.push(inView(below, (el) => {
      if (reduce.matches) return;
      if (el.matches('.study')) el.classList.add('arrived'); // existing research-chart illustrations
      if (!el.contains(document.activeElement)) play(el, { opacity: [.72, 1], y: [12, 0] });
    }, { margin: '0px 0px -24px 0px', amount: .15 }));
  }

  teardown.push(hover(triggers, (el) => {
    if (reduce.matches) return;
    play(el, { scale: 1.02 }, {}, { keepTransform: true });
    return () => { if (!reduce.matches) play(el, { scale: 1 }, {}, { onDone() { el.style.removeProperty('transform'); } }); };
  }));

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
  const figure = document.querySelector('.optic-figure');
  const toggle = figure?.querySelector('.inspect-assembly'), key = figure?.querySelector('.material-key');
  if (toggle && key) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      figure.classList.toggle('is-exploded', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('span').textContent = open ? 'Reassemble' : 'Inspect layers';
      key.hidden = !open;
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
    const show = () => {
      card.dataset.cue=String(idx);
      count.textContent = '0'+(idx+1)+' / 03';
      line.textContent=beats[idx];
      button.setAttribute('aria-label',card.querySelector('h4').textContent+': '+(idx===2?'return to first':'next')+' frame');
      button.querySelector('span').textContent=idx===2?'Replay':'Next frame';
      if(!reduce.matches)line.animate([{opacity:.38,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
    };
    strip.hidden=false;show();
    button.addEventListener('click',()=>{idx=(idx+1)%beats.length;show()});
  }
}
