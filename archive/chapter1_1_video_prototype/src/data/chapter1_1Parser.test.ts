import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER_1_1_SCENES, parseChapter1_1Script } from './chapter1_1Parser';

const scriptPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/A_Memory_of_You_Chapter_1.1_c3eafc41.txt',
);
const rawScript = fs.readFileSync(scriptPath, 'utf-8');
const beats = parseChapter1_1Script(rawScript);

test('Chapter 1.1 parses all 3 scenes in exact chronological order', () => {
  const sceneOrder: string[] = [];
  for (const beat of beats) {
    if (sceneOrder[sceneOrder.length - 1] !== beat.sceneId) {
      sceneOrder.push(beat.sceneId);
    }
  }
  assert.deepEqual(sceneOrder, ['scene-1', 'scene-2', 'scene-3']);
});

test('All 9 scene videos appear in strict chronological order within their assigned scenes', () => {
  const seenVideosByScene: Record<string, string[]> = {
    'scene-1': [],
    'scene-2': [],
    'scene-3': [],
  };

  for (const beat of beats) {
    const arr = seenVideosByScene[beat.sceneId];
    if (arr[arr.length - 1] !== beat.videoId) {
      arr.push(beat.videoId);
    }
  }

  assert.deepEqual(seenVideosByScene['scene-1'], CHAPTER_1_1_SCENES['scene-1'].videos);
  assert.deepEqual(seenVideosByScene['scene-2'], CHAPTER_1_1_SCENES['scene-2'].videos);
  assert.deepEqual(seenVideosByScene['scene-3'], CHAPTER_1_1_SCENES['scene-3'].videos);
});

test('Opening, transition, and closing lines match the supplied script verbatim', () => {
  assert.equal(
    beats[0]?.text,
    'Morning light slips through a gap in the bedroom curtains and settles across the bed.',
  );
  assert.equal(beats[0]?.videoId, 'scene-01');

  const riverFirst = beats.find((b) => b.speaker === 'River');
  assert.ok(riverFirst);
  assert.equal(riverFirst.kind, 'phone-text');
  assert.equal(
    riverFirst.text,
    "Good morning. Don't skip breakfast today, okay? You were complaining about being hungry last night.",
  );

  const lastBeat = beats[beats.length - 1];
  assert.equal(
    lastBeat?.text,
    'He walks on, steady and unhurried, toward the day he has planned.',
  );
  assert.equal(lastBeat?.sceneId, 'scene-3');
  assert.equal(lastBeat?.videoId, 'scene-09');
});

test('Phone texts, phone call, internal monologue, and spoken dialogue are distinguished accurately', () => {
  const seniorCall = beats.find((b) => b.speaker === 'Senior Manager');
  assert.equal(seniorCall?.kind, 'phone-call');

  const internalLine = beats.find((b) => b.text === 'Seven already.');
  assert.equal(internalLine?.kind, 'internal');
  assert.equal(internalLine?.speaker, 'Caspian');

  const spokenInventory = beats.find((b) => b.text === 'Laptop.');
  assert.equal(spokenInventory?.kind, 'spoken');
  assert.equal(spokenInventory?.speaker, 'Caspian');

  const noteLine = beats.find((b) => b.text.includes('Wear the jacket first. Argue later.'));
  assert.equal(noteLine?.videoId, 'scene-08');
});
