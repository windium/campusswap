import { formatPrice } from '../utils/format.js';
import styles from './Listings.module.css';

export default function PriceTag({ price }) {
  return <strong className={styles.price}>{formatPrice(price)}</strong>;
}
