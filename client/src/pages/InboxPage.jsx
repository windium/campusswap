import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useAppStore } from '../store/useAppStore.js';
import ConversationList from '../components/messages/ConversationList.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

// /messages: every conversation the user takes part in, newest first.
export default function InboxPage() {
  const [conversations, setConversations] = useState(null);
  const [error, setError] = useState('');
  const setUnreadCount = useAppStore((s) => s.setUnreadCount);

  const load = useCallback(
    (signal) => {
      setError('');
      api
        .get('/conversations', { signal })
        .then((data) => {
          setConversations(data.conversations);
          setUnreadCount(data.conversations.reduce((sum, c) => sum + c.unreadCount, 0));
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message);
        });
    },
    [setUnreadCount],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <div className="container page">
      <h1>Messages</h1>
      {error ? (
        <ErrorMessage message={error} onRetry={() => load()} />
      ) : conversations === null ? (
        <Spinner />
      ) : conversations.length === 0 ? (
        <EmptyState title="No conversations yet">
          Open a listing and press “Message seller” to start one. <Link to="/">Browse listings</Link>
        </EmptyState>
      ) : (
        <ConversationList conversations={conversations} />
      )}
    </div>
  );
}
