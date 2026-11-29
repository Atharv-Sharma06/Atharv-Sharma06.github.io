/* ─────────────────────────────────────────────────────────────
   Atharv Sharma — project desktop.
   Content lives in projects.js; this file draws the desktop and runs it.
   ───────────────────────────────────────────────────────────── */
import { site, projects } from './projects.js';
import { mathscanDemo, vexSchematic } from './widgets.js';

const $ = (s, r = document) => r.querySelector(s);
const html = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const OPEN_MS = 220;   // the window grows out of its file
const CLOSE_MS = 180;  // and shrinks back into it
const PRESS_MS = 110;  // the blue filename shows at least this long before the window opens
const byId = Object.fromEntries(projects.map(p => [p.id, p]));

const ICONS = {
  home: '<path d="M4 11.2 12 4l8 7.2" /><path d="M6.5 9.5V20h4.2v-5.2h2.6V20h4.2V9.5" />',
  about: '<path d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M14.5 3.5V8H19" /><path d="M9 12h7M9 15.5h7M9 19h4" />',
  github: '<path class="fill" d="M12 2.5a9.6 9.6 0 0 0-3 18.7c.5.1.7-.2.7-.5v-1.8c-2.7.6-3.2-1.2-3.2-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.1-.2-4.4-1.1-4.4-4.8 0-1.1.4-1.9 1-2.6-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.6 1a9 9 0 0 1 4.8 0c1.8-1.3 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.6 0 3.7-2.3 4.6-4.4 4.8.3.3.6.9.6 1.8v2.7c0 .3.2.6.7.5A9.6 9.6 0 0 0 12 2.5Z" />',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 10.5V17M8 7.4v.1M11.5 17v-6.5M11.5 13.5c0-2 1.2-3.1 2.7-3.1s2.3 1 2.3 3V17" />',
  close: '<path d="M6 6l12 12M18 6 6 18" />',
  ext: '<path d="M8 16 16 8M9.5 8H16v6.5" />',
};
const icon = (name, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ── The files ─────────────────────────────────────────────── */
const filesEl = $('#files');
filesEl.innerHTML = projects.map(p => `
  <li class="file-slot" style="--x:${p.position?.x ?? 50};--y:${p.position?.y ?? 50}">
    <button type="button" class="file" id="file-${esc(p.id)}" data-id="${esc(p.id)}" aria-haspopup="dialog" aria-controls="win">
      <span class="thumb thumb-${esc(p.thumb.shape || 'sheet')}"><img src="${esc(p.thumb.src)}" alt="" draggable="false" decoding="async"></span>
      <span class="label"><span class="name">${esc(p.name)}</span>${p.ext ? `<span class="ext" aria-hidden="true">.${esc(p.ext)}</span>` : ''}</span>
    </button>
  </li>`).join('');
const fileBtn = id => document.getElementById(`file-${id}`);
const fileBtns = () => [...filesEl.querySelectorAll('.file')];

/* ── The dock ──────────────────────────────────────────────── */
const dockEl = $('#dock');
dockEl.innerHTML = site.dock.map((d, i) => {
  const sep = i > 0 && d.href && !site.dock[i - 1].href ? '<li class="dock-sep" aria-hidden="true"></li>' : '';
  const tip = `<span class="tip" aria-hidden="true">${esc(d.label)}</span>`;
  if (d.href) {
    return `${sep}<li><a class="dock-btn" href="${esc(d.href)}" target="_blank" rel="noopener" aria-label="${esc(d.label)} (opens in a new tab)">${icon(d.icon)}${tip}</a></li>`;
  }
  const data = d.open ? `data-open="${esc(d.open)}"` : `data-action="${esc(d.action)}"`;
  return `${sep}<li><button type="button" class="dock-btn" ${data} aria-label="${esc(d.label)}">${icon(d.icon)}${tip}</button></li>`;
}).join('');

/* ── The window ────────────────────────────────────────────── */
const layer = $('#win-layer');
const win = $('#win');
const winFile = $('#win-file');
const winTitle = $('#win-title');
const winBody = $('#win-body');
const winContent = $('#win-content');
const closeBtn = $('#win-close');
let openId = null;      // the project whose window is showing (or opening)
let returnTo = null;    // where keyboard focus goes back to when it closes
let anim = null;        // the running open/close animation
let pressTimer = 0;

function visualFor(p) {
  const v = p.visual || {};
  if (v.type === 'mathscan-demo') return mathscanDemo();
  if (v.type === 'vex-schematic') return vexSchematic();
  const fig = document.createElement('figure');
  if (v.type === 'note') {
    fig.className = 'vis note';
    fig.innerHTML = `<div class="paper">${(p.note || []).map(t => `<p>${esc(t)}</p>`).join('')}<p class="sig">Atharv</p></div>
      <figcaption class="note-contact">
        ${site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : ''}
        ${site.dock.filter(d => d.href).map(d => `<a href="${esc(d.href)}" target="_blank" rel="noopener">${esc(d.label)}</a>`).join('')}
      </figcaption>
      ${site.wallpaper?.credit ? `<p class="credit"><a href="${esc(site.wallpaper.credit.href)}" target="_blank" rel="noopener">${esc(site.wallpaper.credit.text)}</a></p>` : ''}`;
    return fig;
  }
  if (v.type === 'image') {
    fig.className = `vis image${v.frame ? ' framed' : ''}`;
    const img = `<img src="${esc(v.src)}" alt="${esc(v.alt || '')}" width="${v.width || ''}" height="${v.height || ''}" decoding="async">`;
    fig.innerHTML = (v.frame
      ? `<div class="browser"><div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>${esc(v.frame.url || '')}</span></div>${img}</div>`
      : img) + (v.caption ? `<figcaption class="vis-caption">${esc(v.caption)}</figcaption>` : '');
    return fig;
  }
  return fig;
}

function fill(p) {
  winFile.textContent = `${p.name}${p.ext ? `.${p.ext}` : ''}`;
  winTitle.textContent = p.title;
  closeBtn.setAttribute('aria-label', `Close ${p.title}`);
  const parts = [];
  if (p.description) parts.push(`<p class="win-desc">${esc(p.description)}</p>`);
  if (p.facts?.length) parts.push(`<ul class="win-facts" aria-label="Project facts">${p.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`);
  winContent.innerHTML = parts.join('');
  winContent.append(visualFor(p));
  if (p.links?.length) {
    const links = document.createElement('p');
    links.className = 'win-links';
    links.innerHTML = p.links.map(l =>
      `<a class="btn btn-dark" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ${icon('ext')}<span class="sr"> (opens in a new tab)</span></a>`).join('');
    winContent.append(links);
  }
  winBody.scrollTop = 0;
  win.dataset.project = p.id;
}

function emptyWindow() {
  winContent.querySelectorAll('.vis').forEach(v => v.stop?.());
  winContent.innerHTML = '';
  delete win.dataset.project;
}

// The transform that puts the window over a file's thumbnail.
function towards(id) {
  const thumb = fileBtn(id)?.querySelector('.thumb');
  const to = win.getBoundingClientRect();
  if (!thumb || !to.width) return 'scale(0.9)';
  const r = thumb.getBoundingClientRect();
  const s = Math.max(0.06, Math.min(r.width / to.width, r.height / to.height) * 1.15);
  const dx = r.left + r.width / 2 - (to.left + to.width / 2);
  const dy = r.top + r.height / 2 - (to.top + to.height / 2);
  return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${s.toFixed(3)})`;
}

function stopAnim() {
  if (anim) { anim.onfinish = null; anim.cancel(); anim = null; }
}

function select(btn, on) {
  btn?.classList.toggle('selected', on);
}

function openProject(id, { from = null } = {}) {
  const p = byId[id];
  if (!p) return;
  if (openId === id && !layer.hidden) { winTitle.focus({ preventScroll: true }); return; }
  const wasOpen = openId && !layer.hidden;
  if (wasOpen) finishClose({ restoreFocus: false });
  stopAnim();
  fill(p);
  openId = id;
  returnTo = from || fileBtn(id);
  layer.hidden = false;
  html.classList.add('win-open');
  const btn = fileBtn(id);
  select(btn, true);
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
  winTitle.focus({ preventScroll: true });

  const done = () => { anim = null; select(btn, false); btn?.classList.add('open'); };
  if (reduced()) {
    anim = win.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'linear' });
  } else {
    anim = win.animate([
      { transform: towards(id), opacity: 0 },
      { opacity: 1, offset: 0.4 },
      { transform: 'none', opacity: 1 },
    ], { duration: OPEN_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }
  anim.onfinish = done;
}

// Tear the window down at once (used when another window takes its place, or at the end of a close).
function finishClose({ restoreFocus = true } = {}) {
  stopAnim();
  delete win.dataset.closing;
  const id = openId;
  const btn = id && fileBtn(id);
  openId = null;
  layer.hidden = true;
  html.classList.remove('win-open');
  emptyWindow();
  fileBtns().forEach(b => b.classList.remove('selected', 'open'));
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (restoreFocus) (returnTo && document.contains(returnTo) ? returnTo : btn)?.focus({ preventScroll: true });
  returnTo = null;
  if (btn && !reduced()) {
    btn.classList.remove('landed');
    void btn.offsetWidth;
    btn.classList.add('landed');
  }
}

function closeProject() {
  if (!openId || layer.hidden) return;
  if (anim && win.dataset.closing) return;
  stopAnim();
  win.dataset.closing = '1';
  const keyframes = reduced()
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: towards(openId), opacity: 0 }];
  anim = win.animate(keyframes, { duration: reduced() ? 100 : CLOSE_MS, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
  anim.onfinish = () => { delete win.dataset.closing; finishClose(); };
}

/* ── Pointer and keyboard on the files ─────────────────────── */
let pressedAt = 0;
let pressed = null;
let activating = false;

function press(btn) {
  fileBtns().forEach(b => { if (b !== btn) b.classList.remove('selected'); });
  select(btn, true);
  pressed = btn;
  pressedAt = performance.now();
}
function release() {
  if (activating) return;
  if (pressed && pressed.dataset.id !== openId) select(pressed, false);
  pressed = null;
}
function activate(btn, from = btn) {
  if (!btn) return;
  if (pressed !== btn) press(btn);
  clearTimeout(pressTimer);
  activating = true;
  const wait = Math.max(0, PRESS_MS - (performance.now() - pressedAt));
  pressTimer = setTimeout(() => {
    activating = false;
    pressed = null;
    openProject(btn.dataset.id, { from });
  }, wait);
}

filesEl.addEventListener('pointerdown', e => {
  const btn = e.target.closest('.file');
  if (btn && e.button === 0) press(btn);
});
filesEl.addEventListener('pointercancel', release);
// A press that is dragged off and let go somewhere else opens nothing, so the highlight goes.
document.addEventListener('pointerup', () => setTimeout(release, 0));
filesEl.addEventListener('click', e => {
  const btn = e.target.closest('.file');
  if (btn) activate(btn);
});
// Arrow keys move between files, like icons on a desktop.
filesEl.addEventListener('keydown', e => {
  const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  if (!(e.key in keys)) return;
  const list = fileBtns();
  const i = list.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  list[(i + keys[e.key] + list.length) % list.length].focus();
});

/* ── Around the window ─────────────────────────────────────── */
closeBtn.addEventListener('click', closeProject);

// The wallpaper stays visible behind the window. Clicking it closes the window;
// clicking another file there opens that one instead (one window at a time).
const scrim = $('#win-scrim');
const fileAt = (x, y) => fileBtns().find(b => {
  const r = b.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
});
scrim.addEventListener('pointerdown', e => {
  const btn = fileAt(e.clientX, e.clientY);
  if (btn && btn.dataset.id !== openId) press(btn);
});
scrim.addEventListener('click', e => {
  const btn = fileAt(e.clientX, e.clientY);
  if (btn && btn.dataset.id !== openId) activate(btn);
  else { release(); closeProject(); }
});

document.addEventListener('keydown', e => {
  if (!openId || layer.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); closeProject(); return; }
  if (e.key !== 'Tab') return;
  // keep keyboard focus inside the window while it is open
  const focusables = [...win.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(n => n.getClientRects().length);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  else if (!win.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
});

dockEl.addEventListener('click', e => {
  const b = e.target.closest('button.dock-btn');
  if (!b) return;
  if (b.dataset.open) {
    if (openId === b.dataset.open) { winTitle.focus({ preventScroll: true }); return; }
    const target = fileBtn(b.dataset.open);
    activate(target, b);
  } else if (b.dataset.action === 'home') {
    if (openId) closeProject();
    else window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  }
});

/* ── Links to a project (…/#vex) open its window ───────────── */
function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (byId[id]) { if (openId !== id) openProject(id); }
  else if (openId) closeProject();
}
window.addEventListener('hashchange', fromHash);
if (byId[decodeURIComponent(location.hash.slice(1))]) requestAnimationFrame(fromHash);

html.classList.add('ready');
