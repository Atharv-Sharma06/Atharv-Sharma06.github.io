/* The reader opens a case study over the homepage. The address becomes the
   study's own page, so reloading it, sharing it or opening it in a new tab all
   work without this file. */

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { animate, AnimatePresence, motion, MotionConfig, motionValue, PresenceContext, useDragControls } from 'motion/react';
import { Article, pathOf } from './content/article.jsx';
import { Kit } from './content/parts.jsx';
import { ORDER, studies } from './content/studies.jsx';
import { mount } from './demos.js';
import { pose } from './intake.js';
import { spy } from './spy.js';
import { leaning } from './tilt.js';

const page = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 899px)');
const SPRING = { type: 'spring', bounce: .16, duration: .6 };
const FLIGHT = { type: 'spring', bounce: .1, duration: .62 };
const LEAVE = { duration: .32, ease: [.4, 0, .2, 1] };
const progress = motionValue(0), lift = motionValue(0); // how far it has been read, how far it has been dragged down
const homeTitle = document.title, homePath = location.pathname;

let dialog, root, view = null, opener = null, leaving = false, moved = false, goal = null, before = 0, endDemo = null;
let due = false; // Close has asked the browser to go back, and it hasn't answered yet
/* The history entries of one visit to the reader carry the same number, from the homepage's entry it began at upwards. Depth counts the steps from there. */
let trip = 0, depth = 0;

const $ = s => dialog.querySelector(s);
const live = v => v === view && !leaving; // false once a study is on its way out
const plateOf = id => document.querySelector(`[data-plate="${id}"]`);
const buttonOf = id => document.querySelector(`.button[data-open="${id}"]`);
const nameOf = id => document.querySelector(`.work h3 a[data-open="${id}"]`); // a project's name on the homepage
const rect = el => el.getBoundingClientRect();
/* Where the letters are, without the rest of the box they stand in. */
const inkOf = el => { const words = document.createRange(); words.selectNodeContents(el); return rect(words); };
/* While a study leaves, the page stays where it is, whatever the browser remembers about the address it goes back to. */
let place = null;
addEventListener('scroll', () => {
  if (place === null || scrollY === place) return;
  scrollTo({ top: place, behavior: 'instant' });
  if (!dialog.open) place = null; // that was the browser; from here on it is the visitor
}, { passive: true });
const UNDER = 88; // where a part comes to rest: below the bar, with some air
const onScreen = r => r.width > 0 && r.bottom > 90 && r.top < innerHeight - 90;
const inWindow = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight;
// While a drawing or a name is in flight its original is hidden, so there is only ever one of it.
let away = [];
const hide = (plate, name) => {
  for (const el of away) el.style.visibility = '';
  away = [plate && (plate.closest('.frame') || plate), name].filter(Boolean);
  for (const el of away) el.style.visibility = 'hidden';
};

/* ── the animated versions of the article's pieces ── */

const TAGS = { div: motion.div, dl: motion.dl, nav: motion.nav, p: motion.p };
/* The opener settles in order, after whatever is flying into it. Later parts
   only move as they arrive: they are never hidden. */
function Part({ as = 'div', order, ...rest }) {
  const { scroller, hold } = useContext(Kit), Tag = TAGS[as];
  if (order === undefined) return <Tag initial={calm ? false : { y: 44 }} whileInView={{ y: 0 }} viewport={{ root: scroller, once: true, margin: '0px 0px -8% 0px' }} {...rest} />;
  const delay = calm ? 0 : hold + order * .06;
  return <Tag initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay, opacity: { duration: .28, delay } }} {...rest} />;
}

