// Illustrated scenes for the Articles people ask about most. Concept — not approved.
//
// Each scene answers one question with one moving picture, held on the stage beside the Article's words while the
// reader scrolls (ScrollArticle.jsx): the scroll runs the scene forward through the Article's clauses and back again.
// Every word drawn in a scene is the Article's own, cut from the 1 May 2024 edition (e2e/pictures.spec.js checks each
// against the text). The one sentence after each scene is Nyayam's draft reading, marked as such. The figures are
// generic line drawings. With reduced motion, the scene is shown finished.
import { createContext, useContext, useEffect, useRef } from 'react';
import { createDrawable, createMotionPath, createTimeline, onScroll, stagger } from 'animejs';
import { ACTOR_PATHS } from './marks.jsx';

/** The element whose scroll runs the scene (the Article's list of clauses); null: the scene is shown finished. */
export const TrackContext = createContext(null);

// ---------- kit ----------

/** A part of a scene, named by the Article's words it draws (data-words, checked against the text). */
function Hot({ words, children, className = '' }) {
  return (
    <g className={`sc-hot ${className}`} data-words={words}>
      {children}
    </g>
  );
}

/** Text in the scene, one line per item of `lines`. */
function Words({ x, y, lines, size = 28, anchor = 'middle', className = '' }) {
  const list = Array.isArray(lines) ? lines : [lines];
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} className={`sc-t ${className}`}>
      {list.map((l, i) => (
        <tspan key={i} x={x} dy={i ? size * 1.12 : 0}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/**
 * One of the generic figures (marks.jsx), centred on x, y at scale s. The class goes on an outer group, so a figure
 * can be faded or moved by anime.js without disturbing its own placement (the inner group's transform).
 */
function Fig({ actor, x, y, s = 2, className = '' }) {
  return (
    <g className={`sc-fig ${className}`}>
      <g transform={`translate(${x - 24 * s} ${y - 24 * s}) scale(${s})`} strokeWidth={2.25 / Math.max(1, s * 0.6)}>
        {ACTOR_PATHS[actor]}
      </g>
    </g>
  );
}

/** The strokes of a figure, for createDrawable. */
const strokes = (cls) => `.${cls} path, .${cls} circle, .${cls} rect`;

/**
 * The scene's timeline, linked to the reader's scroll through the Article's clauses (TrackContext), or shown finished
 * when there is no track (reduced motion). Reverted when the scene leaves.
 */
function useScene(ref, reduced, build) {
  const track = useContext(TrackContext);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !track?.current) return undefined;
    const q = (sel) => [...el.querySelectorAll(sel)];
    const tl = createTimeline({
      defaults: { ease: 'outQuart', duration: 500 },
      autoplay: onScroll({ target: track.current, enter: '80% top', leave: '45% bottom', sync: 0.35 }),
    });
    // Every stroke drawn later in the scene starts undrawn, at time zero.
    const draw = (sel) => {
      const d = createDrawable(q(sel));
      tl.set(d, { draw: '0 0' }, 0);
      return d;
    };
    build(tl, q, draw, el);
    return () => tl.revert();
    // The scene is built once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, track]);
}

function Scene({ id, label, viewBox, reduced, build, children }) {
  const ref = useRef(null);
  useScene(ref, reduced, build);
  return (
    <svg ref={ref} viewBox={viewBox} className={`sc sc-${id}`} aria-label={label} data-play={reduced ? undefined : 'sync'}>
      {children}
    </svg>
  );
}

const DRAW = { draw: ['0 0', '0 1'], ease: 'inOutQuad' };
const POP = { opacity: [0, 1], scale: [0.4, 1], ease: 'outBack(2)' };
const RISE = { opacity: [0, 1], translateY: [10, 0] };

// ---------- Article 21 ----------

// A ring round the person, with a door in it at the lower left (between 138° and 162°, clockwise from 3 o'clock).
const C21 = { x: 380, y: 220, r: 120 };
const on21 = (deg) => [C21.x + C21.r * Math.cos((deg * Math.PI) / 180), C21.y + C21.r * Math.sin((deg * Math.PI) / 180)].map((v) => Math.round(v * 10) / 10);
const [D1, D2] = [on21(138), on21(162)]; // the door's free end, and its hinge
const PATH21 = 'M20 440H180C240 440 250 330 276 281L318 252';

function Scene21({ reduced }) {
  return (
    <Scene
      id="21"
      viewBox="0 0 600 540"
      label="Article 21 as a picture: a person inside a ring; an arrow is stopped at the ring; a door in the ring opens only to a procedure established by law."
      reduced={reduced}
      build={(tl, q, draw) => {
        const mp = createMotionPath(q('.s21-path')[0]);
        tl.set(q('.s21-traveller'), { translateX: 20, translateY: 440, opacity: 0 }, 0)
          .add(draw('.s21-ring, .s21-door, ' + strokes('s21-person')), { ...DRAW, duration: 1000 }, 0)
          .add(q('.s21-who, .s21-life'), RISE, 600)
          .add(draw('.s21-threat'), { ...DRAW, duration: 700 }, 1200)
          .add(q('.s21-threat-words'), { opacity: [0, 1] }, 1200)
          .add(q('.s21-head'), { opacity: [0, 1], duration: 150 }, 1850)
          .add(q('.s21-stop'), POP, 1900)
          .add(q('.s21-ring'), { strokeWidth: [7, 13, 7], duration: 600 }, 1900)
          .add(q('.s21-box'), { ...RISE, delay: stagger(160) }, 2600)
          .add(draw('.s21-path'), { ...DRAW, duration: 800 }, 2700)
          .add(q('.s21-proc'), RISE, 3000)
          .add(q('.s21-door'), { rotate: [0, 60], duration: 700, ease: 'inOutCubic' }, 3500)
          .add(q('.s21-traveller'), { opacity: [0, 1], duration: 200 }, 4200)
          .add(q('.s21-traveller'), { translateX: mp.translateX, translateY: mp.translateY, duration: 1500, ease: 'inOutSine' }, 4200);
      }}
    >
      <Hot words="No person" box={[290, 36, 180, 52]}>
        <Words x={380} y={76} lines="No person" size={32} className="sc-strong s21-who sc-step" />
      </Hot>
      <Hot words="his life or personal liberty" box={[256, 96, 300, 352]}>
        <path className="s21-ring sc-wall" d={`M${D2[0]} ${D2[1]}A${C21.r} ${C21.r} 0 1 1 ${D1[0]} ${D1[1]}`} />
        <Fig actor="person" x={380} y={212} s={2.4} className="s21-person" />
        <Words x={430} y={386} lines={['his life or', 'personal liberty']} size={28} className="s21-life sc-step" />
      </Hot>
      <Hot words="shall be deprived of" box={[10, 130, 250, 110]}>
        <Words x={20} y={168} lines={['shall be', 'deprived of']} size={28} anchor="start" className="sc-red s21-threat-words sc-step" />
        <path className="s21-threat sc-red-stroke" d="M20 220H246" />
        <path className="s21-head sc-red-stroke sc-step" d="M232 210l14 10-14 10" />
      </Hot>
      <g className="s21-stop sc-step sc-red-stroke">
        <circle cx="258" cy="220" r="18" className="sc-paper" />
        <path d="M245 233l26-26" />
      </g>
      <Hot words="except according to procedure established by law" box={[10, 250, 330, 290]}>
        <path className="s21-path sc-blue-stroke" d={PATH21} />
        {[30, 85, 140].map((x) => (
          <rect key={x} className="s21-box sc-blue-stroke sc-paper sc-step" x={x} y={422} width="36" height="36" rx="6" />
        ))}
        <path
          className="s21-door sc-blue-stroke"
          d={`M${D1[0]} ${D1[1]}A${C21.r} ${C21.r} 0 0 1 ${D2[0]} ${D2[1]}`}
          strokeWidth="7"
          style={{ transformBox: 'view-box', transformOrigin: `${D2[0]}px ${D2[1]}px` }}
        />
        <circle className="s21-traveller sc-step sc-blue-fill" r="10" cx={reduced ? 318 : 0} cy={reduced ? 252 : 0} />
        <Words x={20} y={496} lines={['except according to', 'procedure established by law']} size={26} anchor="start" className="sc-blue s21-proc sc-step" />
      </Hot>
    </Scene>
  );
}

// ---------- Article 21A ----------

// An age line from birth to 18; the Article covers the band from six to fourteen.
const AGE = (y) => 40 + y * (520 / 18);
const CHILDREN_21A = [
  { age: 3, inside: false },
  { age: 7.5, inside: true },
  { age: 10, inside: true },
  { age: 12.5, inside: true },
  { age: 16, inside: false },
];

function Scene21A({ reduced }) {
  return (
    <Scene
      id="21A"
      viewBox="0 0 600 460"
      label="Article 21A as a picture: the State provides free and compulsory education; on a line of ages, the band from six to fourteen is marked, and the children in it are joined to the school."
      reduced={reduced}
      build={(tl, q, draw) => {
        tl.add(draw(strokes('s21a-state')), { ...DRAW, duration: 700 }, 0)
          .add(q('.s21a-state-words'), { opacity: [0, 1] }, 300)
          .add(draw('.s21a-provide'), { ...DRAW, duration: 600 }, 700)
          .add(q('.s21a-provide-words, .s21a-head'), { opacity: [0, 1] }, 900)
          .add(draw('.s21a-school'), { ...DRAW, duration: 800 }, 1200)
          .add(q('.s21a-education'), RISE, 1500)
          .add(draw('.s21a-ruler'), { ...DRAW, duration: 600 }, 1900)
          .add(q('.s21a-child'), { ...RISE, delay: stagger(110) }, 2200)
          .add(q('.s21a-band'), { opacity: [0, 1], scaleX: [0, 1], duration: 700, ease: 'inOutCubic' }, 2900)
          .add(q('.s21a-ages'), RISE, 3300)
          .add(q('.s21a-child[data-outside]'), { opacity: [1, 0.35] }, 3300)
          .add(draw('.s21a-way'), { ...DRAW, duration: 800, delay: stagger(120) }, 3700)
          .add(q('.s21a-manner'), { opacity: [0, 1] }, 4500);
      }}
    >
      <Hot words="The State" box={[14, 18, 110, 136]}>
        <Fig actor="state" x={64} y={62} s={1.4} className="s21a-state" />
        <Words x={64} y={136} lines="The State" size={22} className="sc-strong s21a-state-words sc-step" />
      </Hot>
      <Hot words="shall provide" box={[120, 22, 300, 56]}>
        <path className="s21a-provide sc-ink-stroke" d="M120 64H402" strokeWidth="4" />
        <path className="s21a-head sc-ink-stroke sc-step" d="M392 54l12 10-12 10" strokeWidth="4" />
        <Words x={262} y={48} lines="shall provide" size={22} className="sc-strong s21a-provide-words sc-step" />
      </Hot>
      <Hot words="free and compulsory education" box={[100, 76, 520, 60]}>
        <path className="s21a-school sc-blue-stroke" d="M426 104V56l48-34 48 34v48zM460 104V78h28v26M474 50v.5" />
        <Words x={262} y={102} lines="free and compulsory education" size={22} className="sc-blue s21a-education sc-step" />
      </Hot>
      <Hot words="all children" box={[60, 150, 480, 128]}>
        {CHILDREN_21A.map((c) => (
          <g key={c.age} className="s21a-child sc-step" data-outside={c.inside ? undefined : ''}>
            <Fig actor="person" x={AGE(c.age)} y={250} s={1.05} />
          </g>
        ))}
        {CHILDREN_21A.filter((c) => c.inside).map((c) => (
          <path key={c.age} className="s21a-way sc-blue-stroke" d={`M${AGE(c.age)} 222C${AGE(c.age)} 170 474 180 474 110`} strokeWidth="3" />
        ))}
      </Hot>
      <Hot words="all children of the age of six to fourteen years" box={[30, 280, 540, 128]}>
        <rect className="s21a-band sc-step" x={AGE(6)} y="286" width={AGE(14) - AGE(6)} height="28" rx="4" style={{ transformOrigin: 'left center' }} />
        <path className="s21a-ruler sc-ink-stroke" d={`M${AGE(0)} 300H${AGE(18)}${Array.from({ length: 19 }, (_, a) => `M${AGE(a)} ${a % 2 ? 294 : 290}V300`).join('')}`} />
        <g className="s21a-ages sc-step">
          <Words x={AGE(6)} y={338} lines="six" size={22} className="sc-blue" />
          <Words x={AGE(14)} y={338} lines="fourteen" size={22} className="sc-blue" />
          <Words x={(AGE(6) + AGE(14)) / 2} y={376} lines={['all children of the age of', 'six to fourteen years']} size={22} className="sc-strong" />
        </g>
      </Hot>
      <Hot words="in such manner as the State may, by law, determine" box={[30, 414, 540, 42]}>
        <Words x={300} y={444} lines="in such manner as the State may, by law, determine" size={20} className="sc-muted s21a-manner sc-step" />
      </Hot>
    </Scene>
  );
}

// ---------- Article 14 ----------

const PEOPLE_14 = [
  { x: 120, rise: 80 },
  { x: 210, rise: 20 },
  { x: 300, rise: 56 },
  { x: 390, rise: 0 },
  { x: 480, rise: 38 },
];

function Scene14({ reduced }) {
  return (
    <Scene
      id="14"
      viewBox="0 0 600 570"
      label="Article 14 as a picture: people on uneven steps are brought to one level; one canopy covers them all; the State's arrow to deny it is stopped."
      reduced={reduced}
      build={(tl, q, draw) => {
        // People start on steps of different heights: the picture opens unequal, then the Article levels it.
        const people = q('.s14-person');
        const steps = q('.s14-stepbox');
        tl.add(people, { opacity: [0, 1], translateY: (_, i) => [-PEOPLE_14[i].rise - 20, -PEOPLE_14[i].rise], delay: stagger(90) }, 0)
          .add(steps, { opacity: [0, 1], delay: stagger(90) }, 0)
          .add(draw(strokes('s14-state')), { ...DRAW, duration: 800 }, 700)
          .add(q('.s14-state-words'), { opacity: [0, 1] }, 1000)
          .add(draw('.s14-arrow'), { ...DRAW, duration: 400 }, 1300)
          .add(q('.s14-deny'), { opacity: [0, 1] }, 1650)
          .add(q('.s14-stop'), POP, 1650)
          .add(steps, { scaleY: [1, 0], opacity: [1, 0], duration: 700, ease: 'inOutCubic' }, 2300)
          .add(people, { translateY: (_, i) => [-PEOPLE_14[i].rise, 0], duration: 700, ease: 'inOutCubic' }, 2300)
          .add(draw('.s14-ground'), { ...DRAW, duration: 600 }, 2700)
          .add(q('.s14-equality'), RISE, 2900)
          .add(draw('.s14-canopy'), { ...DRAW, duration: 900 }, 3300)
          .add(q('.s14-protection'), RISE, 3700)
          .add(q('.s14-border'), { opacity: [0, 1], duration: 700 }, 4200)
          .add(q('.s14-territory'), { opacity: [0, 1] }, 4300);
      }}
    >
      <Hot words="within the territory of India" box={[26, 186, 548, 380]}>
        <rect className="s14-border sc-line-stroke sc-step" x="30" y="190" width="540" height="340" rx="22" strokeDasharray="10 8" />
        <Words x={300} y={560} lines="within the territory of India" size={24} className="s14-territory sc-muted sc-step" />
      </Hot>
      <Hot words="The State" box={[110, 6, 240, 100]}>
        <Fig actor="state" x={300} y={54} s={1.8} className="s14-state" />
        <Words x={240} y={64} lines="The State" size={28} anchor="end" className="sc-strong s14-state-words sc-step" />
      </Hot>
      <Hot words="shall not deny" box={[282, 100, 250, 86]}>
        <path className="s14-arrow sc-red-stroke" d="M300 102v46" />
        <Words x={322} y={140} lines="shall not deny" size={26} anchor="start" className="sc-red s14-deny sc-step" />
        <g className="s14-stop sc-step sc-red-stroke">
          <circle cx="300" cy="166" r="15" className="sc-paper" />
          <path d="M289 177l22-22" />
        </g>
      </Hot>
      <Hot words="the equal protection of the laws" box={[50, 196, 500, 96]}>
        <path className="s14-canopy sc-blue-stroke" d="M60 300Q300 150 540 300" strokeWidth="6" />
        <Words x={300} y={282} lines="equal protection of the laws" size={26} className="sc-blue s14-protection sc-step" />
      </Hot>
      <Hot words="any person" name="any person: the people in the picture" box={[60, 296, 480, 176]}>
        {PEOPLE_14.map((p) => (
          <g key={p.x}>
            <rect className="s14-stepbox sc-step" x={p.x - 38} y={470 - p.rise} width="76" height={p.rise} />
            <g className="s14-person sc-step">
              <Fig actor="person" x={p.x} y={424} s={1.9} />
            </g>
          </g>
        ))}
      </Hot>
      <Hot words="equality before the law" box={[50, 464, 500, 60]}>
        <path className="s14-ground sc-ink-stroke" d="M60 470H540" strokeWidth="5" />
        <Words x={300} y={510} lines="equality before the law" size={28} className="sc-strong s14-equality sc-step" />
      </Hot>
    </Scene>
  );
}

// ---------- Article 19 ----------

// The seven sub-clauses of clause (1), round the citizens; (f), the right to property, is omitted from the text.
// `limit` is the clause that allows reasonable restrictions on it.
export const FREEDOMS_19 = [
  { id: 'a', lines: ['speech and', 'expression'], words: 'freedom of speech and expression', limit: '(2)', icon: 'M-16-10h32v18h-14l-8 8v-8h-10z' },
  { id: 'b', lines: ['assemble', 'peaceably'], words: 'to assemble peaceably and without arms', limit: '(3)', icon: 'M-14 12v-5a6 6 0 0 1 12 0v5M2 12v-5a6 6 0 0 1 12 0v5M-8-12a4 4 0 1 0 0.1 0M8-12a4 4 0 1 0 0.1 0' },
  { id: 'c', lines: ['associations', 'or unions'], words: 'to form associations or unions', limit: '(4)', icon: 'M-6-9a9 9 0 1 0 0.1 0M6-9a9 9 0 1 0 0.1 0' },
  { id: 'd', lines: ['move freely'], words: 'to move freely throughout the territory of India', limit: '(5)', icon: 'M-16 0h28M4-8l8 8-8 8' },
  { id: 'e', lines: ['reside and', 'settle'], words: 'to reside and settle in any part of the territory of India', limit: '(5)', icon: 'M-14 14V-2L0-14 14-2v16zM-4 14V4h8v10' },
  { id: 'f', omitted: true, lines: ['(f) omitted'] },
  { id: 'g', lines: ['practise any', 'profession'], words: 'to practise any profession, or to carry on any occupation, trade or business', limit: '(6)', icon: 'M-15-4h30v18h-30zM-6-4v-6h12v6M-15 4h30' },
];
const C19 = { x: 300, y: 320, r: 195 };
const at19 = (i) => {
  const a = (-90 + (i * 360) / FREEDOMS_19.length) * (Math.PI / 180);
  return [C19.x + C19.r * Math.cos(a), C19.y + C19.r * Math.sin(a)];
};

function Scene19({ reduced }) {
  return (
    <Scene
      id="19"
      viewBox="0 0 600 660"
      label="Article 19 as a picture: all citizens in the centre, six freedoms around them, the omitted seventh as an empty place, and each freedom fenced by reasonable restrictions."
      reduced={reduced}
      build={(tl, q, draw) => {
        tl.add(draw(strokes('s19-centre')), { ...DRAW, duration: 800 }, 0)
          .add(q('.s19-who'), { opacity: [0, 1] }, 400)
          .add(draw('.s19-spoke'), { ...DRAW, duration: 500, delay: stagger(110) }, 700)
          .add(q('.s19-token'), { ...POP, ease: 'outBack(1.6)', delay: stagger(110) }, 900)
          .add(q('.s19-name'), { opacity: [0, 1], delay: stagger(110) }, 1000)
          .add(q('.s19-fence'), { opacity: [0, 1], scale: [1.3, 1], duration: 600, delay: stagger(90) }, 2300)
          .add(q('.s19-legend'), { opacity: [0, 1] }, 2800);
      }}
    >
      <Hot words="All citizens shall have the right" box={[236, 250, 128, 156]}>
        <Fig actor="citizens" x={C19.x} y={306} s={2.2} className="s19-centre" />
        <Words x={C19.x} y={392} lines="All citizens" size={26} className="sc-strong s19-who sc-step" />
      </Hot>
      {FREEDOMS_19.map((f, i) => {
        const [x, y] = at19(i);
        const dx = (x - C19.x) / C19.r;
        const dy = (y - C19.y) / C19.r;
        // Spokes start clear of the citizens and their name.
        const spoke = `M${C19.x + dx * 98} ${C19.y + dy * 98}L${x - dx * 44} ${y - dy * 44}`;
        const below = y > C19.y + 10;
        const labelY = below ? y + 76 : y - 58 - (f.lines.length - 1) * 27;
        if (f.omitted)
          return (
            <g key={f.id}>
              <path className="s19-spoke sc-line-stroke" d={spoke} strokeDasharray="4 6" />
              <g className="s19-token sc-step">
                <circle cx={x} cy={y} r="40" className="sc-line-stroke" strokeDasharray="6 6" />
                <Words x={x} y={y + 8} lines="(f)" size={24} className="sc-muted" />
              </g>
              <Words x={x} y={labelY} lines="omitted" size={22} className="sc-muted s19-name sc-step" />
            </g>
          );
        return (
          <Hot key={f.id} words={f.words} name={`(${f.id}) ${f.words}; reasonable restrictions allowed by clause ${f.limit}`} box={[x - 84, Math.min(y - 54, labelY - 28), 168, 150]}>
            <path className="s19-spoke sc-ink-stroke" d={spoke} />
            <circle className="s19-fence sc-amber-stroke sc-step" cx={x} cy={y} r="52" strokeDasharray="5 7" />
            <g className="s19-token sc-step">
              <circle cx={x} cy={y} r="40" className="sc-token" />
              <path d={f.icon} transform={`translate(${x} ${y})`} className="sc-blue-stroke" />
            </g>
            <Words x={x} y={labelY} lines={f.lines} size={24} className="sc-strong s19-name sc-step" />
          </Hot>
        );
      })}
      <Hot words="reasonable restrictions" box={[150, 618, 300, 40]}>
        <g className="s19-legend sc-step">
          <circle cx="178" cy="638" r="13" className="sc-amber-stroke" strokeDasharray="4 5" />
          <Words x={202} y={646} lines="reasonable restrictions" size={24} anchor="start" className="sc-amber" />
        </g>
      </Hot>
    </Scene>
  );
}

// ---------- Article 17 ----------

function Scene17({ reduced }) {
  return (
    <Scene
      id="17"
      viewBox="0 0 600 500"
      label="Article 17 as a picture: the word Untouchability is struck out; a wall between two people falls; a court's scales mark it as an offence."
      reduced={reduced}
      build={(tl, q, draw) => {
        tl.add(q('.s17-word'), { opacity: [0, 1], translateY: [10, 0], duration: 700 }, 0)
          .add(draw('.s17-strike'), { ...DRAW, duration: 600 }, 900)
          .add(q('.s17-word'), { opacity: [1, 0.35], duration: 600 }, 1400)
          .add(q('.s17-abolished'), RISE, 1400)
          .add(q('.s17-person'), { opacity: [0, 1], delay: stagger(120) }, 2000)
          .add(q('.s17-wall'), { opacity: [0, 1], duration: 300 }, 2100)
          .add(q('.s17-brick'), { translateY: [0, 70], rotate: (_, i) => [0, i % 2 ? 24 : -18], opacity: [1, 0], duration: 800, ease: 'inQuad', delay: stagger(70) }, 2700)
          .add(q('.s17-forbidden'), RISE, 3000)
          .add(draw(strokes('s17-scales')), { ...DRAW, duration: 800 }, 3500)
          .add(q('.s17-offence'), RISE, 3900);
      }}
    >
      <Hot words="“Untouchability” is abolished" box={[30, 30, 540, 140]}>
        <text x="300" y="100" fontSize="60" textAnchor="middle" className="sc-law s17-word sc-step">
          “Untouchability”
        </text>
        <path className="s17-strike sc-red-stroke" d="M56 82H544" strokeWidth="7" />
        <Words x={300} y={154} lines="is abolished" size={30} className="sc-red s17-abolished sc-step" />
      </Hot>
      <Hot words="its practice in any form is forbidden" box={[20, 200, 310, 290]}>
        <Fig actor="person" x={90} y={296} s={2} className="s17-person sc-step" />
        <Fig actor="person" x={250} y={296} s={2} className="s17-person sc-step" />
        <g className="s17-wall sc-step">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} className="s17-brick sc-red-stroke sc-paper" x={150 + (i % 2) * 8} y={232 + i * 26} width="44" height="24" rx="3" />
          ))}
        </g>
        <Words x={170} y={414} lines={['its practice in any', 'form is forbidden']} size={26} className="sc-strong s17-forbidden sc-step" />
      </Hot>
      <Hot words="an offence punishable in accordance with law" box={[340, 200, 250, 290]}>
        <Fig actor="court" x={462} y={290} s={2.2} className="s17-scales" />
        <Words x={462} y={414} lines={['an offence', 'punishable in', 'accordance with law']} size={26} className="sc-strong s17-offence sc-step" />
      </Hot>
    </Scene>
  );
}

