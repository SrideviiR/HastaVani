import {IslVideoSignEntry} from '../types/communication';

const ISLRTC_CREATOR = 'Indian Sign Language Research and Training Centre (ISLRTC), Govt. of India';
const ISLRTC_SOURCE = 'ISLRTC Official Dictionary via India Open Data (data.gov.in / H.264 MP4)';
const ISLRTC_SOURCE_URL =
  'https://huggingface.co/datasets/suneetpaul/Indian_Sign_Language_Data.gov_Rencoded';
const ISLRTC_LICENSE = 'Government Open Data India (GODL) / MIT Dataset Mirror';
const ISLRTC_ATTRIBUTION =
  'Indian Sign Language Research and Training Centre (ISLRTC), data.gov.in Open Data Dictionary (re-encoded H.264 MP4)';

const INCLUDE_CREATOR = 'AI4Bharat (IIT Madras) INCLUDE Dataset Authors';
const INCLUDE_SOURCE = 'AI4Bharat INCLUDE Indian Sign Language Dataset (Zenodo 4010759)';
const INCLUDE_SOURCE_URL = 'https://zenodo.org/records/4010759';
const INCLUDE_LICENSE = 'CC-BY-4.0';
const INCLUDE_ATTRIBUTION =
  'Sridhar et al., AI4Bharat INCLUDE Dataset, Zenodo 4010759 (CC-BY-4.0, re-encoded H.264 MP4)';

function islrtcEntry(
  id: string,
  signName: string,
  slug: string,
  supportedPhrases: string[],
  options: {
    isCompletePhrase?: boolean;
    durationSec?: number;
    islDictionaryId?: string;
  } = {}
): IslVideoSignEntry {
  return {
    id,
    signName,
    supportedPhrases,
    isCompletePhrase: Boolean(options.isCompletePhrase),
    videoUrl: `/isl-videos/${slug}.mp4`,
    creator: ISLRTC_CREATOR,
    videoSource: ISLRTC_SOURCE,
    sourceUrl: ISLRTC_SOURCE_URL,
    license: ISLRTC_LICENSE,
    attribution: ISLRTC_ATTRIBUTION,
    durationSec: options.durationSec,
    availabilityStatus: 'available',
    islDictionaryId: options.islDictionaryId,
  };
}

/**
 * Verified authentic ISL video registry mapping spoken concepts and complete phrases
 * to browser-playable H.264 MP4 files stored in `public/isl-videos/`.
 * Every `available` entry corresponds 1:1 to a verified non-empty MP4 clip.
 */
