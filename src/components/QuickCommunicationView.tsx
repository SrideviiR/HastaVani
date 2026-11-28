import React, {useState} from 'react';
import {AlertTriangle, Check, RotateCcw, Volume2} from 'lucide-react';
import {
  BODY_PART_OPTIONS,
  EMERGENCY_MESSAGE,
  QUICK_COMMUNICATION_CARDS,
} from '../data/quickCards';
import {BodyPartId, QuickCardItem} from '../types/communication';
import {speakText} from '../utils/speechService';
import {BodyMapSelector, QuickCardBadge} from './Illustrations';

interface QuickCommunicationViewProps {
  language: string;
  speechRate: number;
  onRecordMessage?: (text: string, sourceLabel: string) => void;
}

export const QuickCommunicationView: React.FC<QuickCommunicationViewProps> = ({
  language,
  speechRate,
  onRecordMessage,
}) => {
  const [selectedCard, setSelectedCard] = useState<QuickCardItem | null>(null);
  const [selectedBodyPart, setSelectedBodyPart] = useState<BodyPartId | undefined>(undefined);
  const [lastSpoken, setLastSpoken] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [emergencyConfirmOpen, setEmergencyConfirmOpen] = useState<boolean>(false);

  const resolvedMessage = (() => {
    if (!selectedCard) return '';
    if (selectedCard.needsBodyPart && selectedBodyPart) {
      const part = BODY_PART_OPTIONS.find((p) => p.id === selectedBodyPart);
      return part ? part.spokenMessage : selectedCard.spokenMessage;
    }
    return selectedCard.spokenMessage;
  })();

  const handleSpeakConfirmed = (text: string, label: string) => {
    setIsSpeaking(true);
    setLastSpoken(text);
    onRecordMessage?.(text, label);
    speakText(text, {
      lang: language,
      rate: speechRate,
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--color-hairline)] pb-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[var(--color-teal)]">
            Picture-Based Offline Communication
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--color-navy)]">
            Quick Communication Cards
          </h1>
          <p className="text-base text-[var(--color-navy-muted)] max-w-2xl">
            Tap any illustrated card, review the message, and confirm to speak it aloud. Works
            without a camera, microphone, or internet connection.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEmergencyConfirmOpen(true)}
          className="min-h-[56px] px-6 py-3.5 rounded-2xl bg-[#B42318] text-white font-bold text-base hover:bg-[#911C13] transition-colors inline-flex items-center justify-center gap-3 shrink-0 cursor-pointer"
        >
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          <span>Emergency Assistance</span>
        </button>
      </div>

      {/* Emergency Confirmation Banner */}
      {emergencyConfirmOpen && (
        <section
          aria-live="assertive"
          className="p-6 rounded-3xl bg-red-50 border-2 border-[#B42318] space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#B42318] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-[#7A1B12]">
                Confirm Urgent Spoken Alert
              </h2>
              <p className="text-base font-medium text-[#7A1B12]">
                Message to speak: “{EMERGENCY_MESSAGE}”
              </p>
              <p className="text-sm text-[#7A1B12]/90">
                Note: This speaks aloud through your device speaker to alert people nearby. It does
                not place a phone call or contact emergency services.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                handleSpeakConfirmed(EMERGENCY_MESSAGE, 'Emergency Card');
                setEmergencyConfirmOpen(false);
              }}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#B42318] text-white font-bold hover:bg-[#911C13] inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              <span>Confirm & Speak Emergency Alert</span>
            </button>
            <button
              type="button"
              onClick={() => setEmergencyConfirmOpen(false)}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-white border border-[#B42318]/40 text-[#7A1B12] font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Confirmation Bar for Selected Card */}
      {selectedCard && (
        <section
          aria-live="polite"
          className="p-6 rounded-3xl bg-white border-2 border-[var(--color-teal)] shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--color-teal)]">
                Awaiting Confirmation · Selected Card: {selectedCard.label}
              </p>
              <p className="text-2xl font-bold text-[var(--color-navy)]">“{resolvedMessage}”</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  handleSpeakConfirmed(resolvedMessage, `Quick Card (${selectedCard.label})`);
                  setSelectedCard(null);
                  setSelectedBodyPart(undefined);
                }}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[var(--color-teal)] text-white font-semibold hover:bg-[var(--color-teal-dark)] inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-5 h-5" aria-hidden="true" />
                <span>Confirm & Speak</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCard(null);
                  setSelectedBodyPart(undefined);
                }}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-[var(--color-navy)] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          </div>

          {selectedCard.needsBodyPart && (
            <div className="pt-4 border-t border-[var(--color-hairline)] space-y-3">
              <h3 className="text-base font-bold text-[var(--color-navy)]">
                Optional: Where does it hurt?
              </h3>
              <BodyMapSelector
                selectedPart={selectedBodyPart}
                onSelect={(part) => setSelectedBodyPart(part)}
              />
            </div>
          )}
        </section>
      )}

      {/* Last Spoken Audio Feedback */}
      {lastSpoken && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--color-mint)] border border-[var(--color-mint-border)]"
        >
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-[var(--color-teal)] shrink-0" aria-hidden="true" />
            <p className="font-semibold text-[var(--color-navy)]">
              {isSpeaking ? 'Speaking: ' : 'Last spoken: '}“{lastSpoken}”
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSpeakConfirmed(lastSpoken, 'Replay')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[var(--color-hairline)] font-semibold text-sm text-[var(--color-navy)] inline-flex items-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
      )}

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_COMMUNICATION_CARDS.map((card) => {
          const isSelected = selectedCard?.id === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setSelectedCard(card);
                setSelectedBodyPart(undefined);
              }}
              aria-pressed={isSelected}
              className={`text-left p-5 rounded-2xl border transition-colors min-h-[140px] flex flex-col justify-between gap-4 cursor-pointer ${
                isSelected
                  ? 'bg-[var(--color-mint)] border-[var(--color-teal)]'
                  : 'bg-white border-[var(--color-hairline)] hover:border-[var(--color-teal)]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <QuickCardBadge iconKey={card.iconKey} />
                <div>
                  <h2 className="text-xl font-bold text-[var(--color-navy)]">{card.label}</h2>
                  <p className="text-xs font-medium text-[var(--color-navy-muted)] capitalize">
                    {card.category}
                  </p>
                </div>
              </div>
              <p className="text-sm text-[var(--color-navy-muted)]">{card.description}</p>
            </button>
          );
        })}
      </div>
    </main>
  );
};
