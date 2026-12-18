import type {
  BackgroundId,
  BgmId,
  CgId,
  ChapterPartId,
  ChapterVariableName,
  ChoiceOption,
  ChoiceOutcomeBeat,
  ChoiceVariableDelta,
  PhoneThreadId,
  ScriptBeat,
  SfxId,
  SpriteId,
} from '../types/game';

export interface SceneMetadata {
  id: string;
  partId: ChapterPartId;
  partTitle: string;
  title: string;
  subtitle: string;
}

export interface ParsedChapter1 {
  beats: ScriptBeat[];
  scenes: Record<string, SceneMetadata>;
}

const PART_TITLES: Record<ChapterPartId, string> = {
  'part-1-1': 'Chapter 1.1 — A Perfect Morning',
  'part-1-2': 'Chapter 1.2 — The Boyfriend',
  'part-1-3': 'Chapter 1.3 — The Family He Wants',
  'part-1-4': 'Chapter 1.4 — The Wine Glass',
};

const SPEAKER_THREAD_MAP: Record<string, PhoneThreadId> = {
  River: 'river',
  'Project Coordinator': 'coordinator',
  'Executive Assistant': 'assistant',
  'Team Member': 'team',
  'Finance Analyst': 'analyst',
};

const KNOWN_SPEAKERS = [
  'Caspian (memory) — Internal',
  'Caspian — Internal',
  'Caspian (memory)',
  'River (memory)',
  'Esther (off-screen)',
  'Project Coordinator',
  'Executive Assistant',
  'Senior Manager',
  'Finance Analyst',
  'Team Member',
  'External Partner',
  'News Alert',
  'Colleague',
  'Caspian',
  'River',
  'Esther',
  'Cedric',
  'Theodore',
  'Host',
  'Waiter',
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SPEAKER_PREFIX_RE = new RegExp(
  `(?:^|\\s)(${KNOWN_SPEAKERS.map(escapeRegex).join('|')}):(?=\\s)`,
  'g',
);

const INLINE_TAG_RE =
  /\[(BG|BGM|SFX|SPRITE|UI|CG):\s*([^\]]+)\]|\[(SCENE TRANSITION|END OF SCENE|END OF PART 1\.[1-4]|END OF MEMORY|END OF CHAPTER 1|MEMORY 1 — THE FIRST DATE|CHOICE|END CHOICE)\]/g;

function unescapeMarkdown(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\\_/g, '_')
    .replace(/\\\[/g, '[')
    .replace(/\\\]/g, ']')
    .replace(/\\!/g, '!')
    .replace(/\\&/g, '&');
}

function toTitleCase(input: string): string {
  const minor = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'on', 'the', 'to']);
  return input
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) => {
      if (index > 0 && minor.has(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function formatSceneTitle(sceneNum: string, rawTitle: string): string {
  return `Scene ${sceneNum} — ${toTitleCase(rawTitle.trim())}`;
}

interface TextSegment {
  speaker: string | null;
  text: string;
}

function splitSpeakerSegments(rawSegment: string): TextSegment[] {
  const cleaned = rawSegment.trim();
  if (!cleaned) {
    return [];
  }

  SPEAKER_PREFIX_RE.lastIndex = 0;
  const matches: Array<{ speaker: string; matchStart: number; textStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = SPEAKER_PREFIX_RE.exec(cleaned)) !== null) {
    const speaker = m[1];
    const colonIdx = cleaned.indexOf(':', m.index);
    const matchStart = m[0].startsWith(' ') || m[0].startsWith('\t') ? m.index + 1 : m.index;
    matches.push({
      speaker,
      matchStart,
      textStart: colonIdx + 1,
    });
  }

  if (matches.length === 0) {
    return [{ speaker: null, text: cleaned }];
  }

  const segments: TextSegment[] = [];
  const leading = cleaned.slice(0, matches[0].matchStart).trim();
  if (leading) {
    segments.push({ speaker: null, text: leading });
  }

  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].matchStart : cleaned.length;
    const body = cleaned.slice(current.textStart, nextStart).trim();
    if (body) {
      segments.push({ speaker: current.speaker, text: body });
    }
  }

  return segments;
}

