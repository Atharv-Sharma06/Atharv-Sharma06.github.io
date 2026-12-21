/* Scene: decides where the spiral and the signature sit for a given scroll
   position, plays the opening, and asks the stage for a frame only when
   something has changed. */

import { createStage, LAYERS } from './stage.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const glide = t => { t = clamp(t); return t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; };
const easeOut = t => 1 - (1 - clamp(t)) ** 3;
/* Step response of a damped spring, in closed form, so the opening can be
   evaluated at any time and fast-forwarded without simulating frames. */
const spring = (t, hz, damping) => {
  if (t <= 0) return 0;
  const w = hz * 6.2832, d = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * t) * (Math.cos(d * t) + damping * w / d * Math.sin(d * t));
};

export const INTRO = { length: 3.1, reveal: 1.85 };
const DROP = [ // start time, height it travels from, twist it arrives with
  [.06, -1.9, .42], [.24, 2.6, -.55], [.40, 2.9, .48], [.58, 3.2, -.40],
];

export async function createScene(canvas, { dark, still }) {
  const stage = createStage(canvas);
  if (!stage) return null;
  await stage.ready();

  const wide = matchMedia('(min-width: 1180px)');
  const slots = [...document.querySelectorAll('[data-stage]')];
  let W = 0, H = 0, places = {}, page = 0, dpr = 1, quality = 1;
  let scroll = scrollY, shown = scrollY;
  let light = dark ? 1 : 0, lightTo = light;
  let open = 0, openTo = 0;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  let intro = null, queued = 0, last = 0, slow = 0, active = null;
  const listeners = new Set();

  const measure = () => {
    W = document.documentElement.clientWidth;
    H = innerHeight;
    page = document.documentElement.scrollHeight;
    places = {};
    for (const s of slots) {
      const r = s.getBoundingClientRect();
      places[s.dataset.stage] = { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height, top: r.top + scrollY };
    }
    fit();
    request();
  };
  const fit = () => {
    if (wide.matches) {
      dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.6e6 / (W * H))) * quality;
      canvas.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px`;
      stage.resize(W, H, dpr);
      active = null;
    } else {
      dpr = Math.min(devicePixelRatio || 1, 2) * quality;
      active = null; // re-seated on the next frame
    }
  };
  // Below the wide layout the canvas belongs to whichever slot is on screen and scrolls with it.
  // It is moved with a transform, which browsers don't count as the page jumping.
  const seatAt = (top, height) => {
    canvas.style.cssText = `position:absolute;inset:0 auto auto 0;width:${W}px;height:${height}px;transform:translateY(${top}px)`;
    stage.resize(W, height, dpr);
  };
  const seat = () => {
    if (intro) {
      if (active !== 'opening') {
        active = 'opening';
        seatAt(scroll, H);
      }
      return true;
    }
    let best = null, near = Infinity;
    for (const [name, p] of Object.entries(places)) {
      const d = Math.abs(p.y - (scroll + H / 2)) - p.h / 2;
      if (d < near) { near = d; best = name; }
    }
    if (best && best !== active) {
      active = best;
      seatAt(places[best].top, places[best].h);
    }
    return near < H * .3;
  };

  const stackLayers = spread => LAYERS.map((l, i) => ({ ...l, y: l.rest + (i - 1.5) * spread, twist: 0, alpha: 1, size: 1 }));

  const pose = () => {
    const s = shown;
    const base = { dark: light, exposure: 1, sweep: lean.x * .22 };
    const turn = 3.6 + s * .0042;
    let spiral, stack;

    if (wide.matches) {
      const hero = places.hero, res = places.research, end = places.contact;
      // Each opening widens once the section above it has cleared, and narrows before the next one arrives.
      const middle = s + H / 2;
      const kHero = 1 - smooth((s - H * .10) / (H * .74));
      const kRes = middle < res.y ? 1 - smooth((res.y - middle - H * .04) / (H * .40)) : 1 - smooth((middle - res.y - H * .06) / (H * .44));
      const kEnd = smooth((s + H * .95 - end.y) / (H * .5));
      const big = Math.max(kHero, kRes, kEnd);
      const at = big === kHero ? hero : big === kRes ? res : end;
      const unit = Math.min(at.w * .25, at.h * .25);
      const spine = clamp(W * .031, 36, 54);
      const spineX = W - clamp(W * .062, 74, 124);
      const u = mix(spine, unit, big);
      const half = Math.max(3.9, H / 2 / u + 1.1);
      spiral = {
        x: mix(spineX, at.x, big), y: H * .5, unit: u, phase: turn, tilt: mix(.12, .24, big), roll: 0,
        half, turns: half * .9487, grow: 1, alpha: mix(.86, 1, big), fade: mix(.5, .9, big),
      };
      const last = s > (page - H) * .5, p = last ? end : hero;
      const pu = Math.min(p.w * .25, p.h * .25);
      const travel = last ? p.y - s : p.y - s * .9;
      const spread = last ? .52 * (1 - smooth((s + H * .62 - p.y + p.h * .5) / (H * .62))) : .30 * smooth((s - H * .06) / (H * .8));
      stack = { x: p.x, y: travel, unit: pu * .77, pitch: .86, yaw: -.52, spread, shadow: 1, ink: 1, alpha: travel > -pu * 3 && travel < H + pu * 3 ? 1 : 0 };
    } else {
      // A short, wide slot (every slot on a phone) gets the spiral laid across the screen.
      const p = places[active] || places.hero, home = p === places.hero, bare = active === 'research', across = p.w > p.h * 1.05;
      const y = p.h * (across && home ? .455 : .5);
      const u = bare ? p.h * .36 : Math.min(p.w * (across ? .215 : .25), p.h * (across ? .30 : .235));
      const half = across ? W / 2 / u + .8 : p.h / 2 / u + (home ? .1 : -.4);
      spiral = {
        x: p.x, y, unit: u * (across && !bare ? .92 : 1), phase: turn, tilt: across ? -.16 : .24,
        roll: across ? (bare ? 1.5708 : 1.44) : 0, half, turns: half * .9487, grow: 1, alpha: 1, fade: across ? .4 : home ? [.05, 1.6] : [1.2, 1.2],
      };
      const away = active === 'contact' ? 1 - smooth((s + H - p.top - p.h * .4) / (H * .5)) : smooth((s - p.h * .25) / (p.h * .9)) * .5;
      stack = { x: p.x, y, unit: u * .77, pitch: .86, yaw: -.52, spread: .42 * away, shadow: 1, ink: 1, alpha: bare ? 0 : 1 };
    }

    stack.spread = mix(stack.spread, .43, open);
    stack.unit *= mix(1, .90, open);
    stack.yaw += lean.x * .16;
    stack.pitch += lean.y * .10;
    spiral.phase += lean.x * .10;
    stack.layers = stackLayers(stack.spread);
    return { ...base, spiral, stack };
  };

  /* The opening is the hero, assembled. It ends on the hero pose, so there is
     nothing to cross-fade and nothing to hide when it finishes. */
  const direct = (s, t) => {
    const go = glide((t - 1.30) / 1.15);
    const { stack, spiral } = s;
    if (!wide.matches) { const top = places.hero.top - scroll; stack.y += top; spiral.y += top; }
    stack.x = mix(W / 2, stack.x, go);
    spiral.x = mix(W / 2, spiral.x, go);
    stack.y = mix(H * .48, stack.y, go);
    spiral.y = mix(H * .48, spiral.y, go);
    stack.unit *= mix(1.22, 1, go);
    spiral.unit *= mix(1.16, 1, go);
    stack.layers = stack.layers.map((l, i) => {
      const [start, from, twist] = DROP[i], k = spring(t - start, 1.55, .72);
      return { ...l, y: l.y + from * (1 - k), twist: twist * (1 - spring(t - start, 1.1, .84)), alpha: smooth((t - start) / .2) };
    });
    stack.pitch += .16 * (1 - go);
    stack.yaw -= .30 * (1 - glide(t / 2.4));
    stack.shadow *= smooth((t - .3) / .9);
    stack.ink = smooth((t - 1.05) / .55);
    s.sweep += -2.0 * (1 - glide((t - .35) / 1.9));
    s.exposure = mix(.78, 1, smooth(t / 1.3));
    const g = easeOut((t - 1.02) / 1.5);
    spiral.grow = g;
    spiral.phase -= 2.7 * (1 - easeOut((t - 1.02) / 2.0));
    return s;
  };

  const frame = now => {
    queued = 0;
    const dt = last ? Math.min(now - last, 50) : 16;
    // If the machine cannot keep up, draw fewer pixels rather than fewer frames.
    if (last && quality > .5) { slow = now - last > 30 ? slow + 1 : Math.max(0, slow - .5); if (slow > 9) { slow = 0; quality *= .72; fit(); } }
    last = now;
    const ease = ms => still ? 1 : 1 - Math.exp(-dt / ms);

    shown += (scroll - shown) * (wide.matches ? ease(95) : ease(60));
    if (Math.abs(scroll - shown) < .2) shown = scroll;
    lean.x += (lean.tx - lean.x) * ease(170); lean.y += (lean.ty - lean.y) * ease(170);
    light += (lightTo - light) * ease(120); if (Math.abs(lightTo - light) < .004) light = lightTo;
    open += (openTo - open) * ease(110); if (Math.abs(openTo - open) < .002) open = openTo;

    const visible = wide.matches || seat();
    if (visible || intro) {
      let s = pose();
      if (intro) {
        intro.t += dt / 1000 * intro.rate;
        if (!intro.told && intro.t >= INTRO.reveal) { intro.told = true; intro.onReveal(); }
        if (intro.t >= INTRO.length) { const done = intro.onDone; intro = null; if (!wide.matches) seat(); done(); }
        else s = direct(s, intro.t);
      }
      stage.render(s);
      for (const f of listeners) f(s);
    }
    const moving = (intro && intro.rate) || shown !== scroll || light !== lightTo || open !== openTo
      || Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > .004;
    if (moving) request(); else last = 0;
  };
  const request = () => { if (!queued) queued = requestAnimationFrame(frame); };

  const onScroll = () => { scroll = scrollY; request(); };
  const onPointer = e => {
    if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('reading')) return;
    lean.tx = e.clientX / W * 2 - 1; lean.ty = e.clientY / H * 2 - 1;
    if (scroll < H || scroll > page - H * 2) request();
  };
  addEventListener('scroll', onScroll, { passive: true });
  if (!still) addEventListener('pointermove', onPointer, { passive: true });
  const watcher = new ResizeObserver(measure);
  watcher.observe(document.documentElement);
  canvas.addEventListener('webglcontextlost', () => { canvas.dispatchEvent(new CustomEvent('stagelost', { bubbles: true })); });

  measure();
  // Draw once now so that a shader failure surfaces here, where the caller can fall back.
  if (!wide.matches) seat();
  stage.render(pose());

  return {
    measure,
    theme(isDark) { lightTo = isDark ? 1 : 0; request(); },
    inspect(on) { openTo = on ? 1 : 0; request(); },
    onFrame(f) { listeners.add(f); request(); },
    play(onReveal, onDone) { intro = { t: 0, rate: 1, told: false, onReveal, onDone }; active = null; last = 0; request(); },
    skip() { if (intro && intro.rate === 1) { intro.rate = Math.max(1, (INTRO.length - intro.t) / .28); request(); } },
    /* Holds the opening at one moment, for tests and for looking at a single frame. */
    hold(t) { intro = { t, rate: 0, told: true, onReveal() {}, onDone() {} }; active = null; last = 0; request(); },
    get playing() { return !!intro; },
  };
}
