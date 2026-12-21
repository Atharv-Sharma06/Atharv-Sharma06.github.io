/* Homepage behaviour. Everything here is an enhancement: without it the page
   still reads top to bottom and every link still goes somewhere real. */

import { animate } from 'motion/mini';
import { spring } from 'motion';
import { createScene, INTRO } from './scene.js';

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Named, not passed in: with storage blocked, just mentioning `localStorage` throws.
const store = (area, key, value) => { try { if (value === undefined) return window[area].getItem(key); window[area].setItem(key, value); } catch { return null; } };
const SPRING = { type: spring, bounce: .18, duration: .55 };

/* ── theme ── */
const themeButton = $('#theme');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
let scene = null;
const showTheme = dark => {
  root.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
  for (const m of $$('meta[name=theme-color]')) m.content = dark ? '#0f1516' : '#eceeea';
  showPosters();
  scene?.theme(dark);
};
// Still pictures of the scene. They are added only when WebGL is missing or gives up.
const showPosters = () => { for (const p of $$('[data-poster]')) p.src = `/assets/stage/${p.dataset.poster}-${root.dataset.theme}${p.dataset.size}.webp`; };
themeButton.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  store('localStorage', 'portfolio-theme', dark ? 'dark' : 'light');
  showTheme(dark);
});
systemDark.addEventListener('change', e => { if (!store('localStorage', 'portfolio-theme')) showTheme(e.matches); });

/* ── the stage ── */
const canvas = $('#stage');
const usePosters = () => {
  if (root.classList.contains('no-stage')) return;
  root.classList.add('no-stage');
  $('#replay').hidden = true;
  for (const name of ['hero', 'contact']) {
    const slot = $(`[data-stage=${name}]`), first = name === 'hero';
    const picture = Object.assign(new Image(900, 900), { className: 'stage-poster', alt: '', loading: first ? 'eager' : 'lazy', fetchPriority: first ? 'high' : 'auto' });
    picture.dataset.poster = name;
    picture.dataset.size = Math.min(slot.clientWidth, slot.clientHeight) * devicePixelRatio > 620 ? '' : '-small';
    slot.prepend(picture);
  }
  showPosters();
};
const endIntro = () => { delete root.dataset.intro; };
const revealHero = () => { if (root.dataset.intro) { root.dataset.intro = 'reveal'; setTimeout(endIntro, 1500); } };

const setStage = async () => {
  try { scene = await createScene(canvas, { dark: root.dataset.theme === 'dark', still: calm }); }
  catch (e) { console.warn(e.message); scene = null; }
  if (!scene) { usePosters(); endIntro(); return; }
  canvas.scene = scene;
  scene.theme(root.dataset.theme === 'dark'); // it may have been switched in the meantime
  canvas.addEventListener('stagelost', () => { scene = null; usePosters(); endIntro(); });
  if (root.dataset.intro === 'wait') playIntro(); else if (!calm) animate(canvas, { opacity: [0, 1] }, { duration: .5, ease: 'ease-out' });
  setInspect();
};

/* ── opening ── */
const skip = $('#skip-intro');
const SKIPS = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'];
const skipIntro = e => {
  if (!scene?.playing || e?.key === 'Tab' || e?.key === 'Shift') return;
  scene.skip();
  if (root.dataset.intro === 'play') revealHero();
  stopWaiting();
};
const stopWaiting = () => { for (const t of SKIPS) removeEventListener(t, skipIntro); };
function playIntro() {
  store('sessionStorage', 'portfolio-intro', '1');
  store('localStorage', 'portfolio-intro', String(Date.now()));
  root.dataset.intro = 'play';
  for (const t of SKIPS) addEventListener(t, skipIntro, { passive: true });
  scene.play(revealHero, stopWaiting);
  // Whatever happens to the drawing, the page is readable a moment after the opening should have ended.
  setTimeout(() => { if (root.dataset.intro === 'play') revealHero(); }, (INTRO.length + .8) * 1000);
}
skip.addEventListener('click', skipIntro);
$('#replay').hidden = calm; // there is no opening to replay
$('#replay').addEventListener('click', e => {
  if (!scene || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  root.dataset.intro = 'wait';
  scrollTo({ top: 0, behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(() => { playIntro(); skip.focus({ preventScroll: true }); }));
});

/* ── inspect the signature ── */
function setInspect() {
  const button = $('#inspect'), key = $('#layer-key'), labels = $$('li', key).reverse();
  button.hidden = false;
  scene.onFrame(s => {
    if (key.hidden) return;
    const slot = key.getBoundingClientRect(), box = canvas.getBoundingClientRect(), k = s.stack;
    labels.forEach((l, i) => {
      const y = box.top - slot.top + k.y - k.layers[i].y * Math.cos(k.pitch) * k.unit * 1.3;
      const x = box.left - slot.left + k.x + k.unit * 1.72;
      l.style.transform = `translate(${Math.min(x, slot.width - l.offsetWidth + (innerWidth - slot.right) - 12).toFixed(1)}px, ${(y - 14 - k.unit * .1).toFixed(1)}px)`;
    });
  });
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(on));
    button.textContent = on ? 'Close layers' : 'Inspect layers';
    key.hidden = !on;
    requestAnimationFrame(() => key.classList.toggle('on', on));
    scene.inspect(on);
  });
}

