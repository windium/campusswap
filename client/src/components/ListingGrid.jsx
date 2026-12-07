import ListingCard from './ListingCard.jsx';
import styles from './Listings.module.css';

export default function ListingGrid({ items }) {
  return (
    <div className={styles.grid}>
      {items.map((item) => <ListingCard key={item.id} listing={item} />)}
    </div>
  );
}
