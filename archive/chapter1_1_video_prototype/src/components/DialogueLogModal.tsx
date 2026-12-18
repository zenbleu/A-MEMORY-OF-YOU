import { useEffect, useRef } from 'react';
import type { ScriptBeat } from '../types/game';

interface DialogueLogModalProps {
  beats: ScriptBeat[];
  currentIndex: number;
  onClose: () => void;
}

export function DialogueLogModal({
  beats,
  currentIndex,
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

  const entries = beats.slice(0, currentIndex + 1);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04060a]/82 p-4 sm:p-6"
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
              key={item.index}
              className="pb-3 border-b border-[#c6d7ea]/8 last:border-b-0"
            >
              <div className="flex items-center gap-2 text-[11px] tracking-[0.12em] uppercase text-[#889bb0]">
                <span>{item.speaker ?? 'Narration'}</span>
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
                  item.kind === 'internal'
                    ? 'italic text-[#b4c4d6]'
                    : 'text-[#e6edf5]',
                ].join(' ')}
              >
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
