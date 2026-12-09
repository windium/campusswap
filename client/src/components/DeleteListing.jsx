import { useState } from 'react';
import { api } from '../api/client.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import ErrorMessage from './ErrorMessage.jsx';

export default function DeleteListing({ listing, onDeleted, disabled }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    setConfirming(false);
    setBusy(true);
    setError('');
    try {
      await api.del(`/listings/${listing.id}`);
      onDeleted();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}
        disabled={disabled || busy}>Delete</button>
      {confirming && <ConfirmDialog title={listing.title} onCancel={() => setConfirming(false)} onConfirm={remove} />}
      {error && <ErrorMessage message={error} />}
    </>
  );
}
