/* The reader opens a case study over the homepage. The address becomes the
   study's own page, so reloading it, sharing it or opening it in a new tab all
   work without this file. */

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { animate, AnimatePresence, motion, MotionConfig, motionValue, useDragControls } from 'motion/react';
import { Article, pathOf } from './content/article.jsx';
import { Kit } from './content/parts.jsx';
import { studies } from './content/studies.jsx';
import { mount } from './demos.js';
import { spy } from './spy.js';

const page = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 899px)');
const SPRING = { type: 'spring', bounce: .16, duration: .6 };
const FLIGHT = { type: 'spring', bounce: .1, duration: .62 };
const LEAVE = { duration: .32, ease: [.4, 0, .2, 1] };
const progress = motionValue(0);
const homeTitle = document.title;

let dialog, root, view = null, opener = null, leaving = false, moved = false;

const $ = s => dialog.querySelector(s);
const plateOf = id => document.querySelector(`[data-plate="${id}"]`);
const rect = el => el.getBoundingClientRect();
const onScreen = r => r.width > 0 && r.bottom > 90 && r.top < innerHeight - 90;
// While a drawing is in flight its original is hidden, so there is only ever one of it.
let away = null;
const hide = plate => { if (away) away.style.visibility = ''; away = plate; if (plate) plate.style.visibility = 'hidden'; };

/* ── the animated versions of the article's pieces ── */

const TAGS = { div: motion.div, dl: motion.dl, nav: motion.nav, p: motion.p };
/* The opener settles in order, after whatever is flying into it. Later parts
   only move as they arrive: they are never hidden. */
