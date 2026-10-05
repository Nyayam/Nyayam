import { Link } from 'react-router';
import { BackIcon } from './icons.jsx';

/** "Back" to the previous stage of the flow: a real link, 44 px tall, quiet. */
export default function BackLink({ to }) {
  return (
    <Link
      to={to}
      className="-ms-2 inline-flex min-h-target items-center gap-1.5 rounded-chip px-2 text-sm font-semibold text-ink-muted transition-colors duration-(--duration-feedback) hover:bg-sunken hover:text-navy"
    >
      <BackIcon />
      Back
    </Link>
  );
}
