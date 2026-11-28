import React, {useMemo, useState} from 'react';
import {ExternalLink, Info, Search, Volume2} from 'lucide-react';
import {
  DICTIONARY_ONLY_COUNT,
  ISL_ADAPTED_COUNT,
  ISL_CATEGORIES,
  ISL_VOCABULARY_LIBRARY,
  LIVE_RECOGNIZED_COUNT,
  PROTOTYPE_POSE_COUNT,
} from '../data/islDictionary';
import {IslCategory} from '../types/communication';
import {speakText} from '../utils/speechService';
import {ExpandedSignDiagram} from './Illustrations';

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
  const [statusFilter, setStatusFilter] = useState<'all' | 'supported_live' | 'dictionary_only'>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<'All' | IslCategory>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [playingId, setPlayingId] = useState<string | null>(null);

  const dictionaryOnlyCount = DICTIONARY_ONLY_COUNT;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ISL_VOCABULARY_LIBRARY.filter((entry) => {
      if (statusFilter !== 'all' && entry.recognitionStatus !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const haystack =
          `${entry.name} ${entry.meaning} ${entry.spokenPhrase} ${entry.category} ${entry.modality}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery, statusFilter]);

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
            Supported ISL Vocabulary Library · {LIVE_RECOGNIZED_COUNT} Rule-Based Camera Classes ({ISL_ADAPTED_COUNT} ISL-Adapted + {PROTOTYPE_POSE_COUNT} Prototype) · {ISL_VOCABULARY_LIBRARY.length} Total Entries
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--color-navy)]">
            Learn Supported Signs
          </h1>
          <p className="text-base text-[var(--color-navy-muted)] max-w-3xl">
            Browse everyday Indian Sign Language (ISL) vocabulary across {ISL_CATEGORIES.length}{' '}
            categories. HastaVani clearly distinguishes prototype camera poses, ISL-adapted rules,
            and dictionary-only reference entries from real-world human-signer validated ML models.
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

      {/* Transparency Note on Camera-Recognized vs Dictionary-Only vs Signer Validation */}
      <div className="p-5 rounded-2xl bg-[var(--color-mint)]/60 border border-[var(--color-mint-border)] flex items-start gap-3.5">
        <Info className="w-6 h-6 text-[var(--color-teal)] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-sm text-[var(--color-navy)]">
          <p className="font-bold">Transparency About Camera Rules, Validation &amp; Authentic ISL Sources</p>
          <p className="text-[var(--color-navy-muted)] leading-relaxed">
            <strong>{LIVE_RECOGNIZED_COUNT} rule-based classes</strong> (<strong>{ISL_ADAPTED_COUNT} ISL-reference adapted</strong> +{' '}
            <strong>{PROTOTYPE_POSE_COUNT} prototype poses</strong>) are detected in-browser using
            MediaPipe landmarks and temporal motion rules (automated tests use synthetic landmarks;{' '}
            <strong>0 real-world signer-validated ML signs</strong> ship by default).{' '}
            <strong>{dictionaryOnlyCount} additional entries</strong> remain{' '}
            <em>Dictionary Reference Only</em> until a trained ONNX model is exported via{' '}
            <code>training/train_isl_classifier.py</code> and placed in <code>public/models/</code>.
          </p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <section aria-label="Filter supported signs" className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--color-navy-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="isl-search-input" className="sr-only">
              Search ISL signs by name, meaning, or category
            </label>
            <input
              id="isl-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search signs by name, meaning, phrase, or modality (e.g., Water, Namaste, Two-hand)…"
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white border border-[var(--color-hairline)] text-sm text-[var(--color-navy)]"
            />
          </div>

          <div>
            <label htmlFor="isl-category-select" className="sr-only">
              Filter by category
            </label>
            <select
              id="isl-category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | IslCategory)}
              className="w-full md:w-60 min-h-[46px] px-3.5 rounded-xl bg-white border border-[var(--color-hairline)] text-sm font-semibold text-[var(--color-navy)] cursor-pointer"
            >
              <option value="All">All Categories ({ISL_CATEGORIES.length})</option>
              {ISL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[var(--color-ivory-deep)] rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-[var(--color-navy)] shadow-sm'
                  : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
              }`}
            >
              All ({ISL_VOCABULARY_LIBRARY.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('supported_live')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                statusFilter === 'supported_live'
                  ? 'bg-white text-[var(--color-navy)] shadow-sm'
                  : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
              }`}
            >
              Camera-Recognized ({LIVE_RECOGNIZED_COUNT})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('dictionary_only')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                statusFilter === 'dictionary_only'
                  ? 'bg-white text-[var(--color-navy)] shadow-sm'
                  : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
              }`}
            >
              Dictionary Reference Only ({dictionaryOnlyCount})
            </button>
          </div>

          <p className="text-sm font-medium text-[var(--color-navy-muted)]">
            Showing {filteredEntries.length} of {ISL_VOCABULARY_LIBRARY.length} entries
          </p>
        </div>
      </section>

      {/* Sign Cards */}
      {filteredEntries.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[var(--color-hairline)] text-center space-y-3">
          <p className="text-lg font-bold text-[var(--color-navy)]">No matching signs found</p>
          <p className="text-sm text-[var(--color-navy-muted)]">
            Try clearing your search term or switching back to All Categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('All');
              setStatusFilter('all');
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--color-mint)] text-[var(--color-navy)] font-semibold text-sm cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredEntries.map((entry) => {
            const isLive = entry.recognitionStatus === 'supported_live';
            return (
              <article
                key={entry.id}
                className="p-6 rounded-2xl bg-white border border-[var(--color-hairline)] flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {entry.classifierSignId ? (
                    <ExpandedSignDiagram
                      signId={entry.classifierSignId}
                      modality={entry.modality}
                      className="w-20 h-20 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] flex flex-col items-center justify-center text-center p-2 shrink-0">
                      <span className="text-[11px] font-bold text-[var(--color-navy)]">
                        {entry.modality}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--color-navy-muted)] mt-0.5">
                        ISL Guide
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                          isLive
                            ? 'bg-[var(--color-mint)] text-[var(--color-teal)] border border-[var(--color-mint-border)]'
                            : 'bg-[var(--color-ivory-deep)] text-[var(--color-navy-muted)] border border-[var(--color-hairline)]'
                        }`}
                      >
                        {!isLive
                          ? 'Dictionary Reference Only'
                          : entry.validationStatus === 'prototype'
                            ? 'Prototype Pose (Live Rule)'
                            : 'ISL-Adapted (Live Rule)'}
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-navy-muted)]">
                        {entry.category} · {entry.modality}
                      </span>
                    </div>

                    <h2 className="text-2xl font-bold text-[var(--color-navy)]">{entry.name}</h2>
                    <p className="text-sm text-[var(--color-navy-muted)]">{entry.meaning}</p>
                    <p className="text-sm font-medium text-[var(--color-navy)]">
                      Spoken phrase: “{entry.spokenPhrase}”
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--color-hairline)]">
                  <h3 className="text-sm font-bold text-[var(--color-navy)]">How to perform</h3>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-[var(--color-navy-muted)]">
                    {entry.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={entry.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-teal)] hover:underline"
                    >
                      <span>Source: {entry.sourceName}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    {entry.videoReferenceUrl && (
                      <a
                        href={entry.videoReferenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-navy-muted)] hover:underline"
                      >
                        <span>Video Dictionary (FDMSE)</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => previewPhrase(entry.id, entry.spokenPhrase)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--color-mint)] text-[var(--color-navy)] border border-[var(--color-mint-border)] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#CBE7DE] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>{playingId === entry.id ? 'Speaking…' : 'Hear Spoken Phrase'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};

