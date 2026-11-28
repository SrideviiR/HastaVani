import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeBidirectionalSpeech} from './bidirectionalMatcher';

test('preserves complete everyday sentence and extracts wait + water concept cues', () => {
  const input = 'Please wait here. I will bring you some water.';
  const result = analyzeBidirectionalSpeech(input);

  assert.equal(result.fullSentence, input);
  assert.equal(result.hasUnmappedWords, false);
  const labels = result.concepts.map((c) => c.label);
  assert.ok(labels.includes('Wait'), 'Expected Wait concept cue');
  assert.ok(labels.includes('Water'), 'Expected Water concept cue');
  assert.ok(result.quickReplies.some((r) => r.label.toLowerCase().includes('wait')));
  assert.ok(result.quickReplies.some((r) => r.label.toLowerCase().includes('water')));
});

test('preserves full sentence gracefully even when no visual concept cues match', () => {
  const input = 'The appointment schedule has moved to counter four.';
  const result = analyzeBidirectionalSpeech(input);

  assert.equal(result.fullSentence, input);
  assert.equal(result.hasUnmappedWords, true);
  assert.equal(result.concepts.length, 0);
  assert.ok(result.quickReplies.length >= 4);
});

test('extracts everyday non-medical concepts like travel, food, home, and cost', () => {
  const input = 'Go straight to the bus station near home and pay for food.';
  const result = analyzeBidirectionalSpeech(input);
  const labels = result.concepts.map((c) => c.label);

  assert.ok(labels.includes('Travel / Transport'));
  assert.ok(labels.includes('Home'));
  assert.ok(labels.includes('Food'));
  assert.ok(labels.includes('Cost / Pay'));
});
