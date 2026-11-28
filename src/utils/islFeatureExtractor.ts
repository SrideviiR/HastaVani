import {ExpandedSignId, LandmarkPoint} from '../types/communication';
import {classifyHandLandmarks} from './gestureClassifier';

export const ISL_CONFIDENCE_THRESHOLD = 0.78;

export interface PoseSummary {
  nose: LandmarkPoint;
  leftShoulder: LandmarkPoint;
  rightShoulder: LandmarkPoint;
}

export interface HolisticFrameInput {
  hands: LandmarkPoint[][];
  pose?: PoseSummary;
  timestampMs: number;
}

export interface ExpandedSignResult {
  signId: ExpandedSignId | null;
  rawLabel?: string;
  dictionaryEntryId?: string;
  confidence: number;
  modality: 'Single-hand' | 'Two-hand' | 'Dynamic motion' | 'Body-relative' | 'ONNX Sequence' | 'Unknown';
  reason: string;
  handQuality: 'good' | 'too_small' | 'edge' | 'no_hand';
}

interface FingerState {
  palmSize: number;
  wrist: LandmarkPoint;
  palmCenter: LandmarkPoint;
  thumbOut: boolean;
  indexExtended: boolean;
  middleExtended: boolean;
  ringExtended: boolean;
  pinkyExtended: boolean;
  pinchThumbIndex: boolean;
  pinchFood: boolean;
  cGrip: boolean;
  isPalmHorizontalOrDown: boolean;
  isPointingLeft: boolean;
  isPointingRight: boolean;
  extendedCount: number;
}

function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function extractPoseSummary(poseLandmarks?: LandmarkPoint[]): PoseSummary | undefined {
  if (!poseLandmarks || poseLandmarks.length < 13) return undefined;
  return {
    nose: poseLandmarks[0],
    leftShoulder: poseLandmarks[11],
    rightShoulder: poseLandmarks[12],
  };
}

export function analyzeSingleHand(landmarks: LandmarkPoint[]): FingerState | null {
  if (!landmarks || landmarks.length < 21) return null;

  const wrist = landmarks[0];
  const thumbMcp = landmarks[2];
  const thumbIp = landmarks[3];
  const thumbTip = landmarks[4];

  const indexMcp = landmarks[5];
  const indexPip = landmarks[6];
  const indexTip = landmarks[8];

  const middleMcp = landmarks[9];
  const middlePip = landmarks[10];
  const middleTip = landmarks[12];

  const ringMcp = landmarks[13];
  const ringPip = landmarks[14];
  const ringTip = landmarks[16];

  const pinkyMcp = landmarks[17];
  const pinkyPip = landmarks[18];
  const pinkyTip = landmarks[20];

  const palmSize = dist2D(wrist, middleMcp);
  if (palmSize < 0.055) return null;

  const isExt = (tip: LandmarkPoint, pip: LandmarkPoint, mcp: LandmarkPoint) =>
    dist2D(tip, wrist) > dist2D(pip, wrist) * 1.1 && dist2D(tip, mcp) > palmSize * 0.44;

  const indexExtended = isExt(indexTip, indexPip, indexMcp);
  const middleExtended = isExt(middleTip, middlePip, middleMcp);
  const ringExtended = isExt(ringTip, ringPip, ringMcp);
  const pinkyExtended = isExt(pinkyTip, pinkyPip, pinkyMcp);

  const thumbOut =
    dist2D(thumbTip, thumbMcp) > palmSize * 0.52 &&
    dist2D(thumbTip, indexMcp) > palmSize * 0.52 &&
    dist2D(thumbTip, middleMcp) > palmSize * 0.65 &&
    dist2D(thumbTip, pinkyMcp) > palmSize * 1.02 &&
    dist2D(thumbTip, wrist) > dist2D(thumbIp, wrist) * 1.02;

  const pinchThumbIndex = dist2D(thumbTip, indexTip) < palmSize * 0.36;
  const pinchFood =
    pinchThumbIndex &&
    dist2D(thumbTip, middleTip) < palmSize * 0.44 &&
    dist2D(indexTip, wrist) > palmSize * 0.85 &&
    !ringExtended &&
    !pinkyExtended;

  const thumbIndexGap = dist2D(thumbTip, indexTip);
  const cGrip =
    thumbIndexGap >= palmSize * 0.32 &&
    thumbIndexGap <= palmSize * 0.82 &&
    !middleExtended &&
    !ringExtended &&
    !pinkyExtended &&
    dist2D(indexTip, wrist) > palmSize * 0.9;

  // Horizontal / palm-down orientation: fingertips are not raised above wrist
  const isPalmHorizontalOrDown =
    indexExtended &&
    middleExtended &&
    ringExtended &&
    pinkyExtended &&
    middleTip.y >= wrist.y - palmSize * 0.25 &&
    indexTip.y >= wrist.y - palmSize * 0.25;

  // Directional index pointing left / right (in image coordinates)
  const isPointingLeft =
    indexExtended &&
    !middleExtended &&
    !ringExtended &&
    !pinkyExtended &&
    !thumbOut &&
    indexTip.x < indexMcp.x - palmSize * 0.62 &&
    Math.abs(indexTip.y - indexMcp.y) < palmSize * 0.55;

  const isPointingRight =
    indexExtended &&
    !middleExtended &&
    !ringExtended &&
    !pinkyExtended &&
    !thumbOut &&
    indexTip.x > indexMcp.x + palmSize * 0.62 &&
    Math.abs(indexTip.y - indexMcp.y) < palmSize * 0.55;

  const palmCenter: LandmarkPoint = {
    x: (wrist.x + middleMcp.x + indexMcp.x + pinkyMcp.x) / 4,
    y: (wrist.y + middleMcp.y + indexMcp.y + pinkyMcp.y) / 4,
    z: (wrist.z + middleMcp.z) / 2,
  };

  const extendedCount = [
    thumbOut,
    indexExtended,
    middleExtended,
    ringExtended,
    pinkyExtended,
  ].filter(Boolean).length;

  return {
    palmSize,
    wrist,
    palmCenter,
    thumbOut,
    indexExtended,
    middleExtended,
    ringExtended,
    pinkyExtended,
    pinchThumbIndex,
    pinchFood,
    cGrip,
    isPalmHorizontalOrDown,
    isPointingLeft,
    isPointingRight,
    extendedCount,
  };
}

