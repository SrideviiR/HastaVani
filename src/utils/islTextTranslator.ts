import {ISL_VIDEO_REGISTRY} from '../data/islVideoRegistry';
import {
  IslTranslationResult,
  IslTranslationSupportLevel,
  IslVideoMatchToken,
  IslVideoSignEntry,
} from '../types/communication';

interface CompiledPattern {
  entry: IslVideoSignEntry;
  phrase: string;
  tokens: string[];
}

function tokenizeNormalizedWords(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

const COMPILED_PATTERNS: CompiledPattern[] = (() => {
  const list: CompiledPattern[] = [];
  for (const entry of ISL_VIDEO_REGISTRY) {
    for (const phrase of entry.supportedPhrases) {
      const tokens = tokenizeNormalizedWords(phrase);
      if (tokens.length > 0) {
        list.push({entry, phrase, tokens});
      }
    }
  }

  // Phrase-first priority: longest token span -> complete phrase flag -> available clip first
  list.sort((a, b) => {
    if (b.tokens.length !== a.tokens.length) {
      return b.tokens.length - a.tokens.length;
    }
    if (a.entry.isCompletePhrase !== b.entry.isCompletePhrase) {
      return a.entry.isCompletePhrase ? -1 : 1;
    }
    if (a.entry.availabilityStatus !== b.entry.availabilityStatus) {
      return a.entry.availabilityStatus === 'available' ? -1 : 1;
    }
    return 0;
  });

  return list;
})();

const GRAMMAR_DISCLAIMER =
  'Partial Concept-Level Sign Support: Individual verified ISL concept videos are sequenced in spoken concept order. English word order and grammar do not directly equal complete grammatical Indian Sign Language (ISL) syntax; the complete original sentence is preserved above.';

/**
 * Translates a spoken or typed English sentence into sequential, verified ISL video clips.
 * Prioritizes verified multi-word ISL phrases before extracting concept-level clips.
 * Never fabricates videos or misrepresents word-by-word sequencing as grammatical ISL.
 */
export function translateTextToIslVideos(transcript: string): IslTranslationResult {
  const originalTranscript = transcript.trim();
  const tokens = tokenizeNormalizedWords(originalTranscript);

  if (tokens.length === 0) {
    return {
      originalTranscript,
      supportLevel: 'unavailable',
      playableClips: [],
      unavailableConcepts: [],
      unmappedWords: [],
      grammarNotice:
        'Enter or speak a sentence to match available Indian Sign Language video clips.',
      statusSummary: 'No text provided for ISL video playback.',
    };
  }

  const matchedTokens: IslVideoMatchToken[] = [];
  const unmappedWords: string[] = [];

  let cursor = 0;
  while (cursor < tokens.length) {
    let bestMatch: CompiledPattern | null = null;

    for (const pattern of COMPILED_PATTERNS) {
      const len = pattern.tokens.length;
      if (cursor + len > tokens.length) continue;

      let allEqual = true;
      for (let j = 0; j < len; j++) {
        if (tokens[cursor + j] !== pattern.tokens[j]) {
          allEqual = false;
          break;
        }
      }

      if (allEqual) {
        bestMatch = pattern;
        break;
      }
    }

    if (bestMatch) {
      matchedTokens.push({
        entry: bestMatch.entry,
        matchedPhrase: bestMatch.phrase,
        startIndex: cursor,
        endIndex: cursor + bestMatch.tokens.length - 1,
      });
      cursor += bestMatch.tokens.length;
    } else {
      unmappedWords.push(tokens[cursor]);
      cursor += 1;
    }
  }

  const playableClips = matchedTokens.filter(
    (token) => token.entry.availabilityStatus === 'available' && Boolean(token.entry.videoUrl)
  );

  const unavailableMap = new Map<
    string,
    {entry: IslVideoSignEntry; matchedPhrase: string}
  >();
  for (const token of matchedTokens) {
    if (token.entry.availabilityStatus === 'unavailable' || !token.entry.videoUrl) {
      if (!unavailableMap.has(token.entry.id)) {
        unavailableMap.set(token.entry.id, {
          entry: token.entry,
          matchedPhrase: token.matchedPhrase,
        });
      }
    }
  }
  const unavailableConcepts = Array.from(unavailableMap.values());

  let supportLevel: IslTranslationSupportLevel;
  let grammarNotice: string;
  let statusSummary: string;

  if (playableClips.length === 0) {
    supportLevel = 'unavailable';
    grammarNotice =
      'No verified ISL video clip in the bundled library matched words in this sentence. The complete spoken text and any matching picture cues remain preserved.';
    statusSummary =
      unavailableConcepts.length > 0
        ? `Sign video unavailable for "${unavailableConcepts.map((c) => c.entry.signName).join(', ')}". Using text and picture fallback.`
        : 'Sign video playback unavailable for this sentence. Using text and picture fallback.';
  } else if (
    playableClips.length === 1 &&
    playableClips[0].entry.isCompletePhrase &&
    unmappedWords.length === 0 &&
    unavailableConcepts.length === 0
  ) {
    supportLevel = 'complete_phrase';
    grammarNotice =
      'Verified Complete Phrase Match: This video demonstrates the complete ISL expression from the attributed dataset above.';
    statusSummary = `Playing verified ISL phrase: ${playableClips[0].entry.signName}.`;
  } else {
    supportLevel = 'partial_concepts';
    grammarNotice = GRAMMAR_DISCLAIMER;
    statusSummary = `Playing ${playableClips.length} verified ISL concept clip${
      playableClips.length === 1 ? '' : 's'
    } (${playableClips.map((c) => c.entry.signName).join(' → ')}).`;
  }

  return {
    originalTranscript,
    supportLevel,
    playableClips,
    unavailableConcepts,
    unmappedWords,
    grammarNotice,
    statusSummary,
  };
}
