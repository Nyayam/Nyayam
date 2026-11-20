import { useId } from 'react';
import { Link, Navigate } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { TEXT_LINK } from '../components/buttonStyles.js';
import { useSituationFlow } from '../flow/state.js';

/**
 * The confirmed situation and what comes next. The question screens (W04-10) are not built yet; this page
 * says so instead of linking to nothing.
 */
export default function ConfirmedPage() {
  const { confirmed, result } = useSituationFlow();
  const nextId = useId();
  if (!confirmed?.life_event) return <Navigate to="/describe" replace />;
  const count = confirmed.questions.length;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-ink-muted">You chose</p>
        <PageHeading>{confirmed.life_event.display_name}</PageHeading>
        <Link to={result ? '/understand' : '/choose'} className={TEXT_LINK}>
          Change your situation
        </Link>
      </div>
      <section aria-labelledby={nextId} className="space-y-2 rounded-card border border-border bg-surface p-5">
        <h2 id={nextId} className="text-section font-semibold text-ink">
          Next: a few questions
        </h2>
        {count > 0 ? (
          <p className="text-ink">
            {count === 1 ? 'One short question' : `${count} short questions`} will fit the route to your situation.
            You can answer “Not sure” to any of them.
          </p>
        ) : (
          <p className="text-ink">The sample data has no questions for this situation.</p>
        )}
        <p className="text-sm text-ink-muted">The question screens are not part of this preview yet.</p>
      </section>
    </div>
  );
}
