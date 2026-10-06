// Research findings shown in the showroom, from measurements.json (5 October 2026; Chrome 153, headless, this
// machine; "6×" = Chrome CPU throttling, the project's low-end proxy). Real low-end phones are not yet tested.
export const FINDINGS = [
  {
    title: 'Law that changes over time is a section, not a list',
    body: 'Rebuilt Layers draws each version of a provision as a block from the day it took effect to the day it was replaced, with the chosen date as a plane through the strata. On 1 January 2027 the 2026 amendment’s seam runs through exactly the 18 places it substitutes, inserts or adds to, and the face changes along it. The Rules’ fifty lakh rupees stands visibly in front of the Act’s one crore.',
  },
  {
    title: 'A regression can live in a layout rule',
    body: 'The research map’s hover felt abrupt on laptops. The hover code had not changed: a container query had replaced the map with a static list at 1280 and 1366 px. Frame-by-frame measurement against the earlier build also found a hover flicker (35 → 0 with a 140 ms intent) and a blurred shadow costing a 50–67 ms frame.',
  },
  {
    title: 'Depth shows where and what connects, not what it says',
    body: 'In the Constitution in Relief, focusing Article 21 raises the only Article that mentions it by number — Article 359, at the far end in Emergency Provisions — without moving anything from where it lives. Search raises matches in place, so a word’s spread across Parts is visible at once. Reading still happens in real text beside the space. Not yet tested with citizens.',
  },
  {
    title: 'Same scene, four renderers: pick by measurement',
    body: 'On one identical micro-scene, three.js WebGL, three.js WebGPU, React Three Fiber and OGL drew at the same median frame rate. They differed in what matters for a citizen: WebGPU cost 80 KB more and stalled once for 75 ms; R3F added 47 KB; OGL was 12 times smaller but lacks shadows and picking. Atlas II uses three.js WebGL.',
  },
  {
    title: 'The GPU earns its place only at scale',
    body: 'With the Constitution alone (about 500 points), Canvas 2D and WebGPU are indistinguishable. With 50,000 synthetic points, WebGPU kept an 8.5 ms worst frame while Canvas 2D froze for 1.5 s; on the 6× CPU profile Canvas 2D’s median frame rose to 37 ms against WebGPU’s 4 ms. A whole body of Indian law needs the GPU path; one document does not.',
  },
  {
    title: 'WebGPU is real, and the fallback ladder works',
    body: 'three.js’s WebGPURenderer ran on WebGPU in Chrome on this machine and falls back to WebGL 2 by itself. Blocking the GPU module drops the Atlas to Canvas 2D with a message; the outline works with no graphics at all. Cost: 234 KB (brotli) for three.js, loaded only with the Atlas.',
  },
  {
    title: 'Text should stay text — even in 3D',
    body: 'In every spatial concept the canvas carries shape, position and state, and the DOM carries every word: labels placed by projection, callouts where they would collide, an editorial reading card beside the object. Law is never baked into a texture.',
  },
  {
    title: 'Animating words: measure first',
    body: 'Moving ~200 words with GSAP Flip cost a 216 ms frame (2.3 s on the 6× profile). Reading positions twice and letting the browser animate transforms (FLIP with the Web Animations API) brought it to 29 ms (221 ms at 6×). The lesson: explanatory motion is affordable only when the browser does the moving.',
  },
  {
    title: 'Production work these prototypes reveal',
    body: 'At 6× CPU, Route’s first line-draw stalled once for 379 ms in one run (96 ms in the other); DEC-048 would require pre-loading the motion features. The first Complaint Clock re-rendered React on every frame while playing; its rebuild draws the world directly. The Nyayam prototype’s first paint waited for the whole Constitution until it loaded a small index instead. The research does not hide these.',
  },
  {
    title: 'Everything here comes from data',
    body: 'No concept has a hand-drawn scene. Plain Sight reads clause roles, the Situation Map reads objects and relations, Route reads a decision model, the Clock reads timelines, Layers reads validity dates, the Atlas reads a parsed document. 1,000 situations means more data, not more screens.',
  },
];
