import test from 'node:test';
import assert from 'node:assert/strict';
import {LandmarkPoint} from '../types/communication';
import {
  classifyExpandedIslFrame,
  ExpandedSignStabilizer,
  extractHolisticFeatureVector,
  ISL_CONFIDENCE_THRESHOLD,
  PoseSummary,
  TemporalLandmarkBuffer,
} from './islFeatureExtractor';

function makeHand(overrides: Partial<Record<number, LandmarkPoint>> = {}): LandmarkPoint[] {
  // Neutral upright open hand centered around x=0.5, y=0.6
  const base: LandmarkPoint[] = [
    {x: 0.5, y: 0.72, z: 0}, // 0 wrist
    {x: 0.44, y: 0.68, z: 0}, // 1 thumb_cmc
    {x: 0.4, y: 0.64, z: 0}, // 2 thumb_mcp
    {x: 0.36, y: 0.58, z: 0}, // 3 thumb_ip
    {x: 0.32, y: 0.52, z: 0}, // 4 thumb_tip
    {x: 0.44, y: 0.57, z: 0}, // 5 index_mcp
    {x: 0.44, y: 0.49, z: 0}, // 6 index_pip
    {x: 0.44, y: 0.43, z: 0}, // 7 index_dip
    {x: 0.44, y: 0.38, z: 0}, // 8 index_tip
    {x: 0.49, y: 0.56, z: 0}, // 9 middle_mcp
    {x: 0.49, y: 0.47, z: 0}, // 10 middle_pip
    {x: 0.49, y: 0.41, z: 0}, // 11 middle_dip
    {x: 0.49, y: 0.35, z: 0}, // 12 middle_tip
    {x: 0.54, y: 0.57, z: 0}, // 13 ring_mcp
    {x: 0.54, y: 0.49, z: 0}, // 14 ring_pip
    {x: 0.54, y: 0.43, z: 0}, // 15 ring_dip
    {x: 0.54, y: 0.38, z: 0}, // 16 ring_tip
    {x: 0.58, y: 0.59, z: 0}, // 17 pinky_mcp
    {x: 0.58, y: 0.52, z: 0}, // 18 pinky_pip
    {x: 0.58, y: 0.47, z: 0}, // 19 pinky_dip
    {x: 0.58, y: 0.42, z: 0}, // 20 pinky_tip
  ];
  for (const [k, pt] of Object.entries(overrides)) {
    if (pt) base[Number(k)] = pt;
  }
  return base;
}

function shiftHand(hand: LandmarkPoint[], dx: number, dy: number): LandmarkPoint[] {
  return hand.map((p) => ({x: p.x + dx, y: p.y + dy, z: p.z}));
}

function makeCurledFist(cx = 0.5, cy = 0.65): LandmarkPoint[] {
  const hand = makeHand({
    3: {x: 0.45, y: 0.62, z: 0},
    4: {x: 0.49, y: 0.63, z: 0},
    6: {x: 0.45, y: 0.59, z: 0},
    8: {x: 0.45, y: 0.65, z: 0},
    10: {x: 0.5, y: 0.59, z: 0},
    12: {x: 0.5, y: 0.65, z: 0},
    14: {x: 0.54, y: 0.6, z: 0},
    16: {x: 0.54, y: 0.66, z: 0},
    18: {x: 0.58, y: 0.61, z: 0},
    20: {x: 0.58, y: 0.67, z: 0},
  });
  return shiftHand(hand, cx - 0.5, cy - 0.72);
}

test('extractHolisticFeatureVector always returns 132 normalized floats', () => {
  const vec = extractHolisticFeatureVector({
    hands: [makeHand()],
    timestampMs: 100,
  });
  assert.equal(vec.length, 132);
  assert.equal(vec[0], 0); // Wrist centered
  assert.equal(vec[1], 0);
});

