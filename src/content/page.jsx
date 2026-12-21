/* The standalone page for one case study or study. scripts/pages.mjs renders it
   to HTML at build time; the browser never loads React here. */

import { renderToStaticMarkup } from 'react-dom/server';
import { Article, pathOf } from './article.jsx';
import { ORDER, studies } from './studies.jsx';

export { ORDER, pathOf };
export const SITE = 'https://atharv-sharma06.github.io';

const THEME = `(function(){var r=document.documentElement,c;try{c=localStorage.getItem('portfolio-theme')}catch(e){}r.dataset.theme=c||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');r.classList.add('js')})()`;
const CHAPTERS = [['Projects', 'projects'], ['Research', 'research'], ['Open source', 'contributions'], ['Experience', 'experience'], ['Contact', 'contact']];

const Shell = ({ title, about, url, jsonld, current, back, children }) => (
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
        </div>
        <span className="progress" aria-hidden="true" />
      </header>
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
    <Shell title={`${s.name} — Atharv Sharma`} about={s.about} url={url} current={s.kind} back={[`All ${section.toLowerCase()}`, `/#${s.kind}`]}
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
