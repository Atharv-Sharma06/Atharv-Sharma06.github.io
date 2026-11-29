/* The two interactive visuals inside project windows. Both run entirely in the browser. */

const el = (tag, attrs = {}, html = '') => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (html) n.innerHTML = html;
  return n;
};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── MathScan AI: a sample worksheet and a "Check the work" button ──
   The answer key is built in. Nothing is uploaded and no AI is called. */
export function mathscanDemo() {
  const root = el('figure', { class: 'vis ms' });
  root.innerHTML = `
    <div class="ms-photo">
      <span class="ms-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span class="ms-sweep" aria-hidden="true"></span>
      <p class="ms-tag">Sample worksheet</p>
      <p class="ms-q"><b>4.</b> Solve for <i>x</i>.</p>
      <ol class="ms-work" aria-label="The student's work, step by step">
        <li><span class="hand">3x + 5 = 20</span><span class="ms-note" data-step="1"></span></li>
        <li><span class="hand"><span class="arrow" aria-hidden="true">→</span> 3x = 15</span><span class="ms-note" data-step="2"></span></li>
        <li class="ms-final"><span class="hand"><span class="arrow" aria-hidden="true">→</span> x = 3
          <svg class="ms-underline" viewBox="0 0 120 14" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 14 3, 22 12, 34 7 S 56 3, 68 8 S 92 12, 104 6 S 116 5, 118 8" /></svg></span><span class="ms-note" data-step="3"></span></li>
      </ol>
    </div>
    <div class="ms-panel">
      <button type="button" class="btn btn-dark ms-check">Check the work</button>
      <div class="ms-result" aria-live="polite"></div>
    </div>
    <figcaption class="vis-caption">A sample, not a real scan: it runs in your browser with a built-in answer key.</figcaption>`;

  const btn = root.querySelector('.ms-check');
  const result = root.querySelector('.ms-result');
  const notes = [...root.querySelectorAll('.ms-note')];
  let timer = 0;

  const showFeedback = () => {
    root.classList.add('checked');
    notes[0].innerHTML = '<span class="ok">✓</span> copied';
    notes[1].innerHTML = '<span class="ok">✓</span> −5 both sides';
    notes[2].innerHTML = '<span class="bad">✗</span> check';
    result.innerHTML = `
      <p class="ms-verdict"><b>Step 3 needs another look.</b> Dividing 15 by 3 gives <b>x = 5</b>, not 3.</p>
      <p class="ms-proof">Check it: 3 × 5 + 5 = 20. Steps 1 and 2 are right.</p>`;
    btn.textContent = 'Reset the sample';
  };

  btn.addEventListener('click', () => {
    clearTimeout(timer);
    if (root.classList.contains('checked') || root.classList.contains('scanning')) {
      root.classList.remove('checked', 'scanning');
      notes.forEach(n => { n.textContent = ''; });
      result.textContent = '';
      btn.textContent = 'Check the work';
      return;
    }
    if (reduced()) { showFeedback(); return; }
    // a quick scan sweep over the page, then the marks appear
    root.classList.add('scanning');
    timer = setTimeout(() => { root.classList.remove('scanning'); showFeedback(); }, 520);
  });
  return root;
}

