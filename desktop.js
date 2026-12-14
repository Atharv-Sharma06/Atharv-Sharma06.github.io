/* ─────────────────────────────────────────────────────────────
   Atharv Sharma — the desktop engine.
   Each page passes in its content (projects.js, work.js) with boot(site, files);
   this file draws the desktop and runs it.
   ───────────────────────────────────────────────────────────── */
import { mathscanDemo, vexSchematic, marketDemo } from './widgets.js';

const $ = (s, r = document) => r.querySelector(s);
const html = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const OPEN_MS = 360;   // the window grows out of its file
const CLOSE_MS = 180;  // and shrinks back into it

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
  const byId = Object.assign(Object.create(null), Object.fromEntries(files.filter(f => !f.href).map(f => [f.id, f])));

  /* ── The files ───────────────────────────────────────────── */
  const fileBtn = id => document.getElementById(`file-${id}`);
  const fileBtns = () => [...document.querySelectorAll("[data-id]")];

  /* ── The window ──────────────────────────────────────────── */
  const layer = $('#win-layer');
  const win = $('#win');
  const winFile = $('#win-file');
  const winTitle = $('#win-title');
  const winBody = $('#win-body');
  const winContent = $('#win-content');
  const closeBtn = $('#win-close');
  const desk = $('main');
  const skip = $('.skip');
  let openId = null;      // the file whose window is showing (or opening)
  let returnTo = null;    // where keyboard focus goes back to when it closes
  let anim = null;        // the running open/close animation
  let ownEntry = false;   // the open window has its own history entry, so Back closes it
  let expectPop = false;  // a history.back() we started ourselves is on its way

  function visualFor(p) {
    const v = p.visual;
    if (!v) return null;
    if (v.type === 'market') return marketDemo();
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
    const demos=['mathscan','vex','quantifyai'];
    const index=demos.indexOf(p.id);
    if(index!==-1){
      winFile.textContent='Project 0'+(index+1)+' / 03';
      const next=byId[demos[(index+1)%demos.length]];
      const button=document.createElement('button');
      button.className='next-demo';
      button.innerHTML='<span>Next project</span>'+esc(next.name)+' →';
      button.onclick=()=>openProject(next.id,{from:returnTo});
      winContent.append(button);
    }
    win.dataset.project = p.id;
  }

  function emptyWindow() {
    winContent.querySelectorAll('.vis').forEach(v => v.stop?.());
    winContent.innerHTML = '';
    delete win.dataset.project;
  }

  // While a window is open, the desktop behind it is out of reach for keyboards and screen readers.
  function setBackground(off) {
    if (!('inert' in HTMLElement.prototype)) return;
    desk.inert = off;
    skip.inert = off;
  }

  // The transform that puts the window over a file's thumbnail. Measure with no animation running.
  function towards(id) {
    const thumb = fileBtn(id)?.closest(".panel")?.querySelector(".illustration");
    const to = win.getBoundingClientRect();
    if (!thumb || !to.width) return 'scale(0.9)';
    const r = thumb.getBoundingClientRect();
    const s = Math.max(.64, Math.min(.9, r.width / to.width));
    const dx = r.left + r.width / 2 - (to.left + to.width / 2);
    const dy = r.top + r.height / 2 - (to.top + to.height / 2);
    return `translate(${(dx*.42).toFixed(1)}px, ${(dy*.42).toFixed(1)}px) scale(${s.toFixed(3)})`;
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

  for (const button of fileBtns()) button.onclick = () => openProject(button.dataset.id, {from:button});
  $("#win-scrim").onclick = () => closeProject();
  closeBtn.onclick = () => closeProject();

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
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


  const settle = () => {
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

  html.classList.add('ready');
}
