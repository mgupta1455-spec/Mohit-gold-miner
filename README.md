# Gold Miner

A simple Gold Miner game built with HTML5 Canvas and plain JavaScript. No frameworks, no build step, no dependencies.

## How to play

- The hook swings back and forth. Click, tap, or press **Space** / **↓** to drop it.
- Grab gold and diamonds to earn money. Rocks are heavy and cheap. Bags (`?`) hold $50–$800.
- Heavier items are pulled up more slowly, so choose carefully.
- Reach the **Goal** before the 60-second timer runs out to advance to the next level.

## Project structure

```
gold-miner/
├── index.html   # Page layout and the start/level/game-over overlay
├── style.css    # Styling and responsive layout
├── game.js      # All game logic (state, input, update, drawing, main loop)
└── README.md
```

`game.js` is split into numbered sections (setup, items, state, level generation, input, update, drawing, main loop) so you can find things quickly.

## Run locally

Open `index.html` in your browser. That's it.

Optional, if you prefer a local server:

```bash
npx serve .
```

## Push to GitHub

1. Create a new empty repository on GitHub (for example `gold-miner`). Don't add a README.
2. In a terminal inside this folder:

```bash
git init
git add .
git commit -m "Initial commit: Gold Miner game"
git branch -M main
git remote add origin https://github.com/<your-username>/gold-miner.git
git push -u origin main
```

## Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New → Project** and import your `gold-miner` repository.
3. Framework Preset: **Other**. Leave Build Command and Output Directory empty.
4. Click **Deploy**. You'll get a live URL in under a minute.

Every `git push` to `main` redeploys automatically.

## Ideas to extend it

- Add dynamite to blow up a rock you've grabbed by mistake.
- Add a shop between levels (stronger hook, more time).
- Add sound effects with the Web Audio API.
- Add moving items (e.g. a mole carrying a diamond).
- Tweak the numbers in `ITEM_TYPES` and the speed constants in section 8 of `game.js` to change difficulty.
