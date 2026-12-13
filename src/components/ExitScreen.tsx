interface ExitScreenProps {
  onReturnToTitle: () => void;
  onInteractSound: () => void;
}

export function ExitScreen({ onReturnToTitle, onInteractSound }: ExitScreenProps) {
  return (
    <main className="flex min-h-[100dvh] w-full items-center justify-center bg-[#040508] px-6 py-12">
      <section className="max-w-[420px] text-center">
        <p className="font-display text-2xl sm:text-3xl font-normal tracking-[0.12em] text-[#cbd6e4]">
          The memory rests in quiet.
        </p>
        <p className="mt-3 text-sm text-[#8494a8] leading-relaxed">
          You may close this browser tab whenever you are ready, or step back inside.
        </p>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => {
              onInteractSound();
              onReturnToTitle();
            }}
            className="min-h-[44px] px-6 py-2 rounded-sm border border-[#c6d7ea]/20 bg-transparent text-xs tracking-[0.2em] uppercase text-[#bac8d9] hover:text-[#eef4fa] hover:border-[#93cde2]/45 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
          >
            Return to Title Screen
          </button>
        </div>
      </section>
    </main>
  );
}
