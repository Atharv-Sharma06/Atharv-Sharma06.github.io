/* Stage: a small WebGL renderer for the site's one motif, a glass spiral with a
   copper inner rail, and the four-layer AS signature that sits in front of it.

   No library and no clock. The caller sets a state object and asks for a frame,
   so nothing is drawn while the page is still. */

const INNER = .3; // the spiral's inner edge; the outer one is at 1

const VERT_COMMON = `
precision highp float;
const float INNER = ${INNER.toFixed(2)};
uniform vec2 uRes;      // canvas size, css px
uniform vec3 uPlace;    // centre x, centre y, px per unit
uniform float uRoll;    // turns the picture in the plane of the screen
uniform float uCam;     // camera distance in units; a long lens, so little distortion
vec4 project(vec3 p){
  float rc = cos(uRoll), rs = sin(uRoll);
  p.xy = vec2(rc * p.x - rs * p.y, rs * p.x + rc * p.y);
  float w = 1.0 - p.z / uCam;
  vec2 px = uPlace.xy + vec2(p.x, -p.y) * uPlace.z / w;
  vec2 ndc = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);
  return vec4(ndc * w, -p.z / 12.0 * w, w);
}
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
`;

/* Studio lighting: one large softbox, one strip, a dim floor. Every material
   reflects the same room, which is what makes them read as one object. */
const FRAG_ENV = `
precision highp float;
uniform float uDark;     // 0 light theme, 1 dark theme
uniform float uExposure;
uniform float uSweep;    // turns the softbox around the object
uniform float uCam;
float box(vec2 q, vec2 h, float e){ vec2 d = smoothstep(h + e, h - e, abs(q)); return d.x * d.y; }
vec3 env(vec3 r, float rough){
  float c = cos(uSweep), s = sin(uSweep);
  r.xz = vec2(c * r.x + s * r.z, -s * r.x + c * r.z);
  float up = r.y * .5 + .5;
  vec3 floorC = mix(vec3(.30,.345,.35), vec3(.030,.046,.052), uDark);
  vec3 skyC   = mix(vec3(.74,.785,.785), vec3(.190,.255,.265), uDark);
  vec3 col = mix(floorC, skyC, smoothstep(.10, .86, up));
  float e = .06 + rough * .70;
  vec3 k = normalize(vec3(-.46, .66, .60));
  vec3 kx = normalize(cross(vec3(0.,1.,0.), k)), ky = cross(k, kx);
  float kd = dot(r, k);
  float key = kd > .02 ? box(vec2(dot(r,kx), dot(r,ky)) / kd, vec2(.70,.40), e) : 0.;
  col += key * mix(vec3(.46,.45,.42), vec3(.92,.94,.90), uDark) * (1. - rough * .30);
  vec3 f = normalize(vec3(.86, .16, .42));
  vec3 fx = normalize(cross(vec3(0.,1.,0.), f)), fy = cross(f, fx);
  float fd = dot(r, f);
  if (fd > .02) col += box(vec2(dot(r,fx), dot(r,fy)) / fd, vec2(.13,1.15), e * .7) * mix(vec3(.42,.46,.46), vec3(.72,.86,.88), uDark) * (1. - rough * .4);
  // a flag (black card) low on the left gives metal its dark band
  vec3 g = normalize(vec3(-.62, -.34, .70));
  col *= 1. - .60 * smoothstep(.70 - rough * .3, .96, dot(r, g)) * mix(1., .4, uDark);
  return col;
}
// Reflection seen from point p, so flat faces pick up a gradient instead of one tone.
vec3 mirror(vec3 p, vec3 n, float near){
  vec3 v = normalize(vec3(p.xy, p.z - uCam));
  return normalize(reflect(v, n) + vec3(p.xy, p.z) * near);
}
vec3 tone(vec3 c){ c *= uExposure; return c * (1. + c * .10) / (1. + c * .28) * 1.06; }
`;

