// The participant's task bar, shown over the condition pages while a study session is active. One task at a time:
// the question, an answer, and where needed "point to the words" (tap clauses in the text), the two-voices task on a
// grey page (tap the law, then Nyayam's explanation), and how sure they are. Everything is timed and kept on this
// device (./store.js). It never says whether an answer is right. Research only — concept, not approved.
import { useEffect, useState } from 'react';
import { CONDITIONS } from './protocol.js';
import { activeSession, current, logEvent, setActive, update } from './store.js';

/** Whose voice a tapped passage is: the law's words, Nyayam's explanation, or neither (the interface). */
export function roleOf(el) {
  if (el.closest('.law, .desk-law, .plain-law')) return 'law';
  if (el.closest('.note, .article-meaning, .answer, .aid, .rel-reading, .practice-detail, .match')) return 'explanation';
  return 'other';
}
const snippet = (el) => (el.closest('p, li, blockquote, div')?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);

// `path` re-renders the bar on every navigation, so the chosen clauses are re-marked on the new page.
export default function TaskBar({ path }) { // eslint-disable-line no-unused-vars
  const [s, setS] = useState(activeSession);
  const [open, setOpen] = useState(true);
  const [mode, setMode] = useState(null); // 'point' | 'roles'
  const [draft, setDraft] = useState({});
  const cur = current(s);

  // Where the participant goes, and which view they read it in.
  useEffect(() => {
    if (!s) return undefined;
    const onHash = () => logEvent(s.id, 'route', { to: window.location.hash });
    const onView = (e) => logEvent(s.id, 'view', e.detail);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('nyayam:view', onView);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('nyayam:view', onView);
    };
  }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // A task's clock starts when it is first shown.
  useEffect(() => {
    if (!s || !cur || s.taskStarted) return;
    setS(update(s.id, (x) => ({ ...x, taskStarted: Date.now() })));
  }, [s, cur]);

  // Point to the words: taps on clauses select them; nothing else on the page responds meanwhile.
  useEffect(() => {
    if (mode !== 'point') return undefined;
    const on = (e) => {
      if (e.target.closest('.study-bar')) return;
      const row = e.target.closest('[id^="clause-"]');
      e.preventDefault();
      e.stopPropagation();
      if (!row) return;
      const id = row.id.slice('clause-'.length);
      setDraft((d) => {
        const set = new Set(d.clauses ?? []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        return { ...d, clauses: [...set] };
      });
    };
    document.addEventListener('click', on, true);
    return () => document.removeEventListener('click', on, true);
  }, [mode]);
  useEffect(() => {
    document.querySelectorAll('[data-study-picked]').forEach((el) => el.removeAttribute('data-study-picked'));
    for (const id of draft.clauses ?? []) document.getElementById(`clause-${id}`)?.setAttribute('data-study-picked', '');
  });

  // The two voices, on a grey page: the first tap is "the law", the second "Nyayam's explanation".
  useEffect(() => {
    if (mode !== 'roles') return undefined;
    document.documentElement.dataset.studyGrey = '';
    const on = (e) => {
      if (e.target.closest('.study-bar')) return;
      e.preventDefault();
      e.stopPropagation();
      const hit = { role: roleOf(e.target), text: snippet(e.target) };
      setDraft((d) => {
        const roles = { ...(d.roles ?? {}) };
        if (!roles.law) roles.law = hit;
        else if (!roles.explanation) roles.explanation = hit;
        return { ...d, roles };
      });
    };
    document.addEventListener('click', on, true);
    return () => {
      document.removeEventListener('click', on, true);
      delete document.documentElement.dataset.studyGrey;
    };
  }, [mode]);
  useEffect(() => {
    if (mode === 'roles' && draft.roles?.explanation) setMode(null);
  }, [mode, draft.roles]);
  useEffect(() => {
    if (cur?.task.kind === 'roles' && !draft.roles?.explanation) setMode('roles');
  }, [cur?.task.kind]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s) return null;

  if (!cur) {
    return (
      <aside className="study-bar" aria-label="Study">
        <p className="study-title">All done. Thank you.</p>
        <p className="study-text">Please hand the device back to the person running the session.</p>
        <button type="button" className="study-btn" onClick={() => { setActive(null); window.location.hash = '/study'; }}>
          End the session (moderator)
        </button>
      </aside>
    );
  }

  const { block, task, k, of, key } = cur;
  const href = CONDITIONS[block.c].href(block.n);
  const started = s.blockStarted?.[s.block];
  if (!started) {
    return (
      <aside className="study-bar" aria-label="Study">
        <p className="study-title">
          Part {s.block + 1} of {s.order.length}: Article {block.n}
        </p>
        <p className="study-text">Read Article {block.n} on the page that opens, then answer {of} short questions about it. There are no wrong ways to look things up.</p>
        <button
          type="button"
          className="study-btn study-go"
          onClick={() => {
            setS(update(s.id, (x) => ({ ...x, blockStarted: { ...(x.blockStarted ?? {}), [x.block]: Date.now() }, taskStarted: Date.now() })));
            logEvent(s.id, 'block', { block: s.block, c: block.c, n: block.n });
            window.location.hash = href.slice(1);
          }}
        >
          Open Article {block.n}
        </button>
      </aside>
    );
  }

  const next = () => {
    const a = { block: s.block, c: block.c, n: block.n, task: task.id, kind: task.kind, value: draft.value ?? '', clauses: draft.clauses, roles: draft.roles, confidence: draft.confidence ?? null, ms: s.taskStarted ? Date.now() - s.taskStarted : null, at: new Date().toISOString(), page: window.location.hash };
    setS(
      update(s.id, (x) => {
        const answers = [...x.answers, a];
        const last = k + 1 >= of;
        const nb = last ? x.block + 1 : x.block;
        return { ...x, answers, task: last ? 0 : k + 1, block: nb, taskStarted: last ? null : Date.now(), done: last && nb >= x.order.length };
      }),
    );
    setDraft({});
    setMode(null);
    setOpen(true);
  };

  if (mode === 'point') {
    return (
      <aside className="study-bar study-slim" aria-label="Study">
        <p className="study-text">
          Tap the words in the text that support your answer. <strong>{draft.clauses?.length ?? 0} chosen.</strong>
        </p>
        <button type="button" className="study-btn study-go" onClick={() => setMode(null)}>
          Done
        </button>
      </aside>
    );
  }

  const ask = task.ask(block.n, key);
  return (
    <aside className="study-bar" aria-label="Study" data-open={open ? '' : undefined}>
      <div className="study-head">
        <p className="study-count">
          Question {k + 1} of {of} · Article {block.n}
        </p>
        <button type="button" className="study-link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide' : 'Show the question'}
        </button>
      </div>
      {open && (
        <div className="study-body">
          <p className="study-title">{ask}</p>
          {(task.kind === 'text' || task.kind === 'text-clauses') && (
            <label className="study-field">
              <span className="sr-only">Your answer</span>
              <textarea rows={2} value={draft.value ?? ''} onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))} placeholder="Your answer, in your own words" />
            </label>
          )}
          {task.kind === 'text-clauses' && (
            <p className="study-text">
              {task.point}{' '}
              <button type="button" className="study-btn" onClick={() => setMode('point')}>
                Point to the words{draft.clauses?.length ? ` (${draft.clauses.length} chosen)` : ''}
              </button>
            </p>
          )}
          {task.kind === 'roles' && (
            <p className="study-text">
              {draft.roles?.law ? 'Now tap one passage that is Nyayam’s explanation.' : 'Tap one passage that is the Constitution’s own words.'}{' '}
              {draft.roles?.explanation && <strong>Both chosen.</strong>}
              {!draft.roles?.explanation && mode !== 'roles' && (
                <button type="button" className="study-btn" onClick={() => setMode('roles')}>
                  Choose on the page
                </button>
              )}
            </p>
          )}
          {(task.kind === 'truefalse' || task.kind === 'choice') && (
            <fieldset className="study-choices">
              <legend className="sr-only">{ask}</legend>
              {(task.kind === 'truefalse' ? [['true', 'True'], ['false', 'False'], ['unsure', 'Not sure']] : task.options).map(([v, label]) => (
                <label key={v} className="study-choice">
                  <input type="radio" name="study-choice" checked={draft.value === v} onChange={() => setDraft((d) => ({ ...d, value: v }))} />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          <fieldset className="study-choices">
            <legend className="study-legend">How sure are you?</legend>
            {[1, 2, 3, 4, 5].map((v) => (
              <label key={v} className="study-choice study-sure">
                <input type="radio" name="study-sure" checked={draft.confidence === v} onChange={() => setDraft((d) => ({ ...d, confidence: v }))} />
                {v}
                <span className="sr-only">{v === 1 ? ' (not at all)' : v === 5 ? ' (completely)' : ''}</span>
              </label>
            ))}
            <span className="study-scale" aria-hidden="true">
              1 not at all · 5 completely
            </span>
          </fieldset>
          <button type="button" className="study-btn study-go" onClick={next}>
            {k + 1 >= of ? 'Finish this Article' : 'Next question'}
          </button>
        </div>
      )}
    </aside>
  );
}