/**
 * Exports a fixed-length normalized 132-float feature vector per frame
 * matching training/extract_holistic_landmarks.py (2 hands * 21 * 3 + 3 pose pts * 2 = 132).
 */
export function extractHolisticFeatureVector(frame: HolisticFrameInput): Float32Array {
  const vec = new Float32Array(132);
  for (let h = 0; h < 2; h++) {
    const hand = frame.hands[h];
    if (!hand || hand.length < 21) continue;
    const wrist = hand[0];
    const scale = Math.max(0.05, dist2D(wrist, hand[9]));
    const baseOffset = h * 63;
    for (let i = 0; i < 21; i++) {
      vec[baseOffset + i * 3] = (hand[i].x - wrist.x) / scale;
      vec[baseOffset + i * 3 + 1] = (hand[i].y - wrist.y) / scale;
      vec[baseOffset + i * 3 + 2] = (hand[i].z - wrist.z) / scale;
    }
  }
  if (frame.pose) {
    vec[126] = frame.pose.nose.x;
    vec[127] = frame.pose.nose.y;
    vec[128] = frame.pose.leftShoulder.x;
    vec[129] = frame.pose.leftShoulder.y;
    vec[130] = frame.pose.rightShoulder.x;
    vec[131] = frame.pose.rightShoulder.y;
  }
  return vec;
}

interface BufferedFrame {
  timestampMs: number;
  primaryCenter: LandmarkPoint;
  secondaryCenter?: LandmarkPoint;
  primaryExtendedCount: number;
  secondaryExtendedCount: number;
  bothOpen: boolean;
}

export class TemporalLandmarkBuffer {
  private readonly maxFrames: number;
  private frames: BufferedFrame[] = [];
  private featureVectors: Float32Array[] = [];
  private lastEmittedAtMs: Record<string, number> = {};

  constructor(maxFrames = 24) {
    this.maxFrames = maxFrames;
  }

  reset(): void {
    this.frames = [];
    this.featureVectors = [];
  }

  canEmit(signKey: string, nowMs: number, cooldownMs = 2200): boolean {
    const prev = this.lastEmittedAtMs[signKey];
    return prev === undefined || nowMs - prev >= cooldownMs;
  }

  markEmitted(signKey: string, nowMs: number): void {
    this.lastEmittedAtMs[signKey] = nowMs;
  }

