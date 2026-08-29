import { Download, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Message } from '../types';
import { MessageBubble } from './MessageBubble';
import styles from './ConversationPanel.module.css';

interface Props {
  messages: Message[];
  onSend: (text: string) => void;
  onClear: () => void;
  onExport: () => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  disabled?: boolean;
}

export function ConversationPanel({
  messages,
  onSend,
  onClear,
  onExport,
  inputRef,
  disabled,
}: Props) {
  const [value, setValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  const submit = () => {
    const text = value.trim();
    if (!text) return;
    onSend(text);
    setValue('');
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <section className={`panel ${styles.panel}`}>
      <header className={styles.header}>
        <span className="panel-title">Conversation</span>
        <div className={styles.actions}>
          <button
            className={styles.action}
            onClick={onClear}
            title="Clear conversation"
            aria-label="Clear conversation"
          >
            <Trash2 size={14} />
          </button>
          <button
            className={styles.action}
            onClick={onExport}
            title="Export as JSON"
            aria-label="Export conversation"
          >
            <Download size={14} />
          </button>
        </div>
      </header>

      <div className={styles.scroll} ref={scrollRef}>
        {messages.map((m) => (
          <MessageBubble key={m.id} msg={m} />
        ))}
      </div>

      <div className={styles.composer}>
        <textarea
          ref={inputRef}
          className={styles.input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a message..."
          rows={1}
          aria-label="Message input"
        />
        <button
          className={styles.send}
          onClick={submit}
          disabled={disabled || !value.trim()}
          title="Send"
          aria-label="Send message"
        >
          <Send size={16} />
        </button>
      </div>
    </section>
  );
}