const RIBBON_VERT = VERT_COMMON + `
attribute vec2 aP;          // t along the axis 0..1, s across the ribbon 0..1
uniform float uPhase, uTilt, uHalf, uTurns;
uniform vec2 uGrow;         // how far the spiral has unfurled below and above centre
uniform float uTip;         // height of its lower end
varying vec3 vN, vP; varying float vS, vT, vY;
void main(){
  float y = (aP.x * 2. - 1.) * uHalf;
  float open = y < 0. ? uGrow.x : uGrow.y;
  // The leading edge narrows to a point while the spiral is unfurling.
  float lead = min(clamp((open * (uHalf + .6) - abs(y)) / .6, 0., 1.), clamp((y - uTip) / 1.8, 0., 1.));
  lead = lead * lead * (3. - 2. * lead);
  float k = uTurns * 6.2831853 / (2. * uHalf);
  float a = y * k + uPhase;
  float r = INNER + aP.y * (1. - INNER) * lead;
  // A shallow dish across the ribbon turns a flat strip into something that catches light.
  float dish = .11 * sin(aP.y * 3.14159);
  vec3 dir = vec3(sin(a), 0., cos(a));
  vec3 p = dir * r + vec3(0., y + dish, 0.);
  vec3 dT = vec3(cos(a) * r * k, 1., -sin(a) * r * k);
  vec3 dS = dir * (1. - INNER) + vec3(0., .11 * 3.14159 * cos(aP.y * 3.14159), 0.);
  vec3 n = normalize(cross(dT, dS));
  p.yz = rot(uTilt) * p.yz; n.yz = rot(uTilt) * n.yz;
  vN = n; vP = p; vS = aP.y; vT = lead; vY = y;
  gl_Position = project(p);
}`;

const RIBBON_FRAG = FRAG_ENV + `
varying vec3 vN, vP; varying float vS, vT, vY;
uniform float uSide, uAlpha, uHalf;
uniform vec4 uShade;    // stack centre (units, ribbon space) xy, radius, strength
uniform vec2 uFade;     // soft fade length at the ends, in units
void main(){
  if (vT < .004) discard;
  if (uSide * vP.z < 0.) discard;
  vec3 n = normalize(vN); if (n.z < 0.) n = -n;
  float nv = clamp(n.z, 0., 1.);
  float fres = .10 + .90 * pow(1. - nv, 2.8);
  vec3 refl = env(mirror(vP, n, .20), .04);
  // Glass is darker where you look through more of it.
  float path = 1. - exp(-.44 / max(nv, .13));
  vec3 thin = mix(vec3(.62,.79,.79), vec3(.24,.42,.44), uDark);
  vec3 deep = mix(vec3(.10,.27,.30), vec3(.045,.115,.130), uDark);
  vec3 body = mix(thin, deep, path);
  body *= .74 + .42 * smoothstep(-1.1, 1.1, vP.z);
  // the far wall of the glass reflects the room once more, dimmer and turned
  vec3 inner = env(mirror(vP * 1.4, normalize(vec3(-n.x, n.y * .6, n.z)), .16), .25);
  vec3 col = body * mix(1., 1.25, uDark) + refl * fres * mix(1.0, 1.35, uDark) + inner * mix(.10, .16, uDark);
  // polished outer edge
  float edge = smoothstep(.93, .995, vS);
  col += edge * mix(vec3(.30), vec3(.34,.46,.47), uDark);
  float lum = dot(refl, vec3(.33));
  float a = mix(.30, .92, path) + fres * lum * .55;
  a = clamp(a + edge * .3, 0., .97) * mix(.62, 1., smoothstep(-1., .5, vP.z));
  // The signature casts a soft shadow on the glass behind it.
  vec2 q = (vP.xy - uShade.xy) / uShade.z;
  float sh = uShade.w * exp(-dot(q, q) * 1.15);
  col *= 1. - .55 * sh;
  float ends = smoothstep(0., uFade.x, uHalf - vY) * smoothstep(0., uFade.y, uHalf + vY);
  a *= uAlpha * ends * vT;
  gl_FragColor = vec4(tone(col) * a, a);
}`;

