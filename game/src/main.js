// WORDSTACK — main: boot the game, run the loop, wire the sound hooks.
// ?shot=<start|play|clear|over>&seed=<n> stages a deterministic scene for
// screenshots and sets window.__shotReady when the first frame is drawn.

import { newGame, startGame, tick } from './state.js';
import { render, setStartGame, VIEW_W, VIEW_H } from './render.js';
import { bindInput } from './input.js';
import { makeAudio } from './audio.js';
import { setupShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7);

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const audio = makeAudio();
let state = shot ? setupShot(shot, seed) : newGame(seed);
setStartGame((s) => startGame(s));

// Sound hooks: watch the log and the phase for things worth a noise.
let lastLogLen = state.log.length;
let lastPhase = state.phase;
let lastLevel = state.level;
function soundHooks() {
  if (state.muted) { lastLogLen = state.log.length; lastPhase = state.phase; lastLevel = state.level; return; }
  if (state.log.length > lastLogLen) {
    const w = state.log[0];
    audio.clear(w.text.length);
  }
  if (state.level > lastLevel) audio.levelUp();
  if (state.phase === 'over' && lastPhase !== 'over') audio.gameOver();
  lastLogLen = state.log.length;
  lastPhase = state.phase;
  lastLevel = state.level;
}

bindInput(state, canvas, audio);

// The input handlers close over `state`, but Restart creates a fresh game
// through startGame(state) on the same object, so no re-binding is needed.
function frame(now) {
  tick(state, now);
  soundHooks();
  render(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Screenshot mode: one settled frame, then signal readiness.
if (shot) {
  requestAnimationFrame(() => {
    render(ctx, state, performance.now());
    window.__shotReady = true;
  });
}

window.__wordstack = { get state() { return state; }, startGame: () => startGame(state) };
