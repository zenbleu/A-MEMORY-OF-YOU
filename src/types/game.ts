export type ScreenRoute = 'title' | 'game' | 'exited';

export type TitleOverlay = 'none' | 'settings' | 'quit';

export type GameEntryMode = 'new' | 'continue';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  fullscreen: boolean;
}

export interface SaveData {
  version: number;
  slotId: string;
  chapterId: string;
  chapterTitle: string;
  sceneId: string;
  lineIndex: number;
  flags: Record<string, boolean | string | number>;
  updatedAt: string;
}

export interface NavigationState {
  screen: ScreenRoute;
  overlay: TitleOverlay;
  entryMode: GameEntryMode | null;
}

export type NavigationAction =
  | { type: 'START_NEW_MEMORY' }
  | { type: 'CONTINUE_MEMORY'; hasSave: boolean }
  | { type: 'OPEN_SETTINGS' }
  | { type: 'OPEN_QUIT_CONFIRM' }
  | { type: 'CLOSE_OVERLAY' }
  | { type: 'CONFIRM_QUIT' }
  | { type: 'RETURN_TO_TITLE' };

export type ChapterSceneId = 'scene-1' | 'scene-2' | 'scene-3';

export type VideoClipId =
  | 'scene-01'
  | 'scene-02'
  | 'scene-03'
  | 'scene-04'
  | 'scene-05'
  | 'scene-06'
  | 'scene-07'
  | 'scene-08'
  | 'scene-09';

export type PhoneThreadId =
  | 'river'
  | 'coordinator'
  | 'assistant'
  | 'team'
  | 'analyst';

export type BeatKind =
  | 'narration'
  | 'internal'
  | 'spoken'
  | 'phone-text'
  | 'phone-call'
  | 'notification'
  | 'scene-transition';

export interface PhoneMessage {
  id: string;
  threadId: PhoneThreadId;
  sender: string;
  isSelf: boolean;
  text: string;
}

export interface ScriptBeat {
  index: number;
  sceneId: ChapterSceneId;
  sceneTitle: string;
  videoId: VideoClipId;
  kind: BeatKind;
  speaker: string | null;
  subLabel: string | null;
  text: string;
  threadId?: PhoneThreadId;
  isSelfMessage?: boolean;
  isPhoneTyping?: boolean;
  sfxCue?: 'phone-buzz' | 'message-chime' | 'scene-transition';
  timeLabel: string;
}
