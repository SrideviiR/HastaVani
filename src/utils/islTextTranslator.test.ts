import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVAILABLE_ISL_VIDEO_SIGNS,
  ISL_VIDEO_REGISTRY,
  UNAVAILABLE_ISL_VIDEO_SIGNS,
} from '../data/islVideoRegistry';

import { translateTextToIslVideos } from './islTextTranslator';

test('public registry accurately reports video availability', () => {
  assert.equal(ISL_VIDEO_REGISTRY.length, 74);
  assert.equal(AVAILABLE_ISL_VIDEO_SIGNS.length, 0);
  assert.equal(UNAVAILABLE_ISL_VIDEO_SIGNS.length, 74);

  for (const entry of ISL_VIDEO_REGISTRY) {
    assert.equal(entry.videoUrl, null);
    assert.equal(entry.availabilityStatus, 'unavailable');
  }
});

test('preserves original conversation text when videos are unavailable', () => {
  const input = 'Please wait here. I will bring you some water.';
  const result = translateTextToIslVideos(input);

  assert.equal(result.originalTranscript, input);
  assert.equal(result.playableClips.length, 0);
  assert.equal(result.supportLevel, 'unavailable');
});

test('recognizes complete phrases without fabricating videos', () => {
  const phrases = [
    ['Good morning!', 'Good Morning'],
    ['How are you?', 'How Are You'],
    ["I don't understand.", "I Don't Understand"],
    ['What is your name?', 'What Is Your Name'],
  ];

  for (const [input, signName] of phrases) {
    const result = translateTextToIslVideos(input);

    assert.equal(result.supportLevel, 'unavailable');
    assert.equal(result.playableClips.length, 0);
    assert.equal(
      result.unavailableConcepts[0]?.entry.signName,
      signName
    );
  }
});

test('reports missing Need asset honestly', () => {
  const result = translateTextToIslVideos('Need');

  assert.equal(result.supportLevel, 'unavailable');
  assert.equal(result.playableClips.length, 0);
  assert.equal(
    result.unavailableConcepts[0]?.entry.signName,
    'Need'
  );
});

test('handles unsupported and empty input safely', () => {
  const input = 'Check the thermometer calibration.';
  const result = translateTextToIslVideos(input);

  assert.equal(result.originalTranscript, input);
  assert.equal(result.supportLevel, 'unavailable');
  assert.equal(result.playableClips.length, 0);

  const empty = translateTextToIslVideos('   ');

  assert.equal(empty.supportLevel, 'unavailable');
  assert.equal(empty.playableClips.length, 0);
});

test('registry contains zero duplicate sign IDs', () => {
  const ids = ISL_VIDEO_REGISTRY.map((entry) => entry.id);

  assert.equal(new Set(ids).size, ids.length);
});

test('missing Stop and Left videos use safe fallback', () => {
  for (const sign of ['Stop', 'Left']) {
    const result = translateTextToIslVideos(sign);

    assert.equal(result.supportLevel, 'unavailable');
    assert.equal(result.playableClips.length, 0);
    assert.equal(
      result.unavailableConcepts[0]?.entry.signName,
      sign
    );
  }
});