// ---------- Article 32 ----------

export const WRITS_32 = ['habeas corpus', 'mandamus', 'prohibition', 'quo warranto', 'certiorari'];

function Scene32({ reduced }) {
  return (
    <Scene
      id="32"
      viewBox="0 0 600 380"
      label="Article 32 as a picture: a road from a person to the Supreme Court, guaranteed and not to be suspended, and the five writs the Court can issue."
      reduced={reduced}
      build={(tl, q, draw) => {
        const mp = createMotionPath(q('.s32-road')[0]);
        tl.set(q('.s32-traveller'), { translateX: 108, translateY: 160, opacity: 0 }, 0)
          .add(draw(strokes('s32-person')), { ...DRAW, duration: 700 }, 0)
          .add(draw(strokes('s32-court')), { ...DRAW, duration: 900 }, 200)
          .add(q('.s32-court-words'), { opacity: [0, 1] }, 800)
          .add(draw('.s32-road'), { ...DRAW, duration: 700 }, 1000)
          .add(q('.s32-move'), { opacity: [0, 1] }, 1100)
          .add(q('.s32-traveller'), { opacity: [0, 1], duration: 150 }, 1700)
          .add(q('.s32-traveller'), { translateX: mp.translateX, translateY: mp.translateY, duration: 1000, ease: 'inOutSine' }, 1700)
          .add(q('.s32-shield'), POP, 2700)
          .add(q('.s32-guaranteed'), { opacity: [0, 1] }, 2800)
          .add(q('.s32-suspend'), RISE, 3100)
          .add(draw('.s32-bus'), { ...DRAW, duration: 700 }, 3400)
          .add(q('.s32-writ'), { ...RISE, delay: stagger(110) }, 3700);
      }}
    >
      <Fig actor="person" x={60} y={140} s={1.8} className="s32-person" />
      <Hot words="the Supreme Court" box={[376, 26, 222, 166]}>
        <Fig actor="court" x={520} y={130} s={2.2} className="s32-court" />
        <Words x={596} y={56} lines="the Supreme Court" size={26} anchor="end" className="sc-strong s32-court-words sc-step" />
      </Hot>
      <Hot words="The right to move the Supreme Court" box={[100, 112, 360, 62]}>
        <path className="s32-road sc-ink-stroke" d="M108 160H452" strokeWidth="8" />
        <Words x={280} y={140} lines="move the Supreme Court" size={24} className="s32-move sc-step" />
        <circle className="s32-traveller sc-step sc-blue-fill" r="11" cx={reduced ? 452 : 0} cy={reduced ? 160 : 0} />
      </Hot>
      <Hot words="is guaranteed" box={[176, 184, 220, 40]}>
        <path className="s32-shield sc-blue-stroke sc-paper sc-step" d="M200 190l18 8v13c0 12-8 20-18 25-10-5-18-13-18-25v-13z" />
        <Words x={228} y={214} lines="is guaranteed" size={24} anchor="start" className="sc-blue s32-guaranteed sc-step" />
      </Hot>
      <Hot words="shall not be suspended" box={[220, 226, 260, 30]}>
        <Words x={228} y={248} lines="shall not be suspended" size={22} anchor="start" className="sc-red s32-suspend sc-step" />
      </Hot>
      <Hot words="writs in the nature of habeas corpus, mandamus, prohibition, quo warranto and certiorari" box={[14, 262, 572, 112]}>
        <path className="s32-bus sc-line-stroke" d={`M520 190V276M72 276H520${WRITS_32.map((_, i) => `M${72 + i * 112} 276V300`).join('')}`} />
        {WRITS_32.map((w, i) => {
          const x = 72 + i * 112;
          return (
            <g key={w} className="s32-writ sc-step">
              <rect x={x - 52} y={300} width="104" height="64" rx="12" className="sc-token" />
              <Words x={x} y={w.includes(' ') ? 326 : 339} lines={w.split(' ')} size={18} className="sc-law" />
            </g>
          );
        })}
      </Hot>
    </Scene>
  );
}

