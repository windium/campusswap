import { Link } from 'react-router';
import { photoSrc } from '../api/client.js';
import FavoriteButton from './FavoriteButton.jsx';
import PriceTag from './PriceTag.jsx';
import StatusBadge from './StatusBadge.jsx';
import styles from './Listings.module.css';

export default function ListingCard({ listing }) {
  return (
    <article className={`card ${styles.card}`}>
      <Link to={`/listings/${listing.id}`} className={styles.link}>
        <img src={photoSrc(listing.photoUrl)} alt="" loading="lazy" />
        <div className={styles.info}>
          <div className={styles.row}>
            <PriceTag price={listing.price} />
            <StatusBadge status={listing.status} />
          </div>
          <h3>{listing.title}</h3>
          <small className="muted">{listing.condition} · {listing.location}</small>
        </div>
      </Link>
      <FavoriteButton listingId={listing.id} />
    </article>
  );
}
