import { useEffect, useRef } from 'react';
import styles from './ConfirmDialog.module.css';

export default function ConfirmDialog({ title, onConfirm, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className={`card ${styles.dialog}`} onCancel={onCancel} aria-labelledby="confirm-title">
      <h2 id="confirm-title">Delete “{title}”?</h2>
      <p>Its photos, favorites and conversations will also be deleted. This cannot be undone.</p>
      <div>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-danger" onClick={onConfirm}>Delete listing</button>
      </div>
    </dialog>
  );
}
