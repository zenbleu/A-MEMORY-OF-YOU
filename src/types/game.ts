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

export type ChapterPartId = 'part-1-1' | 'part-1-2' | 'part-1-3' | 'part-1-4';

export type BackgroundId =
  | 'Apartment_Bathroom_Morning'
  | 'Apartment_Bedroom_Morning'
  | 'Apartment_Entrance_Morning'
  | 'Apartment_Kitchen_Morning'
  | 'Apartment_LivingRoom_Morning'
  | 'City_Street_Evening'
  | 'City_Street_Night'
  | 'FirstDate_Restaurant_Rainy'
  | 'LimHouse_DiningRoom_Evening'
  | 'LimHouse_Entrance_Evening'
  | 'LimHouse_Exterior_Evening'
  | 'LimHouse_LivingRoom_Evening'
  | 'Office_Corridor_Day'
  | 'Office_Desk_Day'
  | 'Office_Desk_Evening'
  | 'Restaurant_Corner_Evening'
  | 'Waterfront_Bridge_Night';

export type SpriteId =
  | 'None'
  | 'Caspian_Casual_Frown'
  | 'Caspian_Casual_Neutral'
  | 'Caspian_Casual_SoftSmile'
  | 'Caspian_Casual_Startled'
  | 'Caspian_Pajama_Sleepy'
  | 'Caspian_Pajama_SoftSmile'
  | 'Caspian_Pajama_Warm'
  | 'Caspian_Suit_Neutral'
  | 'Caspian_Suit_SoftSmile'
  | 'Caspian_Suit_Thoughtful'
  | 'Caspian_Suit_Touched'
  | 'Cedric_Casual_Grin'
  | 'Cedric_Casual_MockShock'
  | 'Cedric_Casual_Sincere'
  | 'Colleague_Real_Neutral'
  | 'Colleague_Real_Teasing'
  | 'Esther_Home_Gentle'
  | 'Esther_Home_SoftSmile'
  | 'Esther_Home_Warm'
  | 'Host_Real_Warm'
  | 'ProjectCoordinator_Real_Happy'
  | 'River_Casual_Concerned'
  | 'River_Casual_Flustered'
  | 'River_Casual_Gentle'
  | 'River_Casual_Laughing'
  | 'River_Casual_WarmSmile'
  | 'SeniorManager_Real_Neutral'
  | 'TeamMember_Real_Relieved'
  | 'Theodore_Home_Gentle'
  | 'Waiter_Real_Polite';

export type CgId =
  | 'Memory1_FirstDate_Arrival'
  | 'Memory1_FirstDate'
  | 'Memory1_Toast';

export type BgmId =
  | 'Morning_Routine_Soft'
  | 'Workplace_Steady'
  | 'Evening_Stroll'
  | 'Warm_Evening'
  | 'Family_Warmth'
  | 'Memory_Fragment_Warm'
  | 'Fade_Out';

export type SfxId =
  | 'Call_End'
  | 'Coffee_Machine_Whir'
  | 'Curtains_Draw'
  | 'Door_Bang_Rain'
  | 'Door_Chime_Soft'
  | 'Door_Lock_Click'
  | 'Elevator_Chime'
  | 'Fridge_Open'
  | 'Gate_Squeak'
  | 'Glass_Clink_Clear'
  | 'Glass_Set_Down'
  | 'Phone_Buzz_Desk'
  | 'Phone_Buzz_Nightstand'
  | 'Phone_Buzz_Pocket'
  | 'Phone_Notification'
  | 'Phone_Ring'
  | 'Plates_Set_Down'
  | 'Rain_Window_Soft'
  | 'Stove_Sizzle'
  | 'Table_Tap'
  | 'Tea_Pour'
  | 'Water_Splash';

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
  | 'scene-transition'
  | 'choice';

export type ChapterVariableName =
  | 'caspian_analytical'
  | 'rel_alastair'
  | 'rel_family'
  | 'inv_curiosity';

export type ChapterVariables = Record<ChapterVariableName, number>;

export interface ChoiceVariableDelta {
  variable: ChapterVariableName;
  delta: number;
}

export interface ChoiceOutcomeBeat {
  kind: 'narration' | 'internal' | 'spoken' | 'phone-text';
  speaker: string | null;
  subLabel: string | null;
  text: string;
  threadId?: PhoneThreadId;
  isSelfMessage?: boolean;
}

export interface ChoiceOption {
  id: 'A' | 'B';
  label: string;
  variableDelta?: ChoiceVariableDelta;
  outcomeBeats: ChoiceOutcomeBeat[];
}

export interface PhoneMessage {
  id: string;
  threadId: PhoneThreadId;
  sender: string;
  isSelf: boolean;
  text: string;
}

export interface ScriptBeat {
  id: string;
  index: number;
  partId: ChapterPartId;
  partTitle: string;
  sceneId: string;
  sceneTitle: string;
  sceneSubtitle: string;
  kind: BeatKind;
  speaker: string | null;
  subLabel: string | null;
  text: string;
  bg: BackgroundId;
  sprite: SpriteId;
  cg: CgId | null;
  bgm: BgmId | null;
  sfxCues: SfxId[];
  isPhoneOpen: boolean;
  phoneClosesAfter: boolean;
  threadId?: PhoneThreadId;
  isSelfMessage?: boolean;
  inMemory: boolean;
  choices?: ChoiceOption[];
}
