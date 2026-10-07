// The understanding surfaces of the Constitution in Relief: real DOM text, always. The space shows where and
// what connects; these panels say what it is and what it says.
import { FAMILIES, clauses } from './model.js';

const ROLE_LABEL = { clause: 'Clause', 'sub-clause': 'Sub-clause', proviso: 'Proviso', explanation: 'Explanation', text: '' };

export function Go({ a, onGo, relation }) {
  return (
    <button
      type="button"
      onClick={() => onGo(a)}
      className="group flex w-full items-start gap-3 rounded-xl px-3 py-2 text-start hover:bg-table"
    >
      <span className="mt-1 size-2.5 shrink-0 rounded-sm" style={{ background: a.partRef.family.color }} aria-hidden="true" />
      <span className="min-w-0">
        <span className="font-semibold">Article {a.n}</span> <span className="text-ink-2">{a.heading}</span>
        <span className="block text-[0.8125rem] text-ink-2">
          {relation ? `${relation}, ` : ''}Part {a.part}: {a.partRef.title}
        </span>
      </span>
    </button>
  );
}

export function Stats({ model }) {
  const inForce = model.articles.filter((a) => !a.omitted).length;
  const rows = [
    ['Parts', model.parts.length],
    ['Articles in force', inForce],
    ['Omitted entries', model.articles.length - inForce],
    ['Mentions between Articles', model.arcs.length],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-sm text-ink-2">{k}</dt>
          <dd className="display text-3xl tabular">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Legend() {
  return (
    <ul className="space-y-1.5 text-sm">
      {FAMILIES.map((f) => (
        <li key={f.id} className="flex items-center gap-2.5">
          <span className="size-3 shrink-0 rounded-sm" style={{ background: f.color }} aria-hidden="true" />
          {f.label}
        </li>
      ))}
    </ul>
  );
}

export function IntroPanel({ model, onPart, onGo }) {
  const starts = ['21', '32', '14', '368', '356', '330A'].map((n) => model.byN.get(n)).filter(Boolean);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-ink-2">{model.source.title.replace(/ \(.*$/, '')}</p>
        <h2 className="display mt-1 text-[2.25rem] leading-none">The whole Constitution</h2>
        <p className="mt-2 text-ink-2 text-pretty">As on 1 May 2024: amendments up to the One Hundred and Sixth Amendment Act, 2023.</p>
      </div>
      <Stats model={model} />
      <div>
        <h3 className="font-semibold">How to read the space</h3>
        <ul className="mt-2 space-y-1.5 text-[0.9375rem] text-pretty">
          <li>Each block is an Article. Its height shows how much text it has.</li>
          <li>Each territory is a Part, in reading order, like a page: Part I at the far left, Part XXII nearest you.</li>
          <li>Select a Part or an Article: what connects to it rises, and everything stays where it lives.</li>
        </ul>
      </div>
      <div>
        <h3 className="font-semibold">Start with an Article</h3>
        <ul className="mt-1">
          {starts.map((a) => (
            <li key={a.n}>
              <Go a={a} onGo={onGo} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold">Families of Parts</h3>
        <div className="mt-2">
          <Legend />
        </div>
      </div>
      <div>
        <h3 className="font-semibold">Parts</h3>
        <ul className="mt-1">
          {model.parts.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onPart(p)} className="flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-start hover:bg-table">
                <span className="display w-14 shrink-0 text-lg" style={{ color: p.family.color }}>
                  Part {p.id}
                </span>
                <span className="min-w-0 flex-1">{p.title}</span>
                <span className="text-sm text-ink-2 tabular">{p.articles.filter((a) => !a.omitted).length}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function PartPanel({ part, onGo, onUp }) {
  const inForce = part.articles.filter((a) => !a.omitted);
  const outside = new Set();
  const inside = new Set();
  for (const a of part.articles) {
    for (const t of a.out) if (t.partRef !== part) outside.add(t);
    for (const t of a.in) if (t.partRef !== part) inside.add(t);
  }
  const groups = [];
  for (const a of part.articles) {
    const g = a.group ?? 'Articles';
    if (!groups.length || groups.at(-1).name !== g) groups.push({ name: g, articles: [] });
    groups.at(-1).articles.push(a);
  }
  return (
    <div className="space-y-5">
      <div>
        <button type="button" onClick={onUp} className="min-h-10 text-sm font-semibold underline underline-offset-4">
          The whole Constitution
        </button>
        <p className="mt-2 text-sm font-semibold" style={{ color: part.family.color }}>
          {part.family.label}
        </p>
        <h2 className="display mt-1 text-[2.25rem] leading-none">Part {part.id}</h2>
        <p className="mt-1 text-xl leading-snug text-balance">{part.title}</p>
      </div>
      <p className="text-[0.9375rem] text-pretty">
        {inForce.length} Articles in force{part.articles.length > inForce.length ? `, ${part.articles.length - inForce.length} omitted` : ''}. Its
        Articles mention {outside.size} {outside.size === 1 ? 'Article' : 'Articles'} in other Parts, and {inside.size} {inside.size === 1 ? 'Article elsewhere mentions' : 'Articles elsewhere mention'} them.
      </p>
      {groups.map((g) => (
        <section key={g.name + g.articles[0].n}>
          <h3 className="text-sm font-semibold text-ink-2">{g.name}</h3>
          <ul className="mt-1">
            {g.articles.map((a) => (
              <li key={a.n}>
                <button type="button" onClick={() => onGo(a)} className={`w-full rounded-xl px-3 py-1.5 text-start hover:bg-table ${a.omitted ? 'text-ink-2' : ''}`}>
                  <span className="font-semibold">{a.n}</span> {a.heading}
                  {a.omitted && ' (omitted)'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ArticlePanel({ article: a, onGo, onPart, onAct, history = true }) {
  const list = a.partRef.articles;
  const k = list.indexOf(a);
  const prev = list[k - 1];
  const next = list[k + 1];
  const lines = clauses(a.text ?? '');
  return (
    <div className="space-y-6">
      <div>
        <button type="button" onClick={() => onPart(a.partRef)} className="min-h-10 text-start text-sm font-semibold underline underline-offset-4" style={{ color: a.partRef.family.color }}>
          Part {a.part}: {a.partRef.title}
          {a.group ? ` — ${a.group}` : ''}
        </button>
        <h2 className="display mt-1 text-[2.5rem] leading-none">Article {a.n}</h2>
        <p className="mt-1.5 text-xl leading-snug text-balance">{a.heading}</p>
        {a.omitted && <p className="mt-2 rounded-lg bg-table px-3 py-2 text-sm">This entry is omitted from the Constitution; the edition keeps its place.</p>}
      </div>

      <nav aria-label="In this panel" className="flex flex-wrap gap-1.5 text-sm">
        {[
          ['where', 'Where it is'],
          ['says', 'What it says'],
          ['plain', 'Plain language'],
          ['connects', 'Connections'],
          ...(history ? [['history', 'History']] : []),
        ].map(([id, label]) => (
          <a key={id} href={`#relief-${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`relief-${id}`)?.scrollIntoView({ block: 'start', behavior: document.documentElement.dataset.reducedMotion === 'true' ? 'auto' : 'smooth' }); }} className="inline-flex min-h-9 items-center rounded-full bg-table px-3 font-semibold hover:bg-rule">
            {label}
          </a>
        ))}
      </nav>

      <section id="relief-where" aria-labelledby="relief-where-h">
        <h3 id="relief-where-h" className="font-semibold">Where it is</h3>
        <p className="mt-1 text-[0.9375rem] text-pretty">
          Entry {k + 1} of {list.length} in Part {a.part}
          {a.group ? `, in the group “${a.group}”` : ''}.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {prev && (
            <button type="button" onClick={() => onGo(prev)} className="min-h-10 rounded-full bg-table px-3.5 text-sm font-semibold hover:bg-rule">
              Before it: {prev.n}
            </button>
          )}
          {next && (
            <button type="button" onClick={() => onGo(next)} className="min-h-10 rounded-full bg-table px-3.5 text-sm font-semibold hover:bg-rule">
              After it: {next.n}
            </button>
          )}
        </div>
      </section>

      <section id="relief-says" aria-labelledby="relief-says-h">
        <h3 id="relief-says-h" className="font-semibold">What it says</h3>
        {a.text ? (
          <div className="mt-2 rounded-2xl bg-night px-4 py-4 text-[#e8eaee]">
            <ol className="space-y-2">
              {lines.map((l, i) => (
                <li key={i} className={`law text-[0.9375rem] leading-relaxed ${l.role === 'sub-clause' ? 'ps-5' : ''} ${l.role === 'proviso' || l.role === 'explanation' ? 'border-s-2 border-[#5a6270] ps-3' : ''}`}>
                  {(l.role === 'proviso' || l.role === 'explanation') && <span className="block font-sans text-[0.75rem] text-[#aab1bd]">{ROLE_LABEL[l.role]}</span>}
                  {l.line}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[0.75rem] text-[#aab1bd]">Verbatim from the 1 May 2024 edition. Square brackets and the numbers before them are the edition’s amendment marks.</p>
          </div>
        ) : (
          <p className="mt-1 text-ink-2">No text: this entry is omitted.</p>
        )}
      </section>

      <section id="relief-plain" aria-labelledby="relief-plain-h">
        <h3 id="relief-plain-h" className="font-semibold">In plain language</h3>
        <p className="mt-1 rounded-xl border-2 border-dashed border-rule px-4 py-3 text-[0.9375rem] text-ink-2 text-pretty">
          Not written. Nyayam shows a plain-language explanation only after legal review (constraint C2), so this research
          prototype leaves the space empty rather than guess.
        </p>
      </section>

      <section id="relief-connects" aria-labelledby="relief-connects-h">
        <h3 id="relief-connects-h" className="font-semibold">What it connects to</h3>
        {a.out.length === 0 && a.in.length === 0 && a.partRefs.length === 0 && (
          <p className="mt-1 text-[0.9375rem] text-ink-2 text-pretty">It mentions no other Article by number, and no Article mentions it.</p>
        )}
        {a.out.length > 0 && (
          <>
            <p className="mt-2 text-sm font-semibold text-ink-2">It mentions</p>
            <ul>{a.out.map((t) => <li key={t.n}><Go a={t} onGo={onGo} /></li>)}</ul>
          </>
        )}
        {a.in.length > 0 && (
          <>
            <p className="mt-2 text-sm font-semibold text-ink-2">It is mentioned by</p>
            <ul>{a.in.map((t) => <li key={t.n}><Go a={t} onGo={onGo} /></li>)}</ul>
          </>
        )}
        {a.partRefs.length > 0 && <p className="mt-2 text-[0.9375rem]">It mentions {a.partRefs.map((p) => `Part ${p}`).join(', ')}.</p>}
        <p className="mt-2 text-[0.8125rem] text-ink-2 text-pretty">Only mentions of another Article by its number are counted. No relationship is inferred.</p>
      </section>

      {history && (
      <section id="relief-history" aria-labelledby="relief-history-h">
        <h3 id="relief-history-h" className="font-semibold">History</h3>
        {a.events.length === 0 ? (
          <p className="mt-1 text-[0.9375rem] text-ink-2">The edition’s footnotes name no Amendment Act for this entry.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {a.events.map((e) => (
              <li key={e.key} className="border-s-2 border-rule ps-3">
                <p className="font-semibold">
                  The Constitution ({e.name}) Act, {e.year}
                </p>
                <p className="law text-[0.875rem] text-ink-2">{e.note}</p>
                <button type="button" onClick={() => onAct(e.key)} className="mt-1 min-h-10 text-sm font-semibold underline underline-offset-4">
                  See every Article this Act changed
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[0.8125rem] text-ink-2">Footnotes are matched to Articles automatically by their marks on each page; a note can land on a neighbour.</p>
      </section>
      )}
    </div>
  );
}

export function SearchPanel({ query, results, onGo, onClear }) {
  const byPart = new Map();
  for (const { a } of results) {
    if (!byPart.has(a.partRef)) byPart.set(a.partRef, []);
    byPart.get(a.partRef).push(a);
  }
  return (
    <div className="space-y-5">
      <div>
        <h2 className="display text-[2rem] leading-none">
          {results.length} {results.length === 1 ? 'Article' : 'Articles'} for “{query}”
        </h2>
        <p className="mt-2 text-[0.9375rem] text-ink-2 text-pretty">
          Matches rise in place, so you can see where they live across the Constitution. Numbers first, then headings, then
          the text.
        </p>
        <button type="button" onClick={onClear} className="mt-2 min-h-10 text-sm font-semibold underline underline-offset-4">
          Clear the search
        </button>
      </div>
      {[...byPart].map(([p, list]) => (
        <section key={p.id}>
          <h3 className="flex items-baseline gap-2 text-sm font-semibold">
            <span style={{ color: p.family.color }}>Part {p.id}</span>
            <span className="text-ink-2">{p.title}</span>
            <span className="ms-auto text-ink-2 tabular">{list.length}</span>
          </h3>
          <ul className="mt-1">
            {list.map((a) => (
              <li key={a.n}>
                <button type="button" onClick={() => onGo(a)} className="w-full rounded-xl px-3 py-1.5 text-start hover:bg-table">
                  <span className="font-semibold">{a.n}</span> {a.heading}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function HistoryPanel({ model, act, year, onAct, onYear, onGo }) {
  const decades = [];
  for (const x of model.acts) {
    const d = `${Math.floor(x.year / 10) * 10}s`;
    if (!decades.length || decades.at(-1).d !== d) decades.push({ d, acts: [] });
    decades.at(-1).acts.push(x);
  }
  return (
    <div className="space-y-5">
      <div>
        <h2 className="display text-[2.25rem] leading-none">How it has changed</h2>
        <p className="mt-2 text-[0.9375rem] text-pretty">
          Every footnote that names a Constitution Amendment Act becomes a ring above its Article, at the height of its
          year: 1950 at the ground, 2024 at the top.
        </p>
      </div>
      <label className="block">
        <span className="flex items-baseline justify-between text-sm font-semibold">
          Show amendments up to <span className="display text-3xl tabular">{year}</span>
        </span>
        <input type="range" min="1950" max="2024" value={year} onChange={(e) => onYear(Number(e.target.value))} className="mt-1 h-11 w-full accent-ink" aria-valuetext={`Up to ${year}`} />
      </label>
      {act && (
        <section className="rounded-2xl bg-table p-4">
          <h3 className="font-semibold">
            The Constitution ({act.name}) Act, {act.year}
          </h3>
          <p className="text-sm text-ink-2">Its footnotes appear on {act.articles.size} entries:</p>
          <ul className="mt-1">
            {[...act.articles].sort((x, y) => x.index - y.index).map((a) => (
              <li key={a.n}>
                <Go a={a} onGo={onGo} />
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onAct(null)} className="mt-1 min-h-10 text-sm font-semibold underline underline-offset-4">
            Show every Act again
          </button>
        </section>
      )}
      <div>
        <h3 className="font-semibold">Amendment Acts named in the footnotes</h3>
        {decades.map((d) => (
          <section key={d.d} className="mt-2">
            <h4 className="text-sm font-semibold text-ink-2">{d.d}</h4>
            <ul className="mt-0.5 grid gap-x-3 sm:grid-cols-2 xl:grid-cols-1">
              {d.acts.map((x) => (
                <li key={x.key}>
                  <button type="button" aria-pressed={act?.key === x.key} onClick={() => onAct(x.key)} className={`flex w-full items-baseline gap-2 rounded-lg px-2.5 py-1.5 text-start text-sm ${act?.key === x.key ? 'bg-ink text-paper' : 'hover:bg-table'}`}>
                    <span className="tabular">{x.year}</span>
                    <span className="min-w-0 flex-1">{x.name}</span>
                    <span className="tabular opacity-70">{x.articles.size}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-[0.8125rem] text-ink-2 text-pretty">Footnotes are matched to Articles automatically; a note can land on a neighbour. Research data, not verified.</p>
    </div>
  );
}
