/* One article: opener, the drawing from the homepage, facts, a list of its
   parts, the parts themselves and the way on to the next one. */

import { useContext, useEffect, useRef } from 'react';
import { Ext, Heading, keep, Kit } from './parts.jsx';
import { ORDER, studies } from './studies.jsx';

export const pathOf = id => `/${studies[id].kind}/${id}/`;
export const nextOf = id => ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];

/* The intake drawing doubles as the simulation: these controls drive it (see demos.js). */
const STAGES = [
  ['Pin', 'on the field, in front of the robot.'],
  ['Rubber-band drums', 'spin toward each other and grip the pin.'],
  ['Guide plate', 'curves up behind the drums and steers it.'],
  ['Scoring mechanism', 'is where the pin ends up.'],
];
function Intake({ html }) {
  const { mount } = useContext(Kit), box = useRef(null);
  useEffect(() => mount?.(box.current, 'intake'), [mount]);
  return (
    <div className="intake" id="demo" data-demo="intake" ref={box}>
      <div className="landing" dangerouslySetInnerHTML={html} />
      <div className="intake-run">
        <button type="button" className="button">Play intake</button>
        <input type="range" min="0" max="100" defaultValue="0" aria-label="Pin position" />
        <p className="sr" role="status" />
      </div>
      <ol className="intake-stages">{STAGES.map(([name, text]) => <li key={name}><b>{name}</b> {text}</li>)}</ol>
    </div>
  );
}

export function Article({ id, plate }) {
  const { Part, Rail } = useContext(Kit), s = studies[id], next = studies[nextOf(id)];
  return (
    <article className={`article is-${s.layout} of-${id}`}>
      <header className="opener">
        <div className="opener-head">
          <Heading className="title" id="article-title" tabIndex={-1}>{s.name}</Heading>
          {s.ask && <Part as="p" className="ask" order={0}>{s.ask}</Part>}
        </div>
        <Part className="opener-lead" order={1}>
          <p className="lead">{keep(s.lead)}</p>
          <p className="actions">{s.links.map(([label, href]) => <Ext key={label} href={href}>{label}</Ext>)}</p>
        </Part>
        <div className="opener-plate">
          {id === 'vex' ? <Intake html={plate} /> : <div className="landing" dangerouslySetInnerHTML={plate} />}
          {s.plateNote && <p className="plate-note">{keep(s.plateNote)}</p>}
        </div>
        <Part as="dl" className="facts" order={2}>
          {s.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{keep(v)}</dd></div>)}
        </Part>
      </header>
      <div className="columns">
        <Rail items={s.parts} />
        <div className="parts">
          {s.parts.map(([part, title, body, width]) => (
            <section key={part} id={part} className={width ? `part ${width}` : 'part'} aria-labelledby={`${part}-t`}>
              <Part className="part-in">
                <Heading up={1} className="part-title" id={`${part}-t`}>{title}</Heading>
                <div className="part-body">{body}</div>
              </Part>
            </section>
          ))}
        </div>
      </div>
      <Part className="onward">
        <div className="ribbon" aria-hidden="true">
          {['light', 'dark'].map(theme => <img key={theme} className={`for-${theme}`} src={`/assets/stage/ribbon-${theme}.webp`} width="2000" height="388" alt="" loading="lazy" decoding="async" />)}
        </div>
        <div className="onward-in">
          <nav aria-label="Next">
            <a href={pathOf(nextOf(id))} data-next={nextOf(id)}><span>Next</span> <b>{next.name}</b></a>
          </nav>
          <p className="write"><a className="button" href="/#contact">Get in touch</a><a className="link" href={`/#${s.kind}`}>All {s.kind}</a></p>
        </div>
      </Part>
    </article>
  );
}