/* ── bar, chapters and progress ── */
const bar = $('#top'), mark = $('.chapter-mark');
const links = $$('.chapters a'), menuLinks = $$('.menu-main>li>a');
const chapters = links.map(a => $(a.hash));
let tops = [], current = -1;
const measure = () => { tops = chapters.map(c => c.getBoundingClientRect().top + scrollY); };
const place = (a, first) => {
  const x = a.offsetLeft + parseFloat(getComputedStyle(a).paddingLeft), w = a.offsetWidth - 2 * parseFloat(getComputedStyle(a).paddingLeft);
  const to = `translateX(${x}px) scaleX(${w / 100})`;
  if (first || calm) mark.style.transform = to; else animate(mark, { transform: to }, SPRING);
};
const read = () => {
  const y = scrollY, end = root.scrollHeight - innerHeight;
  bar.classList.toggle('lifted', y > 12);
  if (!CSS.supports('animation-timeline: scroll()')) root.style.setProperty('--read', end > 0 ? (y / end).toFixed(4) : 0);
  let now = -1;
  tops.forEach((t, i) => { if (t <= y + innerHeight * .38) now = i; });
  if (end > 0 && y >= end - 4) now = tops.length - 1;
  if (now === current) return;
  const first = current < 0;
  current = now;
  for (const set of [links, menuLinks]) set.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  mark.style.opacity = now < 0 ? 0 : 1;
  if (now >= 0 && links[now].offsetWidth) place(links[now], first);
};
let reading = 0;
addEventListener('scroll', () => { if (!reading) reading = requestAnimationFrame(() => { reading = 0; read(); }); }, { passive: true });
new ResizeObserver(() => { measure(); current = -1; read(); }).observe(document.body);

/* ── menu ── */
const menu = $('#menu'), menuOpen = $('#menu-open');
menuOpen.addEventListener('click', () => {
  menu.showModal();
  root.style.overflow = 'hidden';
  if (!calm) {
    animate(menu, { opacity: [0, 1] }, { duration: .18 });
    $$('.menu-main>li', menu).forEach((li, i) => animate(li, { transform: ['translateY(22px)', 'none'] }, { ...SPRING, delay: i * .035 }));
  }
});
$('#menu-close').addEventListener('click', () => menu.close());
menu.addEventListener('close', () => { root.style.overflow = ''; });
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });
matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches && menu.open) menu.close(); });

/* ── entrances: things settle into place as they arrive; nothing is ever hidden ── */
if (!calm && 'IntersectionObserver' in window) {
  const groups = ['.plate', '.chapter-head>*', '.study-index li', '.pulls li', '.timeline li', '.plate-yare tbody tr', '.scale', '.trials-model', '.cascade'];
  const seen = new IntersectionObserver(entries => {
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      const big = e.target.matches('.plate');
      e.target.classList.add('seen');
      animate(e.target, { transform: ['var(--from)', 'none'] }, { type: spring, bounce: big ? .12 : .2, duration: big ? .95 : .7, delay: Math.min(n++, 6) * .055 })
        .then?.(() => { e.target.style.transform = ''; e.target.classList.remove('arriving'); });
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  const arm = () => {
    for (const el of $$(groups.join(','))) {
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.add('arriving');
      seen.observe(el);
    }
  };
  requestAnimationFrame(arm);
}

/* ── case studies open over the page; the address is the real page's address ── */
let reader;
const loadStyle = href => new Promise((ok, no) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, onload: ok, onerror: no });
  document.head.append(link);
});
const loadReader = () => reader ??= Promise.all([import(READER_JS), loadStyle(READER_CSS)]).then(([module]) => module).catch(e => { reader = null; throw e; });
const painted = () => new Promise(done => requestAnimationFrame(() => setTimeout(done)));
const openStudy = async (id, from, push = true) => {
  const [name, part] = id.split('#');
  const slow = new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000));
  // A click gets one frame to show as pressed before the heavier work starts.
  const [{ open }] = await Promise.race([Promise.all([loadReader(), from && painted()]), slow]);
  open({ id: name, part, from, push });
};
for (const a of $$('[data-open]')) {
  a.addEventListener('pointerenter', () => { loadReader().catch(() => {}); }, { once: true, passive: true });
  a.addEventListener('focus', () => { loadReader().catch(() => {}); }, { once: true });
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    a.setAttribute('aria-busy', 'true');
    openStudy(a.dataset.open, a).catch(() => { location.href = a.href; }).finally(() => a.removeAttribute('aria-busy'));
  });
}
// Fetch it ahead of time once someone reaches the projects.
if (!navigator.connection?.saveData) {
  const ahead = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    ahead.disconnect();
    (window.requestIdleCallback || setTimeout)(() => loadReader().catch(() => {}));
  });
  ahead.observe($('.work'));
}
/* Addresses from earlier versions of this site. */
const OLD = { mathscan: 'mathscan', vex: 'vex', quantifyai: 'quantifyai', yare: 'yare', 'earnings-study': 'earnings-calls', 'injection-sok': 'prompt-injection' };
const MOVED = { builds: 'projects', papers: 'research', 'research-dossier': 'research', work: 'projects' };
const followHash = () => {
  const h = decodeURIComponent(location.hash.slice(1));
  if (OLD[h]) openStudy(OLD[h], null, false).catch(() => {});
  else if (MOVED[h]) $('#' + MOVED[h]).scrollIntoView();
};
addEventListener('hashchange', followHash);

/* ── start ── */
showTheme(root.dataset.theme === 'dark');
measure(); read();
if (root.dataset.intro === 'wait') setStage();
else requestAnimationFrame(() => setTimeout(setStage, 0));
followHash();
document.fonts?.ready.then(() => { measure(); scene?.measure(); });
