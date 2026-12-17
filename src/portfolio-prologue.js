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
  const replay = new URLSearchParams(location.search).get('intro') === 'play';
  const nav = performance.getEntriesByType('navigation')[0];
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
    anims.push(animate(core.querySelector('.monogram-letters'), { opacity: [.18, 1], y: [10, 0] }, { ...spring, delay: .02 }));
    anims.push(animate(core.querySelector('.monogram-dot'), { opacity: [0, 1], scale: [.22, 1] }, { ...spring, delay: .23 }));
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

  const scrollItems = [...document.querySelectorAll('#projects > h2, .study, .collection')];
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
      if (!el.contains(document.activeElement)) play(el, { opacity: [.4, 1], y: [22, 0] });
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
