# Bramblewick Market — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/jmjuve/best-spot-the-difference-game-20261216-0400-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/jmjuve/best-spot-the-difference-game-20261216-0400-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Every morning in Bramblewick, one market stall wakes to find an enchanted
twin standing beside it — near-identical, except for a handful of sneaky
changes planted by the market sprite. You are the inspector. Ring every
difference before the market bell tolls, and the twin melts away.

## The four stalls

1. **First Light Fruit Stall** — dawn, orchard crates and a cat in a bow. Find 5.
2. **The Harbour Fish Counter** — gulls, masts, crushed ice and one proud crab. Find 7.
3. **The Flower Arcade** — roses, honey and a very busy bee under stone arches. Find 9.
4. **Festival Night** — festoon lights, candle jars and a moon that will not sit still. Find 11.

Each stall hides a pool of 15–19 possible tricks (a plum awning stripe, a
repriced chalkboard, a fish turned tail-first, a pumpkin that grew a face…);
every visit plants a seeded, well-spread subset, so replays are never quite
the same hunt. Clearing a stall unlocks the next and earns 1–3 stars.

## How to play

- **Mouse:** click a difference on *either* stall. A mirrored ring shows
  where you are pointing on the twin.
- **Keyboard:** arrow keys / WASD glide a magnifier lens over both stalls
  at once (Shift for fine movement), Enter or Space marks what it frames.
- **H** spends a hint — the sprite circles a secret (−50 points).
- **P** pause, **R** restart, **M** sound, **Esc** menu.
- Finds chain into a **streak** worth bonus points and a rising pentatonic
  chime; wrong guesses break the streak and the bell steals seconds.
  Three difficulties (Relaxed / Standard / Expert) trade time, hints and
  scoring. Progress, stars and best scores persist locally.

## Built how

Everything is procedural: no images, no audio files, no network. Canvas
painters (`game/src/paint.js`) draw every crate, cat and cloud; scenes
(`game/src/scenes.js`) compose them and declare their difference pools —
painting with a mutation set produces the enchanted twin. Rules, scoring
and the clock live in `game/src/game.js`; WebAudio synthesis (plucked
strings, market bell, ambient pad) in `game/src/audio.js`; markers,
sparkles and confetti in `game/src/effects.js`; mouse + lens input in
`game/src/input.js`; screenshot staging in `game/src/shots.js`.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in dossier locally
```

MIT licensed. An original game — its own stalls, sprite and cat.
