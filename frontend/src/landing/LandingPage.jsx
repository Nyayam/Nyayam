// The landing page: "The Hand and the Word", the homepage the lead approved on 7 Oct 2026, ported from the research
// app (research/visual-direction/src/nyayam/home/) as the product's front door (DEC-065). Its buttons lead into the
// citizen flow (/start); the research app's Constitution pages are not part of the product, so Article references
// are plain text. IMAGE_PROVENANCE.md records where every image comes from. One motif: the Constitution's words, followed from the
// people who fought and argued for them, through the Draft that B. R. Ambedkar's committee settled and he introduced,
// through the many voices that changed it and the hands that signed and lettered it, into print, into the structure
// it makes today, and into the questions it answers — where Nyayam begins.
// Visual first: each scene is one image, a date and one line; the record behind it is one tap away. Everything
// sourced comes from ./story.js (each quotation checked word for word by e2e/nyayam-content.spec.js); counts come
// from the data. Scrolling is normal scrolling: observers only report where the reader is (./scroll.js).
import { Fragment, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useReducedMotion } from '../motion/index.js';
import { ARTICLES, IN_FORCE, PARTS, getPart } from './constitution.js';
import Amendments from './Amendments.jsx';
import Hero from './Hero.jsx';
import Stambh from './Stambh.jsx';
import { IMAGES } from './images.js';
import Manuscript from './Manuscript.jsx';
import register from './register.json';
import { useSeen, useStep } from './scroll.js';
import './landing.css';
import { AMBEDKAR, ARC, CHAIRMAN, DEMAND, DEMANDS, KARACHI, KINDS, OPENING, QUESTIONS, RETRIEVED, SCENES, SOURCES } from './story.js';

const EDITION = 'the Constitution of India (as on 1 May 2024)';
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const capital = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- the register of 9 December 1946, as printed ----------
let at = 0;
const PROVINCES = register.provinces.map((p) => ({
  ...p,
  // "Mr. Prasanna Deb Raikut - Passed away before taking his seat in the Assembly." is a note, not a signature.
  names: p.names.map((raw) => ({ raw, i: at++, note: raw.includes(' - ') })),
}));
const ENTRIES = at;
const SIGNED = PROVINCES.reduce((s, p) => s + p.names.filter((m) => !m.note).length, 0);
const inRegister = (raw) => PROVINCES.some((p) => p.names.some((m) => m.raw === raw));

// ---------- the Constitution, counted from the data ----------
const OMITTED = ARTICLES.filter((a) => a.omitted).length;
const MARKED = ARTICLES.filter((a) => a.marked).length;

