import type { PhoneMessage, PhoneThreadId, ScriptBeat } from '../types/game';

export interface ComputedPhoneState {
  isPhoneVisible: boolean;
  activeThreadId: PhoneThreadId | null;
  activeCallWith: string | null;
  messages: PhoneMessage[];
}

const THREAD_LABELS: Record<PhoneThreadId, string> = {
  river: 'River',
  coordinator: 'Project Coordinator',
  assistant: 'Executive Assistant',
  team: 'Team Member',
  analyst: 'Finance Analyst',
};

export function getThreadContactName(threadId: PhoneThreadId): string {
  return THREAD_LABELS[threadId];
}

export function computePhoneThreadState(
  beats: ScriptBeat[],
  currentIndex: number,
): ComputedPhoneState {
  const safeIndex = Math.max(0, Math.min(currentIndex, beats.length - 1));
  const messagesByThread: Record<PhoneThreadId, PhoneMessage[]> = {
    river: [],
    coordinator: [],
    assistant: [],
    team: [],
    analyst: [],
  };

  let activeThreadId: PhoneThreadId | null = null;
  let activeCallWith: string | null = null;
  let isPhoneOpen = false;

  for (let i = 0; i <= safeIndex; i += 1) {
    const beat = beats[i];
    if (!beat) continue;

    if (beat.kind === 'scene-transition') {
      isPhoneOpen = false;
      activeThreadId = null;
      activeCallWith = null;
      continue;
    }

    isPhoneOpen = beat.isPhoneOpen;

    if (beat.kind === 'phone-text' && beat.threadId) {
      activeCallWith = null;
      activeThreadId = beat.threadId;
      messagesByThread[beat.threadId].push({
        id: `msg-${beat.index}`,
        threadId: beat.threadId,
        sender: beat.speaker ?? 'Caspian',
        isSelf: Boolean(beat.isSelfMessage),
        text: beat.text,
      });
    } else if (beat.kind === 'phone-call') {
      activeThreadId = null;
      if (beat.speaker && beat.speaker !== 'Caspian') {
        activeCallWith = beat.speaker;
      } else if (!activeCallWith) {
        activeCallWith = 'Voice Call';
      }
    } else {
      activeCallWith = null;
    }

    if (!beat.isPhoneOpen) {
      activeThreadId = null;
    }

    // If this beat was in the past and had Call_End or Phone_Message_Close, reset for subsequent beats
    if (i < safeIndex) {
      if (beat.phoneClosesAfter) {
        isPhoneOpen = false;
        activeThreadId = null;
      }
      if (beat.sfxCues.includes('Call_End')) {
        activeCallWith = null;
      }
    }
  }

  const messages = activeThreadId ? messagesByThread[activeThreadId] : [];
  const isPhoneVisible =
    (isPhoneOpen && activeThreadId !== null) || activeCallWith !== null;

  return {
    isPhoneVisible,
    activeThreadId,
    activeCallWith,
    messages,
  };
}
