import { animate, hover, inView, stagger } from 'motion';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const spring = { type: 'spring', stiffness: 300, damping: 26, mass: 1 };
const active = new Map();
const teardown = [];

function play(element, keyframes, options) {
  active.get(element)?.stop();
  const control = animate(element, keyframes, { ...spring, ...options });
  active.set(element, control);
  control.then(() => { if (active.get(element) === control) active.delete(element); });
}

if (!reduce.matches) {
  const intro = [...document.querySelectorAll('.intro > .eyebrow, .intro > h1 strong, .intro > p, .intro > .actions')];
  const opening = document.querySelector('.film-opening');
  const coda = document.querySelector('.film-coda');
  const skip = opening.querySelector('.film-skip');
  const replay = new URLSearchParams(location.search).get('intro') === 'play';
  const nav = performance.getEntriesByType('navigation')[0];
  const sceneCleanup = new Set();

  function frame(region, done = () => {}) {
    const trail = region.querySelector('.film-trail');
    const spark = region.querySelector('.film-spark');
    const grid = region.querySelector('.film-grid-layer');
    const length = trail.getTotalLength();
    const endpoint = trail.getPointAtLength(length);
    const reset = () => {
      trail.style.removeProperty('stroke-dasharray');
      trail.style.removeProperty('stroke-dashoffset');
      spark.removeAttribute('transform');
      grid.style.removeProperty('opacity');
    };
    trail.style.strokeDasharray = '1';
    trail.style.strokeDashoffset = '1';
    spark.setAttribute('transform', 'translate(' + (trail.getPointAtLength(0).x - endpoint.x) + ' ' + (trail.getPointAtLength(0).y - endpoint.y) + ')');
    const backdrop = animate(grid, { opacity: [.14, 1] }, { duration: .7 });
    const path = animate(0, 1, {
      duration: 1.03, delay: .09, ease: [.38, .04, .22, 1],
      onUpdate(t) {
        const xy = trail.getPointAtLength(t * length);
        trail.style.strokeDashoffset = String(1 - t);
        spark.setAttribute('transform', 'translate(' + (xy.x - endpoint.x) + ' ' + (xy.y - endpoint.y) + ')');
      },
    });
    function cancel() { backdrop.cancel(); path.cancel(); reset(); sceneCleanup.delete(cancel); }
    sceneCleanup.add(cancel);
    path.then(() => { reset(); sceneCleanup.delete(cancel); done(); });
    return cancel;
  }

  if (replay || (!location.hash && scrollY < 24 && nav?.type !== 'back_forward')) {
    if (replay && scrollY > 0) scrollTo({ top: 0, behavior: 'instant' });
    const input = new AbortController();
    const finish = () => {
      input.abort();
      if (document.activeElement === skip) opening.querySelector('.actions .primary')?.focus({ preventScroll: true });
      skip.hidden = true;
    };
    const cancel = frame(opening, finish);
    const delay = stagger(.115, { startDelay: document.documentElement.dataset.prologue ? .76 : .17 });
    intro.forEach((el, i) => play(el, { opacity: [.29, 1], y: [25, 0] }, { delay: delay(i, intro.length), damping: 24 }));
    const end = () => {
      cancel();
      for (const el of intro) {
        active.get(el)?.cancel();
        active.delete(el);
        el.style.removeProperty('transform');
        el.style.removeProperty('opacity');
      }
      finish();
    };
    skip.hidden = false;
    skip.addEventListener('click', end, { signal: input.signal });
    window.addEventListener('wheel', end, { passive: true, once: true, signal: input.signal });
    window.addEventListener('touchmove', end, { passive: true, once: true, signal: input.signal });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' || event.key === 'PageDown') end();
    }, { signal: input.signal });
    teardown.push(end);
  }

  // The first shot is independent of the hero. The horizontal cut exposes the same warm motif below.
  const root = document.documentElement;
  const stage = document.querySelector('.prologue');
  if (root.dataset.prologue && stage && (replay || scrollY < 24)) {
    const cue = new AbortController();
    const skipStage = stage.querySelector('.prologue-skip');
    const core = stage.querySelector('.prologue-core');
    const trace = stage.querySelector('.prologue-path');
    const lamp = stage.querySelector('.prologue-light');
    const routeLength = trace.getTotalLength();
    const last = trace.getPointAtLength(routeLength);
    const anims = [];
    let closed = false;
    function dismiss() {
      if (closed) return;
      closed = true;
      const moveFocus = document.activeElement === skipStage;
      delete root.dataset.prologue;
      cue.abort();
      anims.forEach((item) => item.cancel());
      if (moveFocus) opening.querySelector('.actions .primary')?.focus({ preventScroll: true });
    }
    anims.push(animate(core, { scale: [.94, 1] }, { duration: .58, ease: [.2,.8,.2,1] }));
    anims.push(animate(core.querySelector('.prologue-plate'), { opacity: [.33, 1] }, { duration: .56 }));
    trace.style.strokeDasharray = '0 2';
    anims.push(animate(0, 1, {
      duration: .72, delay: .07, ease: [.35,.03,.23,1],
      onUpdate(t) {
        const p = trace.getPointAtLength(t * routeLength);
        trace.style.strokeDasharray = t + ' 2';
        lamp.setAttribute('transform', 'translate(' + (p.x-last.x) + ' ' + (p.y-last.y) + ')');
      },
    }));
    anims.push(animate(core, { opacity: 0, y: -8 }, { duration: .26, delay: .94, ease: [.3,.0,.6,1] }));
    anims.push(animate(stage.querySelector('.prologue-shutter-top'), { y: '-102%' }, { delay: 1.03, duration: .56, ease: [.68,.06,.18,1] }));
    const down = animate(stage.querySelector('.prologue-shutter-bottom'), { y: '102%' }, { delay: 1.03, duration: .56, ease: [.68,.06,.18,1] });
    anims.push(down);
    down.then(dismiss);
    skipStage.addEventListener('click', () => { dismiss(); skip.click(); }, { signal: cue.signal });
    window.addEventListener('wheel', dismiss, { signal: cue.signal, passive: true });
    window.addEventListener('touchmove', dismiss, { signal: cue.signal, passive: true });
    document.addEventListener('keydown', (event) => {
      if (['Escape', 'PageDown', 'ArrowDown'].includes(event.key) || (event.key === 'Tab' && document.activeElement !== skipStage)) dismiss();
    }, { signal: cue.signal });
    teardown.push(dismiss);
  } else {
    delete root.dataset.prologue;
  }

  if ('IntersectionObserver' in window) {
    teardown.push(inView(coda, (region) => {
      if (reduce.matches) return;
      frame(region);
      [...region.querySelector('.film-coda-copy').children].forEach((el, i) => play(el, { opacity: [.27, 1], y: [18, 0] }, { delay: .21 + i * .12 }));
    }, { amount: .36 }));
  }

  const scrollItems = [...document.querySelectorAll('#projects > h2, .study, .panel, .collection, main > footer')];
  const panels = [...document.querySelectorAll('.panel')];
  const triggers = [...document.querySelectorAll('.panel-copy > button, .sources > button')];

  if ('IntersectionObserver' in window) {
    // Preserve the original illustrations' scroll-driven scenes on the restored layout.
    const near = new WeakSet(), settled = new WeakSet();
    const update = (panel) => panel.classList.toggle('in-flight', near.has(panel) && !settled.has(panel));
    const proximity = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) near.add(target); else near.delete(target);
        update(target);
      }
    }, { rootMargin: '0px 0px 96px' });
    const completion = new IntersectionObserver((entries) => {
      for (const { target, intersectionRatio, boundingClientRect } of entries) {
        if (intersectionRatio >= .999 || boundingClientRect.top < 0) settled.add(target);
        else settled.delete(target);
        update(target);
      }
    }, { rootMargin: '0px 0px -12px', threshold: .999 });
    panels.forEach((panel) => { proximity.observe(panel); completion.observe(panel); });
    teardown.push(() => { proximity.disconnect(); completion.disconnect(); });

    const below = scrollItems.filter((el) => el.getBoundingClientRect().top >= innerHeight - 40);
    if (below.length) teardown.push(inView(below, (el) => {
      if (reduce.matches) return;
      if (el.matches('.study')) el.classList.add('arrived'); // existing research-chart illustrations
      if (!el.contains(document.activeElement)) play(el, { opacity: [.4, 1], y: [22, 0] });
    }, { margin: '0px 0px -24px 0px', amount: .15 }));
  }

  teardown.push(hover(triggers, (el) => {
    if (reduce.matches) return;
    play(el, { scale: 1.02 });
    return () => { if (!reduce.matches) play(el, { scale: 1 }); };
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
