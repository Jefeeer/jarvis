import { Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CameraWidget } from './components/CameraWidget';
import { ConversationPanel } from './components/ConversationPanel';
import { Header } from './components/Header';
import { JarvisControls } from './components/JarvisControls';
import { JarvisCore } from './components/JarvisCore';
import { SystemStats } from './components/SystemStats';
import { SystemUptime } from './components/SystemUptime';
import { WeatherWidget } from './components/WeatherWidget';
import { useClock } from './hooks/useClock';
import { usePolling } from './hooks/usePolling';
import { useSpeech } from './hooks/useSpeech';
import {
  ApiError,
  getStatus,
  getSystem,
  getWeather,
  sendChat,
} from './services/api';
import type { AssistantState, Message } from './types';
import styles from './App.module.css';

const GREETING =
  'Hello, I am J.A.R.V.I.S. Systems are online. How can I assist you today?';

const STATE_LINE: Record<AssistantState, string> = {
  idle: '● Standing by',
  listening: '● Listening for wake word...',
  thinking: '● Processing request...',
  speaking: '● Responding...',
  offline: '● Offline — backend unreachable',
  error: '● System error',
};

let idCounter = 0;
const nextId = () => `m${Date.now()}_${idCounter++}`;

export default function App() {
  const now = useClock();

  const system = usePolling(getSystem, 5000);
  const status = usePolling(getStatus, 5000);
  const weather = usePolling(getWeather, 60000);

  // Backend considered online if either poll is returning data (not offline).
  const backendOnline = !system.offline && !status.offline && system.data !== null;

  const [messages, setMessages] = useState<Message[]>([
    { id: nextId(), role: 'jarvis', text: GREETING, timestamp: new Date().toISOString() },
  ]);
  // Local override for the assistant state during a chat turn; otherwise mirror backend.
  const [localState, setLocalState] = useState<AssistantState | null>(null);
  const [speakReplies, setSpeakReplies] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const assistantState: AssistantState = useMemo(() => {
    if (!backendOnline) return 'offline';
    if (localState) return localState;
    return status.data?.assistantState ?? 'idle';
  }, [backendOnline, localState, status.data]);

  const speak = useCallback(
    (text: string) => {
      if (!speakReplies || !('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    },
    [speakReplies],
  );

  const handleSend = useCallback(
    async (text: string) => {
      const userMsg: Message = {
        id: nextId(),
        role: 'user',
        text,
        timestamp: new Date().toISOString(),
      };
      setMessages((m) => [...m, userMsg]);
      setLocalState('thinking');
      try {
        const res = await sendChat(text);
        const reply: Message = {
          id: nextId(),
          role: 'jarvis',
          text: res.reply,
          timestamp: res.timestamp ?? new Date().toISOString(),
        };
        setMessages((m) => [...m, reply]);
        setLocalState('speaking');
        speak(res.reply);
        setTimeout(() => setLocalState(null), 1200);
      } catch (err) {
        const msg =
          err instanceof ApiError && err.offline
            ? 'I cannot reach my backend systems right now. Please ensure the JARVIS server is running.'
            : err instanceof Error
              ? `Something went wrong: ${err.message}`
              : 'An unknown error occurred.';
        setMessages((m) => [
          ...m,
          {
            id: nextId(),
            role: 'jarvis',
            text: msg,
            timestamp: new Date().toISOString(),
            error: true,
          },
        ]);
        setLocalState('error');
        setTimeout(() => setLocalState(null), 1500);
      }
    },
    [speak],
  );

  const { supported: micSupported, micState, toggle: toggleMic } = useSpeech(
    (text) => {
      handleSend(text);
    },
  );

  const focusInput = () => inputRef.current?.focus();

  const handleClear = () => {
    if (!window.confirm('Clear the entire conversation?')) return;
    setMessages([
      {
        id: nextId(),
        role: 'jarvis',
        text: GREETING,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleExport = () => {
    const payload = messages.map((m) => ({
      timestamp: m.timestamp,
      role: m.role,
      message: m.text,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jarvis-conversation-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cameraRef = useRef<HTMLDivElement>(null);
  const scrollToCamera = () =>
    cameraRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Reflect assistant state in the document title (subtle presence cue).
  useEffect(() => {
    document.title = `J.A.R.V.I.S · ${assistantState}`;
  }, [assistantState]);

  return (
    <div className={styles.app}>
      <Header
        now={now}
        backendOnline={backendOnline}
        weather={weather.data}
        onSettings={() => setSpeakReplies((v) => !v)}
      />

      <aside className={`${styles.col} ${styles.left}`}>
        <SystemStats
          data={system.data}
          offline={system.offline}
          onRefresh={() => window.location.reload()}
          refreshing={system.loading}
        />
        <WeatherWidget data={weather.data} offline={weather.offline} />
        <div ref={cameraRef}>
          <CameraWidget />
        </div>
        <SystemUptime
          status={status.data}
          system={system.data}
          offline={status.offline}
        />
      </aside>

      <main className={styles.center}>
        <JarvisCore state={assistantState} size={300} />
        <div className={styles.coreLabel}>J.A.R.V.I.S</div>
        <div className={styles.coreStatus} data-state={assistantState}>
          {STATE_LINE[assistantState]}
        </div>
        <JarvisControls
          micSupported={micSupported}
          micState={micState}
          onMic={toggleMic}
          onCamera={scrollToCamera}
          onKeyboard={focusInput}
        />
        <button
          className={styles.voiceToggle}
          onClick={() => setSpeakReplies((v) => !v)}
          title="Toggle spoken replies"
        >
          {speakReplies ? <Volume2 size={13} /> : <VolumeX size={13} />}
          Voice {speakReplies ? 'On' : 'Off'}
        </button>
      </main>

      <aside className={`${styles.col} ${styles.right}`}>
        <ConversationPanel
          messages={messages}
          onSend={handleSend}
          onClear={handleClear}
          onExport={handleExport}
          inputRef={inputRef}
          disabled={assistantState === 'thinking'}
        />
      </aside>
    </div>
  );
}