function Rail({ items }) {
  const { scroller } = useContext(Kit), [now, setNow] = useState(null);
  useEffect(() => spy([...scroller.current.querySelectorAll('.part')], scroller.current, setNow), [scroller]);
  return (
    <nav className="rail" aria-label="On this page">
      <ol>{items.map(([id, title]) => (
        <li key={id}>
          {now === id && <motion.span className="rail-mark" layoutId="rail-mark" transition={{ type: 'spring', bounce: .2, duration: .45 }} />}
          <a href={`#${id}`} aria-current={now === id ? 'true' : undefined}>{title}</a>
        </li>
      ))}</ol>
    </nav>
  );
}

/* The drawing comes from the homepage. Its ids are renamed, because both copies are in the document. */
const copyPlate = (id, mark = 'r-') => {
  const copy = plateOf(id).cloneNode(true);
  copy.removeAttribute('style'); copy.removeAttribute('data-plate');
  for (const el of [copy, ...copy.querySelectorAll('.arriving,.seen')]) { el.classList.remove('arriving', 'seen'); el.style.removeProperty('transform'); }
  copy.querySelector('img')?.setAttribute('loading', 'eager');
  return copy.outerHTML
    .replace(/(\sid="|url\(#|href="#)/g, `$1${mark}`)
    .replace(/(aria-(?:labelledby|describedby))="([^"]+)"/g, (_, name, ids) => `${name}="${ids.split(' ').map(i => mark + i).join(' ')}"`);
};

/* The link that gets focus back: the one that was used, or the study's own button. */
const linkFor = id => opener?.id === id ? opener.link : buttonOf(id);
/* After moving on to another study, closing lands there, with its drawing and its button both in view. */
const landOn = (plate, link) => {
  const b = rect(link), a = rect(plate).width ? rect(plate) : b, top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
  const spare = Math.max(24, (innerHeight - UNDER - bottom + top) / 2);
  scrollBy({ top: b.bottom > a.bottom ? bottom + spare - innerHeight : top - UNDER - spare, behavior: 'instant' });
};

/* ── movement ── */

/* On its way in or out a drawing can be larger than the sheet, or start above it. For that long the scroll box
   reaches to the edges of the window, with padding that keeps everything in its place, so nothing is cut off.
   The page's own bar stays in front, and the scrollbar, which would jump to the edge, is not drawn. */
const unclip = box => {
  reclip(box);
  const all = rect(dialog), at = rect(box), bar = CSS.supports('scrollbar-width', 'none') ? box.offsetWidth - box.clientWidth : 0;
  const left = at.left - all.left, right = all.right - at.right + bar, top = at.top - all.top;
  Object.assign(box.style, { inset: `${-top}px ${at.right - all.right}px 0 ${-left}px`, padding: `${parseFloat(getComputedStyle(box).paddingTop) + top}px ${right}px 0 ${left}px`, borderRadius: 0, clipPath: 'inset(var(--bar) 0 0)', scrollbarWidth: 'none' });
};
const reclip = box => { for (const p of ['inset', 'padding', 'borderRadius', 'clipPath', 'scrollbarWidth']) box.style[p] = ''; };
/* Starts an element where something else was and springs it into its own place. */
const flyIn = (el, from, scale) => {
  const to = rect(el);
  el.style.transformOrigin = '0 0';
  return animate(el, { x: [from.left - to.left, 0], y: [from.top - to.top, 0], scale: [scale, 1] }, FLIGHT);
};
/* What a name has to be moved and scaled by for its letters to lie exactly over other ones, whatever it is doing now. */
const overlay = (title, to) => {
  const { a, d, e, f } = new DOMMatrix(getComputedStyle(title).transform), box = rect(title), ink = inkOf(title);
  title.style.transformOrigin = '0 0';
  const scaleX = to.width / ink.width * a, scaleY = to.height / ink.height * d;
  return { x: to.left - box.left + e - (ink.left - box.left) / a * scaleX, y: to.top - box.top + f - (ink.top - box.top) / d * scaleY, scaleX, scaleY };
};
const nameIn = (title, from) => {
  const at = overlay(title, from), { color } = getComputedStyle(title);
  animate(title, { x: [at.x, 0], y: [at.y, 0], scaleX: [at.scaleX, 1], scaleY: [at.scaleY, 1] }, FLIGHT);
  if (from.color !== color) animate(title, { color: [from.color, color] }, { duration: .3 }).then(() => { title.style.color = ''; }); // it was under the pointer
};
/* The sheet comes out of the card and goes back into it, on the spring that carries the drawing. So the drawing
   lies on it all the way. It starts just inside the card's edges, where the drawing covers it. */
const TUCK = 10;
const tucked = card => {
  const sheet = rect($('.sheet')), back = $('.sheet-back');
  back.style.transformOrigin = '0 0';
  return { x: card.left + TUCK - sheet.left, y: card.top + TUCK - sheet.top, scaleX: (card.width - 2 * TUCK) / back.offsetWidth, scaleY: (card.height - 2 * TUCK) / back.offsetHeight };
};
/* The picture was leaning toward the pointer, with light on it. On the way it levels out and the light goes off. */
const level = (landing, { lean, light }, scale) => {
  const copies = [[landing.firstElementChild, scale], [landing.querySelector('.twin')?.firstElementChild, 1]];
  for (const [picture, scale] of copies) if (picture && (lean[0] || lean[1])) animate(picture, { transform: [leaning(lean, scale), leaning(undefined, scale)] }, FLIGHT).then(() => { picture.style.transform = ''; });
  const pane = landing.querySelector('.sheen');
  if (!pane || !light || !Number(light[0])) return;
  pane.firstElementChild.style.transform = light[1];
  animate(pane, { opacity: [Number(light[0]), 0] }, { duration: .4 });
};
/* A project that hasn't been scrolled to yet waits a little low. It has to be in its place before anything can land on it. */
const settle = plate => {
  const card = plate.closest('.work,.study');
  for (const el of card.querySelectorAll('.arriving')) el.classList.remove('arriving');
  for (const a of card.getAnimations({ subtree: true })) if (a.timeline === document.timeline) a.finish();
};
/* Where the two places lay a drawing out differently, the homepage's version makes the trip too, and one dissolves into the other. */
const dissolve = (landing, id, { width, height }, opening) => {
  const own = landing.firstElementChild, size = landing.offsetWidth / width;
  landing.querySelector('.twin')?.remove();
  if (Math.abs(height * size - own.offsetHeight) < 2) return;
  const twin = Object.assign(document.createElement('div'), { className: 'twin', inert: true, innerHTML: copyPlate(id, 't-') });
  twin.style.cssText = `width:${width}px;transform:scale(${size})`;
  landing.append(twin);
  const [shown, gone] = opening ? [own, twin] : [twin, own], when = { duration: .2, delay: opening ? .05 : .14, ease: 'linear' };
  animate(shown, { opacity: [0, 1] }, when);
  animate(gone, { opacity: [1, 0] }, when).then(() => { if (opening) twin.remove(); });
};
/* Scrolling moves MathScan's lens on the homepage. In flight it goes on from there, or back to there. */
const slideLens = (landing, id, opening) => {
  const parts = '.ms-slab,.ms-under,.ms-answer';
  const there = [...plateOf(id).querySelectorAll(parts)].map(el => { const { transform, opacity } = getComputedStyle(el); return { transform, opacity }; });
  landing.querySelectorAll(parts).forEach((el, i) => el.animate(opening ? [there[i], {}] : [{}, there[i]], { duration: 480, easing: 'cubic-bezier(.3,.5,.2,1)', fill: 'both' }));
};
const linesOf = el => Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight));

