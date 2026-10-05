import { Link } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { BUTTON, LEAD } from '../components/styles.js';

/** Where the W03-10 prototype stops: the question screens (W04-10) and the route (W05-08) come next. */
export default function PreviewEndPage() {
  return (
    <div className="space-y-6">
      <PageHeading>The prototype ends here</PageHeading>
      <p className={LEAD}>
        The next screens are the questions (W04-10) and the step-by-step route (W05-08). They are designed after
        this visual direction is approved.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to="/confirmed" className={BUTTON.secondary}>
          Back to your situation
        </Link>
        <Link to="/review" className={BUTTON.secondary}>
          All screens
        </Link>
      </div>
    </div>
  );
}
