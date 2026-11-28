export interface SpeechCapabilities {
  synthesisSupported: boolean;
  recognitionSupported: boolean;
  availableVoiceLangs: string[];
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function getSpeechCapabilities(): SpeechCapabilities {
  if (typeof window === 'undefined') {
    return {
      synthesisSupported: false,
      recognitionSupported: false,
      availableVoiceLangs: [],
    };
  }
  const synthesisSupported = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  const recognitionSupported = getSpeechRecognitionCtor() !== null;
  const voices = synthesisSupported ? window.speechSynthesis.getVoices() : [];
  const availableVoiceLangs = Array.from(new Set(voices.map((v) => v.lang)));

  return {
    synthesisSupported,
    recognitionSupported,
    availableVoiceLangs,
  };
}

export function isLanguageVoiceAvailable(langCode: string, availableVoiceLangs: string[]): boolean {
  if (availableVoiceLangs.length === 0) return true; // Voices may load asynchronously
  const base = langCode.split('-')[0].toLowerCase();
  return availableVoiceLangs.some(
    (v) => v.toLowerCase() === langCode.toLowerCase() || v.toLowerCase().startsWith(`${base}-`)
  );
}

export function speakText(
  text: string,
  options: {
    lang?: string;
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (reason: string) => void;
  } = {}
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.('Speech synthesis is not supported in this browser.');
    options.onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = options.lang || 'en-IN';
    utterance.lang = targetLang;
    utterance.rate = options.rate ?? 0.95;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const exactVoice = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
    const baseVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase())
    );
    if (exactVoice) {
      utterance.voice = exactVoice;
    } else if (baseVoice) {
      utterance.voice = baseVoice;
    }

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        options.onEnd?.();
      }
    };

    utterance.onstart = () => {
      options.onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = () => {
      options.onError?.('Unable to play synthesized audio.');
      finish();
    };

    options.onStart?.();
    window.speechSynthesis.speak(utterance);

    // Safety guard for headless environments where onend may not fire
    const estimatedMs = Math.max(1600, text.length * 95);
    window.setTimeout(finish, estimatedMs);
    return true;
  } catch {
    options.onError?.('Speech synthesis failed.');
    options.onEnd?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function createSpeechRecognizer(
  lang: string,
  callbacks: {
    onListeningChange: (listening: boolean) => void;
    onInterim: (transcript: string) => void;
    onFinal: (transcript: string, confidence: number) => void;
    onError: (errorCode: string, friendlyMessage: string) => void;
  }
): SpeechRecognitionInstanceLike | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    callbacks.onListeningChange(true);
  };

  recognition.onend = () => {
    callbacks.onListeningChange(false);
  };

  recognition.onerror = (event) => {
    const code = event.error || 'unknown';
    let message = 'Voice recognition encountered an issue. You can type a spoken phrase below.';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      message = 'Microphone permission was denied. Please allow microphone access or use manual text input.';
    } else if (code === 'no-speech') {
      message = 'No clear speech detected. Please speak closer to the microphone.';
    } else if (code === 'audio-capture') {
      message = 'No microphone was found on this device. Manual text input remains available.';
    } else if (code === 'network') {
      message = 'Browser speech recognition requires internet in this browser. Offline cards and manual input remain ready.';
    } else if (code === 'language-not-supported') {
      message = `Speech recognition for ${lang} is not supported by this browser. Try English or manual text input.`;
    }
    callbacks.onError(code, message);
  };

  recognition.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const alt = result[0];
      if (!alt) continue;
      if (result.isFinal) {
        callbacks.onFinal(alt.transcript, typeof alt.confidence === 'number' && alt.confidence > 0 ? alt.confidence : 0.9);
      } else {
        callbacks.onInterim(alt.transcript);
      }
    }
  };

  return recognition;
}
