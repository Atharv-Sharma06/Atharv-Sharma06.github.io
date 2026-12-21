/* Case-study pages: the theme, the demos, and the list of parts that follows along. */
import { mount } from './demos.js';
import { spy } from './spy.js';

const root = document.documentElement, button = document.querySelector('#theme');
const saved = () => { try { return localStorage.getItem('portfolio-theme'); } catch { return null; } };
const show = dark => {
  root.dataset.theme = dark ? 'dark' : 'light';
  button.setAttribute('aria-pressed', String(dark));
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = dark ? '#0f1516' : '#eceeea';
};
button.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  try { localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light'); } catch { /* storage is blocked */ }
  show(dark);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { if (!saved()) show(e.matches); });
show(root.dataset.theme === 'dark');

/* If this address was first reached inside the homepage, going back only changes
   the address. Load what it points at. */
const here = location.pathname;
addEventListener('popstate', () => { if (location.pathname !== here) location.reload(); });

for (const box of document.querySelectorAll('[data-demo]')) mount(box, box.dataset.demo);

const links = [...document.querySelectorAll('.rail a')];
spy([...document.querySelectorAll('.part')], null, id => {
  for (const a of links) a.hash === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
});

if (!CSS.supports('animation-timeline: scroll()')) addEventListener('scroll', () => {
  root.style.setProperty('--read', (scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4));
}, { passive: true });
