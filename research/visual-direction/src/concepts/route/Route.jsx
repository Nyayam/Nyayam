import { useId, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { RULE_LIMITS, S34_2, S35_EFILING, S69 } from '../../data/sources.js';
import { useReducedMotion } from '../../lab/motion.js';

const LAKH = 100000;
const CRORE = 10000000;
const inr = new Intl.NumberFormat('en-IN');

const COMMISSIONS = {
  district: { name: 'District Commission', line: 'var(--color-district)', text: 'text-district', band: 'Up to ₹50 lakh', rule: RULE_LIMITS.district },
  state: { name: 'State Commission', line: 'var(--color-state)', text: 'text-state', band: 'Over ₹50 lakh, up to ₹2 crore', rule: RULE_LIMITS.state },
  national: { name: 'National Commission', line: 'var(--color-national)', text: 'text-national', band: 'Over ₹2 crore', rule: RULE_LIMITS.national },
};
const bandFor = (amount) => (amount <= 50 * LAKH ? 'district' : amount <= 2 * CRORE ? 'state' : 'national');

const TIME = {
  within: { label: 'Less than two years ago', outcome: 'Can be admitted', rule: S69.one, cite: 'CPA 2019, s. 69(1)' },
  beyond: {
    label: 'More than two years ago',
    outcome: 'Only if the Commission accepts a sufficient cause',
    rule: `${S69.two} ${S69.proviso}`,
    cite: 'CPA 2019, s. 69(2) and proviso',
  },
  unsure: { label: 'I’m not sure', outcome: 'Both roads are shown', rule: `${S69.one} ${S69.two}`, cite: 'CPA 2019, s. 69' },
};

// ---------- The network map (desktop): every road, yours drawn bold ----------
const Y = { district: 120, state: 300, national: 470 };
const X = { start: 40, split: 150, commission: 360, place: 620, when: 740, end: 900 };
const PLACE_OFFSETS = { d: -54, a: -18, c: 18, b: 54 };

function roads() {
  const r = [];
  for (const key of Object.keys(Y)) {
    const y = Y[key];
    r.push({ id: `v-${key}`, band: key, kind: 'value', d: `M${X.start},${Y.state} H${X.split - 20} Q${X.split},${Y.state} ${X.split},${Y.state + (y - Y.state) * 0.2} V${y - Math.sign(y - Y.state) * 20} Q${X.split},${y} ${X.split + 20},${y} H${X.commission}` });
    if (key === 'district') {
      for (const [p, off] of Object.entries(PLACE_OFFSETS)) {
        r.push({ id: `p-${p}`, band: key, kind: 'place', place: p, d: `M${X.commission},${y} C${X.commission + 60},${y} ${X.commission + 50},${y + off} ${X.commission + 110},${y + off} H${X.place - 60} C${X.place - 10},${y + off} ${X.place - 20},${y} ${X.place},${y}` });
      }
    } else {
      r.push({ id: `p-${key}`, band: key, kind: 'place', d: `M${X.commission},${y} H${X.place}` });
    }
    r.push({ id: `w-${key}`, band: key, kind: 'when-trunk', d: `M${X.place},${y} H${X.when}` });
    r.push({ id: `t-${key}-within`, band: key, kind: 'time', time: 'within', d: `M${X.when},${y} C${X.when + 60},${y} ${X.when + 50},${y - 38} ${X.when + 110},${y - 38} H${X.end}` });
    r.push({ id: `t-${key}-beyond`, band: key, kind: 'time', time: 'beyond', d: `M${X.when},${y} C${X.when + 60},${y} ${X.when + 50},${y + 38} ${X.when + 110},${y + 38} H${X.end}` });
  }
  return r;
}
const ROADS = roads();

function isOnRoute(road, a) {
  if (!a.band) return false;
  if (road.band !== a.band) return false;
  if (road.kind === 'value') return true;
  if (road.kind === 'place') return a.band !== 'district' || (a.place && road.place === a.place);
  if (road.kind === 'when-trunk') return a.band !== 'district' || Boolean(a.place);
  if (road.kind === 'time') return Boolean(a.time) && (a.time === 'unsure' || a.time === road.time) && (a.band !== 'district' || Boolean(a.place));
  return false;
}

function NetworkMap({ a, reduced }) {
  return (
    <svg viewBox="0 0 1040 560" className="h-auto w-full" role="img" aria-labelledby="route-map-title">
      <title id="route-map-title">Route map: every road from your complaint to a Commission and a time limit; your route is drawn bold.</title>
      {/* Every road, faint: the roads not taken stay visible. */}
      {ROADS.map((r) => (
        <path key={r.id} d={r.d} fill="none" stroke="var(--color-rule)" strokeWidth="5" strokeLinecap="round" />
      ))}
      {/* Your route, drawn as you answer. */}
      {ROADS.filter((r) => isOnRoute(r, a)).map((r) => (
        <motion.path
          key={`${r.id}-${a.band}-${a.place}-${a.time}`}
          d={r.d}
          fill="none"
          stroke={r.kind === 'time' ? 'var(--color-time)' : COMMISSIONS[r.band].line}
          strokeWidth="9"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduced ? 0 : 0.55, ease: [0.2, 0, 0, 1], delay: reduced ? 0 : { value: 0, place: 0.25, 'when-trunk': 0.45, time: 0.6 }[r.kind] }}
        />
      ))}
      {/* Stations and labels */}
      <g className="text-[15px]" fill="var(--color-ink)">
        <circle cx={X.start} cy={Y.state} r="13" fill="var(--color-ink)" />
        <text x={X.start - 14} y={Y.state - 26} className="font-semibold">Your complaint</text>
        <rect x={X.split - 14} y={Y.state - 14} width="28" height="28" transform={`rotate(45 ${X.split} ${Y.state})`} fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" />
        <text x={X.split + 6} y={Y.state + 48} textAnchor="middle" fill="var(--color-ink-2)" fontSize="13">value paid?</text>
        {Object.entries(Y).map(([key, y]) => (
          <g key={key}>
            <rect x={X.commission - 14} y={y - 14} width="28" height="28" rx="14" fill="var(--color-paper)" stroke={COMMISSIONS[key].line} strokeWidth="4" />
            <text x={X.commission - 24} y={y - 12} textAnchor="end" className="font-semibold">{COMMISSIONS[key].name}</text>
            <text x={X.commission - 24} y={y + 24} textAnchor="end" fill="var(--color-ink-2)" fontSize="13">{COMMISSIONS[key].band}</text>
            <rect x={X.when - 12} y={y - 12} width="24" height="24" transform={`rotate(45 ${X.when} ${y})`} fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" />
            <text x={X.when} y={y - 24} textAnchor="middle" fill="var(--color-ink-2)" fontSize="13">when?</text>
            <circle cx={X.end} cy={y - 38} r="9" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" />
            <circle cx={X.end} cy={y + 38} r="9" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" />
            <text x={X.end + 16} y={y - 33} fontSize="13">within 2 years</text>
            <text x={X.end + 16} y={y + 43} fontSize="13">later, with cause</text>
            {key !== 'district' && (
              <text x={X.commission + 30} y={y - 12} fill="var(--color-ink-2)" fontSize="12">place: sections not in this research set</text>
            )}
          </g>
        ))}
        {Object.entries(PLACE_OFFSETS).map(([p, off]) => (
          <text key={p} x={X.commission + 122} y={Y.district + off - 6} fontSize="12" fill="var(--color-ink-2)">
            s. 34(2)({p})
          </text>
        ))}
      </g>
    </svg>
  );
}

