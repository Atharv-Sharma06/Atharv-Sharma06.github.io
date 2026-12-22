/* The standalone page for one case study or study. scripts/pages.mjs renders it
   to HTML at build time; the browser never loads React here. */

import { renderToStaticMarkup } from 'react-dom/server';
import { Article, pathOf } from './article.jsx';
import { ORDER, studies } from './studies.jsx';

export { ORDER, pathOf };
export const SITE = 'https://atharv-sharma06.github.io';

/* Runs before first paint. If this address was first reached inside the homepage, Back only changes the
   address, so what it points at is loaded. Going to the homepage's old place first makes the browser find it again. Without
   scroll anchoring it remembers only the number. Otherwise it would look for this page's footer on the homepage. */
const THEME = `(function(){var r=document.documentElement,here=location.pathname,c;addEventListener('popstate',function(e){if(location.pathname===here)return;var y=(e.state||0).y;if(y>=0){r.style.minHeight=y+innerHeight+'px';r.style.overflowAnchor='none';scrollTo({top:y,behavior:'instant'})}location.reload()});try{c=matchMedia('(forced-colors:active)').matches?null:localStorage.getItem('portfolio-theme')}catch(e){}r.dataset.theme=c||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');r.classList.add('js');addEventListener('error',function(e){if(e.target.type==='module')r.classList.remove('js')},true);document.addEventListener('load',function(e){if(e.target.type==='module'&&!r.ready)r.classList.remove('js')},true)})()`;
const CHAPTERS = [['Projects', 'projects'], ['Research', 'research'], ['Open source', 'contributions'], ['Experience', 'experience'], ['Contact', 'contact']];

/* What each chapter of the menu opens straight into. */
const inside = kind => ORDER.filter(id => studies[id].kind === kind);

const Shell = ({ title, about, url, jsonld, id: here, current, back, children }) => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title}</title>
      <meta name="description" content={about} />
      {url ? <link rel="canonical" href={url} /> : <meta name="robots" content="noindex" />}
      {url && <>
        <meta property="og:type" content="article" /><meta property="og:url" content={url} />
        <meta property="og:title" content={title} /><meta property="og:description" content={about} />
        <meta property="og:image" content={`${SITE}/assets/preview.png`} /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Atharv Sharma — research, software and robotics" />
        <meta name="twitter:card" content="summary_large_image" />
      </>}
      <meta name="theme-color" content="#eceeea" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#0f1516" media="(prefers-color-scheme: dark)" />
      <link rel="icon" href="/assets/as.svg" type="image/svg+xml" />
      <script dangerouslySetInnerHTML={{ __html: THEME }} />
      <link rel="preload" href="/assets/fonts/as-sans.woff2" as="font" type="font/woff2" crossOrigin="" />
      {current === 'research' && <link rel="preload" href="/assets/fonts/newsreader-italic.woff2" as="font" type="font/woff2" crossOrigin="" />}
      <link rel="stylesheet" href="/assets/article.css" />
      <script type="module" src="/assets/page.js" />
      {jsonld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld) }} />}
    </head>
    <body className="page">
      <a className="skip" href="#main">Skip to content</a>
      <header className="bar lifted" id="top">
        <a className="logo" href="/">AS<span>.</span><span className="sr"> Atharv Sharma, home</span></a>
        <nav className="chapters" aria-label="Main">
          <ul>{CHAPTERS.map(([name, id]) => <li key={id}><a href={`/#${id}`} aria-current={id === current ? 'true' : undefined}>{name}</a></li>)}</ul>
        </nav>
        <div className="tools">
          <button type="button" className="icon-button" id="theme" aria-pressed="false" aria-label="Dark mode">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" aria-hidden="true">
              <path className="moon" d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z" />
              <g className="sun"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></g>
            </svg>
          </button>
          <a className="back" href={back[1]}>{back[0]}</a>
          <a className="mail" href="/#contact">Get in touch</a>
          <button type="button" className="menu-button" id="menu-open" aria-haspopup="dialog" aria-controls="menu">Menu</button>
        </div>
        <span className="progress" aria-hidden="true" />
      </header>
      <dialog className="menu" id="menu" aria-label="Menu">
        <div className="menu-head">
          <span className="logo" aria-hidden="true">AS<span>.</span></span>
          <button type="button" className="menu-button" id="menu-close">Close</button>
        </div>
        <nav aria-label="Chapters">
          <ul className="menu-main">
            {CHAPTERS.map(([name, chapter]) => (
              <li key={chapter}><a href={`/#${chapter}`}>{name}</a>
                {inside(chapter).length > 0 && <ul>{inside(chapter).map(id => <li key={id}><a href={pathOf(id)} aria-current={id === here ? 'page' : undefined}>{studies[id].short || studies[id].name}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <p className="menu-foot"><a href="/#contact">Get in touch</a><a href="/resume.pdf">Résumé</a></p>
      </dialog>
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="foot">
        <a className="link" href="/">Home</a>
        {CHAPTERS.map(([name, id]) => <a key={id} className="link" href={`/#${id}`}>{name}</a>)}
      </footer>
    </body>
  </html>
);

const PERSON = { '@type': 'Person', name: 'Atharv Sharma', url: `${SITE}/` };
const html = page => `<!doctype html>\n${renderToStaticMarkup(page)}\n`;

export function studyPage(id, plate) {
  const s = studies[id], url = SITE + pathOf(id);
  const section = s.kind === 'research' ? 'Research' : 'Projects';
  return html(
    <Shell title={`${s.name} — Atharv Sharma`} about={s.about} url={url} id={id} current={s.kind} back={[`All ${section.toLowerCase()}`, `/#${s.kind}`]}
      jsonld={{
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebPage', '@id': url, url, name: s.name, description: s.about, author: PERSON, isPartOf: { '@type': 'WebSite', name: 'Atharv Sharma', url: `${SITE}/` } },
          { '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: section, item: `${SITE}/#${s.kind}` },
            { '@type': 'ListItem', position: 2, name: s.name, item: url }] },
        ],
      }}>
      <Article id={id} plate={{ __html: plate }} />
    </Shell>);
}

export const lostPage = () => html(
  <Shell title="Page not found — Atharv Sharma" about="That address doesn’t lead anywhere on this site." back={['Home', '/']}>
    <div className="lost">
      <h1>There’s no page here.</h1>
      <p>The address may be old or mistyped. These are the places people usually want:</p>
      <ul>
        {ORDER.map(id => <li key={id}><a className="link" href={pathOf(id)}>{studies[id].name}</a></li>)}
        <li><a className="link" href="/#experience">Experience</a></li>
        <li><a className="link" href="/resume.pdf">Résumé</a></li>
      </ul>
      <p className="actions"><a className="button" href="/">Go to the homepage</a></p>
    </div>
  </Shell>);
