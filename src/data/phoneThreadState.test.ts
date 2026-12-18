import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseChapter1Script } from './chapter1Parser';
import { computePhoneThreadState } from './phoneThreadState';

const scriptPath = path.resolve(process.cwd(), 'src/data/Chapter-1.md');
const { beats } = parseChapter1Script(fs.readFileSync(scriptPath, 'utf-8'));

test('Phone starts hidden and opens River thread on [UI: Phone_Message_Open]', () => {
  const startState = computePhoneThreadState(beats, 0);
  assert.equal(startState.isPhoneVisible, false);

  const riverBeat = beats.find((b) => b.kind === 'phone-text' && b.threadId === 'river');
  assert.ok(riverBeat);
  const riverState = computePhoneThreadState(beats, riverBeat.index);
  assert.equal(riverState.isPhoneVisible, true);
  assert.equal(riverState.activeThreadId, 'river');
  assert.equal(riverState.messages.length, 1);
  assert.equal(riverState.messages[0]?.isSelf, false);
});

test('Phone closes cleanly after [UI: Phone_Message_Close] beat', () => {
  const closeBeat = beats.find((b) => b.phoneClosesAfter && b.threadId === 'river');
  assert.ok(closeBeat);

  const onCloseBeat = computePhoneThreadState(beats, closeBeat.index);
  assert.equal(onCloseBeat.isPhoneVisible, true);

  const afterCloseBeat = computePhoneThreadState(beats, closeBeat.index + 1);
  assert.equal(afterCloseBeat.isPhoneVisible, false);
  assert.equal(afterCloseBeat.activeThreadId, null);
});

test('All 5 phone contact threads open during Chapter 1.1 and 1.2', () => {
  const threads = new Set(
    beats.filter((b) => b.kind === 'phone-text' && b.threadId).map((b) => b.threadId),
  );
  assert.deepEqual(
    [...threads].sort(),
    ['analyst', 'assistant', 'coordinator', 'river', 'team'],
  );
});
