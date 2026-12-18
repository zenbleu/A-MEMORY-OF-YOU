import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  SaveManager,
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  type StorageAdapter,
} from './SaveManager';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

test('SaveManager returns default settings when storage is empty', () => {
  const manager = new SaveManager(createMemoryStorage());
  assert.deepEqual(manager.loadSettings(), DEFAULT_SETTINGS);
});

test('SaveManager persists and clamps settings across reloads', () => {
  const storage = createMemoryStorage();
  const manager1 = new SaveManager(storage);
  manager1.saveSettings({
    masterVolume: 140,
    musicVolume: -12,
    sfxVolume: 42.6,
    fullscreen: true,
  });

  const manager2 = new SaveManager(storage);
  assert.deepEqual(manager2.loadSettings(), {
    masterVolume: 100,
    musicVolume: 0,
    sfxVolume: 43,
    fullscreen: true,
  });
});

test('SaveManager recovers gracefully from corrupt JSON in settings', () => {
  const storage = createMemoryStorage();
  storage.setItem(SETTINGS_STORAGE_KEY, '{corrupt json');
  const manager = new SaveManager(storage);
  assert.deepEqual(manager.loadSettings(), DEFAULT_SETTINGS);
});

test('SaveManager reports no save data initially and loads created save data', () => {
  const storage = createMemoryStorage();
  const manager = new SaveManager(storage);
  assert.equal(manager.hasSaveData(), false);
  assert.equal(manager.loadSaveData(), null);

  const created = manager.createNewSave(new Date('2026-11-29T10:00:00.000Z'));
  assert.equal(manager.hasSaveData(), true);
  assert.deepEqual(manager.loadSaveData(), created);
  assert.equal(created.chapterId, 'chapter-1');
  assert.equal(created.sceneId, 'part-1-1-scene-1');
  assert.equal(created.updatedAt, '2026-11-29T10:00:00.000Z');
});

test('SaveManager ignores invalid or corrupt save payloads and clears cleanly', () => {
  const storage = createMemoryStorage();
  storage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ version: 1, slotId: '' }));
  const manager = new SaveManager(storage);
  assert.equal(manager.hasSaveData(), false);
  assert.equal(manager.loadSaveData(), null);

  manager.createNewSave();
  assert.equal(manager.hasSaveData(), true);
  manager.clearSaveData();
  assert.equal(manager.hasSaveData(), false);
});
