import {ISL_VOCABULARY_LIBRARY} from '../data/islDictionary';
import {ExpandedSignId, IslVocabularyEntry} from '../types/communication';

export interface OnnxModelStatus {
  available: boolean;
  loaded: boolean;
  labelsCount: number;
  engineLabel: string;
}

export interface OnnxDecodedPrediction {
  label: string | null;
  confidence: number;
}

export interface ResolvedOnnxSign {
  rawLabel: string;
  displayLabel: string;
  spokenMessage: string;
  entry?: IslVocabularyEntry;
  signId?: ExpandedSignId;
}

interface OnnxSessionLike {
  inputNames: string[];
  outputNames: string[];
  run: (feeds: Record<string, unknown>) => Promise<Record<string, {data: Float32Array}>>;
}

export const DETERMINISTIC_ENGINE_LABEL =
  'Local Multi-Landmark & Temporal Engine (30 rule-based classes: 22 ISL-adapted, 8 prototype)';

let cachedSession: OnnxSessionLike | null = null;
let cachedLabels: string[] = [];
let probeCompleted = false;
let onnxAvailable = false;

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function formatReadableLabel(rawLabel: string): string {
  return rawLabel
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Resolves any trained dataset class label from `labels.json` against the
 * data-driven ISL vocabulary dictionary. Supports all 52 entries plus any new
 * classes added via the offline ONNX training pipeline without code changes.
 */
export function resolveOnnxLabelToDictionaryEntry(rawLabel: string): ResolvedOnnxSign {
  const norm = normalizeToken(rawLabel);

  const matched = ISL_VOCABULARY_LIBRARY.find((entry) => {
    if (entry.classifierSignId && normalizeToken(entry.classifierSignId) === norm) return true;
    if (entry.onnxLabel && normalizeToken(entry.onnxLabel) === norm) return true;
    if (normalizeToken(entry.id) === norm) return true;
    if (normalizeToken(entry.name) === norm) return true;
    return false;
  });

  if (matched) {
    return {
      rawLabel,
      displayLabel: matched.name,
      spokenMessage: matched.spokenPhrase,
      entry: matched,
      signId: matched.classifierSignId,
    };
  }

  const formatted = formatReadableLabel(rawLabel) || rawLabel;
  return {
    rawLabel,
    displayLabel: formatted,
    spokenMessage: formatted,
  };
}

/**
 * Converts raw model logits into softmax probabilities and applies strict confidence thresholding.
 */
export function decodeOnnxLogits(
  logits: Float32Array | number[],
  labels: string[],
  threshold = 0.78
): OnnxDecodedPrediction {
  if (!logits || logits.length === 0 || labels.length === 0) {
    return {label: null, confidence: 0};
  }

  const classCount = Math.min(logits.length, labels.length);
  let maxLogit = -Infinity;
  for (let i = 0; i < classCount; i++) {
    if (logits[i] > maxLogit) maxLogit = logits[i];
  }

  let sumExp = 0;
  const probs = new Float32Array(classCount);
  for (let i = 0; i < classCount; i++) {
    const e = Math.exp(logits[i] - maxLogit);
    probs[i] = e;
    sumExp += e;
  }

  if (sumExp <= 0 || !Number.isFinite(sumExp)) {
    return {label: null, confidence: 0};
  }

  let bestIdx = 0;
  let bestProb = 0;
  for (let i = 0; i < classCount; i++) {
    const p = probs[i] / sumExp;
    if (p > bestProb) {
      bestProb = p;
      bestIdx = i;
    }
  }

  if (bestProb < threshold) {
    return {label: null, confidence: bestProb};
  }

  return {
    label: labels[bestIdx] ?? null,
    confidence: bestProb,
  };
}

export function isOnnxModelLoaded(): boolean {
  return cachedSession !== null && cachedLabels.length > 0;
}

/**
 * Optional browser ONNX Runtime Web loader for models exported via
 * `training/train_isl_classifier.py` (trained on AI4Bharat INCLUDE-50).
 * Never fabricates weights or accuracy when no `.onnx` file is present.
 */
export async function probeAndLoadOnnxIslModel(): Promise<OnnxModelStatus> {
  if (probeCompleted) {
    return {
      available: onnxAvailable,
      loaded: isOnnxModelLoaded(),
      labelsCount: cachedLabels.length,
      engineLabel: isOnnxModelLoaded()
        ? `ONNX Runtime Web (${cachedLabels.length} trained classes)`
        : DETERMINISTIC_ENGINE_LABEL,
    };
  }

  probeCompleted = true;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return {
      available: false,
      loaded: false,
      labelsCount: 0,
      engineLabel: DETERMINISTIC_ENGINE_LABEL,
    };
  }

  try {
    const labelRes = await fetch('/models/labels.json', {method: 'GET'});
    if (!labelRes.ok) {
      return {
        available: false,
        loaded: false,
        labelsCount: 0,
        engineLabel: DETERMINISTIC_ENGINE_LABEL,
      };
    }

    const contentType = labelRes.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        available: false,
        loaded: false,
        labelsCount: 0,
        engineLabel: DETERMINISTIC_ENGINE_LABEL,
      };
    }

    const modelRes = await fetch('/models/isl_sequence_classifier.onnx', {method: 'HEAD'});
    if (!modelRes.ok) {
      return {
        available: false,
        loaded: false,
        labelsCount: 0,
        engineLabel: DETERMINISTIC_ENGINE_LABEL,
      };
    }

    const labels = (await labelRes.json()) as string[];
    if (!Array.isArray(labels) || labels.length === 0) {
      return {
        available: false,
        loaded: false,
        labelsCount: 0,
        engineLabel: DETERMINISTIC_ENGINE_LABEL,
      };
    }

    const ort = await import('onnxruntime-web');
    cachedSession = (await ort.InferenceSession.create(
      '/models/isl_sequence_classifier.onnx'
    )) as unknown as OnnxSessionLike;
    cachedLabels = labels;
    onnxAvailable = true;

    return {
      available: true,
      loaded: true,
      labelsCount: cachedLabels.length,
      engineLabel: `ONNX Runtime Web (${cachedLabels.length} trained classes)`,
    };
  } catch {
    onnxAvailable = false;
    cachedSession = null;
    cachedLabels = [];
    return {
      available: false,
      loaded: false,
      labelsCount: 0,
      engineLabel: DETERMINISTIC_ENGINE_LABEL,
    };
  }
}

export async function runOnnxSequenceInference(
  sequenceMatrix: Float32Array,
  sequenceLength: number,
  featureDim: number,
  threshold = 0.78
): Promise<{
  label: string | null;
  confidence: number;
  resolved?: ResolvedOnnxSign;
} | null> {
  if (!cachedSession || cachedLabels.length === 0) return null;
  try {
    const ort = await import('onnxruntime-web');
    const tensor = new ort.Tensor('float32', sequenceMatrix, [1, sequenceLength, featureDim]);
    const inputName = cachedSession.inputNames[0];
    const outputs = await cachedSession.run({[inputName]: tensor});
    const logits = outputs[cachedSession.outputNames[0]]?.data;
    if (!logits || logits.length === 0) return null;

    const decoded = decodeOnnxLogits(logits, cachedLabels, threshold);
    if (!decoded.label) {
      return {label: null, confidence: decoded.confidence};
    }

    return {
      label: decoded.label,
      confidence: decoded.confidence,
      resolved: resolveOnnxLabelToDictionaryEntry(decoded.label),
    };
  } catch {
    return null;
  }
}
