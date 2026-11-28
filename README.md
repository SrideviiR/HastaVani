# HastaVani
### Because Every Voice Deserves to Be Heard

HastaVani is an accessibility-focused, bidirectional communication platform designed to bridge communication barriers between people with speech or hearing impairments and speaking individuals.

It combines camera-based gesture recognition, speech recognition, text-to-speech, visual communication and Indian Sign Language (ISL) video playback within a unified interface.

## Key Features

### 1. Gesture-to-Voice Communication
- Real-time camera-based hand landmark detection.
- 30 rule-based gesture recognition classes.
- Single-hand, two-hand, dynamic and body-relative gesture recognition.
- Gesture-to-text and text-to-speech conversion.
- Confidence filtering and user confirmation.

### 2. Speech-to-Sign Communication
- Microphone-based speech-to-text conversion.
- Typed text input as an alternative.
- Complete original sentence preservation.
- Sequential playback of supported sign video clips.
- Complete phrase matching where available.
- Text and picture fallbacks for unsupported concepts.

The local development version contains 70 sign video files. Public distribution of third-party video assets is subject to applicable permissions.

### 3. Bidirectional Conversation
- Unified communication workspace.
- Conversation between signing and speaking individuals.
- Conversation history within the active session.
- Quick replies and visual communication cards.

### 4. Intelligent Communication Modes
- Everyday Mode for general conversations.
- Clinical Mode for healthcare-related communication.
- Explicit Command Mode for voice-controlled navigation.

### 5. Accessibility
- Adjustable text size.
- High-contrast interface.
- Adjustable speech speed.
- Picture-based communication.
- Typed input when microphone access is unavailable.

### 6. Emergency Assistance
An emergency button generates an audible request for immediate assistance through the device speaker.

It does not contact emergency services automatically.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Application logic |
| Vite | Development and production builds |
| Tailwind CSS | Responsive styling |
| MediaPipe | Hand and pose landmark detection |
| Web Speech API | Speech recognition and synthesis |
| ONNX Runtime | Optional future trained-model inference |
| Docker | Containerized application deployment |
| Nginx | Production web server |
| Vercel | Web deployment |

## System Architecture

**Gesture-to-Voice**

Camera → MediaPipe Landmarks → Gesture Classifier → User Confirmation → Text → Speech

**Speech-to-Sign**

Microphone or Typed Input → Text Processing → Phrase and Concept Matching → Available Sign Videos → Visual Fallback

## Getting Started

### Option 1: Docker (Recommended)

Prerequisites:
- Git
- Docker Desktop

Clone the repository:

```bash
git clone https://github.com/SrideviiR/HastaVani.git
cd HastaVani
```

Build and start the application:

```bash
docker compose up -d --build
```

Open:

http://localhost:8080

No mandatory API keys or secret environment variables are required for the core application.

Stop the application:

```bash
docker compose down
```

### Option 2: Local Development

Prerequisites:
- Node.js 22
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

## Testing and Validation

The local development version successfully passed all 38 automated tests.

```bash
npx --yes tsx --test src/utils/*.test.ts
```

Additional validation:

```bash
npm run lint
npm run build
```

Local validation results:

- Automated tests: 38/38 passed.
- TypeScript checks: Passed.
- Production build: Passed.
- Docker build: Passed.
- Local Docker application testing: Passed.

These tests validate software behaviour and synthetic gesture inputs. They do not establish real-world ISL recognition accuracy.

## Dependencies and Fallbacks

- Speech recognition works primarily in supported Chromium-based browsers and may require internet connectivity.
- Typed input remains available when speech recognition fails.
- MediaPipe model files may require an initial internet connection.
- Picture-based communication remains available when camera or model access fails.
- No mandatory paid AI API is required.
- Optional ONNX training and inference infrastructure is included. Trained model weights are not currently bundled.

## Video Assets and Attribution

Third-party Indian Sign Language video materials are attributed to the Indian Sign Language Research and Training Centre (ISLRTC) and their respective dataset sources.

Source documentation:

- `docs/VIDEO_ATTRIBUTION.md`
- `docs/video-sources.txt`

The local development library contains 70 video files, of which 69 have recorded source URLs. The remaining clip's provenance requires confirmation.

Third-party video redistribution permissions remain under review. Only assets with appropriate permissions should be publicly distributed.

## Current Limitations

- HastaVani is a functional hackathon prototype.
- Gesture recognition currently supports a limited rule-based vocabulary, including prototype gestures.
- Sign video sequencing provides phrase-level and concept-level assistance, not unrestricted grammatical ISL translation.
- Need, How Are You, Stop and Left currently lack corresponding local playback assets.
- Real-world validation with qualified ISL users is required.
- HastaVani does not replace professional interpreters, medical professionals or emergency services.

## Future Roadmap

- Expand the ISL vocabulary with appropriately licensed datasets.
- Train and evaluate a sequence-based recognition model.
- Collaborate with Deaf communities and qualified ISL professionals.
- Improve multilingual communication.
- Expand offline functionality.
- Conduct accessibility and real-world usability testing.

## Our Vision

HastaVani aims to make everyday communication more accessible, independent and inclusive across healthcare, education, workplaces, public services and personal interactions.

**Communication should be a right, not a barrier.**