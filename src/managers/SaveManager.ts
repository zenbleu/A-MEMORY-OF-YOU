import type { GameSettings, SaveData } from '../types/game';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const SETTINGS_STORAGE_KEY = 'amoy.settings.v1';
export const SAVE_STORAGE_KEY = 'amoy.save.latest.v1';
export const SAVE_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 80,
  musicVolume: 75,
  sfxVolume: 80,
  fullscreen: false,
};

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    masterVolume: clampVolume(obj.masterVolume, DEFAULT_SETTINGS.masterVolume),
    musicVolume: clampVolume(obj.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampVolume(obj.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    fullscreen: typeof obj.fullscreen === 'boolean' ? obj.fullscreen : DEFAULT_SETTINGS.fullscreen,
  };
}

export function isValidSaveData(raw: unknown): raw is SaveData {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.version === 'number' &&
    obj.version >= 1 &&
    typeof obj.slotId === 'string' &&
    obj.slotId.trim().length > 0 &&
    typeof obj.chapterId === 'string' &&
    obj.chapterId.trim().length > 0 &&
    typeof obj.chapterTitle === 'string' &&
    typeof obj.sceneId === 'string' &&
    obj.sceneId.trim().length > 0 &&
    typeof obj.lineIndex === 'number' &&
    Number.isFinite(obj.lineIndex) &&
    obj.lineIndex >= 0 &&
    typeof obj.updatedAt === 'string' &&
    obj.updatedAt.trim().length > 0 &&
    typeof obj.flags === 'object' &&
    obj.flags !== null &&
    !Array.isArray(obj.flags)
  );
}

export function createPreliminarySaveData(now: Date = new Date()): SaveData {
  return {
    version: SAVE_SCHEMA_VERSION,
    slotId: 'autosave',
    chapterId: 'chapter-1',
    chapterTitle: 'Chapter 1 — The Perfect Life',
    sceneId: 'part-1-1-scene-1',
    lineIndex: 0,
    flags: { completedChapter1: false },
    updatedAt: now.toISOString(),
  };
}

export class SaveManager {
  private readonly storage: StorageAdapter | null;

  constructor(storage?: StorageAdapter | null) {
    this.storage = storage === undefined ? getBrowserStorage() : storage;
  }

  loadSettings(): GameSettings {
    if (!this.storage) {
      return { ...DEFAULT_SETTINGS };
    }
    try {
      const raw = this.storage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_SETTINGS };
      }
      return sanitizeSettings(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: GameSettings): GameSettings {
    const sanitized = sanitizeSettings(settings);
    if (this.storage) {
      try {
        this.storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
      } catch {
        // Ignore storage quota or private browsing write failures gracefully.
      }
    }
    return sanitized;
  }

  hasSaveData(): boolean {
    return this.loadSaveData() !== null;
  }

  loadSaveData(): SaveData | null {
    if (!this.storage) {
      return null;
    }
    try {
      const raw = this.storage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      return isValidSaveData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  createNewSave(now: Date = new Date()): SaveData {
    const save = createPreliminarySaveData(now);
    return this.saveProgress(save);
  }

  saveProgress(data: SaveData): SaveData {
    if (!isValidSaveData(data)) {
      throw new Error('Invalid save data structure');
    }
    if (this.storage) {
      try {
        this.storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Ignore storage quota or private browsing write failures gracefully.
      }
    }
    return data;
  }

  clearSaveData(): void {
    if (this.storage) {
      try {
        this.storage.removeItem(SAVE_STORAGE_KEY);
      } catch {
        // Ignore storage errors gracefully.
      }
    }
  }
}

export const defaultSaveManager = new SaveManager();