function Part({ as = 'div', order, ...rest }) {
  const { scroller, hold } = useContext(Kit), Tag = TAGS[as];
  if (order === undefined) return <Tag initial={{ y: 44 }} whileInView={{ y: 0 }} viewport={{ root: scroller, once: true, margin: '0px 0px -8% 0px' }} {...rest} />;
  const delay = hold + order * .06;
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
const copyPlate = id => {
  const copy = plateOf(id).cloneNode(true);
  copy.removeAttribute('style'); copy.removeAttribute('data-plate');
  for (const el of [copy, ...copy.querySelectorAll('.arriving,.seen')]) { el.classList.remove('arriving', 'seen'); el.style.removeProperty('transform'); }
  copy.querySelector('img')?.setAttribute('loading', 'eager');
  return copy.outerHTML
    .replace(/(\sid="|url\(#|href="#)/g, '$1r-')
    .replace(/aria-labelledby="([^"]+)"/g, (_, ids) => `aria-labelledby="${ids.split(' ').map(i => `r-${i}`).join(' ')}"`);
};

/* The link that gets focus back: the one that was used, or the study's own button. */
const linkFor = id => opener?.id === id ? opener.link : document.querySelector(`.button[data-open="${id}"]`);
/* After moving on to another study, closing lands there, with its drawing and its button both in view. */
const landOn = (plate, link) => {
  const a = rect(plate), b = rect(link), top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom), under = 72;
  const spare = Math.max(24, (innerHeight - under - bottom + top) / 2);
  scrollBy({ top: b.bottom > a.bottom ? bottom + spare - innerHeight : top - under - spare, behavior: 'instant' });
};

/* ── movement ── */

/* Starts an element where something else was and springs it into its own place. */
const flyIn = (el, from, scale) => {
  const to = rect(el);
  el.style.transformOrigin = '0 0';
  animate(el, { x: [from.left - to.left, 0], y: [from.top - to.top, 0], scale: [scale, 1] }, FLIGHT);
};

const arrive = (box, { id, part, plateFrom, nameFrom }) => {
  const title = box.querySelector('.title'), target = part && box.querySelector(`#${CSS.escape(part)}`), next = box.querySelector('a[data-next]');
  // Pressing Back right after Next brings back the same page before it has finished leaving.
  box.scrollTop = 0;
  next.removeAttribute('aria-busy');
  next.querySelector('b').style.visibility = '';
  if (target) {
    box.scrollTop += rect(target).top - rect(box).top - 72;
    const focus = target.querySelector('.intake-run button') || target.querySelector('.part-title') || target;
    if (!focus.matches('button')) focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    if (id === 'vex' && part === 'demo' && !calm) setTimeout(() => { if (view?.id === id && focus.textContent.startsWith('Play')) focus.click(); }, 700);
  } else title.focus({ preventScroll: true });
  if (calm) return;
  const landing = box.querySelector('.landing'), appear = delay => ({ ...SPRING, delay, opacity: { duration: .3, delay } });
  animate(box.querySelectorAll('.columns,.onward,.plate-note,.intake-run,.intake-stages'), { opacity: [0, 1] }, { duration: .3, delay: nameFrom ? .36 : .2 });
  if (plateFrom && onScreen(rect(landing))) flyIn(landing, plateFrom, plateFrom.width / rect(landing).width);
  else animate(landing, { opacity: [0, 1], y: [40, 0] }, appear(nameFrom ? .26 : .14));
  if (nameFrom) flyIn(title, nameFrom, nameFrom.size / parseFloat(getComputedStyle(title).fontSize));
  else animate(title, { opacity: [0, 1], y: [26, 0] }, appear(.08));
};

const raise = () => {
  if (calm) return;
  animate($('.scrim'), { opacity: [0, 1] }, { duration: .3 });
  animate($('.sheet-back'), { y: [narrow.matches ? 160 : 90, 0], opacity: [0, 1] }, { ...SPRING, opacity: { duration: .2 } });
  animate($('.reader-bar'), { opacity: [0, 1] }, { duration: .25, delay: .16 });
};

/* ── the parts of the window ── */

function Page({ view }) {
  const scroller = useRef(null);
  const plate = useMemo(() => ({ __html: copyPlate(view.id) }), [view.id]);
  const kit = useMemo(() => ({ level: 2, Part, Rail, scroller, hold: view.nameFrom ? .3 : .12, mount: (box, name) => mount(box, name, view.pinAt) }), [view]);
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
    if (a.dataset.next) {
      e.preventDefault();
      moveOn(a);
    } else if (a.getAttribute('href').startsWith('#')) {
      e.preventDefault();
      const part = scroller.current.querySelector(a.hash);
      history.replaceState(history.state, '', pathOf(view.id) + a.hash);
      scroller.current.scrollBy({ top: rect(part).top - rect(scroller.current).top - 84, behavior: calm ? 'instant' : 'smooth' });
      part.tabIndex = -1;
      part.focus({ preventScroll: true });
    }
  };
  return (
    <motion.div className="scroller" data-study={view.id} ref={scroller} initial={false} animate={{ opacity: 1, transition: { duration: .14 } }} exit={{ opacity: 0, transition: { duration: .14 } }} onClick={press}>
      <Kit.Provider value={kit}><Article id={view.id} plate={plate} /></Kit.Provider>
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
      <motion.div className="sheet" drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .7 }} onDragEnd={letGo}>
        <div className="sheet-back" />
        <AnimatePresence><Page key={view.id} view={view} /></AnimatePresence>
        <div className="reader-bar" onPointerDown={e => { if (e.pointerType !== 'mouse' && !e.target.closest('button')) drag.start(e); }}>
          <span className="grab" aria-hidden="true" />
          <span className="reader-name" aria-hidden="true">{studies[view.id].name}</span>
          <button type="button" className="reader-close" onClick={close}>Close</button>
          <motion.span className="reader-progress" style={{ scaleX: progress }} aria-hidden="true" />
        </div>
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
    const plate = plateOf(next.id), from = rect(plate);
    if (next.fly && onScreen(from)) next.plateFrom = from;
    page.classList.add('reading');
    dialog.showModal();
  }
  view = next;
  document.title = `${studies[next.id].name} — Atharv Sharma`;
  flushSync(() => root.render(<Reader view={view} />));
  hide(view.plateFrom && !calm ? plateOf(view.id) : null);
}

