/* Drives the intake drawing. One number between 0 and 1 places the pin on its
   route, turns both drums and marks the stage it has reached. */

const END = .92; // the route's arrowhead runs a little past where the pin stops

/* Puts a drawing in the state for `f` and returns how far across the pin is. */
export function place(drawing, f) {
  const route = drawing.querySelector('.vd-route'), length = route.getTotalLength() * END;
  const p = route.getPointAtLength(f * length), q = route.getPointAtLength(f * length + 2);
  drawing.querySelector('.vd-pin').style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${Math.atan2(q.y - p.y, q.x - p.x).toFixed(3)}rad)`;
  for (const d of drawing.querySelectorAll('.vd-drum')) d.style.transform = `rotate(${(f * (d.classList.contains('low') ? 940 : -600)).toFixed(1)}deg)`;
  return p.x;
}

export function intake(box, start = 0) {
  const button = box.querySelector('.intake-run button'), slider = box.querySelector('.intake-run input');
  const stages = [...box.querySelectorAll('.intake-stages li')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, at = 0;

  const seek = f => {
    at = f;
    const x = place(box, f), now = x < 190 ? 0 : x < 430 ? 1 : x < 690 ? 2 : 3;
    stages.forEach((s, i) => s.classList.toggle('now', i === now));
    slider.value = Math.round(f * 100);
    slider.style.setProperty('--at', f);
    slider.setAttribute('aria-valuetext', `${slider.value}%, ${stages[now].querySelector('b').textContent}`);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const rest = () => {
    stop();
    button.textContent = still.matches ? (at >= 1 ? 'Start again' : 'Next stage') : at >= 1 ? 'Replay intake' : 'Play intake';
  };
  const play = () => {
    if (raf) return rest();
    const from = at >= 1 ? 0 : at;
    if (still.matches) { seek(at >= 1 ? 0 : [.3, .62, 1].find(n => n > from + .001)); return rest(); }
    button.textContent = 'Pause';
    const began = performance.now();
    const tick = now => {
      seek(Math.min(1, from + Math.max(0, now - began) / 4200));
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
