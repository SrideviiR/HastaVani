
# HastaVani

### Because Every Voice Deserves to Be Heard.

*Turning gestures into words, words into conversations, and conversations into independence.*

HastaVani is an accessible, bidirectional communication assistant designed to bridge the communication gap between speaking and non-speaking individuals through gesture recognition, speech technology, and visual communication.

---

## Problem Statement

Millions of people who cannot communicate effectively through speech face challenges in hospitals, educational institutions, workplaces, public services, and everyday interactions.

Communication becomes particularly difficult when the other person does not understand sign language or when an interpreter is unavailable.

Existing assistive solutions may depend on expensive hardware, paid services, continuous internet connectivity, or literacy skills.

HastaVani aims to reduce these barriers through an accessible, browser-based communication platform that requires no specialized hardware or paid API keys.

---

## Proposed Solution

HastaVani enables two-way communication through three complementary modes:

1. **Gesture-to-Voice:** Converts supported hand gestures into text and confirmed spoken messages.
2. **Voice-to-Visual:** Converts supported spoken questions into understandable visual response cards.
3. **Picture-Based Communication:** Enables communication through illustrated cards when camera, microphone, speech recognition, or literacy limitations create barriers.

The platform is designed for everyday communication, with healthcare interactions serving as a practical demonstration of its capabilities.

---

## Target Users

- Non-speaking individuals
- Individuals with speech impairments
- Deaf and hard-of-hearing individuals who benefit from visual communication
- Patients temporarily unable to speak
- Healthcare professionals and caregivers
- Teachers and educational institutions
- Public service and customer-facing professionals

---

## Key Features

### 1. Real-Time Gesture-to-Voice

Uses MediaPipe Hand Landmarker to detect 21 hand landmarks through a webcam.

The prototype supports 10 single-hand gestures:

- Hello
- Yes
- No
- Help
- Stop
- Thank you
- Water
- Food
- Pain
- Emergency

A temporal stabilization mechanism reduces accidental detections.

User confirmation is required before the recognized message is spoken aloud.

Unsupported gestures are rejected instead of producing fabricated predictions.

### 2. Voice-to-Visual Communication

Converts spoken questions into visual response options using browser speech recognition and local intent matching.

Supported healthcare examples include:

- Where does it hurt?
- When did the pain begin?
- How severe is the pain?
- Do you need help?

An interactive body pain diagram allows users to indicate pain locations without relying entirely on written or spoken communication.

A typed-input fallback is available when speech recognition is unsupported or microphone access is unavailable.

### 3. Voice Commands

Supports hands-free navigation through commands such as:

- Start a conversation
- Repeat the last message
- Speak slowly
- Change language
- Correct my response
- End conversation

Speech recognition pauses during speech synthesis to reduce audio feedback loops.

### 4. Quick Communication Cards

Provides illustrated communication cards for common needs:

- Pain
- Water
- Food
- Assistance
- Directions
- Restroom
- Yes
- No

These cards remain usable without camera or microphone access.

### 5. Emergency Assistance

Provides a confirmation-based emergency communication button that speaks:

"I need immediate assistance. Please help me."

This feature alerts nearby people through the device speaker. It does not contact emergency dispatch services.

### 6. Accessibility Controls

- Adjustable text size
- High contrast mode
- Adjustable speech speed
- Multilingual browser voice availability checks
- Visual gesture guide
- Picture-based communication

### 7. Privacy-Conscious Design

- No mandatory account registration
- No database required for the prototype
- Local hand-landmark processing
- Non-sensitive accessibility preferences stored locally
- Temporary session transcripts maintained in memory
- Session transcripts cleared when a conversation ends

Browser speech recognition may use an external speech-processing service depending on the browser.

---

## What Makes HastaVani Different?

HastaVani combines gesture recognition, speech interaction, visual responses, and accessible fallback mechanisms in one communication workspace.

Rather than depending entirely on a single recognition technology, it allows users to switch between gestures, speech, typed input, and picture cards.

The prototype prioritizes user confirmation, accessibility, transparent limitations, and operation without paid AI API keys.

---

## Quick Start — Docker (Recommended)

### Prerequisites

- Git
- Docker Desktop or Docker Engine
- Docker Compose
- A modern browser such as Google Chrome or Microsoft Edge

### Step 1: Clone the repository

```bash
git clone https://github.com/SrideviiR/HastaVani.git
cd HastaVani
```

### Step 2: Build and start the application

```bash
docker compose up --build
```

### Step 3: Open the application

Visit:

http://localhost:8080

The application starts without requiring:

- API keys
- A .env file
- Database configuration
- User accounts

Allow camera and microphone permissions when using the corresponding features.

An internet connection may be required for the initial hand-landmark model download and browser speech recognition.

### Step 4: Stop the application

```bash
docker compose down
```

---

## Local Development Setup

### Prerequisites

- Node.js 22.12 or later in the Node.js 22 series
- npm

Install dependencies:

```bash
npm install --legacy-peer-deps --include=optional
```

Start the development server:

```bash
npm run dev
```

Open:

http://localhost:3000

### Production Build

```bash
npm run build
npm run preview
```

