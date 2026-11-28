import React, {useState} from 'react';
import {Info, Volume2} from 'lucide-react';
import {GESTURE_LIBRARY} from '../data/gestures';
import {speakText} from '../utils/speechService';
import {GesturePoseIllustration} from './Illustrations';

interface SignLibraryViewProps {
  language: string;
  speechRate: number;
  onStartWorkspace: () => void;
}

export const SignLibraryView: React.FC<SignLibraryViewProps> = ({
  language,
  speechRate,
  onStartWorkspace,
}) => {
  const [filter, setFilter] = useState<'all' | 'prototype' | 'isl_reference_adapted'>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);

  const filteredGestures = GESTURE_LIBRARY.filter((g) =>
    filter === 'all' ? true : g.validationStatus === filter
  );

  const previewPhrase = (id: string, text: string) => {
    setPlayingId(id);
    speakText(text, {
      lang: language,
      rate: speechRate,
      onEnd: () => setPlayingId(null),
      onError: () => setPlayingId(null),
    });
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--color-hairline)] pb-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[var(--color-teal)]">
            Supported Gesture Library · 10 Reliable Single-Hand Poses
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--color-navy)]">
            Learn Supported Signs
          </h1>
          <p className="text-base text-[var(--color-navy-muted)] max-w-3xl">
            Practice each hand shape before starting a conversation. Every gesture is clearly
            labeled to distinguish prototype single-hand poses from gestures adapted from Indian
            Sign Language references.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartWorkspace}
          className="min-h-[48px] px-6 py-3 rounded-2xl bg-[var(--color-teal)] text-white font-semibold hover:bg-[var(--color-teal-dark)] transition-colors shrink-0 cursor-pointer"
        >
          Try in Live Camera Workspace
        </button>
      </div>

      {/* Transparency Note on Prototype vs ISL */}
      <div className="p-5 rounded-2xl bg-[var(--color-mint)]/60 border border-[var(--color-mint-border)] flex items-start gap-3.5">
        <Info className="w-6 h-6 text-[var(--color-teal)] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-sm text-[var(--color-navy)]">
          <p className="font-bold">Transparency About Sign Validation</p>
          <p className="text-[var(--color-navy-muted)] leading-relaxed">
            Full Indian Sign Language (ISL) uses two-handed combinations, facial expressions, and
            fluid motion near the body. Because this browser prototype uses a single-hand geometric
            landmark classifier, arbitrary static poses are never falsely labeled as official ISL.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[var(--color-ivory-deep)] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            filter === 'all'
              ? 'bg-white text-[var(--color-navy)] shadow-sm'
              : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
          }`}
        >
          All Gestures ({GESTURE_LIBRARY.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('isl_reference_adapted')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            filter === 'isl_reference_adapted'
              ? 'bg-white text-[var(--color-navy)] shadow-sm'
              : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
          }`}
        >
          ISL-Reference Adapted
        </button>
        <button
          type="button"
          onClick={() => setFilter('prototype')}
          className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            filter === 'prototype'
              ? 'bg-white text-[var(--color-navy)] shadow-sm'
              : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
          }`}
        >
          Prototype Gestures
        </button>
      </div>

      {/* Gesture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredGestures.map((gesture) => (
          <article
            key={gesture.id}
            className="p-6 rounded-2xl bg-white border border-[var(--color-hairline)] flex flex-col justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <GesturePoseIllustration gestureId={gesture.id} className="w-24 h-24 shrink-0" />
              <div className="space-y-1.5 flex-1">
                <p className="text-xs font-semibold text-[var(--color-teal)]">
                  {gesture.validationStatus === 'isl_reference_adapted'
                    ? 'ISL-Reference Adapted'
                    : 'Prototype Gesture'}{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <span className="capitalize">{gesture.category}</span>
                </p>
                <h2 className="text-2xl font-bold text-[var(--color-navy)]">{gesture.label}</h2>
                <p className="text-sm font-medium text-[var(--color-navy)]">
                  Spoken phrase: “{gesture.spokenMessage}”
                </p>
                <p className="text-sm text-[var(--color-navy-muted)]">{gesture.handPoseSummary}</p>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--color-hairline)]">
              <h3 className="text-sm font-bold text-[var(--color-navy)]">How to perform</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-[var(--color-navy-muted)]">
                {gesture.instructionSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <p className="text-xs text-[var(--color-navy-muted)] pt-2">
                {gesture.validationNote}
              </p>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => previewPhrase(gesture.id, gesture.spokenMessage)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--color-mint)] text-[var(--color-navy)] border border-[var(--color-mint-border)] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#CBE7DE] cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>{playingId === gesture.id ? 'Speaking…' : 'Hear Spoken Phrase'}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
};
