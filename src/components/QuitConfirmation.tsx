import { useEffect } from 'react';

interface QuitConfirmationProps {
  onConfirmQuit: () => void;
  onCancelQuit: () => void;
  onInteractSound: () => void;
}

export function QuitConfirmation({
  onConfirmQuit,
  onCancelQuit,
  onInteractSound,
}: QuitConfirmationProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onInteractSound();
        onCancelQuit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancelQuit, onInteractSound]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04060a]/80 p-4 sm:p-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="amoy-quit-prompt"
    >
      <div className="amoy-fade-in w-full max-w-[380px] rounded bg-[#0a0e16]/95 border border-[#c6d7ea]/16 shadow-[0_24px_64px_rgba(0,0,0,0.78)] p-6 sm:p-8 text-center">
        <p
          id="amoy-quit-prompt"
          className="font-display text-2xl sm:text-[26px] font-medium tracking-[0.06em] text-[#ebf1f8]"
        >
          Return to the real world?
        </p>

        <div className="mt-7 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              onInteractSound();
              onConfirmQuit();
            }}
            className="min-h-[44px] min-w-[104px] px-5 py-2 rounded-sm border border-[#c6d7ea]/24 bg-[#121926] text-xs sm:text-sm tracking-[0.2em] uppercase text-[#dfe8f2] hover:bg-[#1b2434] hover:border-[#93cde2]/50 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
          >
            YES
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              onInteractSound();
              onCancelQuit();
            }}
            className="min-h-[44px] min-w-[104px] px-5 py-2 rounded-sm border border-[#93cde2]/45 bg-[#93cde2]/14 text-xs sm:text-sm tracking-[0.2em] uppercase text-[#f0f5fa] hover:bg-[#93cde2]/22 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
          >
            NO
          </button>
        </div>
      </div>
    </div>
  );
}
