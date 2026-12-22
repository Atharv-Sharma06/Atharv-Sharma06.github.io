/* Scene: decides where the spiral and the signature sit for a given scroll
   position, plays the opening, and asks the stage for a frame only when
   something has changed. */

import { springValue } from 'motion';
import { createStage, LAYERS } from './stage.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const glide = t => { t = clamp(t); return t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; };
const easeOut = t => 1 - (1 - clamp(t)) ** 3;
/* A heavy thing being carried: it gathers speed gently, is fastest a third of the way and spends the rest
   of the time slowing down. Neither end has a jolt, not even in the acceleration. `speed` is its slope, from 0 to 1. */
const carry = t => { t = clamp(t); return t ** 3 * (35 + t * (-105 + t * (126 + t * (-70 + 15 * t)))); };
const speed = t => { t = clamp(t); return 45.5625 * t * t * (1 - t) ** 4; };
/* Step response of a damped spring, in closed form, so the opening can be
   evaluated at any time and fast-forwarded without simulating frames. */
const spring = (t, hz, damping) => {
  if (t <= 0) return 0;
  const w = hz * 6.2832, d = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * t) * (Math.cos(d * t) + damping * w / d * Math.sin(d * t));
};

export const INTRO = { length: 3.1, reveal: 1.85 };
/* Scrolling pushes the spiral, and it turns like the heavy glass it is: it takes a moment to get going, and
   runs on for a moment once the page has stopped. Where it comes to rest depends only on the page's place. */
const TURN = .0042, WEIGHT = { stiffness: 62, damping: 14.5, mass: 1 };
const CARRY = { from: 1.18, for: 1.87 }; // when the signature leaves the middle of the opening, and how long it travels
const SPINE_COIL = .56; // the ribbon in the margin is wound more loosely than the large ones
const ABOVE = 24, BELOW = 48; // below the wide layout, how far the first loop reaches out of its slot, and the shadow
const DROP = [ // start time, height it travels from, twist it arrives with
  [.06, -1.9, .42], [.24, 2.6, -.55], [.40, 2.9, .48], [.58, 3.2, -.40],
];

