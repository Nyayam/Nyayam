import { useId } from 'react';
import { Link } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { ReviewControls } from '../components/PreviewBar.jsx';
import { CONTAINER, LEAD, SECTION_TITLE } from '../components/styles.js';

// Each screen: its route, what to look at, the kind of state, and its thumbnail (public/review/thumbs, made
// from the real build by scripts/approval-screenshots.mjs). Seeded links open with a full page load
// (reloadDocument), because the seed is read when the app starts.
const GROUPS = [
  {
    title: 'Welcome',
    note: 'Reassurance first, then what Nyayam can help with, how it works, and the safeguards.',
    screens: [{ to: '/', shot: '01-disclaimer', title: 'First use', state: 'Start', body: 'The approved disclaimer, presented as a welcome.' }],
  },
  {
    title: 'Telling the story',
    note: 'The writing sheet is the hero. Privacy and the counter sit inside it.',
    screens: [
      { to: '/describe', shot: '02-input-empty', title: 'What happened?', state: 'Empty', body: 'Guidance beside the writing sheet.' },
      { to: '/describe?seed=example', shot: '03-input-filled', title: 'With a description', state: 'Filled', body: 'A realistic sample story.' },
      { to: '/describe?seed=too-short', shot: '04-input-error', title: 'Too short', state: 'Error', body: 'Says how to fix it, beside the field.' },
      { to: '/describe?seed=too-long', shot: '05-input-too-long', title: 'Too long', state: 'Error', body: 'Nothing is cut; the counter says how much.' },
      { to: '/describe?sample=error&seed=example', shot: '06-input-service-error', title: 'The check failed', state: 'Error', body: 'Press Continue. The text is kept; the list is offered.' },
    ],
  },
  {
    title: 'Finding the situation',
    note: 'The person’s own words stay in view while they decide. Nothing is pre-selected; no score is shown.',
    screens: [
      { to: '/understand?sample=accept&seed=example', shot: '07-decision-accept', title: 'Is this your situation?', state: 'Confident match', body: 'A clear proposal that still needs a yes.' },
      { to: '/understand?sample=accept&seed=example', shot: '08-decision-accept-options', title: 'Other options', state: 'Validation', body: 'After “No”: the remaining options, then Continue with no choice.' },
      { to: '/understand?sample=clarify&seed=example', shot: '09-decision-clarify-selected', title: 'Which is closest?', state: 'Selected', body: 'An unclear match: rich cards, one selected.' },
      { to: '/understand?sample=out_of_scope&seed=example', shot: '10-decision-out-of-scope', title: 'Might not be covered', state: 'Not covered', body: 'Closest options and free legal help.' },
      { to: '/choose', shot: '11-choose', title: 'Choose from the list', state: 'Manual', body: 'The five situations, each in one line.' },
      { to: '/not-covered', shot: '12-not-covered', title: 'None of these', state: 'Not covered', body: 'Two ways forward and legal help. Never a dead end.' },
    ],
  },
  {
    title: 'Understood',
    note: 'The first step of the journey: the words, the situation, and what happens next.',
    screens: [{ to: '/confirmed?seed=confirmed', shot: '13-transition-confirmed', title: 'We understand', state: 'Transition', body: 'The thread moves on to the questions.' }],
  },
];

function ScreenCard({ screen }) {
  return (
    <li className="group relative overflow-hidden rounded-tile bg-surface shadow-rest transition-[box-shadow,translate] duration-(--duration-feedback) ease-standard hover:-translate-y-0.5 hover:shadow-lift has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
      <div className="aspect-[16/10] overflow-hidden border-b border-line bg-sunken">
        <img
          src={`/review/thumbs/${screen.shot}.jpg`}
          alt={`Preview of ${screen.title}`}
          loading="lazy"
          className="size-full object-cover object-top"
        />
      </div>
      <div className="p-4">
        <p className="mb-1.5">
          <span className="rounded-chip bg-thread-tint px-2 py-0.5 text-xs font-semibold text-saffron-text">{screen.state}</span>
        </p>
        <Link
          reloadDocument
          to={screen.to}
          className="font-semibold text-navy outline-none after:absolute after:inset-0 after:content-['']"
        >
          {screen.title}
        </Link>
        <p className="mt-1 text-sm text-ink-muted text-pretty">{screen.body}</p>
      </div>
    </li>
  );
}

/** The prototype showroom (fixtures only): every screen and state, grouped by the journey, with previews. */
export default function ReviewPage() {
  const id = useId();
  return (
    <div className={`${CONTAINER} space-y-14 pt-6 sm:pt-10 lg:pt-14`}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="max-w-2xl space-y-4">
          <PageHeading>Prototype showroom</PageHeading>
          <p className={LEAD}>
            The first Nyayam screens on sample data, in journey order. Open any screen; use the controls to switch
            the sample response or outline wording that is not yet approved.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-tile bg-surface px-5 py-3 text-sm shadow-rest">
          <ReviewControls />
        </div>
      </div>
      {GROUPS.map((group, index) => (
        <section key={group.title} aria-labelledby={`${id}-${index}`} className="space-y-5">
          <div className="max-w-2xl">
            <h2 id={`${id}-${index}`} className={SECTION_TITLE}>
              <span className="me-3 font-sans text-base font-semibold text-thread tabular-nums">{index + 1}</span>
              {group.title}
            </h2>
            <p className="mt-1 text-ink-muted text-pretty">{group.note}</p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {group.screens.map((screen) => (
              <ScreenCard key={screen.shot} screen={screen} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
