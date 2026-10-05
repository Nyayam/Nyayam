import { useEffect, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import DisclaimerStatement from '../components/DisclaimerStatement.jsx';
import Notice from '../components/Notice.jsx';
import PageHeading from '../components/PageHeading.jsx';
import SituationIcon from '../components/SituationIcon.jsx';
import { BUTTON, CONTAINER, HERO, SECTION_TITLE } from '../components/styles.js';
import { PII_WARNING, displayName } from '../content/situation.js';
import { useDisclaimer } from '../flow/disclaimer.js';
import { useApiClient } from '../flow/state.js';

// Wording marked data-copy="draft" is design copy awaiting WS1 (microcopy) and WS4 (claims) review. The
// disclaimer and the privacy warning are approved text and are never reworded. The two hero lines are the
// product brief's own words (5 Oct 2026).
const HOW = [
  { title: 'Tell us what happened', body: 'In your own words, in English, Hindi or Hinglish.' },
  { title: 'See your situation', body: 'Nyayam suggests what it sounds like. You confirm it.' },
  { title: 'Answer a few questions', body: 'Short questions with set answers. “Not sure” is always an answer.' },
  { title: 'Follow your route', body: 'The steps, documents and time limits that usually apply, from reviewed official sources.' },
];
const DOES = [
  'Helps you name your situation.',
  'Shows the steps, documents and time limits that usually apply, from reviewed official sources.',
  'Points you to free legal help.',
];
const DOES_NOT = [
  'Give legal advice about your case.',
  'Act as your lawyer or represent you.',
  'Contact anyone or file anything for you.',
];

/** "How it works" drawn as the thread on the night ground: four nodes, joined, in order. */
function HowItWorks() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="lg:pt-3">
      <h2 id={id} className="text-sm font-semibold text-on-night-muted">
        How it works
      </h2>
      <ol aria-labelledby={id} className="mt-5">
        {HOW.map((step, index) => (
          <li key={step.title} className="relative flex gap-4 pb-7 last:pb-0">
            <span aria-hidden="true" className="relative flex w-8 shrink-0 justify-center">
              <span
                className={`relative z-10 flex size-8 items-center justify-center rounded-chip text-sm font-semibold ${
                  index === 0 ? 'bg-thread-on-night text-night' : 'text-on-night shadow-[inset_0_0_0_1.5px_var(--color-on-night-muted)]'
                }`}
              >
                {index + 1}
              </span>
              {index < HOW.length - 1 && <span className="absolute top-8 bottom-0 w-px bg-on-night-muted/40" />}
            </span>
            <div className="min-w-0 pt-1">
              <p className="font-semibold text-on-night">{step.title}</p>
              <p className="mt-0.5 text-on-night-muted text-pretty" data-copy="draft">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Points({ title, items }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="font-semibold text-ink">
        {title}
      </h3>
      <ul className="mt-3 space-y-2.5" data-copy="draft">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-ink-muted text-pretty">
            <span aria-hidden="true" className="mt-2 flex size-1.5 shrink-0 rounded-chip bg-current" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * First use (E6-8, FR14; wireframes §0) as a welcome, in the order the brief asks for: reassurance (the
 * night moment), value (what Nyayam can help with), simplicity (how it works, as the thread), trust and
 * safety (the approved disclaimer, what Nyayam is and is not, privacy), then one action. A page, not a modal;
 * nothing animates in.
 */
export default function StartPage() {
  const { acknowledge } = useDisclaimer();
  const { client } = useApiClient();
  const navigate = useNavigate();
  const location = useLocation();
  const helpId = useId();
  const trustId = useId();
  const [events, setEvents] = useState([]);

  useEffect(() => {
    let current = true;
    client.listLifeEvents().then(
      (response) => current && setEvents(response.life_events),
      () => {}, // the list is illustrative here; the page works without it
    );
    return () => {
      current = false;
    };
  }, [client]);

  function start() {
    acknowledge();
    navigate(location.state?.from ?? '/describe');
  }

  return (
    <>
      <div className="bg-night">
        <div className={`${CONTAINER} grid gap-12 pt-6 pb-16 sm:pt-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-20 lg:pt-16 lg:pb-24`}>
          <div>
            <PageHeading title="You don’t need to know the law" className={HERO}>
              You don’t need to know the law.{' '}
              <span className="block text-on-night-muted">Just tell us what happened.</span>
            </PageHeading>
            <p className="mt-6 max-w-xl text-lead text-on-night-muted text-pretty" data-copy="draft">
              Nyayam turns what happened into plain language and a route you can follow, one step at a time.
            </p>
          </div>
          <HowItWorks />
        </div>
      </div>

      <section aria-labelledby={helpId} className={`${CONTAINER} py-16 lg:py-20`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2 id={helpId} className={SECTION_TITLE}>
              What Nyayam can help with
            </h2>
            <p className="mt-3 text-ink-muted text-pretty" data-copy="draft">
              Five common situations to begin with. More will follow.
            </p>
          </div>
          <ul aria-labelledby={helpId} className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <li key={event.id} className="flex items-center gap-3.5">
                <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-surface text-navy shadow-rest">
                  <SituationIcon id={event.id} />
                </span>
                <span className="font-medium text-ink">{displayName(event.display_name)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby={trustId} className="bg-surface">
        <div className={`${CONTAINER} grid gap-8 py-16 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16 lg:py-20`}>
          <h2 id={trustId} className={SECTION_TITLE}>
            Before you start
          </h2>
          <div className="max-w-2xl space-y-10">
            <DisclaimerStatement variant="lead" />
            <div className="grid gap-8 sm:grid-cols-2">
              <Points title="What Nyayam does" items={DOES} />
              <Points title="What Nyayam does not do" items={DOES_NOT} />
            </div>
            <Notice tone="privacy">
              <p>
                <strong className="font-semibold">Keep it anonymous.</strong> {PII_WARNING}
              </p>
              <p className="mt-1 text-ink-muted" data-copy="draft">
                What you write is not stored unless you choose to help improve Nyayam.
              </p>
            </Notice>
            <button type="button" className={BUTTON.primary} onClick={start}>
              I understand, continue
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
