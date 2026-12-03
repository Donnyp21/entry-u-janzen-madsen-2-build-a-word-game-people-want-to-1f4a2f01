// WORDSTACK — shots: deterministic staged scenes for the screenshots.
// Each scene is a real game state played by the same code — the board is
// built by placing real tiles, so the screenshots are honest renders.
// One rule the staging obeys: a staged board never holds a complete word
// that the game would already have cleared. Only the 'clear' shot shows
// words, and it is shown mid-clear (green flash + score popups).
// ?shot=start  — title screen with the how-to panel.
// ?shot=play   — mid-game: a half-built tower of word fragments.
// ?shot=clear  — the money shot: a cross clear — TEA across and CAT down
// share one A, and both clear at once with dual score popups.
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
    // The money shot is the game's twist, staged honestly: TEA runs
    // across row 8 (cols 3-5) and CAT runs down column 5 (rows 7-9),
    // crossing on the shared A at (5, 8). One landing letter completed
    // both words, so both are caught mid-clear with a score popup each.
    // Every other tile on the board is a fragment — checked by hand so
    // no third word hides in any row or column.
    put(state, 3, 8, 'T'); put(state, 4, 8, 'E'); put(state, 5, 8, 'A');
    put(state, 5, 7, 'C'); put(state, 5, 9, 'T');
    put(state, 1, 7, 'O'); put(state, 2, 7, 'N');
    put(state, 0, 8, 'B'); put(state, 1, 8, 'I'); put(state, 7, 8, 'R');
    put(state, 0, 9, 'S'); put(state, 1, 9, 'U'); put(state, 6, 9, 'N'); put(state, 7, 9, 'D');
    state.score = 520;
    state.level = 2;
    state.wordsCleared = 8;
    state.streak = 3;
    state.log = [
      { text: 'FISH', points: 120, chain: 1 },
      { text: 'SUN', points: 60, chain: 1 },
      { text: 'DOG', points: 50, chain: 1 },
    ];
    state.bestWord = { text: 'FISH', points: 120 };
    // Stage the cross clear: both words flash together, each with its
    // own popup floating off the shared letter, and the game goes on.
    state.score += 50 + 30;
    state.wordsCleared += 2;
    state.log.unshift({ text: 'TEA', points: 30, chain: 2 });
    state.log.unshift({ text: 'CAT', points: 50, chain: 1 });
    for (const [c, r] of [[3, 8], [4, 8], [5, 8], [5, 7], [5, 9]]) {
      state.clears.push({ col: c, row: r, until: now + 60000 });
    }
    state.floaters.push({ text: '+50 CAT', col: 5, row: 6, born: now - 300, life: 60000 });
    state.floaters.push({ text: '+30 TEA', col: 2, row: 8, born: now - 300, life: 60000 });
    state.message = 'CHAIN x2!';
    state.messageUntil = now + 60000;
    state.falling = { tile: makeTile('E'), col: 2, row: 0, y: 0 };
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
