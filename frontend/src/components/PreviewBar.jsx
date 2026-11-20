import { useId } from 'react';
import { useApiClient } from '../flow/state.js';

const LABELS = {
  accept: 'Confident match',
  clarify: 'Unclear match',
  out_of_scope: 'Not covered',
  error: 'Service error',
};

/**
 * Shown only while the app runs on fixtures (W03): says so, and lets reviewers pick the sample response.
 * It is a labelled landmark of its own, outside the product's header.
 */
export default function PreviewBar() {
  const { sample, setSample } = useApiClient();
  const id = useId();
  if (sample === null) return null;
  return (
    <aside aria-label="Preview" className="bg-ink text-sm text-white">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5">
        <p className="mr-auto">Preview with sample data. Nothing shown is legal content.</p>
        <label htmlFor={id} className="flex items-center gap-2">
          Sample response
          <select
            id={id}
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
      </div>
    </aside>
  );
}
