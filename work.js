export const files = [
  {
    id: 'experience',
    name: 'Work Experience',
    title: 'Work Experience',
    description:
      'I’m a software engineer at Moonshot, a Y Combinator company, and a 9th grader at Cuthbertson High School. Alongside school I build my own software, lead project teams and present my research.',
    facts: ['Software engineer, Moonshot (YC)', 'Since Aug 2026', '9th grade, Cuthbertson High School'],
    visual: {
      type: 'timeline',
      label: 'Roles, newest first',
      items: [
        { when: 'Aug 2026 – now', role: 'Software engineer', org: 'Moonshot (YC)', now: true },
        { when: 'Now', role: 'Independent software developer', now: true,
          text: 'I design, build and maintain my own software projects in AI, finance and data science, from research and planning through deployment and iteration.' },
        { when: 'Now', role: 'Contributor', org: 'FinanceMeta', now: true,
          text: 'Developing financial-literacy project ideas and member engagement.' },
        { when: 'Present', role: 'Competitor', org: 'Hackathons', now: true,
          text: 'I build financial data tools under time pressure and pitch them to technical judges. I built QuantifyAI solo and won 1st place in Education at a Minorities in STEM hackathon.' },
        { when: '2023 – 26', role: 'Team leader', org: 'Data science teams',
          text: 'I led multi-person data science and finance projects from concept to final presentation, with stand-ups, shared goals and short progress reports.' },
        { when: '2023 – 26', role: 'Public speaker',
          text: 'I presented data-driven financial research to panels of educators, peers and community stakeholders, and walked audiences without a technical background through portfolio optimizers and ML models with story-driven demos.' },
      ],
    },
  },
  {
    id: 'earnings-study',
    name: 'Earnings-Call Study',
    title: 'Does Deviation from Prior Earnings-Call Language Predict Stock Returns?',
    subtitle: 'A TF-IDF Pilot Study on SEC EDGAR Transcripts',
    description:
      'I tested whether a change in a company’s own earnings-call language from one year to the next is associated with its later stock returns, using verbatim transcripts from SEC EDGAR.',
    facts: ['Sole author', 'Zenodo, Aug 2026', 'Major revision, NHSJS'],
    visual: {
      type: 'flow',
      title: 'How it works',
      steps: [
        'Scrape verbatim Exhibit 99 earnings-call transcripts from SEC EDGAR: 24 firms, 358 firm-quarters, 2018–2024',
        'Turn each call into a TF-IDF vector',
        'Measure how far each call has moved from the same firm’s call a year earlier (cosine similarity)',
        'Build a long-short portfolio on that deviation',
        'Test its returns against the Fama-French five factors plus momentum',
      ],
      resultsTitle: 'What it found',
      results: [
        { value: '1.27% a month', label: 'long-short return against the factors (t = 0.88): economically large, statistically null' },
        { value: '6% a month', label: 'the smallest effect the test could detect, so the null is a detection limit, not a rejection' },
      ],
      caption: 'Revised after peer review to narrow the claim, add a sentiment benchmark and expand to 30 verified references.',
    },
    links: [{ label: 'Read the preprint', href: 'https://doi.org/10.5281/zenodo.21875292' }],
  },
  {
    id: 'injection-sok',
    name: 'Prompt-Injection SoK',
    title: 'SoK: Prompt Injection Attacks and Defenses in Large Language Model Systems',
    description:
      'I’m the lead author of a systematization of knowledge on prompt-injection attacks against large language model systems, and the defenses against them. It is in progress.',
    facts: ['Lead author', 'In progress', 'Language model security'],
    links: [{ label: 'Experiment code', href: 'https://github.com/Atharv-Sharma06/v5' }],
  },
  {
    id: 'resume',
    name: 'Résumé',
    title: 'Résumé',
    description: 'My résumé on one page: research, projects, experience, skills and awards.',
    facts: ['One page', 'PDF'],
    visual: {
      type: 'document',
      pages: ['assets/resume/page-1.webp'],
      pdf: 'resume.pdf',
      alt: 'Atharv Sharma’s résumé',
      width: 1224,
      height: 1584,
      caption: 'Click the page to open the PDF.',
    },
    links: [
      { label: 'Open the PDF', href: 'resume.pdf' },
      { label: 'Download', href: 'resume.pdf', download: true },
    ],
  },
  {
    id: 'inflation',
    name: 'Inflation & Spending',
    title: 'Inflation Trends and Consumer Spending',
    description:
      'Independent economic research on inflation trends and how they relate to consumer spending. I presented it to panels of educators and community stakeholders as clear, visual stories.',
    facts: ['2024', 'Independent research', 'Macroeconomics'],
  },
];
