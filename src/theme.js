/* Light or dark, for the page and for what the browser draws around it. */
export function setTheme(changed = () => {}) {
  const root = document.documentElement, button = document.querySelector('#theme');
  const saved = () => { try { return localStorage.getItem('portfolio-theme'); } catch { return null; } };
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
    try { localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light'); } catch { /* storage is blocked */ }
    show(dark);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { if (!saved()) show(e.matches); });
  // Back can bring this page out of memory as it was, before the theme was changed on another one.
  addEventListener('pageshow', e => { if (e.persisted && saved() && saved() !== root.dataset.theme) show(saved() === 'dark'); });
  show(root.dataset.theme === 'dark');
}
