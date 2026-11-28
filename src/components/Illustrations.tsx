import React from 'react';
import {
  BodyPartId,
  ExpandedSignId,
  GestureId,
  QuickCardItem,
  VisualConceptCue,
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

const CORE_TEN_IDS = new Set<GestureId>([
  'hello',
  'yes',
  'no',
  'help',
  'stop',
  'thank_you',
  'water',
  'food',
  'pain',
  'emergency',
]);

export const ExpandedSignDiagram: React.FC<{
  signId: ExpandedSignId;
  modality: 'Single-hand' | 'Two-hand' | 'Dynamic motion' | 'Body-relative';
  className?: string;
}> = ({signId, modality, className = 'w-20 h-20'}) => {
  if (CORE_TEN_IDS.has(signId as GestureId)) {
    return <GesturePoseIllustration gestureId={signId as GestureId} className={className} />;
  }

  const symbolMap: Partial<Record<ExpandedSignId, React.ReactNode>> = {
    namaste: (
      <>
        <path d="M48 22L36 62H47V22Z" fill="var(--color-teal)" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M48 22L60 62H49V22Z" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinejoin="round" />
      </>
    ),
    wave_goodbye: (
      <>
        <path d="M22 34c4-6 10-6 14 0M60 34c4-6 10-6 14 0" fill="none" stroke="var(--color-teal)" strokeWidth="3" strokeLinecap="round" />
        <rect x="35" y="34" width="26" height="34" rx="10" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="2.8" />
        <path d="M40 24v12M48 20v16M56 24v12" stroke="var(--color-navy)" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    wait: (
      <>
        <rect x="20" y="42" width="56" height="14" rx="7" fill="var(--color-teal)" stroke="var(--color-navy)" strokeWidth="2.8" />
        <path d="M32 64h32M48 24v12M42 30l6 6 6-6" fill="none" stroke="var(--color-navy)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    turn_left: (
      <>
        <path d="M68 48H28M28 48l14-14M28 48l14 14" fill="none" stroke="var(--color-navy)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    turn_right: (
      <>
        <path d="M28 48h40M68 48L54 34M68 48L54 62" fill="none" stroke="var(--color-navy)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    home: (
      <>
        <path d="M22 50L48 24l26 26" fill="none" stroke="var(--color-navy)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="32" y="50" width="32" height="22" rx="4" fill="var(--color-ivory)" stroke="var(--color-teal)" strokeWidth="3" />
      </>
    ),
    hospital_doctor: (
      <>
        <rect x="24" y="24" width="48" height="48" rx="12" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="2.8" />
        <path d="M48 34v28M34 48h28" stroke="#B42318" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
    call_family: (
      <>
        <path d="M28 32c0 20 16 36 36 36l6-10-12-6-6 6c-7-4-12-9-16-16l6-6-6-12-8 8z" fill="var(--color-teal)" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinejoin="round" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      role="img"
      aria-label={`${signId.replace('_', ' ')} (${modality}) sign diagram`}
    >
      <rect x="8" y="8" width="80" height="80" rx="18" fill="var(--color-mint)" />
      {symbolMap[signId] || (
        <>
          <circle cx="48" cy="44" r="18" fill="var(--color-ivory)" stroke="var(--color-navy)" strokeWidth="3" />
          <text
            x="48"
            y="48"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="var(--color-teal)"
          >
            {modality === 'Two-hand'
              ? '2-Hand'
              : modality === 'Dynamic motion'
                ? 'Motion'
                : modality === 'Body-relative'
                  ? 'Body'
                  : '1-Hand'}
          </text>
          <text
            x="48"
            y="76"
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill="var(--color-navy)"
          >
            ISL Pose
          </text>
        </>
      )}
    </svg>
  );
};

export const ConceptCueIcon: React.FC<{
  iconName: VisualConceptCue['iconName'];
  className?: string;
}> = ({iconName, className = 'w-11 h-11'}) => {
  const pathByIcon: Record<VisualConceptCue['iconName'], {bg: string; draw: React.ReactNode}> = {
    wait: {
      bg: '#FEF3C7',
      draw: (
        <>
          <circle cx="32" cy="32" r="18" fill="none" stroke="var(--color-navy)" strokeWidth="3" />
          <path d="M32 22v11l7 5" fill="none" stroke="var(--color-teal)" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ),
    },
    water: {
      bg: '#DBEAFE',
      draw: (
        <path d="M32 12C32 12 18 28 18 39a14 14 0 0028 0c0-11-14-27-14-27z" fill="#60A5FA" opacity="0.35" stroke="var(--color-navy)" strokeWidth="3" />
      ),
    },
    food: {
      bg: '#DCFCE7',
      draw: (
        <>
          <circle cx="32" cy="32" r="17" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="3" />
          <circle cx="32" cy="32" r="9" fill="var(--color-teal)" opacity="0.35" stroke="var(--color-teal)" strokeWidth="2.5" />
        </>
      ),
    },
    tea: {
      bg: '#FFEDD5',
      draw: (
        <>
          <rect x="18" y="26" width="24" height="20" rx="5" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.8" />
          <path d="M42 30h5a5 5 0 010 10h-5M26 16v5M34 16v5" fill="none" stroke="var(--color-teal)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ),
    },
    help: {
      bg: 'var(--color-mint)',
      draw: <path d="M32 16v32M16 32h32" stroke="var(--color-teal)" strokeWidth="5" strokeLinecap="round" />,
    },
    doctor: {
      bg: '#FEE2E2',
      draw: (
        <>
          <rect x="16" y="16" width="32" height="32" rx="8" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.5" />
          <path d="M32 22v20M22 32h20" stroke="#B42318" strokeWidth="4.5" strokeLinecap="round" />
        </>
      ),
    },
    medicine: {
      bg: '#EDE9FE',
      draw: (
        <rect x="19" y="25" width="26" height="14" rx="7" transform="rotate(-30 32 32)" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="3" />
      ),
    },
    pain: {
      bg: '#FEF3C7',
      draw: (
        <>
          <circle cx="32" cy="32" r="18" fill="none" stroke="#B45309" strokeWidth="3" />
          <path d="M32 21v12M32 41v2" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ),
    },
    home: {
      bg: 'var(--color-mint)',
      draw: (
        <>
          <path d="M14 33L32 16l18 17" fill="none" stroke="var(--color-navy)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="21" y="33" width="22" height="16" rx="3" fill="#FFFFFF" stroke="var(--color-teal)" strokeWidth="2.8" />
        </>
      ),
    },
    family: {
      bg: '#E0F2FE',
      draw: (
        <>
          <circle cx="24" cy="25" r="5.5" fill="var(--color-navy)" />
          <circle cx="40" cy="25" r="5.5" fill="var(--color-teal)" />
          <path d="M15 46c0-6 4-10 9-10s9 4 9 10M31 46c0-6 4-10 9-10s9 4 9 10" fill="none" stroke="var(--color-navy)" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ),
    },
    travel: {
      bg: '#E0E7FF',
      draw: (
        <>
          <rect x="16" y="18" width="32" height="24" rx="6" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.8" />
          <circle cx="24" cy="46" r="3.5" fill="var(--color-navy)" />
          <circle cx="40" cy="46" r="3.5" fill="var(--color-navy)" />
        </>
      ),
    },
    left: {
      bg: '#E0E7FF',
      draw: <path d="M46 32H18M18 32l11-11M18 32l11 11" fill="none" stroke="var(--color-navy)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
    },
    right: {
      bg: '#E0E7FF',
      draw: <path d="M18 32h28M46 32L35 21M46 32L35 43" fill="none" stroke="var(--color-navy)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
    },
    stop: {
      bg: '#FEE2E2',
      draw: (
        <>
          <polygon points="24,14 40,14 50,24 50,40 40,50 24,50 14,40 14,24" fill="#FFFFFF" stroke="#B42318" strokeWidth="3" />
          <path d="M23 32h18" stroke="#B42318" strokeWidth="4" strokeLinecap="round" />
        </>
      ),
    },
    come: {
      bg: 'var(--color-mint)',
      draw: <path d="M32 16v30M32 46l-10-10M32 46l10-10" fill="none" stroke="var(--color-teal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
    },
    go: {
      bg: 'var(--color-mint)',
      draw: <path d="M18 32h28M46 32L35 21M46 32L35 43" fill="none" stroke="var(--color-teal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
    },
    hello: {
      bg: 'var(--color-mint)',
      draw: <path d="M20 34c4-7 20-7 24 0M24 24h16" fill="none" stroke="var(--color-navy)" strokeWidth="3.2" strokeLinecap="round" />,
    },
    thank_you: {
      bg: '#DCFCE7',
      draw: <path d="M20 33l8 8 16-18" fill="none" stroke="var(--color-teal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
    },
    yes: {
      bg: '#DCFCE7',
      draw: <path d="M20 33l8 8 16-18" fill="none" stroke="var(--color-teal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
    },
    no: {
      bg: '#FEE2E2',
      draw: <path d="M22 22l20 20M42 22L22 42" fill="none" stroke="#B42318" strokeWidth="4" strokeLinecap="round" />,
    },
    rest: {
      bg: '#E0F2FE',
      draw: (
        <>
          <path d="M16 42h32M16 32h14l4 10" fill="none" stroke="var(--color-navy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="22" cy="24" r="4" fill="var(--color-teal)" />
        </>
      ),
    },
    money: {
      bg: '#FEF3C7',
      draw: (
        <>
          <circle cx="32" cy="32" r="17" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.8" />
          <text x="32" y="38" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--color-navy)">
            ₹
          </text>
        </>
      ),
    },
    book: {
      bg: '#EDE9FE',
      draw: (
        <>
          <path d="M16 20h14a4 4 0 014 4v22a4 4 0 00-4-4H16V20zM48 20H34a4 4 0 00-4 4v22a4 4 0 014-4h14V20z" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.6" strokeLinejoin="round" />
        </>
      ),
    },
    happy: {
      bg: '#DCFCE7',
      draw: (
        <>
          <circle cx="32" cy="32" r="18" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.8" />
          <circle cx="26" cy="28" r="2.2" fill="var(--color-navy)" />
          <circle cx="38" cy="28" r="2.2" fill="var(--color-navy)" />
          <path d="M24 37c3 4 13 4 16 0" fill="none" stroke="var(--color-teal)" strokeWidth="3" strokeLinecap="round" />
        </>
      ),
    },
    sorry: {
      bg: '#FEF3C7',
      draw: (
        <>
          <circle cx="32" cy="32" r="18" fill="#FFFFFF" stroke="var(--color-navy)" strokeWidth="2.8" />
          <path d="M24 39h16M25 27h4M35 27h4" stroke="var(--color-navy)" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ),
    },
    emergency: {
      bg: '#FEE2E2',
      draw: (
        <>
          <path d="M32 14L14 46h36L32 14z" fill="#FFFFFF" stroke="#B42318" strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 25v10M32 40v1" stroke="#B42318" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ),
    },
    restroom: {
      bg: '#F1F5F9',
      draw: (
        <>
          <circle cx="24" cy="21" r="4" fill="var(--color-navy)" />
          <path d="M19 45V30h10v15M39 18v27" stroke="var(--color-navy)" strokeWidth="3" strokeLinecap="round" />
        </>
      ),
    },
  };

  const entry = pathByIcon[iconName];
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0`} aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="14" fill={entry.bg} />
      {entry.draw}
    </svg>
  );
};

