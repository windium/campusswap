import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useAppStore } from '../store/useAppStore.js';
import ErrorMessage from './ErrorMessage.jsx';
import styles from './FavoriteButton.module.css';

export default function FavoriteButton({ listingId }) {
  const { isLoggedIn, status } = useAuth();
  const navigate = useNavigate();
  const saved = useAppStore((s) => s.favoriteIds.has(listingId));
  const loading = useAppStore((s) => !s.favorites && !s.favoritesError);
  const loadError = useAppStore((s) => s.favoritesError);
  const loadFavorites = useAppStore((s) => s.loadFavorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function toggle() {
    if (!isLoggedIn) return navigate('/login', { state: { from: `/listings/${listingId}` } });
    if (loadError) return loadFavorites();
    setBusy(true);
    setMessage('');
    try {
      await toggleFavorite(listingId);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  const label = saved ? 'Remove from favorites' : 'Add to favorites';
  return (
    <>
      <button type="button" className={`btn ${styles.heart}`} aria-pressed={saved}
        disabled={busy || status === 'loading' || (isLoggedIn && loading)} onClick={toggle}
        title={loadError ? 'Retry loading favorites' : label} aria-label={loadError ? 'Retry loading favorites' : label}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor"
          strokeWidth="2" fill={saved ? 'currentColor' : 'none'}>
          <path d="M12 21 3.7 12.5C-1.6 6.6 6.1 -1 12 5.2 17.9 -1 25.6 6.6 20.3 12.5Z" />
        </svg>
      </button>
      {message && <ErrorMessage message={message} onRetry={toggle} />}
    </>
  );
}
