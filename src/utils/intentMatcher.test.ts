import test from 'node:test';
import assert from 'node:assert/strict';
import {matchSpokenInput} from './intentMatcher';

test('matches voice navigation and session control commands', () => {
  const start = matchSpokenInput('Start a conversation');
  assert.equal(start.kind, 'command');
  assert.equal(start.commandId, 'start_conversation');

  const repeat = matchSpokenInput('Could you repeat the last message?');
  assert.equal(repeat.kind, 'command');
  assert.equal(repeat.commandId, 'repeat_last');

  const slow = matchSpokenInput('Please speak slowly');
  assert.equal(slow.kind, 'command');
  assert.equal(slow.commandId, 'speak_slowly');

  const lang = matchSpokenInput('Change language to Hindi');
  assert.equal(lang.kind, 'command');
  assert.equal(lang.commandId, 'change_language');
  assert.equal(lang.requestedLanguage, 'hi-IN');

  const correct = matchSpokenInput('Correct my response');
  assert.equal(correct.kind, 'command');
  assert.equal(correct.commandId, 'correct_response');

  const end = matchSpokenInput('End conversation');
  assert.equal(end.kind, 'command');
  assert.equal(end.commandId, 'end_conversation');
});

test('matches natural phrasing variations for doctor-patient questions', () => {
  const onset1 = matchSpokenInput('When did the pain begin?');
  assert.equal(onset1.kind, 'question');
  assert.equal(onset1.intentId, 'pain_onset');
  assert.equal(onset1.options?.length, 3);

  const onset2 = matchSpokenInput('How long has it been hurting?');
  assert.equal(onset2.kind, 'question');
  assert.equal(onset2.intentId, 'pain_onset');

  const loc1 = matchSpokenInput('Where does it hurt?');
  assert.equal(loc1.kind, 'question');
  assert.equal(loc1.intentId, 'pain_location');
  assert.equal(loc1.requiresBodyMap, true);

  const sev1 = matchSpokenInput('How severe is the pain?');
  assert.equal(sev1.kind, 'question');
  assert.equal(sev1.intentId, 'pain_severity');
  assert.equal(sev1.options?.length, 3);

  const sev2 = matchSpokenInput('Can you rate how bad it hurts?');
  assert.equal(sev2.kind, 'question');
  assert.equal(sev2.intentId, 'pain_severity');

  const help = matchSpokenInput('Do you need help?');
  assert.equal(help.kind, 'question');
  assert.equal(help.intentId, 'need_help');
});

test('handles noisy/low-confidence input and unsupported questions honestly', () => {
  const unclear = matchSpokenInput('uh', 0.2);
  assert.equal(unclear.kind, 'unclear');

  const unsupported = matchSpokenInput('Have you traveled outside the city recently?');
  assert.equal(unsupported.kind, 'unsupported');
  assert.equal(unsupported.transcript, 'Have you traveled outside the city recently?');
});

test('Everyday Mode prevents unrelated clinical prompts and Command Mode gating prevents accidental commands', () => {
  // Everyday sentence containing "water" must NOT trigger clinical "Would you like water or food?"
  const everyday = matchSpokenInput('Please wait here. I will bring you some water.', 0.98, {
    allowCommands: false,
    allowClinicalQuestions: false,
  });
  assert.equal(everyday.kind, 'unsupported');
  assert.equal(everyday.intentId, undefined);

  // Normal conversation containing "end conversation" or "change language" must NOT trigger commands when gated off
  const noAccidentalEnd = matchSpokenInput('We will end conversation after checking the bus time.', 0.98, {
    allowCommands: false,
    allowClinicalQuestions: false,
  });
  assert.notEqual(noAccidentalEnd.kind, 'command');

  const noAccidentalLang = matchSpokenInput('Do we need to change language settings?', 0.98, {
    allowCommands: false,
    allowClinicalQuestions: false,
  });
  assert.notEqual(noAccidentalLang.kind, 'command');

  // Clinical Mode matches clinical questions normally
  const clinicalWater = matchSpokenInput('Would you like water or food?', 0.98, {
    allowCommands: false,
    allowClinicalQuestions: true,
  });
  assert.equal(clinicalWater.kind, 'question');
  assert.equal(clinicalWater.intentId, 'water_or_food');

  // Explicit Command Mode allows voice commands
  const explicitCmd = matchSpokenInput('End conversation', 0.98, {
    allowCommands: true,
    allowClinicalQuestions: false,
  });
  assert.equal(explicitCmd.kind, 'command');
  assert.equal(explicitCmd.commandId, 'end_conversation');
});

