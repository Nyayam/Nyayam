// The question field: at the end of the home page, on the Constitution's front door and, smaller, in the header. An
// Article number goes straight to its page; anything else goes to the results, which name the question Nyayam matched
// before the reader follows it (src/nyayam/data/ask.js, a deterministic look-up). Concept — not approved.
import { useId, useState } from 'react';
import { ask, hrefFor } from './data/ask.js';

export default function AskField({ size = 'large', initial = '', id: idProp, inputRef, onGo }) {
  const auto = useId();
  const id = idProp ?? auto;
  const [q, setQ] = useState(initial);
  const go = (e) => {
    e.preventDefault();
    const r = ask(q);
    if (r.kind === 'place') window.location.hash = hrefFor(r.to).slice(1);
    else if (r.kind !== 'empty') window.location.hash = `/ask?q=${encodeURIComponent(q.trim())}`;
    onGo?.();
  };
  return (
    <form role="search" onSubmit={go} className={size === 'large' ? 'ask-large' : 'ask-small'}>
      <label htmlFor={id} className={size === 'large' ? 'ask-label' : 'sr-only'}>
        What would you like to understand?
      </label>
      <div className="ask-row">
        <input ref={inputRef} id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={size === 'large' ? 'Ask, or name an Article' : 'Ask, or find an Article'} autoComplete="off" className="ask-input" />
        <button type="submit" className="ask-go">
          {size === 'large' ? 'Find it' : 'Find'}
        </button>
      </div>
    </form>
  );
}
