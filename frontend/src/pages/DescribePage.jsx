import { useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Notice from '../components/Notice.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { AlertIcon, ShieldIcon } from '../components/icons.jsx';
import { BUTTON, CONTAINER, LEAD, SHEET, TEXT_LINK } from '../components/styles.js';
import { PII_WARNING, SITUATION_MAX, SITUATION_MIN, normaliseSituation, situationLength } from '../content/situation.js';
import { useApiClient, useSituationFlow } from '../flow/state.js';

const number = new Intl.NumberFormat('en-IN');
const plural = (n, word) => `${number.format(n)} ${word}${n === 1 ? '' : 's'}`;
const NEAR_LIMIT = SITUATION_MAX - 100;

// Guidance, always visible (no disclosure: DEC-049 open). Draft copy.
const HELPS = ['What you bought, rented or agreed to', 'What went wrong, and roughly when', 'What you have already tried'];

/**
 * Situation input (E6-1; wireframes §1) as the hero of the page: "tell us your story", not "fill in a field".
 * The writing sheet is the largest, most raised surface on the page; privacy and the counter live inside it,
 * because they belong to the words. No motion on the screen (MEP §8 stage 1); the sheet answers focus with a
 * 120 ms ring. Errors appear after the first submit and update as the citizen types. The text stays in memory.
 */
export default function DescribePage() {
  const { draft, setDraft, consent, setConsent, setResult } = useSituationFlow();
  const { client, seed } = useApiClient();
  const navigate = useNavigate();
  const [attempted, setAttempted] = useState(() => seed === 'too-short' || seed === 'too-long');
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const fieldRef = useRef(null);
  const id = useId();
  const ids = {
    heading: `${id}-heading`,
    hint: `${id}-hint`,
    counter: `${id}-counter`,
    privacy: `${id}-privacy`,
    error: `${id}-error`,
    consent: `${id}-consent`,
    consentHint: `${id}-consent-hint`,
    helps: `${id}-helps`,
  };

  const length = situationLength(draft);
  const over = length - SITUATION_MAX;
  const problem = !attempted
    ? null
    : length < SITUATION_MIN
      ? `Describe what happened in at least ${SITUATION_MIN} characters.`
      : over > 0
        ? `Shorten your description by ${plural(over, 'character')}.`
        : null;

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (length < SITUATION_MIN || over > 0) {
      fieldRef.current?.focus();
      return;
    }
    setFailed(false);
    setPending(true);
    try {
      setResult(await client.submitSituation({ text: normaliseSituation(draft), consentToImprove: consent }));
      navigate('/understand');
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className={`${CONTAINER} grid gap-x-16 gap-y-8 pt-6 pb-4 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:pt-14`}>
      <div className="space-y-4 lg:col-start-1">
        <PageHeading id={ids.heading}>What happened?</PageHeading>
        <p id={ids.hint} className={LEAD}>
          Tell it in your own words. You can write in English, Hindi or Hinglish.
        </p>
      </div>

      <aside aria-labelledby={ids.helps} className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-28">
        <h2 id={ids.helps} className="text-sm font-semibold text-ink">
          It helps to mention
        </h2>
        <ul className="mt-3 space-y-2.5" data-copy="draft">
          {HELPS.map((item) => (
            <li key={item} className="flex gap-3 text-ink-muted">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-chip bg-thread" />
              {item}
            </li>
          ))}
        </ul>
      </aside>

      <form onSubmit={submit} noValidate aria-busy={pending} className="space-y-7 lg:col-start-1">
        <div>
          <div
            className={`${SHEET} transition-shadow duration-(--duration-feedback) ease-standard has-focus-visible:shadow-[0_0_0_2px_var(--color-navy),var(--shadow-sheet)] has-[[aria-invalid=true]]:shadow-[0_0_0_2px_var(--color-danger),var(--shadow-sheet)] shadow-[0_0_0_1px_var(--color-control),var(--shadow-sheet)]`}
          >
            <textarea
              ref={fieldRef}
              rows={8}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-labelledby={ids.heading}
              aria-describedby={[problem && ids.error, ids.hint, ids.counter, ids.privacy].filter(Boolean).join(' ')}
              aria-invalid={problem ? 'true' : undefined}
              placeholder="For example: I bought a phone online. It stopped working after a week, and the seller does not reply to my messages."
              className="block min-h-56 placeholder:text-ink-muted w-full resize-y rounded-t-sheet bg-transparent px-5 pt-5 pb-3 text-[1.0625rem] leading-relaxed text-ink outline-none sm:px-7 sm:pt-6 sm:text-lg"
            />
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line px-5 py-3 sm:px-7">
              <p id={ids.privacy} className="flex items-start gap-2 text-sm text-ink-muted">
                <span className="text-navy">
                  <ShieldIcon />
                </span>
                {PII_WARNING}
              </p>
              <p
                id={ids.counter}
                className={`ms-auto text-sm tabular-nums ${
                  over > 0 ? 'font-semibold text-danger' : length >= NEAR_LIMIT ? 'font-medium text-saffron-text' : 'text-ink-muted'
                }`}
              >
                {number.format(length)} of {number.format(SITUATION_MAX)} characters
                {over > 0 && `, ${number.format(over)} too many`}
              </p>
            </div>
          </div>
          {problem && (
            <p id={ids.error} className="mt-3 flex items-start gap-2 font-medium text-danger">
              <AlertIcon />
              {problem}
            </p>
          )}
        </div>

        {/* One target for the whole row: the label stretches over it (WCAG 2.5.8; no dead zone). */}
        <div className="relative flex items-start gap-3.5">
          <input
            id={ids.consent}
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            aria-describedby={ids.consentHint}
            className="relative z-10 mt-0.5 size-5 shrink-0 accent-navy"
          />
          <div>
            <label
              htmlFor={ids.consent}
              className="font-semibold text-ink after:absolute after:inset-0 after:cursor-pointer after:content-['']"
            >
              Help improve Nyayam
            </label>
            <p id={ids.consentHint} className="mt-0.5 text-sm text-ink-muted text-pretty" data-copy="draft">
              Keep a copy of this description, with personal details removed, for up to 90 days. If you leave this
              unticked, your words are not stored.
            </p>
          </div>
        </div>

        {failed && (
          <Notice tone="error" alert>
            Your description could not be checked right now. Your text is kept, so you can try again.{' '}
            <Link to="/choose" className={TEXT_LINK}>
              Choose your situation from the list
            </Link>{' '}
            instead.
          </Notice>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
          <button type="submit" className={BUTTON.primary} disabled={pending}>
            {pending ? 'Checking…' : 'Continue'}
          </button>
          <Link to="/choose" className={`${TEXT_LINK} self-center sm:self-auto`}>
            Choose your situation from a list
          </Link>
        </div>
      </form>
    </div>
  );
}
