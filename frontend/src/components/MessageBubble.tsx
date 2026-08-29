import type { Message } from '../types';
import styles from './ConversationPanel.module.css';

function time(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function MessageBubble({ msg }: { msg: Message }) {
  const cls =
    msg.role === 'user'
      ? styles.user
      : msg.error
        ? styles.errorBubble
        : styles.jarvis;
  return (
    <div className={`${styles.bubbleRow} ${cls}`}>
      <div className={styles.bubble}>
        <span className={styles.who}>
          {msg.role === 'user' ? 'You' : 'J.A.R.V.I.S'}
        </span>
        <p className={styles.text}>{msg.text}</p>
        <span className={styles.time}>{time(msg.timestamp)}</span>
      </div>
    </div>
  );
}
