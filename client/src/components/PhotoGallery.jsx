import { useState } from 'react';
import { photoSrc } from '../api/client.js';
import styles from './PhotoGallery.module.css';

export default function PhotoGallery({ photos, title }) {
  const [index, setIndex] = useState(0);
  return (
    <div>
      <img className={styles.large} src={photoSrc(photos[index].url)} alt={title} />
      <div className={styles.thumbs}>
        {photos.map((photo, i) => (
          <button type="button" key={photo.key} aria-pressed={index === i}
            aria-label={`Show photo ${i + 1}`} onClick={() => setIndex(i)}>
            <img src={photoSrc(photo.url)} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}
