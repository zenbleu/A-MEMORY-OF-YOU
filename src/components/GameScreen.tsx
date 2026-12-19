import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTER_1_1_BEATS, CHAPTER_1_1_ID, CHAPTER_1_1_TITLE } from '../data/chapter1_1';
import { CHAPTER_1_1_SCENES } from '../data/chapter1_1Parser';
import { computePhoneThreadState } from '../data/phoneThreadState';
import { audioManager } from '../managers/AudioManager';
import { defaultSaveManager, SAVE_SCHEMA_VERSION } from '../managers/SaveManager';
import type { GameEntryMode, GameSettings, SaveData, VideoClipId } from '../types/game';
import { DialogueBox } from './DialogueBox';
import { DialogueLogModal } from './DialogueLogModal';
import { PhoneMessagePanel } from './PhoneMessagePanel';
import { SceneVideoStage } from './SceneVideoStage';
import { SettingsPanel } from './SettingsPanel';

interface GameScreenProps {
  entryMode: GameEntryMode;
  saveData: SaveData | null;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onReturnToTitle: () => void;
  onInteractSound: () => void;
}

function getInitialIndex(entryMode: GameEntryMode, saveData: SaveData | null): number {
  if (entryMode !== 'continue' || !saveData) {
    return 0;
  }
  const raw = saveData.lineIndex ?? 0;
  return Math.max(0, Math.min(raw, CHAPTER_1_1_BEATS.length - 1));
}

function findNextVideoId(currentIndex: number, currentVideo: VideoClipId): VideoClipId | null {
  for (let i = currentIndex + 1; i < CHAPTER_1_1_BEATS.length; i += 1) {
    const candidate = CHAPTER_1_1_BEATS[i]?.videoId;
    if (candidate && candidate !== currentVideo) {
      return candidate;
    }
  }
  return null;
}