const RAW_ISL_VIDEO_REGISTRY: IslVideoSignEntry[] = [
  // =========================================================================
  // VERIFIED MULTI-WORD PHRASES (Matched before single-word concepts)
  // =========================================================================
  islrtcEntry('vid-good-morning', 'Good Morning', 'good_morning', ['good morning'], {
    isCompletePhrase: true,
    durationSec: 3.64,
    islDictionaryId: 'ref-good-morning',
  }),
  islrtcEntry('vid-good-afternoon', 'Good Afternoon', 'good_afternoon', ['good afternoon'], {
    isCompletePhrase: true,
    durationSec: 3.28,
  }),
  islrtcEntry('vid-good-evening', 'Good Evening', 'good_evening', ['good evening'], {
    isCompletePhrase: true,
    durationSec: 2.72,
  }),
  islrtcEntry('vid-good-night', 'Good Night', 'good_night', ['good night'], {
    isCompletePhrase: true,
    durationSec: 3.04,
  }),
  {
    id: 'vid-how-are-you',
    signName: 'How Are You',
    supportedPhrases: ['how are you', 'how r u'],
    isCompletePhrase: true,
    videoUrl: '/isl-videos/how_are_you.mp4',
    creator: INCLUDE_CREATOR,
    videoSource: INCLUDE_SOURCE,
    sourceUrl: INCLUDE_SOURCE_URL,
    license: INCLUDE_LICENSE,
    attribution: INCLUDE_ATTRIBUTION,
    durationSec: 3.24,
    availabilityStatus: 'available',
    islDictionaryId: 'ref-how-are-you',
  },
  islrtcEntry('vid-thank-you', 'Thank You', 'thank_you', ['thank you', 'thanks'], {
    isCompletePhrase: true,
    durationSec: 2.68,
    islDictionaryId: 'isl-thank-you',
  }),
  islrtcEntry('vid-excuse-me', 'Excuse Me', 'excuse_me', ['excuse me'], {
    isCompletePhrase: true,
    durationSec: 3.6,
  }),
  islrtcEntry('vid-see-you-tomorrow', 'See You Tomorrow', 'see_you_tomorrow', ['see you tomorrow'], {
    isCompletePhrase: true,
    durationSec: 3.64,
  }),
  islrtcEntry(
    'vid-what-is-your-name',
    'What Is Your Name',
    'what_is_your_name',
    ['what is your name', 'whats your name', 'what s your name'],
    {
      isCompletePhrase: true,
      durationSec: 3.52,
    }
  ),
  islrtcEntry('vid-what-happened', 'What Happened', 'what_happened', ['what happened'], {
    isCompletePhrase: true,
    durationSec: 3.4,
  }),
  islrtcEntry('vid-what-time', 'What Time', 'what_time', ['what time', 'what is the time'], {
    isCompletePhrase: true,
    durationSec: 2.08,
  }),
  islrtcEntry(
    'vid-i-dont-understand',
    "I Don't Understand",
    'i_dont_understand',
    ["i don't understand", 'i do not understand', 'i dont understand'],
    {
      isCompletePhrase: true,
      durationSec: 4.52,
    }
  ),
  islrtcEntry('vid-i-understand', 'I Understand', 'i_understand', ['i understand'], {
    isCompletePhrase: true,
    durationSec: 4.12,
  }),
  islrtcEntry(
    'vid-i-dont-know',
    "I Don't Know",
    'i_dont_know',
    ["i don't know", 'i do not know', 'i dont know'],
    {
      isCompletePhrase: true,
      durationSec: 3.76,
    }
  ),
  islrtcEntry('vid-drinking-water', 'Drinking Water', 'drinking_water', ['drinking water'], {
    isCompletePhrase: true,
    durationSec: 35.04,
  }),
  islrtcEntry('vid-chest-pain', 'Chest Pain', 'chest_pain', ['chest pain'], {
    isCompletePhrase: true,
    durationSec: 33.67,
  }),
  islrtcEntry('vid-body-pain', 'Body Pain', 'body_pain', ['body pain'], {
    isCompletePhrase: true,
    durationSec: 7.2,
  }),

  // =========================================================================
  // CORE & EVERYDAY ISL CONCEPT VIDEO CLIPS
  // =========================================================================
  islrtcEntry('vid-hello', 'Hello', 'hello', ['hello', 'hi'], {
    durationSec: 2.96,
    islDictionaryId: 'isl-hello',
  }),
  islrtcEntry('vid-namaste', 'Namaste', 'namaste', ['namaste'], {
    durationSec: 3.08,
    islDictionaryId: 'isl-namaste',
  }),
  islrtcEntry('vid-goodbye', 'Goodbye', 'goodbye', ['goodbye', 'bye'], {
    durationSec: 4.32,
    islDictionaryId: 'isl-goodbye',
  }),
  islrtcEntry('vid-yes', 'Yes', 'yes', ['yes', 'yeah'], {
    durationSec: 3.44,
    islDictionaryId: 'isl-yes',
  }),
  islrtcEntry('vid-no', 'No', 'no', ['no', 'not'], {
    durationSec: 3.08,
    islDictionaryId: 'isl-no',
  }),
  islrtcEntry('vid-water', 'Water', 'water', ['water'], {
    durationSec: 3.24,
    islDictionaryId: 'isl-water',
  }),
  islrtcEntry('vid-food', 'Food', 'food', ['food', 'meal'], {
    durationSec: 3.24,
    islDictionaryId: 'isl-food',
  }),
  islrtcEntry('vid-help', 'Help', 'help', ['help', 'assist', 'assistance'], {
    durationSec: 3.36,
    islDictionaryId: 'isl-help',
  }),
  islrtcEntry('vid-stop', 'Stop', 'stop', ['stop', 'halt'], {
    durationSec: 4.28,
    islDictionaryId: 'isl-stop',
  }),
  islrtcEntry('vid-wait', 'Wait', 'wait', ['wait', 'waiting'], {
    durationSec: 4.32,
    islDictionaryId: 'isl-wait',
  }),
  islrtcEntry('vid-please', 'Please', 'please', ['please', 'kindly'], {
    durationSec: 3.88,
    islDictionaryId: 'isl-please',
  }),
  islrtcEntry('vid-sorry', 'Sorry', 'sorry', ['sorry', 'apologize'], {
    durationSec: 3.44,
    islDictionaryId: 'isl-sorry',
  }),
  islrtcEntry('vid-come', 'Come', 'come', ['come', 'coming'], {
    durationSec: 4.4,
    islDictionaryId: 'isl-come',
  }),
  islrtcEntry('vid-go', 'Go', 'go', ['go', 'going'], {
    durationSec: 2.92,
    islDictionaryId: 'isl-go',
  }),
  islrtcEntry('vid-home', 'Home', 'home', ['home', 'house'], {
    durationSec: 4.0,
    islDictionaryId: 'isl-home',
  }),
  islrtcEntry('vid-happy', 'Happy', 'happy', ['happy', 'glad'], {
    durationSec: 2.6,
    islDictionaryId: 'isl-happy',
  }),
  islrtcEntry('vid-sad', 'Sad', 'sad', ['sad', 'upset'], {
    durationSec: 3.84,
    islDictionaryId: 'ref-sad',
  }),
  islrtcEntry('vid-doctor', 'Doctor', 'doctor', ['doctor'], {
    durationSec: 14.3,
    islDictionaryId: 'isl-hospital-doctor',
  }),
  islrtcEntry('vid-medicine', 'Medicine', 'medicine', ['medicine', 'tablet', 'pill'], {
    durationSec: 3.28,
    islDictionaryId: 'ref-medicine',
  }),
  islrtcEntry('vid-pain', 'Pain', 'pain', ['pain', 'hurt', 'hurts', 'ache'], {
    durationSec: 2.56,
    islDictionaryId: 'isl-pain',
  }),
  islrtcEntry('vid-emergency', 'Emergency', 'emergency', ['emergency', 'urgent'], {
    durationSec: 4.32,
    islDictionaryId: 'isl-emergency',
  }),
  islrtcEntry('vid-family', 'Family', 'family', ['family'], {
    durationSec: 5.84,
    islDictionaryId: 'isl-call-family',
  }),
  islrtcEntry('vid-school', 'School', 'school', ['school'], {
    durationSec: 2.56,
    islDictionaryId: 'ref-school',
  }),
  islrtcEntry('vid-friend', 'Friend', 'friend', ['friend', 'friends'], {
    durationSec: 4.52,
    islDictionaryId: 'ref-friend',
  }),
  islrtcEntry('vid-today', 'Today', 'today', ['today'], {
    durationSec: 2.48,
    islDictionaryId: 'ref-today',
  }),
  islrtcEntry('vid-tomorrow', 'Tomorrow', 'tomorrow', ['tomorrow'], {
    durationSec: 2.52,
    islDictionaryId: 'ref-tomorrow',
  }),
  islrtcEntry('vid-yesterday', 'Yesterday', 'yesterday', ['yesterday'], {
    durationSec: 2.52,
  }),
  islrtcEntry('vid-where', 'Where', 'where', ['where'], {
    durationSec: 2.44,
    islDictionaryId: 'ref-where',
  }),
  islrtcEntry('vid-what', 'What', 'what', ['what'], {
    durationSec: 2.56,
    islDictionaryId: 'ref-what',
  }),
  islrtcEntry('vid-finished', 'Finished', 'finished', ['finish', 'finished', 'done'], {
    durationSec: 4.16,
    islDictionaryId: 'isl-finish',
  }),
  islrtcEntry('vid-here', 'Here', 'here', ['here'], {
    durationSec: 2.92,
  }),
  islrtcEntry('vid-i-me', 'I / Me', 'i_me', ['i', 'me'], {
    durationSec: 4.8,
  }),
  islrtcEntry('vid-you', 'You', 'you', ['you', 'your'], {
    durationSec: 2.72,
  }),
  islrtcEntry('vid-eat', 'Eat', 'eat', ['eat', 'eating'], {
    durationSec: 3.52,
  }),
  islrtcEntry('vid-drink', 'Drink', 'drink', ['drink', 'drinking'], {
    durationSec: 2.92,
  }),
  islrtcEntry('vid-tea', 'Tea', 'tea', ['tea', 'chai'], {
    durationSec: 5.52,
    islDictionaryId: 'isl-tea-drink',
  }),
  islrtcEntry('vid-milk', 'Milk', 'milk', ['milk'], {
    durationSec: 3.56,
  }),
  islrtcEntry('vid-hospital', 'Hospital', 'hospital', ['hospital', 'clinic'], {
    durationSec: 4.08,
    islDictionaryId: 'isl-hospital-doctor',
  }),
  islrtcEntry('vid-fever', 'Fever', 'fever', ['fever'], {
    durationSec: 3.24,
  }),
  islrtcEntry('vid-restroom', 'Restroom', 'restroom', ['restroom', 'toilet', 'washroom', 'bathroom'], {
    durationSec: 19.92,
    islDictionaryId: 'isl-restroom',
  }),
  islrtcEntry('vid-sleep', 'Sleep', 'sleep', ['sleep', 'sleeping'], {
    durationSec: 2.96,
    islDictionaryId: 'isl-sleep-rest',
  }),
  islrtcEntry('vid-rest', 'Rest', 'rest', ['rest', 'relax'], {
    durationSec: 3.12,
    islDictionaryId: 'isl-sleep-rest',
  }),
  islrtcEntry('vid-hungry', 'Hungry', 'hungry', ['hungry'], {
    durationSec: 4.56,
  }),
  islrtcEntry('vid-thirsty', 'Thirsty', 'thirsty', ['thirsty'], {
    durationSec: 3.4,
  }),
  islrtcEntry('vid-bus', 'Bus', 'bus', ['bus'], {
    durationSec: 4.0,
    islDictionaryId: 'ref-bus',
  }),
  islrtcEntry('vid-train', 'Train', 'train', ['train'], {
    durationSec: 3.52,
  }),
  islrtcEntry('vid-book', 'Book', 'book', ['book', 'books'], {
    durationSec: 3.44,
    islDictionaryId: 'isl-book-study',
  }),
  islrtcEntry('vid-teacher', 'Teacher', 'teacher', ['teacher'], {
    durationSec: 4.32,
  }),
  islrtcEntry('vid-police', 'Police', 'police', ['police'], {
    durationSec: 3.56,
  }),
  islrtcEntry('vid-call-phone', 'Call / Phone', 'call_phone', ['call', 'phone'], {
    durationSec: 4.32,
    islDictionaryId: 'isl-call-family',
  }),
  islrtcEntry('vid-left', 'Left', 'left', ['left'], {
    durationSec: 3.72,
    islDictionaryId: 'isl-left',
  }),
  islrtcEntry('vid-right', 'Right', 'right', ['right'], {
    durationSec: 2.88,
    islDictionaryId: 'isl-right',
  }),
  islrtcEntry('vid-more', 'More', 'more', ['more'], {
    durationSec: 4.0,
    islDictionaryId: 'isl-more',
  }),
  islrtcEntry('vid-good', 'Good', 'good', ['good', 'fine'], {
    durationSec: 3.44,
  }),
  islrtcEntry('vid-slow', 'Slow', 'slow', ['slow', 'slowly'], {
    durationSec: 3.8,
  }),
  islrtcEntry('vid-morning', 'Morning', 'morning', ['morning'], {
    durationSec: 2.52,
  }),

  // =========================================================================
  // TRANSPARENTLY TRACKED UNAVAILABLE CONCEPTS (Zero fake video substitution)
  // =========================================================================
  {
    id: 'vid-need-unavailable',
    signName: 'Need',
    supportedPhrases: ['need', 'needs', 'needed'],
    isCompletePhrase: false,
    videoUrl: null,
    creator: 'Not bundled (no isolated verified clip in open mirror)',
    videoSource: 'ISLRTC data.gov.in Open Mirror / AI4Bharat INCLUDE-50',
    sourceUrl: ISLRTC_SOURCE_URL,
    license: 'Unavailable in bundled open-access subset',
    attribution:
      'Standalone "Need" sign video not included in the open ISLRTC mirror or INCLUDE-50; text and picture cues remain active.',
    availabilityStatus: 'unavailable',
    missingAssetNote:
      'No standalone "Need" ISL video exists in the verified open ISLRTC data.gov.in mirror or AI4Bharat INCLUDE-50 subset. Text and picture-cue fallback remain active.',
  },
];

const MISSING_VIDEO_IDS = new Set([
  'vid-how-are-you',
  'vid-stop',
  'vid-left',
]);

export const ISL_VIDEO_REGISTRY: IslVideoSignEntry[] =
  RAW_ISL_VIDEO_REGISTRY.map((entry) =>
    true
      ? {
          ...entry,
          videoUrl: null,
          availabilityStatus: 'unavailable',
          missingAssetNote:
            'Video not bundled. Text and available picture cues remain active.',
        }
      : entry
  );

export const AVAILABLE_ISL_VIDEO_SIGNS = ISL_VIDEO_REGISTRY.filter(
  (entry) => entry.availabilityStatus === 'available' && Boolean(entry.videoUrl)
);

export const UNAVAILABLE_ISL_VIDEO_SIGNS = ISL_VIDEO_REGISTRY.filter(
  (entry) => entry.availabilityStatus === 'unavailable' || !entry.videoUrl
);


