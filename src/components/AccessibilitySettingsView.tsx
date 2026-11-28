import React, {useEffect, useState} from 'react';
import {Check, RotateCcw, Volume2} from 'lucide-react';
import {SUPPORTED_LANGUAGES} from '../data/visualResponses';
import {AccessibilityPreferences, TextSizeScale} from '../types/communication';
import {
  getSpeechCapabilities,
  isLanguageVoiceAvailable,
  speakText,
} from '../utils/speechService';

interface AccessibilitySettingsViewProps {
  preferences: AccessibilityPreferences;
  onUpdatePreferences: (next: AccessibilityPreferences) => void;
  onResetAll: () => void;
}

export const AccessibilitySettingsView: React.FC<AccessibilitySettingsViewProps> = ({
  preferences,
  onUpdatePreferences,
  onResetAll,
}) => {
  const [caps, setCaps] = useState(() => getSpeechCapabilities());
  const [testFeedback, setTestFeedback] = useState<string>('');

  useEffect(() => {
    const refresh = () => setCaps(getSpeechCapabilities());
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = refresh;
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const textScales: {id: TextSizeScale; label: string; sample: string}[] = [
    {id: 'standard', label: 'Standard', sample: '16px base'},
    {id: 'large', label: 'Large', sample: '18px base'},
    {id: 'xlarge', label: 'Extra Large', sample: '20px base'},
  ];

  const handleTestVoice = () => {
    setTestFeedback('Testing browser speech synthesis…');
    speakText('HastaVani voice check. Every voice deserves to be heard.', {
      lang: preferences.language,
      rate: preferences.speechRate,
      onEnd: () => setTestFeedback('Voice test completed.'),
      onError: (err) => setTestFeedback(err),
    });
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-8">
      <div className="space-y-2 border-b border-[var(--color-hairline)] pb-6">
        <p className="text-sm font-semibold text-[var(--color-teal)]">
          Local Preferences Only · Saved on This Device
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--color-navy)]">
          Accessibility Settings
        </h1>
        <p className="text-base text-[var(--color-navy-muted)]">
          Customize text size, contrast, speech speed, and language. No sensitive conversations,
          camera video, or audio recordings are stored.
        </p>
      </div>

      {/* Text Size */}
      <section className="p-6 rounded-2xl bg-white border border-[var(--color-hairline)] space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-navy)]">Text Size</h2>
          <p className="text-sm text-[var(--color-navy-muted)]">
            Increase readability across cards, transcripts, and buttons.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {textScales.map((scale) => {
            const active = preferences.textSize === scale.id;
            return (
              <button
                key={scale.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdatePreferences({...preferences, textSize: scale.id})}
                className={`min-h-[56px] p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-teal)] text-white border-[var(--color-teal)]'
                    : 'bg-[var(--color-ivory)] text-[var(--color-navy)] border-[var(--color-hairline)] hover:bg-[var(--color-mint)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{scale.label}</span>
                  {active && <Check className="w-5 h-5" aria-hidden="true" />}
                </div>
                <span className={`text-xs ${active ? 'text-white/85' : 'text-[var(--color-navy-muted)]'}`}>
                  {scale.sample}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* High Contrast & Camera Mirror */}
      <section className="p-6 rounded-2xl bg-white border border-[var(--color-hairline)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-xl font-bold text-[var(--color-navy)]">High Contrast Mode</h2>
            <p className="text-sm text-[var(--color-navy-muted)]">
              Pure white canvas, maximum black text, and stronger borders for low-vision visibility.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.highContrast}
            onClick={() =>
              onUpdatePreferences({...preferences, highContrast: !preferences.highContrast})
            }
            className={`min-h-[48px] min-w-[120px] px-5 py-2.5 rounded-xl font-bold border transition-colors cursor-pointer ${
              preferences.highContrast
                ? 'bg-[var(--color-teal)] text-white border-[var(--color-teal)]'
                : 'bg-[var(--color-ivory)] text-[var(--color-navy)] border-[var(--color-hairline)]'
            }`}
          >
            {preferences.highContrast ? 'Enabled' : 'Off'}
          </button>
        </div>

        <div className="pt-5 border-t border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-xl font-bold text-[var(--color-navy)]">Mirror Front Camera</h2>
            <p className="text-sm text-[var(--color-navy-muted)]">
              Flips the self-view camera horizontally like a mirror during gesture signing.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.mirrorCamera}
            onClick={() =>
              onUpdatePreferences({...preferences, mirrorCamera: !preferences.mirrorCamera})
            }
            className={`min-h-[48px] min-w-[120px] px-5 py-2.5 rounded-xl font-bold border transition-colors cursor-pointer ${
              preferences.mirrorCamera
                ? 'bg-[var(--color-teal)] text-white border-[var(--color-teal)]'
                : 'bg-[var(--color-ivory)] text-[var(--color-navy)] border-[var(--color-hairline)]'
            }`}
          >
            {preferences.mirrorCamera ? 'Mirrored' : 'Standard'}
          </button>
        </div>
      </section>

      {/* Speech Speed & Language */}
      <section className="p-6 rounded-2xl bg-white border border-[var(--color-hairline)] space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[var(--color-navy)]">Speech Speed</h2>
            <span className="font-mono tabular-nums font-bold text-[var(--color-teal)]">
              {preferences.speechRate.toFixed(2)}x
            </span>
          </div>
          <label htmlFor="speech-rate-slider" className="sr-only">
            Speech synthesis speed
          </label>
          <input
            id="speech-rate-slider"
            type="range"
            min="0.65"
            max="1.3"
            step="0.05"
            value={preferences.speechRate}
            onChange={(e) =>
              onUpdatePreferences({...preferences, speechRate: parseFloat(e.target.value)})
            }
            className="w-full h-3 accent-[var(--color-teal)] cursor-pointer"
          />
          <div className="flex justify-between text-xs text-[var(--color-navy-muted)]">
            <span>Slower (0.65x)</span>
            <span>Balanced (0.95x)</span>
            <span>Faster (1.30x)</span>
          </div>
        </div>

        <div className="pt-5 border-t border-[var(--color-hairline)] space-y-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--color-navy)]">
              Speech & Recognition Language
            </h2>
            <p className="text-sm text-[var(--color-navy-muted)]">
              Availability depends on the voices and speech packs installed in your browser and OS.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const selected = preferences.language === lang.code;
              const voiceAvailable = isLanguageVoiceAvailable(lang.code, caps.availableVoiceLangs);
              return (
                <button
                  key={lang.code}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdatePreferences({...preferences, language: lang.code})}
                  className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--color-mint)] border-[var(--color-teal)]'
                      : 'bg-[var(--color-ivory)] border-[var(--color-hairline)] hover:bg-[var(--color-mint)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--color-navy)]">
                      {lang.label} · {lang.nativeLabel}
                    </span>
                    {selected && <Check className="w-4 h-4 text-[var(--color-teal)]" aria-hidden="true" />}
                  </div>
                  <p className="text-xs text-[var(--color-navy-muted)] mt-1">
                    {voiceAvailable
                      ? lang.regionNote
                      : 'No native voice pack detected in this browser; fallback voice or text cards apply.'}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleTestVoice}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--color-navy)] text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>Test Voice Output</span>
            </button>
            {testFeedback && (
              <span className="text-sm text-[var(--color-navy-muted)]">{testFeedback}</span>
            )}
          </div>
        </div>
      </section>

      {/* Browser Capability Summary & Reset */}
      <section className="p-6 rounded-2xl bg-[var(--color-ivory-deep)] border border-[var(--color-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 text-sm">
          <p className="font-bold text-[var(--color-navy)]">Browser Speech Support Status</p>
          <p className="text-[var(--color-navy-muted)]">
            Speech Synthesis: {caps.synthesisSupported ? 'Supported' : 'Unavailable'} · Voice
            Recognition: {caps.recognitionSupported ? 'Supported' : 'Fallback Text Mode'}
          </p>
        </div>

        <button
          type="button"
          onClick={onResetAll}
          className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white border border-[var(--color-hairline)] text-[var(--color-navy)] font-semibold text-sm inline-flex items-center gap-2 hover:bg-red-50 hover:border-red-300 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset All Preferences & Session</span>
        </button>
      </section>
    </main>
  );
};
