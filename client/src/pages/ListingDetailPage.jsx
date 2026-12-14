import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../hooks/useAuth.js';
import { useResource } from '../hooks/useResource.js';
import { formatDate } from '../utils/format.js';
import PhotoGallery from '../components/PhotoGallery.jsx';
import PriceTag from '../components/PriceTag.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import StatusSelect from '../components/StatusSelect.jsx';
import FavoriteButton from '../components/FavoriteButton.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import styles from './ListingDetailPage.module.css';

export default function ListingDetailPage() {
  const { id } = useParams();
  const { data, error, retry } = useResource(`/listings/${id}`);
  const { status } = useAuth();

  return (
    <div className="container page">
      {error ? <ErrorMessage message={error} onRetry={retry} /> :
        !data || status === 'loading' ? <Spinner /> :
          <Detail key={id} listing={data.listing} />}
    </div>
  );
}

function Detail({ listing }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState(listing.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { id, seller } = listing;

  async function messageSeller() {
    if (!user) return navigate('/login', { state: { from: `/listings/${id}` } });
    setBusy(true);
    setError('');
    try {
      const conversation = await api.post('/conversations', { listingId: id });
      navigate(`/messages/${conversation.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.layout}>
      <PhotoGallery photos={listing.photos} title={listing.title} />
      <section className={`card ${styles.details}`}>
        <div className={styles.row}>
          <StatusBadge status={status} />
          <time className="muted">{formatDate(listing.createdAt)}</time>
        </div>
        <h1>{listing.title}</h1>
        <PriceTag price={listing.price} />
        <dl>
          <dt>Category</dt><dd>{listing.category}</dd>
          <dt>Condition</dt><dd>{listing.condition}</dd>
          <dt>Meeting point</dt><dd>{listing.location}</dd>
          <dt>Seller</dt><dd><Link to={`/users/${seller.id}`}>{seller.name}</Link> · {seller.department}</dd>
        </dl>
        <div className={styles.row}>
          {user?.id === seller.id ? (
            <>
              <Link className="btn btn-primary" to={`/listings/${id}/edit`}>Edit</Link>
              <StatusSelect listing={{ ...listing, status }} onChange={setStatus} />
            </>
          ) : (
            <>
              <button className="btn btn-primary" onClick={messageSeller} disabled={busy}>Message seller</button>
              <FavoriteButton listingId={id} />
            </>
          )}
        </div>
        {error && <ErrorMessage message={error} onRetry={messageSeller} />}
        <h2>Description</h2>
        <p>{listing.description}</p>
      </section>
    </div>
  );
}
