import { useParams } from 'react-router';
import { useResource } from '../hooks/useResource.js';
import { formatDate } from '../utils/format.js';
import ListingGrid from '../components/ListingGrid.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import styles from './PublicProfilePage.module.css';

export default function PublicProfilePage() {
  const { id } = useParams();
  const { data, error, retry } = useResource(`/users/${id}`);
  if (error) {
    return <div className="container page"><ErrorMessage message={error} onRetry={retry} /></div>;
  }
  if (!data) return <Spinner />;

  const { user, listings } = data;
  return (
    <div className="container page">
      <header className={`card ${styles.profile}`}>
        <h1>{user.name}</h1>
        <div>{user.department}</div>
        <small className="muted">Member since {formatDate(user.createdAt)}</small>
      </header>
      <h2>Listings</h2>
      {listings.length ? (
        <ListingGrid items={listings} />
      ) : (
        <EmptyState title="No listings to show" />
      )}
    </div>
  );
}
