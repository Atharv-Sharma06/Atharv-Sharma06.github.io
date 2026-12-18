export const projects = [
  {
    id: 'mathscan',
    name: 'MathScan AI',
    title: 'MathScan AI',
    description:
      'I built an iOS app that reads a photographed math worksheet with OCR, then uses an LLM to give step-by-step feedback on the work. It earned second place at a science fair.',
    facts: ['iOS app', 'OCR + LLM', '2nd place, science fair'],
    visual: { type: 'mathscan-demo' },
    links: [{ label: 'View on the App Store', href: 'https://apps.apple.com/us/app/mathscan-checker/id6756082984' }],
  },
  {
    id: 'vex',
    name: 'VEX Robotics',
    title: 'VEX Robotics',
    description:
      'I build competition robots in VEX Robotics. Here is how the intake works: two wide drums wrapped in rubber bands spin toward each other, grab a pin and draw it inward, then a guide plate steers it toward the scoring mechanism.',
    facts: ['Competition robot', 'Intake design', 'Rubber-band drums + guide plate'],
    visual: { type: 'vex-schematic' },
    links: [{ label: 'Open robot CAD in Onshape', href: 'https://cad.onshape.com/documents/4364b8ee2a4e39a6e95e1ddc/w/2f383d06d295422c8dde923e/e/a4f5572ab46818ae01dbeaca' }],
  },
  {
    id: 'quantifyai',
    name: 'QuantifyAI',
    title: 'QuantifyAI',
    description:
      'I built QuantifyAI solo: a free stock-research site for first-time investors. It pulls live quotes and price history from Yahoo Finance, scores risk with volatility, Sharpe ratio and max drawdown, and has GPT-4o mini explain it all in plain English. It won first place in the Education category at a Minorities in STEM hackathon.',
    facts: ['Solo build', '1st place, Education', 'Minorities in STEM hackathon', 'Next.js + GPT-4o mini'],
    visual: {
      type: 'market',
    },
    links: [{ label: 'Launch project', href: 'https://quantifyai-by-as.netlify.app' }],
  },
  {
    id: 'about',
    name: 'About Atharv',
    title: 'About Atharv',
    note: [
      'Hi, I’m Atharv, a high school freshman.',
      'I’ve been coding in Python since 2022. I built MathScan AI, an app that reads a photo of a math worksheet and explains, step by step, where the work went wrong.',
      'Right now I’m most interested in computer vision, AI agents and robotics: software that can see, plan and move real hardware.',
    ],
    facts: ['Freshman', 'Python since 2022', 'Robotics'],
    visual: { type: 'note' },
  },
];
