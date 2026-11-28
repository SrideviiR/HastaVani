import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  Edit3,
  ExternalLink,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {FilesetResolver, HandLandmarker, PoseLandmarker} from '@mediapipe/tasks-vision';
import {GESTURE_BY_ID} from '../data/gestures';
import {
  ISL_ENTRY_BY_ID,
  ISL_LIVE_ENTRY_BY_SIGN_ID,
  LIVE_RECOGNIZED_COUNT,
} from '../data/islDictionary';
import {
  BODY_PART_OPTIONS,
  EMERGENCY_MESSAGE,
  QUICK_COMMUNICATION_CARDS,
} from '../data/quickCards';
import {SUPPORTED_LANGUAGES} from '../data/visualResponses';
import {
  AccessibilityPreferences,
  BidirectionalSpeechAnalysis,
  BodyPartId,
  ConversationMessage,
  ConversationMode,
  ExpandedSignId,
  GestureId,
  IntentMatchResult,
  IslTranslationResult,
  LandmarkPoint,
  PendingConfirmation,
  QuickCardItem,
  VisualResponseOption,
  VoiceCommandId,
  WorkspaceState,
} from '../types/communication';
import {analyzeBidirectionalSpeech} from '../utils/bidirectionalMatcher';
import {estimateImageLuminance} from '../utils/gestureClassifier';
import {
  classifyExpandedIslFrame,
  ExpandedSignResult,
  ExpandedSignStabilizer,
  extractPoseSummary,
  ISL_CONFIDENCE_THRESHOLD,
  TemporalLandmarkBuffer,
} from '../utils/islFeatureExtractor';
import {
  DETERMINISTIC_ENGINE_LABEL,
  isOnnxModelLoaded,
  probeAndLoadOnnxIslModel,
  resolveOnnxLabelToDictionaryEntry,
  runOnnxSequenceInference,
} from '../utils/islOnnxModel';
import {matchSpokenInput} from '../utils/intentMatcher';
import {translateTextToIslVideos} from '../utils/islTextTranslator';
import {
  createSpeechRecognizer,
  getSpeechCapabilities,
  speakText,
  SpeechRecognitionInstanceLike,
  stopSpeaking,
} from '../utils/speechService';
import {
  BodyMapSelector,
  ConceptCueIcon,
  ExpandedSignDiagram,
  GesturePoseIllustration,
  QuickCardBadge,
  VisualOptionIllustration,
} from './Illustrations';
import {IslTranslationPanel} from './IslTranslationPanel';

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
const POSE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const CORE_TEN_GESTURE_IDS = new Set<string>([
  'hello',
  'yes',
  'no',
  'help',
  'stop',
  'thank_you',
  'water',
  'food',
  'pain',
  'emergency',
]);

