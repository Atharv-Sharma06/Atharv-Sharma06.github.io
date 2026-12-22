/* Case-study pages: the theme, the menu, the demos, and the list of parts that follows along. */
import { mount } from './demos.js';
import { setMenu } from './menu.js';
import { spy } from './spy.js';
import { setTheme } from './theme.js';

// The reader turns it off for the addresses it opens: what the browser has kept for them is the homepage's place, not this page's.
addEventListener('load', () => setTimeout(() => { history.scrollRestoration = 'auto'; }), { once: true });
setTheme();
setMenu();

for (const box of document.querySelectorAll('[data-demo]')) mount(box, box.dataset.demo);

const links = [...document.querySelectorAll('.rail a')];
spy([...document.querySelectorAll('.part')], null, id => {
  for (const a of links) a.hash === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
});

const root = document.documentElement;
if (!CSS.supports('animation-timeline: scroll()')) addEventListener('scroll', () => {
  root.style.setProperty('--read', (scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4));
}, { passive: true });

root.ready = true; // checked by the script in the page's head
