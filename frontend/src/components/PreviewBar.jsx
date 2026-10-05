import { useId } from 'react';
import { Link } from 'react-router';
import { useApiClient } from '../flow/state.js';

const LABELS = {
  accept: 'Confident match',
  clarify: 'Unclear match',
  out_of_scope: 'Not covered',
  error: 'Service error',
};

/**
 * Review chrome, shown only while the app runs on fixtures (W03): says so, picks the sample response,
 * marks draft wording, and links the screen index. A labelled landmark of its own, outside the product.
 */
export default function PreviewBar() {
  const { sample, setSample, copyReview, setCopyReview } = useApiClient();
  const id = useId();
  if (sample === null) return null;
  return (
    <aside aria-label="Preview" className="bg-ink text-sm text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-1.5 sm:px-6 lg:px-8">
        <p className="me-auto py-2">
          <strong className="font-semibold">Preview</strong> with sample data. Nothing shown is legal content.
        </p>
        <label htmlFor={`${id}-sample`} className="flex items-center gap-2">
          <span className="sr-only sm:not-sr-only">Sample response</span>
          <select
            id={`${id}-sample`}
            value={sample}
            onChange={(event) => setSample(event.target.value)}
            className="min-h-target rounded-control bg-surface px-2 text-ink focus-visible:outline-white"
          >
            {Object.entries(LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}-copy`} className="flex min-h-target cursor-pointer items-center gap-2">
          <input
            id={`${id}-copy`}
            type="checkbox"
            checked={copyReview}
            onChange={(event) => setCopyReview(event.target.checked)}
            className="size-5 accent-saffron focus-visible:outline-white"
          />
          Mark draft copy
        </label>
        <Link
          to="/review"
          className="flex min-h-target items-center font-semibold underline underline-offset-4 focus-visible:outline-white"
        >
          All screens
        </Link>
      </div>
    </aside>
  );
}
