// The figures each way of reading adds above the text: the grounds grid (Structure), the Articles that act on this
// one (Connections), the amendment rail (Over time), illustrative situations (In practice). Every figure is HTML or
// SVG with real text: the table is a table, the relations are links with their own quoted words.
import { useEffect, useRef } from 'react';
import { PARTS, getArticle, headingOf, mentionedBy, mentions, neighbours, partOf } from './data/law.js';
import { Draft, FAMILIES, RelationLink, familyKey } from './ui.jsx';

// ---------- Structure ----------

/** Article 19's grid: the grounds on which each freedom may be restricted, read from clauses (2) to (6). */
export function GroundsGrid({ rec, clauseById, onFocus, focusKey }) {
  const s = rec.structure;
  const cell = (col, row) => s.cells.find((c) => c.col === col && c.row === row);
  const groups = [...new Set(s.rows.map((r) => r.group))];
  const colName = (id) => clauseById[id];
  const focusCell = (c) => onFocus({ clauses: [c.clause, c.col], words: [{ clause: c.clause, words: c.words }], key: `${c.col}|${c.row}` });
  return (
    <figure className="figure">
      <figcaption className="figure-caption">
        <span className="font-semibold text-ink">{s.title}.</span> Read from clauses (2) to (6). Choose a mark to see its exact words in the text.
      </figcaption>
      {/* Wide screens: the grid itself. */}
      <div className="grounds-wrap max-md:hidden">
        <table className="grounds">
          <thead>
            <tr>
              <th scope="col" className="sr-only">
                Ground
              </th>
              {s.columns.map((id) => (
                <th key={id} scope="col" className={clauseById[id].role === 'omitted' ? 'is-omitted' : ''}>
                  <span className="tabular">{colName(id).label}</span>
                  <span className="block font-normal">{colName(id).name}</span>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g}>
              <tr>
                <th scope="colgroup" colSpan={s.columns.length + 1} className="grounds-group">
                  {g}
                </th>
              </tr>
              {s.rows
                .filter((r) => r.group === g)
                .map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.label}</th>
                    {s.columns.map((col) => {
                      const c = cell(col, r.id);
                      if (!c)
                        return (
                          <td key={col} className={clauseById[col].role === 'omitted' ? 'is-omitted' : ''}>
                            <span className="sr-only">No</span>
                          </td>
                        );
                      const label = clauseById[c.clause].label;
                      const on = focusKey === `${c.col}|${c.row}`;
                      return (
                        <td key={col}>
                          <button type="button" className="grounds-mark" data-on={on ? '' : undefined} aria-pressed={on} aria-label={`${label}: “${c.words}” may limit ${colName(col).label} ${colName(col).name.toLowerCase()}${c.note ? ` (${c.note})` : ''}`} onClick={() => focusCell(c)}>
                            {label}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
      </div>
      {/* Phones: the same facts, one freedom at a time. */}
      <ul className="space-y-3 md:hidden">
        {s.columns.map((col) => {
          const cs = s.cells.filter((c) => c.col === col);
          return (
            <li key={col} className="grounds-card">
              <p className="font-semibold">
                <span className="tabular">{colName(col).label}</span> {colName(col).name}
              </p>
              {cs.length ? (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {cs.map((c) => (
                    <li key={c.row}>
                      <button type="button" className="ground-chip" aria-pressed={focusKey === `${c.col}|${c.row}`} onClick={() => focusCell(c)}>
                        {s.rows.find((r) => r.id === c.row).label} <span className="text-ink-2">{clauseById[c.clause].label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-2">Omitted with effect from 20 June 1979; no limiting clause.</p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-4">
        <Draft />
        <ul className="mt-1 list-disc space-y-1 ps-5 text-[0.9375rem] text-pretty">
          {s.reading.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

/** One-sentence Articles: the sentence's parts, each pointing at its exact words. */
export function Anatomy({ rec, onFocus, focusKey }) {
  return (
    <figure className="figure">
      <figcaption className="figure-caption">
        <span className="font-semibold text-ink">{rec.anatomy.title}.</span> Choose a part to see its words in the text.
      </figcaption>
      <ol className="anatomy">
        {rec.anatomy.parts.map((p, i) => {
          const key = `a${i}`;
          return (
            <li key={key}>
              <button type="button" className="anatomy-part" aria-pressed={focusKey === key} onClick={() => onFocus({ clauses: [p.clause], words: [{ clause: p.clause, words: p.words }], key })}>
                <span className="anatomy-role">{p.role}</span>
                <span className="law anatomy-words">“{p.words}”</span>
              </button>
              {p.note && (
                <p className="mt-1 ps-3 text-[0.875rem] text-ink-2">
                  {p.note} <Draft className="ms-1" />
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

/** An Article without a teaching record: its structure as the edition prints it. */
export function AutoStructure({ clauses }) {
  const count = (r) => clauses.filter((c) => c.role === r).length;
  const parts = [
    [count('clause'), 'numbered clause', 'numbered clauses'],
    [count('sub-clause'), 'sub-clause', 'sub-clauses'],
    [count('proviso'), 'proviso', 'provisos'],
    [count('explanation'), 'explanation', 'explanations'],
  ].filter(([n]) => n);
  return (
    <p className="figure figure-caption">
      {parts.length ? `As printed, the text has ${parts.map(([n, one, many]) => `${n} ${n === 1 ? one : many}`).join(', ')}.` : 'As printed, the text is a single passage.'} Which clause gives a right and which limits it is not yet set out for this Article.
    </p>
  );
}

// ---------- Connections ----------

/** The Articles that act on this one, grouped by what they do, each with its own words. Connectors are drawn
 *  from each relation to the Article (SVG; hidden from assistive technology — the lists carry it all). They are drawn
 *  from a ResizeObserver, after layout, and written straight into the SVG: measuring inside the click forced a
 *  layout and a second render (profiled: ~0.5 s at 6× CPU). */
export function Relations({ article, rec }) {
  const box = useRef(null);
  const centre = useRef(null);
  const svg = useRef(null);
  const groups = Object.keys(FAMILIES)
    .map((k) => ({ k, f: FAMILIES[k], items: rec.relations.filter((r) => familyKey(r.type) === k) }))
    .filter((g) => g.items.length);
  // What switches it off matters most to a first-time reader: it leads its column; protection leads the other.
  const pick = (...ks) => ks.map((k) => groups.find((g) => g.k === k)).filter(Boolean);
  const left = pick('protect', 'define');
  const right = pick('off', 'limit');
  useEffect(() => {
    const el = box.current;
    const s = svg.current;
    if (!el || !s) return undefined;
    const draw = () => {
      s.replaceChildren();
      const B = el.getBoundingClientRect();
      const C = centre.current?.getBoundingClientRect();
      if (!C || B.width < 1000) return;
      for (const li of el.querySelectorAll('[data-rel]')) {
        const r = li.getBoundingClientRect();
        const side = li.dataset.side;
        const x1 = side === 'l' ? r.right - B.left : r.left - B.left;
        const y1 = r.top - B.top + 18;
        const x2 = side === 'l' ? C.left - B.left : C.right - B.left;
        const y2 = Math.min(Math.max(y1, C.top - B.top + 24), C.bottom - B.top - 24);
        const mx = (x1 + x2) / 2;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
        p.setAttribute('stroke', li.dataset.color);
        s.appendChild(p);
      }
    };
    // The observer's first call comes after layout: reading positions there costs no extra layout.
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rec]);
  // A plain render function, not a component: a component defined here would remount on every render.
  const column = (list, side) => (
    <div className="space-y-5">
      {list.map((g) => (
        <section key={g.k} aria-label={g.f.label}>
          <h3 className="rel-family" style={{ '--rel': g.f.color }}>
            {g.f.label}
          </h3>
          <ul className="mt-2 space-y-3">
            {g.items.map((r) => {
              const to = getArticle(r.n);
              return (
                <li key={r.n + r.type} data-rel={r.n + r.type} data-side={side} data-color={g.f.color} className="rel-item">
                  <RelationLink to={to} type={r.type} />
                  {r.condition && <p className="law rel-quote">“{r.condition} …”</p>}
                  {r.quote && <p className="law rel-quote">“{r.quote}”</p>}
                  <p className="rel-locator">
                    {r.locator}
                    {r.via ? ` ${r.via}` : ''}
                  </p>
                  {r.reading && (
                    <p className="rel-reading">
                      {r.reading} <Draft className="ms-1" />
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
  return (
    <figure className="figure">
      <figcaption className="figure-caption">
        <span className="font-semibold text-ink">What acts on Article {article.n}.</span> Each relation quotes the other Article’s own words. What each one <em>does</em> (“switches off”, “enforces”) is Nyayam’s reading: draft, not reviewed.
      </figcaption>
      <div ref={box} className="relations">
        {column(left, 'l')}
        <div ref={centre} className="relations-centre" aria-hidden="true">
          <span className="display text-[2rem] leading-none">Article {article.n}</span>
          <span className="mt-1 block text-sm text-ink-2">{headingOf(article)}</span>
        </div>
        {column(right, 'r')}
        <svg ref={svg} className="relations-lines" aria-hidden="true" />
      </div>
    </figure>
  );
}

/** Without a teaching record: the mentions by number, both ways, untyped. */
export function AutoRelations({ article }) {
  const out = mentions(article);
  const inn = mentionedBy(article);
  return (
    <figure className="figure">
      <figcaption className="figure-caption">
        Only mentions of another Article by its number are listed. What each one does to this Article is not yet set out.
      </figcaption>
      <div className="grid gap-6 sm:grid-cols-2">
        {[
          ['It mentions', out, 'mentions'],
          ['It is mentioned by', inn, 'mentioned by'],
        ].map(([title, list, type]) => (
          <section key={title} aria-label={title}>
            <h3 className="rel-family" style={{ '--rel': FAMILIES.define.color }}>
              {title}
            </h3>
            {list.length ? (
              <ul className="mt-2 space-y-2">
                {list.map((t) => (
                  <li key={t.n}>
                    <RelationLink to={t} type={type} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[0.9375rem] text-ink-2">None by number.</p>
            )}
          </section>
        ))}
      </div>
    </figure>
  );
}

// ---------- Over time ----------

export function TimeRail({ rec, step, setStep, name }) {
  const steps = rec.history.steps;
  const cur = steps[step];
  return (
    <figure className="figure">
      <fieldset>
        <legend className="figure-caption">
          <span className="font-semibold text-ink">The text at each step.</span> From {rec.history.source.replace(/^The /, 'the ')}
        </legend>
        <div className="rail" role="presentation">
          {steps.map((s, i) => (
            <label key={s.id} className="rail-step" data-on={i === step ? '' : undefined} data-past={i < step ? '' : undefined}>
              <input type="radio" className="sr-only" name={name} checked={i === step} onChange={() => setStep(i)} />
              <span className="rail-year tabular">{s.label}</span>
              <span className="rail-title">{s.title}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 text-[0.9375rem]" aria-live="polite">
        <p>
          <span className="font-semibold">{cur.when}.</span> {cur.title}.
        </p>
        {cur.cite && (
          <p className="mt-1 text-ink-2">
            <span className="law">“{cur.cite.quote}”</span> — {cur.cite.locator}
          </p>
        )}
        {cur.changes.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {cur.changes.map((ch) => (
              <li key={ch.clause + ch.mark} className="text-ink-2">
                <span className="law text-ink">{ch.footnote}</span> — footnote {ch.mark}, printed page {ch.page}
              </li>
            ))}
          </ul>
        )}
        {step === steps.length - 1 && rec.history.none && <p className="mt-2">{rec.history.none}</p>}
        {step === steps.length - 1 && !rec.history.none && <p className="mt-2 text-ink-2">Underlined words below were put there by an amendment; the margin names which.</p>}
      </div>
      {(rec.history.gaps.length > 0 || rec.history.neighbour) && (
        <div className="mt-4 space-y-2 text-[0.9375rem]">
          {rec.history.neighbour && (
            <p>
              {rec.history.neighbour.note} <span className="law text-ink-2">“{rec.history.neighbour.footnote}”</span> <span className="text-ink-2">— printed page {rec.history.neighbour.page}.</span>
            </p>
          )}
          {rec.history.gaps.length > 0 && (
            <>
              <p className="font-semibold">Not in the sources yet</p>
              <ul className="list-disc space-y-1 ps-5 text-ink-2">
                {rec.history.gaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </figure>
  );
}

// ---------- In practice ----------

export function Practice({ rec, active, setActive, clauseById, name }) {
  const cur = rec.practice.find((p) => p.id === active) ?? rec.practice[0];
  return (
    <figure className="figure">
      <figcaption className="figure-caption">
        <span className="font-semibold text-ink">Illustrative situations, placed against the words they engage.</span> Each says what the text settles, what it leaves open and who decides. None states an outcome. Not legal advice.
      </figcaption>
      <div className="practice">
        <fieldset>
          <legend className="sr-only">Choose a situation</legend>
          <ul className="space-y-1.5">
            {rec.practice.map((p) => (
              <li key={p.id}>
                <label className="practice-choice" data-on={p.id === cur.id ? '' : undefined}>
                  <input type="radio" className="sr-only" name={name} checked={p.id === cur.id} onChange={() => setActive(p.id)} />
                  {p.title}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <div className="practice-detail" aria-live="polite">
          <Draft />
          <p className="mt-1 text-lg font-semibold text-balance">{cur.title}</p>
          <p className="mt-0.5 text-sm text-ink-2">
            Engages {cur.clauses.filter((c) => clauseById[c]?.label).map((c) => clauseById[c].label).join(', ')}
            {cur.relation ? ` and Article ${cur.relation}` : ''}
          </p>
          <dl className="mt-3 space-y-3">
            <div>
              <dt className="font-semibold">What the text settles</dt>
              <dd className="mt-0.5 text-pretty">{cur.settles}</dd>
            </div>
            <div>
              <dt className="font-semibold">What it leaves open</dt>
              <dd className="mt-0.5 text-pretty">{cur.open}</dd>
            </div>
            <div>
              <dt className="font-semibold">Who decides</dt>
              <dd className="mt-0.5 text-pretty">{cur.who}</dd>
            </div>
          </dl>
        </div>
      </div>
    </figure>
  );
}

/** The honest gap: no case law is invented. */
export function CasesGap({ rec }) {
  return (
    <section aria-labelledby="cases-h" className="gap-box">
      <h3 id="cases-h" className="font-semibold">
        Important cases
      </h3>
      <p className="mt-1 text-pretty">
        Nyayam holds no reviewed case material yet, so no judgment is named or summarised here.{rec?.casesNote ? ` ${rec.casesNote}` : ' How courts have applied these words is not shown rather than invented.'}
      </p>
    </section>
  );
}

// ---------- Where it lives ----------

/** A strip of the Constitution's Parts (width = number of Articles), with this Article's place marked. */
export function Locator({ article }) {
  const total = PARTS.reduce((s, p) => s + p.articles.length, 0);
  const part = partOf(article);
  const { k, count } = neighbours(article);
  let x = 0;
  const W = 1000;
  return (
    <div>
      <svg viewBox={`0 0 ${W} 54`} className="h-auto w-full" role="img" aria-label={`Article ${article.n} is entry ${k + 1} of ${count} in Part ${part.id}, ${part.title}; Part ${part.id} is one of ${PARTS.length} Parts.`}>
        {PARTS.map((p) => {
          const w = (p.articles.length / total) * W;
          const r = { x, w };
          x += w;
          const on = p === part;
          return (
            <g key={p.id}>
              <rect x={r.x + 0.5} y={on ? 6 : 14} width={Math.max(1, r.w - 1)} height={on ? 34 : 18} className={on ? 'loc-on' : 'loc-off'} />
              {on && <rect x={r.x + (k / count) * r.w} y={0} width={Math.max(2.5, r.w / count)} height={46} className="loc-here" />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export { neighbours };
