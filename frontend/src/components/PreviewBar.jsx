import { useId } from 'react';
import { Link } from 'react-router';
import { useApiClient } from '../flow/state.js';
import { CONTAINER } from './styles.js';

const SAMPLE_LABELS = {
  accept: 'Confident match',
  clarify: 'Unclear match',
  out_of_scope: 'Not covered',
  error: 'Service error',
};

/** The two review controls, shared by the bar and the showroom. */
export function ReviewControls({ dark = false }) {
  const { sample, setSample, copyReview, setCopyReview } = useApiClient();
  const id = useId();
  const focus = dark ? 'focus-visible:outline-white' : '';
  return (
    <>
      <label htmlFor={`${id}-sample`} className="flex items-center gap-2">
        Sample response
        <select
          id={`${id}-sample`}
          value={sample}
          onChange={(event) => setSample(event.target.value)}
          className={`min-h-target rounded-control bg-surface px-3 text-ink ${dark ? '' : 'shadow-rest ring-1 ring-control/60'} ${focus}`}
        >
          {Object.entries(SAMPLE_LABELS).map(([value, label]) => (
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
          className={`size-5 accent-saffron ${focus}`}
        />
        Mark draft copy
      </label>
    </>
  );
}

/**
 * Review chrome, shown only while the app runs on fixtures (W03): one quiet line that says so, the two review
 * controls from md, and a link to the showroom. A labelled landmark of its own, outside the product.
 */
export default function PreviewBar() {
  const { sample } = useApiClient();
  if (sample === null) return null;
  return (
    <aside aria-label="Preview" className="bg-ink text-sm text-white">
      <div className={`${CONTAINER} flex flex-wrap items-center gap-x-6 gap-y-1 py-1`}>
        <p className="me-auto py-2.5">
          <strong className="font-semibold">Prototype</strong>
          <span className="hidden sm:inline">, sample data only. Nothing shown is legal content.</span>
          <span className="sm:hidden">: sample data</span>
        </p>
        <div className="hidden items-center gap-6 md:flex">
          <ReviewControls dark />
        </div>
        <Link
          to="/review"
          className="flex min-h-target items-center font-semibold underline underline-offset-4 focus-visible:outline-white"
        >
          Showroom
        </Link>
      </div>
    </aside>
  );
}
