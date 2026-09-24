import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section aria-labelledby="nf-title" className="space-y-3">
      <h1 id="nf-title" className="text-2xl font-bold text-navy">
        Page not found
      </h1>
      <p>
        <Link to="/" className="text-blue-700 underline">
          Go to the start page
        </Link>
      </p>
    </section>
  );
}
