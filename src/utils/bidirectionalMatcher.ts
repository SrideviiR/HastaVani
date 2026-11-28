import {VISUAL_CONCEPT_CUES} from '../data/visualConcepts';
import {BidirectionalSpeechAnalysis, VisualConceptCue} from '../types/communication';

function tokenizeWords(sentence: string): string {
  return sentence
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function analyzeBidirectionalSpeech(sentence: string): BidirectionalSpeechAnalysis {
  const fullSentence = sentence.trim();
  const normalized = tokenizeWords(fullSentence);
  const words = new Set(normalized.split(' ').filter(Boolean));

  const matched: VisualConceptCue[] = [];
  for (const cue of VISUAL_CONCEPT_CUES) {
    const hit = cue.keywords.some((kw) => {
      if (kw.includes(' ')) {
        return normalized.includes(kw);
      }
      return words.has(kw);
    });
    if (hit) {
      matched.push(cue);
    }
  }

  // Provide contextual quick replies for everyday two-way conversations
  const quickReplies: Array<{label: string; spokenMessage: string}> = [
    {label: 'Yes', spokenMessage: 'Yes.'},
    {label: 'No', spokenMessage: 'No.'},
    {label: 'Thank you', spokenMessage: 'Thank you.'},
    {label: 'Please repeat', spokenMessage: 'Could you please repeat that slowly?'},
  ];

  if (matched.some((c) => c.id === 'cue-wait')) {
    quickReplies.unshift({label: 'Okay, I will wait', spokenMessage: 'Okay, I will wait here.'});
  }
  if (matched.some((c) => c.id === 'cue-water')) {
    quickReplies.unshift({label: 'Yes, water please', spokenMessage: 'Yes, I would like water, please.'});
  }

  return {
    fullSentence,
    concepts: matched.slice(0, 6),
    hasUnmappedWords: matched.length === 0,
    quickReplies: quickReplies.slice(0, 5),
  };
}
