/* ─────────────────────────────────────────────────────────────
   The desktop's files, their windows and the dock come from this file.
   (The signature, page title and the short no-JavaScript summary are
   written straight into index.html; update those by hand if they change.)

   Add a project: copy one of the objects in `projects`, give it a new
   `id`, a thumbnail and a position, and it appears as a new file.

   position   Where the file sits on a wide screen, in percent of the
              screen: x is the centre of the icon, y is its top edge.
              Phones ignore this and lay the files out in two columns,
              in the order they appear here.
   thumb      The icon image. `shape` sets its size: 'sheet' (tall page),
              'round', 'wide' (landscape window) or 'note' (square).
   visual     The large picture inside the window. Types:
              { type: 'image', src, alt, width, height, caption, frame? }
              (frame: { url } draws a browser window around the image)
              { type: 'note' }           the About note (uses `note`)
              { type: 'mathscan-demo' }  the "Check the work" sample
              { type: 'vex-schematic' }  the intake drawing with its pin-path toggle
   Wallpaper  Replace assets/wallpaper/desktop.jpg (landscape) and
              assets/wallpaper/phone.jpg (portrait) with files of the
              same names, and update the photo credit below. index.html
              also paints two tiny blurred copies of the old photo while
              the new one loads: replace the two data: URLs in its <style>
              with small copies of the new photo, or delete them.
   ───────────────────────────────────────────────────────────── */

export const site = {
  wallpaper: {
    credit: { text: 'Wallpaper photo by Farkas Mario on Unsplash', href: 'https://unsplash.com/photos/lh0yOHVn_ic' },
  },
  // Dock, left to right. `open` opens a project's window; `href` is a link.
  dock: [
    { label: 'Home', icon: 'home', action: 'home' },
    { label: 'About', icon: 'about', open: 'about' },
    { label: 'GitHub', icon: 'github', href: 'https://github.com/Atharv-Sharma06' },
    { label: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/in/atharv-sharma-150232408' },
  ],
  email: 'atharv.eck@gmail.com',
};

export const projects = [
  {
    id: 'mathscan',
    name: 'MathScan AI',
    ext: 'app',
    thumb: { src: 'assets/thumbs/mathscan.svg', shape: 'sheet' },
    position: { x: 9, y: 18 },
    title: 'MathScan AI',
    description:
      'I built an iOS app that reads a photographed math worksheet with OCR, then uses an LLM to give step-by-step feedback on the work. It earned second place at a science fair.',
    facts: ['iOS app', 'OCR + LLM', '2nd place, science fair'],
    visual: { type: 'mathscan-demo' },
  },
  {
    id: 'vex',
    name: 'VEX Robotics',
    ext: 'svg',
    thumb: { src: 'assets/thumbs/vex.svg', shape: 'round' },
    position: { x: 88, y: 9 },
    title: 'VEX Robotics',
    description:
      'I build competition robots in VEX Robotics. Here is how the intake works: two wide drums wrapped in rubber bands spin toward each other, grab a pin and draw it inward, then a guide plate steers it toward the scoring mechanism.',
    facts: ['Competition robot', 'Intake design', 'Rubber-band drums + guide plate'],
    visual: { type: 'vex-schematic' },
  },
  {
    id: 'quantifyai',
    name: 'QuantifyAI',
    ext: 'webloc',
    thumb: { src: 'assets/thumbs/quantifyai.webp', shape: 'wide' },
    position: { x: 12, y: 56 },
    title: 'QuantifyAI',
    description:
      'I built QuantifyAI solo: a free stock-research site for first-time investors. It pulls live quotes and price history from Yahoo Finance, scores risk with volatility, Sharpe ratio and max drawdown, and has GPT-4o mini explain it all in plain English. It won first place in the Education category at a Minorities in STEM hackathon.',
    facts: ['Solo build', '1st place, Education', 'Minorities in STEM hackathon', 'Next.js + GPT-4o mini'],
    visual: {
      type: 'image',
      src: 'assets/quantifyai/preview.webp',
      alt: 'The QuantifyAI home page: "Smart Investment Research", a ticker search box with time ranges, and the top five stocks by score.',
      width: 1440,
      height: 774,
      frame: { url: 'quantifyai-by-as.netlify.app' },
      caption: 'The live site, captured November 2026.',
    },
    links: [{ label: 'Launch project', href: 'https://quantifyai-by-as.netlify.app' }],
  },
  {
    id: 'about',
    name: 'About Atharv',
    ext: 'txt',
    thumb: { src: 'assets/thumbs/about.svg', shape: 'note' },
    position: { x: 90, y: 63 },
    title: 'About Atharv',
    note: [
      'Hi, I’m Atharv, a high school freshman.',
      'I’ve been coding in Python since 2022. I built MathScan AI, an app that reads a photo of a math worksheet and explains, step by step, where the work went wrong.',
      'Right now I’m most interested in computer vision, AI agents and robotics: software that can see, plan and move real hardware.',
    ],
    facts: ['Freshman', 'Python since 2022', 'Computer vision · AI agents · Robotics'],
    visual: { type: 'note' },
  },
];