function classifySegment(
  rawSpeaker: string | null,
  text: string,
  isPhoneOpen: boolean,
  activeThread: PhoneThreadId | undefined,
  inPhoneCall: boolean,
): {
  kind: ScriptBeat['kind'];
  speaker: string | null;
  subLabel: string | null;
  threadId?: PhoneThreadId;
  nextThread?: PhoneThreadId;
  isSelfMessage?: boolean;
} {
  if (!rawSpeaker) {
    return {
      kind: 'narration',
      speaker: null,
      subLabel: null,
      nextThread: activeThread,
    };
  }

  if (rawSpeaker === 'Caspian — Internal') {
    return {
      kind: 'internal',
      speaker: 'Caspian',
      subLabel: 'Internal',
      nextThread: activeThread,
    };
  }

  if (rawSpeaker === 'Caspian (memory) — Internal') {
    return {
      kind: 'internal',
      speaker: 'Caspian',
      subLabel: 'Memory · Internal',
      nextThread: activeThread,
    };
  }

  if (rawSpeaker === 'Caspian (memory)') {
    return {
      kind: 'spoken',
      speaker: 'Caspian',
      subLabel: 'Memory',
      nextThread: activeThread,
    };
  }

  if (rawSpeaker === 'River (memory)') {
    return {
      kind: 'spoken',
      speaker: 'River',
      subLabel: 'Memory',
      nextThread: activeThread,
    };
  }

  if (rawSpeaker === 'Esther (off-screen)') {
    return {
      kind: 'spoken',
      speaker: 'Esther',
      subLabel: 'Off-Screen',
      nextThread: activeThread,
    };
  }

  if (rawSpeaker === 'News Alert') {
    return {
      kind: 'notification',
      speaker: 'News Alert',
      subLabel: 'News Alert',
      nextThread: activeThread,
    };
  }

  if (isPhoneOpen && rawSpeaker in SPEAKER_THREAD_MAP) {
    const mapped = SPEAKER_THREAD_MAP[rawSpeaker];
    return {
      kind: 'phone-text',
      speaker: rawSpeaker,
      subLabel: 'Text Message',
      threadId: mapped,
      nextThread: mapped,
      isSelfMessage: false,
    };
  }

  if (isPhoneOpen && rawSpeaker === 'Caspian') {
    const thread = activeThread ?? 'river';
    return {
      kind: 'phone-text',
      speaker: 'Caspian',
      subLabel: 'Text Message',
      threadId: thread,
      nextThread: thread,
      isSelfMessage: true,
    };
  }

  if (
    inPhoneCall &&
    (rawSpeaker === 'Senior Manager' ||
      rawSpeaker === 'External Partner' ||
      rawSpeaker === 'Caspian')
  ) {
    return {
      kind: 'phone-call',
      speaker: rawSpeaker,
      subLabel: 'Phone Call',
      nextThread: activeThread,
    };
  }

  void text;
  return {
    kind: 'spoken',
    speaker: rawSpeaker,
    subLabel: null,
    nextThread: activeThread,
  };
}

function parseChoiceOptionLine(rawLine: string): ChoiceOption | null {
  const cleaned = rawLine.replace(/\[END CHOICE\].*$/g, '').trim();
  const optMatch = cleaned.match(/^-\s*Option\s+(A|B):\s*(.+)$/);
  if (!optMatch) {
    return null;
  }

  const id = optMatch[1] as 'A' | 'B';
  let remainder = optMatch[2].trim();
  let variableDelta: ChoiceVariableDelta | undefined;

  const setMatch = remainder.match(/`?\[SET:\s*([a-z_]+)\s+([+-]\d+)\]`?/);
  let label = '';
  let outcomeRaw = '';

  if (setMatch && setMatch.index !== undefined) {
    label = remainder.slice(0, setMatch.index).trim();
    outcomeRaw = remainder.slice(setMatch.index + setMatch[0].length).trim();
    variableDelta = {
      variable: setMatch[1] as ChapterVariableName,
      delta: Number(setMatch[2]),
    };
  } else {
    SPEAKER_PREFIX_RE.lastIndex = 0;
    const firstSpeaker = SPEAKER_PREFIX_RE.exec(remainder);
    if (firstSpeaker && firstSpeaker.index !== undefined) {
      const splitIdx =
        firstSpeaker[0].startsWith(' ') || firstSpeaker[0].startsWith('\t')
          ? firstSpeaker.index + 1
          : firstSpeaker.index;
      label = remainder.slice(0, splitIdx).trim();
      outcomeRaw = remainder.slice(splitIdx).trim();
    } else {
      label = remainder;
    }
  }

  const segments = splitSpeakerSegments(outcomeRaw);
  const outcomeBeats: ChoiceOutcomeBeat[] = segments.map((seg) => {
    const classified = classifySegment(seg.speaker, seg.text, false, undefined, false);
    return {
      kind:
        classified.kind === 'internal'
          ? 'internal'
          : classified.kind === 'spoken'
            ? 'spoken'
            : 'narration',
      speaker: classified.speaker,
      subLabel: classified.subLabel,
      text: seg.text,
    };
  });

  return {
    id,
    label,
    variableDelta,
    outcomeBeats,
  };
}

