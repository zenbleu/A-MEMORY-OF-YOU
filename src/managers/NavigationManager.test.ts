import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialNavigationState,
  getBodyDataState,
  transitionNavigation,
} from './NavigationManager';

test('NavigationManager starts on title screen by default and supports autostart', () => {
  const initial = createInitialNavigationState(false);
  assert.equal(initial.screen, 'title');
  assert.equal(initial.overlay, 'none');
  assert.equal(getBodyDataState(initial), 'title');

  const autostart = createInitialNavigationState(true);
  assert.equal(autostart.screen, 'game');
  assert.equal(autostart.entryMode, 'new');
  assert.equal(getBodyDataState(autostart), 'playing');
});

test('START_NEW_MEMORY transitions to game screen and RETURN_TO_TITLE returns cleanly', () => {
  const initial = createInitialNavigationState(false);
  const playing = transitionNavigation(initial, { type: 'START_NEW_MEMORY' });
  assert.equal(playing.screen, 'game');
  assert.equal(playing.entryMode, 'new');
  assert.equal(getBodyDataState(playing), 'playing');

  const backToTitle = transitionNavigation(playing, { type: 'RETURN_TO_TITLE' });
  assert.equal(backToTitle.screen, 'title');
  assert.equal(backToTitle.entryMode, null);
  assert.equal(getBodyDataState(backToTitle), 'title');
});

test('CONTINUE_MEMORY is blocked when no save exists and allowed when save exists', () => {
  const initial = createInitialNavigationState(false);
  const blocked = transitionNavigation(initial, { type: 'CONTINUE_MEMORY', hasSave: false });
  assert.deepEqual(blocked, initial);

  const resumed = transitionNavigation(initial, { type: 'CONTINUE_MEMORY', hasSave: true });
  assert.equal(resumed.screen, 'game');
  assert.equal(resumed.entryMode, 'continue');
});

test('Settings and Quit overlays open and close cleanly, and CONFIRM_QUIT enters exited state', () => {
  const initial = createInitialNavigationState(false);
  const settingsOpen = transitionNavigation(initial, { type: 'OPEN_SETTINGS' });
  assert.equal(settingsOpen.overlay, 'settings');
  assert.equal(getBodyDataState(settingsOpen), 'settings');

  const settingsClosed = transitionNavigation(settingsOpen, { type: 'CLOSE_OVERLAY' });
  assert.equal(settingsClosed.overlay, 'none');

  const quitOpen = transitionNavigation(initial, { type: 'OPEN_QUIT_CONFIRM' });
  assert.equal(quitOpen.overlay, 'quit');
  assert.equal(getBodyDataState(quitOpen), 'quit-confirm');

  const exited = transitionNavigation(quitOpen, { type: 'CONFIRM_QUIT' });
  assert.equal(exited.screen, 'exited');
  assert.equal(exited.overlay, 'none');
  assert.equal(getBodyDataState(exited), 'exited');
});