/** Text with phrases marked: the words a demand and a guarantee share. */
function Marked({ text, marks = [] }) {
  const ranges = marks.map((m) => [text.indexOf(m), m]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
  const out = [];
  let i = 0;
  for (const [s, m] of ranges) {
    if (s < i) continue;
    if (s > i) out.push(text.slice(i, s));
    out.push(
      <mark key={s} className="hp-carry">
        {m}
      </mark>,
    );
    i = s + m.length;
  }
  if (i < text.length) out.push(text.slice(i));
  return out;
}

/** A quotation. data-src / data-article name its source, so the tests can check what the page shows. */
function Quote({ q, source, n, marks, className = '' }) {
  return (
    <blockquote className={`hp-quote ${className}`} data-src={n ? undefined : source} data-article={n}>
      <p>
        <Marked text={q} marks={marks} />
      </p>
    </blockquote>
  );
}

function Cite({ source, n, locator }) {
  if (n) {
    return (
      <p className="hp-cite">
        {locator}, {EDITION}
      </p>
    );
  }
  const s = SOURCES[source];
  return (
    <p className="hp-cite">
      <a href={s.url} className="hp-cite-link" rel="noreferrer">
        {s.title}
      </a>
      {locator ? `, ${locator}` : ''}
    </p>
  );
}

/** A photograph or manuscript page, as found. */
function Photo({ id, className = '', sizes = '100vw' }) {
  const m = IMAGES[id];
  return (
    <figure className={`hp-photo ${className}`}>
      <img src={m.src} srcSet={m.srcSet} sizes={m.srcSet ? sizes : undefined} width={m.w} height={m.h} alt={m.alt} loading="lazy" decoding="async" />
    </figure>
  );
}

/** "The record": the source passages behind a scene, one tap away. */
function Record({ items, children, label = 'From the record' }) {
  return (
    <details className="hp-record">
      <summary>{label}</summary>
      <div className="hp-record-body">
        {items?.map((r) => (
          <Fragment key={r.q}>
            {r.lead && <p className="hp-record-lead">{r.lead}</p>}
            {r.when && <p className="hp-record-lead">{r.when}</p>}
            <Quote q={r.q} source={r.source} />
            <Cite source={r.source} locator={r.locator} />
          </Fragment>
        ))}
        {children}
      </div>
    </details>
  );
}

/** What the image shows, in its source's words (visible), and who made it and where it is from (in the toggle). */
function Caption({ id, prefix = 'Photograph' }) {
  return (
    <p className="hp-credit-line">
      <span className="sr-only">{prefix}: </span>
      {IMAGES[id].caption}
    </p>
  );
}
function ImageSource({ id }) {
  const m = IMAGES[id];
  return (
    <p className="hp-record-image">
      {m.who && <span className="block">{m.who}</span>}
      Image: {m.credit}{' '}
      <a href={m.page} className="hp-cite-link" rel="noreferrer">
        {m.pageLabel ?? 'Its page on Wikimedia Commons'}
      </a>
    </p>
  );
}

// ---------- Opening ----------
function Opening({ onBegin, titleRef, reduced }) {
  const words = OPENING.q.split(' ');
  return (
    <section className="hp-dark hp-open" aria-labelledby="hp-title">
      <div className="hp-wrap">
        <p className="hp-kicker">The Constitution of India begins</p>
        <h1 id="hp-title" ref={titleRef} tabIndex={-1} className="hp-opening outline-none" data-src={OPENING.source}>
          {words.map((w, i) => (
            <Fragment key={w}>
              {i > 0 && ' '}
              <span className="hp-word" style={{ '--i': i }}>
                {w}
              </span>
            </Fragment>
          ))}
        </h1>
        <p className="hp-lede">These words were fought for, argued over, and signed by hand.</p>
        <div className="hp-open-actions">
          <button type="button" className="hp-begin" onClick={onBegin}>
            Begin <span aria-hidden="true">↓</span>
          </button>
          <Link to="/start" className="hp-skip">
            Or start with your situation
          </Link>
        </div>
      </div>
      <Hero reduced={reduced} />
    </section>
  );
}

// ---------- 1930–31: the struggle, and a demand that became a right ----------
function Struggle({ titleRef }) {
  const ref = useRef(null);
  useSeen(ref);
  const d = DEMANDS[0];
  return (
    <section ref={ref} className="hp-dark hp-struggle" aria-labelledby="hp-struggle-title">
      <div className="hp-dandi">
        <Photo id="dandi-1930" className="hp-dandi-photo hp-develop" sizes="(min-width: 1024px) 50vw, 100vw" />
        <div className="hp-dandi-text">
          <p className="hp-big" aria-hidden="true">
            1930
          </p>
          <h2 id="hp-struggle-title" ref={titleRef} tabIndex={-1} className="hp-line hp-struggle-title">
            First, a struggle.
          </h2>
          <Caption id="dandi-1930" />
          <Record label="Source">
            <ImageSource id="dandi-1930" />
          </Record>
        </div>
      </div>

      <div className="hp-wrap hp-demand" data-reveal>
        <div className="hp-demand-half">
          <p className="hp-big hp-big-sm" aria-hidden="true">
            1931
          </p>
          <p className="hp-line">A demand:</p>
          <p className="hp-demand-words" data-src={KARACHI.source}>
            <mark className="hp-carry">{DEMAND.then}</mark>
          </p>
          <p className="hp-demand-label">The Karachi Resolution of the Indian National Congress, {d.then.locator}</p>
        </div>
        <div className="hp-demand-half">
          <p className="hp-big hp-big-sm" aria-hidden="true">
            1950
          </p>
          <p className="hp-line">A right:</p>
          <p className="hp-demand-words hp-demand-now" data-article={d.now[0].n}>
            <mark className="hp-carry">{DEMAND.now}</mark>
          </p>
          <p className="hp-demand-label">
            Article 19(1)(a), the Constitution of India
          </p>
        </div>
        <Record label={`${capital(WORDS[DEMANDS.length])} demands, beside the rights they became`}>
          <p className="hp-record-lead">The resolution declared that</p>
          <Quote q={KARACHI.declares.q} source={KARACHI.source} />
          <ol className="hp-pairs">
            {DEMANDS.map((x) => (
              <li key={x.id} className="hp-pair">
                <p className="hp-record-lead">1931 · {x.then.locator}</p>
                <Quote q={x.then.q} source={KARACHI.source} marks={x.then.marks} />
                {x.now.map((c) => (
                  <Fragment key={c.locator}>
                    <p className="hp-record-lead">
                      Today · {c.locator}
                    </p>
                    <Quote q={c.q} n={c.n} marks={c.marks} />
                  </Fragment>
                ))}
              </li>
            ))}
          </ol>
          <Cite source={KARACHI.source} />
        </Record>
      </div>
    </section>
  );
}

// ---------- 1946–1950: the Assembly and the Draft, on two stages ----------
/** The first day's register as a field of type. `signed`: every name signs in. `lit`: the entries a scene is about,
 *  drawn larger and in gold among the rest (`first`: the one it is most about). On phones the type is too small to
 *  read, so each entry is drawn as a line its name's length (--n), only the people the scene is about are written
 *  out, and a scene about particular people shows only their provinces' entries (index.css). */
function RegisterField({ signed, lit, first }) {
  return (
    <div className="hp-field" data-signed={signed ? '' : undefined} data-focus={lit ? '' : undefined} data-first={first ? '' : undefined}>
      {PROVINCES.map((p) => (
        <span key={p.printed} className="hp-field-group" data-lit-group={p.names.some((m) => m.raw === first) ? 'first' : p.names.some((m) => lit?.has(m.raw)) ? '' : undefined}>
          <span className="hp-field-prov" style={{ '--n': p.printed.length }}>
            <span className="hp-field-t">{p.printed}</span>
          </span>{' '}
          {p.names.map((m) => (
            <Fragment key={m.i}>
              <span className="hp-field-name" style={{ '--i': m.i, '--n': m.raw.length }} data-note={m.note ? '' : undefined} data-lit={lit?.has(m.raw) ? (m.raw === first ? 'first' : '') : undefined}>
                <span className="hp-field-t">{m.raw}</span>
              </span>{' '}
            </Fragment>
          ))}
        </span>
      ))}
    </div>
  );
}

/** The register entries a scene lights: its own list, or the named members the register holds. */
const litOf = (s) => new Set(s.field.lit ?? s.named.map((p) => p.inRegister).filter(Boolean));

function kindOf(s) {
  if (s.register) return 'register';
  if (s.field) return 'field';
  if (s.amendments) return 'amendments';
  if (s.zoom) return 'zoom';
  if (s.words) return 'words';
  if (s.id === 'makers') return 'wide';
  if (s.image?.startsWith('gazette')) return 'document';
  return 'photo';
}

/** An image at its own proportions, as large as the frame allows, with things placed on it in per cent. */
function Fitted({ m, className = '', style, children }) {
  return (
    <div className={`hp-fit ${className}`} style={{ ...style, '--ar': m.w / m.h }}>
      <img src={m.src} srcSet={m.srcSet} sizes={m.srcSet ? '(min-width: 1024px) 50vw, 100vw' : undefined} width={m.w} height={m.h} alt="" decoding="async" />
      {children}
    </div>
  );
}
const pos = (x, y) => ({ '--x': `${x}%`, '--y': `${y}%` });

function StageFrame({ s, on, near, signed, reduced }) {
  const kind = kindOf(s);
  const img = s.image && IMAGES[s.image];
  const media = s.detail ? IMAGES[s.detail] : img;
  const inset = s.inset && IMAGES[s.inset];
  const index = SCENES.indexOf(s);
  return (
    <div className="hp-frame" data-on={on ? '' : undefined} data-kind={kind}>
      {(s.big || s.register) && <p className="hp-frame-big">{s.register ? SIGNED : s.big}</p>}
      {s.register && <RegisterField signed={signed} />}
      {s.field && near && <RegisterField lit={litOf(s)} first={s.field.first} />}
      {s.field && <p className="hp-frame-note">From the first day’s register, 9 December 1946</p>}
      {s.words && <p className="hp-frame-words">{s.words.q}</p>}
      {s.amendments && near && (
        <div className="hp-frame-media hp-amend-field">
          <Amendments tabled={s.amendments.tabled} moved={s.amendments.moved} on={on} reduced={reduced} />
        </div>
      )}
      {s.amendments && (
        <p className="hp-frame-note hp-amend-key">
          <span className="hp-key" data-k="tabled" /> an amendment tabled <span className="hp-key" data-k="moved" /> moved in the House
        </p>
      )}
      {s.zoom && near && (
        <div className="hp-frame-media hp-zoom">
          <Fitted m={media} className="hp-zoom-photo" style={pos(s.zoom.x, s.zoom.y)}>
            {s.zoom.labels.map((l) => (
              <span key={l.name} className="hp-zoom-label" style={pos(l.x, l.y)}>
                {l.name}
              </span>
            ))}
          </Fitted>
        </div>
      )}
      {s.marks && near && (
        <div className="hp-frame-media">
          <Fitted m={media} className="hp-doc">
            {s.marks.map((k) => (
              <span key={`${k.x}-${k.y}`} className="hp-doc-mark" style={{ ...pos(k.x, k.y), '--w': `${k.w}%`, '--h': `${k.h}%` }} />
            ))}
          </Fitted>
        </div>
      )}
      {media && near && !s.zoom && !s.marks && (
        <div className="hp-frame-media">
          <img src={media.src} srcSet={media.srcSet} sizes={media.srcSet ? '(min-width: 1024px) 50vw, 100vw' : undefined} width={media.w} height={media.h} alt="" decoding="async" />
          {inset && <img className="hp-frame-inset" data-wide={inset.w > inset.h ? '' : undefined} src={inset.src} width={inset.w} height={inset.h} alt="" decoding="async" />}
        </div>
      )}
      {s.field && inset && near && <img className="hp-frame-inset hp-frame-inset-solo" src={inset.src} width={inset.w} height={inset.h} alt="" decoding="async" />}
      <p className="hp-frame-count">
        {String(index + 1).padStart(2, '0')} / {String(SCENES.length).padStart(2, '0')}
      </p>
    </div>
  );
}

function Voice({ v }) {
  return (
    <figure className="hp-voice-quote">
      <blockquote data-src={v.source}>
        <p>
          {v.whole ? '' : '…'}
          {v.q}
        </p>
      </blockquote>
      {v.who && <figcaption>{v.who}</figcaption>}
    </figure>
  );
}

const prefixOf = (id) => (id.startsWith('manuscript') ? 'Manuscript' : id.startsWith('gazette') ? 'Document' : 'Photograph');

function Scene({ s, current }) {
  const present = s.named?.filter((p) => p.inRegister && inRegister(p.inRegister)) ?? [];
  const absent = s.named?.filter((p) => !p.inRegister) ?? [];
  const line = s.register ? (
    <p className="hp-line">
      <span className="hp-figure">{SIGNED}</span> members sign its register on the first day.
    </p>
  ) : (
    s.line && <p className="hp-line">{s.line}</p>
  );
  return (
    <li id={`hp-scene-${s.id}`} tabIndex={-1} className="hp-scene" data-step={s.id} data-current={current ? '' : undefined}>
      <p className="hp-scene-date">{s.date}</p>
      {s.voiceFirst && <Voice v={s.voice} />}
      {line}
      {s.words && (
        <p className="hp-line-sub" data-src={s.words.source}>
          {s.words.q}
        </p>
      )}
      {s.answer && (
        <p className="hp-line-sub hp-answer" data-src={s.answer.source}>
          {s.answer.q}
        </p>
      )}
      {s.figures && (
        <p className="hp-figures">
          {s.figures.map((f) => (
            <span key={f.label} className="hp-fig">
              <span className="hp-figure">{f.n}</span> {f.label}
            </span>
          ))}
        </p>
      )}
      {s.voice && !s.voiceFirst && <Voice v={s.voice} />}
      {s.voices?.map((v) => (
        <Voice key={v.who} v={v} />
      ))}
      {s.insetLine && <p className="hp-inset-line">{s.insetLine}</p>}
      {s.id === 'makers' &&
        s.record.map((r) => (
          <p key={r.q} className="hp-makers" data-src={r.source}>
            {r.q}
          </p>
        ))}
      {s.legible && <p className="hp-legible">Legible here: {s.legible.join(', ')}.</p>}
      {s.image && <Caption id={s.image} prefix={prefixOf(s.image)} />}
      {s.inset && <Caption id={s.inset} prefix={prefixOf(s.inset)} />}
      {s.register ? (
        <Record items={s.record} label={`All ${ENTRIES} entries, as printed`}>
          <p className="hp-record-lead">{PROVINCES.length} provinces. One entry records a member who died before taking his seat.</p>
          <ol className="hp-reg-list" aria-label={`The register: ${ENTRIES} entries`}>
            {PROVINCES.map((p) => (
              <li key={p.printed} className="hp-reg-prov">
                <span className="hp-reg-label">{p.printed}</span>{' '}
                {p.names.map((m, k) => (
                  <Fragment key={m.i}>
                    {k > 0 && ' · '}
                    <span data-register="">{m.raw}</span>
                  </Fragment>
                ))}
              </li>
            ))}
          </ol>
          <Cite source="cad-1946-12-09" locator="Presentation of Credentials and Signing of the Register" />
        </Record>
      ) : (
        <Record items={s.id === 'makers' ? null : s.record} label="Sources">
          {s.named && (
            <>
              <p className="hp-record-lead">The seven, as the motion named them:</p>
              <ol className="hp-named">
                {s.named.map((p) => (
                  <li key={p.as} data-src="cad-1947-08-29">
                    {p.as}
                  </li>
                ))}
              </ol>
              <p className="hp-record-lead">
                {capital(WORDS[present.length])} of the {WORDS[s.named.length]} are in the first day’s register, lit on the stage; {absent.map((p) => p.as).join(' and ')} are not.
              </p>
            </>
          )}
          {s.field && !s.named && <p className="hp-record-lead">On the stage, the first day’s register, with {[...litOf(s)].map((n) => `“${n}”`).join(' and ')} lit as it prints them.</p>}
          {s.id === 'makers' && <Cite source="wdl-manuscript" locator="scan page 469" />}
          {s.image && <ImageSource id={s.image} />}
          {s.inset && <ImageSource id={s.inset} />}
          {s.zoom && <p className="hp-record-image">The names on the photograph are those its source gives.</p>}
        </Record>
      )}
    </li>
  );
}

/** One stage and its scenes: the stage holds the image; the scene beside (or below) it holds the line. */
function Stage({ scenes, step, reduced }) {
  const signedFrom = scenes.findIndex((s) => s.register);
  const current = Math.max(0, scenes.findIndex((s) => s.id === step));
  return (
    <div className="hp-assembly-grid">
      <div className="hp-stage" aria-hidden="true">
        {scenes.map((s, i) => (
          // Images (and the register and the amendments) load for the scene on stage and its neighbours only.
          <StageFrame key={s.id} s={s} on={i === current} near={Math.abs(i - current) <= 2} signed={signedFrom >= 0 && step !== null && current >= signedFrom} reduced={reduced} />
        ))}
      </div>
      <ol className="hp-scenes">
        {scenes.map((s) => (
          <Scene key={s.id} s={s} current={step === s.id} />
        ))}
      </ol>
    </div>
  );
}

const FIRST = SCENES.filter((s) => s.stage === 1);
const SECOND = SCENES.filter((s) => s.stage === 2);

function Assembly({ reduced }) {
  const ref = useRef(null);
  // On phones the stage fills the top 56 % of the screen: a scene becomes current as its words rise into view.
  const step = useStep(ref, { narrowLine: 0.8 });
  return (
    <section ref={ref} className="hp-dark hp-assembly" aria-labelledby="hp-assembly-title">
      <div className="hp-wrap hp-assembly-head">
        <p className="hp-kicker">1946 – 1947</p>
        <h2 id="hp-assembly-title" className="hp-title">
          Then, an Assembly.
        </h2>
      </div>
      <Stage scenes={FIRST} step={step} reduced={reduced} />
    </section>
  );
}

/** One person, then the many: the Chairman of the Drafting Committee, large, before the work the record credits. */
function Draft({ reduced }) {
  const ref = useRef(null);
  const step = useStep(ref, { narrowLine: 0.8 });
  useSeen(ref);
  const m = IMAGES[CHAIRMAN.image];
  const parts = CHAIRMAN.name.split(' ');
  return (
    <section ref={ref} className="hp-dark hp-assembly hp-draft" aria-labelledby="hp-chair-title">
      <div className="hp-chair">
        <figure className="hp-chair-photo hp-develop">
          <img src={m.src} srcSet={m.srcSet} sizes="(min-width: 1024px) 60vw, 100vw" width={m.w} height={m.h} alt={m.alt} loading="lazy" decoding="async" />
        </figure>
        <div className="hp-chair-text" data-reveal>
          <h2 id="hp-chair-title" className="hp-chair-name">
            <span className="hp-chair-initials">{parts.slice(0, -1).join(' ')}</span> <span className="hp-chair-surname">{parts.at(-1)}</span>
          </h2>
          <p className="hp-chair-role">{CHAIRMAN.role}</p>
          <p className="hp-chair-years">{CHAIRMAN.years}</p>
          <Caption id={CHAIRMAN.image} />
          <Record items={CHAIRMAN.basis} label="Sources">
            <ImageSource id={CHAIRMAN.image} />
          </Record>
        </div>
      </div>
      <Stage scenes={SECOND} step={step} reduced={reduced} />
    </section>
  );
}

// ---------- Today: a living framework, and the questions it answers ----------
const partLabel = (id) => {
  const p = getPart(id);
  return `Part ${p.id}, ${p.title}`;
};
const list = (ns) => (ns.length === 1 ? `Article ${ns[0]}` : `Articles ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`);

/** What the map shows for the current step, and the one line under it that says so. */
function mapState(step) {
  if (step?.startsWith('kind-')) {
    const k = KINDS.find((x) => `kind-${x.id}` === step);
    const part = getPart(k.part);
    return { lit: new Set(part.articles.map((a) => a.n)), caption: `${partLabel(k.part)}: ${part.articles.length} entries` };
  }
  if (step === 'amended') return { amended: true, caption: `${MARKED} Articles in force carry amendment marks` };
  if (step?.startsWith('q-')) {
    const q = QUESTIONS.find((x) => `q-${x.id}` === step);
    return { lit: new Set(q.lands), caption: list(q.lands) };
  }
  return { caption: `${PARTS.length} Parts · ${ARTICLES.length} entries` };
}

function ConstitutionMap({ state }) {
  return (
    <figure className="hp-map" data-amended={state.amended ? '' : undefined}>
      <div className="hp-map-grid" role="img" aria-label={`The Constitution as a map: ${PARTS.length} Parts and ${ARTICLES.length} entries, one mark for each entry.`}>
        {PARTS.map((p) => (
          <div key={p.id} className="hp-map-part">
            <span className="hp-map-n">{p.id}</span>
            <span className="hp-map-cells">
              {p.articles.map((a) => (
                <span key={a.n} className="hp-cell" data-k={a.omitted ? 'omitted' : a.marked ? 'marked' : undefined} data-lit={state.lit?.has(a.n) ? '' : undefined} />
              ))}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="hp-map-cap">{state.caption}</figcaption>
    </figure>
  );
}

function Framework() {
  const ref = useRef(null);
  const step = useStep(ref);
  const state = useMemo(() => mapState(step), [step]);
  const cur = (id) => (step === id ? '' : undefined);
  return (
    <section ref={ref} className="hp-paper hp-framework" aria-labelledby="hp-framework-title">
      <div className="hp-mapped">
        <div className="hp-map-col">
          <ConstitutionMap state={state} />
        </div>
        <div className="hp-flow">
          <div className="hp-tstep" data-step="parts" data-current={cur('parts')}>
            <p className="hp-kicker">Today</p>
            <h2 id="hp-framework-title" className="hp-title">
              A living framework.
            </h2>
            <p className="hp-tline">
              <span className="hp-figure">{ARTICLES.length}</span> entries in <span className="hp-figure">{PARTS.length}</span> Parts, one mark each. The {OMITTED} hollow marks are omitted: the number stays, the words do not.
            </p>
          </div>
          <div className="hp-tstep" data-step="amended" data-current={cur('amended')}>
            <p className="hp-tline">
              <span className="hp-figure">{MARKED}</span> of the {IN_FORCE} Articles in force carry the edition’s amendment marks. It is still being amended.
            </p>
          </div>
          {KINDS.map((k) => (
            <div key={k.id} className="hp-tstep" data-step={`kind-${k.id}`} data-current={cur(`kind-${k.id}`)}>
              <p className="hp-tline">
                <strong>{partLabel(k.part)}.</strong> {k.line}
              </p>
            </div>
          ))}
          <div className="hp-questions-head">
            <p className="hp-kicker">Your questions</p>
            <h2 className="hp-title">Its words answer yours.</h2>
          </div>
          <ul className="hp-questions">
            {QUESTIONS.map((q) => (
              <li key={q.id} className="hp-tstep hp-q" data-step={`q-${q.id}`} data-current={cur(`q-${q.id}`)}>
                {/* Only the refund question has a place in the product: the citizen flow (DEC-065). The others are
                    answered by Articles, and the product has no Article pages, so they stay as text. */}
                {q.id === 'refund' ? (
                  <Link to="/start" className="hp-q-link">
                    {q.voice}
                  </Link>
                ) : (
                  <span className="hp-q-link">{q.voice}</span>
                )}
                <p className="hp-q-where">{q.where}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ---------- Nyayam ----------
/** The story in six lines, the past ones beside images already met; they arrive one by one. */
function Arc() {
  const ref = useRef(null);
  useSeen(ref);
  return (
    <div ref={ref}>
      <ol className="hp-arc" data-reveal>
        {ARC.map((a, i) => {
          const m = a.image && IMAGES[a.image];
          return (
            <li key={a.t} className="hp-arc-line" style={{ '--i': i }} data-now={m ? undefined : ''}>
              {m && <img className="hp-arc-img" src={m.small ?? m.src} width={m.w} height={m.h} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
              <span>{a.t}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Bridge({ reduced }) {
  return (
    <section className="hp-bridge" aria-labelledby="hp-bridge-title">
      <div className="hp-wrap">
        {/* The six lines, with the Lion Capital standing on the last one's baseline (DEC-066). */}
        <div className="hp-bridge-arc">
          <Arc />
          <Stambh reduced={reduced} />
        </div>
        <figure className="hp-ambedkar">
          <blockquote data-src={AMBEDKAR.source}>
            <p>{AMBEDKAR.q}</p>
          </blockquote>
          <figcaption>
            {AMBEDKAR.who}, {AMBEDKAR.date}
          </figcaption>
        </figure>
        <p className="hp-bridge-turn">Its words are not always easy to understand.</p>
        <p className="hp-kicker">Nyayam</p>
        <h2 id="hp-bridge-title" className="hp-title hp-title-wide">
          The Constitution belongs to everyone. Understanding it should too.
        </h2>
        <Link to="/start" className="hp-invite">
          Start with your situation <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <section className="hp-sources" aria-labelledby="hp-sources-title">
      <div className="hp-wrap">
        <h2 id="hp-sources-title" className="hp-sources-title">
          Sources and images
        </h2>
        <p className="hp-sources-lede">
          Every quotation on this page is checked word for word against its source by the prototype’s tests (retrieved {RETRIEVED} unless noted). Every image is a real photograph or manuscript page from a named source; none is generated or retouched.
        </p>
        <details className="hp-record">
          <summary>Texts ({Object.keys(SOURCES).length})</summary>
          <ul className="hp-sources-list">
            {Object.entries(SOURCES).map(([k, s]) => (
              <li key={k}>
                <a href={s.url} className="hp-cite-link" rel="noreferrer">
                  {s.title}
                </a>
                <span className="block text-ink-2">
                  {s.by}
                  {s.note ? `. ${s.note}` : '.'}
                </span>
              </li>
            ))}
          </ul>
        </details>
        <details className="hp-record">
          <summary>Images ({Object.keys(IMAGES).length})</summary>
          <ul className="hp-sources-list">
            {Object.entries(IMAGES).map(([k, m]) => (
              <li key={k}>
                <a href={m.page} className="hp-cite-link" rel="noreferrer">
                  {m.caption}
                </a>
                <span className="block text-ink-2">{m.credit}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const reduced = useReducedMotion();
  const first = useRef(null);
  const title = useRef(null);
  const { key } = useLocation();
  // As PageHeading does for the flow: the document title, and focus at the top after an in-app navigation (the
  // first page load leaves focus alone, so the first Tab still reaches the skip link).
  useEffect(() => {
    document.title = 'Nyayam';
    if (key !== 'default') title.current?.focus();
  }, [key]);
  const begin = () => {
    const el = first.current;
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  };
  return (
    <div className="hp-story">
      <Opening onBegin={begin} titleRef={title} reduced={reduced} />
      <Struggle titleRef={first} />
      <Assembly reduced={reduced} />
      <Draft reduced={reduced} />
      <Manuscript />
      <Framework />
      <Bridge reduced={reduced} />
      <Sources />
    </div>
  );
}
