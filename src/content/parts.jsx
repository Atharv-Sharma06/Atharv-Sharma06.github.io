/* Pieces the case studies and research pages are written with.
   The same components are rendered to static HTML at build time and shown in
   the homepage's reader, which swaps in animated ones through `Kit`. */

import { createContext, useContext, useEffect, useRef } from 'react';

const Part = ({ as: Tag = 'div', order, ...rest }) => <Tag {...rest} />;
const Rail = ({ items }) => (
  <nav className="rail" aria-label="On this page"><ol>{items.map(([id, title]) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ol></nav>
);
/* level: heading level of the title. mount(box, name): starts a demo, returns its cleanup. */
export const Kit = createContext({ level: 1, Part, Rail, mount: null });

export function Heading({ up = 0, ...rest }) {
  const Tag = `h${useContext(Kit).level + up}`;
  return <Tag {...rest} />;
}

/* Keeps names that could break in the middle on one line. */
const NAMES = /(GPT-4o mini|yare-doctor|TF-IDF|S&P 500)/;
export const keep = text => typeof text !== 'string' ? text : text.split(NAMES).map((s, i) => i % 2 ? <span key={i} className="nb">{s}</span> : s);

export const Ext = ({ href, children }) => <a className="link ext" href={href} target="_blank" rel="noopener"><span>{keep(children)}</span><span className="sr"> (new tab)</span></a>;

/* Short titled paragraphs, for decisions and problems. */
export const Points = ({ items }) => (
  <div className="points">
    {items.map(([title, body]) => <div key={title}><Heading up={2} className="point-title">{title}</Heading><p>{keep(body)}</p></div>)}
  </div>
);

export const Steps = ({ items }) => (
  <div className="steps-box"><ol className="steps">{items.map(([title, body]) => <li key={title}><b>{title}</b><p>{keep(body)}</p></li>)}</ol></div>
);

/* A working demo from widgets.js, mounted in the browser. */
export function Demo({ name }) {
  const { mount } = useContext(Kit), box = useRef(null);
  useEffect(() => mount?.(box.current, name), [mount, name]);
  return <div className="demo" data-demo={name} ref={box} dangerouslySetInnerHTML={{ __html: '<p class="demo-off">This part needs JavaScript to run.</p>' }} />;
}

/* ── MathScan: the real app ── */
export const Screens = () => (
  <figure className="screens">
    <img src="/assets/mathscan/home.webp" width="720" height="1154" loading="lazy" decoding="async" alt="The home screen. Below the name, MathScan AI, are two buttons: Scan Problem and Upload from Gallery." />
    <img src="/assets/mathscan/worksheets.webp" width="720" height="1154" loading="lazy" decoding="async" alt="The worksheet maker. It asks for a topic, a grade level, a difficulty, the number of problems and a type." />
    <figcaption>Two of the screens in the app’s App Store listing, cropped: the home screen on an iPad and the worksheet maker on an iPhone.</figcaption>
  </figure>
);

/* ── MathScan: one photo in, one record out ── */
export const Record = () => (
  <figure className="record">
    <div className="record-photo" role="img" aria-label="A photo of handwritten work: 3x + 5 = 20, then 3x = 15, then x = 3.">
      <i /><i /><i /><i />
      <span className="hand">3x + 5 = 20</span><span className="hand">3x = 15</span><span className="hand">x = 3</span>
    </div>
    <p className="record-ask">One request to GPT-4o mini</p>
    <dl className="record-fields">
      <div><dt>Problem</dt><dd>3x + 5 = 20</dd></div>
      <div><dt>Student’s answer</dt><dd>x = 3</dd></div>
      <div className="right"><dt>Correct answer</dt><dd>x = 5</dd></div>
      <div><dt>Verdict</dt><dd>Wrong</dd></div>
      <div><dt>Explanation</dt><dd>15 divided by 3 is 5.</dd></div>
      <div><dt>Steps</dt><dd>Subtract 5 from both sides. Divide both sides by 3.</dd></div>
      <div><dt>Type</dt><dd>Algebra</dd></div>
      <div><dt>Confidence</dt><dd>0 to 100, the model’s own estimate</dd></div>
    </dl>
    <figcaption>The fields the app asks for, with values written for this page. They aren’t output from the app.</figcaption>
  </figure>
);

/* ── VEX: where the pin is pulled in ── */
const Drum = ({ cx, cy, r, n, turn }) => {
  const at = (a, d) => `${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`;
  const ring = (count, from, to, shift = 0) => Array.from({ length: count }, (_, i) => i / count * 2 * Math.PI + shift).map(a => `M${at(a, from)}L${at(a, to)}`).join('');
  return (
    <g className="nip-drum" style={{ transformOrigin: `${cx}px ${cy}px`, '--turn': turn }}>
      <path d={ring(n, r * .72, r - 7)} className="vd-fingers" />
      <circle cx={cx} cy={cy} r={r * .8} className="vd-disc" /><path d={ring(6, r * .5, r * .5, .3)} className="vd-disc-holes" strokeWidth={r * .17} />
      <circle cx={cx} cy={cy} r={r * .24} className="vd-hub" /><rect x={cx - r * .12} y={cy - r * .12} width={r * .24} height={r * .24} rx="3" className="vd-axle" />
    </g>
  );
};
export const Nip = () => (
  <figure className="nip">
    <svg viewBox="60 -26 560 552" role="img" aria-label="Close-up of the two drums. The upper one turns counter-clockwise and the lower one clockwise. At the gap between them both surfaces move the same way, into the robot, and the pin is drawn through.">
      <defs>
        <linearGradient id="nip-copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2b894" /><stop offset=".4" stopColor="#c06a43" /><stop offset="1" stopColor="#7b3a21" /></linearGradient>
        <marker id="nip-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" className="vd-copperfill" /></marker>
      </defs>
      <g className="nip-pin"><rect x="92" y="262" width="250" height="78" rx="39" fill="url(#nip-copper)" /><path d="M150 262V340M284 262V340" stroke="#5e2a16" strokeWidth="4" opacity=".6" /><path d="M128 279H306" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".45" /></g>
      <Drum cx={340} cy={140} r={134} n={16} turn="-60deg" />
      <Drum cx={340} cy={424} r={92} n={12} turn="87deg" />
      <path d="M470 60A154 154 0 0 0 214 52" className="nip-turn" markerEnd="url(#nip-head)" />
      <path d="M236 470A112 112 0 0 1 238 376" className="nip-turn" markerEnd="url(#nip-head)" />
      <path d="M380 301H560" className="nip-in" markerEnd="url(#nip-head)" />
      <text x="572" y="307" className="nip-text">In</text>
    </svg>
    <figcaption>Drawn to explain the motion. It isn’t to scale.</figcaption>
  </figure>
);

/* ── QuantifyAI: where a number comes from ── */
export const Pipeline = () => (
  <figure className="pipeline">
    <ol>
      <li><b>Price history</b><p>Four sources, asked at the same time. Each has four seconds.</p>
        <ul><li>Yahoo Finance library</li><li>Yahoo Finance, direct</li><li>Stooq</li><li>Twelve Data</li></ul></li>
      <li><b>Measurements</b><p>Volatility (how much the price swings), Sharpe ratio (return for the risk taken), maximum drawdown (the largest fall from a peak), RSI (how fast it has risen or fallen lately) and moving averages. All of it is calculated in code.</p></li>
      <li><b>Score</b><p>Rules add to or take from 50. The result stays between 5 and 95.</p></li>
      <li><b>Explanation</b><p>{keep('GPT-4o mini puts the numbers into plain English. Without it, the rules write a shorter version.')}</p></li>
    </ol>
  </figure>
);

const RULES = [['Total return', 15, 15], ['Sharpe ratio', 15, 15], ['Volatility', 10, 10], ['Trend', 10, 10], ['RSI', 5, 0]];
export const ScoreRules = () => (
  <figure className="rules">
    <table>
      <caption>Points each rule can take from or add to a starting score of 50</caption>
      <thead><tr><th scope="col">Rule</th><th scope="col">Takes up to</th><th scope="col">Adds up to</th></tr></thead>
      <tbody>
        {RULES.map(([name, take, give]) => (
          <tr key={name}><th scope="row">{name}</th>
            <td className="take"><span style={{ '--n': take }}>−{take}</span></td>
            <td className="give"><span style={{ '--n': give }}>{give ? `+${give}` : 0}</span></td></tr>
        ))}
      </tbody>
    </table>
    <figcaption>For example, yearly volatility under 15% adds 10 points and over 50% takes 10 away.</figcaption>
  </figure>
);

/* ── Yare: following a process up to the agent that started it ── */
export const Ancestry = () => (
  <figure className="ancestry">
    <div className="kin">
      <ul>
        <li><b>claude #1</b>
          <ul>
            <li>npm run build
              <ul><li>node, compiling</li></ul></li>
            <li>node, a helper server</li>
          </ul></li>
      </ul>
      <p>All four count toward <b>claude #1</b>.</p>
    </div>
    <div className="kin loose">
      <ul><li>node, a dev server</li></ul>
      <p>Its parent is gone. If it’s busy, it’s listed as <b>detached</b>.</p>
    </div>
    <figcaption>The rule, with made-up processes.</figcaption>
  </figure>
);

/* ── Yare: agent work steps aside while you build ── */
const LANES = [
  ['You', 'Xcode build', [['lane-yours', 34, 70, 'Your build']]],
  ['Claude Code', 'cargo build', [['lane-runs', 0, 34, 'Runs'], ['lane-waits', 34, 70, 'Paused'], ['lane-runs', 70, 92, 'Runs']]],
  ['Codex', 'pytest', [['lane-waits', 48, 70, 'Waits'], ['lane-runs', 70, 100, 'Runs']]],
];
export const Yielding = () => (
  <figure className="yielding">
    <div className="lanes" role="img" aria-label="A timeline. Claude Code is running a build when you start your own. Its build pauses, and a test run from Codex waits. When your build finishes, both go on.">
      {LANES.map(([who, what, spans]) => (
        <div key={who} className="lane">
          <p><b>{who}</b> <span>{what}</span></p>
          <div>{spans.map(([kind, from, to, label]) => <span key={from} className={kind} style={{ '--from': from, '--to': to }}>{label}</span>)}</div>
        </div>
      ))}
    </div>
    <figcaption>The intended behavior, drawn after the illustration on Yare’s site. It isn’t a recording or a benchmark.</figcaption>
  </figure>
);

/* ── Earnings calls: what is compared with what ── */
const Q = [0, 1, 2, 3, 4, 5, 6, 7], qx = i => 44 + i * 78;
export const YearOnYear = () => (
  <figure className="years">
    <svg viewBox="0 0 634 250" role="img" aria-label="Eight quarterly calls across two years. An arc joins each call in the second year to the same quarter a year earlier.">
      {[0, 1, 2, 3].map(i => <path key={i} className={i ? 'arc' : 'arc on'} d={`M${qx(i)} 138C${qx(i) + 40} ${i ? 34 : 8} ${qx(i + 4) - 40} ${i ? 34 : 8} ${qx(i + 4)} 138`} />)}
      {Q.map(i => <circle key={i} cx={qx(i)} cy="150" r="11" className={i % 4 ? 'call' : 'call on'} />)}
      {Q.map(i => <text key={i} x={qx(i)} y="194" textAnchor="middle">Q{i % 4 + 1}</text>)}
      <text x={(qx(0) + qx(3)) / 2} y="238" textAnchor="middle" className="year">One year</text>
      <text x={(qx(4) + qx(7)) / 2} y="238" textAnchor="middle" className="year">The next</text>
    </svg>
    <figcaption>Each call is measured against the same company’s call one year earlier.</figcaption>
  </figure>
);

/* ── Earnings calls: how small an effect a test can detect, and after how long ──
   The paper's formula with the first version's volatility: 2.8 × 16.7% ÷ √months. */
const detectable = years => 2.8 * 16.7 / Math.sqrt(12 * years);
const YEARS = 120, TOP = 8, START = (2.8 * 16.7 / TOP) ** 2 / 12;
const spot = (years, v) => ({ '--x': +(years / YEARS * 100).toFixed(2), '--y': +(v / TOP * 100).toFixed(2) });
const CURVE = Array.from({ length: 48 }, (_, i) => START * (YEARS / START) ** (i / 47)).map(y => [+(y / YEARS * 100).toFixed(2), +(100 - detectable(y) / TOP * 100).toFixed(2)]);
export const PowerCurve = () => (
  <figure className="power">
    <div className="power-plot" role="img" aria-label="Curve of the smallest monthly effect a test like this can reliably detect, by years of data. With the study’s 5 years it is 6 percent. The first estimate, 1.27 percent, lies far below the curve. An effect that small would take 113 years of data.">
      <span className="power-blind" style={{ clipPath: `polygon(0 0,${CURVE.map(([x, y]) => `${x}% ${y}%`).join(',')},100% 100%,0 100%)` }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d={`M${CURVE.map(p => p.join(' ')).join('L')}`} /></svg>
      {[2, 4, 6, 8].map(v => <i key={v} className="power-y" style={spot(0, v)}>{v}%</i>)}
      {[0, 25, 50, 75, 100].map(y => <i key={y} className="power-x" style={spot(y, 0)}>{y}{y === 100 && ' years'}</i>)}
      <span className="power-run" />
      <span className="power-dot" style={spot(5, detectable(5))} /><span className="power-note" style={spot(5, detectable(5))}><b>6%</b> after 5 years</span>
      <span className="power-dot on" style={spot(5, 1.27)} /><span className="power-note on" style={spot(5, 1.27)}><b>1.27%</b> first estimate</span>
      <span className="power-dot" style={spot(113.4, 1.27)} /><span className="power-note end" style={spot(113.4, 1.27)}><b>113 years</b></span>
    </div>
    <figcaption>The smallest monthly effect a test like this can reliably detect, by years of data. Anything in the shaded area is too small. “Reliably” means an 80% chance at the 5% significance level. Calculated as in the paper, from the first version’s returns.</figcaption>
  </figure>
);

/* ── CascadeBench: how often the fault could be found without reading the note ── */
const FOUND = [['Before the redesign', '91'], ['After it, easier level', '36.1'], ['After it, harder level', '35.0']];
export const Shortcut = () => (
  <figure className="shortcut">
    <table role="table">
      <caption>Tasks where a detector that sees only the data finds the faulty readings</caption>
      <thead className="sr"><tr><th scope="col">Version</th><th scope="col">Share of tasks</th></tr></thead>
      <tbody>{FOUND.map(([name, n]) => <tr key={name} role="row"><th scope="row" role="rowheader">{name}</th><td role="cell" style={{ '--n': n }}><i /><b>{n}%</b></td></tr>)}</tbody>
    </table>
    <p className="gate">The dashed line marks the benchmark’s own limit, 50%.</p>
    <figcaption>600 tasks before the redesign and 1,800 at each level after it. Each bar is the best detector the reviewer had at that point. The fault now sits in one of three look-alike sets of readings, so guessing alone finds it about 33% of the time. This measures the benchmark. It says nothing about any AI model.</figcaption>
  </figure>
);

export const Terms = ({ title, items }) => (
  <div className="terms">
    <Heading up={2} className="point-title">{title}</Heading>
    <dl>{items.map(([name, body, sample]) => <div key={name}><dt>{name}</dt><dd>{body}{sample && <q>{sample}</q>}</dd></div>)}</dl>
  </div>
);