  pushHolisticVector(frame: HolisticFrameInput): void {
    if (!frame.hands || frame.hands.length === 0) {
      return;
    }
    this.featureVectors.push(extractHolisticFeatureVector(frame));
    if (this.featureVectors.length > this.maxFrames) {
      this.featureVectors.shift();
    }
  }

  getFeatureCount(): number {
    return this.featureVectors.length;
  }

  /**
   * Returns a flattened (sequenceLength x featureDim) Float32Array uniformly resampled
   * to match `training/extract_holistic_landmarks.py` (`np.linspace(0, n-1, 24).astype(int)`).
   */
  getSequenceMatrix(sequenceLength = 24, featureDim = 132, minFrames = 8): Float32Array | null {
    const n = this.featureVectors.length;
    if (n < minFrames) return null;

    const matrix = new Float32Array(sequenceLength * featureDim);
    for (let i = 0; i < sequenceLength; i++) {
      const srcIdx =
        sequenceLength === 1 ? 0 : Math.floor((i * (n - 1)) / (sequenceLength - 1));
      const vec = this.featureVectors[srcIdx];
      matrix.set(vec.subarray(0, featureDim), i * featureDim);
    }
    return matrix;
  }

  pushAndDetectDynamic(frame: HolisticFrameInput): ExpandedSignResult | null {
    if (frame.hands.length === 0) {
      this.frames = [];
      this.featureVectors = [];
      return null;
    }

    this.pushHolisticVector(frame);

    const s0 = analyzeSingleHand(frame.hands[0]);
    if (!s0) return null;
    const s1 = frame.hands[1] ? analyzeSingleHand(frame.hands[1]) : null;

    this.frames.push({
      timestampMs: frame.timestampMs,
      primaryCenter: s0.palmCenter,
      secondaryCenter: s1?.palmCenter,
      primaryExtendedCount: s0.extendedCount,
      secondaryExtendedCount: s1?.extendedCount ?? 0,
      bothOpen: Boolean(s1 && s0.extendedCount >= 4 && s1.extendedCount >= 4),
    });

    if (this.frames.length > this.maxFrames) {
      this.frames.shift();
    }

    if (this.frames.length < 8) return null;

    const recent = this.frames.slice(-12);
    const first = recent[0];
    const last = recent[recent.length - 1];

    // 1. Two-hand dynamic signs
    const bothOpenCount = recent.filter((f) => f.bothOpen).length;
    if (bothOpenCount >= 6 && first.secondaryCenter && last.secondaryCenter) {
      const dy0 = last.primaryCenter.y - first.primaryCenter.y;
      const dy1 = last.secondaryCenter.y - first.secondaryCenter.y;
      if (dy0 < -0.07 && dy1 < -0.07) {
        return {
          signId: 'happy',
          confidence: 0.87,
          modality: 'Dynamic motion',
          reason: 'Both open hands lifted upward simultaneously (Happy)',
          handQuality: 'good',
        };
      }

      const startSep = Math.abs(first.primaryCenter.x - first.secondaryCenter.x);
      const endSep = Math.abs(last.primaryCenter.x - last.secondaryCenter.x);
      if (endSep - startSep > 0.13) {
        return {
          signId: 'finish_done',
          confidence: 0.86,
          modality: 'Dynamic motion',
          reason: 'Two open palms separating outward (Finished / Done)',
          handQuality: 'good',
        };
      }
    }

    // 2. Single-hand dynamic motions
    const openFrames = recent.filter((f) => f.primaryExtendedCount >= 3).length;
    if (openFrames >= 6) {
      // Count horizontal direction reversals for waving goodbye
      let xReversals = 0;
      let prevXDir = 0;
      let minX = 1;
      let maxX = 0;

      let yReversals = 0;
      let prevYDir = 0;
      let minY = 1;
      let maxY = 0;

      for (let i = 1; i < recent.length; i++) {
        const dx = recent[i].primaryCenter.x - recent[i - 1].primaryCenter.x;
        const dy = recent[i].primaryCenter.y - recent[i - 1].primaryCenter.y;
        minX = Math.min(minX, recent[i].primaryCenter.x);
        maxX = Math.max(maxX, recent[i].primaryCenter.x);
        minY = Math.min(minY, recent[i].primaryCenter.y);
        maxY = Math.max(maxY, recent[i].primaryCenter.y);

        if (Math.abs(dx) > 0.014) {
          const dir = dx > 0 ? 1 : -1;
          if (prevXDir !== 0 && dir !== prevXDir) xReversals += 1;
          prevXDir = dir;
        }
        if (Math.abs(dy) > 0.014) {
          const dir = dy > 0 ? 1 : -1;
          if (prevYDir !== 0 && dir !== prevYDir) yReversals += 1;
          prevYDir = dir;
        }
      }

      const xSpan = maxX - minX;
      const ySpan = maxY - minY;
      const netDx = Math.abs(last.primaryCenter.x - first.primaryCenter.x);

      if (xReversals >= 2 && xSpan > 0.12) {
        return {
          signId: 'wave_goodbye',
          confidence: 0.89,
          modality: 'Dynamic motion',
          reason: 'Lateral waving motion detected (Goodbye)',
          handQuality: 'good',
        };
      }

      if (yReversals >= 2 && ySpan > 0.09 && xSpan < 0.14) {
        return {
          signId: 'come',
          confidence: 0.85,
          modality: 'Dynamic motion',
          reason: 'Vertical beckoning motion detected (Come)',
          handQuality: 'good',
        };
      }

      if (xReversals === 0 && netDx > 0.16 && ySpan < 0.1) {
        return {
          signId: 'go',
          confidence: 0.85,
          modality: 'Dynamic motion',
          reason: 'Outward directional sweep detected (Go)',
          handQuality: 'good',
        };
      }
    }

    return null;
  }
}