export function open({ id, part, from, push }) {
  if (view) return;
  opener = from ? { id, link: from } : null;
  history.scrollRestoration = 'manual';
  const state = { reader: id, depth: push ? 1 : 0 }, url = pathOf(id) + (part ? `#${part}` : '');
  if (push) history.pushState(state, '', url); else history.replaceState(state, '', url);
  // The intake picks up where the pin was on the homepage, unless it was asked to run from the start.
  const pin = !part && id === 'vex' ? parseFloat(getComputedStyle(plateOf(id).querySelector('.vd-pin')).offsetDistance) / 92 : 0;
  show({ id, part, fly: true, pinAt: Math.min(1, Math.max(0, pin || 0)) });
}

/* On to the next study. The press gets one frame to show before the heavier work starts. */
async function moveOn(link) {
  if (leaving || link.hasAttribute('aria-busy')) return;
  const from = view;
  link.setAttribute('aria-busy', 'true');
  await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
  if (leaving || view !== from) return; // closed, or gone back, in the meantime
  const name = link.querySelector('b'), { left, top } = rect(name);
  name.style.visibility = 'hidden'; // it carries on as the next title
  history.pushState({ reader: link.dataset.next, depth: (history.state?.depth || 0) + 1 }, '', link.href);
  show({ id: link.dataset.next, nameFrom: { left, top, size: parseFloat(getComputedStyle(name).fontSize) } });
}

function close() {
  if (!view || leaving) return;
  const depth = history.state?.depth || 0;
  leave();
  if (depth) history.go(-depth);
  else { history.replaceState(null, '', '/'); history.scrollRestoration = 'auto'; }
}

async function leave() {
  if (!view || leaving) return;
  leaving = true;
  // Right after "Next" the previous study is still on its way out, so ask for this one by name.
  const { id } = view, plate = plateOf(id), box = $(`.scroller[data-study="${id}"]`), landing = box.querySelector('.landing');
  if (opener?.id !== id) landOn(plate, linkFor(id));
  if (!calm) {
    const now = rect(landing), there = rect(plate), down = narrow.matches ? { y: innerHeight } : { y: 70, opacity: 0 };
    const moves = [animate($('.scrim'), { opacity: 0 }, LEAVE), animate($('.reader-bar'), { opacity: 0 }, { duration: .14 }), animate($('.sheet-back'), down, LEAVE)];
    if (onScreen(now) && onScreen(there)) {
      hide(plate);
      const m = new DOMMatrix(getComputedStyle(landing).transform);
      landing.style.transformOrigin = '0 0';
      const rest = box.querySelectorAll('.opener>:not(.opener-plate),.plate-note,.intake-run,.intake-stages,.columns,.onward');
      moves.push(animate(rest, { opacity: 0 }, { duration: .13 }));
      moves.push(animate(landing, { x: there.left - now.left + m.e, y: there.top - now.top + m.f, scale: there.width / now.width * m.a }, { ...FLIGHT, duration: .5 }));
    } else {
      hide(null);
      moves.push(animate(box, down, LEAVE));
    }
    // Closing never depends on an animation reporting back.
    await Promise.race([Promise.all(moves), new Promise(done => setTimeout(done, 900))]);
  }
  finish();
}

function finish() {
  const link = linkFor(view.id);
  view = null;
  hide(null);
  if (dialog.open) dialog.close();
  root.render(null);
  page.classList.remove('reading');
  document.title = homeTitle;
  link?.focus({ preventScroll: true });
  leaving = false;
  if (moved) follow();
}

/* Back and Forward. While a study is closing they are remembered and followed afterwards. */
function follow() {
  const { reader } = history.state || {};
  moved = leaving && !!reader;
  if (leaving) return;
  if (!reader) { history.scrollRestoration = 'auto'; leave(); }
  else if (view) { if (view.id !== reader) show({ id: reader }); }
  else if (studies[reader]) { opener = null; show({ id: reader, fly: true }); }
}
addEventListener('popstate', follow);