const arrive = (box, mine) => {
  const { id, part, top, plateFrom, nameFrom, was } = mine;
  const title = box.querySelector('.title'), target = part && box.querySelector(`#${CSS.escape(part)}`), next = box.querySelector('a[data-next]');
  // Pressing Back right after Next brings back the same page before it has finished leaving.
  reclip(box);
  box.scrollTop = 0;
  next.removeAttribute('aria-busy');
  next.querySelector('b').style.visibility = '';
  if (top) { // back from the next study: the reading goes on where it stopped
    box.scrollTop = top;
    next.focus({ preventScroll: true });
  } else if (target) {
    box.scrollTop += rect(target).top - rect(box).top - UNDER;
    const focus = target.querySelector('.intake-run button') || target.querySelector('.part-title') || target;
    if (!focus.matches('button')) focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    if (id === 'vex' && part === 'demo' && !calm) setTimeout(() => { if (view?.id === id && focus.textContent.startsWith('Play')) focus.click(); }, 700);
  } else title.focus({ preventScroll: true });
  if (calm) return;
  const landing = box.querySelector('.landing'), appear = delay => ({ ...SPRING, delay, opacity: { duration: .3, delay } });
  animate(box.querySelectorAll('.columns,.onward,.plate-note,.intake-run,.intake-stages'), { opacity: [0, 1] }, { duration: .3, delay: nameFrom ? .28 : .22 });
  if (plateFrom && onScreen(rect(landing))) {
    mine.flies = true;
    const r = rect(box), cut = [plateFrom, nameFrom].some(from => from && (from.top < r.top || from.left < r.left || from.right > r.right));
    if (cut) unclip(box);
    const scale = plateFrom.width / rect(landing).width, flight = flyIn(landing, plateFrom, scale);
    if (cut) flight.then(() => { if (live(mine)) reclip(box); });
    dissolve(landing, id, plateFrom, true);
    if (was) level(landing, was, scale);
    slideLens(landing, id, true);
  } else animate(landing, { opacity: [0, 1], y: [40, 0] }, appear(nameFrom ? .16 : .14));
  // The name travels only if it breaks into the same lines in both places, and has somewhere on screen to arrive.
  if (nameFrom?.lines === linesOf(title) && inWindow(rect(title))) { nameIn(title, nameFrom); mine.named = true; }
  else animate(title, { opacity: [0, 1], y: [26, 0] }, appear(plateFrom ? .16 : .08)); // once the sheet is under it
};

