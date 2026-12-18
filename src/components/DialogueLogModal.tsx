import { useEffect, useMemo, useRef } from 'react';
import type { ScriptBeat } from '../types/game';

interface LogEntry {
  key: string;
  speaker: string;
  subLabel: string | null;
  text: string;
  isInternal: boolean;
}

interface DialogueLogModalProps {
  beats: ScriptBeat[];
  currentIndex: number;
  selectedChoices: Record<number, 'A' | 'B'>;
  outcomeIndex: number;
  onClose: () => void;
}

export function DialogueLogModal({
  beats,
  currentIndex,
  selectedChoices,
  outcomeIndex,
  onClose,
}: DialogueLogModalProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const entries = useMemo<LogEntry[]>(() => {
    const result: LogEntry[] = [];
    for (let i = 0; i <= currentIndex; i += 1) {
      const item = beats[i];
      if (!item) continue;

      if (item.kind === 'choice' && item.choices) {
        const picked = selectedChoices[item.index];
        const option = item.choices.find((c) => c.id === picked);
        if (!option) continue;

        result.push({
          key: `${item.index}-choice`,
          speaker: 'Choice',
          subLabel: `Option ${option.id}`,
          text: option.label,
          isInternal: false,
        });

        const limit =
          i === currentIndex && outcomeIndex >= 0
            ? Math.min(outcomeIndex + 1, option.outcomeBeats.length)
            : option.outcomeBeats.length;

        for (let k = 0; k < limit; k += 1) {
          const out = option.outcomeBeats[k];
          if (!out) continue;
          result.push({
            key: `${item.index}-out-${k}`,
            speaker: out.speaker ?? 'Narration',
            subLabel: out.subLabel,
            text: out.text,
            isInternal: out.kind === 'internal',
          });
        }
        continue;
      }

      result.push({
        key: `${item.index}`,
        speaker:
          item.kind === 'scene-transition'
            ? item.partTitle
            : item.speaker ?? 'Narration',
        subLabel: item.subLabel,
        text: item.text,
        isInternal: item.kind === 'internal',
      });
    }
    return result;
  }, [beats, currentIndex, outcomeIndex, selectedChoices]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/82 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amoy-log-heading"
    >
      <div className="amoy-fade-in w-full max-w-[680px] max-h-[82dvh] flex flex-col rounded-sm bg-[#0a0e16]/96 border border-[#c6d7ea]/18 shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#c6d7ea]/12">
          <h2
            id="amoy-log-heading"
            className="font-display text-xl sm:text-2xl font-medium tracking-[0.16em] uppercase text-[#e9f0f8]"
          >
            Dialogue Log
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-1.5 rounded-sm border border-[#c6d7ea]/22 bg-[#121926] text-xs tracking-[0.16em] uppercase text-[#e4ecf5] hover:bg-[#192334] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
          >
            Close
          </button>
        </div>

        <div
          ref={listRef}
          className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-3.5"
        >
          {entries.map((item) => (
            <div
              key={item.key}
              className="pb-3 border-b border-[#c6d7ea]/8 last:border-b-0"
            >
              <div className="flex items-center gap-2 text-[11px] tracking-[0.12em] uppercase text-[#889bb0]">
                <span>{item.speaker}</span>
                {item.subLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#93cde2]">{item.subLabel}</span>
                  </>
                )}
              </div>
              <p
                className={[
                  'mt-1 text-sm leading-relaxed',
                  item.isInternal
                    ? 'italic text-[#b4c4d6]'
                    : 'text-[#e6edf5]',
                ].join(' ')}
              >
                {item.text.replace(/\*/g, '')}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
