import { useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import RequestFailed from '../components/RequestFailed.jsx';
import { BUTTON, TEXT_LINK } from '../components/buttonStyles.js';
import { AlertIcon, ShieldIcon } from '../components/icons.jsx';
import { PII_WARNING, SITUATION_MAX, SITUATION_MIN, normaliseSituation, situationLength } from '../content/situation.js';
import { useApiClient, useSituationFlow } from '../flow/state.js';

const number = new Intl.NumberFormat('en-IN');
const plural = (n, word) => `${number.format(n)} ${word}${n === 1 ? '' : 's'}`;

/**
 * Situation input (E6-1; wireframes §1). No motion: the screen is instantly readable (MEP §8 stage 1).
 * Errors appear after the first submit and update as the citizen types. The text stays in memory only.
 */
export default function DescribePage() {
  const { draft, setDraft, consent, setConsent, setResult } = useSituationFlow();
  const { client } = useApiClient();
  const navigate = useNavigate();
  const [attempted, setAttempted] = useState(false);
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
    // A new description replaces the last one. If it cannot be checked, the citizen may go on to the list, and
    // that choice must not be recorded against the earlier description (useConfirmChoice sends its situation).
    setResult(null);
    try {
      setResult(await client.submitSituation({ text: normaliseSituation(draft), consentToImprove: consent }));
      navigate('/understand');
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <PageHeading id={ids.heading}>What happened?</PageHeading>
        <p id={ids.hint} className="text-ink-muted">
          Describe your problem in your own words. You can write in English, Hindi or Hinglish.
        </p>
      </div>

      <form onSubmit={submit} noValidate aria-busy={pending} className="space-y-6">
        <div className="space-y-2">
          <textarea
            ref={fieldRef}
            rows={7}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-labelledby={ids.heading}
            aria-describedby={[problem && ids.error, ids.hint, ids.counter, ids.privacy].filter(Boolean).join(' ')}
            aria-invalid={problem ? 'true' : undefined}
            className="block w-full resize-y rounded-control border border-ink-muted bg-surface px-4 py-3 text-body text-ink aria-invalid:border-2 aria-invalid:border-danger"
          />
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            {problem && (
              <p id={ids.error} className="flex items-start gap-2 font-medium text-danger">
                <AlertIcon />
                {problem}
              </p>
            )}
            <p
              id={ids.counter}
              className={`ml-auto text-sm tabular-nums ${over > 0 ? 'font-semibold text-danger' : 'text-ink-muted'}`}
            >
              {number.format(length)} of {number.format(SITUATION_MAX)} characters
              {over > 0 && `, ${number.format(over)} too many`}
            </p>
          </div>
          <p id={ids.privacy} className="flex items-start gap-2 text-ink">
            <ShieldIcon />
            {PII_WARNING}
          </p>
        </div>

        {/* One target for the whole row: the label stretches over it (WCAG 2.5.8; no dead zone). */}
        <div className="relative flex items-start gap-3">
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
              className="font-medium text-ink after:absolute after:inset-0 after:cursor-pointer after:content-['']"
            >
              Help improve Nyayam
            </label>
            <p id={ids.consentHint} className="text-sm text-ink-muted">
              Keep a copy of this description, with personal details removed, for up to 90 days. If you leave
              this unticked, your words are not stored.
            </p>
          </div>
        </div>

        {failed && (
          <RequestFailed>
            We could not check your description right now. Your text is kept, so you can try again.{' '}
            <Link to="/choose" className={TEXT_LINK}>
              Choose your situation from the list
            </Link>{' '}
            instead.
          </RequestFailed>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <button type="submit" className={BUTTON.primary} disabled={pending}>
            {pending ? 'Checking…' : 'Continue'}
          </button>
          <Link to="/choose" className={TEXT_LINK}>
            Choose your situation from a list
          </Link>
        </div>
      </form>
    </div>
  );
}
