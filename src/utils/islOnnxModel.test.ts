import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeOnnxLogits,
  isOnnxModelLoaded,
  resolveOnnxLabelToDictionaryEntry,
  runOnnxSequenceInference,
} from './islOnnxModel';

test('decodeOnnxLogits applies softmax and respects confidence threshold', () => {
  const labels = ['namaste', 'water', 'school'];
  const strong = decodeOnnxLogits(new Float32Array([4.2, 0.1, -0.5]), labels, 0.78);
  assert.equal(strong.label, 'namaste');
  assert.ok(strong.confidence >= 0.9);

  // Ambiguous near-uniform logits must be rejected below threshold
  const weak = decodeOnnxLogits(new Float32Array([1.0, 0.9, 0.8]), labels, 0.78);
  assert.equal(weak.label, null);
  assert.ok(weak.confidence < 0.78);
});

test('resolveOnnxLabelToDictionaryEntry supports live classes, dictionary-only signs, and new labels', () => {
  const live = resolveOnnxLabelToDictionaryEntry('hospital_doctor');
  assert.equal(live.signId, 'hospital_doctor');
  assert.equal(live.entry?.id, 'isl-hospital-doctor');
  assert.equal(live.displayLabel, 'Doctor / Hospital');

  // Dictionary-only entry becomes predictably usable when a real ONNX model is trained
  const dictOnly = resolveOnnxLabelToDictionaryEntry('good_morning');
  assert.equal(dictOnly.entry?.id, 'ref-good-morning');
  assert.equal(dictOnly.spokenMessage, 'Good morning.');

  const school = resolveOnnxLabelToDictionaryEntry('School');
  assert.equal(school.entry?.id, 'ref-school');

  // Custom class outside the 52-entry guide formats cleanly without hardcoded stubs
  const custom = resolveOnnxLabelToDictionaryEntry('railway_station');
  assert.equal(custom.entry, undefined);
  assert.equal(custom.displayLabel, 'Railway Station');
});

test('runOnnxSequenceInference safely returns null when no ONNX weights are loaded', async () => {
  assert.equal(isOnnxModelLoaded(), false);
  const res = await runOnnxSequenceInference(new Float32Array(24 * 132), 24, 132);
  assert.equal(res, null);
});
