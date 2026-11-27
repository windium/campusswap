import styles from './ErrorMessage.module.css';

// Shows an error and, if onRetry is given, a "Try again" button.
export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className={styles.box} role="alert">
      <p>{message || 'Something went wrong.'}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