test('recognizes two-hand ISL signs: namaste, home, book_study, hospital_doctor', () => {
  // Namaste: both open hands close together
  const hLeft = shiftHand(makeHand(), -0.04, 0);
  const hRight = shiftHand(makeHand(), 0.04, 0);
  const namaste = classifyExpandedIslFrame({hands: [hLeft, hRight], timestampMs: 100});
  assert.equal(namaste.signId, 'namaste');
  assert.equal(namaste.modality, 'Two-hand');
  assert.ok(namaste.confidence >= ISL_CONFIDENCE_THRESHOLD);

  // Book / study: two open hands side by side horizontally
  const bLeft = shiftHand(makeHand(), -0.15, 0);
  const bRight = shiftHand(makeHand(), 0.15, 0);
  const book = classifyExpandedIslFrame({hands: [bLeft, bRight], timestampMs: 120});
  assert.equal(book.signId, 'book_study');

  // Home: wrists wider apart, middle tips meeting at roof peak
  const roofLeft = shiftHand(makeHand({12: {x: 0.58, y: 0.35, z: 0}}), -0.1, 0);
  const roofRight = shiftHand(makeHand({12: {x: 0.42, y: 0.35, z: 0}}), 0.1, 0);
  const home = classifyExpandedIslFrame({hands: [roofLeft, roofRight], timestampMs: 140});
  assert.equal(home.signId, 'home');

  // Hospital / Doctor: two index fingers touching/crossing
  const idxBase = makeCurledFist(0.5, 0.72);
  idxBase[6] = {x: 0.48, y: 0.49, z: 0};
  idxBase[8] = {x: 0.5, y: 0.36, z: 0};
  const doc1 = shiftHand(idxBase, -0.03, 0);
  const doc2 = shiftHand(idxBase, 0.03, 0);
  const doctor = classifyExpandedIslFrame({hands: [doc1, doc2], timestampMs: 160});
  assert.equal(doctor.signId, 'hospital_doctor');
});

test('recognizes single-hand orientation and finger signs: wait, turn_left, turn_right, restroom, call_family', () => {
  // Wait: flat horizontal/downward palm (wrist at top, mcp/pip/tip extending downward)
  const waitHand = makeHand({
    0: {x: 0.5, y: 0.45, z: 0},
    1: {x: 0.44, y: 0.49, z: 0},
    2: {x: 0.4, y: 0.53, z: 0},
    3: {x: 0.42, y: 0.58, z: 0},
    4: {x: 0.46, y: 0.61, z: 0},
    5: {x: 0.44, y: 0.6, z: 0},
    6: {x: 0.44, y: 0.68, z: 0},
    8: {x: 0.44, y: 0.79, z: 0},
    9: {x: 0.49, y: 0.61, z: 0},
    10: {x: 0.49, y: 0.7, z: 0},
    12: {x: 0.49, y: 0.82, z: 0},
    13: {x: 0.54, y: 0.6, z: 0},
    14: {x: 0.54, y: 0.68, z: 0},
    16: {x: 0.54, y: 0.79, z: 0},
    17: {x: 0.58, y: 0.58, z: 0},
    18: {x: 0.58, y: 0.66, z: 0},
    20: {x: 0.58, y: 0.76, z: 0},
  });
  const waitRes = classifyExpandedIslFrame({hands: [waitHand], timestampMs: 200});
  assert.equal(waitRes.signId, 'wait');

  // Turn Left: only index pointing left
  const leftHand = makeCurledFist(0.5, 0.72);
  leftHand[6] = {x: 0.33, y: 0.57, z: 0};
  leftHand[8] = {x: 0.21, y: 0.57, z: 0};
  assert.equal(classifyExpandedIslFrame({hands: [leftHand], timestampMs: 220}).signId, 'turn_left');

  // Turn Right: only index pointing right
  const rightHand = makeCurledFist(0.5, 0.72);
  rightHand[6] = {x: 0.58, y: 0.57, z: 0};
  rightHand[8] = {x: 0.71, y: 0.57, z: 0};
  assert.equal(classifyExpandedIslFrame({hands: [rightHand], timestampMs: 240}).signId, 'turn_right');

  // Restroom: pinky only up
  const pinkyHand = makeCurledFist(0.5, 0.72);
  pinkyHand[18] = {x: 0.58, y: 0.51, z: 0};
  pinkyHand[20] = {x: 0.58, y: 0.39, z: 0};
  assert.equal(classifyExpandedIslFrame({hands: [pinkyHand], timestampMs: 260}).signId, 'restroom');

  // Call Family: thumb + pinky extended
  const phoneHand = [...pinkyHand];
  phoneHand[3] = {x: 0.36, y: 0.58, z: 0};
  phoneHand[4] = {x: 0.3, y: 0.52, z: 0};
  assert.equal(classifyExpandedIslFrame({hands: [phoneHand], timestampMs: 280}).signId, 'call_family');
});

