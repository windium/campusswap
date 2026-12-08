import { useState } from 'react';
import { api } from '../api/client.js';
import { STATUS_LABELS } from '../utils/format.js';
import ErrorMessage from './ErrorMessage.jsx';

export default function StatusSelect({ listing, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function update(status) {
    setBusy(true);
    setError('');
    try {
      const data = await api.patch(`/listings/${listing.id}/status`, { status });
      onChange(data.listing.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <select className="input" aria-label={`Change status of ${listing.title}`}
        value={listing.status} disabled={busy} onChange={(e) => update(e.target.value)}>
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      {error && <ErrorMessage message={error} />}
    </div>
  );
}
