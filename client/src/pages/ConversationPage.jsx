import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, photoSrc } from '../api/client.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePolling } from '../hooks/usePolling.js';
import { useAppStore } from '../store/useAppStore.js';
import { formatPrice } from '../utils/format.js';
import MessageThread from '../components/messages/MessageThread.jsx';
import MessageInput from '../components/messages/MessageInput.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import styles from './ConversationPage.module.css';

const POLL_MS = 10_000;

// /messages/:conversationId: one thread. Checks for new messages every 10 seconds.
export default function ConversationPage() {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const setUnreadCount = useAppStore((s) => s.setUnreadCount);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get(`/conversations/${conversationId}/messages`)
      .then((result) => {
        setData(result);
        setError('');
        // Opening the thread marked it as read, so refresh the navbar badge right away.
        return api.get('/conversations/unread-count').then((r) => setUnreadCount(r.unreadCount));
      })
      .catch((err) => setError(err.message));
  }, [conversationId, setUnreadCount]);

  usePolling(load, POLL_MS, true);

  async function handleSend(body) {
    const { message } = await api.post(`/conversations/${conversationId}/messages`, { body });
    setData((d) => ({ ...d, messages: [...d.messages, message] }));
  }

  if (error && !data) {
    return (
      <div className="container page">
        <ErrorMessage message={error} onRetry={load} />
        <Link to="/messages">Back to messages</Link>
      </div>
    );
  }
  if (!data) return <Spinner />;

  const { listing, otherUser, role } = data.conversation;
  return (
    <div className={`container page ${styles.page}`}>
      <Link to="/messages" className={styles.back}>
        ← All messages
      </Link>
      <section className={`card ${styles.panel}`}>
        <header className={styles.header}>
          <Link to={`/listings/${listing.id}`} className={styles.listing}>
            {listing.photoUrl ? <img src={photoSrc(listing.photoUrl)} alt="" /> : <span />}
            <span>
              <strong>{listing.title}</strong>
              <span className="muted">
                {formatPrice(listing.price)} · <StatusBadge status={listing.status} />
              </span>
            </span>
          </Link>
          <span className="muted">
            {role === 'buyer' ? 'Seller' : 'Buyer'}: <Link to={`/users/${otherUser.id}`}>{otherUser.name}</Link>
          </span>
        </header>
        <MessageThread messages={data.messages} myId={user?.id} />
        {error && <ErrorMessage message={`Could not refresh: ${error}`} />}
        <MessageInput onSend={handleSend} disabled={listing.status === 'sold'} />
      </section>
    </div>
  );
}
