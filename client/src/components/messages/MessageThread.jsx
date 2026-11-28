import { useEffect, useRef } from 'react';
import { formatMessageTime } from '../../utils/format.js';
import styles from './Messages.module.css';

// Message bubbles; mine on the right. Scrolls to the newest message when the list grows.
export default function MessageThread({ messages, myId }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  if (messages.length === 0) {
    return <p className={`muted ${styles.noMessages}`}>No messages yet. Say hello and ask about the item.</p>;
  }
  return (
    <ol className={styles.thread}>
      {messages.map((m) => (
        <li key={m.id} className={m.senderId === myId ? styles.mine : styles.theirs}>
          <p>{m.body}</p>
          <time dateTime={m.createdAt}>{formatMessageTime(m.createdAt)}</time>
        </li>
      ))}
      <li ref={endRef} aria-hidden="true" />
    </ol>
  );
}
