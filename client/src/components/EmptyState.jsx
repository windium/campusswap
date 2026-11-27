import styles from './EmptyState.module.css';

export default function EmptyState({ title, children }) {
  return (
    <div className={styles.empty}>
      <h3>{title}</h3>
      {children && <div className="muted">{children}</div>}
    </div>
  );
}
