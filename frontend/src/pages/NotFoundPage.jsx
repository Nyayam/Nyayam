import { Link } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { TEXT_LINK } from '../components/buttonStyles.js';

export default function NotFoundPage() {
  return (
    <div className="space-y-3">
      <PageHeading>Page not found</PageHeading>
      <p>
        <Link to="/" className={TEXT_LINK}>
          Go to the start page
        </Link>
      </p>
    </div>
  );
}