/* A rail is a thin tube that follows one edge of the ribbon. */
const RAIL_VERT = VERT_COMMON + `
attribute vec2 aP;          // t along 0..1, angle around the tube 0..1
uniform float uPhase, uTilt, uHalf, uTurns, uRadius, uTube;
uniform vec2 uGrow; uniform float uTip;
varying vec3 vN, vP; varying float vT, vY;
void main(){
  float y = (aP.x * 2. - 1.) * uHalf;
  float open = y < 0. ? uGrow.x : uGrow.y;
  float lead = min(clamp((open * (uHalf + .6) - abs(y)) / .6, 0., 1.), clamp((y - uTip) / 1.8, 0., 1.));
  float k = uTurns * 6.2831853 / (2. * uHalf);
  float a = y * k + uPhase;
  // Where the glass narrows to its tip, the rail on its outer edge comes in with it.
  float r = mix(min(uRadius, INNER), uRadius, lead * lead * (3. - 2. * lead));
  vec3 dir = vec3(sin(a), 0., cos(a));
  vec3 tan_ = normalize(vec3(cos(a) * r * k, 1., -sin(a) * r * k));
  vec3 bin = normalize(cross(tan_, dir));
  float b = aP.y * 6.2831853;
  vec3 n = dir * cos(b) + bin * sin(b);
  vec3 p = dir * r + vec3(0., y, 0.) + n * uTube * lead;
  p.yz = rot(uTilt) * p.yz; n.yz = rot(uTilt) * n.yz;
  vN = n; vP = p; vT = lead; vY = y;
  gl_Position = project(p);
}`;

const RAIL_FRAG = FRAG_ENV + `
varying vec3 vN, vP; varying float vT, vY;
uniform vec3 uMetal; uniform float uAlpha, uHalf, uSide, uRadius;
uniform vec2 uFade; uniform vec4 uShade;
void main(){
  // The near half starts a little early and fades in, so the rail doesn't jump in front of the glass from one pixel to the next.
  float near = uSide < 0. ? step(vP.z, 0.) : smoothstep(-.45, -.13, vP.z / uRadius);
  if (vT < .02 || near == 0.) discard;
  vec3 n = normalize(vN);
  vec3 col = uMetal * env(mirror(vP, n, .10), .22) * 1.12 + uMetal * .10;
  col *= .72 + .34 * smoothstep(-1., 1., vP.z);
  vec2 q = (vP.xy - uShade.xy) / uShade.z;
  col *= 1. - .5 * uShade.w * exp(-dot(q, q) * 1.15);
  float a = uAlpha * vT * near * smoothstep(0., uFade.x, uHalf - vY) * smoothstep(0., uFade.y, uHalf + vY);
  gl_FragColor = vec4(tone(col) * a, a);
}`;

const SLAB_VERT = VERT_COMMON + `
attribute vec3 aPos, aNor; attribute vec2 aUv;
uniform vec2 uPose;         // pitch, yaw
uniform vec4 uLayer;        // y offset, thickness, extra yaw, size
varying vec3 vN; varying vec2 vUv, vRim; varying vec3 vL; varying vec3 vP; varying vec3 vT; varying float vUp;
void main(){
  vUp = aNor.y; vRim = aNor.xz;
  vec3 t = vec3(1., 0., 0.);
  t.xz = rot(uPose.y + uLayer.z) * t.xz; t.yz = rot(uPose.x) * t.yz; vT = t;
  vec3 p = vec3(aPos.x * uLayer.w, aPos.y * uLayer.y + uLayer.x, aPos.z * uLayer.w);
  vec3 n = aNor;
  p.xz = rot(uPose.y + uLayer.z) * p.xz; n.xz = rot(uPose.y + uLayer.z) * n.xz;
  p.yz = rot(uPose.x) * p.yz; n.yz = rot(uPose.x) * n.yz;
  vN = n; vUv = aUv; vL = aPos; vP = p;
  gl_Position = project(p + vec3(0., 0., 2.4));
}`;

