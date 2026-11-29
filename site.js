/* ─────────────────────────────────────────────────────────────
   Shared by every desktop page: the dock and the contact email.
   Each page's own file (projects.js, work.js) adds its wallpaper credit
   and its files.

   Dock items, left to right:
     page   a desktop page: links there, or on that page closes any window
     open   a window by id (on `page` if it is not on this one)
     href   an outside link (opens in a new tab)
   ───────────────────────────────────────────────────────────── */

export const shared = {
  dock: [
    { label: 'Home', icon: 'home', page: 'index.html' },
    { label: 'Work & Research', icon: 'work', page: 'work.html' },
    { label: 'About', icon: 'about', open: 'about', page: 'index.html' },
    { label: 'GitHub', icon: 'github', href: 'https://github.com/Atharv-Sharma06' },
    { label: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/in/atharv-sharma-150232408' },
  ],
  email: 'atharv.eck@gmail.com',
};
