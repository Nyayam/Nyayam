import { Link } from 'react-router';
import LegalAidPointer from '../components/LegalAidPointer.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { BUTTON, LEAD } from '../components/styles.js';

/**
 * "None of these" (E6-2; SECURITY_SPECIFICATION §10): say so plainly, point to legal aid, and offer both ways
 * back. Never a dead end. "Five" is the number of MVP situations (DEC-002).
 */
export default function NotCoveredPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <PageHeading>Nyayam does not cover this yet</PageHeading>
        <p className={LEAD} data-copy="draft">
          Nyayam covers five situations at the moment. You can describe yours in a different way, or choose from
          the list.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to="/describe" className={BUTTON.secondary}>
          Describe it differently
        </Link>
        <Link to="/choose" className={BUTTON.secondary}>
          Choose from the five situations
        </Link>
      </div>
      <LegalAidPointer />
    </div>
  );
}