const SLAB_FRAG = `#extension GL_OES_standard_derivatives : enable
` + FRAG_ENV + `
varying vec3 vN; varying vec2 vUv, vRim; varying vec3 vL; varying vec3 vP; varying vec3 vT; varying float vUp;
uniform vec3 uMetal; uniform float uKind, uAlpha, uInk, uRough, uSideLight;
uniform sampler2D uArt;
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
// What the polished side of a layer reflects as you go round it: a tall lamp with a black card beside it,
// a glint on the near corner and a softer window on the left.
float spot(float a, float at, float half_, float soft){ return 1. - smoothstep(half_, half_ + soft, abs(a - at)); }
float wall(float a){
  float v = mix(.46, .20, smoothstep(.12, .80, a));
  v = mix(v, .05, spot(a, -.44, .05, .17));
  v = mix(v, 1.30, spot(a, -.10, .07, .17));
  v = mix(v, .92, spot(a, -1.42, .16, .40));
  return mix(v, .74, spot(a, -3.05, .20, .55));
}
float streak(float x){ float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
void main(){
  vec3 n = normalize(vN);
  float top = smoothstep(.93, .999, vL.y) * step(.5, uKind);
  float face = smoothstep(.985, 1., abs(vL.y));
  vec3 art = texture2D(uArt, vUv).rgb;
  // Brushed grain on the flat faces: tiny tilts of the normal along one direction.
  float g = streak(vUv.y * 420.) * .6 + streak(vUv.y * 1130.) * .4 - .5;
  float px = length(vec2(dFdx(vUv.y), dFdy(vUv.y))) * 420.;
  g *= face * (1. - smoothstep(.4, 1.4, px));
  n = normalize(n + vec3(0., g * .10, g * .05));
  vec3 r = mirror(vP, n, .27);
  float nv = clamp(n.z, 0., 1.);
  float fres = pow(1. - nv, 4.);
  vec3 col;
  float a = uAlpha;
  if (uKind > 1.5) {                     // glass layer
    vec3 body = mix(mix(vec3(.72,.86,.86), vec3(.32,.55,.57), uDark), vec3(.14,.30,.32), .30 + .4 * (1. - face));
    col = body * .86 + env(r, .05) * (.12 + .88 * fres) * .9;
    a *= .84;
  } else {
    col = uMetal * (env(r, uRough) * 1.06 + mix(.0, .17, uDark) * (.35 + .65 * top)) + mix(vec3(.015), env(r, uRough) * .5, fres);
    // Brushed steel spreads a highlight across the grain; that band is what reads as metal.
    vec3 L = normalize(vec3(-.35 + sin(uSweep) * 2.6, 2.6, 3.4) - vP);
    float th = dot(normalize(vT + vec3(0., g * .05, 0.)), normalize(L + vec3(0., 0., 1.)));
    float band = pow(max(0., 1. - th * th), mix(9., 20., uDark)) * face * step(0., n.z);
    col += vec3(.86,.85,.82) * uMetal * band * mix(.62, .50, uDark) * (.86 + g * .30);
    if (top > .5) {
      // engraving: ink fills the mark, fine rules sit in the metal, one copper dot
      vec3 ink = mix(vec3(.045,.075,.080), vec3(.030,.046,.050), uDark) + env(r, .5) * .05;
      vec3 cu = mix(vec3(.80,.33,.17), vec3(.78,.38,.24), uDark) * (mix(.50, .78, uDark) + env(r, .35) * .72);
      col = mix(col, col * .60, art.b * .75);
      col = mix(col, ink, art.r * uInk);
      col = mix(col, cu, art.g * uInk);
    }
  }
  // Along the far edge the wall turns away; what little of it still lands in an edge pixel would show as a dark speck.
  float side = (1. - smoothstep(.30, .80, vUp)) * smoothstep(0., .1, normalize(vN).z);
  if (side > 0.) {
    float v = wall(atan(vRim.x, vRim.y) + .9 * atan(vL.x, vL.z) + uSweep * .5) * mix(1., .82, uDark);
    vec3 edge = uKind > 1.5
      ? mix(vec3(.50,.70,.72), vec3(.86,.96,.96), v * .8)
      : mix(pow(uMetal, vec3(1.55)), uMetal, smoothstep(.45, 1.1, v)) * (.10 + v) * uSideLight;
    edge *= mix(.34, 1., smoothstep(-.95, -.35, vUp));   // the seam below each layer stays dark
    col = mix(col, edge, side);
    a = mix(a, uAlpha, side);
  }
  // The rolled upper edge of every layer catches the softbox above.
  col += (uMetal * .5 + .3) * smoothstep(.40, .66, vUp) * (1. - smoothstep(.90, .995, vUp)) * mix(.62, .5, uDark);
  gl_FragColor = vec4(tone(col) * a, a);
}`;

/* Soft shadow the signature throws on the page behind it. */
const SHADOW_VERT = VERT_COMMON + `
attribute vec2 aP; uniform vec4 uShadow; varying vec2 vQ;
void main(){ vQ = aP; gl_Position = project(vec3(aP * uShadow.zw + uShadow.xy, -3.)); }`;
const SHADOW_FRAG = `precision highp float; varying vec2 vQ; uniform float uAlpha;
void main(){ float d = dot(vQ, vQ); float a = uAlpha * exp(-d * 3.4) * smoothstep(1., .7, d);
  a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 128. * step(.004, a); gl_FragColor = vec4(vec3(.05,.09,.10) * a, a); }`;

