import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import {FilesetResolver, HandLandmarker} from '@mediapipe/tasks-vision';
import {GESTURE_BY_ID} from '../data/gestures';
import {
  BODY_PART_OPTIONS,
  EMERGENCY_MESSAGE,
  QUICK_COMMUNICATION_CARDS,
} from '../data/quickCards';
import {SUPPORTED_LANGUAGES} from '../data/visualResponses';
import {
  AccessibilityPreferences,
  BodyPartId,
  ConversationMessage,
  GestureId,
  IntentMatchResult,
  LandmarkPoint,
  PendingConfirmation,
  QuickCardItem,
  VisualResponseOption,
  WorkspaceState,
} from '../types/communication';
import {
  classifyHandLandmarks,
  estimateImageLuminance,
  GestureStabilizer,
} from '../utils/gestureClassifier';
import {matchSpokenInput} from '../utils/intentMatcher';
import {
  createSpeechRecognizer,
  getSpeechCapabilities,
  speakText,
  SpeechRecognitionInstanceLike,
  stopSpeaking,
} from '../utils/speechService';
import {
  BodyMapSelector,
  GesturePoseIllustration,
  QuickCardBadge,
  VisualOptionIllustration,
} from './Illustrations';

interface ConversationWorkspaceProps {
  preferences: AccessibilityPreferences;
  initialFocus?: 'gesture' | 'voice';
  onUpdatePreferences: (next: AccessibilityPreferences) => void;
  onEndConversation: (spokenByVoiceCommand?: boolean) => void;
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const HAND_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export const ConversationWorkspace: React.FC<ConversationWorkspaceProps> = ({
  preferences,
  initialFocus,
  onUpdatePreferences,
  onEndConversation,
}) => {
  const [workspaceState, setWorkspaceState] = useState<WorkspaceState>('ready');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [activeIntent, setActiveIntent] = useState<IntentMatchResult | null>(null);
  const [statusBanner, setStatusBanner] = useState<string>(
    initialFocus === 'voice'
      ? 'Ready for spoken questions or voice commands.'
      : 'Ready. Hold a supported gesture in front of the camera or tap a communication card.'
  );

  // Camera & MediaPipe state
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');
  const [gestureHint, setGestureHint] = useState<string>('Show one hand clearly inside the frame.');
  const [detectProgress, setDetectProgress] = useState<number>(0);
  const [lowLightWarning, setLowLightWarning] = useState<boolean>(false);

  // Speech Recognition state
  const [micActive, setMicActive] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [manualSpeechInput, setManualSpeechInput] = useState<string>('');
  const [lastSpokenText, setLastSpokenText] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const stabilizerRef = useRef<GestureStabilizer>(
    new GestureStabilizer({requiredFrames: 6, unrecognizedThresholdFrames: 15})
  );

  const recognizerRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const shouldResumeMicRef = useRef<boolean>(false);
  const pendingRef = useRef<PendingConfirmation | null>(null);
  const workspaceStateRef = useRef<WorkspaceState>('ready');

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    workspaceStateRef.current = workspaceState;
  }, [workspaceState]);

  const appendMessage = useCallback(
    (speaker: ConversationMessage['speaker'], text: string, sourceLabel: string) => {
      const now = new Date();
      const timestamp = now.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          text,
          sourceLabel,
          timestamp,
          languageCode: preferences.language,
        },
      ]);
    },
    [preferences.language]
  );

  const speakWithLoopProtection = useCallback(
    (text: string, onDone?: () => void) => {
      // Pause speech recognition while SpeechSynthesis is active
      if (recognizerRef.current && micActive) {
        shouldResumeMicRef.current = true;
        try {
          recognizerRef.current.stop();
        } catch {
          // Ignore
        }
      }

      setWorkspaceState('speaking');
      setLastSpokenText(text);

      speakText(text, {
        lang: preferences.language,
        rate: preferences.speechRate,
        onEnd: () => {
          setWorkspaceState(pendingRef.current ? 'awaiting_confirmation' : shouldResumeMicRef.current ? 'listening' : 'ready');
          if (shouldResumeMicRef.current && recognizerRef.current) {
            shouldResumeMicRef.current = false;
            window.setTimeout(() => {
              try {
                recognizerRef.current?.start();
              } catch {
                // Ignore if already started
              }
            }, 250);
          }
          onDone?.();
        },
        onError: () => {
          setWorkspaceState(pendingRef.current ? 'awaiting_confirmation' : 'ready');
          onDone?.();
        },
      });
    },
    [micActive, preferences.language, preferences.speechRate]
  );

  const queueConfirmation = useCallback(
    (item: PendingConfirmation) => {
      setPending(item);
      setWorkspaceState('awaiting_confirmation');
      setStatusBanner(`Awaiting confirmation for "${item.label}". Review and confirm before speaking.`);
    },
    []
  );

  const handleConfirmPending = () => {
    if (!pending) return;
    const textToSpeak = pending.refinedMessage;
    const label = pending.source === 'gesture' ? `Gesture (${pending.label})` : pending.label;
    setPending(null);
    setActiveIntent(null);
    stabilizerRef.current.reset();
    appendMessage('patient', textToSpeak, label);
    setStatusBanner(`Confirmed and speaking: "${textToSpeak}"`);
    speakWithLoopProtection(textToSpeak);
  };

  const handleRejectPending = () => {
    setPending(null);
    stabilizerRef.current.reset();
    setWorkspaceState(micActive ? 'listening' : 'ready');
    setStatusBanner('Interpretation cleared. Try the gesture again or select a card.');
  };

  const handleSelectBodyPart = (partId: BodyPartId) => {
    const part = BODY_PART_OPTIONS.find((p) => p.id === partId);
    if (!part) return;

    if (pending) {
      setPending({
        ...pending,
        bodyPart: partId,
        refinedMessage: part.spokenMessage,
      });
      setStatusBanner(`Selected ${part.label}. Confirm to speak "${part.spokenMessage}".`);
    } else {
      queueConfirmation({
        id: `body-${partId}-${Date.now()}`,
        source: 'visual_response',
        label: `Pain Location: ${part.label}`,
        baseMessage: part.spokenMessage,
        refinedMessage: part.spokenMessage,
        bodyPart: partId,
      });
    }
  };

  const handleSelectQuickCard = (card: QuickCardItem) => {
    queueConfirmation({
      id: `card-${card.id}-${Date.now()}`,
      source: 'card',
      label: card.label,
      baseMessage: card.spokenMessage,
      refinedMessage: card.spokenMessage,
      needsBodyPart: card.needsBodyPart,
    });
  };

  const handleSelectVisualOption = (option: VisualResponseOption) => {
    queueConfirmation({
      id: `resp-${option.id}-${Date.now()}`,
      source: 'visual_response',
      label: option.label,
      baseMessage: option.spokenMessage,
      refinedMessage: option.spokenMessage,
    });
  };

  const handleEmergencyTrigger = () => {
    queueConfirmation({
      id: `emergency-${Date.now()}`,
      source: 'card',
      label: 'Emergency Alert',
      baseMessage: EMERGENCY_MESSAGE,
      refinedMessage: EMERGENCY_MESSAGE,
      confidenceNote: 'Speaks aloud locally on your device. Does not call emergency services.',
    });
  };

  const processSpokenPhrase = useCallback(
    (phrase: string, confidence: number = 0.95) => {
      setLastTranscript(phrase);
      setInterimTranscript('');
      const match = matchSpokenInput(phrase, confidence);

      if (match.kind === 'unclear') {
        setStatusBanner(match.helperText || 'Speech was unclear. Please repeat.');
        setActiveIntent(match);
        return;
      }

      if (match.kind === 'command') {
        switch (match.commandId) {
          case 'end_conversation': {
            appendMessage('companion', phrase, 'Voice Command');
            setStatusBanner('Voice command recognized: Ending conversation.');
            speakText('Ending conversation. Temporary session data cleared.', {
              lang: preferences.language,
              rate: preferences.speechRate,
              onEnd: () => onEndConversation(true),
              onError: () => onEndConversation(true),
            });
            return;
          }
          case 'repeat_last': {
            const lastMsg = lastSpokenText || [...messages].reverse().find((m) => m.speaker === 'patient')?.text;
            if (lastMsg) {
              setStatusBanner(`Voice command: Replaying "${lastMsg}"`);
              speakWithLoopProtection(lastMsg);
            } else {
              setStatusBanner('No spoken message yet in this session to replay.');
              speakWithLoopProtection('There is no previous message to repeat yet.');
            }
            return;
          }
          case 'speak_slowly': {
            const slower = Math.max(0.65, Number((preferences.speechRate - 0.2).toFixed(2)));
            onUpdatePreferences({...preferences, speechRate: slower});
            setStatusBanner(`Voice command: Speech speed lowered to ${slower}x.`);
            speakText('Okay, I will speak more slowly now.', {
              lang: preferences.language,
              rate: slower,
            });
            return;
          }
          case 'change_language': {
            const nextLang =
              match.requestedLanguage ||
              SUPPORTED_LANGUAGES[
                (SUPPORTED_LANGUAGES.findIndex((l) => l.code === preferences.language) + 1) %
                  SUPPORTED_LANGUAGES.length
              ].code;
            const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === nextLang);
            onUpdatePreferences({...preferences, language: nextLang});
            const feedback = `Language changed to ${langObj ? langObj.label : nextLang}.`;
            setStatusBanner(`Voice command: ${feedback}`);
            speakText(feedback, {lang: nextLang, rate: preferences.speechRate});
            return;
          }
          case 'correct_response': {
            const lastPatient = [...messages].reverse().find((m) => m.speaker === 'patient');
            if (lastPatient) {
              setMessages((prev) => prev.filter((m) => m.id !== lastPatient.id));
              queueConfirmation({
                id: `correct-${Date.now()}`,
                source: 'card',
                label: 'Correct Previous Response',
                baseMessage: lastPatient.text,
                refinedMessage: lastPatient.text,
              });
              speakWithLoopProtection('Please choose or confirm your corrected response.');
            } else {
              setStatusBanner('No previous response to correct. Choose a card or gesture.');
            }
            return;
          }
          case 'start_conversation': {
            setStatusBanner('Conversation workspace is already open and ready.');
            speakWithLoopProtection('Conversation started. Ready to assist.');
            return;
          }
        }
      }

      if (match.kind === 'question') {
        appendMessage('companion', phrase, 'Spoken Question');
        setActiveIntent(match);
        setStatusBanner(`Question matched: "${match.promptHeading}"`);
        return;
      }

      // Unsupported question
      appendMessage('companion', phrase, 'Spoken (No Preset Card)');
      setActiveIntent(match);
      setStatusBanner(
        `No preset visual card matched "${phrase}". You can reply with Quick Cards or a gesture.`
      );
    },
    [
      appendMessage,
      lastSpokenText,
      messages,
      onEndConversation,
      onUpdatePreferences,
      preferences,
      queueConfirmation,
      speakWithLoopProtection,
    ]
  );

  // Stop camera and MediaPipe cleanly
  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setDetectProgress(0);
    stabilizerRef.current.reset();
  }, []);

  // Initialize MediaPipe HandLandmarker & Webcam
  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera API is unavailable in this browser. Picture-based communication cards below work without a camera.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: 'user', width: {ideal: 640}, height: {ideal: 480}},
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setGestureHint('Camera connected. Initializing hand landmark detector…');

      if (!landmarkerRef.current) {
        setModelStatus('loading');
        try {
          const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
          try {
            landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {modelAssetPath: HAND_LANDMARKER_MODEL_URL, delegate: 'GPU'},
              runningMode: 'VIDEO',
              numHands: 1,
            });
          } catch {
            landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {modelAssetPath: HAND_LANDMARKER_MODEL_URL, delegate: 'CPU'},
              runningMode: 'VIDEO',
              numHands: 1,
            });
          }
          setModelStatus('ready');
          setGestureHint('Hand landmarker ready. Hold a supported gesture clearly.');
        } catch {
          setModelStatus('unavailable');
          setGestureHint(
            'Hand landmark model could not load (offline or blocked). Quick communication cards remain fully active.'
          );
        }
      } else {
        setModelStatus('ready');
      }
    } catch (err) {
      const domErr = err as {name?: string};
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. You can continue using picture-based communication cards below.'
        );
      } else {
        setCameraError(
          'No accessible camera device detected. Picture-based communication cards below are ready to use.'
        );
      }
      setCameraActive(false);
    }
  }, []);

  // Real-time detection loop
  useEffect(() => {
    if (!cameraActive) return;

    let lastInferMs = 0;
    let lastLightCheckMs = 0;
    let lastVideoTime = -1;

    const tick = (now: number) => {
      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      const landmarker = landmarkerRef.current;

      if (video && canvas && video.readyState >= 2) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }

        // Check room lighting every 1.5s
        if (now - lastLightCheckMs > 1500) {
          lastLightCheckMs = now;
          if (!lightCanvasRef.current) {
            lightCanvasRef.current = document.createElement('canvas');
            lightCanvasRef.current.width = 32;
            lightCanvasRef.current.height = 24;
          }
          const lctx = lightCanvasRef.current.getContext('2d', {willReadFrequently: true});
          if (lctx) {
            lctx.drawImage(video, 0, 0, 32, 24);
            const pixels = lctx.getImageData(0, 0, 32, 24).data;
            const lum = estimateImageLuminance(pixels);
            setLowLightWarning(lum < 44);
          }
        }

        // Run MediaPipe inference at ~14fps
        if (landmarker && now - lastInferMs > 72 && video.currentTime !== lastVideoTime) {
          lastInferMs = now;
          lastVideoTime = video.currentTime;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }

          try {
            const results = landmarker.detectForVideo(video, now);
            const hand = results.landmarks?.[0] as LandmarkPoint[] | undefined;

            if (hand && hand.length >= 21) {
              if (ctx) {
                // Draw skeleton lines and joints
                ctx.strokeStyle = '#0F6268';
                ctx.lineWidth = 3;
                for (const [a, b] of HAND_CONNECTIONS) {
                  const pa = hand[a];
                  const pb = hand[b];
                  ctx.beginPath();
                  ctx.moveTo(pa.x * canvas.width, pa.y * canvas.height);
                  ctx.lineTo(pb.x * canvas.width, pb.y * canvas.height);
                  ctx.stroke();
                }
                ctx.fillStyle = '#FFFFFF';
                for (const pt of hand) {
                  ctx.beginPath();
                  ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 4, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.stroke();
                }
              }

              // Classify only when not awaiting confirmation or speaking
              if (!pendingRef.current && workspaceStateRef.current !== 'speaking') {
                const classified = classifyHandLandmarks(hand);
                const stabilized = stabilizerRef.current.push(classified);
                setDetectProgress(stabilized.progress);

                if (classified.handQuality !== 'good') {
                  setGestureHint(classified.reason);
                } else if (stabilized.confirmedGesture) {
                  const def = GESTURE_BY_ID[stabilized.confirmedGesture as GestureId];
                  setDetectProgress(0);
                  setGestureHint(`Recognized "${def.label}". Confirm below before speaking.`);
                  queueConfirmation({
                    id: `gesture-${def.id}-${Date.now()}`,
                    source: 'gesture',
                    gestureId: def.id,
                    label: def.label,
                    baseMessage: def.spokenMessage,
                    refinedMessage: def.spokenMessage,
                    needsBodyPart: def.needsBodyPart,
                    confidenceNote:
                      def.validationStatus === 'prototype'
                        ? 'Prototype gesture detected via MediaPipe hand landmarks.'
                        : 'ISL-reference adapted pose detected via MediaPipe hand landmarks.',
                  });
                } else if (classified.gestureId) {
                  const candidate = GESTURE_BY_ID[classified.gestureId];
                  setWorkspaceState('recognizing');
                  setGestureHint(`Holding "${candidate.label}"… keep steady to capture.`);
                } else if (stabilized.isUnrecognizedHold) {
                  setGestureHint('Gesture not recognized. Please try again or choose a communication card.');
                } else {
                  setGestureHint('Hand detected. Form one of the 10 supported gestures.');
                }
              }
            } else {
              stabilizerRef.current.reset();
              setDetectProgress(0);
              if (workspaceStateRef.current === 'recognizing') {
                setWorkspaceState('ready');
              }
              setGestureHint('No hand in view. Hold your hand up clearly.');
            }
          } catch {
            // Keep render loop resilient if a single frame fails
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraActive, queueConfirmation]);

  // Toggle Microphone Listening
  const toggleMicrophone = () => {
    setMicError(null);
    if (micActive) {
      shouldResumeMicRef.current = false;
      recognizerRef.current?.stop();
      setMicActive(false);
      setWorkspaceState(pending ? 'awaiting_confirmation' : 'ready');
      setStatusBanner('Microphone paused.');
      return;
    }

    const caps = getSpeechCapabilities();
    if (!caps.recognitionSupported) {
      setMicError(
        'Live SpeechRecognition is not supported by this browser (supported in Chrome/Edge). Use the spoken-text input box below.'
      );
      return;
    }

    const recognizer = createSpeechRecognizer(preferences.language, {
      onListeningChange: (listening) => {
        setMicActive(listening);
        if (listening && !pendingRef.current && workspaceStateRef.current !== 'speaking') {
          setWorkspaceState('listening');
        } else if (!listening && workspaceStateRef.current === 'listening') {
          setWorkspaceState('ready');
        }
      },
      onInterim: (text) => setInterimTranscript(text),
      onFinal: (text, conf) => processSpokenPhrase(text, conf),
      onError: (code, msg) => {
        setMicError(msg);
        if (code === 'not-allowed' || code === 'audio-capture' || code === 'service-not-allowed') {
          setMicActive(false);
          setWorkspaceState('ready');
        }
      },
    });

    if (!recognizer) {
      setMicError('Unable to start microphone speech recognition. Use manual text input below.');
      return;
    }

    recognizerRef.current = recognizer;
    try {
      recognizer.start();
      setStatusBanner('Listening for doctor or companion speech…');
    } catch {
      setMicError('Could not access microphone. Use the text input fallback below.');
    }
  };

  // Cleanup camera, mic, and synthesis on unmount
  useEffect(() => {
    if (initialFocus === 'gesture') {
      startCamera();
    }
    return () => {
      stopCamera();
      recognizerRef.current?.abort();
      stopSpeaking();
    };
  }, [initialFocus, startCamera, stopCamera]);

  const handleManualSpeechSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSpeechInput.trim()) return;
    processSpokenPhrase(manualSpeechInput.trim(), 0.98);
    setManualSpeechInput('');
  };

  const stateLabels: Record<WorkspaceState, {label: string; tone: string}> = {
    ready: {label: 'Ready', tone: 'bg-[var(--color-mint)] text-[var(--color-navy)] border-[var(--color-mint-border)]'},
    listening: {label: 'Listening', tone: 'bg-sky-100 text-sky-950 border-sky-300'},
    recognizing: {label: 'Recognizing Gesture', tone: 'bg-amber-100 text-amber-950 border-amber-300'},
    awaiting_confirmation: {label: 'Awaiting Confirmation', tone: 'bg-[var(--color-teal)] text-white border-[var(--color-teal)]'},
    speaking: {label: 'Speaking', tone: 'bg-[var(--color-navy)] text-white border-[var(--color-navy)]'},
  };

  const currentStateMeta = stateLabels[workspaceState];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-14 space-y-6">
      {/* Workspace Top Utility Strip */}
      <section
        aria-label="Conversation status and controls"
        className="p-4 sm:p-5 rounded-2xl bg-white border border-[var(--color-hairline)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            data-testid="workspace-state"
            className={`px-3.5 py-1.5 rounded-xl border text-sm font-bold ${currentStateMeta.tone}`}
          >
            {currentStateMeta.label}
          </span>
          <p className="text-sm sm:text-base font-medium text-[var(--color-navy)]" aria-live="polite">
            {statusBanner}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Language Select */}
          <label htmlFor="workspace-lang" className="sr-only">
            Language
          </label>
          <select
            id="workspace-lang"
            value={preferences.language}
            onChange={(e) => onUpdatePreferences({...preferences, language: e.target.value})}
            className="min-h-[44px] px-3 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-sm font-semibold text-[var(--color-navy)] cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          {/* Speech Speed Control */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)]">
            {[
              {label: 'Slow', rate: 0.75},
              {label: 'Normal', rate: 0.95},
              {label: 'Fast', rate: 1.2},
            ].map((opt) => {
              const active = Math.abs(preferences.speechRate - opt.rate) < 0.08;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onUpdatePreferences({...preferences, speechRate: opt.rate})}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-teal)] text-white'
                      : 'text-[var(--color-navy-muted)] hover:text-[var(--color-navy)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Replay Last Message */}
          <button
            type="button"
            disabled={!lastSpokenText}
            onClick={() => lastSpokenText && speakWithLoopProtection(lastSpokenText)}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--color-mint)] text-[var(--color-navy)] border border-[var(--color-mint-border)] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Replay</span>
          </button>

          {/* End Conversation (mobile only; desktop uses primary Header CTA) */}
          <button
            type="button"
            onClick={() => {
              stopCamera();
              recognizerRef.current?.abort();
              stopSpeaking();
              onEndConversation(false);
            }}
            className="md:hidden min-h-[44px] px-4 rounded-xl bg-[#B42318] text-white text-sm font-semibold hover:bg-[#911C13] whitespace-nowrap shrink-0 cursor-pointer"
          >
            End Conversation
          </button>
        </div>
      </section>

      {/* Main Two-Column Conversation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Gesture Camera + Confirmation Card */}
        <section className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-3xl bg-white border border-[var(--color-hairline)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-[var(--color-navy)]">Gesture-to-Voice Camera</h1>
                <p className="text-xs text-[var(--color-navy-muted)]">
                  MediaPipe Hand Landmarker · Processed locally in browser
                </p>
              </div>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCamera}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraActive
                    ? 'bg-[var(--color-navy)] text-white'
                    : 'bg-[var(--color-teal)] text-white hover:bg-[var(--color-teal-dark)]'
                }`}
              >
                {cameraActive ? (
                  <>
                    <CameraOff className="w-4 h-4" aria-hidden="true" />
                    <span>Stop Camera</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>Enable Camera</span>
                  </>
                )}
              </button>
            </div>

            {/* Video + Landmark Canvas Container */}
            <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[var(--color-navy)] border border-[var(--color-hairline)] flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  preferences.mirrorCamera ? 'scale-x-[-1]' : ''
                } ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas
                ref={overlayCanvasRef}
                data-testid="hand-landmark-canvas"
                className={`absolute inset-0 w-full h-full pointer-events-none ${
                  preferences.mirrorCamera ? 'scale-x-[-1]' : ''
                } ${cameraActive ? 'block' : 'hidden'}`}
              />

              {!cameraActive && (
                <div className="p-6 text-center text-white space-y-3 max-w-sm">
                  <Camera className="w-10 h-10 mx-auto text-[var(--color-mint)]" aria-hidden="true" />
                  <p className="font-semibold text-base">
                    {cameraError ? 'Camera Unavailable' : 'Camera is Off'}
                  </p>
                  <p className="text-sm text-slate-200">
                    {cameraError ||
                      'Tap "Enable Camera" to recognize supported hand gestures, or use the picture cards below anytime.'}
                  </p>
                </div>
              )}

              {/* Hold Progress Bar */}
              {cameraActive && detectProgress > 0 && (
                <div className="absolute bottom-3 left-3 right-3 bg-black/70 rounded-xl p-2">
                  <div className="h-2 w-full bg-white/25 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-mint)] transition-all duration-75"
                      style={{width: `${Math.round(detectProgress * 100)}%`}}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Poor Lighting Warning */}
            {lowLightWarning && cameraActive && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-start gap-2.5"
              >
                <Sun className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Poor lighting detected. Please face a light source or brighten the room for
                  accurate hand visibility.
                </span>
              </div>
            )}

            {/* Camera Error / Model Status */}
            <div className="p-3.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-sm text-[var(--color-navy)]">
              <p className="font-semibold">
                {modelStatus === 'loading'
                  ? 'Loading MediaPipe Hand Landmarker…'
                  : gestureHint}
              </p>
            </div>
          </div>

          {/* Emergency Quick Trigger */}
          <button
            type="button"
            onClick={handleEmergencyTrigger}
            className="w-full min-h-[56px] px-5 py-3.5 rounded-2xl bg-[#B42318] text-white font-bold text-base hover:bg-[#911C13] transition-colors flex items-center justify-center gap-3 cursor-pointer"
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            <span>Emergency: Request Immediate Help</span>
          </button>
        </section>

        {/* Right Column: Confirmation Panel, Voice-to-Visual, Cards, and History */}
        <section className="lg:col-span-7 space-y-5">
          {/* Awaiting Confirmation Box */}
          {pending && (
            <div
              role="region"
              aria-label="Confirm message before speaking"
              className="p-6 rounded-3xl bg-white border-2 border-[var(--color-teal)] shadow-sm space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {pending.gestureId && (
                    <GesturePoseIllustration
                      gestureId={pending.gestureId}
                      className="w-16 h-16 shrink-0"
                    />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--color-teal)]">
                      Awaiting Confirmation · {pending.label}
                    </p>
                    <h2 className="text-2xl font-bold text-[var(--color-navy)]">
                      “{pending.refinedMessage}”
                    </h2>
                    {pending.confidenceNote && (
                      <p className="text-xs text-[var(--color-navy-muted)]">
                        {pending.confidenceNote}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {pending.needsBodyPart && (
                <div className="pt-4 border-t border-[var(--color-hairline)] space-y-3">
                  <p className="text-sm font-bold text-[var(--color-navy)]">
                    Select where it hurts (optional):
                  </p>
                  <BodyMapSelector
                    selectedPart={pending.bodyPart}
                    onSelect={handleSelectBodyPart}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleConfirmPending}
                  className="min-h-[52px] px-6 py-3 rounded-xl bg-[var(--color-teal)] text-white font-bold text-base hover:bg-[var(--color-teal-dark)] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-5 h-5" aria-hidden="true" />
                  <span>Confirm & Speak</span>
                </button>

                <button
                  type="button"
                  onClick={handleRejectPending}
                  className="min-h-[52px] px-5 py-3 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-[var(--color-navy)] font-semibold text-base inline-flex items-center gap-2 hover:bg-red-50 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                  <span>Reject</span>
                </button>

                <button
                  type="button"
                  onClick={handleRejectPending}
                  className="min-h-[52px] px-5 py-3 rounded-xl bg-white border border-[var(--color-hairline)] text-[var(--color-navy)] font-semibold text-base inline-flex items-center gap-2 hover:bg-[var(--color-ivory)] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          {/* Voice-to-Visual Panel (Companion / Doctor Microphone & Transcript) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[var(--color-hairline)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-[var(--color-navy)]">
                  Voice-to-Visual Listener
                </h2>
                <p className="text-xs text-[var(--color-navy-muted)]">
                  Captures doctor or companion questions · Pauses automatically while speaking
                </p>
              </div>

              <button
                type="button"
                onClick={toggleMicrophone}
                aria-pressed={micActive}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  micActive
                    ? 'bg-[var(--color-navy)] text-white'
                    : 'bg-[var(--color-mint)] text-[var(--color-navy)] border border-[var(--color-mint-border)] hover:bg-[#CBE7DE]'
                }`}
              >
                {micActive ? (
                  <>
                    <MicOff className="w-4 h-4" aria-hidden="true" />
                    <span>Pause Microphone</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>Listen with Microphone</span>
                  </>
                )}
              </button>
            </div>

            {micError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{micError}</span>
              </div>
            )}

            {(interimTranscript || lastTranscript) && (
              <div className="p-3.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-sm">
                <span className="font-semibold text-[var(--color-navy-muted)]">
                  Recognized transcript:{' '}
                </span>
                <span className="font-bold text-[var(--color-navy)]">
                  “{interimTranscript || lastTranscript}”
                </span>
              </div>
            )}

            {/* Accessible Manual Spoken-Input Fallback */}
            <form onSubmit={handleManualSpeechSubmit} className="space-y-2">
              <label
                htmlFor="doctor-speech-input"
                className="block text-xs font-semibold text-[var(--color-navy-muted)]"
              >
                Spoken question or voice command input (fallback when microphone is unavailable)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="doctor-speech-input"
                  type="text"
                  value={manualSpeechInput}
                  onChange={(e) => setManualSpeechInput(e.target.value)}
                  placeholder='e.g. "When did the pain begin?" or "How severe is the pain?"'
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-sm text-[var(--color-navy)]"
                />
                <button
                  type="submit"
                  className="min-h-[46px] px-5 rounded-xl bg-[var(--color-navy)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Process Speech</span>
                </button>
              </div>
            </form>

            {/* Matched Visual Response Cards */}
            {activeIntent && (
              <div className="pt-4 border-t border-[var(--color-hairline)] space-y-4">
                {activeIntent.kind === 'question' && (
                  <>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[var(--color-teal)]">
                        Visual Response Options
                      </p>
                      <h3 className="text-xl font-bold text-[var(--color-navy)]">
                        {activeIntent.promptHeading}
                      </h3>
                      {activeIntent.helperText && (
                        <p className="text-sm text-[var(--color-navy-muted)]">
                          {activeIntent.helperText}
                        </p>
                      )}
                    </div>

                    {activeIntent.requiresBodyMap ? (
                      <BodyMapSelector
                        selectedPart={pending?.bodyPart}
                        onSelect={handleSelectBodyPart}
                      />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {activeIntent.options?.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleSelectVisualOption(opt)}
                            className="p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/45 text-left flex sm:flex-col items-center sm:items-start gap-3 transition-colors min-h-[84px] cursor-pointer"
                          >
                            <VisualOptionIllustration illustrationKey={opt.illustrationKey} />
                            <div>
                              <p className="font-bold text-base text-[var(--color-navy)]">
                                {opt.label}
                              </p>
                              <p className="text-xs text-[var(--color-navy-muted)] mt-0.5">
                                {opt.sublabel}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {(activeIntent.kind === 'unsupported' || activeIntent.kind === 'unclear') && (
                  <div className="p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] space-y-2">
                    <p className="font-bold text-[var(--color-navy)]">
                      {activeIntent.kind === 'unclear'
                        ? 'Speech Unclear'
                        : 'Unsupported Spoken Question'}
                    </p>
                    <p className="text-sm text-[var(--color-navy-muted)]">
                      {activeIntent.helperText}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Communication Fallback Strip inside Workspace */}
          <div className="p-5 rounded-3xl bg-white border border-[var(--color-hairline)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--color-navy)]">
                Quick Communication Cards
              </h2>
              <span className="text-xs text-[var(--color-navy-muted)]">
                Tap to select · Confirm to speak
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {QUICK_COMMUNICATION_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSelectQuickCard(card)}
                  className="min-h-[56px] p-3 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/40 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <QuickCardBadge iconKey={card.iconKey} />
                  <span className="font-bold text-sm text-[var(--color-navy)]">{card.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Current Session Message History */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[var(--color-hairline)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--color-navy)]">
                  Current Session Transcript
                </h2>
                <p className="text-xs text-[var(--color-navy-muted)]">
                  Temporary in-memory log · Cleared automatically when conversation ends
                </p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-xs font-semibold text-[var(--color-navy)] hover:bg-[var(--color-ivory-deep)] cursor-pointer"
                >
                  Clear Log
                </button>
              )}
            </div>

            {messages.length === 0 ? (
              <p className="text-sm text-[var(--color-navy-muted)] py-4">
                No confirmed messages yet. Perform a gesture, select a communication card, or
                capture a spoken question above.
              </p>
            ) : (
              <ol className="space-y-3" aria-live="polite">
                {messages.map((msg) => {
                  const isPatient = msg.speaker === 'patient';
                  return (
                    <li
                      key={msg.id}
                      className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                        isPatient
                          ? 'bg-[var(--color-mint)]/45 border-[var(--color-mint-border)]'
                          : 'bg-[var(--color-ivory)] border-[var(--color-hairline)]'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[var(--color-navy-muted)]">
                          {isPatient ? 'Patient / Signer' : 'Doctor / Companion'} ·{' '}
                          {msg.sourceLabel} · <span className="tabular-nums">{msg.timestamp}</span>
                        </p>
                        <p className="text-base font-semibold text-[var(--color-navy)]">
                          {msg.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Replay message: ${msg.text}`}
                        onClick={() => speakWithLoopProtection(msg.text)}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-white border border-[var(--color-hairline)] flex items-center justify-center text-[var(--color-teal)] hover:bg-[var(--color-mint)] shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};
