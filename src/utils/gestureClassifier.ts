import {GestureId, LandmarkPoint} from '../types/communication';

export interface ClassificationResult {
  gestureId: GestureId | null;
  confidence: number;
  reason: string;
  handQuality: 'good' | 'too_small' | 'edge';
}

function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function classifyHandLandmarks(landmarks: LandmarkPoint[]): ClassificationResult {
  if (!landmarks || landmarks.length < 21) {
    return {
      gestureId: null,
      confidence: 0,
      reason: 'Incomplete hand landmarks',
      handQuality: 'too_small',
    };
  }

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
  if (palmSize < 0.06) {
    return {
      gestureId: null,
      confidence: 0,
      reason: 'Hand is too far from the camera. Move closer.',
      handQuality: 'too_small',
    };
  }

  // Check if hand is clipped near viewport borders
  const margin = 0.025;
  const outOfBounds = [wrist, thumbTip, indexTip, middleTip, pinkyTip].some(
    (p) => p.x < margin || p.x > 1 - margin || p.y < margin || p.y > 1 - margin
  );
  if (outOfBounds) {
    return {
      gestureId: null,
      confidence: 0,
      reason: 'Center your full hand inside the camera frame.',
      handQuality: 'edge',
    };
  }

  const isFingerExtended = (tip: LandmarkPoint, pip: LandmarkPoint, mcp: LandmarkPoint): boolean => {
    const tipToWrist = dist2D(tip, wrist);
    const pipToWrist = dist2D(pip, wrist);
    const tipToMcp = dist2D(tip, mcp);
    return tipToWrist > pipToWrist * 1.1 && tipToMcp > palmSize * 0.44;
  };

  const indexExtended = isFingerExtended(indexTip, indexPip, indexMcp);
  const middleExtended = isFingerExtended(middleTip, middlePip, middleMcp);
  const ringExtended = isFingerExtended(ringTip, ringPip, ringMcp);
  const pinkyExtended = isFingerExtended(pinkyTip, pinkyPip, pinkyMcp);

  const thumbOut =
    dist2D(thumbTip, thumbMcp) > palmSize * 0.52 &&
    dist2D(thumbTip, indexMcp) > palmSize * 0.52 &&
    dist2D(thumbTip, middleMcp) > palmSize * 0.65 &&
    dist2D(thumbTip, pinkyMcp) > palmSize * 1.02 &&
    dist2D(thumbTip, wrist) > dist2D(thumbIp, wrist) * 1.02;

  // 1. Check Thumbs Up (Yes) & Thumbs Down (No) when 4 fingers are curled
  if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    const thumbDy = thumbTip.y - thumbMcp.y;
    const thumbLength = dist2D(thumbTip, thumbMcp);

    if (thumbLength > palmSize * 0.45 && thumbDy < -palmSize * 0.34) {
      return {
        gestureId: 'yes',
        confidence: 0.92,
        reason: 'Thumbs up pose detected',
        handQuality: 'good',
      };
    }

    if (thumbLength > palmSize * 0.45 && thumbDy > palmSize * 0.34) {
      return {
        gestureId: 'no',
        confidence: 0.92,
        reason: 'Thumbs down pose detected',
        handQuality: 'good',
      };
    }
  }

  // 2. Check Food (pinched thumb + index + middle fingertips extended outward from wrist)
  const thumbIndexDist = dist2D(thumbTip, indexTip);
  const thumbMiddleDist = dist2D(thumbTip, middleTip);
  const indexReach = dist2D(indexTip, wrist);
  if (
    thumbIndexDist < palmSize * 0.36 &&
    thumbMiddleDist < palmSize * 0.44 &&
    indexReach > palmSize * 0.85 &&
    !ringExtended &&
    !pinkyExtended
  ) {
    return {
      gestureId: 'food',
      confidence: 0.86,
      reason: 'Gathered fingertips (food) pose detected',
      handQuality: 'good',
    };
  }

  // 3. Check 5-finger Open Palm (Hello)
  if (thumbOut && indexExtended && middleExtended && ringExtended && pinkyExtended) {
    return {
      gestureId: 'hello',
      confidence: 0.94,
      reason: 'Open five-finger palm detected',
      handQuality: 'good',
    };
  }

  // 4. Check 4-finger upright with thumb tucked (Stop)
  if (!thumbOut && indexExtended && middleExtended && ringExtended && pinkyExtended) {
    return {
      gestureId: 'stop',
      confidence: 0.88,
      reason: 'Four fingers upright with thumb folded (Stop)',
      handQuality: 'good',
    };
  }

  // 5. Check 3-finger W-shape (Water)
  if (!thumbOut && indexExtended && middleExtended && ringExtended && !pinkyExtended) {
    return {
      gestureId: 'water',
      confidence: 0.89,
      reason: 'Three-finger W pose (Water) detected',
      handQuality: 'good',
    };
  }

  // 6. Check 2-finger V-shape (Thank you)
  if (!thumbOut && indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
    return {
      gestureId: 'thank_you',
      confidence: 0.89,
      reason: 'Two-finger V pose (Thank you) detected',
      handQuality: 'good',
    };
  }

  // 7. Check Single Index Finger Up (Help)
  if (!thumbOut && indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    return {
      gestureId: 'help',
      confidence: 0.9,
      reason: 'Single index finger raised (Help) detected',
      handQuality: 'good',
    };
  }

  // 8. Check Thumb + Index + Pinky (Emergency)
  if (thumbOut && indexExtended && !middleExtended && !ringExtended && pinkyExtended) {
    return {
      gestureId: 'emergency',
      confidence: 0.9,
      reason: 'Thumb, index, and pinky alert sign (Emergency) detected',
      handQuality: 'good',
    };
  }

  // 9. Check Closed Fist (Pain)
  if (!thumbOut && !indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    const fingersCompact =
      dist2D(indexTip, wrist) < palmSize * 1.15 &&
      dist2D(middleTip, wrist) < palmSize * 1.15 &&
      dist2D(ringTip, wrist) < palmSize * 1.1 &&
      dist2D(pinkyTip, wrist) < palmSize * 1.05;

    if (fingersCompact) {
      return {
        gestureId: 'pain',
        confidence: 0.88,
        reason: 'Closed fist pose (Pain) detected',
        handQuality: 'good',
      };
    }
  }

  return {
    gestureId: null,
    confidence: 0,
    reason: 'Gesture not recognized. Please try again or choose a communication card.',
    handQuality: 'good',
  };
}

