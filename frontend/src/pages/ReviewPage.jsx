import { useId } from 'react';
import { Link } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { HEADING, LEAD, TEXT_LINK } from '../components/styles.js';

// Seeded links open with a full page load (reloadDocument), because the seed is read when the app starts.
const GROUPS = [
  {
    title: '1. First use',
    screens: [{ to: '/', label: 'Before you start (first-use disclaimer)' }],
  },
  {
    title: '2. Situation input',
    screens: [
      { to: '/describe', label: 'What happened? Empty' },
      { to: '/describe?seed=example', label: 'With a description' },
      { to: '/describe?seed=too-short', label: 'Error: too short' },
      { to: '/describe?seed=too-long', label: 'Error: too long' },
      { to: '/describe?sample=error&seed=example', label: 'Service error (press Continue)' },
    ],
  },
  {
    title: '3. Clarification and decision',
    screens: [
      { to: '/understand?sample=accept&seed=example', label: 'Confident match: confirm or see other options' },
      { to: '/understand?sample=clarify&seed=example', label: 'Unclear match: choose the closest' },
      { to: '/understand?sample=out_of_scope&seed=example', label: 'Not covered: closest options and legal aid' },
      { to: '/choose', label: 'Choose from the list' },
      { to: '/not-covered', label: 'None of these' },
    ],
  },
  {
    title: '4. After a choice',
    screens: [{ to: '/confirmed?seed=confirmed', label: 'Situation confirmed (transition state)' }],
  },
];

/** Screen index for team review (fixtures only). Every screen and state, with direct links. */
export default function ReviewPage() {
  const id = useId();
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <PageHeading>Screens for review</PageHeading>
        <p className={LEAD}>
          The first Nyayam citizen screens, on sample data. Use “Mark draft copy” in the bar above to outline
          wording that is not yet approved.
        </p>
      </div>
      {GROUPS.map((group, index) => (
        <section key={group.title} aria-labelledby={`${id}-${index}`} className="space-y-2">
          <h2 id={`${id}-${index}`} className={HEADING}>
            {group.title}
          </h2>
          <ul className="space-y-1">
            {group.screens.map((screen) => (
              <li key={screen.to}>
                <Link reloadDocument to={screen.to} className={`${TEXT_LINK} inline-flex min-h-target items-center`}>
                  {screen.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
