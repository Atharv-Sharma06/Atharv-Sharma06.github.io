/* Homepage behaviour. Everything here is an enhancement: without it the page
   still reads top to bottom and every link still goes somewhere real. */

import { animate } from 'motion/mini';
import { spring } from 'motion';
import { createScene, INTRO } from './scene.js';
import { cornerOf } from './stage.js';
import { pose } from './intake.js';
import { setMenu } from './menu.js';
import { setTheme } from './theme.js';

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Named, not passed in: with storage blocked, just mentioning `localStorage` throws.
const store = (area, key, value) => { try { if (value === undefined) return window[area].getItem(key); window[area].setItem(key, value); } catch { return null; } };
const SPRING = { type: spring, bounce: .18, duration: .55 };

/* ── the stage ── */
let scene = null;
const canvas = $('#stage');
setTheme(dark => { scene?.theme(dark); });
/* Without WebGL, or if it gives up, the stylesheet puts still pictures of the scene in its place. */
const useStills = () => {
  scene = null;
  root.classList.add('no-stage');
  for (const id of ['#replay', '#inspect', '#layer-key']) $(id).hidden = true;
  // The lower ones are fetched once someone comes near them.
  const near = new IntersectionObserver(seen => { for (const { isIntersecting, target } of seen) if (isIntersecting) target.classList.add('near'); }, { rootMargin: '100% 0px' });
  for (const slot of $$('[data-stage]')) near.observe(slot);
  endIntro();
};
let timer = 0; // the opening has one timer, so that an earlier opening can't end a later one
/* "Skip intro" goes away with the opening. Whoever is on it is taken to the name. */
const handOn = () => { if (document.activeElement === skip) Object.assign($('#name'), { tabIndex: -1 }).focus({ preventScroll: true }); };
const endIntro = () => { clearTimeout(timer); handOn(); delete root.dataset.intro; };
const revealHero = () => {
  if (!root.dataset.intro) return;
  root.dataset.intro = 'reveal';
  handOn();
  clearTimeout(timer);
  timer = setTimeout(endIntro, 1500);
};

const setStage = async () => {
  try { scene = await createScene(canvas, { dark: root.dataset.theme === 'dark', still: calm }); }
  catch (e) { console.warn(e.message); }
  if (!scene) return useStills();
  canvas.scene = scene;
  scene.theme(root.dataset.theme === 'dark'); // it may have been switched in the meantime
  canvas.addEventListener('stagelost', useStills);
  if (root.dataset.intro === 'wait') playIntro(); else if (!calm) animate(canvas, { opacity: [0, 1] }, { duration: .5, ease: 'ease-out' });
  setInspect();
};

/* ── opening ── */
const skip = $('#skip-intro');
// A press counts when it is let go. Any sooner, and the rest of it lands on whatever the opening was covering.
const SKIPS = ['wheel', 'touchmove', 'keydown', 'click', 'scroll'];
const skipIntro = e => {
  if (!scene?.playing || e?.key === 'Tab' || e?.key === 'Shift') return;
  const covered = root.dataset.intro === 'play';
  if (covered && (e?.key === ' ' || e?.key === 'PageDown')) e.preventDefault(); // these would also scroll the page, which can't be seen yet
  scene.skip();
  if (covered) revealHero();
  stopWaiting();
};
const stopWaiting = () => { for (const t of SKIPS) removeEventListener(t, skipIntro); };
function playIntro() {
  store('sessionStorage', 'portfolio-intro', '1');
  store('localStorage', 'portfolio-intro', String(Date.now()));
  root.dataset.intro = 'play';
  for (const t of SKIPS) addEventListener(t, skipIntro, { passive: t !== 'keydown' });
  scene.play(revealHero, stopWaiting);
  // Whatever happens to the drawing, the page is readable a moment after the opening should have ended.
  clearTimeout(timer);
  timer = setTimeout(() => { scene?.skip(); revealHero(); }, (INTRO.length + .8) * 1000);
}
// Nobody is watching once the tab is hidden. The page is simply there when they come back.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && scene && !scene.playing && root.dataset.intro === 'wait') return playIntro(); // first looked at just now
  if (!document.hidden || !scene?.playing) return;
  scene.skip(.01);
  stopWaiting();
  endIntro();
});
skip.addEventListener('click', skipIntro);
$('#replay').hidden = calm; // there is no opening to replay
$('#replay').addEventListener('click', e => {
  if (!scene || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if ($('#inspect').getAttribute('aria-expanded') === 'true') { $('#inspect').click(); $('#layer-key').hidden = true; }
  clearTimeout(timer);
  root.dataset.intro = 'wait';
  const toTop = () => scrollTo({ top: 0, behavior: 'instant' });
  toTop();
  requestAnimationFrame(() => requestAnimationFrame(() => { toTop(); playIntro(); skip.focus({ preventScroll: true }); })); // a flick of the finger may still have been moving the page
});

/* ── inspect the signature ── */
function setInspect() {
  const button = $('#inspect'), key = $('#layer-key'), labels = $$('li', key), APART = 25;
  button.hidden = false;
  scene.onFrame(({ stack }) => {
    if (key.hidden) return;
    key.style.visibility = stack.alpha > .05 ? '' : 'hidden'; // on a phone the signature isn't in every chapter
    const slot = key.getBoundingClientRect(), box = canvas.getBoundingClientRect(), edge = innerWidth - slot.left - 14;
    const corners = [...stack.layers].reverse().map(l => { const [x, y] = cornerOf(stack, l); return [x + box.left - slot.left, y + box.top - slot.top]; });
    // Each name sits level with its layer unless that would put it on top of its neighbour.
    const rows = corners.map(c => c[1]);
    for (let i = 1; i < rows.length; i++) rows[i] = Math.max(rows[i], rows[i - 1] + APART);
    const over = (rows.at(-1) - corners.at(-1)[1]) / 2;
    labels.forEach((l, i) => {
      const [x, y] = corners[i], row = rows[i] - over, left = Math.min(x + Math.min(34, stack.unit * .3), edge - l.offsetWidth), dx = left - 7 - x, dy = row - y;
      l.style.transform = `translate(${left.toFixed(1)}px, ${(row - l.offsetHeight / 2).toFixed(1)}px)`;
      l.style.setProperty('--reach', `${Math.hypot(dx, dy).toFixed(1)}px`);
      l.style.setProperty('--slant', `${Math.atan2(dy, dx).toFixed(3)}rad`);
    });
  });
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(on));
    button.textContent = on ? 'Close layers' : 'Inspect layers';
    // The names appear with the layers and stay with them until they have closed.
    if (on) key.hidden = false; else setTimeout(() => { key.hidden = button.getAttribute('aria-expanded') !== 'true'; }, calm ? 0 : 260);
    requestAnimationFrame(() => key.classList.toggle('on', on));
    scene.inspect(on);
  });
}