/**
 * The illustrated Articles: the question each answers (the heading of its page, ten words at most), one sentence in
 * Nyayam's draft voice (twenty words at most), the scene, and the words it draws (each checked against the text).
 */
export const SCENES = {
  14: {
    question: 'Does the law treat everyone as equals?',
    sentence: 'The State may not deny any person in India equality before the law, or the laws’ equal protection.',
    Picture: Scene14,
    words: ['The State', 'shall not deny', 'any person', 'equality before the law', 'the equal protection of the laws', 'equal protection of the laws', 'within the territory of India'],
  },
  17: {
    question: 'Is untouchability still allowed?',
    sentence: 'No. It is abolished in every form, and enforcing any disability arising from it is a punishable offence.',
    Picture: Scene17,
    words: ['“Untouchability”', '“Untouchability” is abolished', 'is abolished', 'its practice in any form is forbidden', 'an offence punishable in accordance with law'],
  },
  19: {
    question: 'Which freedoms does every citizen have?',
    sentence: 'Six freedoms. The State may limit each only by reasonable restrictions, in the interests the Article lists.',
    Picture: Scene19,
    words: ['All citizens', 'All citizens shall have the right', 'reasonable restrictions', ...FREEDOMS_19.filter((f) => !f.omitted).flatMap((f) => [f.words, f.lines.join(' ')])],
  },
  21: {
    question: 'Can my life or liberty be taken away?',
    sentence: 'Only according to a procedure established by law. Otherwise, no person may be deprived of either.',
    Picture: Scene21,
    words: ['No person', 'his life or personal liberty', 'shall be deprived of', 'except according to procedure established by law', 'except according to', 'procedure established by law'],
  },
  '21A': {
    question: 'Must the State educate every child?',
    sentence: 'Every child aged six to fourteen: free and compulsory education, in the manner a law sets out.',
    Picture: Scene21A,
    words: ['The State', 'shall provide', 'free and compulsory education', 'all children', 'all children of the age of six to fourteen years', 'six', 'fourteen', 'in such manner as the State may, by law, determine'],
  },
  32: {
    question: 'Where can I go when a fundamental right is broken?',
    sentence: 'Straight to the Supreme Court, which can issue orders and writs to enforce the rights in Part III.',
    Picture: Scene32,
    words: ['the Supreme Court', 'The right to move the Supreme Court', 'move the Supreme Court', 'is guaranteed', 'shall not be suspended', 'writs in the nature of habeas corpus, mandamus, prohibition, quo warranto and certiorari', ...WRITS_32],
  },
};
