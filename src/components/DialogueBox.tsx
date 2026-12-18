import { Fragment } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ChoiceOption, ChoiceOutcomeBeat, ScriptBeat } from '../types/game';

interface DialogueBoxProps {
  beat: ScriptBeat;
  activeOutcomeBeat: ChoiceOutcomeBeat | null;
  currentIndex: number;
  totalBeats: number;
  isLastBeat: boolean;
  canStepBack: boolean;
  onAdvance: () => void;
  onStepBack: () => void;
  onSelectChoice: (optionId: 'A' | 'B') => void;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function DialogueBox({
  beat,
  activeOutcomeBeat,
  currentIndex,
  totalBeats,
  isLastBeat,
  canStepBack,
  onAdvance,
  onStepBack,
  onSelectChoice,
}: DialogueBoxProps) {
  const isChoicePrompt = beat.kind === 'choice' && activeOutcomeBeat === null;
  const displayKind = activeOutcomeBeat ? activeOutcomeBeat.kind : beat.kind;
  const displaySpeaker = activeOutcomeBeat ? activeOutcomeBeat.speaker : beat.speaker;
  const displaySubLabel = activeOutcomeBeat ? activeOutcomeBeat.subLabel : beat.subLabel;
  const displayText = activeOutcomeBeat
    ? activeOutcomeBeat.text
    : beat.kind === 'scene-transition'
      ? `Proceed to ${beat.sceneTitle}.`
      : beat.text;

  const isInternal = displayKind === 'internal';
  const isTransition = displayKind === 'scene-transition';

  return (
    <section
      aria-label="Dialogue Interface"
      data-testid="dialogue-box"
      onClick={() => {
        if (!isChoicePrompt) {
          onAdvance();
        }
      }}
      className={[
        'w-full mx-auto rounded-sm border border-[#c6d7ea]/18 bg-[#090d15]/95 shadow-[0_18px_48px_rgba(0,0,0,0.7)] px-5 py-4 sm:px-7 sm:py-5 select-none transition-colors duration-150',
        isChoicePrompt ? '' : 'cursor-pointer hover:border-[#c6d7ea]/28',
      ].join(' ')}
    >
      {/* Speaker / Context Row */}
      <div className="min-h-[24px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {displaySpeaker ? (
            <>
              <span className="font-display text-lg sm:text-xl font-medium tracking-[0.12em] uppercase text-[#edf3fa]">
                {displaySpeaker}
              </span>
              {displaySubLabel && (
                <>
                  <span aria-hidden="true" className="text-[#697b91]">
                    ·
                  </span>
                  <span className="text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#93cde2]">
                    {displaySubLabel}
                  </span>
                </>
              )}
            </>
          ) : (
            <span className="text-[11px] sm:text-xs tracking-[0.16em] uppercase text-[#889bb0]">
              {isTransition ? 'Scene Transition' : displaySubLabel ?? 'Narration'}
            </span>
          )}
        </div>

        <span className="font-mono text-[11px] tabular-nums text-[#728499] shrink-0">
          {currentIndex + 1} / {totalBeats}
        </span>
      </div>

      {/* Choice Options or Dialogue / Narration Body */}
      {isChoicePrompt && beat.choices ? (
        <div
          data-testid="choice-container"
          className="mt-3 flex flex-col gap-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-xs tracking-[0.14em] uppercase text-[#9cb0c6]">
            {beat.text}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {beat.choices.map((option: ChoiceOption) => (
              <button
                key={option.id}
                type="button"
                data-testid={`choice-option-${option.id}`}
                onClick={() => onSelectChoice(option.id)}
                className="min-h-[48px] text-left rounded-sm border border-[#93cde2]/35 bg-[#101826] px-4 py-3 text-sm leading-snug text-[#eaf2fa] hover:bg-[#172338] hover:border-[#93cde2]/75 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
              >
                <span className="font-mono text-xs tracking-[0.14em] uppercase text-[#93cde2] mr-2">
                  Option {option.id}
                </span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-2.5 min-h-[72px] sm:min-h-[80px] flex items-start">
          <p
            key={`${beat.index}-${displayText.slice(0, 16)}`}
            data-testid="dialogue-text"
            className={[
              'amoy-fade-in text-[15px] sm:text-[17px] leading-[1.65] max-w-[78ch]',
              isInternal
                ? 'italic text-[#b8c8da]'
                : displayKind === 'phone-text'
                  ? 'text-[#dcecf7]'
                  : 'text-[#eef3f8]',
            ].join(' ')}
          >
            {renderFormattedText(displayText)}
          </p>
        </div>
      )}

      {/* Manual Controls Footer */}
      <div className="mt-3 pt-3 border-t border-[#c6d7ea]/10 flex items-center justify-between gap-4">
        <button
          type="button"
          disabled={!canStepBack}
          onClick={(e) => {
            e.stopPropagation();
            onStepBack();
          }}
          className={[
            'inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-sm text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]',
            !canStepBack
              ? 'text-[#5b6a7c]/45 cursor-not-allowed'
              : 'text-[#9cb0c6] hover:text-[#edf3fa] hover:bg-[#121a28] cursor-pointer',
          ].join(' ')}
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        {!isChoicePrompt && (
          <button
            type="button"
            data-testid="dialogue-continue-btn"
            onClick={(e) => {
              e.stopPropagation();
              onAdvance();
            }}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-sm border border-[#93cde2]/40 bg-[#93cde2]/12 text-xs tracking-[0.16em] uppercase text-[#edf4fb] hover:bg-[#93cde2]/22 hover:border-[#93cde2]/70 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
          >
            <span>{isLastBeat ? 'Finish Chapter 1' : 'Continue'}</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
