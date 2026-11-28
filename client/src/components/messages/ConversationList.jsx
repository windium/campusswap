import { Link } from 'react-router';
import { photoSrc } from '../../api/client.js';
import { formatMessageTime, formatPrice } from '../../utils/format.js';
import styles from './Messages.module.css';

export default function ConversationList({ conversations }) {
  return (
    <ul className={`card ${styles.list}`}>
      {conversations.map((c) => (
        <li key={c.id}>
          <Link to={`/messages/${c.id}`} className={`${styles.row} ${c.unreadCount > 0 ? styles.unread : ''}`}>
            {c.listing.photoUrl ? (
              <img className={styles.thumb} src={photoSrc(c.listing.photoUrl)} alt="" />
            ) : (
              <span className={styles.thumb} />
            )}
            <span className={styles.rowText}>
              <span className={styles.rowTop}>
                <strong>{c.otherUser.name}</strong>
                {c.lastMessageAt && <span className="muted">{formatMessageTime(c.lastMessageAt)}</span>}
              </span>
              <span className="muted">
                {c.listing.title} · {formatPrice(c.listing.price)}
              </span>
              <span className={styles.preview}>
                {c.lastMessage ? `${c.lastMessage.fromMe ? 'You: ' : ''}${c.lastMessage.body}` : 'No messages yet'}
              </span>
            </span>
            {c.unreadCount > 0 && (
              <span className={styles.count} aria-label={`${c.unreadCount} unread`}>
                {c.unreadCount}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
