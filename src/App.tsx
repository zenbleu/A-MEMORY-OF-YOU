import { useCallback, useEffect, useState } from 'react';
import { ExitScreen } from './components/ExitScreen';
import { GameScreen } from './components/GameScreen';
import { TitleScreen } from './components/TitleScreen';
import { audioManager } from './managers/AudioManager';
import { useNavigationManager } from './managers/NavigationManager';
import { defaultSaveManager } from './managers/SaveManager';
import type { GameSettings, SaveData } from './types/game';

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() =>
    defaultSaveManager.loadSettings(),
  );
  const [saveData, setSaveData] = useState<SaveData | null>(() =>
    defaultSaveManager.loadSaveData(),
  );

  useEffect(() => {
    audioManager.updateSettings(settings);
  }, [settings]);

  const handleInitNewSave = useCallback(() => {
    const created = defaultSaveManager.createNewSave();
    setSaveData(created);
  }, []);

  const {
    state,
    startNewMemory,
    continueMemory,
    openSettings,
    openQuitConfirm,
    closeOverlay,
    confirmQuit,
    returnToTitle,
  } = useNavigationManager(handleInitNewSave);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    const persisted = defaultSaveManager.saveSettings(next);
    setSettings(persisted);
  }, []);

  const handleContinueMemory = useCallback(() => {
    const latest = defaultSaveManager.loadSaveData();
    setSaveData(latest);
    continueMemory(latest !== null);
  }, [continueMemory]);

  const handleReturnToTitle = useCallback(() => {
    setSaveData(defaultSaveManager.loadSaveData());
    returnToTitle();
  }, [returnToTitle]);

  const handleHoverSound = useCallback(() => {
    audioManager.playHover();
  }, []);

  const handleConfirmSound = useCallback(() => {
    audioManager.playConfirm();
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-[#06080d] text-[#e6edf5]">
      {state.screen === 'title' && (
        <div key="screen-title" className="amoy-fade-in">
          <TitleScreen
            hasSaveData={saveData !== null}
            overlay={state.overlay}
            settings={settings}
            onStartNewMemory={startNewMemory}
            onContinueMemory={handleContinueMemory}
            onOpenSettings={openSettings}
            onOpenQuit={openQuitConfirm}
            onCloseOverlay={closeOverlay}
            onConfirmQuit={confirmQuit}
            onUpdateSettings={handleUpdateSettings}
            onHoverSound={handleHoverSound}
            onConfirmSound={handleConfirmSound}
          />
        </div>
      )}

      {state.screen === 'game' && (
        <div key="screen-game" className="amoy-fade-in">
          <GameScreen
            entryMode={state.entryMode ?? 'new'}
            saveData={saveData}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onReturnToTitle={handleReturnToTitle}
            onInteractSound={handleConfirmSound}
          />
        </div>
      )}

      {state.screen === 'exited' && (
        <div key="screen-exited" className="amoy-fade-in">
          <ExitScreen
            onReturnToTitle={handleReturnToTitle}
            onInteractSound={handleConfirmSound}
          />
        </div>
      )}
    </div>
  );
}
