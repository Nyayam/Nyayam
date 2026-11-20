// The comprehension study's own pages (#/study…): the moderator's console, the participant's welcome, and condition A
// — the plain text, as a conventional legal website would show it (no explanation, no views, no questions). Condition B
// is the Nyayam prototype itself. See STUDY_PROTOCOL.md. Research only — concept, not approved.
import { useEffect, useMemo, useState } from 'react';
import { PARTS, getArticle, headingOf, lineRolesOf, loadTexts, neighbours, recordOf, textIfLoaded } from '../nyayam/data/law.js';
import { verbatim } from '../nyayam/data/text.js';
import { CONDITIONS, CRITERIA, KEYS, ORDERS, TASKS } from './protocol.js';
import { activeId, autoScore, clauseScore, createSession, deviceNow, download, remove, sessions, setActive, toCSV, update } from './store.js';

const pct = (a) => (a.length ? `${Math.round((100 * a.filter(Boolean).length) / a.length)} %` : '—');

// ---------- condition A: the plain text ----------
function PlainFrame({ children }) {
  return (
    <div className="plain">
      <header className="plain-head">
        <a href="#/study/plain" className="plain-home">
          The Constitution of India
        </a>
        <span className="plain-ed">as on 1 May 2024</span>
      </header>
      <main id="main" tabIndex={-1} className="plain-main">
        {children}
      </main>
    </div>
  );
}