const raise = () => {
  if (calm) return;
  animate($('.scrim'), { opacity: [0, 1] }, { duration: .3 });
  if (view.plateFrom) {
    const at = tucked(view.plateFrom);
    animate($('.sheet-back'), { x: [at.x, 0], y: [at.y, 0], scaleX: [at.scaleX, 1], scaleY: [at.scaleY, 1], opacity: [0, 1] }, { ...FLIGHT, opacity: { duration: .12 } });
  } else animate($('.sheet-back'), { y: [narrow.matches ? 160 : 90, 0], opacity: [0, 1] }, { ...SPRING, opacity: { duration: .2 } });
  animate($('.reader-bar'), { opacity: [0, 1] }, { duration: .25, delay: .16 });
};

/* ── the parts of the window ── */

function Page({ view }) {
  const scroller = useRef(null);
  const plate = useMemo(() => ({ __html: copyPlate(view.id) }), [view.id]);
  const kit = useMemo(() => ({ level: 2, Part, Rail, scroller, hold: view.plateFrom ? .18 : view.nameFrom ? .24 : .12, mount: (box, name) => endDemo = mount(box, name, view.pinAt) }), [view]);
  useLayoutEffect(() => { arrive(scroller.current, view); }, [view]);
  useEffect(() => {
    const box = scroller.current, bar = $('.reader-bar');
    const read = () => {
      progress.set(box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight));
      bar.classList.toggle('past', box.scrollTop > 84);
    };
    read();
    box.addEventListener('scroll', read, { passive: true });
    return () => box.removeEventListener('scroll', read);
  }, []);
  const press = e => {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!live(view)) return e.preventDefault();
    const href = a.getAttribute('href');
    if (a.dataset.next) {
      e.preventDefault();
      moveOn(a);
    } else if (href.startsWith('/#')) { // a chapter of the page underneath
      e.preventDefault();
      goal = a.hash;
      close();
    } else if (href.startsWith('#')) {
      e.preventDefault();
      const part = scroller.current.querySelector(a.hash);
      history.replaceState(history.state, '', pathOf(view.id) + a.hash);
      scroller.current.scrollBy({ top: rect(part).top - rect(scroller.current).top - UNDER, behavior: calm ? 'instant' : 'smooth' });
      part.tabIndex = -1;
      part.focus({ preventScroll: true });
    }
  };
  return (
    <motion.div className="scroller" data-study={view.id} ref={scroller} initial={false} animate={{ opacity: 1, transition: { duration: .14 } }} exit={{ opacity: 0, transition: { duration: .14 } }} onClick={press}>
      {/* The study leaves as one piece: without this, the parts inside it would hold it back until each had left too. */}
      <PresenceContext.Provider value={null}><Kit.Provider value={kit}><Article id={view.id} plate={plate} /></Kit.Provider></PresenceContext.Provider>
    </motion.div>
  );
}

