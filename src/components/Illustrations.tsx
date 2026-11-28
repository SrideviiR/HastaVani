import React from 'react';
import {
  BodyPartId,
  GestureId,
  QuickCardItem,
  VisualResponseOption,
} from '../types/communication';
import {BODY_PART_OPTIONS} from '../data/quickCards';

interface GesturePoseIllustrationProps {
  gestureId: GestureId;
  className?: string;
}

/**
 * Schematic hand-pose SVG diagrams showing which fingers are extended vs folded.
 * Designed for high-contrast clarity across all text/contrast modes.
 */
export const GesturePoseIllustration: React.FC<GesturePoseIllustrationProps> = ({
  gestureId,
  className = 'w-20 h-20',
}) => {
  const fingerConfig: Record<
    GestureId,
    {thumb: 'up' | 'down' | 'out' | 'folded' | 'pinch'; fingers: [boolean, boolean, boolean, boolean]}
  > = {
    hello: {thumb: 'out', fingers: [true, true, true, true]},
    stop: {thumb: 'folded', fingers: [true, true, true, true]},
    water: {thumb: 'folded', fingers: [true, true, true, false]},
    thank_you: {thumb: 'folded', fingers: [true, true, false, false]},
    help: {thumb: 'folded', fingers: [true, false, false, false]},
    emergency: {thumb: 'out', fingers: [true, false, false, true]},
    pain: {thumb: 'folded', fingers: [false, false, false, false]},
    yes: {thumb: 'up', fingers: [false, false, false, false]},
    no: {thumb: 'down', fingers: [false, false, false, false]},
    food: {thumb: 'pinch', fingers: [true, true, false, false]},
  };

  const cfg = fingerConfig[gestureId];

  if (cfg.thumb === 'up' || cfg.thumb === 'down') {
    const isUp = cfg.thumb === 'up';
    return (
      <svg
        viewBox="0 0 96 96"
        className={className}
        role="img"
        aria-label={isUp ? 'Thumbs up hand pose' : 'Thumbs down hand pose'}
      >
        <rect x="8" y="8" width="80" height="80" rx="18" fill="var(--color-mint)" />
        <g transform={isUp ? '' : 'translate(0, 96) scale(1, -1)'}>
          {/* Closed fingers block */}
          <rect
            x="38"
            y="46"
            width="30"
            height="28"
            rx="10"
            fill="var(--color-ivory)"
            stroke="var(--color-navy)"
            strokeWidth="3"
          />
          <line x1="46" y1="55" x2="64" y2="55" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="46" y1="64" x2="64" y2="64" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round" />
          {/* Extended thumb */}
          <path
            d="M42 48 L42 26 C42 21 51 21 51 26 L51 46"
            fill="var(--color-teal)"
            stroke="var(--color-navy)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Direction arrow */}
          <path
            d="M25 36 L25 22 M25 22 L20 27 M25 22 L30 27"
            fill="none"
            stroke="var(--color-teal)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }

  if (cfg.thumb === 'pinch') {
    return (
      <svg
        viewBox="0 0 96 96"
        className={className}
        role="img"
        aria-label="Pinched fingertips hand pose for food"
      >
        <rect x="8" y="8" width="80" height="80" rx="18" fill="var(--color-mint)" />
        {/* Palm */}
        <rect
          x="32"
          y="50"
          width="32"
          height="26"
          rx="10"
          fill="var(--color-ivory)"
          stroke="var(--color-navy)"
          strokeWidth="3"
        />
        {/* Pinched thumb + index + middle */}
        <path
          d="M35 54 C30 40 38 26 48 26 C58 26 60 40 54 52"
          fill="var(--color-teal)"
          stroke="var(--color-navy)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="26" r="5" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="2.5" />
        {/* Curled ring & pinky */}
        <rect x="54" y="48" width="7" height="12" rx="3.5" fill="var(--color-ivory-deep)" stroke="var(--color-navy)" strokeWidth="2.5" />
        <rect x="61" y="51" width="7" height="11" rx="3.5" fill="var(--color-ivory-deep)" stroke="var(--color-navy)" strokeWidth="2.5" />
      </svg>
    );
  }

  const fingerXs = [32, 41, 50, 59];
  const fingerTops = [20, 17, 20, 26];

  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      role="img"
      aria-label={`Hand diagram for ${gestureId.replace('_', ' ')}`}
    >
      <rect x="8" y="8" width="80" height="80" rx="18" fill="var(--color-mint)" />
      {/* Fingers */}
      {cfg.fingers.map((isUp, idx) => {
        const x = fingerXs[idx];
        const top = fingerTops[idx];
        if (isUp) {
          return (
            <rect
              key={idx}
              x={x}
              y={top}
              width="8"
              height={54 - top}
              rx="4"
              fill="var(--color-teal)"
              stroke="var(--color-navy)"
              strokeWidth="2.5"
            />
          );
        }
        return (
          <rect
            key={idx}
            x={x}
            y={46}
            width="8"
            height="14"
            rx="4"
            fill="var(--color-ivory-deep)"
            stroke="var(--color-navy)"
            strokeWidth="2.5"
          />
        );
      })}
      {/* Palm base */}
      <rect
        x="30"
        y="49"
        width="39"
        height="27"
        rx="11"
        fill="var(--color-ivory)"
        stroke="var(--color-navy)"
        strokeWidth="3"
      />
      {/* Thumb */}
      {cfg.thumb === 'out' ? (
        <path
          d="M32 62 L18 46 C15 43 19 38 23 41 L34 52"
          fill="var(--color-teal)"
          stroke="var(--color-navy)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      ) : (
        <rect
          x="33"
          y="56"
          width="20"
          height="8"
          rx="4"
          fill="var(--color-ivory-deep)"
          stroke="var(--color-navy)"
          strokeWidth="2.5"
        />
      )}
    </svg>
  );
};

interface BodyMapSelectorProps {
  selectedPart?: BodyPartId;
  onSelect: (partId: BodyPartId) => void;
}

export const BodyMapSelector: React.FC<BodyMapSelectorProps> = ({selectedPart, onSelect}) => {
  const partFill = (id: BodyPartId) =>
    selectedPart === id ? 'var(--color-teal)' : 'var(--color-mint)';
  const partStroke = (id: BodyPartId) =>
    selectedPart === id ? 'var(--color-navy)' : 'var(--color-teal)';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
      <div className="flex justify-center bg-[var(--color-ivory)] border border-[var(--color-hairline)] rounded-2xl p-4">
        <svg
          viewBox="0 0 200 260"
          className="w-44 h-56"
          role="group"
          aria-label="Selectable body diagram for pain location"
        >
          {/* Head */}
          <circle
            cx="100"
            cy="36"
            r="22"
            fill={partFill('head')}
            stroke={partStroke('head')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('head')}
          />
          <text x="100" y="40" textAnchor="middle" fontSize="10" fontWeight="700" fill={selectedPart === 'head' ? '#FFFFFF' : 'var(--color-navy)'} className="pointer-events-none">
            Head
          </text>

          {/* Throat / Neck */}
          <rect
            x="88"
            y="59"
            width="24"
            height="18"
            rx="6"
            fill={partFill('throat')}
            stroke={partStroke('throat')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('throat')}
          />

          {/* Chest */}
          <rect
            x="66"
            y="79"
            width="68"
            height="42"
            rx="12"
            fill={partFill('chest')}
            stroke={partStroke('chest')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('chest')}
          />
          <text x="100" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill={selectedPart === 'chest' ? '#FFFFFF' : 'var(--color-navy)'} className="pointer-events-none">
            Chest
          </text>

          {/* Stomach */}
          <rect
            x="68"
            y="124"
            width="64"
            height="44"
            rx="12"
            fill={partFill('stomach')}
            stroke={partStroke('stomach')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('stomach')}
          />
          <text x="100" y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill={selectedPart === 'stomach' ? '#FFFFFF' : 'var(--color-navy)'} className="pointer-events-none">
            Stomach
          </text>

          {/* Arms (Limb) */}
          <rect
            x="38"
            y="82"
            width="22"
            height="76"
            rx="10"
            fill={partFill('limb')}
            stroke={partStroke('limb')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('limb')}
          />
          <rect
            x="140"
            y="82"
            width="22"
            height="76"
            rx="10"
            fill={partFill('limb')}
            stroke={partStroke('limb')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('limb')}
          />

          {/* Legs (Limb) */}
          <rect
            x="70"
            y="173"
            width="26"
            height="72"
            rx="10"
            fill={partFill('limb')}
            stroke={partStroke('limb')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('limb')}
          />
          <rect
            x="104"
            y="173"
            width="26"
            height="72"
            rx="10"
            fill={partFill('limb')}
            stroke={partStroke('limb')}
            strokeWidth="3"
            className="cursor-pointer transition-colors"
            onClick={() => onSelect('limb')}
          />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {BODY_PART_OPTIONS.map((part) => {
          const isSelected = selectedPart === part.id;
          return (
            <button
              key={part.id}
              type="button"
              onClick={() => onSelect(part.id)}
              aria-pressed={isSelected}
              className={`min-h-[52px] px-3.5 py-2.5 rounded-xl font-semibold text-left border transition-colors ${
                isSelected
                  ? 'bg-[var(--color-teal)] text-white border-[var(--color-teal)]'
                  : 'bg-white text-[var(--color-navy)] border-[var(--color-hairline)] hover:bg-[var(--color-mint)]'
              }`}
            >
              {part.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const VisualOptionIllustration: React.FC<{
  illustrationKey: VisualResponseOption['illustrationKey'];
}> = ({illustrationKey}) => {
  switch (illustrationKey) {
    case 'time_today':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="14" fill="#F59E0B" stroke="var(--color-navy)" strokeWidth="2.5" />
          <path d="M32 6v8M32 50v8M6 32h8M50 32h8M14 14l6 6M44 44l6 6M50 14l-6 6M20 44l-6 6" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'time_yesterday':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <rect x="10" y="14" width="44" height="40" rx="8" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="2.5" />
          <path d="M10 25h44M22 10v8M42 10v8" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M36 33l-10 7 10 7" fill="none" stroke="var(--color-teal)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'time_days_ago':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <rect x="14" y="10" width="40" height="36" rx="7" fill="var(--color-mint)" stroke="var(--color-navy)" strokeWidth="2.5" />
          <rect x="8" y="18" width="40" height="36" rx="7" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="2.5" />
          <circle cx="20" cy="36" r="3" fill="var(--color-teal)" />
          <circle cx="28" cy="36" r="3" fill="var(--color-teal)" />
          <circle cx="36" cy="36" r="3" fill="var(--color-teal)" />
        </svg>
      );
    case 'pain_mild':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#DCFCE7" stroke="var(--color-navy)" strokeWidth="2.5" />
          <circle cx="24" cy="27" r="2.5" fill="var(--color-navy)" />
          <circle cx="40" cy="27" r="2.5" fill="var(--color-navy)" />
          <path d="M23 39c3 3 15 3 18 0" fill="none" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'pain_moderate':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#FEF3C7" stroke="var(--color-navy)" strokeWidth="2.5" />
          <circle cx="24" cy="27" r="2.5" fill="var(--color-navy)" />
          <circle cx="40" cy="27" r="2.5" fill="var(--color-navy)" />
          <path d="M22 40h20" fill="none" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'pain_severe':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#FEE2E2" stroke="#991B1B" strokeWidth="2.5" />
          <path d="M20 24l7 4M44 24l-7 4" stroke="#991B1B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="30" r="2.5" fill="#991B1B" />
          <circle cx="40" cy="30" r="2.5" fill="#991B1B" />
          <path d="M22 44c3-5 17-5 20 0" fill="none" stroke="#991B1B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'choice_yes':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="var(--color-mint)" stroke="var(--color-teal)" strokeWidth="2.5" />
          <path d="M20 33l8 8 16-18" fill="none" stroke="var(--color-teal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'choice_no':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#FEE2E2" stroke="#B42318" strokeWidth="2.5" />
          <path d="M22 22l20 20M42 22L22 42" fill="none" stroke="#B42318" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'need_water':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <path d="M32 10C32 10 16 28 16 40a16 16 0 0032 0c0-12-16-30-16-30z" fill="#DBEAFE" stroke="var(--color-navy)" strokeWidth="2.5" />
        </svg>
      );
    case 'need_food':
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="34" r="18" fill="var(--color-mint)" stroke="var(--color-navy)" strokeWidth="2.5" />
          <circle cx="32" cy="34" r="10" fill="var(--color-ivory)" stroke="var(--color-teal)" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="var(--color-ivory-deep)" stroke="var(--color-navy)" strokeWidth="2.5" />
          <path d="M26 25a6 6 0 1111 3c-2 2-5 3-5 7M32 44v1" fill="none" stroke="var(--color-navy)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
};

export const QuickCardBadge: React.FC<{iconKey: QuickCardItem['iconKey']}> = ({iconKey}) => {
  const map: Record<QuickCardItem['iconKey'], {bg: string; symbol: React.ReactNode}> = {
    pain: {
      bg: 'bg-amber-100 text-amber-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M16 5v10M16 23v2" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      ),
    },
    water: {
      bg: 'bg-sky-100 text-sky-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M16 5C16 5 8 14 8 20a8 8 0 0016 0c0-6-8-15-8-15z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      ),
    },
    food: {
      bg: 'bg-emerald-100 text-emerald-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <circle cx="16" cy="17" r="10" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="16" cy="17" r="5" fill="currentColor" opacity="0.25" />
        </svg>
      ),
    },
    assistance: {
      bg: 'bg-[var(--color-mint)] text-[var(--color-teal)]',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M16 7v18M7 16h18" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      ),
    },
    directions: {
      bg: 'bg-indigo-100 text-indigo-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M7 16h16M18 10l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    restroom: {
      bg: 'bg-slate-100 text-slate-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <circle cx="11" cy="9" r="3" fill="currentColor" />
          <path d="M7 25v-9h8v9M21 6v19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ),
    },
    yes: {
      bg: 'bg-emerald-100 text-emerald-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M8 17l5 5 11-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    no: {
      bg: 'bg-rose-100 text-rose-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M9 9l14 14M23 9L9 23" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ),
    },
    emergency: {
      bg: 'bg-red-100 text-red-900',
      symbol: (
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <path d="M16 5L4 26h24L16 5z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M16 13v6M16 22v1" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      ),
    },
  };

  const entry = map[iconKey];
  return (
    <span className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${entry.bg}`}>
      {entry.symbol}
    </span>
  );
};
