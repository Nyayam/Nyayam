// The six research concepts: metadata used by the showroom and by each concept's frame.
// `map` places each concept on the showroom's research map: x = how much law it handles (one sentence →
// the whole Constitution), y = what becomes clear (meaning → relationships → time and change).

export const CONCEPTS = [
  {
    id: 'plain-sight',
    title: 'Plain Sight',
    territory: 'Interactive legal editorial',
    question: 'Am I a “consumer” in law?',
    problem:
      'Section 2(7) of the Consumer Protection Act, 2019 is one 140-word sentence that hides a rule, an inclusion, an exclusion, an exception to the exclusion and a clarification.',
    interaction: 'Read it as printed, unfold the same words into their structure, then try it on a purchase.',
    medium: ['HTML and CSS typography', 'FLIP with the Web Animations API (GSAP Flip measured and replaced)'],
    why: 'The content is text and must stay real text. FLIP moves the same words to new places so the eye can follow them; the browser animates them off the main thread, which kept the 6× CPU profile responsive where GSAP Flip did not.',
    equivalent: 'It is DOM text. The structure is also given as headings and a list.',
    data: 'CPA 2019, s. 2(7), verbatim from the registered Gazette copy (verification pending).',
    map: { x: 0.08, y: 0.18 },
    load: () => import('../concepts/plain-sight/PlainSight.jsx'),
  },
  {
    id: 'situation-map',
    title: 'Situation Map',
    territory: 'Spatial legal knowledge',
    question: 'My product is faulty and the seller won’t refund me. What connects to what?',
    problem:
      'Rights, steps, authorities, documents, time limits and sources all exist for this situation, but their relationships are invisible in a list.',
    interaction: 'Select anything; it moves to the centre and its relationships arrange around it, each one named.',
    medium: ['SVG', 'Motion (layout animation)'],
    why: 'About forty objects: every node stays a real, named element. Animated re-centring shows what is related to what.',
    equivalent: 'A grouped list of named relationships for the selected object.',
    data: 'The draft consumer-slice journey (FIRST_VERTICAL_SLICE §4, every line [VERIFY]) and registered passages.',
    map: { x: 0.4, y: 0.64 },
    load: () => import('../concepts/situation-map/SituationMap.jsx'),
  },
  {
    id: 'route',
    title: 'Route',
    territory: 'Guided discovery',
    question: 'Where do I file, and am I still in time?',
    problem:
      'Three rules decide it: the value paid (Jurisdiction Rules 2021, r. 3–5), the place (s. 34(2)) and the time since the cause of action (s. 69).',
    interaction: 'Answer one question at a time; a transit-style line draws your route and names the rule at every station.',
    medium: ['SVG', 'Motion (path drawing)', 'native form controls'],
    why: 'The route is a handful of paths. Drawing your line as you answer turns each branch into something you can see.',
    equivalent: 'Native questions, and the route written out: “Because you said … → … (r. 3)”.',
    data: 'Jurisdiction Rules 2021 r. 3–5; CPA 2019 ss. 34(2), 35, 69 (registered sources, verification pending).',
    map: { x: 0.24, y: 0.36 },
    load: () => import('../concepts/route/Route.jsx'),
  },
  {
    id: 'clock',
    title: 'Complaint Clock',
    territory: 'Explanatory motion',
    question: 'What happens after I file, who acts when, and what if they don’t?',
    problem:
      'Statutory clocks overlap: 21 days to decide admissibility, 21 days to send the complaint, 30 + 15 days to reply, 45 days for a lab test, 3 or 5 months to decide, 45 days to appeal.',
    interaction: 'Drag through the days. Running clocks, whose turn it is and what happens if someone does not act update as you move.',
    medium: ['GSAP timeline', 'GSAP Draggable', 'SVG'],
    why: 'One scrubbable, reversible timeline across several lanes: the case DEC-042 reserves GSAP for.',
    equivalent: 'An ordered list of events with their day numbers, and Next/Previous steps.',
    data: 'CPA 2019 ss. 35–41 (registered Gazette copy, verification pending).',
    map: { x: 0.36, y: 0.8 },
    load: () => import('../concepts/clock/ComplaintClock.jsx'),
  },
  {
    id: 'layers',
    title: 'Layers',
    territory: 'Advanced visualization',
    question: 'Which version of the rule applies on this date?',
    problem:
      'The Act (2019) says one crore; the Rules (2021) say fifty lakh; an amendment (2026) rewrites a platform duty from 1 January 2027. People act on outdated text.',
    interaction: 'Move the date. Transparent sheets switch on and off in an exploded 3D stack; flatten it to read the text in force.',
    medium: ['CSS 3D transforms', 'GSAP'],
    why: 'The material is legal text. CSS 3D gives real depth while every word stays DOM text. WebGL was considered and rejected.',
    equivalent: 'The operative text and a table of instruments with their dates.',
    data: 'CPA 2019; S.O. 2351(E); Jurisdiction Rules 2021; E-Commerce Rules 2020 and the 2026 amendment (registered sources, verification pending).',
    map: { x: 0.66, y: 0.94 },
    load: () => import('../concepts/layers/Layers.jsx'),
  },
  {
    id: 'atlas',
    title: 'Constitution Atlas',
    territory: 'Immersive and advanced visualization',
    future: true,
    question: 'How is the Constitution organised, and how do its Articles connect?',
    problem: '26 Parts, 471 Articles in force and references that cross the whole document. A list hides the shape.',
    interaction: 'Zoom from Parts to Articles, search, select an Article to read it and follow what it refers to and what refers to it.',
    medium: ['three.js WebGPURenderer (WebGPU, WebGL 2 fallback)', 'Canvas 2D fallback', 'DOM labels'],
    why: 'Hundreds of points and arcs today, tens of thousands when Acts are added, with smooth zoom on a phone: GPU instancing scales where SVG cannot.',
    equivalent: 'An outline of Parts and Articles, searchable, with refers-to lists. Always available.',
    data: 'The Constitution of India, As on 1st May 2024 (Legislative Department). Research fixture, not a registered source.',
    map: { x: 0.93, y: 0.52 },
    load: () => import('../concepts/atlas/Atlas.jsx'),
  },
];

export const byPath = (path) => CONCEPTS.find((c) => `/${c.id}` === path);
