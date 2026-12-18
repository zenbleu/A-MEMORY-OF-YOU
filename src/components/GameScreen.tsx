import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTER_1_BEATS, CHAPTER_1_ID, CHAPTER_1_TITLE } from '../data/chapter1';
import { computePhoneThreadState } from '../data/phoneThreadState';
import { audioManager } from '../managers/AudioManager';
import { defaultSaveManager, SAVE_SCHEMA_VERSION } from '../managers/SaveManager';
import type {
  ChapterVariables,
  GameEntryMode,
  GameSettings,
  SaveData,
} from '../types/game';
import { DialogueBox } from './DialogueBox';
import { DialogueLogModal } from './DialogueLogModal';
import { PhoneMessagePanel } from './PhoneMessagePanel';
import { SceneStage } from './SceneStage';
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
  if (entryMode !== 'continue' || !saveData || saveData.chapterId !== CHAPTER_1_ID) {
    return 0;
  }
  const raw = saveData.lineIndex ?? 0;
  return Math.max(0, Math.min(raw, CHAPTER_1_BEATS.length - 1));
}

function parseSavedChoices(
  entryMode: GameEntryMode,
  saveData: SaveData | null,
): Record<number, 'A' | 'B'> {
  if (entryMode !== 'continue' || !saveData || saveData.chapterId !== CHAPTER_1_ID) {
    return {};
  }
  const raw = saveData.flags?.choicesJson;
  if (typeof raw !== 'string') {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<number, 'A' | 'B'> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && (v === 'A' || v === 'B')) {
        clean[idx] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function parseSavedOutcomeIndex(
  entryMode: GameEntryMode,
  saveData: SaveData | null,
): number {
  if (entryMode !== 'continue' || !saveData || saveData.chapterId !== CHAPTER_1_ID) {
    return -1;
  }
  const raw = saveData.flags?.outcomeOffset;
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= -1 ? raw : -1;
}

function computeChapterVariables(
  selectedChoices: Record<number, 'A' | 'B'>,
): ChapterVariables {
  const vars: ChapterVariables = {
    caspian_analytical: 0,
    rel_alastair: 0,
    rel_family: 0,
    inv_curiosity: 0,
  };

  for (const [beatIdxStr, optionId] of Object.entries(selectedChoices)) {
    const beat = CHAPTER_1_BEATS[Number(beatIdxStr)];
    const option = beat?.choices?.find((c) => c.id === optionId);
    if (option?.variableDelta) {
      vars[option.variableDelta.variable] += option.variableDelta.delta;
    }
  }

  return vars;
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
  const [selectedChoices, setSelectedChoices] = useState<Record<number, 'A' | 'B'>>(() =>
    parseSavedChoices(entryMode, saveData),
  );
  const [outcomeIndex, setOutcomeIndex] = useState<number>(() =>
    parseSavedOutcomeIndex(entryMode, saveData),
  );
  const [isCompleted, setIsCompleted] = useState<boolean>(
    () =>
      entryMode === 'continue' &&
      saveData?.chapterId === CHAPTER_1_ID &&
      Boolean(saveData?.flags?.completedChapter1) &&
      (saveData?.lineIndex ?? 0) >= CHAPTER_1_BEATS.length - 1,
  );
  const [activeModal, setActiveModal] = useState<'none' | 'log' | 'settings'>('none');
  const lastAudioKeyRef = useRef<string>('');

  const currentBeat = CHAPTER_1_BEATS[currentIndex] ?? CHAPTER_1_BEATS[0];
  const isLastBeat =
    currentIndex >= CHAPTER_1_BEATS.length - 1 &&
    (currentBeat.kind !== 'choice' || outcomeIndex >= 0);

  const activeChoiceOption = useMemo(() => {
    if (currentBeat.kind !== 'choice' || outcomeIndex < 0) return null;
    const picked = selectedChoices[currentBeat.index];
    return currentBeat.choices?.find((c) => c.id === picked) ?? null;
  }, [currentBeat, outcomeIndex, selectedChoices]);

  const activeOutcomeBeat = useMemo(() => {
    if (!activeChoiceOption || outcomeIndex < 0) return null;
    return activeChoiceOption.outcomeBeats[outcomeIndex] ?? null;
  }, [activeChoiceOption, outcomeIndex]);

  const variables = useMemo(
    () => computeChapterVariables(selectedChoices),
    [selectedChoices],
  );

  const phoneState = useMemo(
    () => computePhoneThreadState(CHAPTER_1_BEATS, currentIndex),
    [currentIndex],
  );

  // Stop BGM cleanly when leaving gameplay
  useEffect(() => {
    return () => {
      audioManager.stopBgm();
    };
  }, []);

  // Sync BGM & SFX cues for the active beat
  useEffect(() => {
    if (isCompleted) {
      audioManager.stopBgm();
      return;
    }

    audioManager.setBgm(currentBeat.bgm);

    const key = `${currentIndex}:${outcomeIndex}`;
    if (lastAudioKeyRef.current === key) return;
    lastAudioKeyRef.current = key;

    if (outcomeIndex < 0) {
      if (currentBeat.kind === 'scene-transition') {
        audioManager.playSceneTransition();
      }
      for (const sfx of currentBeat.sfxCues) {
        audioManager.playSfx(sfx);
      }
    }
  }, [currentBeat, currentIndex, isCompleted, outcomeIndex]);

  // Persist checkpoint whenever progression or choices change
  useEffect(() => {
    defaultSaveManager.saveProgress({
      version: SAVE_SCHEMA_VERSION,
      slotId: 'autosave',
      chapterId: CHAPTER_1_ID,
      chapterTitle: CHAPTER_1_TITLE,
      sceneId: currentBeat.sceneId,
      lineIndex: currentIndex,
      flags: {
        completedChapter1: isCompleted,
        caspian_analytical: variables.caspian_analytical,
        rel_alastair: variables.rel_alastair,
        rel_family: variables.rel_family,
        inv_curiosity: variables.inv_curiosity,
        choicesJson: JSON.stringify(selectedChoices),
        outcomeOffset: outcomeIndex,
      },
      updatedAt: new Date().toISOString(),
    });
  }, [
    currentBeat.sceneId,
    currentIndex,
    isCompleted,
    outcomeIndex,
    selectedChoices,
    variables,
  ]);

  const handleSelectChoice = useCallback(
    (optionId: 'A' | 'B') => {
      if (activeModal !== 'none' || isCompleted || currentBeat.kind !== 'choice') {
        return;
      }
      const option = currentBeat.choices?.find((c) => c.id === optionId);
      if (!option) return;

      onInteractSound();
      audioManager.setBgm(currentBeat.bgm);

      setSelectedChoices((prev) => ({ ...prev, [currentBeat.index]: optionId }));

      if (option.outcomeBeats.length > 0) {
        setOutcomeIndex(0);
      } else if (currentIndex >= CHAPTER_1_BEATS.length - 1) {
        setIsCompleted(true);
      } else {
        setOutcomeIndex(-1);
        setCurrentIndex((prev) => Math.min(prev + 1, CHAPTER_1_BEATS.length - 1));
      }
    },
    [activeModal, currentBeat, currentIndex, isCompleted, onInteractSound],
  );

  const handleAdvance = useCallback(() => {
    if (activeModal !== 'none' || isCompleted) return;
    audioManager.setBgm(currentBeat.bgm);

    // Pause on choice prompt until player selects Option A or Option B
    if (currentBeat.kind === 'choice' && outcomeIndex < 0) {
      return;
    }

    // Step through outcome beats of a selected choice before advancing main index
    if (currentBeat.kind === 'choice' && activeChoiceOption) {
      if (outcomeIndex + 1 < activeChoiceOption.outcomeBeats.length) {
        audioManager.playDialogueAdvance();
        setOutcomeIndex((prev) => prev + 1);
        return;
      }
    }

    if (currentIndex >= CHAPTER_1_BEATS.length - 1) {
      audioManager.playSceneTransition();
      setIsCompleted(true);
      return;
    }

    audioManager.playDialogueAdvance();
    setOutcomeIndex(-1);
    setCurrentIndex((prev) => Math.min(prev + 1, CHAPTER_1_BEATS.length - 1));
  }, [
    activeChoiceOption,
    activeModal,
    currentBeat.bgm,
    currentBeat.kind,
    currentIndex,
    isCompleted,
    outcomeIndex,
  ]);

  const handleStepBack = useCallback(() => {
    if (activeModal !== 'none' || isCompleted) return;

    if (currentBeat.kind === 'choice' && outcomeIndex > 0) {
      audioManager.playDialogueAdvance();
      setOutcomeIndex((prev) => prev - 1);
      return;
    }

    if (currentBeat.kind === 'choice' && outcomeIndex === 0) {
      audioManager.playDialogueAdvance();
      setOutcomeIndex(-1);
      return;
    }

    if (currentIndex <= 0) return;

    audioManager.playDialogueAdvance();
    const prevIndex = Math.max(0, currentIndex - 1);
    const prevBeat = CHAPTER_1_BEATS[prevIndex];
    if (prevBeat?.kind === 'choice') {
      const picked = selectedChoices[prevBeat.index];
      const opt = prevBeat.choices?.find((c) => c.id === picked);
      setOutcomeIndex(opt && opt.outcomeBeats.length > 0 ? opt.outcomeBeats.length - 1 : -1);
    } else {
      setOutcomeIndex(-1);
    }
    setCurrentIndex(prevIndex);
  }, [activeModal, currentBeat.kind, currentIndex, isCompleted, outcomeIndex, selectedChoices]);

  const handleReplayChapter = useCallback(() => {
    onInteractSound();
    lastAudioKeyRef.current = '';
    setSelectedChoices({});
    setOutcomeIndex(-1);
    setIsCompleted(false);
    setCurrentIndex(0);
  }, [onInteractSound]);

  const handleExitToTitle = useCallback(() => {
    onInteractSound();
    audioManager.stopBgm();
    onReturnToTitle();
  }, [onInteractSound, onReturnToTitle]);

  // Keyboard progression & choice shortcuts when no modal is blocking
  useEffect(() => {
    if (activeModal !== 'none' || isCompleted) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (currentBeat.kind === 'choice' && outcomeIndex < 0) {
        if (event.key === '1' || event.key.toLowerCase() === 'a') {
          event.preventDefault();
          handleSelectChoice('A');
        } else if (event.key === '2' || event.key.toLowerCase() === 'b') {
          event.preventDefault();
          handleSelectChoice('B');
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          handleStepBack();
        }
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
  }, [
    activeModal,
    currentBeat.kind,
    handleAdvance,
    handleSelectChoice,
    handleStepBack,
    isCompleted,
    outcomeIndex,
  ]);

  const canStepBack = currentIndex > 0 || outcomeIndex >= 0;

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
              Ch. 1
            </span>
            <span className="font-medium tracking-[0.12em] uppercase text-[#e4ecf5] whitespace-nowrap hidden sm:inline">
              {currentBeat.partTitle}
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
          <div className="amoy-fade-in w-full max-w-[520px] rounded-sm bg-[#0a0e16]/94 border border-[#c6d7ea]/16 shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-7 sm:p-10 text-center">
            <p className="text-xs tracking-[0.22em] uppercase text-[#93cde2]">
              End of Chapter 1
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-medium tracking-[0.12em] uppercase text-[#edf3fa] text-balance">
              The Perfect Life
            </h1>
            <div className="mx-auto my-6 h-px w-16 bg-[#c6d7ea]/20" aria-hidden="true" />
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#a8b6c8]">
              Chapter 1 (Parts 1.1–1.4) is complete. Far behind them in the empty corner booth,
              the lamp glows over the untouched wine glass.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReplayChapter}
                className="min-h-[44px] px-5 py-2 rounded-sm border border-[#c6d7ea]/22 bg-[#121926] text-xs sm:text-sm tracking-[0.16em] uppercase text-[#dbe5f0] hover:bg-[#192334] hover:border-[#93cde2]/50 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
              >
                Replay Chapter 1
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
          {/* 16:9 Static Visual Novel Stage + Companion Phone Interface */}
          <div className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-6 min-h-0">
            <div
              className={[
                'w-full',
                phoneState.isPhoneVisible ? 'max-w-[780px]' : 'max-w-[880px]',
              ].join(' ')}
            >
              <SceneStage
                bg={currentBeat.bg}
                sprite={currentBeat.sprite}
                cg={currentBeat.cg}
                inMemory={currentBeat.inMemory}
                isSceneTransition={currentBeat.kind === 'scene-transition'}
                transitionPartTitle={currentBeat.partTitle}
                transitionTitle={currentBeat.sceneTitle}
                transitionSubtitle={currentBeat.sceneSubtitle}
              />
            </div>

            {phoneState.isPhoneVisible && (
              <div className="w-full max-w-[780px] lg:w-[320px] lg:h-[438px] shrink-0">
                <PhoneMessagePanel phoneState={phoneState} />
              </div>
            )}
          </div>

          {/* Conventional Dialogue Box & Choices */}
          <div
            className={[
              'shrink-0 w-full mx-auto',
              phoneState.isPhoneVisible ? 'max-w-[780px] lg:max-w-[1124px]' : 'max-w-[880px]',
            ].join(' ')}
          >
            <DialogueBox
              beat={currentBeat}
              activeOutcomeBeat={activeOutcomeBeat}
              currentIndex={currentIndex}
              totalBeats={CHAPTER_1_BEATS.length}
              isLastBeat={isLastBeat}
              canStepBack={canStepBack}
              onAdvance={handleAdvance}
              onStepBack={handleStepBack}
              onSelectChoice={handleSelectChoice}
            />
          </div>
        </div>
      )}

      {/* Dialogue Backlog Modal */}
      {activeModal === 'log' && (
        <DialogueLogModal
          beats={CHAPTER_1_BEATS}
          currentIndex={currentIndex}
          selectedChoices={selectedChoices}
          outcomeIndex={outcomeIndex}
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
