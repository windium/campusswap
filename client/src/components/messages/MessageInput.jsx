import { useState } from 'react';
import styles from './Messages.module.css';

const MAX_LENGTH = 1000;

// Text box + Send. Enter sends, Shift+Enter makes a new line.
export default function MessageInput({ onSend, disabled }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      await onSend(body);
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      className={styles.inputBar}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <textarea
        className="input"
        rows={2}
        maxLength={MAX_LENGTH}
        placeholder={disabled ? 'This item is sold' : 'Write a message'}
        aria-label="Message"
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
      />
      <button className="btn btn-primary" type="submit" disabled={disabled || sending || !text.trim()}>
        {sending ? 'Sending…' : 'Send'}
      </button>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  );
}
