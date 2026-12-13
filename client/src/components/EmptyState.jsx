import styles from './EmptyState.module.css';

export default function EmptyState({ title, children }) {
  return (
    <div className={styles.empty} role="status">
      <p className={styles.title}>{title}</p>
      {children && <div className="muted">{children}</div>}
    </div>
  );
}