/* ── VEX Robotics: a side-view schematic of the intake, with a pin-path toggle ── */
const VEX_SVG = `
<svg class="vx-svg" viewBox="0 0 680 384" role="img" aria-labelledby="vx-t vx-d">
  <title id="vx-t">Side-view schematic of the intake</title>
  <desc id="vx-d">A pin lies on the field in front of the robot. Two drums wrapped in rubber bands sit one above the other at the front. A curved guide plate rises from behind the drums to the scoring mechanism near the top of the robot.</desc>
  <defs>
    <marker id="vx-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="vx-path-head" /></marker>
    <marker id="vx-spin" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" class="vx-spin-head" /></marker>
  </defs>

  <!-- field -->
  <line class="vx-floor" x1="16" y1="346" x2="664" y2="346" />

  <!-- chassis, wheels and the tower the intake hangs from -->
  <rect class="vx-frame" x="206" y="292" width="430" height="20" rx="3" />
  <g class="vx-holes">${Array.from({ length: 17 }, (_, i) => `<circle cx="${222 + i * 25}" cy="302" r="3" />`).join('')}</g>
  <circle class="vx-wheel" cx="262" cy="324" r="21" /><circle class="vx-hub" cx="262" cy="324" r="5" />
  <circle class="vx-wheel" cx="588" cy="324" r="21" /><circle class="vx-hub" cx="588" cy="324" r="5" />
  <rect class="vx-frame" x="226" y="84" width="18" height="210" rx="2" />
  <g class="vx-holes">${Array.from({ length: 8 }, (_, i) => `<circle cx="235" cy="${102 + i * 24}" r="3" />`).join('')}</g>

  <!-- side plate carrying the drums -->
  <path class="vx-plate" d="M228 214 L150 228 Q100 236 100 262 L100 330 Q100 340 112 340 L228 340 Z" />

  <!-- guide plate: from just behind the drums up to the scoring mechanism -->
  <path class="vx-guide" d="M176 318 C 226 312, 262 262, 300 198 S 336 142, 348 134" />
  <circle class="vx-bolt" cx="214" cy="306" r="3.2" /><circle class="vx-bolt" cx="268" cy="250" r="3.2" /><circle class="vx-bolt" cx="318" cy="172" r="3.2" />

  <!-- scoring mechanism -->
  <g class="vx-score">
    <rect x="336" y="70" width="150" height="72" rx="8" />
    <path d="M486 96 L540 84 M486 116 L540 128" />
    <path d="M540 84 L556 98 M540 128 L556 114" />
    <rect x="244" y="96" width="92" height="12" rx="3" class="vx-arm" />
  </g>

  <!-- the pin, lying on the field in front of the robot -->
  <g class="vx-pin">
    <rect x="30" y="322" width="52" height="23" rx="11" />
    <line x1="44" y1="322" x2="44" y2="345" /><line x1="68" y1="322" x2="68" y2="345" />
  </g>

  <!-- drums wrapped in rubber bands; arrows show how they spin -->
  <g class="vx-drum">
    <circle cx="138" cy="270" r="26" class="vx-band" />
    <circle cx="138" cy="270" r="17" class="vx-core" />
    <circle cx="138" cy="270" r="4" class="vx-axle" />
    <path class="vx-spin" d="M170 248 A 38 38 0 0 0 106 248" marker-end="url(#vx-spin)" />
  </g>
  <g class="vx-drum">
    <circle cx="134" cy="326" r="17" class="vx-band" />
    <circle cx="134" cy="326" r="10" class="vx-core" />
    <circle cx="134" cy="326" r="3.5" class="vx-axle" />
    <path class="vx-spin" d="M110 310 A 28 28 0 0 1 160 312" marker-end="url(#vx-spin)" />
  </g>

  <!-- the route a pin takes, shown by the toggle -->
  <g class="vx-route">
    <path id="vx-route" class="vx-path" d="M56 334 C 92 334, 108 302, 136 300 C 160 298, 172 308, 184 312 C 232 306, 264 258, 300 198 S 334 146, 352 132 L 384 108" marker-end="url(#vx-arrow)" />
    <g class="vx-ghost"><rect x="-22" y="-10" width="44" height="20" rx="10" /></g>
  </g>

  <!-- numbered callouts (the legend below the drawing names them); a larger set for narrow windows -->
  <g class="vx-leaders" aria-hidden="true"><path d="M90 262 L 113 268 M 90 262 L 119 318" /></g>
  ${[{ cls: 'vx-callouts', r: 12, dy: 4.5 }, { cls: 'vx-callouts big', r: 19, dy: 8 }].map(({ cls, r, dy }) => `
  <g class="${cls}" aria-hidden="true">
    ${[[36, 302, 1], [84, 260, 2], [296, 268, 3], [411, 54 + (r - 12), 4]]
      .map(([x, y, n]) => `<g transform="translate(${x} ${y})"><circle r="${r}" /><text y="${dy}">${n}</text></g>`).join('')}
  </g>`).join('')}
  <g class="vx-labels" aria-hidden="true">
    <text x="54" y="292">Pin</text>
    <text x="16" y="206">Rubber-band drums</text>
    <text x="314" y="272">Guide plate</text>
    <text x="429" y="58">Scoring mechanism</text>
    <text class="vx-small" x="664" y="368" text-anchor="end">Field tile</text>
  </g>
  <g class="vx-orient" aria-hidden="true">
    <text x="16" y="30">SIDE VIEW</text>
    <text x="16" y="50">← front of robot</text>
  </g>
</svg>`;

export function vexSchematic() {
  const root = el('figure', { class: 'vis vx' });
  root.innerHTML = `
    <div class="vx-stage">${VEX_SVG}</div>
    <div class="vx-controls">
      <button type="button" class="btn btn-toggle vx-toggle" aria-pressed="false">
        <span class="switch" aria-hidden="true"></span> Show pin path
      </button>
      <p class="vx-status" aria-live="polite"></p>
    </div>
    <ol class="vx-legend">
      <li><span><b>Pin</b> on the field, in front of the robot.</span></li>
      <li><span><b>Rubber-band drums</b>, wide and stacked. They spin toward each other and grip the pin.</span></li>
      <li><span><b>Guide plate</b>, curved, behind the drums.</span></li>
      <li><span><b>Scoring mechanism</b>, where the pin ends up.</span></li>
    </ol>
    <figcaption class="vis-caption">Schematic, not to scale. Drawn for this page; CAD images can replace it.</figcaption>`;

  const toggle = root.querySelector('.vx-toggle');
  const status = root.querySelector('.vx-status');
  const ghost = root.querySelector('.vx-ghost');
  const route = root.querySelector('#vx-route');
  let raf = 0;

  // Move a ghost pin along the route, then rest at the end and go again.
  const run = () => {
    cancelAnimationFrame(raf);
    const len = route.getTotalLength();
    const start = performance.now();
    const LOOP = 2600;
    const step = now => {
      const t = ((now - start) % LOOP) / LOOP;
      const k = Math.min(1, t / 0.78);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const at = route.getPointAtLength(e * len);
      const ahead = route.getPointAtLength(Math.min(len, e * len + 1));
      const angle = Math.atan2(ahead.y - at.y, ahead.x - at.x) * 180 / Math.PI;
      ghost.setAttribute('transform', `translate(${at.x} ${at.y}) rotate(${angle})`);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(on));
    root.classList.toggle('path-on', on);
    status.textContent = on
      ? 'Pin path shown: the drums pull the pin in between them, the guide plate turns it upward, and it reaches the scoring mechanism.'
      : '';
    if (on && !reduced()) run();
    else {
      cancelAnimationFrame(raf);
      const end = route.getPointAtLength(route.getTotalLength());
      ghost.setAttribute('transform', `translate(${end.x} ${end.y}) rotate(-38)`);
    }
  });
  // stop the loop when the window closes and this figure leaves the page
  root.stop = () => cancelAnimationFrame(raf);
  return root;
}
