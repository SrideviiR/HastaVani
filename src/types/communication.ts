export type AppView = 'landing' | 'workspace' | 'quick' | 'signs' | 'settings';

export type ConversationMode = 'everyday' | 'clinical';

export type WorkspaceState =
  | 'ready'
  | 'listening'
  | 'recognizing'
  | 'awaiting_confirmation'
  | 'speaking';

export type GestureId =
  | 'hello'
  | 'yes'
  | 'no'
  | 'help'
  | 'stop'
  | 'thank_you'
  | 'water'
  | 'food'
  | 'pain'
  | 'emergency';

export type ExpandedSignId =
  | GestureId
  | 'namaste'
  | 'wave_goodbye'
  | 'please'
  | 'wait'
  | 'come'
  | 'go'
  | 'sorry'
  | 'happy'
  | 'book_study'
  | 'hospital_doctor'
  | 'more'
  | 'finish_done'
  | 'call_family'
  | 'drink_tea'
  | 'home'
  | 'restroom'
  | 'money_pay'
  | 'turn_left'
  | 'turn_right'
  | 'sleep_rest';

export type SignValidationStatus = 'prototype' | 'isl_reference_adapted';

export interface GestureDefinition {
  id: GestureId;
  label: string;
  spokenMessage: string;
  category: 'greeting' | 'response' | 'need' | 'medical' | 'urgent';
  validationStatus: SignValidationStatus;
  validationNote: string;
  handPoseSummary: string;
  instructionSteps: string[];
  needsBodyPart?: boolean;
}

export type IslCategory =
  | 'Greetings'
  | 'Food & Drinks'
  | 'Daily Activities'
  | 'Family'
  | 'Education'
  | 'Shopping'
  | 'Travel'
  | 'Directions'
  | 'Emotions'
  | 'Healthcare'
  | 'Emergency'
  | 'Everyday Conversations';

export interface IslVocabularyEntry {
  id: string;
  name: string;
  meaning: string;
  spokenPhrase: string;
  category: IslCategory;
  recognitionStatus: 'supported_live' | 'dictionary_only';
  classifierSignId?: ExpandedSignId;
  onnxLabel?: string;
  modality: 'Single-hand' | 'Two-hand' | 'Dynamic motion' | 'Body-relative';
  validationStatus: 'prototype' | 'isl_reference_adapted' | 'isl_dictionary_reference';
  instructions: string[];
  sourceName: string;
  referenceUrl: string;
  videoPortalName?: string;
  videoReferenceUrl?: string;
  referenceAttribution?: string;
  needsBodyPart?: boolean;
}

export interface VisualConceptCue {
  id: string;
  label: string;
  keywords: string[];
  meaning: string;
  iconName:
    | 'wait'
    | 'water'
    | 'food'
    | 'tea'
    | 'help'
    | 'doctor'
    | 'medicine'
    | 'pain'
    | 'home'
    | 'family'
    | 'travel'
    | 'left'
    | 'right'
    | 'stop'
    | 'come'
    | 'go'
    | 'hello'
    | 'thank_you'
    | 'yes'
    | 'no'
    | 'rest'
    | 'money'
    | 'book'
    | 'happy'
    | 'sorry'
    | 'emergency'
    | 'restroom';
  islDictionaryId?: string;
}

export interface BidirectionalSpeechAnalysis {
  fullSentence: string;
  concepts: VisualConceptCue[];
  hasUnmappedWords: boolean;
  quickReplies: Array<{label: string; spokenMessage: string}>;
}

export interface QuickCardItem {
  id: string;
  label: string;
  spokenMessage: string;
  category: 'medical' | 'basic' | 'navigation' | 'response' | 'urgent';
  iconKey:
    | 'pain'
    | 'water'
    | 'food'
    | 'assistance'
    | 'directions'
    | 'restroom'
    | 'yes'
    | 'no'
    | 'emergency';
  description: string;
  needsBodyPart?: boolean;
}

export type BodyPartId = 'stomach' | 'head' | 'chest' | 'throat' | 'back' | 'limb';

export interface BodyPartOption {
  id: BodyPartId;
  label: string;
  spokenMessage: string;
}

export interface VisualResponseOption {
  id: string;
  label: string;
  sublabel: string;
  spokenMessage: string;
  illustrationKey:
    | 'time_today'
    | 'time_yesterday'
    | 'time_days_ago'
    | 'pain_mild'
    | 'pain_moderate'
    | 'pain_severe'
    | 'choice_yes'
    | 'choice_no'
    | 'choice_unsure'
    | 'need_water'
    | 'need_food'
    | 'need_neither';
}

export type DoctorIntentId =
  | 'pain_onset'
  | 'pain_location'
  | 'pain_severity'
  | 'need_help'
  | 'water_or_food'
  | 'yes_no';

export type VoiceCommandId =
  | 'start_conversation'
  | 'repeat_last'
  | 'speak_slowly'
  | 'change_language'
  | 'correct_response'
  | 'end_conversation';

export interface IntentMatchResult {
  kind: 'command' | 'question' | 'unsupported' | 'unclear';
  transcript: string;
  commandId?: VoiceCommandId;
  requestedLanguage?: string;
  intentId?: DoctorIntentId;
  promptHeading?: string;
  helperText?: string;
  options?: VisualResponseOption[];
  requiresBodyMap?: boolean;
}

export interface PendingConfirmation {
  id: string;
  source: 'gesture' | 'card' | 'visual_response';
  gestureId?: GestureId;
  expandedSignId?: ExpandedSignId;
  dictionaryEntryId?: string;
  label: string;
  baseMessage: string;
  refinedMessage: string;
  bodyPart?: BodyPartId;
  needsBodyPart?: boolean;
  confidence?: number;
  confidenceNote?: string;
}

export interface ConversationMessage {
  id: string;
  speaker: 'patient' | 'companion' | 'system';
  text: string;
  sourceLabel: string;
  timestamp: string;
  languageCode: string;
  visualCues?: VisualConceptCue[];
}

export type TextSizeScale = 'standard' | 'large' | 'xlarge';

export interface AccessibilityPreferences {
  textSize: TextSizeScale;
  highContrast: boolean;
  speechRate: number;
  language: string;
  mirrorCamera: boolean;
}

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  regionNote: string;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export type IslVideoAvailabilityStatus = 'available' | 'unavailable';

export interface IslVideoSignEntry {
  id: string;
  signName: string;
  supportedPhrases: string[];
  isCompletePhrase: boolean;
  videoUrl: string | null;
  creator: string;
  videoSource: string;
  sourceUrl: string;
  license: string;
  attribution: string;
  durationSec?: number;
  availabilityStatus: IslVideoAvailabilityStatus;
  missingAssetNote?: string;
  islDictionaryId?: string;
}

export interface IslVideoMatchToken {
  entry: IslVideoSignEntry;
  matchedPhrase: string;
  startIndex: number;
  endIndex: number;
}

export type IslTranslationSupportLevel =
  | 'complete_phrase'
  | 'partial_concepts'
  | 'unavailable';

export interface IslTranslationResult {
  originalTranscript: string;
  supportLevel: IslTranslationSupportLevel;
  playableClips: IslVideoMatchToken[];
  unavailableConcepts: Array<{
    entry: IslVideoSignEntry;
    matchedPhrase: string;
  }>;
  unmappedWords: string[];
  grammarNotice: string;
  statusSummary: string;
}

