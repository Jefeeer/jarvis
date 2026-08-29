import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal typings for the Web Speech API (not in lib.dom for all TS configs).
interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type MicState = 'inactive' | 'listening' | 'processing';

interface UseSpeech {
  supported: boolean;
  micState: MicState;
  toggle: () => void;
}

/**
 * Wraps SpeechRecognition. Calls `onResult` with the final transcript.
 * Degrades gracefully: `supported=false` when the API is missing.
 */
export function useSpeech(onResult: (text: string) => void): UseSpeech {
  const [supported] = useState(() => getRecognitionCtor() !== null);
  const [micState, setMicState] = useState<MicState>('inactive');
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    return () => recRef.current?.abort();
  }, []);

  const toggle = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;

    if (recRef.current) {
      recRef.current.stop();
      recRef.current = null;
      setMicState('inactive');
      return;
    }

    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) onResultRef.current(transcript.trim());
    };
    rec.onerror = () => {
      recRef.current = null;
      setMicState('inactive');
    };
    rec.onend = () => {
      recRef.current = null;
      setMicState('inactive');
    };

    recRef.current = rec;
    setMicState('listening');
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setMicState('inactive');
    }
  }, []);

  return { supported, micState, toggle };
}