test('recognizes body-relative signs (sorry, please, sleep_rest) when pose is provided', () => {
  const pose: PoseSummary = {
    nose: {x: 0.5, y: 0.28, z: 0},
    leftShoulder: {x: 0.34, y: 0.48, z: 0},
    rightShoulder: {x: 0.66, y: 0.48, z: 0},
  };

  // Sorry: closed fist over chest
  const chestFist = makeCurledFist(0.5, 0.64);
  const sorryRes = classifyExpandedIslFrame({hands: [chestFist], pose, timestampMs: 300});
  assert.equal(sorryRes.signId, 'sorry');
  assert.equal(sorryRes.modality, 'Body-relative');

  // Please: open flat palm over chest
  const chestPalm = shiftHand(makeHand(), 0, -0.05);
  const pleaseRes = classifyExpandedIslFrame({hands: [chestPalm], pose, timestampMs: 320});
  assert.equal(pleaseRes.signId, 'please');

  // Sleep / Rest: flat palm beside cheek (kept inside camera margin)
  const cheekPalm = shiftHand(makeHand(), 0.16, -0.26);
  const sleepRes = classifyExpandedIslFrame({hands: [cheekPalm], pose, timestampMs: 340});
  assert.equal(sleepRes.signId, 'sleep_rest');
});

test('recognizes dynamic wave_goodbye sequence and enforces cooldown anti-repeat', () => {
  const buffer = new TemporalLandmarkBuffer(18);
  const stabilizer = new ExpandedSignStabilizer({staticRequiredFrames: 5, dynamicRequiredFrames: 2});

  // Lateral oscillation: left -> right -> left -> right
  const xOffsets = [-0.08, -0.02, 0.05, 0.1, 0.04, -0.03, -0.09, -0.01, 0.07, 0.11];
  let confirmedCount = 0;

  xOffsets.forEach((dx, idx) => {
    const t = 1000 + idx * 70;
    const frameHand = shiftHand(makeHand(), dx, 0);
    const res = classifyExpandedIslFrame({hands: [frameHand], timestampMs: t}, buffer);
    const stab = stabilizer.push(res, buffer, t);
    if (stab.confirmedSign?.signId === 'wave_goodbye') {
      confirmedCount += 1;
    }
  });

  assert.equal(confirmedCount, 1, 'wave_goodbye should fire once and honor 2.2s cooldown');
});

test('rejects ambiguous handshape cleanly instead of returning a false prediction', () => {
  // Middle + ring only (not mapped to any supported sign)
  const ambiguous = makeCurledFist(0.5, 0.72);
  ambiguous[10] = {x: 0.49, y: 0.47, z: 0};
  ambiguous[12] = {x: 0.49, y: 0.35, z: 0};
  ambiguous[14] = {x: 0.54, y: 0.49, z: 0};
  ambiguous[16] = {x: 0.54, y: 0.38, z: 0};

  const res = classifyExpandedIslFrame({hands: [ambiguous], timestampMs: 500});
  assert.equal(res.signId, null);
  assert.equal(res.confidence, 0);
});

