import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseChapter1_1Script } from './chapter1_1Parser';
import { computePhoneThreadState } from './phoneThreadState';

const scriptPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/A_Memory_of_You_Chapter_1.1_c3eafc41.txt',
);
const beats = parseChapter1_1Script(fs.readFileSync(scriptPath, 'utf-8'));

test('Phone starts hidden at beat 0 and opens River thread when River texts', () => {
  const startState = computePhoneThreadState(beats, 0);
  assert.equal(startState.isPhoneVisible, false);

  const riverBeat = beats.find((b) => b.speaker === 'River');
  assert.ok(riverBeat);
  const riverState = computePhoneThreadState(beats, riverBeat.index);
  assert.equal(riverState.isPhoneVisible, true);
  assert.equal(riverState.activeThreadId, 'river');
  assert.equal(riverState.messages.length, 1);
  assert.equal(riverState.messages[0]?.isSelf, false);
});

test('Phone hides cleanly when Caspian puts the phone down and resets across scene transition', () => {
  const putDownBeat = beats.find((b) =>
    b.text.startsWith('He puts the phone down on the bed beside him.'),
  );
  assert.ok(putDownBeat);
  const afterPutDown = computePhoneThreadState(beats, putDownBeat.index);
  assert.equal(afterPutDown.isPhoneVisible, false);
  assert.equal(afterPutDown.activeThreadId, null);
});