function Reader({ view }) {
  const drag = useDragControls();
  useLayoutEffect(raise, []);
  const letGo = (_, { offset, velocity }) => { if (offset.y > 130 || velocity.y > 600) close(); };
  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className="scrim" onClick={close} />
      <motion.div className="sheet" style={{ y: lift }} drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .7 }} onDragEnd={letGo}>
        <div className="sheet-back" />
        {/* Before the page, so that Close is the first thing the keyboard and a screen reader come to. */}
        <div className="reader-bar" onPointerDown={e => { if (e.pointerType !== 'mouse' && !e.target.closest('button')) drag.start(e); }}>
          <span className="grab" aria-hidden="true" />
          <span className="reader-name" aria-hidden="true">{studies[view.id].short ?? studies[view.id].name}</span>
          <button type="button" className="reader-close" onClick={close}>Close</button>
          <motion.span className="reader-progress" style={{ scaleX: progress }} aria-hidden="true" />
        </div>
        <AnimatePresence><Page key={view.id} view={view} /></AnimatePresence>
      </motion.div>
    </MotionConfig>
  );
}

/* ── opening, moving on, closing ── */

function show(next) {
  const first = !view;
  if (first) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'reader';
      dialog.setAttribute('aria-labelledby', 'article-title');
      dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
      // The browser may close it by itself. The event comes late, so check it hasn't been opened again since.
      dialog.addEventListener('close', () => { if (view && !dialog.open) finish(); });
      document.body.append(dialog);
      root = createRoot(dialog);
    }
    const plate = plateOf(next.id), was = plate.level?.(), from = rect(plate), name = nameOf(next.id);
    if (next.fly && onScreen(from)) Object.assign(next, { plateFrom: from, was });
    if (next.fly && name && inWindow(rect(name))) next.nameFrom = nameAt(name);
    lift.set(0);
    place = null;
    page.classList.toggle('strip', innerWidth > document.body.offsetWidth);
    page.classList.add('reading');
    dialog.showModal();
  }
  view = next;
  document.title = `${studies[next.id].name} — Atharv Sharma`;
  flushSync(() => root.render(<Reader view={view} />));
  hide(view.flies && plateOf(view.id), first && view.named && nameOf(view.id));
}
/* What a name needs to carry on as a title. */
const nameAt = el => { const { left, right, top, width, height } = inkOf(el); return { left, right, top, width, height, lines: linesOf(el), color: getComputedStyle(el).color }; };

export function open({ id, part, from, push }) {
  if (view) return;
  opener = from ? { id, link: from.matches('.cover') ? buttonOf(id) : from } : null;
  history.scrollRestoration = 'manual';
  // The homepage always lies underneath, also for someone who came by an old address. It keeps its place, which is lost if the study is reloaded.
  trip = Date.now();
  depth = 1;
  history.replaceState({ y: Math.round(scrollY), trip }, '', push ? null : homePath);
  history.pushState({ reader: id, depth, trip }, '', pathOf(id) + (part ? `#${part}` : ''));
  // The intake picks up where the pin was on the homepage, unless it was asked to run from the start.
  show({ id, part, fly: true, pinAt: part ? 0 : Number(plateOf(id).dataset.at || 0) });
}