Open the preview URL displayed in the terminal.

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19 |
| Programming Language | TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Hand Tracking | MediaPipe Hand Landmarker |
| Gesture Classification | Landmark geometry and rule-based classification |
| Intent Recognition | Local natural-language intent matching |
| Speech Recognition | Web Speech API |
| Text-to-Speech | SpeechSynthesis API |
| Local Preferences | localStorage |
| Containerization | Docker and Docker Compose |
| Production Server | Nginx |
| Testing | Node.js Test Runner and TypeScript |

---

## System Architecture

```text
                  HASTAVANI WEB APPLICATION
                             |
          +------------------+------------------+
          |                  |                  |
       Webcam            Microphone        Picture Cards
          |                  |                  |
       MediaPipe       Speech Recognition       |
          |                  |                  |
       Gesture          Local Intent            |
     Classification       Matching              |
          |                  |                  |
          +------------------+------------------+
                             |
                 Accessible Communication UI
                             |
                    User Confirmation
                     (when required)
                             |
                  Text / Visual / Speech Output
```

The application is served through Nginx inside a Docker container on port 8080.

---

## Core Logic Modules

### Gesture Classification

`src/utils/gestureClassifier.ts`

Handles:

- Hand landmark geometry
- Supported gesture classification
- Temporal stabilization
- Unsupported gesture rejection
- Frame brightness estimation

### Intent Matching

`src/utils/intentMatcher.ts`

Handles:

- Local natural-language matching
- Healthcare question recognition
- Voice command recognition
- Unsupported input handling

### Speech Services

`src/utils/speechService.ts`

Handles:

- Browser speech recognition
- Text-to-speech
- Speech capability detection
- Audio feedback-loop protection

### Accessibility Preferences

`src/utils/preferences.ts`

Handles local storage of non-sensitive accessibility preferences.

---

## External Dependencies and Fallback Strategy

| Dependency | Purpose | Fallback |
|---|---|---|
| MediaPipe | Hand landmark detection | Picture-based communication |
| MediaPipe model download | Initial hand tracking model loading | Picture cards and visual communication |
| Browser Speech Recognition | Speech-to-text | Typed input |
| Browser SpeechSynthesis | Spoken output | On-screen text and visual cards |
| Camera | Gesture input | Quick communication cards |
| Microphone | Spoken input | Typed input |

HastaVani does not require a paid generative AI API for its core prototype.

If a browser service becomes unavailable or changes its pricing or availability, the corresponding fallback communication mode remains available.

Future versions can evaluate alternative speech engines and locally bundled models.

---

## API Key Requirements

No secret API keys are required to start the application.

The application starts without:

- GEMINI_API_KEY
- APP_URL
- A .env file
- Database credentials

An `.env.example` file is included for reference.

The main communication interface remains accessible even when optional browser capabilities are unavailable.

---

## Testing and Validation

Run automated unit tests:

```bash
npx --yes tsx --test src/utils/gestureClassifier.test.ts src/utils/intentMatcher.test.ts
```

Run TypeScript verification:

```bash
npm run lint
```

Run production build verification:

```bash
npm run build
```

### Prototype Test Results

| Verification | Result |
|---|---|
| Gesture classification tests | Passed |
| Unsupported gesture rejection | Passed |
| Gesture stabilization | Passed |
| Brightness estimation | Passed |
| Voice command matching | Passed |
| Healthcare intent matching | Passed |
| Unsupported input handling | Passed |
| Total automated tests | 16/16 passed |
| TypeScript verification | Passed |
| Production build | Passed |
| Docker build and startup | Passed |
| Fresh repository clone and startup | Passed on development computer |
| npm dependency audit | 0 vulnerabilities reported at time of testing |

Automated test results verify the implemented test cases, not real-world gesture recognition accuracy or clinical effectiveness.

---

## Prototype Limitations

HastaVani is a working hackathon prototype, not a complete sign-language translation system or certified medical device.

- Supports 10 static single-hand gestures.
- Does not currently translate complete Indian Sign Language sentences.
- Prototype gestures and ISL-reference-adapted poses are labeled separately.
- Gesture recognition performance may vary with lighting, camera quality, and hand positioning.
- Speech recognition depends on browser support and may require internet access.
- The initial MediaPipe model download requires connectivity when the model is not cached.
- Available speech languages depend on installed browser and device voices.
- Emergency assistance provides local audio alerts only.
- Healthcare communication features do not provide medical diagnoses.

---

## Future Roadmap

- Expand the supported gesture vocabulary.
- Collaborate with Indian Sign Language experts.
- Support dynamic and two-handed gesture recognition.
- Improve regional language accessibility.
- Explore fully local speech recognition.
- Bundle models for improved offline operation.
- Conduct usability testing with intended users.
- Pilot the platform with hospitals, disability organizations, and educational institutions.
- Improve recognition accuracy based on real-world feedback.

---

## Social Impact

HastaVani aims to reduce communication barriers and improve independence, dignity, accessibility, and participation in everyday life.

The long-term vision is to make accessible communication available through ordinary devices without requiring expensive specialized hardware.

---

## Project Status

Working hackathon prototype developed for Round 2.

The current version focuses on demonstrating the core bidirectional communication workflow, accessible fallback modes, and reproducible startup instructions.

---

### HastaVani

**Every gesture matters. Every conversation matters. Every voice deserves to be heard.**
