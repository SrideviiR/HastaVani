import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import {AppView} from '../types/communication';
import {matchSpokenInput} from '../utils/intentMatcher';
import {
  createSpeechRecognizer,
  getSpeechCapabilities,
  speakText,
  SpeechRecognitionInstanceLike,
  stopSpeaking,
} from '../utils/speechService';

interface LandingPageProps {
  language: string;
  speechRate: number;
  sessionEndedNotice: string | null;
  onDismissNotice: () => void;
  onStartWorkspace: (focusMode?: 'gesture' | 'voice') => void;
  onNavigate: (view: AppView) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  speechRate,
  sessionEndedNotice,
  onDismissNotice,
  onStartWorkspace,
  onNavigate,
}) => {
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string>('');
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
  const [manualCommand, setManualCommand] = useState<string>('');
  const [showManualFallback, setShowManualFallback] = useState(false);

  const recognizerRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const isSpeakingRef = useRef(false);

  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const handleRecognizedPhrase = (phrase: string) => {
    setVoiceTranscript(phrase);
    const trimmed = phrase.toLowerCase();
    const match = matchSpokenInput(phrase, 0.95);

    if (match.commandId === 'start_conversation') {
      setVoiceStatus('Starting conversation workspace.');
      recognizerRef.current?.stop();
      setVoiceActive(false);
      onStartWorkspace();
      return;
    }

    if (trimmed.includes('quick communication') || trimmed.includes('quick cards')) {
      recognizerRef.current?.stop();
      setVoiceActive(false);
      onNavigate('quick');
      return;
    }

    if (trimmed.includes('learn') || trimmed.includes('signs') || trimmed.includes('gestures')) {
      recognizerRef.current?.stop();
      setVoiceActive(false);
      onNavigate('signs');
      return;
    }

    if (trimmed.includes('accessibility') || trimmed.includes('settings')) {
      recognizerRef.current?.stop();
      setVoiceActive(false);
      onNavigate('settings');
      return;
    }

    if (trimmed.includes('gesture')) {
      recognizerRef.current?.stop();
      setVoiceActive(false);
      onStartWorkspace('gesture');
      return;
    }

    if (trimmed.includes('voice')) {
      recognizerRef.current?.stop();
      setVoiceActive(false);
      onStartWorkspace('voice');
      return;
    }

    setVoiceStatus(
      `Heard "${phrase}". Say "Start a conversation", "Quick communication", "Learn supported signs", or choose an option below.`
    );
  };

  const activateVoiceNavigation = () => {
    if (voiceActive) {
      recognizerRef.current?.stop();
      stopSpeaking();
      setVoiceActive(false);
      setVoiceStatus('Voice navigation paused.');
      return;
    }

    const caps = getSpeechCapabilities();
    setVoiceActive(true);
    setVoiceTranscript('');
    setVoiceStatus('Speaking welcome prompt…');

    const startListening = () => {
      if (!caps.recognitionSupported) {
        setVoiceActive(false);
        setShowManualFallback(true);
        setVoiceStatus(
          'Browser speech recognition is unavailable here. Use the voice-command text box or tap any button below.'
        );
        return;
      }

      const recognizer = createSpeechRecognizer(language, {
        onListeningChange: (listening) => {
          if (!listening && !isSpeakingRef.current) {
            setVoiceActive(false);
          }
        },
        onInterim: (text) => {
          setVoiceTranscript(text);
        },
        onFinal: (text) => {
          handleRecognizedPhrase(text);
        },
        onError: (code, friendlyMessage) => {
          if (code === 'not-allowed' || code === 'audio-capture' || code === 'service-not-allowed') {
            setShowManualFallback(true);
            setVoiceActive(false);
          }
          setVoiceStatus(friendlyMessage);
        },
      });

      if (!recognizer) {
        setVoiceActive(false);
        setShowManualFallback(true);
        setVoiceStatus('Speech recognition could not initialize. Use the text command input below.');
        return;
      }

      recognizerRef.current = recognizer;
      try {
        recognizer.start();
        setVoiceStatus('Listening… Say "Start a conversation" to open the workspace.');
      } catch {
        setVoiceActive(false);
        setShowManualFallback(true);
        setVoiceStatus('Unable to access microphone. Use manual command input or tap an option.');
      }
    };

    isSpeakingRef.current = true;
    speakText('Welcome to HastaVani. How would you like to communicate?', {
      lang: language,
      rate: speechRate,
      onEnd: () => {
        isSpeakingRef.current = false;
        startListening();
      },
      onError: () => {
        isSpeakingRef.current = false;
        startListening();
      },
    });
  };

  const handleManualCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCommand.trim()) return;
    handleRecognizedPhrase(manualCommand.trim());
    setManualCommand('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-10">
      {sessionEndedNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--color-mint)] border border-[var(--color-mint-border)] text-[var(--color-navy)]"
        >
          <p className="font-medium">{sessionEndedNotice}</p>
          <button
            type="button"
            onClick={onDismissNotice}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white border border-[var(--color-hairline)] text-sm font-semibold hover:bg-[var(--color-ivory)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[var(--color-hairline)] rounded-3xl p-6 sm:p-10 shadow-sm">
          <div className="space-y-4">
            <p className="text-sm font-semibold text-[var(--color-teal)] tracking-tight">
              Everyday Access for All · Bidirectional Communication Companion
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--color-navy)] text-balance">
              HastaVani
            </h1>
            <p className="text-xl sm:text-2xl font-semibold text-[var(--color-teal)] text-balance">
              Because Every Voice Deserves to Be Heard.
            </p>
            <p className="text-base sm:text-lg text-[var(--color-navy-muted)] max-w-2xl leading-relaxed">
              Turning gestures into words, words into conversations, and conversations into
              independence. Connect non-speaking and speaking individuals face-to-face using real
              camera gesture recognition, spoken question cards, and clear audible speech.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--color-hairline)] flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartWorkspace()}
              className="min-h-[52px] px-7 py-3.5 rounded-2xl bg-[var(--color-teal)] text-white font-semibold text-base hover:bg-[var(--color-teal-dark)] transition-colors inline-flex items-center gap-2.5 cursor-pointer"
            >
              <span>Start Conversation</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={activateVoiceNavigation}
              aria-pressed={voiceActive}
              className={`min-h-[52px] px-6 py-3.5 rounded-2xl border font-semibold text-base transition-colors inline-flex items-center gap-2.5 cursor-pointer ${
                voiceActive
                  ? 'bg-[var(--color-navy)] text-white border-[var(--color-navy)]'
                  : 'bg-[var(--color-mint)] text-[var(--color-navy)] border-[var(--color-mint-border)] hover:bg-[#CBE7DE]'
              }`}
            >
              {voiceActive ? (
                <MicOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5" aria-hidden="true" />
              )}
              <span>{voiceActive ? 'Stop Voice Navigation' : 'Voice Navigation'}</span>
            </button>
          </div>

          {(voiceStatus || voiceTranscript || showManualFallback) && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] space-y-3"
            >
              <div className="flex items-start gap-3">
                <Volume2 className="w-5 h-5 text-[var(--color-teal)] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-sm">
                  {voiceStatus && <p className="font-semibold text-[var(--color-navy)]">{voiceStatus}</p>}
                  {voiceTranscript && (
                    <p className="text-[var(--color-navy-muted)]">
                      Recognized speech: <span className="font-medium text-[var(--color-navy)]">“{voiceTranscript}”</span>
                    </p>
                  )}
                </div>
              </div>

              {showManualFallback && (
                <form onSubmit={handleManualCommandSubmit} className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="landing-voice-fallback" className="sr-only">
                    Type a voice navigation command
                  </label>
                  <input
                    id="landing-voice-fallback"
                    type="text"
                    value={manualCommand}
                    onChange={(e) => setManualCommand(e.target.value)}
                    placeholder='Type command (e.g., "Start a conversation")'
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white border border-[var(--color-hairline)] text-sm text-[var(--color-navy)]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--color-navy)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Run Command</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right Side: How the Two-Way Companion Works */}
        <aside className="lg:col-span-5 bg-[var(--color-navy)] text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-5">
            <h2 className="text-2xl font-bold tracking-wide">How HastaVani Connects Two Voices</h2>
            <ol className="space-y-4 text-sm sm:text-base text-slate-200">
              <li className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[var(--color-teal)] text-white font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <p className="font-semibold text-white">Hands Become Spoken Words</p>
                  <p className="text-slate-300 text-sm mt-0.5">
                    Real-time MediaPipe hand landmarks detect supported gestures and ask for your confirmation before speaking aloud.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[var(--color-teal)] text-white font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <p className="font-semibold text-white">Speech Becomes Clear Text &amp; Visual Cues</p>
                  <p className="text-slate-300 text-sm mt-0.5">
                    Everyday spoken sentences and clinical questions display in full large text with visual concept cues and illustrated reply cards.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[var(--color-teal)] text-white font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <p className="font-semibold text-white">Private by Default</p>
                  <p className="text-slate-300 text-sm mt-0.5">
                    No accounts, no cloud API keys, and no saved recordings. Ending a session clears temporary conversation history.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between gap-4 text-xs text-slate-300">
            <span>Not every voice begins with sound. Some begin with hands.</span>
            <button
              type="button"
              onClick={() => setShowManualFallback((prev) => !prev)}
              className="underline text-white hover:text-[var(--color-mint)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showManualFallback ? 'Hide Command Input' : 'Type Command'}
            </button>
          </div>
        </aside>
      </section>

      {/* 6 Functional Entry Points */}
      <section aria-labelledby="modes-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="modes-heading" className="text-2xl font-bold text-[var(--color-navy)]">
            Choose How to Communicate
          </h2>
          <p className="text-sm text-[var(--color-navy-muted)]">
            Large, touch-ready modes · Works without API keys
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onStartWorkspace()}
            className="text-left p-6 rounded-2xl bg-[var(--color-teal)] text-white border border-[var(--color-teal)] hover:bg-[var(--color-teal-dark)] transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <MessageSquare className="w-7 h-7" aria-hidden="true" />
              <ArrowRight className="w-5 h-5 opacity-80" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Start Conversation</h3>
              <p className="text-sm text-white/85 mt-1">
                Open the unified workspace with live camera, voice listener, and reply cards.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartWorkspace('gesture')}
            className="text-left p-6 rounded-2xl bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/35 transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[var(--color-teal)]">
              <Camera className="w-7 h-7" aria-hidden="true" />
              <ArrowRight className="w-5 h-5 opacity-70" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Gesture to Voice</h3>
              <p className="text-sm text-[var(--color-navy-muted)] mt-1">
                Use your camera to turn supported hand gestures into confirmed spoken words.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartWorkspace('voice')}
            className="text-left p-6 rounded-2xl bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/35 transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[var(--color-teal)]">
              <Mic className="w-7 h-7" aria-hidden="true" />
              <ArrowRight className="w-5 h-5 opacity-70" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Voice to Visual</h3>
              <p className="text-sm text-[var(--color-navy-muted)] mt-1">
                Convert everyday speech and questions into large readable text, visual cues, and quick replies.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('quick')}
            className="text-left p-6 rounded-2xl bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/35 transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[var(--color-teal)]">
              <LayoutGrid className="w-7 h-7" aria-hidden="true" />
              <ArrowRight className="w-5 h-5 opacity-70" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Quick Communication</h3>
              <p className="text-sm text-[var(--color-navy-muted)] mt-1">
                Tap illustrated cards for pain, water, food, restroom, and urgent assistance.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('signs')}
            className="text-left p-6 rounded-2xl bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/35 transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[var(--color-teal)]">
              <BookOpen className="w-7 h-7" aria-hidden="true" />
              <ArrowRight className="w-5 h-5 opacity-70" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Learn Supported Signs</h3>
              <p className="text-sm text-[var(--color-navy-muted)] mt-1">
                Browse 30 rule-based camera classes (22 ISL-adapted, 8 prototype) and 52 ISL vocabulary guide entries.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-left p-6 rounded-2xl bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/35 transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[var(--color-teal)]">
              <SlidersHorizontal className="w-7 h-7" aria-hidden="true" />
              <ArrowRight className="w-5 h-5 opacity-70" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Accessibility Settings</h3>
              <p className="text-sm text-[var(--color-navy-muted)] mt-1">
                Adjust text size, high contrast, speech speed, and regional language support.
              </p>
            </div>
          </button>
        </div>
      </section>
    </main>
  );
};