export async function createScene(canvas, { dark, still }) {
  const stage = createStage(canvas);
  if (!stage) return null;
  await stage.ready();

  const wide = matchMedia('(min-width: 1180px)');
  const slots = [...document.querySelectorAll('[data-stage]')];
  // The first words set on the right after an opening. Its spiral ends above them.
  const beside = { hero: document.querySelector('.work-mathscan .work-text'), research: document.querySelector('.research-open + .study .study-text') };
  let W = 0, H = 0, places = {}, page = 0, dpr = 1, quality = 1;
  let scroll = scrollY, shown = scrollY;
  let light = dark ? 1 : 0, lightTo = light;
  let open = 0, openTo = 0;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const aim = () => 3.6 + scroll * TURN, spin = still ? null : springValue(aim(), WEIGHT);
  let intro = null, queued = 0, last = 0, active = null, seated = 0, drawn = true;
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
    for (const name in beside) {
      const words = beside[name].getBoundingClientRect();
      Object.assign(places[name], { floor: words.top + scrollY - 30, edge: words.right });
    }
    fit();
    // Sizing a canvas wipes it, so it is drawn again before anyone sees it empty.
    paint(0, true);
    request();
  };
  // On ordinary screens the spiral's fine edges would break into dots, so it is drawn finer than they show.
  const density = () => Math.min(Math.max(devicePixelRatio || 1, 1.5), 2);
  const fit = () => {
    if (wide.matches) {
      dpr = Math.min(density(), Math.sqrt(5.6e6 / (W * H))) * quality;
      canvas.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px`;
      stage.resize(W, H, dpr);
      active = null;
    } else {
      dpr = density() * quality;
      active = null; // re-seated on the next frame
    }
  };
  // A slot can begin between two pixels. The canvas doesn't, or everything on it would shift by a hair when the opening hands over.
  const seatOf = p => Math.round((p.top - ABOVE) * devicePixelRatio) / devicePixelRatio;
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
        seatAt(seated = scroll, H);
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
      seatAt(seatOf(places[best]), Math.ceil(places[best].h) + ABOVE + BELOW);
    }
    return near < H * .55; // from a little before its first line of pixels scrolls in
  };

  const stackLayers = spread => LAYERS.map((l, i) => ({ ...l, y: l.rest + (i - 1.5) * spread, twist: 0, alpha: 1, size: 1 }));

  const pose = () => {
    const s = shown, turn = still ? 3.6 : spin.get();
    // The light trails behind while the glass picks up speed, and is back in its place when it stops.
    const base = { dark: light, exposure: 1, sweep: lean.x * .22 + (still ? 0 : .24 * Math.tanh((aim() - turn) * .5)) };
    let spiral, stack;

    if (wide.matches) {
      const hero = places.hero, res = places.research, end = places.contact, middle = s + H / 2;
      const size = p => Math.min(p.w * .25, p.h * .25);
      const spine = clamp(W * .025, 30, 44), spineX = W - clamp(W * .05, 58, 100);
      if (still) {
        // Like pictures printed on the page: each opening's ribbon scrolls with it, and so does the one in the margin between them.
        const at = [hero, res, end].find(p => Math.abs(p.y - middle) < (p.h + H) / 2);
        const near = Math.min(...[hero, res, end].map(p => Math.abs(p.y - middle) - (p.h + H) / 2));
        const u = at ? size(at) : spine, half = at ? at.h / 2 / u : H / 2 / u + 1.1, coil = at ? .9487 : SPINE_COIL;
        spiral = {
          x: at ? at.x : spineX, y: at ? at.y - s : H * .5, unit: u, phase: at ? turn : turn - s / u * coil * Math.PI, tilt: at ? .24 : 0, roll: 0,
          half, turns: half * coil, grow: 1, alpha: at ? 1 : .8 * smooth(near / (H * .2)), fade: at === hero ? [.05, 1.6] : [1.2, 1.2],
        };
      } else {
        // Each opening widens once the section above it has cleared, and narrows before the next one arrives.
        const kHero = 1 - smooth((s - H * .10) / (H * .74));
        const kRes = middle < res.y ? 1 - smooth((res.y - middle - H * .04) / (H * .40)) : 1 - smooth((middle - res.y - H * .06) / (H * .44));
        const kEnd = smooth((s + H * .95 - end.y) / (H * .5));
        const big = Math.max(kHero, kRes, kEnd);
        const at = big === kHero ? hero : big === kRes ? res : end;
        const x = mix(spineX, at.x, big), u = mix(spine, size(at), big), half = Math.max(3.9, H / 2 / u + 1.1);
        // Between openings the ribbon runs down the margin as far as you have read.
        const behind = clamp((s - H * .7) / (end.top - H * 1.7)), tip = (H * .5 - mix(H * .24, H * 1.12, behind)) / u;
        // A spiral can still be wide when the first words come up beside it, so it ends above them until it has moved clear.
        const stop = at.floor ? Math.max(-half - 2, (H * .5 - (at.floor - s)) / u) : -half - 2;
        const crowded = at.floor && middle > at.y ? 1 - smooth((x - u * 1.04 - at.edge - 6) / 30) : 0;
        spiral = {
          x, y: H * .5, unit: u, phase: turn, tilt: mix(.10, .24, big), roll: 0,
          half, turns: half * mix(SPINE_COIL, .9487, big), grow: 1, tip: mix(tip, stop, Math.max(smooth(big * 1.6), crowded)), alpha: mix(.9, 1, big), fade: mix(.5, .9, big),
        };
      }
      const last = s > (page - H) * .5, p = last ? end : hero;
      const travel = last || still ? p.y - s : p.y - s * .9;
      const spread = still ? 0 : last ? .52 * (1 - smooth((s + H * .62 - p.y + p.h * .5) / (H * .62))) : .30 * smooth((s - H * .06) / (H * .8));
      const pu = size(p);
      stack = { x: p.x, y: travel, unit: pu * .77, pitch: .86, yaw: -.52, spread, shadow: 1, ink: 1, alpha: travel > -pu * 3 && travel < H + pu * 3 ? 1 : 0 };
    } else {
      // A short slot that spans the page (every slot on an upright phone) gets the spiral laid across the screen.
      const p = places[active] || places.hero, home = p === places.hero, bare = active === 'research', across = p.w > p.h * 1.05 && p.w > W * .9;
      const y = p.top - seatOf(p) + p.h * (across && home ? .455 : .5);
      const u = bare ? p.h * .36 : Math.min(p.w * (across ? .215 : .25), p.h * (across ? (home ? .385 : .30) : .235));
      const half = across ? W / 2 / u + .8 : p.h / 2 / u + (home ? .1 : -.4);
      spiral = {
        // Laid across the hero it starts a little earlier, or the tip of one turn pokes out from behind the plates.
        x: p.x, y, unit: u * (across && !bare ? .92 : 1), phase: across && home ? turn - .3 : turn, tilt: across ? -.16 : .24,
        roll: across ? (bare ? 1.5708 : 1.44) : 0, half, turns: half * .9487, grow: 1, alpha: across || home ? 1 - .85 * open : 1, fade: across ? .4 : home ? [.05, 1.6] : [1.2, 1.2],
      };
      const away = still ? 0 : active === 'contact' ? 1 - smooth((s + H - p.top - p.h * .4) / (H * .5)) : smooth((s - p.h * .25) / (p.h * .9)) * .5;
      // On a phone it stands clear of its button. Opened up, it moves over to leave room for its labels, and the spiral behind them steps back.
      const aside = !home ? 0 : across ? mix(.24, -.3, open) : -(.35 + .5 * clamp((400 - p.w) / 60)) * open;
      stack = { x: p.x + u * aside, y: y + (across ? p.h * .03 * open : 0), unit: u * .77 * (across || home ? 1 - .24 * open : 1), pitch: .86, yaw: -.52, spread: .42 * away, shadow: 1, ink: 1, alpha: bare ? 0 : 1 };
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
     nothing to cross-fade and nothing to hide when it finishes. The signature is
     carried there in one move: spiral, light, shadow and layers all follow that
     move, and all come to rest with it. */
  const direct = (s, t) => {
    const trip = (t - CARRY.from) / CARRY.for, go = carry(trip), pace = speed(trip);
    const { stack, spiral } = s;
    if (!wide.matches) { const top = seatOf(places.hero) - seated; stack.y += top; spiral.y += top; } // from the slot to the window, which the opening fills
    // Not a straight line: it swings out a little to one side, up on a wide screen.
    const dx = stack.x - W / 2, dy = stack.y - H * .48, bow = .13 * pace;
    stack.x = W / 2 + dx * go + dy * bow;
    stack.y = H * .48 + dy * go - dx * bow;
    spiral.x = mix(W / 2, spiral.x, go) + dy * bow;
    spiral.y = mix(H * .48, spiral.y, go) - dx * bow;
    stack.unit *= mix(1.22, 1, go);
    spiral.unit *= mix(1.16, 1, go);
    stack.layers = stack.layers.map((l, i) => {
      const [start, from, twist] = DROP[i], k = spring(t - start, 1.55, .82); // any looser and the plates sink into each other
      // On the way the layers lift off each other by a hair, and close again as it lands.
      return { ...l, y: l.y + from * (1 - k) + (i - 1.5) * .085 * pace, twist: twist * (1 - spring(t - start, 1.1, .84)) + (i - 1.5) * .035 * pace, alpha: smooth((t - start) / .2) };
    });
    stack.pitch += .16 * (1 - go) - .05 * pace;
    stack.yaw += .13 * pace - .30 * (1 - glide(t / 2.4)); // it leans into the move
    stack.shadow *= smooth((t - .3) / .9) * (1 - .3 * pace);
    stack.ink = smooth((t - 1.05) / .55);
    s.sweep += .42 * pace - 2.0 * (1 - glide((t - .35) / 1.9));
    s.exposure = mix(.78, 1, smooth(t / 1.3));
    spiral.grow = easeOut((t - 1.02) / 1.75);
    spiral.phase -= 2.7 * (1 - easeOut((t - 1.02) / (CARRY.from + CARRY.for - 1.02)));
    return s;
  };

  /* Draws this moment and tells whether it did: nothing is drawn while the artwork is off screen, unless asked. */
  const paint = (dt, always) => {
    const visible = wide.matches || seat();
    if (!visible && !intro && !always) return false;
    let s = pose();
    if (intro) {
      intro.t += dt / 1000 * intro.rate;
      if (!intro.told && intro.t >= INTRO.reveal) { intro.told = true; intro.onReveal(); }
      if (intro.t >= INTRO.length) { const done = intro.onDone; intro = null; if (!wide.matches) seat(); done(); }
      else s = direct(s, intro.t);
    }
    stage.render(s);
    for (const f of listeners) f(s);
    return true;
  };

  /* If the machine can't keep up, draw fewer pixels rather than fewer frames. That is kept only if it
     helps: a display that runs at 30 frames a second to save power is slow whatever is drawn, and should
     stay sharp. After a calm spell the pixels come back, twice at most. */
  const STEP = .72, gaps = [];
  let before = 0, floor = 30, calmer = 0, returns = 2;
  const judge = gap => {
    if (gaps.push(gap) < 14) return;
    const typical = gaps.sort((a, b) => a - b)[7];
    gaps.length = 0;
    const helped = typical < before * .85;
    if (before && !helped) { quality /= STEP; floor = before * 1.3; fit(); }
    else if (typical > floor && quality > .5) { before = typical; quality *= STEP; calmer = 0; fit(); return; }
    else if (typical < 20 && quality < 1 && returns && ++calmer > 6) { returns--; calmer = 0; quality /= STEP; fit(); }
    before = 0;
  };

  const frame = now => {
    queued = 0;
    const dt = last ? Math.min(now - last, 50) : 16;
    if (last) judge(now - last);
    last = now;
    const ease = ms => still ? 1 : 1 - Math.exp(-dt / ms);

    shown += (scroll - shown) * (wide.matches ? ease(95) : ease(60));
    if (Math.abs(scroll - shown) < .2) shown = scroll;
    lean.x += (lean.tx - lean.x) * ease(170); lean.y += (lean.ty - lean.y) * ease(170);
    light += (lightTo - light) * ease(120); if (Math.abs(lightTo - light) < .004) light = lightTo;
    open += (openTo - open) * ease(110); if (Math.abs(openTo - open) < .002) open = openTo;

    drawn = paint(dt);
    if (!drawn) { // out of sight, as for most of the page on a phone: nothing has to be worked out frame by frame
      shown = scroll; light = lightTo; open = openTo; last = 0;
      spin?.jump(aim());
      return;
    }
    const moving = (intro && intro.rate) || shown !== scroll || spin?.isAnimating() || light !== lightTo || open !== openTo
      || Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > .004;
    if (moving) request(); else last = 0;
  };
  const request = () => { if (!queued) queued = requestAnimationFrame(frame); };

  const onScroll = () => {
    scroll = scrollY;
    const leap = Math.abs(scroll - shown) > H * 1.5; // a jump, not a scroll: go straight there
    if (leap) shown = scroll;
    if (leap || !drawn) spin?.jump(aim()); else spin?.set(aim());
    request();
  };
  const onPointer = e => {
    if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('reading')) return;
    lean.tx = e.clientX / W * 2 - 1; lean.ty = e.clientY / H * 2 - 1;
    if (scroll < H || scroll > page - H * 2) request();
  };
  // This draws once, so a shader failure surfaces here, where the caller can fall back, and before anything listens.
  measure();

  spin?.on('change', request);
  addEventListener('scroll', onScroll, { passive: true });
  if (!still) addEventListener('pointermove', onPointer, { passive: true });
  const watcher = new ResizeObserver(measure);
  watcher.observe(document.documentElement);
  // Neither of these changes the size of the page. Phones are left out: their toolbar changes the height all the time.
  addEventListener('resize', () => { if (wide.matches && innerHeight !== H) measure(); });
  const watchDensity = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { measure(); watchDensity(); }, { once: true });
  watchDensity();
  canvas.addEventListener('webglcontextlost', () => { canvas.dispatchEvent(new CustomEvent('stagelost', { bubbles: true })); });

  return {
    measure,
    theme(isDark) { lightTo = isDark ? 1 : 0; request(); },
    inspect(on) { openTo = on ? 1 : 0; request(); },
    onFrame(f) { listeners.add(f); request(); },
    play(onReveal, onDone) { intro = { t: 0, rate: 1, told: false, onReveal, onDone }; active = null; last = 0; request(); },
    skip(within = .28) { if (intro && intro.rate === 1) { intro.rate = Math.max(1, (INTRO.length - intro.t) / within); request(); } },
    /* Holds the opening at one moment, for tests and for looking at a single frame. */
    hold(t) { intro = { t, rate: 0, told: true, onReveal() {}, onDone() {} }; active = null; last = 0; request(); },
    get playing() { return !!intro; },
  };
}
