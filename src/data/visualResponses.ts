import {DoctorIntentId, LanguageOption, VisualResponseOption} from '../types/communication';

export interface DoctorIntentVisualSet {
  intentId: DoctorIntentId;
  promptHeading: string;
  helperText: string;
  requiresBodyMap?: boolean;
  options: VisualResponseOption[];
}

export const DOCTOR_VISUAL_RESPONSES: Record<DoctorIntentId, DoctorIntentVisualSet> = {
  pain_onset: {
    intentId: 'pain_onset',
    promptHeading: 'When did the pain begin?',
    helperText: 'Select the time that matches when the symptom started.',
    options: [
      {
        id: 'onset-today',
        label: 'Today',
        sublabel: 'Started within the last 24 hours',
        spokenMessage: 'The pain started today.',
        illustrationKey: 'time_today',
      },
      {
        id: 'onset-yesterday',
        label: 'Yesterday',
        sublabel: 'Started one day ago',
        spokenMessage: 'The pain started yesterday.',
        illustrationKey: 'time_yesterday',
      },
      {
        id: 'onset-days',
        label: 'Several days ago',
        sublabel: 'Started 3 or more days ago',
        spokenMessage: 'The pain started several days ago.',
        illustrationKey: 'time_days_ago',
      },
    ],
  },
  pain_location: {
    intentId: 'pain_location',
    promptHeading: 'Where does it hurt?',
    helperText: 'Tap the part of the body illustration where you feel pain.',
    requiresBodyMap: true,
    options: [],
  },
  pain_severity: {
    intentId: 'pain_severity',
    promptHeading: 'How severe is the pain?',
    helperText: 'Select the level that best describes how strong the pain feels.',
    options: [
      {
        id: 'severity-mild',
        label: 'Mild',
        sublabel: 'Noticeable, manageable discomfort',
        spokenMessage: 'The pain is mild.',
        illustrationKey: 'pain_mild',
      },
      {
        id: 'severity-moderate',
        label: 'Moderate',
        sublabel: 'Uncomfortable and hard to ignore',
        spokenMessage: 'The pain is moderate.',
        illustrationKey: 'pain_moderate',
      },
      {
        id: 'severity-severe',
        label: 'Severe',
        sublabel: 'Intense pain needing prompt care',
        spokenMessage: 'The pain is severe.',
        illustrationKey: 'pain_severe',
      },
    ],
  },
  need_help: {
    intentId: 'need_help',
    promptHeading: 'Do you need help?',
    helperText: 'Tap Yes or No, or show a Yes/No gesture to the camera.',
    options: [
      {
        id: 'help-yes',
        label: 'Yes, I need help',
        sublabel: 'Ask for immediate support',
        spokenMessage: 'Yes, I need help.',
        illustrationKey: 'choice_yes',
      },
      {
        id: 'help-no',
        label: 'No, I am okay',
        sublabel: 'No assistance needed right now',
        spokenMessage: 'No, I do not need help right now.',
        illustrationKey: 'choice_no',
      },
    ],
  },
  water_or_food: {
    intentId: 'water_or_food',
    promptHeading: 'Would you like water or food?',
    helperText: 'Select what you need right now.',
    options: [
      {
        id: 'need-water',
        label: 'Water',
        sublabel: 'I am thirsty',
        spokenMessage: 'I would like some water, please.',
        illustrationKey: 'need_water',
      },
      {
        id: 'need-food',
        label: 'Food',
        sublabel: 'I am hungry',
        spokenMessage: 'I would like some food, please.',
        illustrationKey: 'need_food',
      },
      {
        id: 'need-neither',
        label: 'Neither',
        sublabel: 'No water or food needed',
        spokenMessage: 'No, thank you. I do not need water or food.',
        illustrationKey: 'need_neither',
      },
    ],
  },
  yes_no: {
    intentId: 'yes_no',
    promptHeading: 'Please respond',
    helperText: 'Choose an illustrated reply or confirm with a gesture.',
    options: [
      {
        id: 'general-yes',
        label: 'Yes',
        sublabel: 'Confirm or agree',
        spokenMessage: 'Yes.',
        illustrationKey: 'choice_yes',
      },
      {
        id: 'general-no',
        label: 'No',
        sublabel: 'Decline or disagree',
        spokenMessage: 'No.',
        illustrationKey: 'choice_no',
      },
      {
        id: 'general-unsure',
        label: 'Not sure',
        sublabel: 'Please repeat or explain',
        spokenMessage: 'I am not sure. Please explain.',
        illustrationKey: 'choice_unsure',
      },
    ],
  },
};

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en-IN',
    label: 'English (India)',
    nativeLabel: 'English (IN)',
    regionNote: 'Optimized for Indian English accents',
  },
  {
    code: 'en-US',
    label: 'English (US)',
    nativeLabel: 'English (US)',
    regionNote: 'General English recognition & synthesis',
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    regionNote: 'Browser speech support varies by OS/browser',
  },
  {
    code: 'ta-IN',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    regionNote: 'Browser speech support varies by OS/browser',
  },
  {
    code: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    regionNote: 'Browser speech support varies by OS/browser',
  },
  {
    code: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    regionNote: 'Browser speech support varies by OS/browser',
  },
  {
    code: 'bn-IN',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    regionNote: 'Browser speech support varies by OS/browser',
  },
  {
    code: 'mr-IN',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    regionNote: 'Browser speech support varies by OS/browser',
  },
];
