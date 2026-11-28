import {BodyPartOption, QuickCardItem} from '../types/communication';

export const QUICK_COMMUNICATION_CARDS: QuickCardItem[] = [
  {
    id: 'card-pain',
    label: 'Pain',
    spokenMessage: 'I have pain.',
    category: 'medical',
    iconKey: 'pain',
    description: 'Report discomfort and optionally choose where it hurts.',
    needsBodyPart: true,
  },
  {
    id: 'card-water',
    label: 'Water',
    spokenMessage: 'I need water, please.',
    category: 'basic',
    iconKey: 'water',
    description: 'Request drinking water.',
  },
  {
    id: 'card-food',
    label: 'Food',
    spokenMessage: 'I need food, please.',
    category: 'basic',
    iconKey: 'food',
    description: 'Request something to eat.',
  },
  {
    id: 'card-assistance',
    label: 'Assistance',
    spokenMessage: 'I need assistance, please.',
    category: 'medical',
    iconKey: 'assistance',
    description: 'Ask a caregiver, doctor, or staff member for help.',
  },
  {
    id: 'card-directions',
    label: 'Directions',
    spokenMessage: 'Could you please help me with directions?',
    category: 'navigation',
    iconKey: 'directions',
    description: 'Ask for guidance to find a room or exit.',
  },
  {
    id: 'card-restroom',
    label: 'Restroom',
    spokenMessage: 'I need to use the restroom.',
    category: 'navigation',
    iconKey: 'restroom',
    description: 'Request restroom access or location.',
  },
  {
    id: 'card-yes',
    label: 'Yes',
    spokenMessage: 'Yes.',
    category: 'response',
    iconKey: 'yes',
    description: 'Confirm or agree.',
  },
  {
    id: 'card-no',
    label: 'No',
    spokenMessage: 'No.',
    category: 'response',
    iconKey: 'no',
    description: 'Decline or disagree.',
  },
];

export const EMERGENCY_MESSAGE = 'I need immediate assistance. Please help me.';

export const BODY_PART_OPTIONS: BodyPartOption[] = [
  {
    id: 'stomach',
    label: 'Stomach',
    spokenMessage: 'I have stomach pain.',
  },
  {
    id: 'head',
    label: 'Head',
    spokenMessage: 'I have head pain.',
  },
  {
    id: 'chest',
    label: 'Chest',
    spokenMessage: 'I have chest pain.',
  },
  {
    id: 'throat',
    label: 'Throat',
    spokenMessage: 'I have throat pain.',
  },
  {
    id: 'back',
    label: 'Back',
    spokenMessage: 'I have back pain.',
  },
  {
    id: 'limb',
    label: 'Arm or Leg',
    spokenMessage: 'I have arm or leg pain.',
  },
];
