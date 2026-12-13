import { useEffect, useRef, useState } from 'react';
import type { GameSettings } from '../types/game';

interface SettingsPanelProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onReturnToTitle: () => void;
  onInteractSound: () => void;
  closeLabel?: string;
}

interface VolumeSliderRowProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
}

function VolumeSliderRow({ id, label, value, onChange }: VolumeSliderRowProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <label
          htmlFor={id}
          className="text-xs sm:text-sm tracking-[0.12em] uppercase text-[#c7d3e2]"
        >
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-[#93cde2]">
          {value}%
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="amoy-slider w-full h-5"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(147, 205, 226, 0.72) 0%, rgba(147, 205, 226, 0.72) ${value}%, rgba(186, 206, 224, 0.18) ${value}%, rgba(186, 206, 224, 0.18) 100%)`,
          backgroundSize: '100% 3px',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
        }}
      />
    </div>
  );
}

export function SettingsPanel({
  settings,
  onUpdateSettings,
  onReturnToTitle,
  onInteractSound,
  closeLabel = 'Return to Title',
}: SettingsPanelProps) {
  const returnButtonRef = useRef<HTMLButtonElement | null>(null);
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onInteractSound();
        onReturnToTitle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onInteractSound, onReturnToTitle]);

  useEffect(() => {
    const syncFullscreen = () => {
      if (typeof document === 'undefined') return;
      const isDocFullscreen = Boolean(document.fullscreenElement);
      if (isDocFullscreen !== settings.fullscreen) {
        onUpdateSettings({ ...settings, fullscreen: isDocFullscreen });
      }
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [settings, onUpdateSettings]);

  const handleToggleFullscreen = async () => {
    onInteractSound();
    setFullscreenNote(null);
    const nextValue = !settings.fullscreen;
    onUpdateSettings({ ...settings, fullscreen: nextValue });

    if (typeof document === 'undefined') return;
    try {
      if (nextValue && !document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else if (!nextValue && document.fullscreenElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch {
      setFullscreenNote('Display preference saved (fullscreen blocked by host frame).');
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04060a]/80 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amoy-settings-heading"
    >
      <div className="amoy-fade-in w-full max-w-[440px] rounded bg-[#0a0e16]/95 border border-[#c6d7ea]/16 shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-6 sm:p-8">
        <div className="pb-4 border-b border-[#c6d7ea]/12">
          <h2
            id="amoy-settings-heading"
            className="font-display text-2xl sm:text-[26px] font-medium tracking-[0.18em] uppercase text-[#e9f0f8]"
          >
            Settings
          </h2>
        </div>

        <div className="mt-6 flex flex-col gap-5">
          <VolumeSliderRow
            id="setting-master-volume"
            label="Master Volume"
            value={settings.masterVolume}
            onChange={(masterVolume) =>
              onUpdateSettings({ ...settings, masterVolume })
            }
          />
          <VolumeSliderRow
            id="setting-music-volume"
            label="Music Volume"
            value={settings.musicVolume}
            onChange={(musicVolume) =>
              onUpdateSettings({ ...settings, musicVolume })
            }
          />
          <VolumeSliderRow
            id="setting-sfx-volume"
            label="Sound Effects Volume"
            value={settings.sfxVolume}
            onChange={(sfxVolume) =>
              onUpdateSettings({ ...settings, sfxVolume })
            }
          />

          <div className="pt-2 border-t border-[#c6d7ea]/10 flex items-center justify-between gap-4">
            <span
              id="setting-fullscreen-label"
              className="text-xs sm:text-sm tracking-[0.12em] uppercase text-[#c7d3e2]"
            >
              Fullscreen
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.fullscreen}
              aria-labelledby="setting-fullscreen-label"
              onClick={handleToggleFullscreen}
              className={[
                'min-h-[40px] min-w-[84px] px-4 py-1.5 rounded-sm border text-xs tracking-[0.16em] uppercase',
                'transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]',
                settings.fullscreen
                  ? 'border-[#93cde2]/60 bg-[#93cde2]/15 text-[#ebf4fb]'
                  : 'border-[#c6d7ea]/20 bg-[#111723] text-[#9fb0c6] hover:text-[#e6edf5] hover:border-[#c6d7ea]/35',
              ].join(' ')}
            >
              {settings.fullscreen ? 'ON' : 'OFF'}
            </button>
          </div>

          {fullscreenNote && (
            <p className="text-xs text-[#95a6bb] leading-relaxed">
              {fullscreenNote}
            </p>
          )}
        </div>

        <div className="mt-8 pt-5 border-t border-[#c6d7ea]/12 flex justify-end">
          <button
            ref={returnButtonRef}
            type="button"
            onClick={() => {
              onInteractSound();
              onReturnToTitle();
            }}
            className="min-h-[44px] px-5 py-2 rounded-sm border border-[#c6d7ea]/24 bg-[#121926] text-xs sm:text-sm tracking-[0.18em] uppercase text-[#e4ecf5] hover:bg-[#192334] hover:border-[#93cde2]/50 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
