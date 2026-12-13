import { MainMenu } from './MainMenu';
import { QuitConfirmation } from './QuitConfirmation';
import { SettingsPanel } from './SettingsPanel';
import type { GameSettings, TitleOverlay } from '../types/game';

const TITLE_VIDEO_SRC = './assets/aistudio/AMOY-title-screen_ca6b85c1.webm';

interface TitleScreenProps {
  hasSaveData: boolean;
  overlay: TitleOverlay;
  settings: GameSettings;
  onStartNewMemory: () => void;
  onContinueMemory: () => void;
  onOpenSettings: () => void;
  onOpenQuit: () => void;
  onCloseOverlay: () => void;
  onConfirmQuit: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onHoverSound: () => void;
  onConfirmSound: () => void;
}

export function TitleScreen({
  hasSaveData,
  overlay,
  settings,
  onStartNewMemory,
  onContinueMemory,
  onOpenSettings,
  onOpenQuit,
  onCloseOverlay,
  onConfirmQuit,
  onUpdateSettings,
  onHoverSound,
  onConfirmSound,
}: TitleScreenProps) {
  return (
    <main className="relative w-full min-h-[100dvh] h-[100dvh] overflow-hidden bg-[#06080d] select-none">
      {/* Provided Title Screen Video Background */}
      <video
        data-testid="title-bg-video"
        src={TITLE_VIDEO_SRC}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[64%_center] md:object-left"
      />

      {/* Measured contrast scrim focused on the lower-left menu zone while preserving title and character art */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'radial-gradient(ellipse 46% 52% at 14% 72%, rgba(5, 7, 12, 0.72) 0%, rgba(5, 7, 12, 0.36) 55%, rgba(5, 7, 12, 0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(5, 7, 12, 0.12) 0%, rgba(5, 7, 12, 0.42) 48%, rgba(5, 7, 12, 0.92) 78%, rgba(5, 7, 12, 0.97) 100%)',
        }}
      />

      {/* Main Menu anchored in the lower-left negative space */}
      <section
        aria-label="Title Navigation"
        className="relative z-10 flex h-full w-full flex-col justify-end px-6 pb-10 sm:px-10 sm:pb-12 md:block md:p-0"
      >
        <div className="md:absolute md:left-[6.2%] md:top-[50%] max-w-[320px]">
          {/* Mobile-only title lockup when narrow viewport crops the left portion of the 16:9 video */}
          <h1 className="mb-5 font-display text-[28px] font-medium leading-[1.08] tracking-[0.18em] uppercase text-[#dde6f0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] md:hidden">
            A Memory of You
          </h1>

          <MainMenu
            hasSaveData={hasSaveData}
            isInteractive={overlay === 'none'}
            onStartNewMemory={() => {
              onConfirmSound();
              onStartNewMemory();
            }}
            onContinueMemory={() => {
              onConfirmSound();
              onContinueMemory();
            }}
            onOpenSettings={() => {
              onConfirmSound();
              onOpenSettings();
            }}
            onOpenQuit={() => {
              onConfirmSound();
              onOpenQuit();
            }}
            onHoverSound={onHoverSound}
          />
        </div>
      </section>

      {overlay === 'settings' && (
        <SettingsPanel
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onReturnToTitle={onCloseOverlay}
          onInteractSound={onConfirmSound}
        />
      )}

      {overlay === 'quit' && (
        <QuitConfirmation
          onConfirmQuit={onConfirmQuit}
          onCancelQuit={onCloseOverlay}
          onInteractSound={onConfirmSound}
        />
      )}
    </main>
  );
}