export const ConversationWorkspace: React.FC<ConversationWorkspaceProps> = ({
  preferences,
  initialFocus,
  onUpdatePreferences,
  onEndConversation,
}) => {
  const [workspaceState, setWorkspaceState] = useState<WorkspaceState>('ready');
  const [conversationMode, setConversationMode] = useState<ConversationMode>('everyday');
  const [commandModeActive, setCommandModeActive] = useState<boolean>(false);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [isEditingPending, setIsEditingPending] = useState<boolean>(false);
  const [activeIntent, setActiveIntent] = useState<IntentMatchResult | null>(null);
  const [bidirectionalSpeech, setBidirectionalSpeech] = useState<BidirectionalSpeechAnalysis | null>(
    null
  );
  const [islTranslation, setIslTranslation] = useState<IslTranslationResult | null>(null);
  const [islTriggerKey, setIslTriggerKey] = useState<number>(0);
  const [statusBanner, setStatusBanner] = useState<string>(
    initialFocus === 'voice'
      ? 'Ready in Everyday Mode for spoken conversations. Enable Command Mode only when issuing app commands.'
      : 'Ready in Everyday Mode. Hold a supported sign in front of the camera or tap a communication card.'
  );

  // Camera & MediaPipe state
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');
  const [recognitionEngineLabel, setRecognitionEngineLabel] = useState<string>(
    DETERMINISTIC_ENGINE_LABEL
  );
  const [poseEnabled, setPoseEnabled] = useState<boolean>(false);
  const [gestureHint, setGestureHint] = useState<string>(
    `Show one or two hands clearly inside the frame (${LIVE_RECOGNIZED_COUNT} rule-based classes ready).`
  );
  const [detectProgress, setDetectProgress] = useState<number>(0);
  const [lowLightWarning, setLowLightWarning] = useState<boolean>(false);

  // Speech Recognition state
  const [micActive, setMicActive] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [isEditingTranscript, setIsEditingTranscript] = useState<boolean>(false);
  const [editedTranscriptText, setEditedTranscriptText] = useState<string>('');
  const [manualSpeechInput, setManualSpeechInput] = useState<string>('');
  const [lastSpokenText, setLastSpokenText] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const temporalBufferRef = useRef<TemporalLandmarkBuffer>(new TemporalLandmarkBuffer(24));
  const onnxInFlightRef = useRef<boolean>(false);
  const lastOnnxInferMsRef = useRef<number>(0);
  const latestOnnxPredictionRef = useRef<{
    result: ExpandedSignResult;
    expiresAtMs: number;
  } | null>(null);
  const stabilizerRef = useRef<ExpandedSignStabilizer>(
    new ExpandedSignStabilizer({
      staticRequiredFrames: 5,
      dynamicRequiredFrames: 2,
      unrecognizedThresholdFrames: 15,
    })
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

  useEffect(() => {
    probeAndLoadOnnxIslModel().then((status) => {
      setRecognitionEngineLabel(status.engineLabel);
    });
  }, []);

  const appendMessage = useCallback(
    (
      speaker: ConversationMessage['speaker'],
      text: string,
      sourceLabel: string,
      visualCues?: ConversationMessage['visualCues']
    ) => {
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
          visualCues,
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
      setIsEditingPending(false);
      setPending(item);
      setWorkspaceState('awaiting_confirmation');
      setStatusBanner(`Awaiting confirmation for "${item.label}". Review and confirm before speaking.`);
    },
    []
  );

  const handleConfirmPending = () => {
    if (!pending) return;
    const textToSpeak = pending.refinedMessage.trim() || pending.baseMessage;
    const label = pending.source === 'gesture' ? `Sign (${pending.label})` : pending.label;
    setPending(null);
    setIsEditingPending(false);
    setActiveIntent(null);
    stabilizerRef.current.reset();
    temporalBufferRef.current.reset();
    appendMessage('patient', textToSpeak, label);
    setStatusBanner(`Confirmed and speaking: "${textToSpeak}"`);
    speakWithLoopProtection(textToSpeak);
  };

  const handleRejectPending = () => {
    setPending(null);
    setIsEditingPending(false);
    stabilizerRef.current.reset();
    temporalBufferRef.current.reset();
    setWorkspaceState(micActive ? 'listening' : 'ready');
    setStatusBanner('Interpretation cleared. Try the sign again or select a communication card.');
  };

  const handleClearConversation = () => {
    setMessages([]);
    setPending(null);
    setIsEditingPending(false);
    setActiveIntent(null);
    setBidirectionalSpeech(null);
    setIslTranslation(null);
    setInterimTranscript('');
    setLastTranscript('');
    setIsEditingTranscript(false);
    setEditedTranscriptText('');
    stabilizerRef.current.reset();
    temporalBufferRef.current.reset();
    setWorkspaceState(micActive ? 'listening' : 'ready');
    setStatusBanner('Conversation cleared. Ready for a new two-way conversation.');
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

  const executeVoiceCommand = useCallback(
    (
      commandId: VoiceCommandId,
      spokenPhrase: string,
      requestedLanguage?: string,
      sourceLabel = 'Command Mode'
    ) => {
      switch (commandId) {
        case 'end_conversation': {
          appendMessage('companion', spokenPhrase, sourceLabel);
          setStatusBanner('Command executed: Ending conversation.');
          speakText('Ending conversation. Temporary session data cleared.', {
            lang: preferences.language,
            rate: preferences.speechRate,
            onEnd: () => onEndConversation(true),
            onError: () => onEndConversation(true),
          });
          return;
        }
        case 'repeat_last': {
          const lastMsg =
            lastSpokenText || [...messages].reverse().find((m) => m.speaker === 'patient')?.text;
          if (lastMsg) {
            setStatusBanner(`Command: Replaying "${lastMsg}"`);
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
          setStatusBanner(`Command: Speech speed lowered to ${slower}x.`);
          speakText('Okay, I will speak more slowly now.', {
            lang: preferences.language,
            rate: slower,
          });
          return;
        }
        case 'change_language': {
          const nextLang =
            requestedLanguage ||
            SUPPORTED_LANGUAGES[
              (SUPPORTED_LANGUAGES.findIndex((l) => l.code === preferences.language) + 1) %
                SUPPORTED_LANGUAGES.length
            ].code;
          const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === nextLang);
          onUpdatePreferences({...preferences, language: nextLang});
          const feedback = `Language changed to ${langObj ? langObj.label : nextLang}.`;
          setStatusBanner(`Command: ${feedback}`);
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

  const processSpokenPhrase = useCallback(
    (phrase: string, confidence: number = 0.95) => {
      setLastTranscript(phrase);
      setEditedTranscriptText(phrase);
      setIsEditingTranscript(false);
      setInterimTranscript('');

      const match = matchSpokenInput(phrase, confidence, {
        allowCommands: commandModeActive,
        allowClinicalQuestions: conversationMode === 'clinical',
      });

      if (match.kind === 'unclear') {
        setStatusBanner(match.helperText || 'Speech was unclear. Please repeat.');
        setActiveIntent(match);
        setBidirectionalSpeech(null);
        setIslTranslation(null);
        return;
      }

      if (match.kind === 'command' && match.commandId) {
        executeVoiceCommand(match.commandId, phrase, match.requestedLanguage, 'Voice Command');
        return;
      }

      const analysis = analyzeBidirectionalSpeech(phrase);
      const signTranslation = translateTextToIslVideos(phrase);
      setBidirectionalSpeech(analysis);
      setIslTranslation(signTranslation);
      setIslTriggerKey((prev) => prev + 1);

      if (match.kind === 'question') {
        appendMessage('companion', phrase, 'Clinical Question', analysis.concepts);
        setActiveIntent(match);
        setStatusBanner(`Clinical question matched: "${match.promptHeading}"`);
        return;
      }

      // Everyday / general spoken sentence preserved in full with visual concept cues (no unrelated medical prompt)
      appendMessage(
        'companion',
        phrase,
        conversationMode === 'clinical' ? 'Spoken Speech' : 'Everyday Speech',
        analysis.concepts
      );
      setActiveIntent(match);
      setStatusBanner(
        analysis.concepts.length > 0
          ? `Displayed complete spoken sentence with ${analysis.concepts.length} visual concept cue${analysis.concepts.length > 1 ? 's' : ''}.`
          : 'Displayed complete spoken sentence. Choose a Quick Reply or sign to respond.'
      );
    },
    [
      appendMessage,
      commandModeActive,
      conversationMode,
      executeVoiceCommand,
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
    latestOnnxPredictionRef.current = null;
    stabilizerRef.current.reset();
    temporalBufferRef.current.reset();
  }, []);

  // Initialize MediaPipe HandLandmarker (2 hands) + optional PoseLandmarker & Webcam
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
      setGestureHint('Camera connected. Initializing MediaPipe hand & pose landmarkers…');

      if (!landmarkerRef.current) {
        setModelStatus('loading');
        try {
          const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
          try {
            landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {modelAssetPath: HAND_LANDMARKER_MODEL_URL, delegate: 'GPU'},
              runningMode: 'VIDEO',
              numHands: 2,
            });
          } catch {
            landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {modelAssetPath: HAND_LANDMARKER_MODEL_URL, delegate: 'CPU'},
              runningMode: 'VIDEO',
              numHands: 2,
            });
          }

          // Optional PoseLandmarker for body-relative ISL signs (Sorry, Please, Sleep, Tea)
          if (!poseLandmarkerRef.current) {
            try {
              poseLandmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
                baseOptions: {modelAssetPath: POSE_LANDMARKER_MODEL_URL, delegate: 'CPU'},
                runningMode: 'VIDEO',
                numPoses: 1,
              });
              setPoseEnabled(true);
            } catch {
              setPoseEnabled(false);
            }
          }

          setModelStatus('ready');
          setGestureHint(
            `Hand landmarker ready (${LIVE_RECOGNIZED_COUNT} ISL/prototype signs). Hold one or two hands clearly.`
          );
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
            const detectedHands = ((results.landmarks || []) as LandmarkPoint[][]).filter(
              (h) => h && h.length >= 21
            );

            let poseSummary = undefined;
            if (poseLandmarkerRef.current) {
              try {
                const poseRes = poseLandmarkerRef.current.detectForVideo(video, now);
                poseSummary = extractPoseSummary(
                  poseRes.landmarks?.[0] as LandmarkPoint[] | undefined
                );
              } catch {
                // Non-fatal if pose inference skips a frame
              }
            }

            if (detectedHands.length > 0) {
              if (ctx) {
                detectedHands.forEach((hand, handIdx) => {
                  ctx.strokeStyle = handIdx === 0 ? '#0F6268' : '#1E3A5F';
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
                });
              }

              // Classify only when not awaiting confirmation or speaking
              if (!pendingRef.current && workspaceStateRef.current !== 'speaking') {
                const deterministicResult = classifyExpandedIslFrame(
                  {hands: detectedHands, pose: poseSummary, timestampMs: now},
                  temporalBufferRef.current
                );

                // Run optional ONNX sequence classifier non-blockingly when trained weights are loaded
                if (
                  isOnnxModelLoaded() &&
                  !onnxInFlightRef.current &&
                  now - lastOnnxInferMsRef.current > 240
                ) {
                  const seqMatrix = temporalBufferRef.current.getSequenceMatrix(24, 132, 8);
                  if (seqMatrix) {
                    onnxInFlightRef.current = true;
                    lastOnnxInferMsRef.current = now;
                    runOnnxSequenceInference(seqMatrix, 24, 132, ISL_CONFIDENCE_THRESHOLD)
                      .then((onnxOut) => {
                        if (onnxOut?.label && onnxOut.confidence >= ISL_CONFIDENCE_THRESHOLD) {
                          const resolved = onnxOut.resolved ?? resolveOnnxLabelToDictionaryEntry(onnxOut.label);
                          latestOnnxPredictionRef.current = {
                            expiresAtMs: performance.now() + 900,
                            result: {
                              signId: resolved.signId ?? null,
                              rawLabel: onnxOut.label,
                              dictionaryEntryId: resolved.entry?.id,
                              confidence: onnxOut.confidence,
                              modality: 'ONNX Sequence',
                              reason: `ONNX model predicted "${resolved.displayLabel}"`,
                              handQuality: 'good',
                            },
                          };
                        }
                      })
                      .finally(() => {
                        onnxInFlightRef.current = false;
                      });
                  }
                }

                const activeOnnx =
                  latestOnnxPredictionRef.current &&
                  latestOnnxPredictionRef.current.expiresAtMs >= now
                    ? latestOnnxPredictionRef.current.result
                    : null;

                // Prefer ONNX sequence model when loaded and confident; safely retain deterministic engine otherwise
                const classified: ExpandedSignResult =
                  activeOnnx && deterministicResult.handQuality === 'good'
                    ? activeOnnx
                    : deterministicResult;

                const stabilized = stabilizerRef.current.push(
                  classified,
                  temporalBufferRef.current,
                  now
                );
                setDetectProgress(stabilized.progress);

                if (classified.handQuality !== 'good') {
                  setGestureHint(classified.reason);
                } else if (
                  stabilized.confirmedSign &&
                  (stabilized.confirmedSign.signId ||
                    stabilized.confirmedSign.dictionaryEntryId ||
                    stabilized.confirmedSign.rawLabel)
                ) {
                  const signId = stabilized.confirmedSign.signId;
                  const entry = stabilized.confirmedSign.dictionaryEntryId
                    ? ISL_ENTRY_BY_ID[stabilized.confirmedSign.dictionaryEntryId]
                    : signId
                      ? ISL_LIVE_ENTRY_BY_SIGN_ID[signId]
                      : undefined;
                  const fallbackResolved = stabilized.confirmedSign.rawLabel
                    ? resolveOnnxLabelToDictionaryEntry(stabilized.confirmedSign.rawLabel)
                    : undefined;
                  const coreDef =
                    signId && CORE_TEN_GESTURE_IDS.has(signId)
                      ? GESTURE_BY_ID[signId as GestureId]
                      : undefined;
                  const label =
                    entry?.name || coreDef?.label || fallbackResolved?.displayLabel || signId || 'Sign';
                  const spokenMessage =
                    entry?.spokenPhrase ||
                    coreDef?.spokenMessage ||
                    fallbackResolved?.spokenMessage ||
                    label;
                  const pct = Math.round(stabilized.confirmedSign.confidence * 100);
                  const provenance =
                    stabilized.confirmedSign.modality === 'ONNX Sequence'
                      ? 'ONNX trained model prediction'
                      : entry?.validationStatus === 'prototype'
                        ? 'Prototype pose (not signer-validated)'
                        : 'ISL-reference adapted rule (not signer-validated)';

                  setDetectProgress(0);
                  latestOnnxPredictionRef.current = null;
                  setGestureHint(
                    `Recognized "${label}" (${pct}% · ${stabilized.confirmedSign.modality}). Confirm below before speaking.`
                  );
                  queueConfirmation({
                    id: `sign-${entry?.id || signId || label}-${Date.now()}`,
                    source: 'gesture',
                    gestureId: coreDef?.id,
                    expandedSignId: (signId || undefined) as ExpandedSignId | undefined,
                    dictionaryEntryId: entry?.id,
                    label,
                    baseMessage: spokenMessage,
                    refinedMessage: spokenMessage,
                    needsBodyPart: entry?.needsBodyPart ?? coreDef?.needsBodyPart,
                    confidence: stabilized.confirmedSign.confidence,
                    confidenceNote: `${stabilized.confirmedSign.modality} · Confidence ${pct}% · ${provenance}`,
                  });
                } else if (classified.signId || classified.rawLabel) {
                  const candidateEntry = classified.dictionaryEntryId
                    ? ISL_ENTRY_BY_ID[classified.dictionaryEntryId]
                    : classified.signId
                      ? ISL_LIVE_ENTRY_BY_SIGN_ID[classified.signId]
                      : undefined;
                  const candidateLabel =
                    candidateEntry?.name ||
                    (classified.rawLabel
                      ? resolveOnnxLabelToDictionaryEntry(classified.rawLabel).displayLabel
                      : classified.signId) ||
                    'Sign';
                  setWorkspaceState('recognizing');
                  setGestureHint(
                    `Holding "${candidateLabel}" (${Math.round(classified.confidence * 100)}%)… keep steady to capture.`
                  );
                } else if (stabilized.isUnrecognizedHold) {
                  setGestureHint(
                    'Sign not recognized with sufficient confidence. Try again or choose a communication card.'
                  );
                } else {
                  setGestureHint(
                    `${detectedHands.length === 2 ? 'Two hands' : 'Hand'} detected. Form any of the ${LIVE_RECOGNIZED_COUNT} supported signs.`
                  );
                }
              }
            } else {
              latestOnnxPredictionRef.current = null;
              stabilizerRef.current.reset();
              temporalBufferRef.current.reset();
              setDetectProgress(0);
              if (workspaceStateRef.current === 'recognizing') {
                setWorkspaceState('ready');
              }
              setGestureHint('No hand in view. Hold one or two hands up clearly.');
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

  const handleSaveTranscriptEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = editedTranscriptText.trim();
    if (!cleaned) return;
    processSpokenPhrase(cleaned, 1.0);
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
                  {recognitionEngineLabel}
                  {poseEnabled ? ' · 2-Hand + Upper-Body Pose' : ' · 2-Hand Landmark Tracking'}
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
                <div className="flex items-start gap-4 flex-1">
                  {pending.gestureId ? (
                    <GesturePoseIllustration
                      gestureId={pending.gestureId}
                      className="w-16 h-16 shrink-0"
                    />
                  ) : pending.expandedSignId ? (
                    <ExpandedSignDiagram
                      signId={pending.expandedSignId}
                      modality={
                        ISL_LIVE_ENTRY_BY_SIGN_ID[pending.expandedSignId]?.modality || 'Single-hand'
                      }
                      className="w-16 h-16 shrink-0"
                    />
                  ) : null}
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--color-teal)]">
                        Non-Speaking Participant · {pending.label}
                      </p>
                      {typeof pending.confidence === 'number' && (
                        <span className="px-2 py-0.5 rounded-md bg-[var(--color-mint)] text-[var(--color-navy)] text-xs font-bold">
                          {Math.round(pending.confidence * 100)}% confidence
                        </span>
                      )}
                    </div>
                    {isEditingPending ? (
                      <div className="pt-1 flex flex-col sm:flex-row gap-2">
                        <label htmlFor="edit-pending-message" className="sr-only">
                          Correct message before speaking
                        </label>
                        <input
                          id="edit-pending-message"
                          type="text"
                          value={pending.refinedMessage}
                          onChange={(e) =>
                            setPending({...pending, refinedMessage: e.target.value})
                          }
                          className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-teal)] text-base font-semibold text-[var(--color-navy)]"
                        />
                        <button
                          type="button"
                          onClick={() => setIsEditingPending(false)}
                          className="min-h-[44px] px-4 rounded-xl bg-[var(--color-navy)] text-white text-sm font-semibold cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <h2 className="text-2xl font-bold text-[var(--color-navy)]">
                        “{pending.refinedMessage}”
                      </h2>
                    )}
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
                  onClick={() => setIsEditingPending((prev) => !prev)}
                  className="min-h-[52px] px-4 py-3 rounded-xl bg-[var(--color-mint)] text-[var(--color-navy)] border border-[var(--color-mint-border)] font-semibold text-base inline-flex items-center gap-2 hover:bg-[#CBE7DE] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                  <span>{isEditingPending ? 'Finish Edit' : 'Correct Text'}</span>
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

          {/* Voice-to-Visual Panel (Speaking Participant -> Deaf/Non-Speaking Participant) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[var(--color-hairline)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-[var(--color-navy)]">
                    Voice-to-Visual Listener
                  </h2>
                  {micActive && (
                    <span className="px-2.5 py-0.5 rounded-md bg-sky-100 text-sky-950 border border-sky-300 text-xs font-bold inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-600 animate-pulse" />
                      Live Mic Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--color-navy-muted)]">
                  Speaking Participant → Non-Speaking Participant · Everyday &amp; optional clinical modes · Commands gated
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

            {/* Everyday vs Clinical Mode & Explicit Command Mode Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)]">
              <div
                role="group"
                aria-label="Conversation response mode"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span className="text-xs font-bold text-[var(--color-navy-muted)] pr-1">
                  Response Mode:
                </span>
                <button
                  type="button"
                  data-testid="mode-everyday-btn"
                  aria-pressed={conversationMode === 'everyday'}
                  onClick={() => {
                    setConversationMode('everyday');
                    setActiveIntent((prev) => (prev?.kind === 'question' ? null : prev));
                    setStatusBanner(
                      'Everyday Mode active: ordinary speech displays without clinical prompt popups.'
                    );
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    conversationMode === 'everyday'
                      ? 'bg-[var(--color-teal)] text-white'
                      : 'bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:bg-[var(--color-mint)]/40'
                  }`}
                >
                  Everyday Mode
                </button>
                <button
                  type="button"
                  data-testid="mode-clinical-btn"
                  aria-pressed={conversationMode === 'clinical'}
                  onClick={() => {
                    setConversationMode('clinical');
                    setStatusBanner(
                      'Clinical Mode active: structured medical response cards enabled for clinical questions.'
                    );
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    conversationMode === 'clinical'
                      ? 'bg-[var(--color-teal)] text-white'
                      : 'bg-white text-[var(--color-navy)] border border-[var(--color-hairline)] hover:bg-[var(--color-mint)]/40'
                  }`}
                >
                  Clinical Mode
                </button>
              </div>

              <button
                type="button"
                data-testid="toggle-command-mode-btn"
                aria-pressed={commandModeActive}
                onClick={() => {
                  const next = !commandModeActive;
                  setCommandModeActive(next);
                  setStatusBanner(
                    next
                      ? 'Command Mode enabled: voice commands ("Repeat last", "Speak slowly", "End conversation") are now active.'
                      : 'Command Mode off: normal speech will not trigger accidental app commands.'
                  );
                }}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  commandModeActive
                    ? 'bg-[var(--color-navy)] text-white border-[var(--color-navy)]'
                    : 'bg-white text-[var(--color-navy)] border-[var(--color-hairline)] hover:bg-[var(--color-ivory-deep)]'
                }`}
              >
                {commandModeActive ? 'Command Mode: ON' : 'Command Mode: OFF'}
              </button>
            </div>

            {commandModeActive && (
              <div
                role="region"
                aria-label="Explicit quick command controls"
                data-testid="command-controls-bar"
                className="p-3 rounded-2xl bg-sky-50 border border-sky-200 space-y-2"
              >
                <p className="text-xs font-semibold text-sky-950">
                  Command Mode active — speak a command or tap a dedicated control:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => executeVoiceCommand('repeat_last', 'Repeat last message')}
                    className="min-h-[36px] px-3 rounded-lg bg-white border border-sky-300 text-xs font-semibold text-[var(--color-navy)] hover:bg-sky-100 cursor-pointer"
                  >
                    Repeat Last
                  </button>
                  <button
                    type="button"
                    onClick={() => executeVoiceCommand('speak_slowly', 'Speak slowly')}
                    className="min-h-[36px] px-3 rounded-lg bg-white border border-sky-300 text-xs font-semibold text-[var(--color-navy)] hover:bg-sky-100 cursor-pointer"
                  >
                    Speak Slowly
                  </button>
                  <button
                    type="button"
                    onClick={() => executeVoiceCommand('change_language', 'Switch language')}
                    className="min-h-[36px] px-3 rounded-lg bg-white border border-sky-300 text-xs font-semibold text-[var(--color-navy)] hover:bg-sky-100 cursor-pointer"
                  >
                    Switch Language
                  </button>
                  <button
                    type="button"
                    onClick={() => executeVoiceCommand('correct_response', 'Correct response')}
                    className="min-h-[36px] px-3 rounded-lg bg-white border border-sky-300 text-xs font-semibold text-[var(--color-navy)] hover:bg-sky-100 cursor-pointer"
                  >
                    Undo / Correct Last
                  </button>
                  <button
                    type="button"
                    onClick={() => executeVoiceCommand('end_conversation', 'End conversation')}
                    className="min-h-[36px] px-3 rounded-lg bg-[#B42318] text-white text-xs font-semibold hover:bg-[#911C13] cursor-pointer"
                  >
                    End Session
                  </button>
                </div>
              </div>
            )}

            {micError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{micError}</span>
              </div>
            )}

            {interimTranscript && (
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sm">
                <span className="font-semibold text-sky-900">Listening live: </span>
                <span className="font-bold text-[var(--color-navy)]">“{interimTranscript}”</span>
              </div>
            )}

            {/* Everyday Bidirectional Speech Display (Full Sentence + Visual Concept Cues + Quick Replies) */}
            {bidirectionalSpeech && (
              <div
                role="region"
                aria-label="Speaking participant message and visual cues"
                data-testid="bidirectional-speech-card"
                className="p-5 rounded-2xl bg-[var(--color-ivory)] border-2 border-[var(--color-navy)]/15 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-teal)]">
                      Speaking Participant Said
                    </p>
                    {isEditingTranscript ? (
                      <form onSubmit={handleSaveTranscriptEdit} className="flex flex-col sm:flex-row gap-2 pt-1">
                        <label htmlFor="edit-spoken-transcript" className="sr-only">
                          Correct recognized speech
                        </label>
                        <input
                          id="edit-spoken-transcript"
                          type="text"
                          value={editedTranscriptText}
                          onChange={(e) => setEditedTranscriptText(e.target.value)}
                          className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white border border-[var(--color-teal)] text-base font-semibold text-[var(--color-navy)]"
                        />
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 rounded-xl bg-[var(--color-teal)] text-white text-sm font-semibold cursor-pointer"
                        >
                          Update Text
                        </button>
                      </form>
                    ) : (
                      <p
                        data-testid="spoken-full-sentence"
                        className="text-2xl sm:text-3xl font-bold text-[var(--color-navy)] leading-snug break-words"
                      >
                        “{bidirectionalSpeech.fullSentence}”
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingTranscript((prev) => !prev);
                      setEditedTranscriptText(bidirectionalSpeech.fullSentence);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[var(--color-hairline)] text-xs font-semibold text-[var(--color-navy)] inline-flex items-center gap-1.5 hover:bg-[var(--color-mint)]/50 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEditingTranscript ? 'Cancel Edit' : 'Correct Speech'}</span>
                  </button>
                </div>

                {/* Indian Sign Language Translation Panel directly below Speaking Participant Said */}
                <IslTranslationPanel translation={islTranslation} triggerKey={islTriggerKey} />

                {/* Extracted Visual Concept Cues */}
                {bidirectionalSpeech.concepts.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--color-navy-muted)]">
                      Visual Concept Aids (Picture cues highlight key ideas; ISL dictionary links are labeled separately):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {bidirectionalSpeech.concepts.map((cue) => {
                        const islRef = cue.islDictionaryId
                          ? ISL_ENTRY_BY_ID[cue.islDictionaryId]
                          : undefined;
                        return (
                          <div
                            key={cue.id}
                            className="p-3 rounded-xl bg-white border border-[var(--color-hairline)] flex items-start gap-3"
                          >
                            <ConceptCueIcon iconName={cue.iconName} className="w-11 h-11" />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-sm text-[var(--color-navy)]">
                                  {cue.label}
                                </span>
                                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--color-ivory-deep)] text-[var(--color-navy-muted)]">
                                  Picture Cue
                                </span>
                              </div>
                              <p className="text-xs text-[var(--color-navy-muted)]">{cue.meaning}</p>
                              {islRef && (
                                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                                  {islRef.videoReferenceUrl && (
                                    <a
                                      href={islRef.videoReferenceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-teal)] hover:underline"
                                    >
                                      <span>ISL Video Portal: {islRef.name}</span>
                                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    </a>
                                  )}
                                  <a
                                    href={islRef.referenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-navy-muted)] hover:underline"
                                  >
                                    <span>Source ({islRef.modality})</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--color-navy-muted)]">
                    Complete spoken text preserved above. No preset picture cues matched words in this sentence.
                  </p>
                )}

                {/* One-tap Everyday Quick Replies for the Non-Speaking Participant */}
                {bidirectionalSpeech.quickReplies.length > 0 && (
                  <div className="pt-2 border-t border-[var(--color-hairline)] space-y-2">
                    <p className="text-xs font-semibold text-[var(--color-navy-muted)]">
                      Quick Spoken Replies (Non-Speaking Participant):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {bidirectionalSpeech.quickReplies.map((reply) => (
                        <button
                          key={reply.label}
                          type="button"
                          onClick={() =>
                            queueConfirmation({
                              id: `reply-${Date.now()}`,
                              source: 'visual_response',
                              label: `Quick Reply: ${reply.label}`,
                              baseMessage: reply.spokenMessage,
                              refinedMessage: reply.spokenMessage,
                            })
                          }
                          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[var(--color-hairline)] hover:border-[var(--color-teal)] hover:bg-[var(--color-mint)]/45 text-sm font-semibold text-[var(--color-navy)] cursor-pointer"
                        >
                          {reply.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {lastTranscript && !bidirectionalSpeech && (
              <div className="p-3.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-sm">
                <span className="font-semibold text-[var(--color-navy-muted)]">
                  Recognized transcript:{' '}
                </span>
                <span className="font-bold text-[var(--color-navy)]">“{lastTranscript}”</span>
              </div>
            )}

            {!bidirectionalSpeech && (
              <IslTranslationPanel translation={null} triggerKey={islTriggerKey} />
            )}

            {/* Accessible Manual Spoken-Input Fallback */}
            <form onSubmit={handleManualSpeechSubmit} className="space-y-2">
              <label
                htmlFor="doctor-speech-input"
                className="block text-xs font-semibold text-[var(--color-navy-muted)]"
              >
                Speaking participant text input (for everyday speech, questions, or fallback when mic is unavailable)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="doctor-speech-input"
                  type="text"
                  value={manualSpeechInput}
                  onChange={(e) => setManualSpeechInput(e.target.value)}
                  placeholder='e.g. "Please wait here. I will bring you some water." or "When did the pain begin?"'
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-sm text-[var(--color-navy)]"
                />
                <button
                  type="submit"
                  className="min-h-[46px] px-5 rounded-xl bg-[var(--color-navy)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Convert to Sign Language</span>
                </button>
              </div>
            </form>

            {/* Matched Structured Clinical Visual Response Cards (Preserved) */}
            {activeIntent && activeIntent.kind !== 'unsupported' && (
              <div className="pt-4 border-t border-[var(--color-hairline)] space-y-4">
                {activeIntent.kind === 'question' && (
                  <>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[var(--color-teal)]">
                        Structured Visual Response Options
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

                {activeIntent.kind === 'unclear' && (
                  <div className="p-4 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] space-y-2">
                    <p className="font-bold text-[var(--color-navy)]">Speech Unclear</p>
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--color-navy)]">
                  Current Session Transcript
                </h2>
                <p className="text-xs text-[var(--color-navy-muted)]">
                  Temporary in-memory log · Cleared automatically when conversation ends
                </p>
              </div>
              {(messages.length > 0 || bidirectionalSpeech || pending) && (
                <button
                  type="button"
                  onClick={handleClearConversation}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-hairline)] text-xs font-semibold text-[var(--color-navy)] hover:bg-[var(--color-ivory-deep)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Conversation</span>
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
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[var(--color-navy-muted)]">
                          {isPatient ? 'Non-Speaking Participant' : 'Speaking Participant'} ·{' '}
                          {msg.sourceLabel} · <span className="tabular-nums">{msg.timestamp}</span>
                        </p>
                        <p className="text-base font-semibold text-[var(--color-navy)]">
                          {msg.text}
                        </p>
                        {msg.visualCues && msg.visualCues.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {msg.visualCues.map((cue) => (
                              <span
                                key={cue.id}
                                className="px-2 py-0.5 rounded-md bg-white border border-[var(--color-hairline)] text-xs font-semibold text-[var(--color-navy)]"
                              >
                                {cue.label}
                              </span>
                            ))}
                          </div>
                        )}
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