test('synthetically verifies remaining 6 classes: drink_tea, more, finish_done, come, go, happy', () => {
  // Note: Synthetic landmarks verify rule geometry only, not real-world signer accuracy.
  const pose: PoseSummary = {
    nose: {x: 0.5, y: 0.28, z: 0},
    leftShoulder: {x: 0.34, y: 0.48, z: 0},
    rightShoulder: {x: 0.66, y: 0.48, z: 0},
  };

  // 1. drink_tea: C-grip near mouth/nose (thumb-index gap between 0.32*palmSize and 0.82*palmSize)
  const teaHand = makeCurledFist(0.5, 0.42);
  teaHand[3] = {x: 0.4, y: 0.34, z: 0};
  teaHand[4] = {x: 0.41, y: 0.3, z: 0};
  teaHand[6] = {x: 0.44, y: 0.23, z: 0};
  teaHand[8] = {x: 0.48, y: 0.25, z: 0};
  const teaRes = classifyExpandedIslFrame({hands: [teaHand], pose, timestampMs: 600});
  assert.equal(teaRes.signId, 'drink_tea');
  assert.equal(teaRes.modality, 'Body-relative');

  // 2. more: two pinched hands meeting near center
  const pinchHand = makeCurledFist(0.5, 0.72);
  pinchHand[3] = {x: 0.44, y: 0.56, z: 0};
  pinchHand[4] = {x: 0.46, y: 0.52, z: 0};
  pinchHand[6] = {x: 0.45, y: 0.54, z: 0};
  pinchHand[8] = {x: 0.46, y: 0.51, z: 0};
  const mLeft = shiftHand(pinchHand, -0.04, 0);
  const mRight = shiftHand(pinchHand, 0.04, 0);
  const moreRes = classifyExpandedIslFrame({hands: [mLeft, mRight], timestampMs: 650});
  assert.equal(moreRes.signId, 'more');
  assert.equal(moreRes.modality, 'Two-hand');

  // 3. happy: both open hands lifting upward (dy < -0.07) across >= 8 frames
  const happyBuf = new TemporalLandmarkBuffer(24);
  let happySign: string | null = null;
  for (let i = 0; i < 10; i++) {
    const dy = -i * 0.015;
    const hL = shiftHand(makeHand(), -0.14, dy);
    const hR = shiftHand(makeHand(), 0.14, dy);
    const r = classifyExpandedIslFrame({hands: [hL, hR], timestampMs: 1000 + i * 60}, happyBuf);
    if (r.signId === 'happy') happySign = r.signId;
  }
  assert.equal(happySign, 'happy');

  // 4. finish_done: both open palms separating outward (endSep - startSep > 0.13)
  const finishBuf = new TemporalLandmarkBuffer(24);
  let finishSign: string | null = null;
  for (let i = 0; i < 10; i++) {
    const sep = 0.05 + i * 0.015;
    const hL = shiftHand(makeHand(), -sep, 0);
    const hR = shiftHand(makeHand(), sep, 0);
    const r = classifyExpandedIslFrame({hands: [hL, hR], timestampMs: 2000 + i * 60}, finishBuf);
    if (r.signId === 'finish_done') finishSign = r.signId;
  }
  assert.equal(finishSign, 'finish_done');

  // 5. come: single-hand vertical beckoning oscillation (yReversals >= 2, ySpan > 0.09, xSpan < 0.14)
  const comeBuf = new TemporalLandmarkBuffer(24);
  const yOffsets = [0.06, 0.01, -0.06, -0.01, 0.06, 0.01, -0.06, -0.01, 0.05, -0.05];
  let comeSign: string | null = null;
  yOffsets.forEach((dy, idx) => {
    const r = classifyExpandedIslFrame(
      {hands: [shiftHand(makeHand(), 0, dy)], timestampMs: 3000 + idx * 60},
      comeBuf
    );
    if (r.signId === 'come') comeSign = r.signId;
  });
  assert.equal(comeSign, 'come');

  // 6. go: steady horizontal outward sweep (xReversals === 0, netDx > 0.16, ySpan < 0.1)
  const goBuf = new TemporalLandmarkBuffer(24);
  let goSign: string | null = null;
  for (let i = 0; i < 10; i++) {
    const dx = -0.12 + i * 0.03;
    const r = classifyExpandedIslFrame(
      {hands: [shiftHand(makeHand(), dx, 0)], timestampMs: 4000 + i * 60},
      goBuf
    );
    if (r.signId === 'go') goSign = r.signId;
  }
  assert.equal(goSign, 'go');

  // 7. money_pay: thumb + index pinched into O-ring while middle, ring, pinky stay extended
  const moneyHand = makeHand({
    3: {x: 0.43, y: 0.54, z: 0},
    4: {x: 0.44, y: 0.48, z: 0},
    6: {x: 0.44, y: 0.51, z: 0},
    8: {x: 0.45, y: 0.49, z: 0},
  });
  const moneyRes = classifyExpandedIslFrame({hands: [moneyHand], timestampMs: 4500});
  assert.equal(moneyRes.signId, 'money_pay');
  assert.equal(moneyRes.modality, 'Single-hand');
});

test('TemporalLandmarkBuffer builds 24x132 resampled ONNX sequence matrix once 8+ frames exist', () => {
  const buf = new TemporalLandmarkBuffer(24);
  for (let i = 0; i < 7; i++) {
    buf.pushHolisticVector({hands: [makeHand()], timestampMs: 100 + i * 50});
  }
  assert.equal(buf.getSequenceMatrix(24, 132, 8), null);

  buf.pushHolisticVector({hands: [makeHand()], timestampMs: 500});
  const matrix = buf.getSequenceMatrix(24, 132, 8);
  assert.ok(matrix instanceof Float32Array);
  assert.equal(matrix.length, 24 * 132);
});

