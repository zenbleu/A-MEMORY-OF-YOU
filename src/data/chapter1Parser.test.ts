import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BACKGROUND_ASSETS, CG_ASSETS, SPRITE_ASSETS } from './chapter1Assets';
import { parseChapter1Script } from './chapter1Parser';

const scriptPath = path.resolve(process.cwd(), 'src/data/Chapter-1.md');
const rawScript = fs.readFileSync(scriptPath, 'utf-8');
const { beats, scenes } = parseChapter1Script(rawScript);

test('Chapter 1 parses all 4 parts (1.1 through 1.4) in exact chronological order', () => {
  const partOrder: string[] = [];
  for (const beat of beats) {
    if (partOrder[partOrder.length - 1] !== beat.partId) {
      partOrder.push(beat.partId);
    }
  }
  assert.deepEqual(partOrder, ['part-1-1', 'part-1-2', 'part-1-3', 'part-1-4']);
  assert.ok(Object.keys(scenes).length >= 21);
});

test('Every background, sprite, and CG referenced in Chapter 1 resolves to an existing static image on disk', () => {
  const publicDir = path.resolve(process.cwd(), 'public');

  for (const beat of beats) {
    const bgRel = BACKGROUND_ASSETS[beat.bg];
    assert.ok(bgRel, `Missing BACKGROUND_ASSETS entry for ${beat.bg}`);
    assert.ok(!bgRel.endsWith('.mp4') && !bgRel.endsWith('.webm'));
    assert.ok(
      fs.existsSync(path.join(publicDir, bgRel.replace(/^\.\//, ''))),
      `Background file missing on disk: ${bgRel}`,
    );

    if (beat.sprite !== 'None') {
      assert.ok(!beat.sprite.includes('River_Jacket'), 'Retired River_Jacket sprite must not be used');
      const spriteRel = SPRITE_ASSETS[beat.sprite];
      assert.ok(spriteRel, `Missing SPRITE_ASSETS entry for ${beat.sprite}`);
      assert.ok(!spriteRel.endsWith('.mp4') && !spriteRel.endsWith('.webm'));
      assert.ok(
        fs.existsSync(path.join(publicDir, spriteRel.replace(/^\.\//, ''))),
        `Sprite file missing on disk: ${spriteRel}`,
      );
    }

    if (beat.cg) {
      const cgRel = CG_ASSETS[beat.cg];
      assert.ok(cgRel, `Missing CG_ASSETS entry for ${beat.cg}`);
      assert.ok(!cgRel.endsWith('.mp4') && !cgRel.endsWith('.webm'));
      assert.ok(
        fs.existsSync(path.join(publicDir, cgRel.replace(/^\.\//, ''))),
        `CG file missing on disk: ${cgRel}`,
      );
    }
  }
});

test('Wardrobe rules, three static Memory 1 CGs, and opening/closing beats match Chapter-1.md', () => {
  assert.equal(
    beats[0]?.text,
    'Morning light slips through the curtains onto the empty half of the bed. Caspian reaches for his buzzing phone.',
  );
  assert.equal(beats[0]?.bg, 'Apartment_Bedroom_Morning');

  const pajamaBeat = beats.find((b) => b.sprite === 'Caspian_Pajama_Sleepy');
  assert.ok(pajamaBeat);
  assert.equal(pajamaBeat.partId, 'part-1-1');

  const firstSuitBeat = beats.find((b) => b.sprite === 'Caspian_Suit_Neutral');
  assert.ok(firstSuitBeat);
  assert.ok(firstSuitBeat.index > pajamaBeat.index);

  const riverCasualBeats = beats.filter((b) => b.sprite.startsWith('River_Casual_'));
  assert.ok(riverCasualBeats.length > 0);

  const seenCgs: string[] = [];
  for (const beat of beats) {
    if (beat.cg && seenCgs[seenCgs.length - 1] !== beat.cg) {
      seenCgs.push(beat.cg);
    }
  }
  assert.deepEqual(seenCgs, [
    'Memory1_FirstDate_Arrival',
    'Memory1_FirstDate',
    'Memory1_Toast',
  ]);

  const lastBeat = beats[beats.length - 1];
  assert.equal(
    lastBeat?.text,
    'Far behind them in the empty corner booth, the lamp glows over the untouched wine glass.',
  );
  assert.equal(lastBeat?.partId, 'part-1-4');
  assert.equal(lastBeat?.cg, null);
});

test('All 6 [CHOICE] blocks and [SET] variable updates are preserved accurately', () => {
  const choiceBeats = beats.filter((b) => b.kind === 'choice');
  assert.equal(choiceBeats.length, 6);

  for (const cb of choiceBeats) {
    assert.equal(cb.choices?.length, 2);
    assert.ok(cb.choices?.[0]?.outcomeBeats.length);
    assert.ok(cb.choices?.[1]?.outcomeBeats.length);
  }

  const setVars = choiceBeats
    .flatMap((cb) => cb.choices ?? [])
    .map((opt) => opt.variableDelta?.variable)
    .filter(Boolean);

  assert.ok(setVars.includes('caspian_analytical'));
  assert.ok(setVars.includes('rel_alastair'));
  assert.ok(setVars.includes('rel_family'));
  assert.ok(setVars.includes('inv_curiosity'));
});
