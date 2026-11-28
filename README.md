# HastaVani

**Because Every Voice Deserves to Be Heard.**

*Turning gestures into words, words into conversations, and conversations into independence.*

---

## Problem Statement

Non-speaking individuals—including people who are deaf, hard of hearing, speech-impaired, or temporarily unable to speak during medical care—frequently face communication barriers when interacting with doctors, caregivers, and everyday companions who do not understand sign language. Existing assistive tools often require expensive hardware, cloud accounts, paid API keys, or persistent internet access, and many fail to support fast, two-way medical conversations with clear confirmation before speaking.

## Proposed Solution

**HastaVani** is an accessible, privacy-first, mobile-first bidirectional communication assistant built around **Everyday Access for All**. It connects non-speaking and speaking participants face-to-face in a unified web workspace:

- **Gesture-to-Voice** translates supported single-hand gestures detected locally via webcam into confirmed spoken speech.
- **Voice-to-Visual** converts a speaking participant's questions into illustrated visual response cards and an interactive body pain diagram.
- **Offline Picture Cards & Accessibility Controls** ensure reliable communication even without a camera, microphone, or internet connection.

---

## Key Features

- **Zero-Key Startup**: Builds and launches immediately with no `.env` file, `GEMINI_API_KEY`, `APP_URL`, database, or login required.
- **Real-Time Gesture Detection (MediaPipe Hand Landmarker)**: Uses `@mediapipe/tasks-vision` 21-point hand landmarks in the browser to detect 10 supported single-hand gestures (`Hello`, `Yes`, `No`, `Help`, `Stop`, `Thank you`, `Water`, `Food`, `Pain`, `Emergency`). Always requires user confirmation before speaking aloud and never fabricates unrecognized gestures.
- **Voice-to-Visual & Doctor–Patient Workflow**: Captures spoken questions via browser `SpeechRecognition` (with a built-in typed speech fallback) and matches natural phrasing locally for clinical questions such as *"When did the pain begin?"*, *"Where does it hurt?"*, *"How severe is the pain?"*, and *"Do you need help?"*. Automatically pauses recognition during `SpeechSynthesis` to prevent audio feedback loops.
- **Voice Commands**: Supports *"Start a conversation"*, *"Repeat the last message"*, *"Speak slowly"*, *"Change language"*, *"Correct my response"*, and *"End conversation"*.
- **Quick Communication & Emergency Alert**: Offline-capable illustrated cards (`Pain`, `Water`, `Food`, `Assistance`, `Directions`, `Restroom`, `Yes`, `No`) plus a confirmation-gated Emergency button speaking *"I need immediate assistance. Please help me."* (local device audio only; does not dial emergency services).
- **Supported Sign Guide & Honest Labeling**: Visual hand-pose diagrams and instructions clearly distinguishing **Prototype Gestures** from **ISL-Reference Adapted** poses.
- **Accessibility & Privacy**: Text scaling (`Standard`, `Large`, `Extra Large`), High Contrast mode, adjustable speech speed, multilingual browser voice status checks, non-sensitive preferences in `localStorage`, and automatic clearing of temporary session transcripts when a conversation ends.

---

## Technology Stack