/* ── bar, chapters and progress ── */
const bar = $('#top'), mark = $('.chapter-mark');
const links = $$('.chapters a'), menuLinks = $$('.menu-main>li>a');
const chapters = links.map(a => $(a.hash));
let tops = [], current = -1;
const robot = $('[data-plate=vex]'), robotAt = { top: 0, height: 0 };
const measure = () => {
  tops = chapters.map(c => c.getBoundingClientRect().top + scrollY);
  Object.assign(robotAt, { top: robot.offsetTop, height: robot.offsetHeight });
  for (let el = robot.offsetParent; el; el = el.offsetParent) robotAt.top += el.offsetTop;
};
/* The robot takes in its pin while the drawing crosses the window. */
const drive = () => {
  const across = (scrollY + innerHeight - robotAt.top) / (innerHeight + robotAt.height);
  if (across > 0 && across < 1) pose(robot, Math.min(1, Math.max(0, (across - .32) / .42)), across * 1.6);
};
if (!calm) robot.drive = drive; // the reader asks for it after it has moved the page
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
addEventListener('scroll', () => { if (!reading) reading = requestAnimationFrame(() => { reading = 0; read(); if (!calm) drive(); }); }, { passive: true });
new ResizeObserver(() => { measure(); current = -2; read(); }).observe(document.body);

setMenu();

/* In one column every project reads picture first. The keyboard and screen readers go by the order of the page itself, so the picture is moved there as well. */
const column = matchMedia('(max-width: 900px)');
const setOrder = () => {
  for (const card of $$('.work-vex, .work-yare')) {
    const frame = $('.frame', card), held = frame.contains(document.activeElement) && document.activeElement;
    card[column.matches ? 'prepend' : 'append'](frame);
    if (held) held.focus({ preventScroll: true }); // moving it drops the focus
  }
};
setOrder();
column.addEventListener('change', setOrder);

/* ── entrances: things settle into place as they arrive; nothing is ever hidden ── */
if (!calm && 'IntersectionObserver' in window) {
  const groups = ['.frame', '.chapter-head>*', '.pulls li', '.timeline li', '.plate-yare tbody tr', '.scale', '.trials-model', '.cascade'];
  const seen = new IntersectionObserver(entries => {
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      if (!e.target.classList.contains('arriving')) continue; // closing a study has already put it in place
      const big = e.target.matches('.frame');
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
const loadReader = () => reader ??= Promise.all([import(READER_JS), loadStyle(READER_CSS)]).then(([module]) => { root.reader = true; return module; }).catch(e => { reader = null; throw e; });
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
  const h = location.hash.slice(1), id = Object.hasOwn(OLD, h) && OLD[h];
  if (id) openStudy(id, null, false).catch(() => location.replace($(`.button[data-open="${id}"]`).href));
  else if (Object.hasOwn(MOVED, h)) $('#' + MOVED[h]).scrollIntoView();
};
addEventListener('hashchange', followHash);

/* ── start ── */
history.scrollRestoration = 'auto'; // the reader turns it off, and that outlives a reload
measure(); read();
if (root.dataset.intro === 'wait') setStage();
else requestAnimationFrame(() => setTimeout(setStage, 0));
followHash();
document.fonts?.ready.then(() => { measure(); scene?.measure(); });
root.ready = true; // checked by the script in the page's head
