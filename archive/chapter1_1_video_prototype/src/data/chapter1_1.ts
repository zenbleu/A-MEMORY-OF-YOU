import rawChapter1_1 from '../../public/assets/aistudio/A_Memory_of_You_Chapter_1.1_c3eafc41.txt?raw';
import { parseChapter1_1Script } from './chapter1_1Parser';

export const CHAPTER_1_1_ID = 'chapter-1-1';
export const CHAPTER_1_1_TITLE = 'Chapter 1.1 — A Perfect Morning';
export const CHAPTER_1_1_BEATS = parseChapter1_1Script(rawChapter1_1);
