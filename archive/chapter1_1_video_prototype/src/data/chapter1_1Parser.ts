import type {
  BeatKind,
  ChapterSceneId,
  PhoneThreadId,
  ScriptBeat,
  VideoClipId,
} from '../types/game';

export const VIDEO_ASSETS: Record<VideoClipId, string> = {
  'scene-01': './assets/aistudio/scene-01_37d459cb.mp4',
  'scene-02': './assets/aistudio/scene-02_2ce21193.mp4',
  'scene-03': './assets/aistudio/scene-03_f2d8c334.mp4',
  'scene-04': './assets/aistudio/scene-04_ad85ab0b.mp4',
  'scene-05': './assets/aistudio/scene-05_f9bfaa4f.mp4',
  'scene-06': './assets/aistudio/scene-06_dd18bc5c.mp4',
  'scene-07': './assets/aistudio/scene-07_5191a41b.mp4',
  'scene-08': './assets/aistudio/scene-08_c1785d01.mp4',
  'scene-09': './assets/aistudio/scene-09_362f4e01.mp4',
};

export interface SceneDefinition {
  id: ChapterSceneId;
  title: string;
  subtitle: string;
  videos: VideoClipId[];
}

export const CHAPTER_1_1_SCENES: Record<ChapterSceneId, SceneDefinition> = {
  'scene-1': {
    id: 'scene-1',
    title: 'Scene 1 — Waking Up',
    subtitle: 'Bedroom · 7:00 AM',
    videos: ['scene-01', 'scene-02'],
  },
  'scene-2': {
    id: 'scene-2',
    title: 'Scene 2 — An Ordinary Morning',
    subtitle: 'Kitchen & Dining Area · 7:10 AM',
    videos: ['scene-03', 'scene-04', 'scene-05'],
  },
  'scene-3': {
    id: 'scene-3',
    title: 'Scene 3 — Preparing for Work',
    subtitle: 'Apartment Entrance · 7:40 AM',
    videos: ['scene-06', 'scene-07', 'scene-08', 'scene-09'],
  },
};

const SPEAKER_THREAD_MAP: Record<string, PhoneThreadId> = {
  River: 'river',
  'Project Coordinator': 'coordinator',
  'Executive Assistant': 'assistant',
  'Team Member': 'team',
  'Finance Analyst': 'analyst',
};

function isMetadataLine(trimmed: string, inScene: boolean): boolean {
  if (!trimmed) return true;
  if (trimmed === '---') return true;
  if (trimmed.startsWith('# ')) return true;
  if (trimmed.startsWith('## ')) return true;
  if (trimmed === '**Scene Information**') return true;
  if (trimmed === '**[IMPLEMENTATION NOTE]**') return true;
  if (trimmed === '**[END OF SCENE]**') return true;
  if (trimmed === '**[END OF PART 1.1]**') return true;
  if (!inScene) return true;
  if (
    trimmed.startsWith('- Location:') ||
    trimmed.startsWith('- Time:') ||
    trimmed.startsWith('- Characters:') ||
    trimmed.startsWith('- Scene purpose:')
  ) {
    return true;
  }
  return false;
}

