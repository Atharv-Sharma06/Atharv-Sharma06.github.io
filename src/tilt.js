/* A project's picture leans toward the pointer, and the light in the room moves across it.
   Two springs hold where the pointer is on the picture, from -1 to 1. Everything drawn follows from them. */

import { frame, springValue } from 'motion';

const REACH = 17; // how far an edge comes forward, in px, so that a wide picture leans less than a small one
const MOST = 3.4, DEPTH = 1300; // degrees, and the distance it is seen from
const GIVE = { stiffness: 150, damping: 21, mass: 1, restDelta: .003, restSpeed: .05 };
const clamp = v => Math.min(1, Math.max(-1, v));
const angle = size => Math.min(MOST, Math.asin(Math.min(1, REACH / (size / 2))) * 57.3);

export const leaning = ([x, y] = [0, 0], scale = 1, depth = DEPTH / scale) => `perspective(${depth.toFixed(0)}px) rotateX(${x.toFixed(3)}deg) rotateY(${y.toFixed(3)}deg)`;

export function tilt(card) {
  const plate = card.querySelector('.plate'), x = springValue(0, GIVE), y = springValue(0, GIVE);
  // Drawn metal has gradients of its own to move. Everything else gets a pane with a band of light in it.
  const metal = plate.querySelectorAll('#vd-steel,#vd-steelx,#vd-copper');
  let band = null;
  if (!metal.length) {
    const pane = Object.assign(document.createElement('span'), { className: 'sheen', innerHTML: '<i></i>' });
    pane.setAttribute('aria-hidden', 'true');
    plate.append(pane);
    band = pane.firstChild;
  }
  let most = [0, 0], over = false;
  const lean = () => [-y.get() * most[0], x.get() * most[1]];
  const draw = () => {
    const [px, py] = [x.get(), y.get()], still = !over && !px && !py;
    plate.style.transform = still ? '' : leaning(lean());
    plate.style.willChange = still ? '' : 'transform';
    if (band) band.style.transform = still ? '' : `translate3d(${(-px * 26).toFixed(2)}%, ${(-py * 12).toFixed(2)}%, 0)`;
    for (const m of metal) still ? m.removeAttribute('gradientTransform') : m.setAttribute('gradientTransform', `translate(${(-px * .3).toFixed(3)} ${(-py * .3).toFixed(3)})`);
  };
  for (const v of [x, y]) v.on('change', () => frame.render(draw));

  const follow = e => {
    if (e.pointerType === 'touch') return;
    const r = card.getBoundingClientRect(); // the card itself stays flat, so this doesn't chase its own tail
    if (!over) { over = true; most = [angle(plate.offsetHeight), angle(plate.offsetWidth)]; card.classList.add('lit'); }
    x.set(clamp((e.clientX - r.left) / r.width * 2 - 1));
    y.set(clamp((e.clientY - r.top) / r.height * 2 - 1));
  };
  const rest = () => { over = false; card.classList.remove('lit'); x.set(0); y.set(0); };
  card.addEventListener('pointermove', follow, { passive: true });
  card.addEventListener('pointerleave', rest, { passive: true });

  /* Puts the picture flat at once and tells how it was leaning and lit. The reader takes over from there. */
  plate.level = () => {
    const was = { lean: lean(), light: band && [getComputedStyle(band.parentElement).opacity, getComputedStyle(band).transform] };
    over = false;
    card.classList.remove('lit');
    x.jump(0); y.jump(0);
    draw();
    return was;
  };
}
