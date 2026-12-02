# WORDSTACK

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Donnyp21/entry-u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Donnyp21/entry-u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

WORDSTACK is a falling-tile word game for make.fun's **Build a Word Game People Want to Play** bounty, built as @donny-permana. Letters rain down one at a time — steer each one into place and spell words across or down to clear them before the tower tops out.

## How it plays

- **One tile falls at a time.** Steer it with ← →, drop it fast with ↓, slam it down with Space. Click a board column to steer toward it.
- **The twist is the board itself:** any word of 3+ letters you complete — across OR down — clears for points the moment it lands. Crosswords count twice: a tile in both an across and a down word scores both.
- **Longer words pay more,** and clearing words on back-to-back drops builds a x2–x5 streak. Clears chain: tiles fall, new words form, and the chain pays again.
- **★ is a wildcard** (about every 25th tile) — it becomes whatever letter a word needs.
- **The tower speeds up:** every 5 words cleared raises the level and the fall speed. If the stack reaches the top row, game over.
- **A real dictionary:** 3,090 everyday words, 3–8 letters — every word the game clears is one a person would actually use.

Keyboard: ← → move · ↓ soft drop · Space hard drop / start · P pause · M sound · R restart. Mouse: click columns to steer, click the Pause / Sound / Restart buttons.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network: `game/` is plain static files, all art is drawn on canvas and all sound is synthesised with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zrakk52q&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