/* On to the next study. The press gets one frame to show before the heavier work starts. */
async function moveOn(link) {
  if (leaving || link.hasAttribute('aria-busy')) return;
  const from = view;
  link.setAttribute('aria-busy', 'true');
  await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
  if (leaving || view !== from) return; // closed, or gone back, in the meantime
  const name = link.querySelector('b'), nameFrom = nameAt(name);
  name.style.visibility = 'hidden'; // it carries on as the next title
  history.replaceState({ ...history.state, top: link.closest('.scroller').scrollTop }, '');
  history.pushState({ reader: link.dataset.next, depth: ++depth, trip }, '', link.href);
  show({ id: link.dataset.next, nameFrom });
}

function close() {
  if (!view || leaving) return;
  due = depth > 0;
  leave();
  if (due) history.go(-depth);
  else history.replaceState(null, '', homePath);
}

async function leave() {
  if (!view || leaving) return;
  leaving = true;
  page.classList.add('leaving');
  lift.stop(); // a sheet let go halfway down stays there, so that what leaves it has firm ground
  // Right after "Next" the previous study is still on its way out, so ask for this one by name.
  const mine = view, { id } = view, plate = plateOf(id), box = $(`.scroller[data-study="${id}"]`), landing = box.querySelector('.landing');
  settle(plate);
  // The page stays where it was, unless another study was opened since or the window has changed shape.
  if (opener?.id !== id || !inWindow(rect(plate)) && !inWindow(rect(opener.link))) landOn(plate, linkFor(id));
  plate.drive?.(); // the pin stands where this scroll position puts it, even if the page hasn't had a frame since it moved
  before = scrollY;
  if (goal) document.querySelector(goal).scrollIntoView({ behavior: 'instant' });
  place = scrollY;
  if (!calm) {
    const now = rect(landing), there = rect(plate), down = narrow.matches ? { y: innerHeight } : { y: 70, opacity: 0 };
    const moves = [animate($('.scrim'), { opacity: 0 }, LEAVE), animate($('.reader-bar'), { opacity: 0 }, { duration: .14 })];
    if (!goal && onScreen(now) && onScreen(there)) {
      const bar = $('.reader-bar'), edge = bar.classList.contains('past') ? rect(bar).bottom : rect(box).top;
      const title = box.querySelector('.title'), name = nameOf(id), at = rect(title);
      const named = !!name && inWindow(rect(name)) && at.top >= edge && inWindow(at) && linesOf(name) === linesOf(title);
      // The words go first. Only then does the sheet draw in, or they would be left standing on the page.
      moves.push(animate($('.sheet-back'), { ...tucked(there), opacity: 0 }, { ...FLIGHT, duration: .46, delay: .05, opacity: { duration: .18, delay: .22, ease: 'linear' } }));
      unclip(box);
      hide(plate, named && name);
      if (named) moves.push(animate(title, overlay(title, inkOf(name)), { ...FLIGHT, duration: .5 }));
      const m = new DOMMatrix(getComputedStyle(landing).transform);
      landing.style.transformOrigin = '0 0';
      const rest = box.querySelectorAll(`.opener>:not(.opener-plate${named ? ',.opener-head' : ''}),.plate-note,.intake-run,.intake-stages,.columns,.onward`);
      // The words that have been scrolled past stay hidden, behind the sheet's edge and under its bar.
      for (const el of rest) { const past = edge - rect(el).top; if (past > 0) el.style.clipPath = `inset(${past}px -60px -60px)`; }
      moves.push(animate(rest, { opacity: 0 }, { duration: .1, ease: 'easeOut' }));
      moves.push(animate(landing, { x: there.left - now.left + m.e, y: there.top - now.top + m.f, scale: there.width / now.width * m.a }, { ...FLIGHT, duration: .5 }));
      dissolve(landing, id, there, false);
      slideLens(landing, id, false);
      if (id === 'vex') { // the pin goes back to where the page's scroll position puts it
        const robot = box.querySelector('.intake');
        endDemo?.();
        moves.push(animate(Number(robot.dataset.at), Number(plate.dataset.at || 0), { duration: .45, ease: 'easeInOut', onUpdate: f => pose(robot, f) }));
      }
    } else {
      hide(null);
      moves.push(animate($('.sheet-back'), down, LEAVE), animate(box, down, LEAVE));
    }
    // Closing never depends on an animation reporting back.
    await Promise.race([Promise.all(moves), new Promise(done => setTimeout(done, 900))]);
  }
  if (view === mine) finish(); // unless the browser has closed it already
}

