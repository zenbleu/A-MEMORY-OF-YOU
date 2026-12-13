import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ScriptBeat } from '../types/game';

interface DialogueBoxProps {
  beat: ScriptBeat;
  currentIndex: number;
  totalBeats: number;
  isLastBeat: boolean;
  onAdvance: () => void;
  onStepBack: () => void;
}

export function DialogueBox({
  beat,
  currentIndex,
  totalBeats,
  isLastBeat,
  onAdvance,
  onStepBack,
}: DialogueBoxProps) {
  const isInternal = beat.kind === 'internal';
  const isTransition = beat.kind === 'scene-transition';

  const displayBody = isTransition
    ? `Proceed to ${beat.sceneTitle}.`
    : beat.text;

  return (
    <section
      aria-label="Dialogue Interface"
      data-testid="dialogue-box"
      onClick={onAdvance}
      className="w-full mx-auto rounded-sm border border-[#c6d7ea]/18 bg-[#090d15]/95 shadow-[0_18px_48px_rgba(0,0,0,0.7)] px-5 py-4 sm:px-7 sm:py-5 cursor-pointer select-none transition-colors duration-150 hover:border-[#c6d7ea]/28"
    >
      {/* Speaker / Context Row */}
      <div className="min-h-[24px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {beat.speaker ? (
            <>
              <span className="font-display text-lg sm:text-xl font-medium tracking-[0.12em] uppercase text-[#edf3fa]">
                {beat.speaker}
              </span>
              {beat.subLabel && (
                <>
                  <span aria-hidden="true" className="text-[#697b91]">
                    ·
                  </span>
                  <span className="text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#93cde2]">
                    {beat.subLabel}
                  </span>
                </>
              )}
            </>
          ) : (
            <span className="text-[11px] sm:text-xs tracking-[0.16em] uppercase text-[#889bb0]">
              {isTransition ? 'Scene Transition' : beat.subLabel ?? 'Narration'}
            </span>
          )}
        </div>

        <span className="font-mono text-[11px] tabular-nums text-[#728499] shrink-0">
          {currentIndex + 1} / {totalBeats}
        </span>
      </div>

      {/* Dialogue / Narration Body */}
      <div className="mt-2.5 min-h-[72px] sm:min-h-[80px] flex items-start">
        <p
          key={beat.index}
          data-testid="dialogue-text"
          className={[
            'amoy-fade-in text-[15px] sm:text-[17px] leading-[1.65] max-w-[75ch]',
            isInternal
              ? 'italic text-[#b8c8da]'
              : beat.kind === 'phone-text'
                ? 'text-[#dcecf7]'
                : 'text-[#eef3f8]',
          ].join(' ')}
        >
          {displayBody}
        </p>
      </div>

      {/* Manual Controls Footer */}
      <div className="mt-3 pt-3 border-t border-[#c6d7ea]/10 flex items-center justify-between gap-4">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={(e) => {
            e.stopPropagation();
            onStepBack();
          }}
          className={[
            'inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-sm text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]',
            currentIndex === 0
              ? 'text-[#5b6a7c]/45 cursor-not-allowed'
              : 'text-[#9cb0c6] hover:text-[#edf3fa] hover:bg-[#121a28] cursor-pointer',
          ].join(' ')}
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          data-testid="dialogue-continue-btn"
          onClick={(e) => {
            e.stopPropagation();
            onAdvance();
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-sm border border-[#93cde2]/40 bg-[#93cde2]/12 text-xs tracking-[0.16em] uppercase text-[#edf4fb] hover:bg-[#93cde2]/22 hover:border-[#93cde2]/70 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
        >
          <span>{isLastBeat ? 'Finish Part 1.1' : 'Continue'}</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
