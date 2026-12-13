import { useCallback, useEffect, useReducer } from 'react';
import type { NavigationAction, NavigationState } from '../types/game';

export function createInitialNavigationState(autostart = false): NavigationState {
  if (autostart) {
    return {
      screen: 'game',
      overlay: 'none',
      entryMode: 'new',
    };
  }
  return {
    screen: 'title',
    overlay: 'none',
    entryMode: null,
  };
}

export function transitionNavigation(
  state: NavigationState,
  action: NavigationAction,
): NavigationState {
  switch (action.type) {
    case 'START_NEW_MEMORY':
      return {
        screen: 'game',
        overlay: 'none',
        entryMode: 'new',
      };

    case 'CONTINUE_MEMORY':
      if (!action.hasSave) {
        return state;
      }
      return {
        screen: 'game',
        overlay: 'none',
        entryMode: 'continue',
      };

    case 'OPEN_SETTINGS':
      if (state.screen !== 'title') {
        return state;
      }
      return {
        ...state,
        overlay: 'settings',
      };

    case 'OPEN_QUIT_CONFIRM':
      if (state.screen !== 'title') {
        return state;
      }
      return {
        ...state,
        overlay: 'quit',
      };

    case 'CLOSE_OVERLAY':
      if (state.overlay === 'none') {
        return state;
      }
      return {
        ...state,
        overlay: 'none',
      };

    case 'CONFIRM_QUIT':
      return {
        screen: 'exited',
        overlay: 'none',
        entryMode: null,
      };

    case 'RETURN_TO_TITLE':
      return {
        screen: 'title',
        overlay: 'none',
        entryMode: null,
      };

    default:
      return state;
  }
}

export function getBodyDataState(
  state: NavigationState,
): 'title' | 'settings' | 'quit-confirm' | 'playing' | 'exited' {
  if (state.screen === 'game') {
    return 'playing';
  }
  if (state.screen === 'exited') {
    return 'exited';
  }
  if (state.overlay === 'settings') {
    return 'settings';
  }
  if (state.overlay === 'quit') {
    return 'quit-confirm';
  }
  return 'title';
}

function readAutostartParam(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

export function useNavigationManager(onStartNewMemory?: () => void) {
  const [state, dispatch] = useReducer(
    transitionNavigation,
    undefined,
    () => createInitialNavigationState(readAutostartParam()),
  );

  // Sync autostart initialization if needed
  useEffect(() => {
    if (readAutostartParam() && onStartNewMemory) {
      onStartNewMemory();
    }
    // Run only once on mount for ?autostart=1
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirror navigation state to document.body.dataset.state
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = getBodyDataState(state);
    }
  }, [state]);

  const startNewMemory = useCallback(() => {
    if (onStartNewMemory) {
      onStartNewMemory();
    }
    dispatch({ type: 'START_NEW_MEMORY' });
  }, [onStartNewMemory]);

  const continueMemory = useCallback((hasSave: boolean) => {
    dispatch({ type: 'CONTINUE_MEMORY', hasSave });
  }, []);

  const openSettings = useCallback(() => {
    dispatch({ type: 'OPEN_SETTINGS' });
  }, []);

  const openQuitConfirm = useCallback(() => {
    dispatch({ type: 'OPEN_QUIT_CONFIRM' });
  }, []);

  const closeOverlay = useCallback(() => {
    dispatch({ type: 'CLOSE_OVERLAY' });
  }, []);

  const confirmQuit = useCallback(() => {
    dispatch({ type: 'CONFIRM_QUIT' });
  }, []);

  const returnToTitle = useCallback(() => {
    dispatch({ type: 'RETURN_TO_TITLE' });
  }, []);

  return {
    state,
    startNewMemory,
    continueMemory,
    openSettings,
    openQuitConfirm,
    closeOverlay,
    confirmQuit,
    returnToTitle,
  };
}