- **Frontend Framework**: React 19, TypeScript, Vite 8
- **Styling & Icons**: Tailwind CSS v4, Lucide React
- **Hand Landmark Vision**: `@mediapipe/tasks-vision` (local WASM runtime served from `/mediapipe/wasm`)
- **Browser Speech APIs**: Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` and `SpeechSynthesis`)
- **Container & Serving**: Multi-stage Docker (`node:22-alpine` builder + `nginx:alpine` production server on port `8080`)
- **Testing**: Node.js built-in test runner (`node:test` + `tsx`) and TypeScript compiler (`tsc --noEmit`)

---

## System Architecture

```text
+-------------------------------------------------------------------+
|                        HastaVani Web Client                       |
|                                                                   |
|  [Webcam Stream] ---> MediaPipe HandLandmarker (/mediapipe/wasm)  |
|                              |                                    |
|                              v                                    |
|                 src/utils/gestureClassifier.ts                    |
|          (21-landmark geometry + temporal stabilizer)             |
|                              |                                    |
|                              v                                    |
|                 User Confirmation & Body Map UI                   |
|                              |                                    |
|                              v                                    |
|  [Microphone] ------> SpeechRecognition ---> intentMatcher.ts     |
|  (or Text Fallback)      (paused during         |                 |
|                           SpeechSynthesis)      v                 |
|                              |         Visual Response Cards      |
|                              v                  |                 |
|                        SpeechSynthesis <--------+                 |
|                                                                   |
|  Preferences (non-sensitive only) -> localStorage (preferences.ts)|
|  Session Transcript -> In-memory state (cleared on End Session)   |
+-------------------------------------------------------------------+
                               |
                Served statically via Nginx (:8080)
```

### Core Logic Modules

- `src/utils/gestureClassifier.ts` — Scale-invariant 21-landmark classifier, `GestureStabilizer`, and frame brightness check (`estimateImageLuminance`)
- `src/utils/intentMatcher.ts` — Local natural-language intent matcher for voice commands and doctor–patient questions
- `src/utils/speechService.ts` — `SpeechSynthesis` and `SpeechRecognition` wrapper with feedback-loop protection and browser capability detection
- `src/utils/preferences.ts` — `localStorage` persistence strictly for non-sensitive accessibility preferences

---

## Installation Instructions

### Prerequisites

- Node.js 20+ (Node 22 recommended) and `npm`
- Optional for containerized execution: Docker & Docker Compose v2

### Local Development Setup

```bash
npm install --legacy-peer-deps
npm run dev
```

The development server runs at `http://localhost:3000`.

### Production Build Preview

```bash
npm run build
npm run preview
```

---

## Docker Execution Instructions

Run the containerized application with a single command (no `.env` file or API keys needed):

```bash
docker compose up --build
```

Once the container starts, open the application at:

**Application URL:** `http://localhost:8080`

To stop the container:

```bash
docker compose down
```

---

## API Key Requirements and Limitations

### API Key Requirements

- **None required.** HastaVani starts, builds, and runs all core features—gesture detection, local intent matching, visual response cards, quick communication cards, accessibility settings, and browser text-to-speech—without `GEMINI_API_KEY`, `APP_URL`, or any `.env` file.
- No external AI API calls are made at runtime, and no fake AI-generated results are ever displayed.

### Browser & Prototype Limitations

- **Supported Gestures vs. Full ISL**: Detects 10 static single-hand poses; full Indian Sign Language (ISL) involves two-handed motion, facial grammar, and spatial body cues. Prototype gestures are explicitly labeled rather than falsely presented as official ISL.
- **Browser Speech Recognition**: Live `SpeechRecognition` is supported primarily in Chromium-based browsers (Chrome, Edge). In browsers without `SpeechRecognition` or when microphone access is denied, the built-in spoken-phrase text input provides full access to Voice-to-Visual cards and commands.
- **Offline Model Loading**: Core UI, Quick Cards, Sign Guide, and MediaPipe WASM files are bundled locally. On first load, MediaPipe fetches `hand_landmarker.task` from Google MediaPipe storage; if offline and uncached, HastaVani displays a clear notice and keeps picture-based communication active.
- **Emergency Button**: Speaks *"I need immediate assistance. Please help me."* through the device speaker to alert people nearby; it does **not** contact emergency dispatch services.

---

## Testing

Run unit tests for the gesture classifier and local intent matcher:

```bash
npx --yes tsx --test src/utils/gestureClassifier.test.ts src/utils/intentMatcher.test.ts
```

Run TypeScript type-checking and production build verification:

```bash
npm run lint
npm run build
```
