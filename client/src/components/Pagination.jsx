import { useSearchParams } from 'react-router';
import styles from './Listings.module.css';

export default function Pagination({ page, totalPages }) {
  const [params, setParams] = useSearchParams();
  if (totalPages === 1 && page === 1) return null;

  function changePage(number) {
    const next = new URLSearchParams(params);
    next.set('page', number);
    setParams(next);
    window.scrollTo(0, 0);
  }

  return (
    <nav className={styles.pagination} aria-label="Listing pages">
      <button className="btn" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
      <span>{page} / {totalPages}</span>
      <button className="btn" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next</button>
    </nav>
  );
}
