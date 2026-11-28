import {GestureDefinition} from '../types/communication';

export const GESTURE_LIBRARY: GestureDefinition[] = [
  {
    id: 'hello',
    label: 'Hello',
    spokenMessage: 'Hello.',
    category: 'greeting',
    validationStatus: 'isl_reference_adapted',
    validationNote:
      'Adapted from an everyday open-palm greeting. Validated ISL greetings often add lateral movement or salute motion; this detector recognizes the steady open palm.',
    handPoseSummary: 'All 5 fingers open and extended upright',
    instructionSteps: [
      'Hold one hand up in front of the camera with your palm facing forward.',
      'Extend your thumb and all four fingers comfortably apart.',
      'Hold steady for half a second until HastaVani reads Hello.',
    ],
  },
  {
    id: 'yes',
    label: 'Yes',
    spokenMessage: 'Yes.',
    category: 'response',
    validationStatus: 'prototype',
    validationNote:
      'Prototype gesture (Thumbs Up). Official Indian Sign Language uses a nodding fist motion for Yes; this prototype uses a static thumbs-up for reliable single-frame camera detection.',
    handPoseSummary: 'Thumb pointing straight up, other 4 fingers curled',
    instructionSteps: [
      'Curl your index, middle, ring, and pinky fingers into your palm.',
      'Point your thumb clearly upward toward the ceiling.',
      'Keep your hand centered in the camera frame.',
    ],
  },
  {
    id: 'no',
    label: 'No',
    spokenMessage: 'No.',
    category: 'response',
    validationStatus: 'prototype',
    validationNote:
      'Prototype gesture (Thumbs Down). Official Indian Sign Language uses distinct finger/head movements; this prototype uses thumbs-down for unambiguous detection.',
    handPoseSummary: 'Thumb pointing straight down, other 4 fingers curled',
    instructionSteps: [
      'Curl your index, middle, ring, and pinky fingers gently.',
      'Point your thumb clearly downward.',
      'Hold steady until the confirmation prompt appears.',
    ],
  },
  {
    id: 'pain',
    label: 'Pain',
    spokenMessage: 'I have pain.',
    category: 'medical',
    validationStatus: 'prototype',
    validationNote:
      'Prototype gesture (Closed Fist). Official ISL expresses pain near the affected body area with twisting fingers; this prototype detects a closed fist and lets you tap the exact body part.',
    handPoseSummary: 'All fingers curled tightly into a closed fist',
    instructionSteps: [
      'Close all four fingers and tuck your thumb gently across your fist.',
      'Hold your fist clearly in view of the camera.',
      'Once recognized, select where it hurts (such as Stomach or Head) before speaking.',
    ],
    needsBodyPart: true,
  },
  {
    id: 'help',
    label: 'Help',
    spokenMessage: 'I need help.',
    category: 'medical',
    validationStatus: 'prototype',
    validationNote:
      'Prototype gesture (Single Index Up). Official ISL uses two-handed support gestures; this single-hand index-up pose ensures reliable recognition with one hand.',
    handPoseSummary: 'Only the index finger raised upright, thumb and other fingers curled',
    instructionSteps: [
      'Raise your index finger straight up.',
      'Keep your thumb, middle, ring, and pinky fingers curled down.',
      'Confirm the prompt on screen to speak aloud.',
    ],
  },
  {
    id: 'stop',
    label: 'Stop',
    spokenMessage: 'Please stop.',
    category: 'urgent',
    validationStatus: 'isl_reference_adapted',
    validationNote:
      'Adapted static hold from an everyday stop palm. Differs from Hello by keeping your thumb folded in across the palm with four fingers upright together.',
    handPoseSummary: 'Four fingers extended straight up, thumb folded inward',
    instructionSteps: [
      'Hold your index, middle, ring, and pinky fingers straight up together.',
      'Tuck your thumb across the front of your palm.',
      'Confirm to announce the pause request.',
    ],
  },
  {
    id: 'thank_you',
    label: 'Thank you',
    spokenMessage: 'Thank you.',
    category: 'greeting',
    validationStatus: 'prototype',
    validationNote:
      'Prototype gesture (Two Fingers V-Sign). Validated ISL signs for Thank You move from the chin outward; single-hand landmarker tracks finger shape without face contact.',
    handPoseSummary: 'Index and middle fingers raised in a V, others curled',
    instructionSteps: [
      'Raise your index and middle fingers upright in a clear V shape.',
      'Curl your ring finger, pinky, and thumb inward.',
      'Wait for confirmation before HastaVani speaks.',
    ],
  },
  {
    id: 'water',
    label: 'Water',
    spokenMessage: 'I need water.',
    category: 'need',
    validationStatus: 'prototype',
    validationNote:
      'Prototype gesture (Three Fingers W-Shape). Chosen as an intuitive three-finger W cue because traditional ISL Water signs involve chin contact.',
    handPoseSummary: 'Index, middle, and ring fingers extended up; thumb and pinky curled',
    instructionSteps: [
      'Extend your index, middle, and ring fingers upward like a W.',
      'Keep your thumb and pinky finger tucked down.',
      'Confirm on screen to ask for water.',
    ],
  },
  {
    id: 'food',
    label: 'Food',
    spokenMessage: 'I need food.',
    category: 'need',
    validationStatus: 'isl_reference_adapted',
    validationNote:
      'Adapted from common Indian meal/eating hand posture (gathered fingertips) without requiring mouth proximity tracking.',
    handPoseSummary: 'Thumb, index, and middle fingertips pinched together; ring and pinky curled',
    instructionSteps: [
      'Bring the tips of your thumb, index, and middle fingers together in a neat pinch.',
      'Keep your ring and pinky fingers curled gently toward your palm.',
      'Hold steady so the camera can measure the fingertip pinch.',
    ],
  },
  {
    id: 'emergency',
    label: 'Emergency',
    spokenMessage: 'I need immediate assistance. Please help me.',
    category: 'urgent',
    validationStatus: 'prototype',
    validationNote:
      'Prototype alert pose (Thumb, Index, and Pinky extended). Speaks an urgent local request for help; does not dial emergency services automatically.',
    handPoseSummary: 'Thumb, index, and pinky fingers extended; middle and ring fingers curled',
    instructionSteps: [
      'Extend your thumb, index finger, and pinky finger outward.',
      'Fold your middle and ring fingers down toward your palm.',
      'Confirm the urgent message to speak it aloud immediately.',
    ],
  },
];

export const GESTURE_BY_ID = Object.fromEntries(
  GESTURE_LIBRARY.map((g) => [g.id, g])
) as Record<GestureDefinition['id'], GestureDefinition>;
