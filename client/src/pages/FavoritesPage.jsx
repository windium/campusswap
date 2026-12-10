import { Link } from 'react-router';
import { useAppStore } from '../store/useAppStore.js';
import ListingGrid from '../components/ListingGrid.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function FavoritesPage() {
  const items = useAppStore((s) => s.favorites);
  const error = useAppStore((s) => s.favoritesError);
  const load = useAppStore((s) => s.loadFavorites);

  return (
    <div className="container page">
      <h1>Favorites</h1>
      {error ? (
        <ErrorMessage message={error} onRetry={load} />
      ) : !items ? (
        <Spinner />
      ) : !items.length ? (
        <EmptyState title="No favorites yet">
          <Link to="/">Browse listings</Link> and tap the heart to save an item.
        </EmptyState>
      ) : (
        <ListingGrid items={items} />
      )}
    </div>
  );
}
