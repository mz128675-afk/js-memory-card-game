# Memory Card Game

A classic memory matching game in the browser — flip two cards at a time, remember where the fruits are, and match every pair in as few moves as you can.

**Live demo:** https://mz128675-afk.github.io/js-memory-card-game/

## Features

- **Three difficulties** — Easy (6 pairs, 12 cards), Medium (8 pairs, 16 cards) and Hard (12 pairs, 24 cards), using 12 fruit cards: 🍎 🍌 🍇 🍓 🍊 🍋 🍉 🍒 🥝 🍍 🥭 🍑
- **3D card flips** — cards turn over with a smooth flip animation; a wrong pair shakes and flips back, a matched pair stays face up with a green border
- **Moves counter + timer** — a move counts when you flip your second card; the timer starts on your first flip and stops when you win
- **Pairs progress** — matched pairs counter (for example `3 / 8`) with a progress bar
- **Best score saved** — your best result for each difficulty (fewest moves, then fastest time) is saved in `localStorage` and shown in the stats panel
- **Win screen** — trophy modal with your moves, time, difficulty and a 1–3 star rating based on how few moves you needed, plus Play Again
- **Helpful status line** — tells you what to do next ("Now find the matching Apple", "Not a match — remember where those two are")
- **Keyboard friendly** — cards are real buttons, so Tab + Enter/Space works, with screen-reader labels for face-down, face-up and matched cards
- **Responsive** — the board and stats adapt to phone screens; animations respect `prefers-reduced-motion`

## Tech used

- HTML5, CSS3 (grid, flexbox, 3D transforms, keyframe animations) and vanilla JavaScript — no libraries
- Fisher–Yates shuffle for a fair random deck, DOM events, `setInterval` timer, `localStorage` for best scores

## How to run

Open `index.html` in any browser — no build step or server needed.

To check the game logic:

```bash
node test_game.js
```

## Files

| File | What it is |
|------|-----------|
| `index.html` | Page structure — header, controls, stats, board, win modal |
| `style.css` | All styling — layout, card flips, animations, responsive rules |
| `script.js` | Game logic — deck building, flipping, matching, timer, best scores |
| `test_game.js` | 30 checks: deck sizes, pairs, shuffle, time format, stars, best-score rules |
| `README.md` | This file |
