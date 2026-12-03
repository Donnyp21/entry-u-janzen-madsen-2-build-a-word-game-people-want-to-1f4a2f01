// WORDSTACK — config: one place for every number that tunes the game.
// Grid, fall speed, scoring and streak rules live here so a play-test can
// retune the feel without touching the mechanics in board.js / state.js.

export const COLS = 8;
export const ROWS = 10;

// Fall speed: milliseconds per row. Each level shaves STEP off, down to MIN.
// Tuned gentle (Qwen verdict): a forgiving start and a shallow ramp give
// players room to build deliberate crosswords instead of panic-stacking.
export const FALL_START_MS = 1050;
export const FALL_STEP_MS = 60;
export const FALL_MIN_MS = 300;
export const WORDS_PER_LEVEL = 5;

// A word must be at least this long to clear.
export const MIN_WORD_LEN = 3;

// Scoring: a cleared word scores (sum of its letter values) * 10, plus a
// length bonus, all times the streak multiplier (capped at STREAK_CAP).
export const LENGTH_BONUS = { 3: 0, 4: 20, 5: 50, 6: 100, 7: 150, 8: 250 };
export const STREAK_CAP = 5;

// One wildcard tile (★, any letter) appears about every Nth tile.
export const WILDCARD_EVERY = 25;

// Scrabble-style letter values, used for scoring only.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
  L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
  W: 4, X: 8, Y: 4, Z: 10,
};

// How often each letter shows up in the falling tiles (Scrabble bag weights).
// Vowels and common consonants dominate so real words stay formable.
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1,
  L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2,
  W: 2, X: 1, Y: 2, Z: 1,
};

// Canvas layout (logical pixels; the page scales it with CSS).
export const TILE = 64;
export const BOARD_W = COLS * TILE;
export const BOARD_H = ROWS * TILE;
export const SIDE_W = 300;
export const VIEW_W = BOARD_W + SIDE_W + 48;
export const VIEW_H = BOARD_H + 32;

export function fallMsForLevel(level) {
  return Math.max(FALL_MIN_MS, FALL_START_MS - (level - 1) * FALL_STEP_MS);
}

export function lengthBonus(len) {
  if (len >= 8) return LENGTH_BONUS[8];
  return LENGTH_BONUS[len] ?? 0;
}
