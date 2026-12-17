// Motion 15.0.3 source. Bundle this entry with esbuild as ESM into assets/portfolio-motion.js.
import { animate, hover, inView, stagger } from 'motion';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const physics = { type: 'spring', stiffness: 300, damping: 25, mass: 0.9 };
const running = new Map(), stops = [];
function move(target, keyframes, options = {}) {
  running.get(target)?.stop();
  const control = animate(target, keyframes, { ...physics, ...options });
  running.set(target, control);
  control.then(() => { if (running.get(target) === control) running.delete(target); });
}
if (!reduce.matches) {
  const intro = [...document.querySelectorAll('.hero > *')];
  const reveals = [...document.querySelectorAll('.project, .row, #notes article, #about .detail')];
  const artworks = [...document.querySelectorAll('.project > a.art')];
  if (!location.hash && scrollY < 24) {
    const delay = stagger(0.05);
    intro.forEach((el, index) => move(el, { y: [8, 0], opacity: [.78, 1] }, { delay: delay(index, intro.length) }));
  }
  if ('IntersectionObserver' in window) {
    stops.push(inView(reveals.filter((el) => el.getBoundingClientRect().top >= innerHeight), (el) => {
      if (!reduce.matches && !el.contains(document.activeElement)) move(el, { y: [10, 0], opacity: [.78, 1] });
    }, { amount: .12 }));
  }
  stops.push(hover(artworks, (art) => {
    if (reduce.matches) return;
    move(art, { scale: 1.02, boxShadow: '0 0 0 2px rgba(80,114,68,.34)' });
    return () => { if (!reduce.matches) move(art, { scale: 1, boxShadow: '0 0 0 0 rgba(80,114,68,0)' }); };
  }));
  document.addEventListener('focusin', ({ target }) => {
    for (const el of [...intro, ...reveals]) if (el.contains(target) && running.has(el)) { running.get(el).cancel(); running.delete(el); }
  });
  reduce.addEventListener('change', ({ matches }) => {
    if (!matches) return;
    for (const stop of stops) stop();
    for (const control of running.values()) control.cancel();
    running.clear();
    for (const el of [...intro, ...reveals, ...artworks]) {
      for (const prop of ['transform', 'opacity', 'box-shadow']) el.style.removeProperty(prop);
    }
  });
}