function PlainContents() {
  return (
    <PlainFrame>
      <h1 className="plain-h1">Contents</h1>
      {PARTS.map((p) => (
        <section key={p.id} className="plain-part">
          <h2 className="plain-h2">
            Part {p.id} — {p.title}
          </h2>
          <ul>
            {p.articles.map((a) => (
              <li key={a.n}>
                <a href={`#/study/plain/${a.n}`} className="plain-link">
                  {a.n}. {headingOf(a)}
                  {a.omitted ? ' (omitted)' : ''}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </PlainFrame>
  );
}

function PlainArticle({ n }) {
  const a = getArticle(n);
  const rec = a && recordOf(a);
  const [text, setText] = useState(() => (a && !rec ? textIfLoaded(a.n) : null));
  useEffect(() => {
    if (!a || rec || text != null) return undefined;
    let live = true;
    loadTexts().then((m) => live && setText(m.get(a.n) ?? ''));
    return () => {
      live = false;
    };
  }, [a, rec, text]);
  if (!a) return <PlainFrame><p>There is no Article {n}.</p></PlainFrame>;
  // The same clause ids as the Article Explorer, so "point to the words" means the same thing in both conditions.
  const rows = rec ? rec.clauses.map((c) => ({ id: c.id, text: verbatim(c.p) })) : lineRolesOf(text ?? '').map((l, i) => ({ id: `l${i}`, text: l.line }));
  const { prev, next } = neighbours(a);
  return (
    <PlainFrame>
      <p className="plain-crumb">
        Part {a.part}
        {a.group ? ` — ${a.group}` : ''}
      </p>
      <h1 className="plain-h1">Article {a.n}</h1>
      <ol className="plain-text" aria-label="The text, clause by clause">
        {rows.map((r) => (
          <li key={r.id} id={`clause-${r.id}`} className="plain-row">
            <p className="plain-law">{r.text}</p>
          </li>
        ))}
      </ol>
      <nav className="plain-nav" aria-label="Other Articles">
        {prev && <a href={`#/study/plain/${prev.n}`} className="plain-link">← Article {prev.n}</a>}
        <a href="#/study/plain" className="plain-link">Contents</a>
        {next && <a href={`#/study/plain/${next.n}`} className="plain-link">Article {next.n} →</a>}
      </nav>
    </PlainFrame>
  );
}

// ---------- the participant's welcome ----------
function Welcome() {
  return (
    <div className="plain">
      <main id="main" tabIndex={-1} className="plain-main">
        <h1 className="plain-h1">Thank you for taking part</h1>
        <p className="plain-p">You will read two Articles of the Constitution of India, one at a time, each on a different kind of page. After each one, a few short questions appear at the bottom of the screen.</p>
        <p className="plain-p">This is a test of the pages, not of you. Look things up any way you like. If you do not know an answer, say so: that is useful too.</p>
        <p className="plain-p">Nothing you write is sent anywhere; it stays on this device for the research team. We do not ask for your name.</p>
      </main>
    </div>
  );
}

// ---------- the moderator's console ----------
function Console() {
  const [list, setList] = useState(sessions);
  const refresh = () => setList(sessions());
  const [p, setP] = useState(() => sessions().length + 1);
  const [device, setDevice] = useState(() => deviceNow().kind);
  const active = activeId();
  const start = (s) => {
    setActive(s.id);
    window.location.hash = '/study/start';
  };
  const results = useMemo(() => summary(list), [list]);
  return (
    <div className="plain">
      <main id="main" tabIndex={-1} className="plain-main study-console">
        <p className="plain-crumb">Research only · concept, not approved · data stays on this device</p>
        <h1 className="plain-h1">Comprehension study: moderator console</h1>
        <p className="plain-p">
          Two conditions: <strong>A, {CONDITIONS.A.label}</strong> ({CONDITIONS.A.about}) and <strong>B, {CONDITIONS.B.label}</strong> ({CONDITIONS.B.about}). Each participant reads Article 19 in one and Article 21 or 14 in the other; the order follows from their number ({ORDERS.length} orders). The protocol, consent text and scoring rules are in STUDY_PROTOCOL.md.
        </p>

        <section aria-labelledby="new-h" className="study-section">
          <h2 id="new-h" className="plain-h2">New session</h2>
          <form
            className="study-form"
            onSubmit={(e) => {
              e.preventDefault();
              const s = createSession({ p: Number(p), device });
              refresh();
              start(s);
            }}
          >
            <label>
              Participant number
              <input type="number" min="1" value={p} onChange={(e) => setP(e.target.value)} required />
            </label>
            <label>
              Device
              <select value={device} onChange={(e) => setDevice(e.target.value)}>
                <option value="phone">Phone</option>
                <option value="laptop">Laptop</option>
              </select>
            </label>
            <p className="study-text">
              Order for participant {p || '—'}: {(ORDERS[(Number(p) - 1) % ORDERS.length] ?? []).map((b) => `${b.c} · Article ${b.n}`).join(', then ')}
            </p>
            <button type="submit" className="study-btn study-go">
              Create and hand over
            </button>
          </form>
        </section>

        <section aria-labelledby="list-h" className="study-section">
          <h2 id="list-h" className="plain-h2">Sessions ({list.length})</h2>
          {list.length === 0 && <p className="plain-p">None yet.</p>}
          {list.map((s) => (
            <SessionRow key={s.id} s={s} active={s.id === active} onStart={() => start(s)} onChange={refresh} />
          ))}
          {list.length > 0 && (
            <p className="study-actions">
              <button type="button" className="study-btn" onClick={() => download('nyayam-study.json', JSON.stringify(list, null, 2), 'application/json')}>
                Export all (JSON)
              </button>
              <button type="button" className="study-btn" onClick={() => download('nyayam-study.csv', toCSV(list), 'text/csv')}>
                Export all (CSV)
              </button>
            </p>
          )}
        </section>

        <section aria-labelledby="sum-h" className="study-section">
          <h2 id="sum-h" className="plain-h2">Against the pass criteria</h2>
          <p className="plain-p">Free-text answers count once a moderator has scored them below. “—” means no data yet.</p>
          <table className="study-table">
            <thead>
              <tr>
                <th scope="col">Criterion</th>
                <th scope="col">Target</th>
                <th scope="col">A · plain</th>
                <th scope="col">B · Nyayam</th>
                <th scope="col">B · phone</th>
                <th scope="col">B · laptop</th>
              </tr>
            </thead>
            <tbody>
              {CRITERIA.map((c) => (
                <tr key={c.id}>
                  <th scope="row">{c.label}</th>
                  <td>{c.target}</td>
                  <td>{results[c.id]?.A ?? '—'}</td>
                  <td>{results[c.id]?.B ?? '—'}</td>
                  <td>{results[c.id]?.Bphone ?? '—'}</td>
                  <td>{results[c.id]?.Blaptop ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}

/** One session: progress, and the moderator's scoring of its free-text answers against the rubric. */
function SessionRow({ s, active, onStart, onChange }) {
  const done = s.answers.length;
  const total = s.order.reduce((n, b) => n + TASKS.filter((t) => !t.only || t.only.includes(b.c)).length, 0);
  const score = (i, v) => {
    update(s.id, (x) => ({ ...x, answers: x.answers.map((a, k) => (k === i ? { ...a, moderator: v } : a)) }));
    onChange();
  };
  return (
    <details className="study-session">
      <summary>
        {s.code} · {s.device.kind} · {s.order.map((b) => `${b.c}·${b.n}`).join(' → ')} · {done}/{total} answered{active ? ' · active' : ''}
      </summary>
      <p className="study-actions">
        {!s.done && (
          <button type="button" className="study-btn" onClick={onStart}>
            Resume
          </button>
        )}
        <button type="button" className="study-btn" onClick={() => download(`nyayam-study-${s.code}.json`, JSON.stringify(s, null, 2), 'application/json')}>
          Export (JSON)
        </button>
        <button
          type="button"
          className="study-btn"
          onClick={() => {
            remove(s.id);
            onChange();
          }}
        >
          Delete
        </button>
      </p>
      <ol className="study-answers">
        {s.answers.map((a, i) => {
          const key = KEYS[a.n]?.[a.task];
          const auto = autoScore(a);
          const clauses = clauseScore(a);
          return (
            <li key={`${a.block}-${a.task}`}>
              <p>
                <strong>
                  {a.c} · Article {a.n} · {a.task}
                </strong>{' '}
                ({a.ms != null ? `${Math.round(a.ms / 1000)} s` : '—'}, sure {a.confidence ?? '—'}/5)
              </p>
              <p>Answer: {a.value || (a.roles ? `law → ${a.roles.law?.role ?? '—'}, explanation → ${a.roles.explanation?.role ?? '—'}` : '—')}</p>
              {a.clauses && <p>Pointed to: {a.clauses.join(', ') || '—'} {clauses != null ? `(${clauses ? 'supports' : 'does not support'} the answer)` : ''}</p>}
              {auto != null && <p>Scored automatically: {auto ? 'correct' : 'not correct'}</p>}
              {key?.rubric && auto == null && (
                <>
                  <p className="study-rubric">{key.rubric}</p>
                  <p className="study-actions" role="group" aria-label="Moderator's score">
                    {[['accept', 'Correct'], ['partly', 'Partly'], ['wrong', 'Wrong']].map(([v, label]) => (
                      <button key={v} type="button" className="study-btn" aria-pressed={a.moderator === v} onClick={() => score(i, v)}>
                        {label}
                      </button>
                    ))}
                  </p>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/** The pass criteria, computed from scored answers, by condition and (for B) by device. */
function summary(list) {
  const out = {};
  const put = (id, group, values) => {
    out[id] = out[id] ?? {};
    out[id][group] = pct(values);
  };
  const groups = { A: (s, a) => a.c === 'A', B: (s, a) => a.c === 'B', Bphone: (s, a) => a.c === 'B' && s.device.kind === 'phone', Blaptop: (s, a) => a.c === 'B' && s.device.kind === 'laptop' };
  for (const [g, inGroup] of Object.entries(groups)) {
    const answers = list.flatMap((s) => s.answers.filter((a) => inGroup(s, a)).map((a) => a));
    const ev = answers.filter((a) => ['protects', 'limits', 'other', 'remedy'].includes(a.task) && a.moderator);
    put('evidence', g, ev.map((a) => a.moderator === 'accept' && (a.kind !== 'text-clauses' || clauseScore(a) === 1)));
    put('voices', g, answers.filter((a) => a.task === 'voices').map((a) => autoScore(a) === 1));
    const ex = answers.filter((a) => a.task === 'example');
    out.example = out.example ?? {};
    out.example[g] = ex.length ? `${ex.filter((a) => a.value === 'decided').length} of ${ex.length}` : '—';
    put('statement', g, answers.filter((a) => a.task === 'statement').map((a) => autoScore(a) === 1));
    const conf = answers.filter((a) => a.confidence >= 4 && (autoScore(a) === 0 || a.moderator === 'wrong'));
    out.confidence = out.confidence ?? {};
    out.confidence[g] = answers.length ? `${conf.length} of ${answers.length}` : '—';
  }
  out.device = { Bphone: out.evidence?.Bphone, Blaptop: out.evidence?.Blaptop };
  return out;
}

export default function Study({ path }) {
  useEffect(() => {
    document.title = 'Study — Nyayam (research)';
  }, [path]);
  if (path === '/study') return <Console />;
  if (path === '/study/start') return <Welcome />;
  if (path === '/study/plain') return <PlainContents />;
  const m = path.match(/^\/study\/plain\/([^/]+)$/);
  if (m) return <PlainArticle key={m[1]} n={decodeURIComponent(m[1])} />;
  return <Console />;
}