export function classifyExpandedIslFrame(
  frame: HolisticFrameInput,
  buffer?: TemporalLandmarkBuffer
): ExpandedSignResult {
  if (!frame.hands || frame.hands.length === 0) {
    return {
      signId: null,
      confidence: 0,
      modality: 'Unknown',
      reason: 'No hand detected in frame.',
      handQuality: 'no_hand',
    };
  }

  // 1. Check dynamic temporal sequence first
  if (buffer) {
    const dyn = buffer.pushAndDetectDynamic(frame);
    if (dyn && dyn.confidence >= ISL_CONFIDENCE_THRESHOLD) {
      return dyn;
    }
  }

  // 2. Check two-hand spatial signs when two hands are visible
  if (frame.hands.length >= 2) {
    const h0 = frame.hands[0];
    const h1 = frame.hands[1];
    const s0 = analyzeSingleHand(h0);
    const s1 = analyzeSingleHand(h1);

    if (s0 && s1) {
      const palmDist = dist2D(s0.palmCenter, s1.palmCenter);
      const wristDist = dist2D(h0[0], h1[0]);
      const middleTipDist = dist2D(h0[12], h1[12]);

      // Hospital / Doctor: two single index fingers touching/crossing
      if (
        s0.indexExtended &&
        !s0.middleExtended &&
        !s0.ringExtended &&
        !s0.pinkyExtended &&
        s1.indexExtended &&
        !s1.middleExtended &&
        !s1.ringExtended &&
        !s1.pinkyExtended &&
        dist2D(h0[8], h1[8]) < 0.14
      ) {
        return {
          signId: 'hospital_doctor',
          confidence: 0.89,
          modality: 'Two-hand',
          reason: 'Two index fingers crossed/touching (Doctor / Hospital)',
          handQuality: 'good',
        };
      }

      // More: both pinched fingertips meeting near center
      if ((s0.pinchFood || s0.pinchThumbIndex) && (s1.pinchFood || s1.pinchThumbIndex) && palmDist < 0.24) {
        return {
          signId: 'more',
          confidence: 0.87,
          modality: 'Two-hand',
          reason: 'Two pinched hands brought together (More)',
          handQuality: 'good',
        };
      }

      // Both hands mostly open (>= 4 fingers extended)
      if (s0.extendedCount >= 4 && s1.extendedCount >= 4) {
        // Home: fingertips meet in roof peak while wrists are wider apart
        if (middleTipDist < 0.14 && wristDist > middleTipDist * 1.45) {
          return {
            signId: 'home',
            confidence: 0.88,
            modality: 'Two-hand',
            reason: 'Two hands forming roof peak (Home)',
            handQuality: 'good',
          };
        }

        // Namaste: palms and wrists both close together
        if (palmDist < 0.2 && wristDist < 0.22) {
          return {
            signId: 'namaste',
            confidence: 0.91,
            modality: 'Two-hand',
            reason: 'Both open palms pressed together (Namaste)',
            handQuality: 'good',
          };
        }

        // Book / Study: side-by-side level open palms
        if (
          palmDist >= 0.2 &&
          palmDist <= 0.58 &&
          Math.abs(s0.palmCenter.y - s1.palmCenter.y) < 0.12
        ) {
          return {
            signId: 'book_study',
            confidence: 0.86,
            modality: 'Two-hand',
            reason: 'Two open palms held side-by-side (Book / Study)',
            handQuality: 'good',
          };
        }
      }
    }
  }

  // 3. Single-hand analysis (with optional Pose body-relative disambiguation)
  const primary = frame.hands[0];
  const baseCheck = classifyHandLandmarks(primary);
  if (baseCheck.handQuality !== 'good') {
    return {
      signId: null,
      confidence: 0,
      modality: 'Unknown',
      reason: baseCheck.reason,
      handQuality: baseCheck.handQuality,
    };
  }

  const s0 = analyzeSingleHand(primary);
  if (s0) {
    // Body-relative checks using Pose landmarks when available
    if (frame.pose) {
      const shoulderMidX = (frame.pose.leftShoulder.x + frame.pose.rightShoulder.x) / 2;
      const shoulderMidY = (frame.pose.leftShoulder.y + frame.pose.rightShoulder.y) / 2;
      const shoulderSpan = Math.max(0.14, Math.abs(frame.pose.leftShoulder.x - frame.pose.rightShoulder.x));

      const overChest =
        Math.abs(s0.palmCenter.x - shoulderMidX) < shoulderSpan * 0.45 &&
        s0.palmCenter.y >= shoulderMidY - 0.04 &&
        s0.palmCenter.y <= shoulderMidY + 0.28;

      const nearHeadSide =
        Math.abs(s0.palmCenter.y - frame.pose.nose.y) < 0.13 &&
        Math.abs(s0.palmCenter.x - frame.pose.nose.x) >= 0.08 &&
        Math.abs(s0.palmCenter.x - frame.pose.nose.x) <= 0.28;

      const nearMouth =
        Math.abs(s0.palmCenter.x - frame.pose.nose.x) < 0.14 &&
        s0.palmCenter.y >= frame.pose.nose.y &&
        s0.palmCenter.y <= frame.pose.nose.y + 0.16;

      // Sorry: closed fist over chest
      if (baseCheck.gestureId === 'pain' && overChest) {
        return {
          signId: 'sorry',
          confidence: 0.87,
          modality: 'Body-relative',
          reason: 'Closed fist held over chest (Sorry)',
          handQuality: 'good',
        };
      }

      // Sleep / Rest: flat palm beside cheek/ear
      if (s0.extendedCount >= 4 && nearHeadSide) {
        return {
          signId: 'sleep_rest',
          confidence: 0.85,
          modality: 'Body-relative',
          reason: 'Flat palm held beside head (Sleep / Rest)',
          handQuality: 'good',
        };
      }

      // Please: flat palm over chest
      if (s0.extendedCount >= 4 && overChest) {
        return {
          signId: 'please',
          confidence: 0.86,
          modality: 'Body-relative',
          reason: 'Flat palm placed over chest (Please)',
          handQuality: 'good',
        };
      }

      // Drink / Tea: C-grip near mouth/chin
      if (s0.cGrip && nearMouth) {
        return {
          signId: 'drink_tea',
          confidence: 0.84,
          modality: 'Body-relative',
          reason: 'C-grip raised near mouth (Tea / Drink)',
          handQuality: 'good',
        };
      }
    }

    // Orientation & distinct single-hand finger rules (work without pose)
    if (s0.isPalmHorizontalOrDown) {
      return {
        signId: 'wait',
        confidence: 0.86,
        modality: 'Single-hand',
        reason: 'Horizontal palm-down posture (Wait)',
        handQuality: 'good',
      };
    }

    if (s0.isPointingLeft) {
      return {
        signId: 'turn_left',
        confidence: 0.88,
        modality: 'Single-hand',
        reason: 'Index finger pointing left (Turn Left)',
        handQuality: 'good',
      };
    }

    if (s0.isPointingRight) {
      return {
        signId: 'turn_right',
        confidence: 0.88,
        modality: 'Single-hand',
        reason: 'Index finger pointing right (Turn Right)',
        handQuality: 'good',
      };
    }

    // Call Family: thumb + pinky extended ("Phone" handshape)
    if (s0.thumbOut && !s0.indexExtended && !s0.middleExtended && !s0.ringExtended && s0.pinkyExtended) {
      return {
        signId: 'call_family',
        confidence: 0.89,
        modality: 'Single-hand',
        reason: 'Thumb and pinky phone sign (Call Family)',
        handQuality: 'good',
      };
    }

    // Restroom: pinky finger only extended
    if (!s0.thumbOut && !s0.indexExtended && !s0.middleExtended && !s0.ringExtended && s0.pinkyExtended) {
      return {
        signId: 'restroom',
        confidence: 0.88,
        modality: 'Single-hand',
        reason: 'Pinky finger raised (Restroom)',
        handQuality: 'good',
      };
    }

    // Money / Pay: thumb + index O-ring with middle, ring, pinky extended
    if (s0.pinchThumbIndex && s0.middleExtended && s0.ringExtended && s0.pinkyExtended) {
      return {
        signId: 'money_pay',
        confidence: 0.87,
        modality: 'Single-hand',
        reason: 'Thumb-index ring with three fingers up (Money / Cost)',
        handQuality: 'good',
      };
    }
  }

  // 4. Fall back to the preserved 10-gesture static single-hand classifier
  if (baseCheck.gestureId && baseCheck.confidence >= ISL_CONFIDENCE_THRESHOLD) {
    return {
      signId: baseCheck.gestureId,
      confidence: baseCheck.confidence,
      modality: 'Single-hand',
      reason: baseCheck.reason,
      handQuality: 'good',
    };
  }

  return {
    signId: null,
    confidence: 0,
    modality: 'Unknown',
    reason: 'Sign not recognized with sufficient confidence. Please try again or choose a communication card.',
    handQuality: 'good',
  };
}