// ---------- The line of questions: a vertical transit line, the primary layout on every device ----------
function Station({ color, state, last, title, children }) {
  return (
    <li className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3">
      <span aria-hidden="true" className="relative flex justify-center">
        {!last && <span className="absolute top-3 bottom-0 w-[7px] rounded-full transition-colors duration-500" style={{ background: state === 'done' ? color : 'var(--color-rule)' }} />}
        <span
          className="relative z-10 mt-1 flex size-7 items-center justify-center rounded-full border-[3.5px] bg-paper transition-colors duration-300"
          style={{ borderColor: state === 'todo' ? 'var(--color-line)' : 'var(--color-ink)' }}
        >
          {state === 'done' && <span className="size-2.5 rounded-full bg-ink" />}
        </span>
      </span>
      <div className={`pb-9 ${state === 'todo' ? 'text-ink-2' : ''}`}>
        <h3 className="display text-[1.75rem] leading-none">{title}</h3>
        {children}
      </div>
    </li>
  );
}

function Choice({ name, value, checked, onChange, children, hint }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl px-3.5 py-2.5 transition-[background-color,box-shadow] has-focus-visible:outline-3 has-focus-visible:outline-focus ${checked ? 'bg-paper shadow-[0_0_0_2px_var(--color-ink)]' : 'bg-paper/60 hover:bg-paper'}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="mt-1 size-4 shrink-0 accent-ink" />
      <span>
        <span className="block text-[1.0625rem] leading-snug">{children}</span>
        {hint && <span className="mt-0.5 block text-sm text-ink-2">{hint}</span>}
      </span>
    </label>
  );
}