export function parseChapter1_1Script(rawText: string): ScriptBeat[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const beats: ScriptBeat[] = [];

  let currentSceneId: ChapterSceneId = 'scene-1';
  let inScene = false;
  let skipMetadataBlock = false;
  let currentVideo: VideoClipId = 'scene-01';
  let activeThread: PhoneThreadId | undefined;
  let inPhoneCall = false;
  let currentTime = '7:00 AM';

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed === '### SCENE 1 — WAKING UP') {
      currentSceneId = 'scene-1';
      currentVideo = 'scene-01';
      inScene = true;
      skipMetadataBlock = false;
      activeThread = undefined;
      inPhoneCall = false;
      currentTime = '7:00 AM';
      continue;
    }

    if (trimmed === '### SCENE 2 — AN ORDINARY MORNING') {
      currentSceneId = 'scene-2';
      currentVideo = 'scene-03';
      inScene = true;
      skipMetadataBlock = false;
      activeThread = undefined;
      inPhoneCall = false;
      currentTime = '7:10 AM';
      beats.push({
        index: beats.length,
        sceneId: currentSceneId,
        sceneTitle: CHAPTER_1_1_SCENES[currentSceneId].title,
        videoId: currentVideo,
        kind: 'scene-transition',
        speaker: null,
        subLabel: CHAPTER_1_1_SCENES[currentSceneId].subtitle,
        text: CHAPTER_1_1_SCENES[currentSceneId].title,
        sfxCue: 'scene-transition',
        timeLabel: currentTime,
      });
      continue;
    }

    if (trimmed === '### SCENE 3 — PREPARING FOR WORK') {
      currentSceneId = 'scene-3';
      currentVideo = 'scene-06';
      inScene = true;
      skipMetadataBlock = false;
      activeThread = undefined;
      inPhoneCall = false;
      currentTime = '7:40 AM';
      beats.push({
        index: beats.length,
        sceneId: currentSceneId,
        sceneTitle: CHAPTER_1_1_SCENES[currentSceneId].title,
        videoId: currentVideo,
        kind: 'scene-transition',
        speaker: null,
        subLabel: CHAPTER_1_1_SCENES[currentSceneId].subtitle,
        text: CHAPTER_1_1_SCENES[currentSceneId].title,
        sfxCue: 'scene-transition',
        timeLabel: currentTime,
      });
      continue;
    }

    if (trimmed === '**Scene Information**' || trimmed === '**[IMPLEMENTATION NOTE]**') {
      skipMetadataBlock = true;
      continue;
    }

    if (skipMetadataBlock) {
      if (!trimmed || trimmed.startsWith('- ') || trimmed.startsWith('Use the established')) {
        continue;
      }
      skipMetadataBlock = false;
    }

    if (trimmed === '**[END OF SCENE]**' || trimmed === '**[SCENE TRANSITION]**' || trimmed === '**[END OF PART 1.1]**') {
      inScene = false;
      activeThread = undefined;
      inPhoneCall = false;
      continue;
    }

    if (isMetadataLine(trimmed, inScene)) {
      continue;
    }

    // Chronological video clip progression mapped strictly within each scene
    if (currentSceneId === 'scene-1') {
      if (trimmed.startsWith('Caspian pushes himself up against the headboard')) {
        currentVideo = 'scene-02';
      }
    } else if (currentSceneId === 'scene-2') {
      if (trimmed.startsWith('He sets a pan on the stove')) {
        currentVideo = 'scene-04';
      } else if (trimmed.startsWith('He carries everything to the dining table.')) {
        currentVideo = 'scene-05';
      }
    } else if (currentSceneId === 'scene-3') {
      if (trimmed === '**Caspian:** Keys.') {
        currentVideo = 'scene-07';
      } else if (trimmed === '**Caspian — Internal:** Now. The jacket.') {
        currentVideo = 'scene-08';
      } else if (trimmed.startsWith('He picks the bag up and settles the strap again.')) {
        currentVideo = 'scene-09';
      }
    }

    // Track in-scene clock progression
    if (trimmed.includes('7:34')) currentTime = '7:34 AM';
    else if (trimmed.includes('Seven thirty-five')) currentTime = '7:35 AM';
    else if (trimmed.includes('7:36')) currentTime = '7:36 AM';
    else if (trimmed === '7:38.') currentTime = '7:38 AM';
    else if (trimmed.includes('7:40')) currentTime = '7:40 AM';
    else if (trimmed.includes('7:44')) currentTime = '7:44 AM';
    else if (trimmed.includes('7:46')) currentTime = '7:46 AM';

    // Close active phone thread or call when Caspian explicitly puts phone away / ends call
    if (
      trimmed.startsWith('He puts the phone down') ||
      trimmed.startsWith('He pockets the phone') ||
      trimmed.startsWith('He puts the phone back in his pocket') ||
      trimmed.startsWith('He puts the phone away') ||
      trimmed.startsWith('He sets the phone down again') ||
      trimmed.startsWith('He sets the phone face down') ||
      trimmed.startsWith('He lowers the phone.') ||
      trimmed.startsWith('He lets the phone drop into his pocket.') ||
      trimmed.startsWith('He deletes the draft and closes the thread.')
    ) {
      activeThread = undefined;
      inPhoneCall = false;
    }

    if (trimmed.startsWith('He ends the call')) {
      inPhoneCall = false;
    }

    if (trimmed === 'This time it is a call.') {
      activeThread = undefined;
      inPhoneCall = true;
    }

    // Detect speaker prefixes: **Speaker:** Text
    const match = trimmed.match(/^\*\*(.+?):\*\*\s*(.+)$/);
    let kind: BeatKind = 'narration';
    let speaker: string | null = null;
    let subLabel: string | null = null;
    let text = trimmed;
    let threadId: PhoneThreadId | undefined;
    let isSelfMessage = false;
    let sfxCue: ScriptBeat['sfxCue'];

    if (match) {
      const rawSpeaker = match[1].trim();
      text = match[2].trim();

      if (rawSpeaker === 'Caspian — Internal') {
        kind = 'internal';
        speaker = 'Caspian';
        subLabel = 'Internal';
      } else if (rawSpeaker === 'Narration') {
        kind = 'narration';
        speaker = null;
        if (text.startsWith('A recently completed project')) {
          kind = 'notification';
          subLabel = 'Market Alert';
        }
      } else if (rawSpeaker in SPEAKER_THREAD_MAP) {
        const mappedThread = SPEAKER_THREAD_MAP[rawSpeaker];
        activeThread = mappedThread;
        inPhoneCall = false;
        kind = 'phone-text';
        speaker = rawSpeaker;
        subLabel = 'Text Message';
        threadId = mappedThread;
        isSelfMessage = false;
        sfxCue = 'message-chime';
      } else if (rawSpeaker === 'Senior Manager') {
        inPhoneCall = true;
        activeThread = undefined;
        kind = 'phone-call';
        speaker = 'Senior Manager';
        subLabel = 'Phone Call';
      } else if (rawSpeaker === 'Caspian') {
        speaker = 'Caspian';
        if (inPhoneCall) {
          kind = 'phone-call';
          subLabel = 'Phone Call';
        } else if (activeThread) {
          kind = 'phone-text';
          subLabel = 'Text Message';
          threadId = activeThread;
          isSelfMessage = true;
        } else {
          kind = 'spoken';
          subLabel = null;
        }
      } else {
        kind = 'spoken';
        speaker = rawSpeaker;
      }
    } else {
      // Narration line cues
      if (trimmed.includes('phone buzzes') || trimmed.includes('It buzzes again')) {
        sfxCue = 'phone-buzz';
      }
      if (
        trimmed === 'A calendar reminder: the meeting later this morning, with a note that the room has been confirmed.' ||
        trimmed === 'An email preview from someone on his team, the subject line reading "Final numbers before the meeting."' ||
        trimmed === 'A message from one of the project coordinators: a single line, a thumbs-up, and a note that the slides are ready.'
      ) {
        kind = 'notification';
        subLabel = 'Lock Screen';
      }
      if (trimmed.startsWith('He taps the notification.') || trimmed.startsWith('At the bottom of the stack is a message from River.')) {
        activeThread = 'river';
      }
    }

    const isPhoneTyping = trimmed.includes('three dots appear');

    beats.push({
      index: beats.length,
      sceneId: currentSceneId,
      sceneTitle: CHAPTER_1_1_SCENES[currentSceneId].title,
      videoId: currentVideo,
      kind,
      speaker,
      subLabel,
      text,
      threadId,
      isSelfMessage,
      isPhoneTyping,
      sfxCue,
      timeLabel: currentTime,
    });
  }

  return beats;
}