export interface StabilizerConfig {
  requiredFrames: number;
  unrecognizedThresholdFrames: number;
}

export class GestureStabilizer {
  private lastCandidate: GestureId | null = null;
  private streak = 0;
  private unrecognizedStreak = 0;
  private readonly requiredFrames: number;
  private readonly unrecognizedThresholdFrames: number;

  constructor(config: StabilizerConfig = {requiredFrames: 6, unrecognizedThresholdFrames: 14}) {
    this.requiredFrames = config.requiredFrames;
    this.unrecognizedThresholdFrames = config.unrecognizedThresholdFrames;
  }

  reset(): void {
    this.lastCandidate = null;
    this.streak = 0;
    this.unrecognizedStreak = 0;
  }

  push(result: ClassificationResult): {
    confirmedGesture: GestureId | null;
    isUnrecognizedHold: boolean;
    progress: number;
  } {
    if (result.gestureId && result.handQuality === 'good') {
      this.unrecognizedStreak = 0;
      if (result.gestureId === this.lastCandidate) {
        this.streak += 1;
      } else {
        this.lastCandidate = result.gestureId;
        this.streak = 1;
      }

      const progress = Math.min(1, this.streak / this.requiredFrames);
      if (this.streak >= this.requiredFrames) {
        const confirmed = this.lastCandidate;
        return {
          confirmedGesture: confirmed,
          isUnrecognizedHold: false,
          progress: 1,
        };
      }
      return {confirmedGesture: null, isUnrecognizedHold: false, progress};
    }

    this.lastCandidate = null;
    this.streak = 0;

    if (result.handQuality === 'good') {
      this.unrecognizedStreak += 1;
    } else {
      this.unrecognizedStreak = 0;
    }

    return {
      confirmedGesture: null,
      isUnrecognizedHold: this.unrecognizedStreak >= this.unrecognizedThresholdFrames,
      progress: 0,
    };
  }
}

export function estimateImageLuminance(imageData: Uint8ClampedArray): number {
  if (!imageData || imageData.length < 4) return 128;
  let total = 0;
  let samples = 0;
  // Sample every 16th pixel for fast zero-overhead brightness check
  for (let i = 0; i < imageData.length; i += 64) {
    const r = imageData[i];
    const g = imageData[i + 1];
    const b = imageData[i + 2];
    total += 0.299 * r + 0.587 * g + 0.114 * b;
    samples += 1;
  }
  return samples > 0 ? total / samples : 128;
}
