import { useEffect, useRef } from 'react';
import { MenuButton } from './MenuButton';

interface MainMenuProps {
  hasSaveData: boolean;
  isInteractive: boolean;
  onStartNewMemory: () => void;
  onContinueMemory: () => void;
  onOpenSettings: () => void;
  onOpenQuit: () => void;
  onHoverSound: () => void;
}

export function MainMenu({
  hasSaveData,
  isInteractive,
  onStartNewMemory,
  onContinueMemory,
  onOpenSettings,
  onOpenQuit,
  onHoverSound,
}: MainMenuProps) {
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isInteractive) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return;
      }
      const container = navRef.current;
      if (!container) return;

      const buttons = Array.from(
        container.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
      );
      if (buttons.length === 0) return;

      event.preventDefault();
      const activeIndex = buttons.findIndex((btn) => btn === document.activeElement);
      if (activeIndex === -1) {
        buttons[0]?.focus();
        return;
      }

      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (activeIndex + delta + buttons.length) % buttons.length;
      buttons[nextIndex]?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInteractive]);

  return (
    <nav
      ref={navRef}
      aria-label="Main Menu"
      className="flex flex-col items-start gap-1.5"
    >
      <MenuButton
        label="START NEW MEMORY"
        isPrimary
        data-start="true"
        onHoverFeedback={onHoverSound}
        onClick={onStartNewMemory}
      />
      <MenuButton
        label="CONTINUE MEMORY"
        disabled={!hasSaveData}
        title={hasSaveData ? 'Resume your latest saved memory' : 'No saved memory found'}
        onHoverFeedback={onHoverSound}
        onClick={onContinueMemory}
      />
      <MenuButton
        label="SETTINGS"
        onHoverFeedback={onHoverSound}
        onClick={onOpenSettings}
      />
      <MenuButton
        label="QUIT"
        onHoverFeedback={onHoverSound}
        onClick={onOpenQuit}
      />
    </nav>
  );
}
