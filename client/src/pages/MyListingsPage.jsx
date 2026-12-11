import { useState } from 'react';
import { Link } from 'react-router';
import { photoSrc } from '../api/client.js';
import { STATUS_LABELS } from '../utils/format.js';
import { useResource } from '../hooks/useResource.js';
import DeleteListing from '../components/DeleteListing.jsx';
import StatusSelect from '../components/StatusSelect.jsx';
import PriceTag from '../components/PriceTag.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import styles from './MyListingsPage.module.css';

export default function MyListingsPage() {
  const [tab, setTab] = useState('active');
  const { data, error, retry } = useResource('/listings/mine');
  const items = data?.items.filter((item) => item.status === tab);

  return (
    <div className="container page">
      <h1>My listings</h1>
      <div className={styles.tabs} role="group" aria-label="Listing status">
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}>
            {label}
          </button>
        ))}
      </div>
      {error ? (
        <ErrorMessage message={error} onRetry={retry} />
      ) : !items ? (
        <Spinner />
      ) : !items.length ? (
        <EmptyState title={`No ${tab} listings`}>
          {tab === 'active' && <Link to="/sell">Sell an item</Link>}
        </EmptyState>
      ) : (
        items.map((item) => (
          <article className={`card ${styles.row}`} key={item.id}>
            <Link to={`/listings/${item.id}`} className={styles.item}>
              <img src={photoSrc(item.photoUrl)} alt="" />
              <div>
                <h2>{item.title}</h2>
                <PriceTag price={item.price} />
              </div>
            </Link>
            <div className={styles.actions}>
              <Link className="btn" to={`/listings/${item.id}/edit`}>Edit</Link>
              <StatusSelect listing={item} onChange={retry} />
              <DeleteListing listing={item} onDeleted={retry} />
            </div>
          </article>
        ))
      )}
    </div>
  );
}
