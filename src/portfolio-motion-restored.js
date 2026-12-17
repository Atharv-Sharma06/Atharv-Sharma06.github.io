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
  const nav = performance.getEntriesByType('navigation')[0];
  if (!location.hash && scrollY < 24 && nav?.type !== 'back_forward') {
    const delay = stagger(0.095);
    intro.forEach((el, i) => play(el, { opacity: [.33, 1], y: [22, 0] }, { delay: delay(i, intro.length) }));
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
    active.forEach((control) => control.cancel());
    active.clear();
    for (const el of [...intro, ...scrollItems, ...triggers]) {
      el.classList.remove('arrived', 'in-flight');
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
    }
  });
}
