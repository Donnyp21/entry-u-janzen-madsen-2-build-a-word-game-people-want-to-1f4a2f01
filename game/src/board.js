// WORDSTACK — board: the grid and the wordplay at the game's heart.
// A board is a ROWS x COLS array of tiles (null = empty). A tile is
// { letter, wild } — a wildcard tile carries letter '★' until a word
// claims it, when the word's spelling fixes the letter it stands for.
//
// After every tile locks, findWords scans every row and every column for
// contiguous runs of 3+ letters that spell dictionary words. A run is cut
// into words by a small dynamic program that maximises the letters covered,
// so CATDOG clears as CAT + DOG and OTHER clears as one word, never as
// THE + a leftover. All words found in one scan clear at once, tiles above
// fall (gravity), and the scan repeats — a chain — until no word is left.

import { COLS, ROWS, MIN_WORD_LEN, LETTER_VALUES, lengthBonus } from './config.js';
import { WORD_SET } from './words.js';

export const WILD = '★';

export function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function makeTile(letter, wild = false) {
  return { letter, wild, id: Math.random().toString(36).slice(2, 9) };
}

export function inBounds(col, row) {
  return col >= 0 && col < COLS && row >= 0 && row < ROWS;
}

// --- word finding -------------------------------------------------------

// Best word-cover of one contiguous run of tiles (left to right).
// Returns { words: [{ text, cells: [{col,row,letter}] }], covered } where
// covered counts the tiles the words use. Wildcards are tried as every
// letter A-Z (a run holds at most two wildcards in practice; a run with
// three or more is left unworded so the search stays cheap).
function coverRun(cells) {
  const n = cells.length;
  if (n < MIN_WORD_LEN) return { words: [], covered: 0 };
  const wilds = cells.filter((c) => c.tile.wild).length;
  if (wilds > 2) return { words: [], covered: 0 };

  // dp[i] = best cover of cells[i..n)
  const dp = Array(n + 1).fill(null);
  dp[n] = { words: [], covered: 0 };
  for (let i = n - 1; i >= 0; i--) {
    let best = dp[i + 1]; // skip cell i
    for (let len = MIN_WORD_LEN; len <= n - i; len++) {
      const slice = cells.slice(i, i + len);
      const text = spellSlice(slice);
      if (text && WORD_SET.has(text)) {
        const rest = dp[i + len];
        const covered = len + rest.covered;
        if (!best || covered > best.covered) {
          best = {
            words: [{ text, cells: slice.map((c, k) => ({ ...c, letter: text[k] })) }, ...rest.words],
            covered,
          };
        }
      }
    }
    dp[i] = best;
  }
  return dp[0];
}

// The letters a slice spells, or null when no single spelling is a word.
// A wildcard tries every letter; the first spelling found in the
// dictionary wins (callers only ask about slices the DP already knows
// can be a word, so this stays cheap).
function spellSlice(slice) {
  const wildAt = [];
  let text = '';
  slice.forEach((c, i) => {
    if (c.tile.wild) { wildAt.push(i); text += '?'; } else text += c.tile.letter;
  });
  if (wildAt.length === 0) return text;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const tryFill = (k, cur) => {
    if (k === wildAt.length) return WORD_SET.has(cur) ? cur : null;
    const pos = wildAt[k];
    for (const ch of letters) {
      const hit = tryFill(k + 1, cur.slice(0, pos) + ch + cur.slice(pos + 1));
      if (hit) return hit;
    }
    return null;
  };
  return tryFill(0, text);
}

// Find every word on the board right now. Returns a list of
// { text, cells, dir } with dir 'across' | 'down'.
export function findWords(board) {
  const found = [];
  // Across: each row's maximal letter runs.
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (!board[r][c]) { c++; continue; }
      const run = [];
      while (c < COLS && board[r][c]) { run.push({ col: c, row: r, tile: board[r][c] }); c++; }
      const { words } = coverRun(run);
      for (const w of words) found.push({ ...w, dir: 'across' });
    }
  }
  // Down: each column's maximal letter runs.
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      if (!board[r][c]) { r++; continue; }
      const run = [];
      while (r < ROWS && board[r][c]) { run.push({ col: c, row: r, tile: board[r][c] }); r++; }
      const { words } = coverRun(run);
      for (const w of words) found.push({ ...w, dir: 'down' });
    }
  }
  return found;
}

// --- clearing, gravity, scoring ------------------------------------------

export function wordScore(word, multiplier) {
  const letters = word.text.split('').reduce((s, ch) => s + (LETTER_VALUES[ch] ?? 1), 0);
  return (letters * 10 + lengthBonus(word.text.length)) * multiplier;
}

// Remove the found words' tiles and let everything above fall.
// Returns the number of tiles cleared.
export function clearWords(board, words) {
  const doomed = new Set();
  for (const w of words) for (const cell of w.cells) doomed.add(`${cell.col},${cell.row}`);
  for (const key of doomed) {
    const [c, r] = key.split(',').map(Number);
    board[r][c] = null;
  }
  applyGravity(board);
  return doomed.size;
}

export function applyGravity(board) {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][c]) {
        if (write !== r) { board[write][c] = board[r][c]; board[r][c] = null; }
        write--;
      }
    }
  }
}

// Resolve a locked tile: find words, clear, chain, and score.
// Returns { words, points, chains, clearedTiles } — words is the flat
// list of every word cleared in order, each with its points.
export function resolveBoard(board, streak) {
  const words = [];
  let points = 0;
  let chains = 0;
  let clearedTiles = 0;
  for (;;) {
    const found = findWords(board);
    if (found.length === 0) break;
    chains++;
    // The multiplier is the new streak (the old streak + this clearing
    // lock) plus the chain depth, capped: a first word pays x1.
    const multiplier = Math.min(streak + chains, 5);
    for (const w of found) {
      const pts = wordScore(w, multiplier);
      words.push({ ...w, points: pts, multiplier, chain: chains });
      points += pts;
    }
    clearedTiles += clearWords(board, found);
  }
  return { words, points, chains, clearedTiles };
}

// Is the stack topped out? True when any tile sits in the top row after
// a lock settles — the lose condition.
export function isToppedOut(board) {
  return board[0].some((t) => t !== null);
}
