import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyHandLandmarks,
  estimateImageLuminance,
  GestureStabilizer,
} from './gestureClassifier';
import {LandmarkPoint} from '../types/communication';

function baseHand(): LandmarkPoint[] {
  // Base 21-point hand centered around (0.5, 0.55) with palmSize ~ 0.15
  const pts: LandmarkPoint[] = Array.from({length: 21}, () => ({x: 0.5, y: 0.55, z: 0}));
  pts[0] = {x: 0.5, y: 0.72, z: 0}; // WRIST

  // Thumb CMC, MCP, IP, TIP (default curled inward near palm)
  pts[1] = {x: 0.44, y: 0.68, z: 0};
  pts[2] = {x: 0.42, y: 0.63, z: 0};
  pts[3] = {x: 0.46, y: 0.6, z: 0};
  pts[4] = {x: 0.5, y: 0.59, z: 0};

  // Index MCP, PIP, DIP, TIP (default curled)
  pts[5] = {x: 0.45, y: 0.57, z: 0};
  pts[6] = {x: 0.45, y: 0.54, z: 0};
  pts[7] = {x: 0.45, y: 0.59, z: 0};
  pts[8] = {x: 0.45, y: 0.63, z: 0};

  // Middle MCP, PIP, DIP, TIP (default curled)
  pts[9] = {x: 0.5, y: 0.56, z: 0};
  pts[10] = {x: 0.5, y: 0.53, z: 0};
  pts[11] = {x: 0.5, y: 0.58, z: 0};
  pts[12] = {x: 0.5, y: 0.62, z: 0};

  // Ring MCP, PIP, DIP, TIP (default curled)
  pts[13] = {x: 0.55, y: 0.57, z: 0};
  pts[14] = {x: 0.55, y: 0.54, z: 0};
  pts[15] = {x: 0.55, y: 0.59, z: 0};
  pts[16] = {x: 0.55, y: 0.63, z: 0};

  // Pinky MCP, PIP, DIP, TIP (default curled)
  pts[17] = {x: 0.6, y: 0.59, z: 0};
  pts[18] = {x: 0.6, y: 0.56, z: 0};
  pts[19] = {x: 0.6, y: 0.61, z: 0};
  pts[20] = {x: 0.6, y: 0.64, z: 0};

  return pts;
}

function extendThumbOut(pts: LandmarkPoint[]): void {
  pts[2] = {x: 0.41, y: 0.63, z: 0};
  pts[3] = {x: 0.37, y: 0.58, z: 0};
  pts[4] = {x: 0.33, y: 0.53, z: 0};
}

function extendFinger(pts: LandmarkPoint[], mcpIdx: number, x: number): void {
  pts[mcpIdx] = {x, y: 0.56, z: 0};
  pts[mcpIdx + 1] = {x, y: 0.47, z: 0};
  pts[mcpIdx + 2] = {x, y: 0.4, z: 0};
  pts[mcpIdx + 3] = {x, y: 0.33, z: 0};
}

test('classifies Hello (open 5-finger palm)', () => {
  const pts = baseHand();
  extendThumbOut(pts);
  extendFinger(pts, 5, 0.44);
  extendFinger(pts, 9, 0.5);
  extendFinger(pts, 13, 0.56);
  extendFinger(pts, 17, 0.62);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'hello');
});

test('classifies Stop (4 fingers up, thumb folded)', () => {
  const pts = baseHand();
  extendFinger(pts, 5, 0.44);
  extendFinger(pts, 9, 0.5);
  extendFinger(pts, 13, 0.56);
  extendFinger(pts, 17, 0.62);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'stop');
});

test('classifies Water (3 fingers W-shape)', () => {
  const pts = baseHand();
  extendFinger(pts, 5, 0.44);
  extendFinger(pts, 9, 0.5);
  extendFinger(pts, 13, 0.56);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'water');
});

test('classifies Thank you (2 fingers V-shape)', () => {
  const pts = baseHand();
  extendFinger(pts, 5, 0.45);
  extendFinger(pts, 9, 0.52);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'thank_you');
});

test('classifies Help (single index finger up)', () => {
  const pts = baseHand();
  extendFinger(pts, 5, 0.45);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'help');
});

test('classifies Emergency (thumb, index, pinky extended)', () => {
  const pts = baseHand();
  extendThumbOut(pts);
  extendFinger(pts, 5, 0.45);
  extendFinger(pts, 17, 0.62);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'emergency');
});

test('classifies Pain (closed fist)', () => {
  const pts = baseHand();
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'pain');
});

test('classifies Yes (thumbs up)', () => {
  const pts = baseHand();
  pts[2] = {x: 0.42, y: 0.63, z: 0};
  pts[3] = {x: 0.42, y: 0.56, z: 0};
  pts[4] = {x: 0.42, y: 0.48, z: 0};
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'yes');
});

test('classifies No (thumbs down)', () => {
  const pts = baseHand();
  pts[2] = {x: 0.42, y: 0.63, z: 0};
  pts[3] = {x: 0.42, y: 0.7, z: 0};
  pts[4] = {x: 0.42, y: 0.78, z: 0};
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'no');
});

test('classifies Food (pinched thumb + index + middle tips)', () => {
  const pts = baseHand();
  pts[3] = {x: 0.45, y: 0.55, z: 0};
  pts[4] = {x: 0.47, y: 0.47, z: 0};
  pts[7] = {x: 0.46, y: 0.49, z: 0};
  pts[8] = {x: 0.475, y: 0.465, z: 0};
  pts[11] = {x: 0.49, y: 0.5, z: 0};
  pts[12] = {x: 0.485, y: 0.47, z: 0};
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, 'food');
});

test('rejects unrecognized pose cleanly without hallucinating', () => {
  const pts = baseHand();
  // Ring + pinky only (unsupported pose)
  extendFinger(pts, 13, 0.56);
  extendFinger(pts, 17, 0.62);
  const res = classifyHandLandmarks(pts);
  assert.equal(res.gestureId, null);
});

test('stabilizer requires consistent frames before confirming', () => {
  const stabilizer = new GestureStabilizer({requiredFrames: 3, unrecognizedThresholdFrames: 4});
  const pts = baseHand();
  const painResult = classifyHandLandmarks(pts);

  assert.equal(stabilizer.push(painResult).confirmedGesture, null);
  assert.equal(stabilizer.push(painResult).confirmedGesture, null);
  assert.equal(stabilizer.push(painResult).confirmedGesture, 'pain');
});

test('estimateImageLuminance identifies dark vs bright frames', () => {
  const dark = new Uint8ClampedArray(256).fill(12);
  const bright = new Uint8ClampedArray(256).fill(210);
  assert.ok(estimateImageLuminance(dark) < 30);
  assert.ok(estimateImageLuminance(bright) > 180);
});
