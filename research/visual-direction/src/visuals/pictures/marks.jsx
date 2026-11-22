// The drawings of the Article pictures: one mark for each kind of sentence (what a clause does) and one figure for each
// kind of actor (who it binds or empowers). Line drawings only, so anime.js can draw them stroke by stroke
// (createDrawable). Concept — not approved. The figures are generic; none is the State Emblem or any real building.

/** Each kind's mark, 24 x 24. */
export const KIND_PATHS = {
  prohibit: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 18 18 6" />
    </>
  ),
  right: <path d="M12 3.5 19 6.5v5c0 4.6-3 7.6-7 9.5-4-1.9-7-4.9-7-9.5v-5z" />,
  rule: <path d="M3.5 12h15M13.5 6.5 19 12l-5.5 5.5" />,
  power: <path d="M3.5 12h2.5M8.5 12h2.5M13.5 12h5M13.5 6.5 19 12l-5.5 5.5" />,
  aim: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 11.9v.2" />
    </>
  ),
  create: <path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18" />,
  define: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 10v.2M15 10v.2M12 15v.2" />
    </>
  ),
  saving: <path d="M4.5 20.5v-15h4v15M19.5 20.5v-15h-4v15M8.5 9.5l5 -2.5v13" />,
  abolish: (
    <>
      <rect x="3.5" y="7.5" width="17" height="9" rx="1.5" />
      <path d="M2 18 22 6" />
    </>
  ),
  statement: (
    <>
      <circle cx="5.5" cy="12" r="2" />
      <path d="M9.5 12h11" />
    </>
  ),
  omitted: <rect x="4.5" y="4.5" width="15" height="15" rx="1.5" strokeDasharray="3 3" />,
};

export function KindMark({ kind, className = 'size-5' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {KIND_PATHS[kind] ?? KIND_PATHS.statement}
    </svg>
  );
}

/** Each actor's figure, 48 x 48. */
export const ACTOR_PATHS = {
  state: <path d="M5 17 24 7l19 10zM9 20v15M17 20v15M31 20v15M39 20v15M5 38h38M3 42h42" />,
  parliament: <path d="M9 23a15 11 0 0 1 30 0M7 23h34M11 26v10M18 26v10M24 26v10M30 26v10M37 26v10M5 39h38M24 12V7l5 2-5 2" />,
  legislature: <path d="M13 24a11 9 0 0 1 22 0M11 24h26M15 27v9M24 27v9M33 27v9M9 39h30" />,
  president: <path d="M15 8h18v18H15zM10 26h28v6H10zM14 32v10M34 32v10" />,
  governor: <path d="M16 13h16v14H16zM12 27h24v5H12zM15 32v9M33 32v9" />,
  court: <path d="M24 7v31M10 13h28M10 13 5 26M10 13l5 13M4 26a6 3 0 0 0 12 0zM38 13l-5 13M38 13l5 13M32 26a6 3 0 0 0 12 0zM16 41h16" />,
  citizens: (
    <>
      <circle cx="17" cy="14" r="5" />
      <circle cx="32" cy="17" r="4.5" />
      <path d="M7 41v-7a10 10 0 0 1 20 0v7M24 41v-5a8.5 8.5 0 0 1 17 0v5" />
    </>
  ),
  person: (
    <>
      <circle cx="24" cy="14" r="6" />
      <path d="M13 42v-8a11 11 0 0 1 22 0v8" />
    </>
  ),
  office: <path d="M11 9h26v32H11zM17 17h14M17 23h14M17 29h9M7 41h34" />,
  power: (
    <>
      <circle cx="15" cy="24" r="7" />
      <path d="M22 24h20M36 24v6M41 24v5" />
    </>
  ),
  law: <path d="M12 6h17l7 7v29H12zM29 6v7h7M17 20h14M17 26h14M17 32h9" />,
  thing: <circle cx="24" cy="24" r="8" />,
};

export function ActorFigure({ actor, className = 'size-12' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={`ap-figure ${className}`} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      {ACTOR_PATHS[actor] ?? ACTOR_PATHS.thing}
    </svg>
  );
}

/**
 * The connector between who acts and what they do, drawn in the kind's way: a solid arrow for "shall", a dashed one
 * for "may", an arrow stopped by a bar for "shall not", a double line for a right, a dotted path to a target for an
 * aim. 96 x 28; on a phone the row turns, and the arrow with it (CSS).
 */
export function Connector({ kind }) {
  const line = 'ap-line';
  switch (kind) {
    case 'prohibit':
      return (
        <>
          <path className={line} d="M4 14h60" />
          <path className="ap-sign" d="M68 4v20" strokeWidth="3.5" />
          <g className="ap-sign">
            <circle cx="84" cy="14" r="8" />
            <path d="M78.5 19.5l11-11" />
          </g>
        </>
      );
    case 'power':
      return (
        <>
          <path className={line} d="M4 14h78" strokeDasharray="7 6" />
          <path className="ap-head" d="M80 7l9 7-9 7" />
        </>
      );
    case 'right':
      return (
        <>
          <path className={line} d="M4 11h78M4 17h78" />
          <path className="ap-head" d="M80 6l10 8-10 8" />
        </>
      );
    case 'aim':
      return (
        <>
          <path className={line} d="M4 14h62" strokeDasharray="1 6" strokeWidth="3" />
          <g className="ap-sign">
            <circle cx="80" cy="14" r="9" />
            <circle cx="80" cy="14" r="3.5" />
          </g>
        </>
      );
    case 'define':
      return (
        <>
          <path className={line} d="M8 10h76M8 18h76" />
        </>
      );
    case 'saving':
      return (
        <>
          <path className={line} d="M4 14h22M70 14h16" />
          <path className="ap-sign" d="M30 24V4M66 24V4M30 6l16 6v12" />
          <path className="ap-head" d="M84 7l8 7-8 7" />
        </>
      );
    case 'abolish':
      return (
        <>
          <path className={line} d="M4 14h84" />
          <path className="ap-sign" d="M30 24 58 4" strokeWidth="3" />
        </>
      );
    case 'create':
      return (
        <>
          <path className={line} d="M4 14h78" />
          <path className="ap-sign" d="M86 6v16M78 14h16" />
        </>
      );
    case 'rule':
      return (
        <>
          <path className={line} d="M4 14h80" />
          <path className="ap-head" d="M80 6l10 8-10 8" />
        </>
      );
    default:
      return <path className={line} d="M4 14h84" strokeDasharray="2 5" />;
  }
}

export function ConnectorSvg({ kind }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 28" className="ap-arrow" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      <Connector kind={kind} />
    </svg>
  );
}

/** A small gate, for an exception ("except …", "Provided that …"). */
export function Gate({ className = 'size-6' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`ap-gate ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 21V5h3v16M19.5 21V5h-3v16M7.5 8l6 3v10" />
    </svg>
  );
}
