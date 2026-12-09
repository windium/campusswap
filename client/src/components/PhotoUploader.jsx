import { useState } from 'react';
import { api, photoSrc } from '../api/client.js';
import ErrorMessage from './ErrorMessage.jsx';
import Spinner from './Spinner.jsx';
import styles from './ListingForm.module.css';

const types = ['image/jpeg', 'image/png', 'image/webp'];

export default function PhotoUploader({ photos, onChange, uploading, setUploading, error }) {
  const [message, setMessage] = useState('');

  async function upload(event) {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    if (files.length + photos.length > 4) return setMessage('Choose up to 4 photos in total.');
    if (files.some((file) => !types.includes(file.type) || file.size > 5 * 1024 * 1024 || !file.size)) {
      return setMessage('Choose JPG, PNG or WebP images up to 5 MB each.');
    }

    setMessage('');
    setUploading(true);
    const next = [...photos];
    try {
      for (const file of files) next.push(await api.uploadPhoto(file));
    } catch (err) {
      setMessage(err.message);
    } finally {
      onChange(next);
      setUploading(false);
    }
  }

  function remove(key) {
    setMessage('');
    onChange(photos.filter((photo) => photo.key !== key));
  }

  return (
    <div className="field">
      <label htmlFor="photos">Photos ({photos.length}/4)</label>
      <small className="muted">Add 1–4 JPG, PNG or WebP images, up to 5 MB each. The first is the cover.</small>
      <input id="photos" type="file" multiple accept={types.join(',')} onChange={upload}
        disabled={uploading || photos.length === 4} />
      {uploading && <Spinner label="Uploading photos…" />}
      {(message || error) && <ErrorMessage message={message || error} />}
      <div className={styles.photos}>
        {photos.map((photo, i) => (
          <div key={photo.key}>
            <img src={photoSrc(photo.url)} alt={`Photo ${i + 1}`} />
            <button type="button" className="btn btn-danger" onClick={() => remove(photo.key)}
              disabled={uploading} aria-label={`Remove photo ${i + 1}`}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}