export class ExpandedSignStabilizer {
  private lastCandidateKey: string | null = null;
  private streak = 0;
  private unrecognizedStreak = 0;
  private readonly staticRequiredFrames: number;
  private readonly dynamicRequiredFrames: number;
  private readonly unrecognizedThresholdFrames: number;

  constructor(
    config: {
      staticRequiredFrames?: number;
      dynamicRequiredFrames?: number;
      unrecognizedThresholdFrames?: number;
    } = {}
  ) {
    this.staticRequiredFrames = config.staticRequiredFrames ?? 5;
    this.dynamicRequiredFrames = config.dynamicRequiredFrames ?? 2;
    this.unrecognizedThresholdFrames = config.unrecognizedThresholdFrames ?? 14;
  }

  reset(): void {
    this.lastCandidateKey = null;
    this.streak = 0;
    this.unrecognizedStreak = 0;
  }

  push(
    result: ExpandedSignResult,
    buffer?: TemporalLandmarkBuffer,
    nowMs = Date.now()
  ): {
    confirmedSign: ExpandedSignResult | null;
    isUnrecognizedHold: boolean;
    progress: number;
  } {
    const candidateKey = result.dictionaryEntryId || result.rawLabel || result.signId;

    if (
      candidateKey &&
      result.handQuality === 'good' &&
      result.confidence >= ISL_CONFIDENCE_THRESHOLD
    ) {
      if (buffer && !buffer.canEmit(candidateKey, nowMs)) {
        return {confirmedSign: null, isUnrecognizedHold: false, progress: 0};
      }

      this.unrecognizedStreak = 0;
      if (candidateKey === this.lastCandidateKey) {
        this.streak += 1;
      } else {
        this.lastCandidateKey = candidateKey;
        this.streak = 1;
      }

      const required =
        result.modality === 'Dynamic motion' || result.modality === 'ONNX Sequence'
          ? this.dynamicRequiredFrames
          : this.staticRequiredFrames;
      const progress = Math.min(1, this.streak / required);

      if (this.streak >= required) {
        if (buffer) {
          buffer.markEmitted(candidateKey, nowMs);
        }
        return {
          confirmedSign: result,
          isUnrecognizedHold: false,
          progress: 1,
        };
      }

      return {confirmedSign: null, isUnrecognizedHold: false, progress};
    }

    this.lastCandidateKey = null;
    this.streak = 0;

    if (result.handQuality === 'good') {
      this.unrecognizedStreak += 1;
    } else {
      this.unrecognizedStreak = 0;
    }

    return {
      confirmedSign: null,
      isUnrecognizedHold: this.unrecognizedStreak >= this.unrecognizedThresholdFrames,
      progress: 0,
    };
  }
}