const program = (gl, vs, fs) => {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return p;
};
const finish = (gl, p) => {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n');
    throw new Error('stage: ' + gl.getProgramInfoLog(p) + logs);
  }
  const u = {}, a = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const n = gl.getActiveUniform(p, i).name;
    u[n] = gl.getUniformLocation(p, n);
  }
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {
    const n = gl.getActiveAttrib(p, i).name;
    a[n] = gl.getAttribLocation(p, n);
  }
  return { p, u, a };
};

const grid = (nx, ny) => {
  const v = new Float32Array((nx + 1) * (ny + 1) * 2), ix = new Uint16Array(nx * ny * 6);
  let o = 0;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { v[o++] = i / nx; v[o++] = j / ny; }
  o = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const a = i * (ny + 1) + j, b = a + ny + 1;
    ix.set([a, b, a + 1, a + 1, b, b + 1], o); o += 6;
  }
  return { v, ix };
};

/* Rounded-square plate with a rolled edge. Position y runs -1 (bottom) to 1 (top). */
const slab = () => {
  const R = .22, SEG = 10, B = 5, BEVEL = .042, pts = [];
  for (let c = 0; c < 4; c++) for (let i = 0; i <= SEG; i++) {
    const a = (c + i / SEG) * Math.PI / 2;
    const cx = [1, -1, -1, 1][c] * (1 - R), cz = [1, 1, -1, -1][c] * (1 - R);
    pts.push([cx, cz, Math.cos(a), Math.sin(a)]);
  }
  const rings = [];
  for (let i = 0; i <= B; i++) { const a = -Math.PI / 2 + i / B * Math.PI / 2; rings.push([Math.sin(a), Math.cos(a), -1]); }
  for (let i = 0; i <= B; i++) { const a = i / B * Math.PI / 2; rings.push([Math.sin(a), Math.cos(a), 1]); }
  const v = [], ix = [], n = pts.length;
  for (const [up, out, side] of rings) for (const [cx, cz, nx, nz] of pts) {
    const r = R - BEVEL + BEVEL * out, y = side * .42 + up * .58;
    const x = cx + nx * r, z = cz + nz * r;
    v.push(x, y, z, nx * out, up, nz * out, x * .5 + .5, z * .5 + .5);
  }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n;
    ix.push(a, b, a + n, b, b + n, a + n);
  }
  for (const [k, y] of [[0, -1], [rings.length - 1, 1]]) {
    const c = v.length / 8;
    v.push(0, y, 0, 0, y, 0, .5, .5);
    const start = v.length / 8;
    for (let i = 0; i < n; i++) { const q = (k * n + i) * 8; v.push(v[q], y, v[q + 2], 0, y, 0, v[q + 6], v[q + 7]); }
    for (let i = 0; i < n; i++) ix.push(c, start + (i + (y < 0)) % n, start + (i + (y > 0)) % n);
  }
  return { v: new Float32Array(v), ix: new Uint16Array(ix) };
};

/* The engraved face. Red: ink. Green: copper. Blue: fine rules. */
const engraving = () => {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'lighter';
  g.setTransform(S / 286, 0, 0, S / 286, S / 2, S / 2);
  g.strokeStyle = '#00f'; g.lineWidth = .9;
  for (const [h, r] of [[131, 24], [126.5, 21]]) { g.beginPath(); g.roundRect(-h, -h, h * 2, h * 2, r); g.stroke(); }
  g.lineWidth = 1.2; g.beginPath();
  for (let i = 0; i < 39; i++) { const x = -95 + i * 5; g.moveTo(x, 107); g.lineTo(x, 107 + (i % 5 ? 2.8 : 5.4)); }
  g.stroke();
  g.fillStyle = '#00f';
  for (const [x, y] of [[-109, -108], [109, 108]]) { g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.fill(); }
  g.transform(1, 0, 0, 1, -117, -64); g.scale(.89, .89);
  g.fillStyle = '#f00';
  g.fill(new Path2D('M14 114 56 26h17l42 88H95L85 92H43l-10 22Zm36-38h28L64 45Z'), 'evenodd');
  g.fill(new Path2D('M204 39 192 51c-7-7-16-11-27-11-12 0-19 4-19 11 0 6 6 10 21 13 26 5 39 13 39 28 0 16-15 26-38 26-19 0-35-6-45-18l12-12c8 9 19 14 34 14 12 0 20-4 20-11 0-6-7-10-23-13-25-5-37-12-37-27 0-16 15-27 36-27 16 0 30 5 39 15Z'));
  g.fillStyle = '#0f0';
  g.beginPath(); g.arc(229, 105, 9, 0, 7); g.fill();
  return c;
};

