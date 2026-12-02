// WORDSTACK — input: keyboard and mouse controls.
// Keyboard: ←/→ steer, ↓ soft drop, Space hard drop, P pause, M mute,
// R restart, Enter start. Mouse: click the on-screen buttons; clicking a
// board column steers the falling tile toward it. Keys repeat naturally
// through the browser's own key-repeat for steering and soft drop.

import { PHASES, startGame, moveFalling, stepDown, hardDrop, togglePause } from './state.js';

export function bindInput(state, canvas, audio) {
  const onKey = (e) => {
    if (e.repeat && !['ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.code)) return;
    switch (e.code) {
      case 'ArrowLeft': if (moveFalling(state, -1)) audio.blip(520, 0.03); e.preventDefault(); break;
      case 'ArrowRight': if (moveFalling(state, 1)) audio.blip(520, 0.03); e.preventDefault(); break;
      case 'ArrowDown': if (state.phase === PHASES.PLAYING) { stepDown(state); audio.blip(300, 0.02); } e.preventDefault(); break;
      case 'Space':
        e.preventDefault();
        if (state.phase === PHASES.PLAYING) { hardDrop(state); audio.thunk(); }
        else if (state.phase === PHASES.TITLE || state.phase === PHASES.OVER) startGame(state);
        break;
      case 'Enter':
        if (state.phase === PHASES.TITLE || state.phase === PHASES.OVER) startGame(state);
        break;
      case 'KeyP': togglePause(state); break;
      case 'KeyM': state.muted = !state.muted; break;
      case 'KeyR':
        if (state.phase !== PHASES.TITLE) startGame(state);
        break;
      default: break;
    }
  };
  window.addEventListener('keydown', onKey);

  // Click a board column to steer the falling tile toward it; click the
  // side-panel buttons (drawn on the canvas) by hit-testing their rects.
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    handleClick(state, x, y, audio);
  });
}

export function handleClick(state, x, y, audio) {
  // Buttons live in the side panel; their rects are exported by render.js
  // through state.uiButtons (set every frame). A click on the board steers.
  const buttons = state.uiButtons ?? [];
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action(state, audio);
      return;
    }
  }
  if (state.phase === PHASES.PLAYING && state.falling) {
    const col = Math.floor((x - 16) / 64);
    if (col >= 0 && col < 8) {
      const dir = Math.sign(col - state.falling.col);
      if (dir !== 0) moveFalling(state, dir);
    }
  } else if (state.phase === PHASES.TITLE || state.phase === PHASES.OVER) {
    startGame(state);
  }
}
