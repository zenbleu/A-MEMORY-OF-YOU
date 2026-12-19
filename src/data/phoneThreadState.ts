import type { PhoneMessage, PhoneThreadId, ScriptBeat } from '../types/game';

export interface PhoneNotificationItem {
  id: string;
  label: string;
  text: string;
}

export interface ComputedPhoneState {
  isPhoneVisible: boolean;
  activeThreadId: PhoneThreadId | null;
  activeCallWith: string | null;
  messages: PhoneMessage[];
  notifications: PhoneNotificationItem[];
  isTyping: boolean;
  timeLabel: string;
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
  let showLockScreen = false;
  let notifications: PhoneNotificationItem[] = [];

  for (let i = 0; i <= safeIndex; i += 1) {
    const beat = beats[i];
    if (!beat) continue;

    if (beat.kind === 'scene-transition') {
      activeThreadId = null;
      activeCallWith = null;
      showLockScreen = false;
      notifications = [];
      continue;
    }

    if (beat.kind === 'notification') {
      showLockScreen = true;
      activeThreadId = null;
      activeCallWith = null;
      if (beat.subLabel === 'Market Alert') {
        notifications = [
          {
            id: `notif-${beat.index}`,
            label: 'Market Update',
            text: beat.text,
          },
        ];
      } else {
        notifications = [
          ...notifications,
          {
            id: `notif-${beat.index}`,
            label: beat.subLabel ?? 'Notification',
            text: beat.text,
          },
        ].slice(-3);
      }
      continue;
    }

    if (beat.text.startsWith('He taps the notification.')) {
      showLockScreen = false;
      activeThreadId = 'river';
      continue;
    }

    if (beat.kind === 'phone-text' && beat.threadId) {
      showLockScreen = false;
      activeCallWith = null;
      activeThreadId = beat.threadId;
      messagesByThread[beat.threadId].push({
        id: `msg-${beat.index}`,
        threadId: beat.threadId,
        sender: beat.speaker ?? 'Caspian',
        isSelf: Boolean(beat.isSelfMessage),
        text: beat.text,
      });
      continue;
    }

    if (beat.kind === 'phone-call') {
      showLockScreen = false;
      activeThreadId = null;
      activeCallWith = 'Senior Manager';
      continue;
    }

    if (beat.text.startsWith('He ends the call')) {
      activeCallWith = null;
    }

    if (
      beat.text.startsWith('He puts the phone down') ||
      beat.text.startsWith('He pockets the phone') ||
      beat.text.startsWith('He puts the phone back in his pocket') ||
      beat.text.startsWith('He puts the phone away') ||
      beat.text.startsWith('He sets the phone down again') ||
      beat.text.startsWith('He sets the phone face down') ||
      beat.text.startsWith('He lowers the phone.') ||
      beat.text.startsWith('He lets the phone drop into his pocket.') ||
      beat.text.startsWith('He deletes the draft and closes the thread.')
    ) {
      activeThreadId = null;
      activeCallWith = null;
      showLockScreen = false;
    }
  }

  const currentBeat = beats[safeIndex];
  const isTyping = Boolean(currentBeat?.isPhoneTyping);
  const messages = activeThreadId ? messagesByThread[activeThreadId] : [];
  const isPhoneVisible =
    activeThreadId !== null || activeCallWith !== null || showLockScreen;

  return {
    isPhoneVisible,
    activeThreadId,
    activeCallWith,
    messages,
    notifications,
    isTyping,
    timeLabel: currentBeat?.timeLabel ?? '7:00 AM',
  };
}
