import {DOCTOR_VISUAL_RESPONSES} from '../data/visualResponses';
import {IntentMatchResult} from '../types/communication';

function normalizeTranscript(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function includesAny(text: string, patterns: string[]): boolean {
  return patterns.some((pattern) => text.includes(pattern));
}

function detectLanguageRequest(text: string): string | undefined {
  if (includesAny(text, ['hindi', 'हिन्दी'])) return 'hi-IN';
  if (includesAny(text, ['tamil', 'தமிழ்'])) return 'ta-IN';
  if (includesAny(text, ['telugu', 'తెలుగు'])) return 'te-IN';
  if (includesAny(text, ['kannada', 'ಕನ್ನಡ'])) return 'kn-IN';
  if (includesAny(text, ['bengali', 'bangla', 'বাংলা'])) return 'bn-IN';
  if (includesAny(text, ['marathi', 'मराठी'])) return 'mr-IN';
  if (includesAny(text, ['american english', 'us english'])) return 'en-US';
  if (includesAny(text, ['indian english', 'english'])) return 'en-IN';
  return undefined;
}

export interface MatchSpokenOptions {
  allowCommands?: boolean;
  allowClinicalQuestions?: boolean;
}

export function matchSpokenInput(
  rawTranscript: string,
  confidence: number = 1,
  options: MatchSpokenOptions = {}
): IntentMatchResult {
  const {allowCommands = true, allowClinicalQuestions = true} = options;
  const transcript = rawTranscript.trim();
  const text = normalizeTranscript(rawTranscript);

  if (!text || text.length < 2 || confidence < 0.35) {
    return {
      kind: 'unclear',
      transcript,
      helperText:
        'Background noise or unclear speech detected. Please speak clearly and repeat.',
    };
  }

  // 1. Voice Commands (only active when explicitly invoked / Command Mode enabled)
  if (allowCommands) {
  if (
    includesAny(text, [
      'start a conversation',
      'start conversation',
      'begin conversation',
      'begin a conversation',
      'open conversation',
      'start the session',
      'start session',
    ])
  ) {
    return {
      kind: 'command',
      transcript,
      commandId: 'start_conversation',
      helperText: 'Opening the conversation workspace.',
    };
  }

  if (
    includesAny(text, [
      'end conversation',
      'end the conversation',
      'stop conversation',
      'close conversation',
      'finish conversation',
      'end session',
      'close session',
    ])
  ) {
    return {
      kind: 'command',
      transcript,
      commandId: 'end_conversation',
      helperText: 'Ending conversation and clearing temporary session data.',
    };
  }

  if (
    includesAny(text, [
      'repeat the last message',
      'repeat last message',
      'repeat that',
      'say that again',
      'say it again',
      'replay message',
      'replay last',
    ])
  ) {
    return {
      kind: 'command',
      transcript,
      commandId: 'repeat_last',
      helperText: 'Replaying the last spoken message.',
    };
  }

  if (
    includesAny(text, [
      'speak slowly',
      'talk slowly',
      'slow down',
      'slower please',
      'speak slower',
      'reduce speed',
    ])
  ) {
    return {
      kind: 'command',
      transcript,
      commandId: 'speak_slowly',
      helperText: 'Speech speed lowered for clearer listening.',
    };
  }

  if (
    includesAny(text, [
      'change language',
      'switch language',
      'change the language',
      'switch to hindi',
      'switch to tamil',
      'switch to telugu',
      'switch to english',
      'switch to kannada',
      'switch to bengali',
      'switch to marathi',
    ])
  ) {
    return {
      kind: 'command',
      transcript,
      commandId: 'change_language',
      requestedLanguage: detectLanguageRequest(text),
      helperText: 'Updating active communication language.',
    };
  }

  if (
    includesAny(text, [
      'correct my response',
      'correct response',
      'change my response',
      'wrong response',
      'undo response',
      'undo that',
      'fix my answer',
    ])
  ) {
    return {
      kind: 'command',
      transcript,
      commandId: 'correct_response',
      helperText: 'Reopening confirmation so you can correct the response.',
    };
  }
  }

  // 2. Doctor / Clinical Question Intents (only active in Clinical Mode)
  if (allowClinicalQuestions) {
  // Pain onset ("When did the pain begin?", "How long have you had this pain?", "Since when?")
  if (
    (includesAny(text, ['when', 'how long', 'since when', 'what time', 'how many days']) &&
      includesAny(text, ['pain', 'hurt', 'ache', 'start', 'begin', 'began', 'started', 'symptom', 'feel'])) ||
    includesAny(text, ['when did it start', 'when did it begin', 'started hurting'])
  ) {
    const set = DOCTOR_VISUAL_RESPONSES.pain_onset;
    return {
      kind: 'question',
      transcript,
      intentId: set.intentId,
      promptHeading: set.promptHeading,
      helperText: set.helperText,
      options: set.options,
    };
  }

  // Pain location ("Where does it hurt?", "Where is the pain?", "Which part hurts?")
  if (
    (includesAny(text, ['where', 'which part', 'show me', 'point to']) &&
      includesAny(text, ['hurt', 'hurts', 'pain', 'ache', 'sore', 'discomfort'])) ||
    includesAny(text, ['where does it hurt', 'where is the pain'])
  ) {
    const set = DOCTOR_VISUAL_RESPONSES.pain_location;
    return {
      kind: 'question',
      transcript,
      intentId: set.intentId,
      promptHeading: set.promptHeading,
      helperText: set.helperText,
      options: set.options,
      requiresBodyMap: true,
    };
  }

  // Pain severity ("How severe is the pain?", "How bad is it?", "Rate the pain", "Mild or severe?")
  if (
    includesAny(text, [
      'how severe',
      'how bad',
      'pain level',
      'how intense',
      'how strong',
      'how much does it hurt',
      'rate your pain',
      'rate the pain',
      'severity',
      'mild or severe',
      'mild moderate or severe',
    ])
  ) {
    const set = DOCTOR_VISUAL_RESPONSES.pain_severity;
    return {
      kind: 'question',
      transcript,
      intentId: set.intentId,
      promptHeading: set.promptHeading,
      helperText: set.helperText,
      options: set.options,
    };
  }

  // Need help ("Do you need help?", "Can I help you?", "Are you okay?")
  if (
    includesAny(text, [
      'need help',
      'need any help',
      'need assistance',
      'can i help',
      'may i help',
      'are you okay',
      'are you alright',
      'do you want help',
    ])
  ) {
    const set = DOCTOR_VISUAL_RESPONSES.need_help;
    return {
      kind: 'question',
      transcript,
      intentId: set.intentId,
      promptHeading: set.promptHeading,
      helperText: set.helperText,
      options: set.options,
    };
  }

  // Water or food ("Are you thirsty?", "Do you want water or food?", "Are you hungry?")
  if (
    includesAny(text, ['water', 'thirsty', 'drink', 'food', 'hungry', 'eat', 'meal'])
  ) {
    const set = DOCTOR_VISUAL_RESPONSES.water_or_food;
    return {
      kind: 'question',
      transcript,
      intentId: set.intentId,
      promptHeading: set.promptHeading,
      helperText: set.helperText,
      options: set.options,
    };
  }

  // Simple Yes/No prompt ("Do you understand?", "Is that correct?", "Are you ready?")
  if (
    includesAny(text, [
      'do you understand',
      'is that right',
      'is that correct',
      'are you ready',
      'do you agree',
      'is it better',
      'yes or no',
    ])
  ) {
    const set = DOCTOR_VISUAL_RESPONSES.yes_no;
    return {
      kind: 'question',
      transcript,
      intentId: set.intentId,
      promptHeading: set.promptHeading,
      helperText: set.helperText,
      options: set.options,
    };
  }
  }

  // Everyday sentence / non-clinical speech preserved intact without clinical popup cards
  return {
    kind: 'unsupported',
    transcript,
    helperText: allowClinicalQuestions
      ? 'No preset clinical card matches this phrase. Ask the speaker to rephrase, or reply using Quick Communication cards or a gesture.'
      : 'Everyday conversation mode: complete sentence displayed above with picture cues and quick replies.',
  };
}
