/* Light or dark, for the page and for what the browser draws around it. */
export function setTheme(changed = () => {}) {
  const root = document.documentElement, button = document.querySelector('#theme');
  const system = matchMedia('(prefers-color-scheme: dark)'), contrast = matchMedia('(forced-colors: active)');
  let chosen = null; // for browsers that aren't allowed to keep it
  // A contrast theme is light or dark by itself, and the drawings have to match it. A choice made here waits until it is off.
  const saved = () => { if (contrast.matches) return null; try { return localStorage.getItem('portfolio-theme'); } catch { return chosen; } };
  const show = dark => {
    // Everything changes in one frame. A fade between the two would pass through text the colour of its ground.
    root.classList.add('switching');
    root.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed', String(dark));
    for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = dark ? '#0f1516' : '#eceeea';
    changed(dark);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('switching')));
  };
  button.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    chosen = dark ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-theme', chosen); } catch { /* storage is blocked */ }
    show(dark);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) button.querySelector(dark ? '.sun' : '.moon').animate([{ transform: 'rotate(-75deg) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.75,.2,1)' });
  });
  const follow = () => { const now = saved() || (system.matches ? 'dark' : 'light'); if (now !== root.dataset.theme) show(now === 'dark'); };
  system.addEventListener('change', follow);
  contrast.addEventListener('change', follow);
  // Back can bring this page out of memory as it was, before the theme was changed on another one.
  addEventListener('pageshow', e => { if (e.persisted) follow(); });
  show(root.dataset.theme === 'dark');
}