export const STEEL = [.84, .87, .87], GUNMETAL = [.30, .345, .355], COPPER = [.93, .49, .30], SILVER = [.80, .90, .90];

/* Without a graphics chip every frame would hold up the page, so those machines get still pictures.
   Browsers have an option to refuse such a context, but not all of them honour it. */
const isSoftware = gl => {
  const name = gl.getParameter(gl.RENDERER), info = /^webkit/i.test(name) && gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : name);
};

export function createStage(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'default', failIfMajorPerformanceCaveat: true });
  if (!gl || isSoftware(gl)) return null;
  gl.getExtension('OES_standard_derivatives');
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const pending = [
    program(gl, RIBBON_VERT, RIBBON_FRAG), program(gl, RAIL_VERT, RAIL_FRAG),
    program(gl, SLAB_VERT, SLAB_FRAG), program(gl, SHADOW_VERT, SHADOW_FRAG),
  ];
  let ribbon, rail, plate, shadow, W = 1, H = 1;
  const buf = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
  const mesh = m => ({ v: buf(m.v), i: buf(m.ix, gl.ELEMENT_ARRAY_BUFFER), n: m.ix.length });
  const meshes = { ribbon: mesh(grid(420, 12)), rail: mesh(grid(420, 8)), slab: mesh(slab()), quad: mesh(grid(1, 1)) };
  const quadV = new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]);
  meshes.quad.v = buf(quadV);

  const art = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, art);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, engraving());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const use = (prog, m, attrs, stride) => {
    gl.useProgram(prog.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
    for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i);
    for (const [name, size, off] of attrs) {
      const loc = prog.a[name];
      if (loc === undefined || loc < 0) continue;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off);
    }
  };
  const lights = (u, s) => {
    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uDark, s.dark);
    gl.uniform1f(u.uExposure, s.exposure);
    gl.uniform1f(u.uSweep, s.sweep);
  };

  const resize = (w, h, dpr) => {
    W = w; H = h;
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    gl.viewport(0, 0, bw, bh);
  };

  const spiralUniforms = (u, s) => {
    const r = s.spiral;
    lights(u, s);
    gl.uniform3f(u.uPlace, r.x, r.y, r.unit);
    gl.uniform1f(u.uRoll, r.roll || 0);
    gl.uniform1f(u.uCam, Math.max(11, r.half * 2.8));
    gl.uniform1f(u.uPhase, r.phase);
    gl.uniform1f(u.uTilt, r.tilt);
    gl.uniform1f(u.uHalf, r.half);
    gl.uniform1f(u.uTurns, r.turns);
    gl.uniform2f(u.uGrow, r.grow, r.grow);
    gl.uniform1f(u.uTip, r.tip ?? -r.half - 2);
    gl.uniform1f(u.uAlpha, r.alpha);
    const [top, bottom] = [].concat(r.fade, r.fade);
    gl.uniform2f(u.uFade, top, bottom);
    const k = s.stack;
    gl.uniform4f(u.uShade, (k.x - r.x) / r.unit, -(k.y - r.y) / r.unit - .1, k.unit / r.unit * 1.5, k.alpha * .9);
  };
  const drawRail = (s, side, radius, tube, metal) => {
    use(rail, meshes.rail, [['aP', 2, 0]], 8);
    const u = rail.u;
    spiralUniforms(u, s);
    gl.uniform1f(u.uRadius, radius); gl.uniform1f(u.uTube, tube);
    gl.uniform3fv(u.uMetal, metal); gl.uniform1f(u.uSide, side);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.drawElements(gl.TRIANGLES, meshes.rail.n, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.CULL_FACE);
  };
  const drawRibbon = (s, side) => {
    use(ribbon, meshes.ribbon, [['aP', 2, 0]], 8);
    const u = ribbon.u;
    spiralUniforms(u, s);
    gl.uniform1f(u.uSide, side);
    gl.drawElements(gl.TRIANGLES, meshes.ribbon.n, gl.UNSIGNED_SHORT, 0);
  };

  const render = s => {
    if (!ribbon) [ribbon, rail, plate, shadow] = pending.map(p => finish(gl, p));
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (s.spiral.alpha > .003 && s.spiral.grow > 0) {
      // Far half first, then the shaft side, then the near half: enough order for one spiral.
      for (const side of [-1, 1]) {
        if (side < 0) drawRail(s, side, 1, Math.max(.011, .7 / s.spiral.unit), SILVER);
        drawRibbon(s, side);
        drawRail(s, side, INNER, Math.max(.030, 1.5 / s.spiral.unit), COPPER);
        if (side > 0) drawRail(s, side, 1, Math.max(.011, .7 / s.spiral.unit), SILVER);
      }
    }
    const k = s.stack;
    if (k.alpha > .003) {
      use(shadow, meshes.quad, [['aP', 2, 0]], 8);
      gl.uniform2f(shadow.u.uRes, W, H);
      gl.uniform3f(shadow.u.uPlace, k.x, k.y, k.unit);
      gl.uniform1f(shadow.u.uCam, 11);
      gl.uniform4f(shadow.u.uShadow, .15, -1.5 - k.spread * .5, 2.5, 1.35);
      gl.uniform1f(shadow.u.uAlpha, k.alpha * k.shadow * .34 * (1 - s.dark)); // a dark page has nothing to cast onto
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);

      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      use(plate, meshes.slab, [['aPos', 3, 0], ['aNor', 3, 12], ['aUv', 2, 24]], 32);
      const u = plate.u;
      lights(u, s);
      gl.uniform1f(u.uDark, s.dark * .4); // the signature keeps its own light in a dark room
      gl.uniform3f(u.uPlace, k.x, k.y, k.unit);
      gl.uniform1f(u.uCam, 11);
      gl.uniform2f(u.uPose, k.pitch, k.yaw);
      gl.uniform1i(u.uArt, 0);
      gl.uniform1f(u.uInk, k.ink);
      for (const l of k.layers) {
        if (l.alpha <= .003) continue;
        gl.uniform4f(u.uLayer, l.y, l.h, l.twist, l.size || 1);
        gl.uniform3fv(u.uMetal, l.metal);
        gl.uniform1f(u.uKind, l.kind);
        gl.uniform1f(u.uRough, l.rough);
        gl.uniform1f(u.uSideLight, l.side);
        gl.uniform1f(u.uAlpha, l.alpha * k.alpha);
        gl.drawElements(gl.TRIANGLES, meshes.slab.n, gl.UNSIGNED_SHORT, 0);
      }
    }
  };
  /* Some drivers take a while to build shaders. Asking now and then keeps the page responsive meanwhile. */
  const ready = () => new Promise(done => {
    const began = performance.now();
    const ask = () => {
      if (!parallel || performance.now() - began > 2000 || pending.every(p => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) done();
      else setTimeout(ask, 12);
    };
    ask();
  });
  return { render, resize, ready };
}

/* Where the right-hand corner of a layer lands on the canvas, in css px: the projection of SLAB_VERT. */
export const cornerOf = (k, l) => {
  const reach = .936 * l.size, a = k.yaw + l.twist, x = reach * (Math.cos(a) - Math.sin(a)), z = reach * (Math.cos(a) + Math.sin(a));
  const near = 1 - (Math.sin(k.pitch) * l.y + Math.cos(k.pitch) * z + 2.4) / 11;
  return [k.x + x * k.unit / near, k.y - (Math.cos(k.pitch) * l.y - Math.sin(k.pitch) * z) * k.unit / near];
};

/* Bottom to top. `rest` is where a layer sits when the signature is closed. */
export const LAYERS = [
  { rest: -.335, h: .078, metal: GUNMETAL, kind: 0, rough: .24, side: 1.5 },
  { rest: -.150, h: .044, metal: COPPER, kind: 0, rough: .14, side: 1.08 },
  { rest: .005, h: .050, metal: STEEL, kind: 2, rough: .05, side: 1 },
  { rest: .180, h: .064, metal: STEEL, kind: 1, rough: .26, side: .92 },
];
