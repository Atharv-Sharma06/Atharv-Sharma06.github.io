/* Drives the intake drawing. One number between 0 and 1 places the pin on its
   route, rolls both drums and closes the claw as the pin arrives. The homepage
   gets that number from scrolling, the case study from its controls. */

const ACROSS = [36, -21]; // from the near end of a drum to its far end, as drawn
const clamp = v => Math.min(1, Math.max(0, v));

const parts = new WeakMap();
const partsOf = drawing => {
  if (!parts.has(drawing)) {
    const route = drawing.querySelector('.vd-route');
    parts.set(drawing, {
      route, length: route.getTotalLength(), pin: drawing.querySelector('.vd-pin'),
      drums: ['up', 'low'].map(name => {
        const roll = drawing.querySelector(`.vd-roll.${name}`), [cx, cy, r, n] = roll.dataset.drum.split(' ').map(Number);
        return { cx, cy, r, n, way: name === 'up' ? -1 : 1, bands: roll.querySelector('.vd-bands'), face: drawing.querySelector(`.vd-drum.${name}`) };
      }),
    });
  }
  return parts.get(drawing);
};

/* The bands you can see on a drum turned by `turn`: the ones facing up and to the left are hidden behind its face. */
const bandsAt = ({ cx, cy, r, n }, turn) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a);
    if (x * ACROSS[0] + y * ACROSS[1] > -4) d += `M${(cx + x * (r - 3.5)).toFixed(1)} ${(cy + y * (r - 3.5)).toFixed(1)}l${ACROSS}`;
  }
  return d;
};

/* Puts a drawing in the state for `f` and returns how far across the pin is.
   `spin` lets the drums turn before the pin gets to them. */
export function pose(drawing, f, spin = f) {
  const { route, length, pin, drums } = partsOf(drawing), d = f * length;
  const p = route.getPointAtLength(d), a = route.getPointAtLength(Math.max(0, d - 1)), b = route.getPointAtLength(Math.min(length, d + 1));
  pin.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${Math.atan2(b.y - a.y, b.x - a.x).toFixed(3)}rad)`;
  for (const drum of drums) {
    const turn = drum.way * spin * length / drum.r; // the bands travel as far as the pin does
    drum.face.style.transform = `rotate(${turn.toFixed(3)}rad)`;
    drum.bands.setAttribute('d', bandsAt(drum, turn));
  }
  drawing.style.setProperty('--open', (1 - clamp((f - .9) / .1)).toFixed(3));
  drawing.dataset.at = f.toFixed(4);
  return p.x;
}

export function intake(box, start = 0) {
  const button = box.querySelector('.intake-run button'), slider = box.querySelector('.intake-run input');
  const stages = [...box.querySelectorAll('.intake-stages li')], say = box.querySelector('[role=status]');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, at = 0, stage = -1;

  /* aloud: the button moved the pin, so a screen reader is told where it got to. The slider reads out its own value. */
  const seek = (f, aloud) => {
    at = f;
    const x = pose(box, f), now = x < 190 ? 0 : x < 430 ? 1 : x < 690 ? 2 : 3, name = stages[now].querySelector('b').textContent;
    slider.value = Math.round(f * 100);
    slider.setAttribute('aria-valuetext', `${slider.value}%, ${name}`);
    if (now === stage) return;
    stage = now;
    stages.forEach((s, i) => { s.classList.toggle('now', i === now); if (i === now) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
    say.textContent = aloud ? `${now + 1} of ${stages.length}: ${name}` : '';
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const rest = () => {
    stop();
    button.textContent = still.matches ? (at >= 1 ? 'Start again' : 'Next stage') : at >= 1 ? 'Replay intake' : 'Play intake';
  };
  const play = () => {
    if (raf) return rest();
    const from = at >= 1 ? 0 : at;
    if (still.matches) { seek(at >= 1 ? 0 : [.28, .6, 1].find(n => n > from + .001), true); return rest(); }
    button.textContent = 'Pause';
    const began = performance.now();
    const tick = now => {
      seek(Math.min(1, from + Math.max(0, now - began) / 4200), true);
      if (at >= 1) rest(); else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const drag = () => { seek(slider.value / 100); rest(); };
  button.addEventListener('click', play);
  slider.addEventListener('input', drag);
  seek(start); rest();
  return () => { stop(); button.removeEventListener('click', play); slider.removeEventListener('input', drag); };
}
