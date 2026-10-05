import { Link } from 'react-router';
import { BackIcon } from './icons.jsx';

/** "Back" to the previous stage of the flow: a real link, above the page title, 44 px tall. */
export default function BackLink({ to }) {
  return (
    <Link
      to={to}
      className="-ms-1 inline-flex min-h-target items-center gap-1.5 rounded-control px-1 font-medium text-navy underline-offset-4 hover:underline"
    >
      <BackIcon />
      Back
    </Link>
  );
}
