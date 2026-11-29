/* ─────────────────────────────────────────────────────────────
   Atharv Sharma — the desktop engine.
   Each page passes in its content (projects.js, work.js) with boot(site, files);
   this file draws the desktop and runs it.
   ───────────────────────────────────────────────────────────── */
import { mathscanDemo, vexSchematic } from './widgets.js';

const $ = (s, r = document) => r.querySelector(s);
const html = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const OPEN_MS = 220;   // the window grows out of its file
const CLOSE_MS = 180;  // and shrinks back into it
const PRESS_MS = 110;  // the blue filename shows at least this long before the window opens

const ICONS = {
  home: '<path d="M4 11.2 12 4l8 7.2" /><path d="M6.5 9.5V20h4.2v-5.2h2.6V20h4.2V9.5" />',
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V5.8c0-.7.6-1.3 1.3-1.3h3.4c.7 0 1.3.6 1.3 1.3v1.7M3.5 12.5h17M11 12.5v1.6h2v-1.6" />',
  about: '<path d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M14.5 3.5V8H19" /><path d="M9 12h7M9 15.5h7M9 19h4" />',
  github: '<path class="fill" d="M12 2.5a9.6 9.6 0 0 0-3 18.7c.5.1.7-.2.7-.5v-1.8c-2.7.6-3.2-1.2-3.2-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.1-.2-4.4-1.1-4.4-4.8 0-1.1.4-1.9 1-2.6-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.6 1a9 9 0 0 1 4.8 0c1.8-1.3 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.6 0 3.7-2.3 4.6-4.4 4.8.3.3.6.9.6 1.8v2.7c0 .3.2.6.7.5A9.6 9.6 0 0 0 12 2.5Z" />',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 10.5V17M8 7.4v.1M11.5 17v-6.5M11.5 13.5c0-2 1.2-3.1 2.7-3.1s2.3 1 2.3 3V17" />',
  close: '<path d="M6 6l12 12M18 6 6 18" />',
  ext: '<path d="M8 16 16 8M9.5 8H16v6.5" />',
  down: '<path d="M12 4.5v11M7 11l5 5 5-5M5 19.5h14" />',
};
const icon = (name, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newTab = '<span class="sr"> (opens in a new tab)</span>';

export function boot(site, files) {
  const page = document.body.dataset.page || 'index.html';
  const byId = Object.assign(Object.create(null), Object.fromEntries(files.filter(f => !f.href).map(f => [f.id, f])));

  /* ── The files ───────────────────────────────────────────── */
  // A file with `href` is a folder that leads to another page; every other file opens a window.
  const filesEl = $('#files');
  filesEl.innerHTML = files.map(f => {
    const inner = `
      <span class="thumb thumb-${esc(f.thumb.shape || 'sheet')}"><img src="${esc(f.thumb.src)}" alt="" draggable="false" decoding="async"></span>
      <span class="label"><span class="name">${esc(f.name)}</span>${f.ext ? `<span class="ext" aria-hidden="true">.${esc(f.ext)}</span>` : ''}</span>`;
    const el = f.href
      ? `<a class="file folder" id="file-${esc(f.id)}" data-id="${esc(f.id)}" href="${esc(f.href)}" draggable="false">${inner}</a>`
      : `<button type="button" class="file" id="file-${esc(f.id)}" data-id="${esc(f.id)}" aria-haspopup="dialog" aria-controls="win">${inner}</button>`;
    return `<li class="file-slot" style="--x:${f.position?.x ?? 50};--y:${f.position?.y ?? 50}">${el}</li>`;
  }).join('');
  const fileBtn = id => document.getElementById(`file-${id}`);
  const fileBtns = () => [...filesEl.querySelectorAll('.file')];

  /* ── The dock ────────────────────────────────────────────── */
  // `page` items go to a page (or, on that page, back to its bare desktop); `open` opens a window,
  // here or on its page; `href` is an outside link.
  const dockEl = $('#dock');
  dockEl.innerHTML = site.dock.map((d, i) => {
    const sep = i > 0 && d.href && !site.dock[i - 1].href ? '<li class="dock-sep" aria-hidden="true"></li>' : '';
    const tip = `<span class="tip" aria-hidden="true">${esc(d.label)}</span>`;
    if (d.href) {
      return `${sep}<li><a class="dock-btn" href="${esc(d.href)}" target="_blank" rel="noopener" aria-label="${esc(d.label)} (opens in a new tab)">${icon(d.icon)}${tip}</a></li>`;
    }
    if (d.open && byId[d.open]) {
      return `${sep}<li><button type="button" class="dock-btn" data-open="${esc(d.open)}" aria-label="${esc(d.label)}">${icon(d.icon)}${tip}</button></li>`;
    }
    if (d.open) {
      return `${sep}<li><a class="dock-btn" href="${esc(d.page)}#${esc(d.open)}" aria-label="${esc(d.label)}">${icon(d.icon)}${tip}</a></li>`;
    }
    if (d.page === page) {
      return `${sep}<li><button type="button" class="dock-btn here" data-action="home" aria-label="${esc(d.label)} (this page)" aria-current="page">${icon(d.icon)}${tip}</button></li>`;
    }
    return `${sep}<li><a class="dock-btn" href="${esc(d.page)}" aria-label="${esc(d.label)}">${icon(d.icon)}${tip}</a></li>`;
  }).join('');

  /* ── The photo credit, small in a corner ─────────────────── */
  if (site.wallpaper?.credit) {
    const credit = document.createElement('p');
    credit.className = 'photo-credit';
    credit.innerHTML = `<a href="${esc(site.wallpaper.credit.href)}" target="_blank" rel="noopener">${esc(site.wallpaper.credit.text)}${newTab}</a>`;
    $('.desk').append(credit);
  }

  /* ── The window ──────────────────────────────────────────── */
  const layer = $('#win-layer');
  const win = $('#win');
  const winFile = $('#win-file');
  const winTitle = $('#win-title');
  const winBody = $('#win-body');
  const winContent = $('#win-content');
  const closeBtn = $('#win-close');
  const desk = $('.desk');
  const skip = $('.skip');
  let openId = null;      // the file whose window is showing (or opening)
  let returnTo = null;    // where keyboard focus goes back to when it closes
  let anim = null;        // the running open/close animation
  let ownEntry = false;   // the open window has its own history entry, so Back closes it
  let expectPop = false;  // a history.back() we started ourselves is on its way

  function visualFor(p) {
    const v = p.visual;
    if (!v) return null;
    if (v.type === 'mathscan-demo') return mathscanDemo();
    if (v.type === 'vex-schematic') return vexSchematic();
    const fig = document.createElement('figure');
    if (v.type === 'note') {
      fig.className = 'vis note';
      fig.setAttribute('aria-label', `A note from ${p.title.replace(/^About\s+/, '')}`);
      fig.innerHTML = `<div class="paper">${(p.note || []).map(t => `<p>${esc(t)}</p>`).join('')}<p class="sig" aria-hidden="true">Atharv</p></div>`;
      const contact = document.createElement('div');
      contact.className = 'note-after';
      contact.innerHTML = `
        <p class="note-contact">
          ${site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : ''}
          ${site.dock.filter(d => d.href).map(d => `<a href="${esc(d.href)}" target="_blank" rel="noopener">${esc(d.label)}${newTab}</a>`).join('')}
        </p>`;
      const wrap = document.createElement('div');
      wrap.className = 'vis';
      wrap.append(fig, contact);
      return wrap;
    }
    if (v.type === 'image') {
      fig.className = `vis image${v.frame ? ' framed' : ''}`;
      const img = `<img src="${esc(v.src)}" alt="${esc(v.alt || '')}" width="${v.width || ''}" height="${v.height || ''}" decoding="async">`;
      fig.innerHTML = (v.frame
        ? `<div class="browser"><div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>${esc(v.frame.url || '')}</span></div>${img}</div>`
        : img) + (v.caption ? `<figcaption class="vis-caption">${esc(v.caption)}</figcaption>` : '');
      return fig;
    }
    if (v.type === 'timeline') {
      // roles, newest first
      fig.className = 'vis timeline';
      fig.setAttribute('aria-label', v.label || 'Timeline');
      fig.innerHTML = `<ol>${(v.items || []).map(it => `
        <li${it.now ? ' class="now"' : ''}>
          <p class="tl-when">${esc(it.when)}</p>
          <div class="tl-body">
            <p class="tl-role">${esc(it.role)}${it.org ? `<span class="sr">,</span> <span class="tl-org">${esc(it.org)}</span>` : ''}</p>
            ${it.text ? `<p class="tl-text">${esc(it.text)}</p>` : ''}
          </div>
        </li>`).join('')}</ol>`;
      return fig;
    }
    if (v.type === 'flow') {
      // a method as numbered steps, then the headline results
      fig.className = 'vis flow';
      fig.setAttribute('aria-label', [v.title || 'Method', v.results?.length ? (v.resultsTitle || 'Results') : ''].filter(Boolean).join(' and '));
      fig.innerHTML = `
        <h3 class="vis-kicker">${esc(v.title || 'Method')}</h3>
        <ol class="flow-steps">${(v.steps || []).map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
        ${v.results?.length ? `<h3 class="vis-kicker">${esc(v.resultsTitle || 'Results')}</h3>
        <ul class="flow-results">${v.results.map(r => `<li><b>${esc(r.value)}</b><span>${esc(r.label)}</span></li>`).join('')}</ul>` : ''}
        ${v.caption ? `<figcaption class="vis-caption">${esc(v.caption)}</figcaption>` : ''}`;
      return fig;
    }
    if (v.type === 'document') {
      // page images of a PDF, with the PDF itself one click away
      fig.className = 'vis document';
      fig.innerHTML = `
        <div class="doc-pages">${(v.pages || []).map((src, i) => `
          <a class="doc-page" href="${esc(v.pdf)}" target="_blank" rel="noopener">
            <img src="${esc(src)}" alt="${esc(v.alt ? `${v.alt}${v.pages.length > 1 ? `, page ${i + 1}` : ''}` : '')}" width="${v.width || ''}" height="${v.height || ''}" decoding="async">
            <span class="sr">Open the PDF${newTab}</span>
          </a>`).join('')}</div>
        ${v.caption ? `<figcaption class="vis-caption">${esc(v.caption)}</figcaption>` : ''}`;
      return fig;
    }
    return null;
  }

  function fill(p) {
    winFile.textContent = `${p.name}${p.ext ? `.${p.ext}` : ''}`;
    winTitle.textContent = p.title;
    closeBtn.setAttribute('aria-label', `Close ${p.title}`);
    const parts = [];
    if (p.subtitle) parts.push(`<p class="win-sub">${esc(p.subtitle)}</p>`);
    if (p.description) parts.push(`<p class="win-desc">${esc(p.description)}</p>`);
    if (p.facts?.length) parts.push(`<ul class="win-facts" aria-label="Facts">${p.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`);
    winContent.innerHTML = parts.join('');
    const vis = visualFor(p);
    if (vis) winContent.append(vis);
    if (p.links?.length) {
      const links = document.createElement('p');
      links.className = 'win-links';
      links.innerHTML = p.links.map((l, i) => {
        const cls = i === 0 ? 'btn btn-dark' : 'btn btn-light';
        if (l.download) return `<a class="${cls}" href="${esc(l.href)}" download>${esc(l.label)} ${icon('down')}</a>`;
        return `<a class="${cls}" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ${icon('ext')}${newTab}</a>`;
      }).join('');
      winContent.append(links);
    }
    win.dataset.project = p.id;
  }

  function emptyWindow() {
    winContent.querySelectorAll('.vis').forEach(v => v.stop?.());
    winContent.innerHTML = '';
    delete win.dataset.project;
  }

  // While a window is open, the desktop behind it is out of reach for keyboards and screen readers.
  // (Pointer clicks on the files still work: the scrim over them finds the file under the pointer.)
  function setBackground(off) {
    if (!('inert' in HTMLElement.prototype)) return;
    desk.inert = off;
    skip.inert = off;
  }

  // The transform that puts the window over a file's thumbnail. Measure with no animation running.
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

  function openProject(id, { from = null, push = true } = {}) {
    const p = byId[id];
    if (!p) return;
    cancelPending();
    if (openId === id && !layer.hidden && !win.dataset.closing) { winTitle.focus({ preventScroll: true }); return; }
    const swapping = !!openId && !layer.hidden;
    if (swapping) finishClose({ restoreFocus: false, keepHistory: true });
    stopAnim();
    fill(p);
    openId = id;
    returnTo = from || fileBtn(id);
    layer.hidden = false;
    winBody.scrollTop = 0; // only now: a hidden element ignores scrollTop and would keep the last window's offset
    html.classList.add('win-open');
    setBackground(true);
    const btn = fileBtn(id);
    select(btn, true);
    // A click adds a history entry, so Back closes the window; swapping windows replaces it.
    if (location.hash !== `#${id}`) {
      if (push && !swapping && !ownEntry) { history.pushState({ desk: id }, '', `#${id}`); ownEntry = true; }
      else history.replaceState(ownEntry ? { desk: id } : null, '', `#${id}`);
    }
    winTitle.focus({ preventScroll: true });

    const done = () => { anim = null; select(btn, false); };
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
  function finishClose({ restoreFocus = true, keepHistory = false } = {}) {
    stopAnim();
    delete win.dataset.closing;
    const id = openId;
    const btn = id && fileBtn(id);
    openId = null;
    layer.hidden = true;
    html.classList.remove('win-open');
    setBackground(false);
    emptyWindow();
    fileBtns().forEach(b => b.classList.remove('selected'));
    if (!keepHistory) {
      if (ownEntry) { ownEntry = false; expectPop = true; history.back(); }
      else if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }
    if (restoreFocus) (returnTo && document.contains(returnTo) ? returnTo : btn)?.focus({ preventScroll: true });
    returnTo = null;
    if (btn && !reduced()) {
      btn.classList.remove('landed');
      void btn.offsetWidth;
      btn.classList.add('landed');
    }
  }

  // `keepHistory`: the browser already left the window's entry (Back), so leave history alone.
  function closeProject({ keepHistory = false } = {}) {
    cancelPending();
    if (!openId || layer.hidden || win.dataset.closing) return;
    // start from wherever the window is now, even halfway through opening
    const now = getComputedStyle(win);
    const from = { transform: now.transform === 'none' ? 'none' : now.transform, opacity: now.opacity };
    stopAnim();
    win.dataset.closing = '1';
    const keyframes = reduced()
      ? [{ opacity: from.opacity }, { opacity: 0 }]
      : [from, { opacity: from.opacity, offset: 0.55 }, { transform: towards(openId), opacity: 0 }];
    anim = win.animate(keyframes, { duration: reduced() ? 100 : CLOSE_MS, easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'forwards' });
    anim.onfinish = () => finishClose({ keepHistory });
  }

  /* ── Pointer and keyboard on the files ───────────────────── */
  let pressedAt = 0;
  let pressed = null;
  let activating = false;
  let pressTimer = 0;
  let pendingId = null;   // a file whose window opens once its blue press has shown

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
  function cancelPending() {
    clearTimeout(pressTimer);
    activating = false;
    pendingId = null;
    release();
  }
  function activate(btn, from = btn) {
    if (!btn) return;
    if (pressed !== btn) press(btn);
    clearTimeout(pressTimer);
    activating = true;
    pendingId = btn.dataset.id;
    const wait = Math.max(0, PRESS_MS - (performance.now() - pressedAt));
    pressTimer = setTimeout(() => {
      activating = false;
      pressed = null;
      pendingId = null;
      // a folder goes to its page once the press has shown; a file opens its window
      if (btn.matches('a.file')) location.assign(btn.href);
      else openProject(btn.dataset.id, { from });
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
    if (!btn) return;
    // let ⌘/Ctrl/Shift/middle-click open a folder's page in a new tab or window, as links do
    if (btn.matches('a.file') && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) { release(); return; }
    e.preventDefault();
    activate(btn);
  });

  // Arrow keys move to the nearest file within 45° of that direction, like icons on a desktop.
  const centre = n => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  filesEl.addEventListener('keydown', e => {
    const dirs = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    const d = dirs[e.key];
    if (!d || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const cur = e.target.closest('.file');
    if (!cur) return;
    e.preventDefault();
    const c = centre(cur);
    let best = null;
    let bestScore = Infinity;
    for (const b of fileBtns()) {
      if (b === cur) continue;
      const p = centre(b);
      const along = (p.x - c.x) * d[0] + (p.y - c.y) * d[1];
      const across = Math.abs((p.x - c.x) * d[1]) + Math.abs((p.y - c.y) * d[0]);
      if (along <= 4 || across > along) continue;
      const score = along + across * 2;
      if (score < bestScore) { best = b; bestScore = score; }
    }
    best?.focus();
  });

  /* ── Around the window ───────────────────────────────────── */
  closeBtn.addEventListener('click', () => closeProject());

  // The wallpaper stays visible behind the window. Clicking it closes the window; clicking another
  // file there opens that one instead (one window at a time). A drag, or the second click of a
  // double-click on the file that just opened, does neither.
  const scrim = $('#win-scrim');
  const fileAt = (x, y) => fileBtns().find(b => {
    const r = b.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  let scrimDown = null;
  scrim.addEventListener('pointerdown', e => {
    const btn = fileAt(e.clientX, e.clientY);
    scrimDown = { x: e.clientX, y: e.clientY, btn };
    if (btn && (btn.dataset.id !== openId || win.dataset.closing)) press(btn);
  });
  scrim.addEventListener('click', e => {
    const down = scrimDown;
    scrimDown = null;
    const btn = fileAt(e.clientX, e.clientY);
    const moved = !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || down.btn !== btn;
    if (moved || e.detail > 1) { release(); return; }
    if (btn && !win.dataset.closing && (btn.dataset.id === openId || btn.dataset.id === pendingId)) { winTitle.focus({ preventScroll: true }); return; }
    if (btn?.matches('a.file') && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { release(); window.open(btn.href, '_blank', 'noopener'); return; }
    if (btn) activate(btn);
    else { release(); closeProject(); }
  });

  scrim.addEventListener('auxclick', e => {
    const btn = fileAt(e.clientX, e.clientY);
    if (e.button === 1 && btn?.matches('a.file')) { release(); window.open(btn.href, '_blank', 'noopener'); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (pendingId) cancelPending();
      if (openId && !layer.hidden) { e.preventDefault(); closeProject(); }
      return;
    }
    if (e.key !== 'Tab' || !openId || layer.hidden) return;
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
      if (openId === b.dataset.open && !win.dataset.closing) { winTitle.focus({ preventScroll: true }); return; }
      activate(fileBtn(b.dataset.open), b);
    } else if (b.dataset.action === 'home') {
      cancelPending();
      if (openId) closeProject();
      else window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    }
  });

  const settle = () => {
    cancelPending();
    fileBtns().forEach(b => b.classList.toggle('selected', !!openId && b.dataset.id === openId && !!anim && !win.dataset.closing));
  };
  addEventListener('pagehide', settle);
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    settle();
    if (openId && !layer.hidden) winTitle.focus({ preventScroll: true });
  });

  /* ── Links to a window (…/#vex) and Back/Forward ─────────── */
  // On load, a #link opens its window; closing it then just drops the hash. Later #link changes
  // (Forward, a typed or followed link) each have their own history entry, which closing steps back off.
  function fromHash(viaNavigation) {
    if (expectPop) { expectPop = false; if (!location.hash) return; }
    const id = decodeURIComponent(location.hash.slice(1));
    if (byId[id]) {
      if (openId !== id || win.dataset.closing) {
        openProject(id, { push: false });
        ownEntry = viaNavigation || history.state?.desk === id;
      }
    } else if (openId) {
      ownEntry = false;
      closeProject({ keepHistory: true }); // Back already took the window's entry away
    }
  }
  window.addEventListener('hashchange', () => fromHash(true));
  if (byId[decodeURIComponent(location.hash.slice(1))]) requestAnimationFrame(() => fromHash(false));

  ambient();
  html.classList.add('ready');
}

/* ── The cursor: a soft work-lamp light follows it, and the photo shifts a little under the files ──
   Mouse and trackpad only, and nothing at all with reduced motion. */
function ambient() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || reduced()) return;
  const lamp = document.createElement('div');
  lamp.className = 'lamp';
  lamp.setAttribute('aria-hidden', 'true');
  document.querySelector('.wallpaper')?.after(lamp);
  const root = document.documentElement.style;
  let tx = 0, ty = 0, x = 0, y = 0;               // parallax: target and current, -1…1
  let lx = innerWidth / 2, ly = innerHeight / 2;  // light position
  let gx = lx, gy = ly;
  let raf = 0, last = 0, first = true;
  const step = now => {
    const dt = Math.min(64, now - (last || now));
    last = now;
    const k = 1 - Math.exp(-dt / 110);            // smooth, frame-rate independent easing
    x += (tx - x) * k; y += (ty - y) * k;
    gx += (lx - gx) * k * 1.4; gy += (ly - gy) * k * 1.4;
    root.setProperty('--px', x.toFixed(4));
    root.setProperty('--py', y.toFixed(4));
    root.setProperty('--lx', `${gx.toFixed(1)}px`);
    root.setProperty('--ly', `${gy.toFixed(1)}px`);
    const settled = Math.abs(tx - x) < 0.0005 && Math.abs(ty - y) < 0.0005 && Math.abs(lx - gx) < 0.3 && Math.abs(ly - gy) < 0.3;
    raf = settled ? 0 : requestAnimationFrame(step);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = (e.clientX / innerWidth - 0.5) * 2;
    ty = (e.clientY / innerHeight - 0.5) * 2;
    lx = e.clientX; ly = e.clientY;
    if (!lamp.classList.contains('on')) {
      gx = lx; gy = ly;
      if (first) { x = tx; y = ty; first = false; } // no drift on arrival
    }
    lamp.classList.add('on');
    kick();
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => {
    tx = 0; ty = 0;
    lamp.classList.remove('on');
    kick();
  });
}