function Quote({ cite, children }) {
  return (
    <blockquote className="mt-3 rounded-xl bg-night px-4 py-3 text-[0.9375rem] leading-relaxed text-[#e8eaee]">
      <p className="law">{children}</p>
      <footer className="mt-1.5 text-[0.8125rem] text-[#aab1bd]">{cite}, registered source, verification pending</footer>
    </blockquote>
  );
}

export default function Route() {
  const reduced = useReducedMotion();
  const id = useId();
  const [a, setA] = useState({ band: '', amount: '', place: '', time: '' });
  const set = (patch) => setA((prev) => ({ ...prev, ...patch }));
  const c = a.band ? COMMISSIONS[a.band] : null;
  const placeNeeded = a.band === 'district';
  const placeDone = !placeNeeded || Boolean(a.place);
  const amountNumber = Number(String(a.amount).replace(/[^\d]/g, ''));
  const place = S34_2.options.find((o) => o.id === a.place);

  const because = useMemo(() => {
    const out = [];
    if (c) out.push({ said: a.amount ? `you paid ₹${inr.format(amountNumber)}` : `you paid ${c.band.toLowerCase()}`, then: `the ${c.name}`, cite: c.rule.cite });
    if (place) out.push({ said: `you chose: ${place.label.toLowerCase()}`, then: 'a District Commission there', cite: `CPA 2019, s. 34(2)(${place.id})` });
    if (a.time) out.push({ said: TIME[a.time].label.toLowerCase(), then: TIME[a.time].outcome.toLowerCase(), cite: TIME[a.time].cite });
    return out;
  }, [c, a.amount, a.time, amountNumber, place]);

  return (
    <div className="border-y border-rule bg-table/60">
      <div className="mx-auto grid max-w-[96rem] gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-16 lg:py-12">
        <ol className="min-w-0">
          <Station color={c?.line} state={a.band ? 'done' : 'now'} title="How much did you pay?">
            <p className="mt-2 text-ink-2">The Commission depends on the value paid as consideration, not on what you claim.</p>
            <fieldset className="mt-3 space-y-1.5">
              <legend className="sr-only">How much did you pay?</legend>
              {Object.entries(COMMISSIONS).map(([key, cm]) => (
                <Choice key={key} name={`${id}-band`} value={key} checked={a.band === key} onChange={() => set({ band: key, amount: '' , place: key === 'district' ? a.place : '' })}>
                  {cm.band}
                </Choice>
              ))}
            </fieldset>
            <label className="mt-3 block text-sm font-semibold" htmlFor={`${id}-amount`}>
              Or type the amount (₹)
            </label>
            <input
              id={`${id}-amount`}
              inputMode="numeric"
              autoComplete="off"
              placeholder="for example 45000"
              value={a.amount}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/[^\d]/g, ''));
                set({ amount: e.target.value, ...(n > 0 ? { band: bandFor(n) } : {}) });
              }}
              className="mt-1 h-12 w-full max-w-xs rounded-xl border-2 border-line bg-paper px-3.5 text-lg tabular outline-none focus-visible:border-ink"
            />
            {c && (
              <div className="mt-4">
                <p className={`display text-3xl ${c.text}`}>{c.name}</p>
                <Quote cite={c.rule.cite}>{c.rule.text}</Quote>
                <p className="mt-2 text-sm text-ink-2 text-pretty">
                  The Act itself prints different figures (one crore and ten crore). Rules made under its own proviso
                  replaced them in 2021. <a className="font-semibold text-ink underline underline-offset-4" href="#/layers">See it in Layers</a>.
                </p>
              </div>
            )}
          </Station>

          <Station color={c?.line} state={!a.band ? 'todo' : placeDone ? 'done' : 'now'} title="Where can you file?">
            {!a.band && <p className="mt-2">Answer the first question.</p>}
            {a.band && !placeNeeded && (
              <p className="mt-2 text-pretty">
                The places for the {c.name} are set by sections that are not in this research set, so the route skips
                this station.
              </p>
            )}
            {placeNeeded && (
              <>
                <p className="mt-2 text-ink-2">{S34_2.lead.replace(/^\(2\) /, '')} … any one of these:</p>
                <fieldset className="mt-3 space-y-1.5">
                  <legend className="sr-only">Where can you file?</legend>
                  {S34_2.options.map((o) => (
                    <Choice key={o.id} name={`${id}-place`} value={o.id} checked={a.place === o.id} onChange={() => set({ place: o.id })} hint={`s. 34(2)(${o.id})`}>
                      {o.label}
                    </Choice>
                  ))}
                </fieldset>
                {place && <Quote cite={`CPA 2019, s. 34(2)(${place.id})`}>{place.text}</Quote>}
              </>
            )}
          </Station>

          <Station color="var(--color-time)" state={!a.band || !placeDone ? 'todo' : a.time ? 'done' : 'now'} title="When did it start?">
            {(!a.band || !placeDone) && <p className="mt-2">The date the cause of action arose.</p>}
            {a.band && placeDone && (
              <>
                <p className="mt-2 text-ink-2">The date the cause of action arose.</p>
                <fieldset className="mt-3 space-y-1.5">
                  <legend className="sr-only">When did it start?</legend>
                  {Object.entries(TIME).map(([key, t]) => (
                    <Choice key={key} name={`${id}-time`} value={key} checked={a.time === key} onChange={() => set({ time: key })}>
                      {t.label}
                    </Choice>
                  ))}
                </fieldset>
                {a.time && (
                  <>
                    <p className="display mt-4 text-3xl text-time">{TIME[a.time].outcome}</p>
                    <Quote cite={TIME[a.time].cite}>{TIME[a.time].rule}</Quote>
                  </>
                )}
              </>
            )}
          </Station>

          <Station state={a.time ? 'done' : 'todo'} last title="Your route">
            <div aria-live="polite">
              {because.length === 0 ? (
                <p className="mt-2">Your route appears here as you answer.</p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {because.map((b) => (
                    <li key={b.cite} className="rounded-xl bg-paper px-4 py-3">
                      <span className="text-ink-2">Because {b.said}:</span> <span className="font-semibold">{b.then}</span>
                      <span className="mt-0.5 block text-sm text-ink-2">{b.cite}</span>
                    </li>
                  ))}
                  {a.time && (
                    <li className="rounded-xl bg-paper px-4 py-3">
                      <span className="font-semibold">You may file electronically.</span>
                      <span className="mt-0.5 block text-sm text-ink-2">{S35_EFILING.cite}: “{S35_EFILING.text}”</span>
                    </li>
                  )}
                </ol>
              )}
            </div>
          </Station>
        </ol>

        <div className="hidden min-w-0 lg:block">
          <div className="sticky top-24 rounded-[1.75rem] bg-paper p-6 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_48px_-24px_rgb(21_23_28/0.25)]">
            <p className="text-sm text-ink-2">Every road is drawn. Yours is bold, one station per answer; change an answer and the line re-routes.</p>
            <NetworkMap a={{ ...a, place: placeNeeded ? a.place : '' }} reduced={reduced} />
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Key">
              {Object.values(COMMISSIONS).map((cm) => (
                <li key={cm.name} className="flex items-center gap-2"><span className="h-1.5 w-6 rounded-full" style={{ background: cm.line }} />{cm.name}</li>
              ))}
              <li className="flex items-center gap-2"><span className="h-1.5 w-6 rounded-full bg-time" />Time limit</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