function finish() {
  const link = linkFor(view.id), [landed] = away;
  view = null;
  hide(null);
  if (landed) animate(landed.querySelectorAll('.try'), { opacity: [0, 1] }, { duration: .3 });
  if (landed && !calm) landed.querySelector('.sheen')?.animate([{ opacity: 0 }, {}], 500); // the light comes back on
  if (dialog.open) dialog.close();
  flushSync(() => root.render(null)); // at once: a study that comes straight back starts afresh, not with what this one has left behind
  page.classList.remove('reading', 'strip', 'leaving');
  document.title = homeTitle;
  if (goal) {
    // The address of the page underneath is back once the history has caught up. The browser remembers
    // where the page was when it left that address, so Back returns to the project.
    const part = goal, from = before, go = () => setTimeout(() => {
      if (view || location.pathname !== homePath) return;
      place = null;
      history.scrollRestoration = 'auto';
      scrollTo({ top: from, behavior: 'instant' });
      if (location.hash === part) history.replaceState(null, '', homePath); // asked for twice, a chapter doesn't take the keyboard along
      location.hash = part;
      document.querySelector(part).scrollIntoView({ behavior: 'instant' });
    }, 60);
    goal = null;
    if (location.pathname === homePath) go(); else addEventListener('popstate', go, { once: true });
  } else link?.focus({ preventScroll: true });
  leaving = false;
  if (moved) follow(); else handBack();
}

/* The browser looks after the scroll position again once the history has caught up. Any sooner, and it goes to the chapter in the address. */
const handBack = () => setTimeout(() => {
  if (view || location.pathname !== homePath) return;
  place = null;
  history.scrollRestoration = 'auto';
});

/* Back and Forward. While a study is closing they are remembered and followed afterwards. */
function follow() {
  const id = ORDER.find(id => pathOf(id) === location.pathname), part = location.hash.slice(1), closed = due;
  due = false;
  if (id) {
    // Editing the end of the address by hand adds an entry on top of this one, without a mark.
    if (!history.state) history.replaceState({ reader: id, depth: view ? depth + 1 : 0, trip }, '');
    ({ trip, depth = 0 } = history.state);
  } else {
    const { state } = history;
    // Further back than where the study was opened: a second press of Back, or a jump in the browser's list. The study goes at once, and the browser finds the older place.
    if (view && state?.trip !== trip) { goal = place = null; moved = false; finish(); }
    // An entry passed through in a hurry was never handed back to the browser, so its place is found here.
    // After Close the page already is where it belongs: at the study that was read last.
    if (!view && !closed && history.scrollRestoration === 'manual' && state?.y >= 0) scrollTo({ top: state.y, behavior: 'instant' });
  }
  moved = leaving && !!id;
  if (leaving) return;
  if (!id) { leave(); handBack(); }
  else if (!view) { opener = { id, link: buttonOf(id) }; show({ id, part, fly: true }); }
  else if (view.id !== id) show({ id, part, top: history.state?.top });
}
addEventListener('popstate', follow);
