import { Link } from 'react-router';
import LegalAidPointer from '../components/LegalAidPointer.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { ListIcon, PencilIcon } from '../components/icons.jsx';
import { CONTAINER, LEAD } from '../components/styles.js';

/** A way forward: a link whose whole tile is the target, with its explanation outside the link name. */
function Path({ to, icon, title, body }) {
  return (
    <div className="group relative flex gap-4 rounded-tile bg-surface p-5 shadow-rest transition-shadow duration-(--duration-feedback) hover:shadow-lift has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus sm:p-6">
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-sunken text-navy">
        {icon}
      </span>
      <div className="min-w-0">
        <Link to={to} className="font-semibold text-navy outline-none after:absolute after:inset-0 after:rounded-tile after:content-['']">
          {title}
        </Link>
        <p className="mt-1 text-sm text-ink-muted text-pretty" data-copy="draft">
          {body}
        </p>
      </div>
    </div>
  );
}

/**
 * "None of these" (E6-2; SECURITY_SPECIFICATION §10): said plainly, never a dead end. Two ways forward and
 * free legal help. "Five" is the number of MVP situations (DEC-002).
 */
export default function NotCoveredPage() {
  return (
    <div className={`${CONTAINER} max-w-4xl space-y-10 pt-6 sm:pt-10 lg:pt-14`}>
      <div className="max-w-2xl space-y-4">
        <PageHeading>Nyayam does not cover this yet</PageHeading>
        <p className={LEAD} data-copy="draft">
          Nyayam covers five situations at the moment. You can describe yours in a different way, or choose from the
          list.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Path
          to="/describe"
          icon={<PencilIcon />}
          title="Describe it differently"
          body="Add what happened, who was involved and what you have tried."
        />
        <Path
          to="/choose"
          icon={<ListIcon />}
          title="Choose from the five situations"
          body="See the situations Nyayam covers, each in one line."
        />
      </div>
      <LegalAidPointer />
    </div>
  );
}
