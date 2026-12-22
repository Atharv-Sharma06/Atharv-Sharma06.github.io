/* The full-screen menu that stands in for the chapter links on small screens. */
export function setMenu() {
  const menu = document.querySelector('#menu'), button = document.querySelector('#menu-open'), page = document.documentElement;
  button.addEventListener('click', () => { menu.showModal(); page.style.overflow = 'hidden'; });
  document.querySelector('#menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => { page.style.overflow = ''; });
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });
  addEventListener('resize', () => { if (menu.open && getComputedStyle(button).display === 'none') menu.close(); }); // the links fit again
}
