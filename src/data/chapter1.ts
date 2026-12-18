import rawChapter1 from './Chapter-1.md?raw';
import { parseChapter1Script } from './chapter1Parser';

export const CHAPTER_1_ID = 'chapter-1';
export const CHAPTER_1_TITLE = 'Chapter 1 — The Perfect Life';

const parsed = parseChapter1Script(rawChapter1);

export const CHAPTER_1_BEATS = parsed.beats;
export const CHAPTER_1_SCENES = parsed.scenes;
