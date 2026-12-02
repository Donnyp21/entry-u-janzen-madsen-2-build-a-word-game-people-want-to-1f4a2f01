// WORDSTACK — state: the game session from title screen to game over.
// Owns the board, the falling tile, score/level/streak, the word log and
// the phase machine (title -> playing -> paused -> over). The falling
// tile moves on a timer (state.js owns the clock); board.js owns the rules.

import { COLS, ROWS, WILDCARD_EVERY, WORDS_PER_LEVEL, fallMsForLevel } from './config.js';
import { drawLetter } from './words.js';
import { emptyBoard, makeTile, resolveBoard, isToppedOut, WILD } from './board.js';

export const PHASES = { TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };

// mulberry32 — a tiny seeded RNG so ?shot= scenes and play-tests replay.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    phase: PHASES.TITLE,
    board: emptyBoard(),
    falling: null, // { tile, col, row, y } — y is the smooth pixel offset
    next: null,
    tilesDropped: 0,
    score: 0,
    best: 0,
    level: 1,
    wordsCleared: 0,
    streak: 0,
    bestWord: null, // { text, points }
    log: [], // last words cleared, newest first: { text, points, chain }
    floaters: [], // score popups: { text, col, row, born, life }
    clears: [], // cells flashing right now: { col, row, until }
    message: '', // centre-board banner text + expiry
    messageUntil: 0,
    fallAcc: 0,
    lastTick: 0,
    muted: false,
    overReason: '',
    stats: { placed: 0, chains: 0, longest: 0 },
  };
  try { state.best = Number(localStorage.getItem('wordstack-best') ?? 0) || 0; } catch { state.best = 0; }
  state.next = drawNext(state);
  return state;
}

function drawNext(state) {
  state.tilesDropped++;
  const wild = state.tilesDropped % WILDCARD_EVERY === 0;
  return makeTile(wild ? WILD : drawLetter(state.rng), wild);
}

export function startGame(state) {
  state.board = emptyBoard();
  state.score = 0;
  state.level = 1;
  state.wordsCleared = 0;
  state.streak = 0;
  state.bestWord = null;
  state.log = [];
  state.floaters = [];
  state.clears = [];
  state.stats = { placed: 0, chains: 0, longest: 0 };
  state.tilesDropped = 0;
  state.next = drawNext(state);
  state.phase = PHASES.PLAYING;
  state.fallAcc = 0;
  state.lastTick = performance.now();
  spawnTile(state);
  banner(state, 'Spell words to clear them!');
}

export function banner(state, text, ms = 1800) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

function spawnTile(state) {
  const col = Math.floor(COLS / 2) - 1;
  state.falling = { tile: state.next, col, row: 0, y: 0 };
  state.next = drawNext(state);
  // A tile that spawns into a filled cell ends the game at once.
  if (state.board[0][col]) endGame(state, 'The tower reached the top!');
}

export function moveFalling(state, dir) {
  if (state.phase !== PHASES.PLAYING || !state.falling) return false;
  const f = state.falling;
  const nc = f.col + dir;
  if (nc < 0 || nc >= COLS) return false;
  if (state.board[f.row][nc]) return false;
  f.col = nc;
  return true;
}

// Soft drop: one row now. Returns true when the tile locked on this step.
export function stepDown(state) {
  if (state.phase !== PHASES.PLAYING || !state.falling) return false;
  const f = state.falling;
  if (f.row + 1 < ROWS && !state.board[f.row + 1][f.col]) {
    f.row++;
    f.y = f.row;
    return false;
  }
  lockTile(state);
  return true;
}

export function hardDrop(state) {
  if (state.phase !== PHASES.PLAYING || !state.falling) return;
  const f = state.falling;
  while (f.row + 1 < ROWS && !state.board[f.row + 1][f.col]) f.row++;
  f.y = f.row;
  lockTile(state);
}

function lockTile(state) {
  const f = state.falling;
  if (!f) return;
  state.board[f.row][f.col] = f.tile;
  state.falling = null;
  state.stats.placed++;

  const result = resolveBoard(state.board, state.streak);
  if (result.words.length > 0) {
    state.streak++;
    state.wordsCleared += result.words.length;
    state.score += result.points;
    state.stats.chains += result.chains - 1;
    const now = performance.now();
    for (const w of result.words) {
      state.log.unshift({ text: w.text, points: w.points, chain: w.chain });
      if (!state.bestWord || w.points > state.bestWord.points) state.bestWord = { text: w.text, points: w.points };
      if (w.text.length > state.stats.longest) state.stats.longest = w.text.length;
      const mid = w.cells[Math.floor(w.cells.length / 2)];
      state.floaters.push({ text: `+${w.points} ${w.text}`, col: mid.col, row: mid.row, born: now, life: 1400 });
      for (const cell of w.cells) state.clears.push({ col: cell.col, row: cell.row, until: now + 450 });
    }
    state.log = state.log.slice(0, 6);
    const newLevel = 1 + Math.floor(state.wordsCleared / WORDS_PER_LEVEL);
    if (newLevel > state.level) {
      state.level = newLevel;
      banner(state, `Level ${newLevel} — faster!`, 2200);
    }
    if (result.chains > 1) banner(state, `CHAIN x${result.chains}!`, 1600);
  } else {
    state.streak = 0;
  }

  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('wordstack-best', String(state.best)); } catch { /* private mode */ }
  }

  if (isToppedOut(state.board)) {
    endGame(state, 'The tower reached the top!');
    return;
  }
  spawnTile(state);
}

function endGame(state, reason) {
  state.phase = PHASES.OVER;
  state.overReason = reason;
  state.falling = null;
}

export function togglePause(state) {
  if (state.phase === PHASES.PLAYING) { state.phase = PHASES.PAUSED; state.lastTick = performance.now(); }
  else if (state.phase === PHASES.PAUSED) { state.phase = PHASES.PLAYING; state.lastTick = performance.now(); }
}

// Advance the fall clock by dt milliseconds. Called every animation frame.
export function tick(state, now) {
  if (state.phase !== PHASES.PLAYING) { state.lastTick = now; return; }
  const dt = Math.min(100, now - (state.lastTick || now));
  state.lastTick = now;
  state.fallAcc += dt;
  const step = fallMsForLevel(state.level);
  while (state.fallAcc >= step) {
    state.fallAcc -= step;
    if (stepDown(state)) { state.fallAcc = 0; break; }
  }
  if (state.falling) {
    // Smooth fall: y eases toward the row the tile logically sits on.
    const target = state.falling.row;
    state.falling.y += (target - state.falling.y) * Math.min(1, dt / 60);
  }
  // Expire popups and flashes.
  state.floaters = state.floaters.filter((f) => now - f.born < f.life);
  state.clears = state.clears.filter((c) => now < c.until);
  if (state.message && now > state.messageUntil) state.message = '';
}
