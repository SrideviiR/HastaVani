export type AppView = 'landing' | 'workspace' | 'quick' | 'signs' | 'settings';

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
  label: string;
  baseMessage: string;
  refinedMessage: string;
  bodyPart?: BodyPartId;
  needsBodyPart?: boolean;
  confidenceNote?: string;
}

export interface ConversationMessage {
  id: string;
  speaker: 'patient' | 'companion' | 'system';
  text: string;
  sourceLabel: string;
  timestamp: string;
  languageCode: string;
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