export function GameScreen({
  entryMode,
  saveData,
  settings,
  onUpdateSettings,
  onReturnToTitle,
  onInteractSound,
}: GameScreenProps) {
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    getInitialIndex(entryMode, saveData),
  );
  const [isCompleted, setIsCompleted] = useState<boolean>(
    () =>
      entryMode === 'continue' &&
      Boolean(saveData?.flags?.completedPart1_1) &&
      (saveData?.lineIndex ?? 0) >= CHAPTER_1_1_BEATS.length - 1,
  );
  const [activeModal, setActiveModal] = useState<'none' | 'log' | 'settings'>('none');
  const lastSfxBeatRef = useRef<number>(-1);

  const currentBeat = CHAPTER_1_1_BEATS[currentIndex] ?? CHAPTER_1_1_BEATS[0];
  const isLastBeat = currentIndex >= CHAPTER_1_1_BEATS.length - 1;

  const phoneState = useMemo(
    () => computePhoneThreadState(CHAPTER_1_1_BEATS, currentIndex),
    [currentIndex],
  );

  const nextVideoId = useMemo(
    () => findNextVideoId(currentIndex, currentBeat.videoId),
    [currentIndex, currentBeat.videoId],
  );

  const sceneMeta = CHAPTER_1_1_SCENES[currentBeat.sceneId];

  // Start ambient morning music on gameplay entry, clean up on exit
  useEffect(() => {
    audioManager.startMorningMusic();
    return () => {
      audioManager.stopMorningMusic();
    };
  }, []);

  // Persist checkpoint whenever progression changes
  useEffect(() => {
    defaultSaveManager.saveProgress({
      version: SAVE_SCHEMA_VERSION,
      slotId: 'autosave',
      chapterId: CHAPTER_1_1_ID,
      chapterTitle: CHAPTER_1_1_TITLE,
      sceneId: currentBeat.sceneId,
      lineIndex: currentIndex,
      flags: { completedPart1_1: isCompleted },
      updatedAt: new Date().toISOString(),
    });
  }, [currentBeat.sceneId, currentIndex, isCompleted]);

  // Trigger environmental / phone SFX cues when reaching new beats
  useEffect(() => {
    if (lastSfxBeatRef.current === currentIndex) return;
    lastSfxBeatRef.current = currentIndex;

    if (currentBeat.sfxCue === 'phone-buzz') {
      audioManager.playPhoneBuzz();
    } else if (currentBeat.sfxCue === 'message-chime') {
      audioManager.playMessageChime();
    } else if (currentBeat.sfxCue === 'scene-transition') {
      audioManager.playSceneTransition();
    }
  }, [currentBeat.sfxCue, currentIndex]);

  const handleAdvance = useCallback(() => {
    if (activeModal !== 'none' || isCompleted) return;
    audioManager.startMorningMusic();

    if (currentIndex >= CHAPTER_1_1_BEATS.length - 1) {
      audioManager.playSceneTransition();
      setIsCompleted(true);
      return;
    }

    audioManager.playDialogueAdvance();
    setCurrentIndex((prev) => Math.min(prev + 1, CHAPTER_1_1_BEATS.length - 1));
  }, [activeModal, currentIndex, isCompleted]);

  const handleStepBack = useCallback(() => {
    if (activeModal !== 'none' || isCompleted) return;
    if (currentIndex <= 0) return;
    audioManager.playDialogueAdvance();
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, [activeModal, currentIndex, isCompleted]);

  const handleReplayPart = useCallback(() => {
    onInteractSound();
    lastSfxBeatRef.current = -1;
    setIsCompleted(false);
    setCurrentIndex(0);
  }, [onInteractSound]);

  const handleExitToTitle = useCallback(() => {
    onInteractSound();
    audioManager.stopMorningMusic();
    onReturnToTitle();
  }, [onInteractSound, onReturnToTitle]);

  // Keyboard progression controls when no modal is blocking
  useEffect(() => {
    if (activeModal !== 'none' || isCompleted) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') {
        if (target && target.tagName === 'BUTTON' && event.key === 'Enter') {
          return;
        }
        event.preventDefault();
        handleAdvance();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleStepBack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, handleAdvance, handleStepBack, isCompleted]);

  return (
    <main
      className="relative flex min-h-[100dvh] w-full flex-col bg-[#06080d] text-[#e6edf5]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 25%, rgba(124, 196, 220, 0.06) 0%, rgba(6, 8, 13, 0.98) 68%, #04060a 100%)',
      }}
    >
      {/* Minimal Top Gameplay Utility Bar */}
      <header className="w-full border-b border-[#c6d7ea]/10 bg-[#070a11]/88 px-4 sm:px-8 py-2.5">
        <div className="max-w-[1220px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0 text-xs sm:text-[13px]">
            <span className="font-medium tracking-[0.12em] uppercase text-[#e4ecf5] whitespace-nowrap sm:hidden">
              Ch. 1.1
            </span>
            <span className="font-medium tracking-[0.12em] uppercase text-[#e4ecf5] whitespace-nowrap hidden sm:inline">
              {CHAPTER_1_1_TITLE}
            </span>
            <span aria-hidden="true" className="text-[#5e7086] hidden sm:inline">
              ·
            </span>
            <span className="text-[#93cde2] tracking-[0.08em] uppercase hidden sm:inline whitespace-nowrap truncate">
              {currentBeat.sceneTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onInteractSound();
                setActiveModal('log');
              }}
              className="min-h-[36px] px-3 py-1 rounded-sm border border-[#c6d7ea]/16 bg-[#0d131f] text-[11px] tracking-[0.15em] uppercase text-[#c7d5e5] hover:text-white hover:border-[#93cde2]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
            >
              Log
            </button>
            <button
              type="button"
              onClick={() => {
                onInteractSound();
                setActiveModal('settings');
              }}
              className="min-h-[36px] px-3 py-1 rounded-sm border border-[#c6d7ea]/16 bg-[#0d131f] text-[11px] tracking-[0.15em] uppercase text-[#c7d5e5] hover:text-white hover:border-[#93cde2]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={handleExitToTitle}
              aria-label="Return to Title"
              className="min-h-[36px] px-3 py-1 rounded-sm border border-[#c6d7ea]/22 bg-[#121a28] text-[11px] tracking-[0.15em] uppercase text-[#e4ecf5] hover:bg-[#192334] hover:border-[#93cde2]/55 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
            >
              <span className="sm:hidden">Title</span>
              <span className="hidden sm:inline">Return to Title</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Presentation Stage */}
      {isCompleted ? (
        <section className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="amoy-fade-in w-full max-w-[500px] rounded-sm bg-[#0a0e16]/94 border border-[#c6d7ea]/16 shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-7 sm:p-10 text-center">
            <p className="text-xs tracking-[0.22em] uppercase text-[#93cde2]">
              End of Chapter 1.1
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-medium tracking-[0.12em] uppercase text-[#edf3fa] text-balance">
              A Perfect Morning
            </h1>
            <div className="mx-auto my-6 h-px w-16 bg-[#c6d7ea]/20" aria-hidden="true" />
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#a8b6c8]">
              Part 1.1 is complete. Caspian has stepped out into the morning toward his day.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReplayPart}
                className="min-h-[44px] px-5 py-2 rounded-sm border border-[#c6d7ea]/22 bg-[#121926] text-xs sm:text-sm tracking-[0.16em] uppercase text-[#dbe5f0] hover:bg-[#192334] hover:border-[#93cde2]/50 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
              >
                Replay Part 1.1
              </button>
              <button
                type="button"
                onClick={handleExitToTitle}
                className="min-h-[44px] px-5 py-2 rounded-sm border border-[#93cde2]/45 bg-[#93cde2]/14 text-xs sm:text-sm tracking-[0.16em] uppercase text-[#f0f5fa] hover:bg-[#93cde2]/24 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
              >
                Return to Title
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex-1 flex flex-col justify-between gap-4 px-4 sm:px-8 py-4 sm:py-6 max-w-[1220px] w-full mx-auto">
          {/* 16:9 Scene Video Area + Companion Phone Interface (kept separate from video & dialogue) */}
          <div className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-6 min-h-0">
            <div
              className={[
                'w-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                phoneState.isPhoneVisible ? 'max-w-[780px]' : 'max-w-[880px]',
              ].join(' ')}
            >
              <SceneVideoStage
                videoId={currentBeat.videoId}
                nextVideoId={nextVideoId}
                isSceneTransition={currentBeat.kind === 'scene-transition'}
                transitionTitle={sceneMeta.title}
                transitionSubtitle={sceneMeta.subtitle}
              />
            </div>

            {phoneState.isPhoneVisible && (
              <div className="w-full max-w-[780px] lg:w-[320px] lg:h-[438px] shrink-0">
                <PhoneMessagePanel phoneState={phoneState} />
              </div>
            )}
          </div>

          {/* Separate Dialogue Interface */}
          <div
            className={[
              'shrink-0 w-full mx-auto transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
              phoneState.isPhoneVisible ? 'max-w-[780px] lg:max-w-[1124px]' : 'max-w-[880px]',
            ].join(' ')}
          >
            <DialogueBox
              beat={currentBeat}
              currentIndex={currentIndex}
              totalBeats={CHAPTER_1_1_BEATS.length}
              isLastBeat={isLastBeat}
              onAdvance={handleAdvance}
              onStepBack={handleStepBack}
            />
          </div>
        </div>
      )}

      {/* Dialogue Backlog Modal */}
      {activeModal === 'log' && (
        <DialogueLogModal
          beats={CHAPTER_1_1_BEATS}
          currentIndex={currentIndex}
          onClose={() => {
            onInteractSound();
            setActiveModal('none');
          }}
        />
      )}

      {/* Mid-Chapter Settings Overlay */}
      {activeModal === 'settings' && (
        <SettingsPanel
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onReturnToTitle={() => {
            onInteractSound();
            setActiveModal('none');
          }}
          onInteractSound={onInteractSound}
          closeLabel="Back to Scene"
        />
      )}
    </main>
  );
}