export function parseChapter1Script(rawText: string): ParsedChapter1 {
  const lines = unescapeMarkdown(rawText).split('\n');
  const beats: ScriptBeat[] = [];
  const scenes: Record<string, SceneMetadata> = {};

  let currentPartId: ChapterPartId = 'part-1-1';
  let currentPartTitle = PART_TITLES['part-1-1'];
  let currentPartLocation = "Caspian's apartment";
  let currentPartTime = '7:00 AM';

  let currentSceneId = 'part-1-1-scene-1';
  let currentSceneTitle = 'Scene 1 — Waking Up';
  let currentSceneSubtitle = `${currentPartLocation} · ${currentPartTime}`;

  let currentBg: BackgroundId = 'Apartment_Bedroom_Morning';
  let currentSprite: SpriteId = 'None';
  let currentCg: CgId | null = null;
  let currentBgm: BgmId | null = null;
  let isPhoneOpen = false;
  let activeThread: PhoneThreadId | undefined;
  let inPhoneCall = false;
  let inMemory = false;
  let pendingSceneTransition = false;

  let inChoiceBlock = false;
  let pendingChoiceOptions: ChoiceOption[] = [];

  const registerScene = () => {
    scenes[currentSceneId] = {
      id: currentSceneId,
      partId: currentPartId,
      partTitle: currentPartTitle,
      title: currentSceneTitle,
      subtitle: currentSceneSubtitle,
    };
  };

  const emitTransitionIfPending = () => {
    if (!pendingSceneTransition) return;
    pendingSceneTransition = false;
    beats.push({
      id: `beat-${beats.length}`,
      index: beats.length,
      partId: currentPartId,
      partTitle: currentPartTitle,
      sceneId: currentSceneId,
      sceneTitle: currentSceneTitle,
      sceneSubtitle: currentSceneSubtitle,
      kind: 'scene-transition',
      speaker: null,
      subLabel: currentSceneSubtitle,
      text: currentSceneTitle,
      bg: currentBg,
      sprite: 'None',
      cg: null,
      bgm: currentBgm,
      sfxCues: [],
      isPhoneOpen: false,
      phoneClosesAfter: false,
      inMemory: false,
    });
  };

  const finalizeChoiceBlock = () => {
    if (!inChoiceBlock) return;
    inChoiceBlock = false;
    if (pendingChoiceOptions.length > 0) {
      beats.push({
        id: `beat-${beats.length}`,
        index: beats.length,
        partId: currentPartId,
        partTitle: currentPartTitle,
        sceneId: currentSceneId,
        sceneTitle: currentSceneTitle,
        sceneSubtitle: currentSceneSubtitle,
        kind: 'choice',
        speaker: null,
        subLabel: 'Choice',
        text: 'Choose how Caspian responds.',
        bg: currentBg,
        sprite: currentSprite,
        cg: currentCg,
        bgm: currentBgm,
        sfxCues: [],
        isPhoneOpen: false,
        phoneClosesAfter: false,
        inMemory,
        choices: pendingChoiceOptions,
      });
    }
    pendingChoiceOptions = [];
  };

  for (const rawLine of lines) {
    let trimmed = rawLine.trim();
    if (!trimmed || trimmed === '&nbsp;') {
      continue;
    }
    if (trimmed === 'Chapter 1 — The Perfect Life') {
      continue;
    }
    if (trimmed.startsWith('[IMPLEMENTATION NOTE]')) {
      continue;
    }

    // Handle Part headers (which may start with "Chapter 1 — The Perfect Life ")
    const strippedPartPrefix = trimmed.replace(/^Chapter 1 — The Perfect Life\s+/, '');
    const partMatch = strippedPartPrefix.match(
      /^Chapter 1\.([1-4])\s+—\s+(.+?)\s+Scene Information\s+Location:\s*(.+?)\s+Time:\s*(.+?)(?:\s+Characters:.*)?$/,
    );
    if (partMatch) {
      const partNum = partMatch[1] as '1' | '2' | '3' | '4';
      currentPartId = `part-1-${partNum}` as ChapterPartId;
      currentPartTitle = PART_TITLES[currentPartId];
      currentPartLocation = partMatch[3].trim();
      currentPartTime = partMatch[4].trim();
      continue;
    }

    // Handle choice block lines
    if (trimmed === '[CHOICE]') {
      inChoiceBlock = true;
      pendingChoiceOptions = [];
      continue;
    }

    if (inChoiceBlock) {
      if (trimmed.startsWith('- Option ')) {
        const option = parseChoiceOptionLine(trimmed);
        if (option) {
          pendingChoiceOptions.push(option);
        }
      }
      if (trimmed.includes('[END CHOICE]')) {
        finalizeChoiceBlock();
        if (trimmed.includes('[END OF SCENE]')) {
          isPhoneOpen = false;
          activeThread = undefined;
          inPhoneCall = false;
          currentCg = null;
        }
      }
      continue;
    }

    // Handle Scene header lines
    const sceneInfoMatch = trimmed.match(
      /^SCENE\s+(\d+)\s+—\s+(.+?)\s+Scene Information\s+Location:\s*(.+?)\s+Time:\s*(.+)$/,
    );
    if (sceneInfoMatch) {
      const sceneNum = sceneInfoMatch[1];
      currentSceneId = `${currentPartId}-scene-${sceneNum}`;
      currentSceneTitle = formatSceneTitle(sceneNum, sceneInfoMatch[2]);
      currentSceneSubtitle = `${sceneInfoMatch[3].trim()} · ${sceneInfoMatch[4].trim()}`;
      currentSprite = 'None';
      currentCg = null;
      isPhoneOpen = false;
      activeThread = undefined;
      inPhoneCall = false;
      registerScene();
      continue;
    }

    const inlineSceneMatch = trimmed.match(/^SCENE\s+(\d+)\s+—\s+([^\[]+?)(\s+\[.*)$/);
    if (inlineSceneMatch) {
      const sceneNum = inlineSceneMatch[1];
      currentSceneId = `${currentPartId}-scene-${sceneNum}`;
      currentSceneTitle = formatSceneTitle(sceneNum, inlineSceneMatch[2]);
      currentSceneSubtitle = `${currentPartLocation} · ${currentPartTime}`;
      currentSprite = 'None';
      currentCg = null;
      isPhoneOpen = false;
      activeThread = undefined;
      inPhoneCall = false;
      registerScene();
      trimmed = inlineSceneMatch[3].trim();
    }

    // Tokenize inline tags and narrative text in exact chronological order
    INLINE_TAG_RE.lastIndex = 0;
    const tokens: Array<
      | { kind: 'tag'; tagType: string; tagValue: string }
      | { kind: 'text'; value: string }
    > = [];

    let cursor = 0;
    let tagMatch: RegExpExecArray | null;
    while ((tagMatch = INLINE_TAG_RE.exec(trimmed)) !== null) {
      if (tagMatch.index > cursor) {
        const textSlice = trimmed.slice(cursor, tagMatch.index).trim();
        if (textSlice) {
          tokens.push({ kind: 'text', value: textSlice });
        }
      }
      if (tagMatch[1]) {
        tokens.push({ kind: 'tag', tagType: tagMatch[1], tagValue: tagMatch[2].trim() });
      } else if (tagMatch[3]) {
        tokens.push({ kind: 'tag', tagType: tagMatch[3].trim(), tagValue: '' });
      }
      cursor = tagMatch.index + tagMatch[0].length;
    }
    if (cursor < trimmed.length) {
      const tail = trimmed.slice(cursor).trim();
      if (tail) {
        tokens.push({ kind: 'text', value: tail });
      }
    }

    let pendingSfx: SfxId[] = [];
    let lastBeatIndexInLine = -1;

    for (const token of tokens) {
      if (token.kind === 'tag') {
        switch (token.tagType) {
          case 'BG':
            currentBg = token.tagValue as BackgroundId;
            currentSprite = 'None';
            break;
          case 'BGM':
            currentBgm = token.tagValue as BgmId;
            break;
          case 'SPRITE':
            currentSprite = token.tagValue as SpriteId;
            break;
          case 'CG':
            currentCg = token.tagValue as CgId;
            break;
          case 'SFX': {
            const sfx = token.tagValue as SfxId;
            if (sfx === 'Call_End') {
              inPhoneCall = false;
              if (lastBeatIndexInLine >= 0 && beats[lastBeatIndexInLine]) {
                beats[lastBeatIndexInLine].sfxCues.push(sfx);
              } else {
                pendingSfx.push(sfx);
              }
            } else {
              if (sfx === 'Phone_Ring') {
                inPhoneCall = true;
              }
              pendingSfx.push(sfx);
            }
            break;
          }
          case 'UI':
            if (token.tagValue === 'Phone_Message_Open') {
              isPhoneOpen = true;
            } else if (token.tagValue === 'Phone_Message_Close') {
              if (lastBeatIndexInLine >= 0 && beats[lastBeatIndexInLine]) {
                beats[lastBeatIndexInLine].phoneClosesAfter = true;
              }
              isPhoneOpen = false;
              activeThread = undefined;
            }
            break;
          case 'MEMORY 1 — THE FIRST DATE':
            inMemory = true;
            currentSprite = 'None';
            break;
          case 'END OF MEMORY':
            inMemory = false;
            currentCg = null;
            break;
          case 'SCENE TRANSITION':
            pendingSceneTransition = true;
            isPhoneOpen = false;
            activeThread = undefined;
            inPhoneCall = false;
            currentSprite = 'None';
            currentCg = null;
            break;
          case 'END OF SCENE':
            isPhoneOpen = false;
            activeThread = undefined;
            inPhoneCall = false;
            currentCg = null;
            break;
          case 'END OF PART 1.1':
          case 'END OF PART 1.2':
          case 'END OF PART 1.3':
            pendingSceneTransition = true;
            isPhoneOpen = false;
            activeThread = undefined;
            inPhoneCall = false;
            currentSprite = 'None';
            currentCg = null;
            break;
          case 'END OF PART 1.4':
          case 'END OF CHAPTER 1':
            isPhoneOpen = false;
            activeThread = undefined;
            inPhoneCall = false;
            currentCg = null;
            break;
          default:
            break;
        }
        continue;
      }

      // If a scene transition is pending, emit it once the opening BG/BGM of the new scene are applied
      emitTransitionIfPending();

      const segments = splitSpeakerSegments(token.value);
      for (const seg of segments) {
        if (
          seg.speaker === 'External Partner' ||
          (!seg.speaker && seg.text.includes('external partner call'))
        ) {
          inPhoneCall = true;
        }

        const classified = classifySegment(
          seg.speaker,
          seg.text,
          isPhoneOpen,
          activeThread,
          inPhoneCall,
        );
        activeThread = classified.nextThread;

        const beatIndex = beats.length;
        beats.push({
          id: `beat-${beatIndex}`,
          index: beatIndex,
          partId: currentPartId,
          partTitle: currentPartTitle,
          sceneId: currentSceneId,
          sceneTitle: currentSceneTitle,
          sceneSubtitle: currentSceneSubtitle,
          kind: classified.kind,
          speaker: classified.speaker,
          subLabel: classified.subLabel,
          text: seg.text,
          bg: currentBg,
          sprite: currentCg ? 'None' : currentSprite,
          cg: currentCg,
          bgm: currentBgm,
          sfxCues: pendingSfx,
          isPhoneOpen,
          phoneClosesAfter: false,
          threadId: classified.threadId,
          isSelfMessage: classified.isSelfMessage,
          inMemory,
        });

        pendingSfx = [];
        lastBeatIndexInLine = beatIndex;
      }
    }
  }

  return { beats, scenes };
}
