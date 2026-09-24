// DISPOSABLE BENCHMARK PROTOTYPE — not product code.
import { useMemo, useRef, useState, useLayoutEffect, useEffect, Suspense, lazy } from 'react';
import { buildJourney } from './journey.js';

const KIND = { prepare: 'Prepare', contact: 'Contact', file: 'File', decide: 'Decide', escalate: 'Escalate', outcome: 'Outcome' };
const params = new URLSearchParams(location.search);
export const OPTS = { allOpen: params.has('allopen'), pop: params.has('pop'), graphAria: params.get('graph') || 'hidden' };

export function JourneyApp({ A, journey, extras = null, graph = null, Hero = null, graphOpen = false }) {
  const [answers, setAnswers] = useState({ online: true, contacted: false });
  const [branch, setBranch] = useState(null);
  const [done, setDone] = useState(() => new Set());
  const [open, setOpen] = useState(() => new Set(OPTS.allOpen ? journey.steps.map(s => s.id) : []));
  const [cite, setCite] = useState(null);
  const [showGraph, setShowGraph] = useState(graphOpen);
  const steps = useMemo(() => buildJourney(journey, answers, branch), [journey, answers, branch]);
  const actionable = steps.filter(s => s.applicability !== 'already_done' && !s.dimmed && !done.has(s.id));
  const current = actionable[0]?.id;
  const idx = steps.findIndex(s => s.id === current);
  const completed = steps.length - actionable.length;
  const story = A.useStory();
  const dialogRef = useRef(null);
  const railRef = useRef(null);
  const [markerY, setMarkerY] = useState(0);
  useLayoutEffect(() => { const el = railRef.current?.querySelector(`[data-step="${current}"]`); if (el) setMarkerY(el.offsetTop + 18); }, [current, steps, open]);
  useEffect(() => { if (current && !OPTS.allOpen) setOpen(o => new Set(o).add(current)); }, [current]);
  const toggle = id => setOpen(o => { const n = new Set(o); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const openCite = c => { setCite(c); requestAnimationFrame(() => dialogRef.current?.showModal()); };
  const checklist = steps.filter(s => !s.dimmed).flatMap(s => s.documents.map(d => ({ key: s.id + d.name, text: d.name, step: s })));
  const Graph = graph;

  return (
    <A.Root>
      <main className="mx-auto max-w-3xl p-4 text-slate-900" id="main">
        <header className="mb-4">
          <p className="text-sm text-slate-600">Your situation</p>
          <h1 className="text-2xl font-bold">{journey.life_event}</h1>
          <p className="mt-1 text-sm" aria-live="polite" data-testid="you-are-here">Step {idx + 1} of {steps.length} — you are here</p>
          <A.Progress fraction={completed / steps.length} />
          <p className="mt-2 rounded bg-amber-50 p-2 text-xs">KanoonSetu provides general legal information and process guidance. It is not legal advice.</p>
        </header>
        {Hero && <Hero steps={steps} current={current} />}

        <fieldset className="mb-4 rounded border border-slate-300 p-3">
          <legend className="px-1 text-sm font-semibold">Your answers</legend>
          <label className="mr-4 inline-flex items-center gap-2"><input type="checkbox" data-testid="ans-online" checked={answers.online} onChange={e => setAnswers(a => ({ ...a, online: e.target.checked }))} />I bought it online</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" data-testid="ans-contacted" checked={answers.contacted} onChange={e => setAnswers(a => ({ ...a, contacted: e.target.checked }))} />I already wrote to the seller</label>
        </fieldset>

        <section aria-labelledby="rd" className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <h2 id="rd" className="sr-only">Your rights and duties</h2>
          <div className="rounded bg-emerald-50 p-3"><h3 className="font-semibold">Your rights</h3><ul className="list-disc pl-5 text-sm">{journey.rights.map(r => <li key={r}>{r}</li>)}</ul></div>
          <div className="rounded bg-sky-50 p-3"><h3 className="font-semibold">Your duties</h3><ul className="list-disc pl-5 text-sm">{journey.duties.map(r => <li key={r}>{r}</li>)}</ul></div>
        </section>

        {Graph && <div className="mb-3"><button className="rounded border px-3 py-1" data-testid="show-graph" onClick={() => setShowGraph(v => !v)} aria-pressed={showGraph}>{showGraph ? 'Hide map view' : 'Show as map'}</button>
          <p className="text-xs text-slate-600">The list below contains everything shown in the map.</p></div>}
        {Graph && showGraph && <Suspense fallback={<p data-testid="graph-loading">Loading map…</p>}><GraphBoundary><Graph steps={steps} current={current} onPick={id => { setOpen(o => new Set(o).add(id)); document.querySelector(`[data-step="${id}"] button`)?.focus(); }} /></GraphBoundary></Suspense>}

        <section aria-labelledby="jh" className="relative" ref={railRef}>
          <h2 id="jh" className="mb-2 text-lg font-semibold">Your journey</h2>
          <div aria-hidden="true" className="absolute left-3 top-10 bottom-0 w-0.5 bg-slate-300" />
          <A.Marker y={markerY} />
          <A.List>
            {steps.map((s, i) => {
              const isOpen = open.has(s.id); const isCur = s.id === current; const isDone = done.has(s.id) || s.applicability === 'already_done';
              return (
                <A.Item key={s.id} id={s.id} dimmed={s.dimmed}>
                  <article data-step={s.id} aria-current={isCur ? 'step' : undefined} className={`ml-8 mb-3 rounded-lg border bg-white shadow-sm ${isCur ? 'border-blue-700 ring-2 ring-blue-200' : 'border-slate-200'} ${s.dimmed ? 'opacity-60' : ''}`}>
                    <h3 className="m-0">
                      <button className="flex w-full items-start gap-3 p-3 text-left" aria-expanded={isOpen} aria-controls={`p-${s.id}`} onClick={() => toggle(s.id)} data-testid={`toggle-${s.id}`}>
                        <span className="mt-0.5 rounded bg-slate-100 px-2 text-xs">{KIND[s.kind]}</span>
                        <span className="flex-1"><span className="block font-semibold">{i + 1}. {s.title}</span>
                          <span className="block text-sm text-slate-700">{s.plain_summary}</span></span>
                        <span className="text-xs">{isCur ? 'You are here' : isDone ? (s.applicability === 'already_done' ? 'Already done' : 'Done') : s.dimmed ? 'Other option' : ''}</span>
                      </button>
                    </h3>
                    {s.applies_because?.length > 0 && <p className="px-3 text-xs text-slate-600">Because you said: {s.applies_because.map(b => b.label).join(', ')}</p>}
                    {/* essential facts are always visible, never behind interaction (U3) */}
                    {(s.documents.some(d => d.mandatory) || s.timelines.length > 0) && <ul className="px-3 pb-2 text-sm" data-essential>
                      {s.documents.filter(d => d.mandatory).map(d => <li key={d.name}>Required: {d.name}</li>)}
                      {s.timelines.map(t => <li key={t.statement}>Time limit: {t.statement}</li>)}</ul>}
                    <A.Reveal open={isOpen} id={`p-${s.id}`}>
                      <div className="space-y-3 border-t p-3 text-sm" data-panel={s.id}>
                        <div data-sec><h4 className="font-semibold">What to do</h4><p>{s.action}</p></div>
                        <div data-sec><h4 className="font-semibold">Why it matters</h4><p>{s.why_it_matters}</p></div>
                        {s.documents.length > 0 && <div data-sec><h4 className="font-semibold">What you need</h4><ul className="list-disc pl-5">{s.documents.map(d => <li key={d.name}><b>{d.name}</b> — {d.purpose}</li>)}</ul></div>}
                        {s.authorities.length > 0 && <div data-sec><h4 className="font-semibold">Who is involved</h4><ul className="pl-5">{s.authorities.map(a => <li key={a.name}>{a.name} ({a.role})</li>)}</ul></div>}
                        {s.next && <div data-sec role="radiogroup" aria-label="Choose how to continue"><h4 className="font-semibold">Your options</h4>
                          {s.next.map(n => <button key={n.id} role="radio" aria-checked={branch === (n.id === 'PR-5a' ? 'a' : 'b')} data-testid={`branch-${n.id}`} className="mr-2 mt-1 rounded border px-2 py-1" onClick={() => setBranch(n.id === 'PR-5a' ? 'a' : 'b')}>{n.label}</button>)}
                          <A.Swap k={branch || 'none'}><p className="mt-2" data-testid="branch-detail">{branch ? `You are looking at: ${s.next.find(n => (n.id === 'PR-5a') === (branch === 'a')).label}. The other option stays available.` : 'Both options are open to you.'}</p></A.Swap></div>}
                        <div data-sec><h4 className="font-semibold">Sources</h4>{s.citations.map(c => <button key={c.locator} className="mr-2 underline" onClick={() => openCite(c)} data-testid={`cite-${s.id}`}>{c.source_title}, {c.locator}</button>)}</div>
                        <div className="flex flex-wrap gap-2">
                          <button className="rounded bg-slate-800 px-3 py-1 text-white" data-testid={`story-${s.id}`} onClick={e => story(e.currentTarget.closest('[data-panel]'))}>Show how this connects</button>
                          <button className="rounded border px-3 py-1">Explain this step</button>
                          {!isDone && <button className="rounded border border-blue-700 px-3 py-1" data-testid={`done-${s.id}`} onClick={e => { setDone(d => new Set(d).add(s.id)); e.currentTarget.closest('article').querySelector('button')?.focus(); }}>Mark as done</button>}
                        </div>
                      </div>
                    </A.Reveal>
                  </article>
                </A.Item>);
            })}
          </A.List>
        </section>

        <section aria-labelledby="ck" className="mt-6"><h2 id="ck" className="text-lg font-semibold">Checklist</h2>
          <ul>{checklist.map(c => <li key={c.key}><label className="inline-flex items-center gap-2 py-1"><input type="checkbox" />{c.text} <span className="text-xs text-slate-500">(step: {c.step.title})</span></label></li>)}</ul></section>

        <A.ScrollStory stages={steps.filter(s => !s.dimmed).map(s => s.title)} />
        {extras}
        <dialog ref={dialogRef} aria-labelledby="cite-title" className="max-w-lg rounded p-4" onClose={() => setCite(null)}>
          {cite && <><h2 id="cite-title" className="font-semibold">{cite.source_title}, {cite.locator}</h2><blockquote className="my-2 border-l-4 pl-3">{cite.passage}</blockquote>
            <p className="text-xs">Last reviewed: {cite.last_reviewed_on}</p><form method="dialog"><button className="mt-2 rounded border px-3 py-1" data-testid="close-cite">Close</button></form></>}
        </dialog>
      </main>
    </A.Root>);
}

import { Component } from 'react';
class GraphBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p role="status" data-testid="graph-failed">The map view could not be loaded. Everything is available in the list below.</p> : this.props.children; }
}

export const lazyGraph = () => lazy(() => import('./FlowGraph.jsx'));
