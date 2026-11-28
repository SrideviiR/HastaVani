import React, {useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  ExternalLink,
  Film,
  Info,
  Loader2,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {AVAILABLE_ISL_VIDEO_SIGNS} from '../data/islVideoRegistry';
import {IslTranslationResult} from '../types/communication';

interface IslTranslationPanelProps {
  translation: IslTranslationResult | null;
  triggerKey: number;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25] as const;

export const IslTranslationPanel: React.FC<IslTranslationPanelProps> = ({
  translation,
  triggerKey,
}) => {
  const clips = translation?.playableClips ?? [];
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [sequenceCompleted, setSequenceCompleted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isLoadingClip, setIsLoadingClip] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Reset to first clip and auto-play whenever a new sentence is translated
  useEffect(() => {
    setCurrentIndex(0);
    setSequenceCompleted(false);
    setVideoError(null);
    if (clips.length > 0) {
      setIsPlaying(true);
      setIsLoadingClip(true);
    } else {
      setIsPlaying(false);
      setIsLoadingClip(false);
    }
  }, [triggerKey, clips.length]);

  const activeClip = clips[currentIndex] ?? null;

  // Keep HTML5 <video> element playback rate, source loading, and play/pause synchronized
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !activeClip?.entry.videoUrl) return;

    videoEl.playbackRate = playbackSpeed;

    if (isPlaying) {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      videoEl.pause();
    }
  }, [activeClip?.entry.videoUrl, currentIndex, isPlaying, playbackSpeed, triggerKey]);

  // Apply playbackRate immediately whenever speed changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  const handleTogglePlayPause = () => {
    const videoEl = videoRef.current;
    if (!videoEl || clips.length === 0) return;

    if (sequenceCompleted && currentIndex === clips.length - 1) {
      setCurrentIndex(0);
      setSequenceCompleted(false);
      setIsPlaying(true);
      videoEl.currentTime = 0;
      return;
    }

    if (isPlaying) {
      videoEl.pause();
      setIsPlaying(false);
    } else {
      setSequenceCompleted(false);
      setIsPlaying(true);
      videoEl.play().catch(() => setIsPlaying(false));
    }
  };

  const handleReplaySequence = () => {
    if (clips.length === 0) return;
    setVideoError(null);
    setSequenceCompleted(false);
    setCurrentIndex(0);
    setIsPlaying(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.playbackRate = playbackSpeed;
      videoRef.current.play().catch(() => setIsPlaying(false));
    }
  };

  const handlePrevious = () => {
    if (currentIndex <= 0) return;
    setVideoError(null);
    setSequenceCompleted(false);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
    setIsPlaying(true);
  };

  const handleNext = () => {
    if (currentIndex >= clips.length - 1) return;
    setVideoError(null);
    setSequenceCompleted(false);
    setCurrentIndex((prev) => Math.min(clips.length - 1, prev + 1));
    setIsPlaying(true);
  };

  const handleSelectStep = (idx: number) => {
    setVideoError(null);
    setSequenceCompleted(false);
    setCurrentIndex(idx);
    setIsPlaying(true);
  };

  const handleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined);
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => undefined);
    } else if (videoRef.current?.requestFullscreen) {
      videoRef.current.requestFullscreen().catch(() => undefined);
    }
  };

  const handleVideoEnded = () => {
    if (currentIndex < clips.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
      setSequenceCompleted(true);
    }
  };

  if (!translation) {
    return (
      <section
        aria-label="Indian Sign Language Translation"
        data-testid="isl-translation-panel"
        className="p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] space-y-1.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--color-navy)] inline-flex items-center gap-2">
            <Film className="w-4 h-4 text-[var(--color-teal)]" aria-hidden="true" />
            <span>Indian Sign Language Translation</span>
          </h3>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white border border-[var(--color-hairline)] text-[var(--color-navy-muted)]">
            {AVAILABLE_ISL_VIDEO_SIGNS.length} Verified ISL Clips Ready
          </span>
        </div>
        <p className="text-xs text-[var(--color-navy-muted)]">
          Speak into the microphone or type a sentence below and click{' '}
          <strong>Convert to Sign Language</strong> to play sequential Indian Sign Language video clips
          from ISLRTC &amp; AI4Bharat INCLUDE directly here.
        </p>
      </section>
    );
  }

  const supportBadge =
    translation.supportLevel === 'complete_phrase'
      ? {
          label: 'Verified ISL Phrase Match',
          cls: 'bg-[var(--color-mint)] text-[var(--color-navy)] border-[var(--color-mint-border)]',
        }
      : translation.supportLevel === 'partial_concepts'
        ? {
            label: 'Partial Concept-Level Sign Support',
            cls: 'bg-amber-50 text-amber-950 border-amber-300',
          }
        : {
            label: 'Sign Video Playback Unavailable',
            cls: 'bg-slate-100 text-[var(--color-navy)] border-[var(--color-hairline)]',
          };

  return (
    <section
      aria-label="Indian Sign Language Translation"
      data-testid="isl-translation-panel"
      className="p-4 sm:p-5 rounded-2xl bg-white border border-[var(--color-hairline)] space-y-4"
    >
      {/* Header & Support Level Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[var(--color-navy)] inline-flex items-center gap-2">
          <Film className="w-4 h-4 text-[var(--color-teal)]" aria-hidden="true" />
          <span>Indian Sign Language Translation</span>
        </h3>

        <span
          data-testid="isl-support-level-badge"
          className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${supportBadge.cls}`}
        >
          {supportBadge.label}
        </span>
      </div>

      {/* Playable Video Player */}
      {clips.length > 0 && activeClip?.entry.videoUrl ? (
        <div className="space-y-3">
          {/* Active Sign Label + Sequence Counter */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="isl-current-sign-label"
                className="text-sm sm:text-base font-bold text-[var(--color-navy)]"
              >
                Sign {currentIndex + 1} of {clips.length}: {activeClip.entry.signName}
              </span>
              <span className="text-xs font-semibold text-[var(--color-teal)]">
                Matched “{activeClip.matchedPhrase}”
              </span>
            </div>
            {sequenceCompleted && (
              <span className="text-xs font-semibold text-[var(--color-navy-muted)]">
                Sequence complete — click Replay to watch again
              </span>
            )}
          </div>

          {/* Real HTML5 Video Viewport */}
          <div
            ref={playerContainerRef}
            className="relative w-full aspect-video max-h-[320px] rounded-2xl overflow-hidden bg-[var(--color-navy)] border border-[var(--color-hairline)] flex items-center justify-center"
          >
            <video
              key={`${triggerKey}-${currentIndex}-${activeClip.entry.id}`}
              ref={videoRef}
              data-testid="isl-translation-video"
              src={activeClip.entry.videoUrl}
              playsInline
              muted
              autoPlay
              preload="auto"
              aria-label={`Indian Sign Language video for ${activeClip.entry.signName}`}
              onLoadStart={() => {
                setIsLoadingClip(true);
                setVideoError(null);
              }}
              onWaiting={() => setIsLoadingClip(true)}
              onLoadedData={() => {
                setIsLoadingClip(false);
                setVideoError(null);
              }}
              onCanPlay={() => setIsLoadingClip(false)}
              onPlaying={() => setIsLoadingClip(false)}
              onEnded={handleVideoEnded}
              onError={() => {
                setIsLoadingClip(false);
                setIsPlaying(false);
                setVideoError(
                  `Unable to play video clip for "${activeClip.entry.signName}". Complete spoken text and picture cues remain available.`
                );
              }}
              className="w-full h-full object-contain bg-[var(--color-navy)]"
            />

            {/* Current Sign Caption Overlay */}
            <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-black/75 text-white text-xs sm:text-sm font-bold pointer-events-none">
              {activeClip.entry.signName}
            </div>

            {isLoadingClip && !videoError && (
              <div
                aria-live="polite"
                className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-2 text-white pointer-events-none"
              >
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                <span className="text-xs font-semibold">Loading ISL video…</span>
              </div>
            )}

            {videoError && (
              <div
                role="alert"
                className="absolute inset-0 bg-[var(--color-navy)]/95 p-4 flex flex-col items-center justify-center text-center text-white gap-2"
              >
                <AlertCircle className="w-6 h-6 text-amber-300" aria-hidden="true" />
                <p className="text-sm font-semibold max-w-md">{videoError}</p>
              </div>
            )}
          </div>

          {/* Playback Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--color-teal)] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--color-teal-dark)] cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplaySequence}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-xs sm:text-sm font-semibold text-[var(--color-navy)] inline-flex items-center gap-1.5 hover:bg-[var(--color-mint)]/45 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={handlePrevious}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[var(--color-hairline)] text-xs sm:text-sm font-semibold text-[var(--color-navy)] inline-flex items-center gap-1 hover:bg-[var(--color-ivory)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                disabled={currentIndex >= clips.length - 1}
                onClick={handleNext}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[var(--color-hairline)] text-xs sm:text-sm font-semibold text-[var(--color-navy)] inline-flex items-center gap-1 hover:bg-[var(--color-ivory)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Playback Speed + Fullscreen */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Sign video playback speed"
                className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)]"
              >
                {SPEED_OPTIONS.map((rate) => {
                  const active = playbackSpeed === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlaybackSpeed(rate)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--color-navy)] text-white'
                          : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
                      }`}
                    >
                      {rate}x
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleFullscreen}
                aria-label="Fullscreen sign video"
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[var(--color-hairline)] text-xs font-semibold text-[var(--color-navy)] inline-flex items-center gap-1.5 hover:bg-[var(--color-ivory)] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fullscreen</span>
              </button>
            </div>
          </div>

          {/* Clickable Sequential Clip Queue */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[var(--color-navy-muted)]">
              Playback Sequence ({clips.length} verified clip{clips.length === 1 ? '' : 's'}):
            </p>
            <div className="flex flex-wrap gap-1.5" data-testid="isl-clip-sequence">
              {clips.map((token, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={`${token.entry.id}-${idx}`}
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => handleSelectStep(idx)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--color-teal)] text-white border-[var(--color-teal)]'
                        : 'bg-[var(--color-ivory)] text-[var(--color-navy)] border-[var(--color-hairline)] hover:border-[var(--color-teal)]'
                    }`}
                  >
                    {idx + 1}. {token.entry.signName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Attribution & Verified Dataset Manifest Details */}
          <div className="p-3 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-xs text-[var(--color-navy-muted)] space-y-1">
            <p>
              <strong className="text-[var(--color-navy)]">Source &amp; License:</strong>{' '}
              {activeClip.entry.videoSource} · <strong>{activeClip.entry.license}</strong>
            </p>
            <p>
              <strong className="text-[var(--color-navy)]">Attribution:</strong>{' '}
              {activeClip.entry.attribution}{' '}
              <a
                href={activeClip.entry.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[var(--color-teal)] hover:underline ml-1"
              >
                <span>Dataset Reference</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>
      ) : (
        <div
          data-testid="isl-video-unavailable-notice"
          className="p-4 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] space-y-1.5"
        >
          <p className="text-sm font-bold text-[var(--color-navy)]">
            Sign Video Playback Unavailable for This Sentence
          </p>
          <p className="text-xs text-[var(--color-navy-muted)]">
            None of the words or phrases in this sentence matched a verified video clip in the
            bundled {AVAILABLE_ISL_VIDEO_SIGNS.length}-sign ISL library. The complete spoken sentence
            above and any visual picture cues below remain active.
          </p>
        </div>
      )}

      {/* Missing / Unbundled Concept Transparency (e.g., "Need") */}
      {translation.unavailableConcepts.length > 0 && (
        <div
          data-testid="isl-missing-concepts-note"
          className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 space-y-1"
        >
          <p className="font-bold">
            Unavailable Sign Clip{translation.unavailableConcepts.length > 1 ? 's' : ''}:{' '}
            {translation.unavailableConcepts.map((c) => c.entry.signName).join(', ')}
          </p>
          {translation.unavailableConcepts.map((item) => (
            <p key={item.entry.id}>
              {item.entry.missingAssetNote ||
                `No standalone "${item.entry.signName}" video is bundled; full text and picture cues remain active.`}
            </p>
          ))}
        </div>
      )}

      {/* Honest ISL Grammar & Sequencing Disclosure */}
      <div className="p-3 rounded-xl bg-[var(--color-mint)]/35 border border-[var(--color-mint-border)] flex items-start gap-2.5 text-xs text-[var(--color-navy)]">
        <Info className="w-4 h-4 text-[var(--color-teal)] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">{translation.grammarNotice}</p>
      </div>
    </section>
  );
};
