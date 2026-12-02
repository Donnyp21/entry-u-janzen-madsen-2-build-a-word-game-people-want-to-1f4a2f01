// WORDSTACK — shots: deterministic staged scenes for the screenshots.
// Each scene is a real game state played by the same code — the board is
// built by placing real tiles, so the screenshots are honest renders.
// One rule the staging obeys: a staged board never holds a complete word
// that the game would already have cleared. Only the 'clear' shot shows
// a word, GARDEN, and it is shown mid-clear (green flash + score popup).
// ?shot=start  — title screen with the how-to panel.
// ?shot=play   — mid-game: a half-built tower of word fragments.
// ?shot=clear  — the money shot: GARDEN clearing across the bottom row.
// ?shot=over   — game over with a score, a word log and a best word.

import { PHASES, newGame, startGame } from './state.js';
import { makeTile } from './board.js';

function put(state, col, row, letter) {
  state.board[row][col] = makeTile(letter);
}

export function setupShot(shot, seed) {
  const state = newGame(seed);
  const now = performance.now();

  if (shot === 'start') {
    // Title over a quiet tower of fragments — no complete word anywhere.
    put(state, 2, 9, 'S'); put(state, 3, 9, 'U');
    put(state, 5, 8, 'C'); put(state, 5, 9, 'A'); put(state, 6, 9, 'T');
    state.phase = PHASES.TITLE;
    return state;
  }

  if (shot === 'play') {
    startGame(state);
    // A tower in progress: word fragments with gaps to fill, never a
    // finished word — the player is one or two letters from several.
    const rows = [
      [9, 'C', 'A', null, null, 'S', 'U', null, 'N'],
      [8, 'D', null, 'G', null, null, 'P', null, null],
      [7, null, 'R', null, 'O', null, null, 'F', null],
      [6, null, null, null, 'B', 'E', null, null, null],
    ];
    for (const [r, ...letters] of rows) {
      letters.forEach((ch, c) => { if (ch) put(state, c, r, ch); });
    }
    state.score = 340;
    state.level = 2;
    state.wordsCleared = 6;
    state.streak = 2;
    state.log = [
      { text: 'SUN', points: 60, chain: 1 },
      { text: 'DOG', points: 50, chain: 1 },
      { text: 'BEE', points: 70, chain: 1 },
    ];
    state.bestWord = { text: 'BEE', points: 70 };
    state.falling = { tile: makeTile('A'), col: 1, row: 0, y: 0 };
    state.message = '';
    state.phase = PHASES.PLAYING;
    return state;
  }

  if (shot === 'clear') {
    startGame(state);
    // Bottom row spells GARDEN with the N just landed; fragments above
    // it are one letter short of words, so nothing else could clear.
    const bottom = ['G', 'A', 'R', 'D', 'E', 'N', 'S', null];
    bottom.forEach((ch, c) => { if (ch) put(state, c, 9, ch); });
    put(state, 0, 8, 'C'); put(state, 1, 8, 'A'); put(state, 3, 8, 'T');
    put(state, 5, 8, 'E'); put(state, 7, 8, 'R');
    put(state, 1, 7, 'O'); put(state, 2, 7, 'N'); put(state, 5, 7, 'I');
    state.score = 520;
    state.level = 2;
    state.wordsCleared = 8;
    state.streak = 3;
    state.log = [
      { text: 'FISH', points: 120, chain: 1 },
      { text: 'CAT', points: 50, chain: 1 },
      { text: 'SUN', points: 60, chain: 1 },
    ];
    state.bestWord = { text: 'FISH', points: 120 };
    // Stage the clear: GARDEN flashes mid-clear with its score popup,
    // and the next tile is already falling — the game goes on.
    state.score += 260;
    state.wordsCleared += 1;
    state.log.unshift({ text: 'GARDEN', points: 260, chain: 1 });
    state.bestWord = { text: 'GARDEN', points: 260 };
    for (let c = 0; c < 6; c++) state.clears.push({ col: c, row: 9, until: now + 60000 });
    state.floaters.push({ text: '+260 GARDEN', col: 2, row: 9, born: now - 300, life: 60000 });
    state.message = 'CHAIN x2!';
    state.messageUntil = now + 60000;
    state.falling = { tile: makeTile('Y'), col: 3, row: 0, y: 0 };
    state.phase = PHASES.PLAYING;
    return state;
  }

  if (shot === 'over') {
    startGame(state);
    // A tower that topped out. Only rare consonants, so no word can hide
    // in it — the board is a wall of unplayable letters, as a topped-out
    // tower should look.
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 3 !== 0) put(state, c, r, 'ZXQVJK'[((r * 8 + c) % 6)]);
      }
    }
    state.score = 1240;
    state.best = 1240;
    state.level = 4;
    state.wordsCleared = 17;
    state.streak = 0;
    state.log = [
      { text: 'GARDEN', points: 260, chain: 1 },
      { text: 'PUZZLE', points: 310, chain: 2 },
      { text: 'FISH', points: 120, chain: 1 },
      { text: 'BRAIN', points: 180, chain: 1 },
    ];
    state.bestWord = { text: 'PUZZLE', points: 310 };
    state.phase = PHASES.OVER;
    state.overReason = 'The tower reached the top!';
    state.message = '';
    return state;
  }

  return state;
}
