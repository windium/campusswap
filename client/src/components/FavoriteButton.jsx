import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../hooks/useAuth.js';
import { useResource } from '../hooks/useResource.js';
import ErrorMessage from './ErrorMessage.jsx';
import styles from './FavoriteButton.module.css';

export default function FavoriteButton({ listingId }) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  if (!isLoggedIn) {
    return <Heart saved={false} onClick={() => navigate('/login', { state: { from: `/listings/${listingId}` } })} />;
  }
  return <SavedItem listingId={listingId} />;
}

function SavedItem({ listingId }) {
  const { data, error, retry } = useResource('/favorites');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const saved = data?.items.some((item) => item.id === listingId);

  async function toggle() {
    setBusy(true);
    setMessage('');
    try {
      const path = `/favorites/${listingId}`;
      if (saved) await api.del(path);
      else await api.put(path);
      retry();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heart saved={saved} disabled={!data || busy} onClick={toggle} />
      {(message || error) && <ErrorMessage message={message || error} onRetry={retry} />}
    </>
  );
}

function Heart({ saved, ...props }) {
  return (
    <button type="button" className={`btn ${styles.heart}`} aria-pressed={!!saved}
      aria-label={saved ? 'Remove from favorites' : 'Add to favorites'} {...props}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor"
        strokeWidth="2" fill={saved ? 'currentColor' : 'none'}>
        <path d="M12 21 3.7 12.5C-1.6 6.6 6.1 -1 12 5.2 17.9 -1 25.6 6.6 20.3 12.5Z" />
      </svg>
    </button>
  );
}
