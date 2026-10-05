import { Link } from 'react-router';
import PageHeading from '../components/PageHeading.jsx';
import { CONTAINER, TEXT_LINK } from '../components/styles.js';

export default function NotFoundPage() {
  return (
    <div className={`${CONTAINER} space-y-4 pt-10 lg:pt-14`}>
      <PageHeading>Page not found</PageHeading>
      <p>
        <Link to="/" className={TEXT_LINK}>
          Go to the start page
        </Link>
      </p>
    </div>
  );
}
